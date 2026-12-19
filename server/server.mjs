#!/usr/bin/env node
// 《较真》试玩服务器：放游戏网页，收试玩记录。只用 Node 自带的模块（Node 18 以上），不用装别的。
//
// 用法：node server/server.mjs [--port 8080] [--host 0.0.0.0] [--game dist/jiaozhen-full.html] [--data data]
//   GET  /               游戏网页。服务器在网页里加上 <meta name="jz-log" content="/api/log">，
//                        玩家每次作答，网页就把整份试玩记录发回来（见 build/build-d.mjs 的 JZSTORE）。
//   POST /api/log        收一份试玩记录。同一位玩家（同一个 sid）后发的覆盖先发的，存成 <data>/sessions/<sid>.json。
//   GET  /api/summary    汇总报告（Markdown，见 server/summarize.mjs）。要先设环境变量 JZ_ADMIN_TOKEN，
//                        访问时带上 ?token=同样的值；没设就不开这个地址。
//   GET  /health         回 ok，给监控用。
//   GET  /ai             AI 关（第四章，第 26 关起，dist/jiaozhen-ai.html）。玩家用自己的话写理由，
//                        较真（Claude）翻成 Lean，Lean 当裁判（见 server/ai/）。有这个网页时，游戏网页里再加
//                        <meta name="jz-ai-page" content="/ai">：完整版第 25 关过了接着玩 AI 关，玩完回 / 的结束页。
//   GET  /api/ai/status  AI 关能不能用：{ ai: on | mock | off, model, lean, today }
//   POST /api/ai/persuade  { level, text, sid } → 一行一个 JSON 的事件流（server/ai/persuade.mjs）
// 不用 cookie，不记 IP（IP 只在内存里用来限速）。玩家在结束页填的名字或代号会跟着记录发过来（可不填）。
//
// AI 关要用 Claude：先在 server/ 里 npm install（装 Anthropic 官方 SDK），服务器上装好 Lean（见 server/README.md），
// 再把 key 放进环境变量 ANTHROPIC_API_KEY 启动。key 只从环境变量读，不写进代码和网页；本机上可以写在
// server/claude-key.txt（不进代码库），用 node --env-file=server/claude-key.txt server/server.mjs 启动。
//   --ai-mock（或 JZ_AI_MOCK=1）  不调 Claude，用模拟的较真（只认几种固定说法），判定照样用 Lean
//   JZ_AI_MODEL                    换模型（默认 claude-opus-5-5）
//   JZ_AI_PER_MIN / JZ_AI_DAILY    每个地址每分钟几次（默认 6）/ 全服务器每天几次（默认 200，只算真调 Claude 的）
//   LEAN                           lean 程序的路径（默认用 PATH 里的 lean）
//   JZ_PROXY_SECRET                放在 Cloudflare Worker 后面时和 Worker 约好的暗号：设了以后 /api/ai/ 只收带
//                                  X-JZ-Proxy-Secret 的请求，玩家地址用 X-JZ-Client-IP（见 server/README.md）
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, renameSync, mkdirSync, statSync, appendFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadDir, summarize } from './summarize.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const arg = (name, dflt) => {
  const i = process.argv.indexOf('--' + name);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : dflt;
};
const PORT = Number(arg('port', process.env.PORT || 8080));
const HOST = arg('host', '0.0.0.0');
const GAME = resolve(root, arg('game', 'dist/jiaozhen-full.html'));
const DATA = resolve(arg('data', join(root, 'data')));
const SESSIONS = join(DATA, 'sessions');
const TOKEN = process.env.JZ_ADMIN_TOKEN || '';
const MAX_BODY = 512 * 1024; // 一份记录一般十几 KB
const SID = /^[A-Za-z0-9_-]{8,80}$/;
mkdirSync(SESSIONS, { recursive: true });

// 游戏网页：文件更新了就重新读（换了新版不用重启服务器）
let page = { mtime: 0, html: '' };
function gameHtml() {
  const m = statSync(GAME).mtimeMs;
  if (m !== page.mtime) {
    const html = readFileSync(GAME, 'utf8');
    if (!/<head>/i.test(html)) throw new Error(`${GAME} 里没有 <head>`);
    page = { mtime: m, html: html.replace(/<head>/i, '<head>\n<meta name="jz-log" content="/api/log">') };
  }
  // 有 AI 关的网页时告诉游戏：第 25 关过了接着去 /ai（完整版才认这个 meta，见 build/build-d.mjs 的 JZNEXT）
  return existsSync(AI_PAGE) ? page.html.replace('<meta name="jz-log"', '<meta name="jz-ai-page" content="/ai">\n<meta name="jz-log"') : page.html;
}

// ---------- AI 关 ----------
const AI_PAGE = resolve(root, arg('ai-game', 'dist/jiaozhen-ai.html'));
const AI_MOCK = process.argv.includes('--ai-mock') || process.env.JZ_AI_MOCK === '1';
const AI_PER_MIN = Number(process.env.JZ_AI_PER_MIN) || 6;
const AI_DAILY = Number(process.env.JZ_AI_DAILY) || 200;
const AI_JOBS = Number(process.env.JZ_AI_JOBS) || 4; // 同时最多几个人在等较真（再多就请他过会儿再试）
const AI_DIR = join(DATA, 'ai');
mkdirSync(AI_DIR, { recursive: true });

let aiPage = { mtime: 0, html: '' };
function aiHtml() {
  const m = statSync(AI_PAGE).mtimeMs;
  if (m !== aiPage.mtime) {
    const html = readFileSync(AI_PAGE, 'utf8');
    if (!/<head>/i.test(html)) throw new Error(`${AI_PAGE} 里没有 <head>`);
    // jz-ai：作答发到哪；jz-home：左上角回到游戏、AI 关玩完回游戏的结束页（见 src/ai/page.js）
    aiPage = { mtime: m, html: html.replace(/<head>/i, '<head>\n<meta name="jz-ai" content="/api/ai">\n<meta name="jz-home" content="/">') };
  }
  return aiPage.html;
}

// AI 关的代码用到时才读进来：缺了这些文件，服务器的其他功能照常
let aiMods = null;
function loadAI() {
  if (!aiMods) {
    aiMods = (async () => {
      const [P, levels, lean] = await Promise.all([import('./ai/persuade.mjs'), import('../src/levels-ai.mjs'), import('./ai/lean.mjs')]);
      const ai = AI_MOCK ? await import('./ai/mock.mjs') : await import('./ai/claude.mjs');
      return { persuade: P.persuade, levels: levels.AI_LEVELS, lean, ai };
    })();
    aiMods.catch(() => { aiMods = null; });
  }
  return aiMods;
}

// 本地日期（每天的次数按服务器所在时区算）
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const attemptsFile = (day) => join(AI_DIR, `attempts-${day}.jsonl`);
let aiDay = { day: '', used: 0 };
function aiUsed() {
  const d = today();
  if (aiDay.day !== d) {
    let used = 0;
    if (existsSync(attemptsFile(d))) used = readFileSync(attemptsFile(d), 'utf8').split('\n').filter((l) => l.includes('"billed":true')).length;
    aiDay = { day: d, used };
  }
  return aiDay;
}

// 每个地址每分钟最多 AI_PER_MIN 次（较真一次要好几秒，正常玩不会碰到）
const aiHits = new Map();
function aiTooMany(ip) {
  const now = Date.now();
  const list = (aiHits.get(ip) || []).filter((t) => now - t < 60e3);
  if (list.length >= AI_PER_MIN) { aiHits.set(ip, list); return true; }
  list.push(now);
  aiHits.set(ip, list);
  if (aiHits.size > 10000) for (const [k, v] of aiHits) if (!v.some((t) => now - t < 60e3)) aiHits.delete(k);
  return false;
}

// 同一句话再交一次，直接用上次的结果（省钱，也快）
const aiCache = new Map();
function cacheGet(key) {
  const v = aiCache.get(key);
  if (v) { aiCache.delete(key); aiCache.set(key, v); }
  return v;
}
function cacheSet(key, events) {
  aiCache.set(key, events);
  if (aiCache.size > 300) aiCache.delete(aiCache.keys().next().value);
}
let aiActive = 0;

// 发给网页的事件里不带内部细节（出错原因的原文、用了多少 token）
const pub = (ev) => { const { detail, usage, ...rest } = ev; return rest; };

// 每次作答记一行（不记 IP）
function logAttempt(L, text, sid, events, extra) {
  const get = (stage) => events.find((e) => e.stage === stage);
  const f = get('formal'), v = get('verdict'), p = get('proof'), e = get('error'), d = get('done');
  const row = {
    t: new Date().toISOString(), level: L.id, sid: typeof sid === 'string' && SID.test(sid) ? sid : null, text,
    ...extra,
    kind: v ? v.kind : null, at: v ? v.at : null, missing: v ? v.missing : null,
    statements: f ? f.statements.map((st, k) => ({ role: st.role, reading: st.reading, lean: st.lean || null, outside: st.outside || undefined, confused: st.confused || undefined, status: v ? v.statements[k].status : null })) : [],
    words: (get('words') || {}).sit || null,
    proof: p ? { by: p.by, rounds: p.rounds } : null,
    error: e ? { code: e.code, detail: e.detail } : null,
    ms: (d || e || {}).ms ?? null, leanMs: d ? d.leanMs : null, usage: (d || e || {}).usage || null,
  };
  try { appendFileSync(attemptsFile(today()), JSON.stringify(row) + '\n'); } catch (err) { console.error('AI 关记录写不进去', err.message); }
}

function ndjsonHead(res, code = 200) {
  res.writeHead(code, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
}
function aiFail(res, code, err, message) {
  ndjsonHead(res, code);
  res.end(JSON.stringify({ stage: 'error', code: err, message }) + '\n');
}

async function persuadeRoute(req, res) {
  let body;
  try { body = JSON.parse(await readBody(req)); } catch (e) { return aiFail(res, e.code === 413 ? 413 : 400, 'BAD', '发来的东西不对'); }
  let M;
  try { M = await loadAI(); } catch (e) { console.error('AI 关读不进来', e); return aiFail(res, 503, 'OFF', '服务器上的 AI 关还没装好。'); }
  const L = M.levels.find((l) => l.id === (body && body.level));
  if (!L) return aiFail(res, 400, 'LEVEL', '没有这一关');
  const text = typeof body.text === 'string' ? body.text.replace(/\r\n?/g, '\n').trim() : '';
  if (!text) return aiFail(res, 400, 'EMPTY', '先写点理由吧。');
  if ([...text].length > L.maxLen + 20) return aiFail(res, 400, 'TOOLONG', `写得太长了，最多 ${L.maxLen} 个字。`);
  if (aiTooMany(clientIp(req))) return aiFail(res, 429, 'LIMIT', '你点得太快了，歇一会儿再试。');
  const key = `${L.id}\n${text.replace(/\s+/g, ' ')}`;
  const hit = cacheGet(key);
  if (hit) {
    ndjsonHead(res);
    for (const ev of hit) res.write(JSON.stringify(pub(ev.stage === 'done' ? { ...ev, cached: true } : ev)) + '\n');
    res.end();
    logAttempt(L, text, body.sid, hit, { mode: AI_MOCK ? 'mock' : 'claude', cached: true, billed: false });
    return;
  }
  if (!AI_MOCK && aiUsed().used >= AI_DAILY) return aiFail(res, 503, 'DAILY', '今天较真累了，明天再来吧。');
  if (aiActive >= AI_JOBS) return aiFail(res, 503, 'BUSY', '较真现在有点忙，过一会儿再试试。');
  aiActive += 1;
  if (!AI_MOCK) aiUsed().used += 1;
  ndjsonHead(res);
  const events = [];
  try {
    for await (const ev of M.persuade(L, text, { ai: M.ai })) {
      events.push(ev);
      if (!res.destroyed) res.write(JSON.stringify(pub(ev)) + '\n');
    }
  } finally {
    aiActive -= 1;
  }
  res.end();
  const last = events[events.length - 1];
  if (last && last.stage === 'done') cacheSet(key, events);
  logAttempt(L, text, body.sid, events, { mode: AI_MOCK ? 'mock' : 'claude', model: AI_MOCK ? null : M.ai.MODEL(), cached: false, billed: !AI_MOCK });
}

async function aiStatus() {
  let M;
  try { M = await loadAI(); } catch (e) { return { ai: 'off', reason: '服务器上缺 AI 关的文件' }; }
  const lean = await M.lean.leanVersion();
  const ready = await M.ai.aiReady();
  const base = { model: AI_MOCK ? null : M.ai.MODEL(), lean: lean.ok ? lean.version : null, today: { used: aiUsed().used, limit: AI_DAILY } };
  if (!lean.ok) return { ai: 'off', reason: '服务器上没找到 Lean', ...base };
  if (AI_MOCK) return { ai: 'mock', ...base };
  return ready.ok ? { ai: 'on', note: ready.note, ...base } : { ai: 'off', reason: ready.reason, ...base };
}

// 放在 Cloudflare Worker 后面时：网页和试玩记录在 Cloudflare，AI 关的请求由 Worker 转过来，
// 带上和这里约好的暗号（X-JZ-Proxy-Secret，等于环境变量 JZ_PROXY_SECRET）和玩家的地址（X-JZ-Client-IP）。
// 设了 JZ_PROXY_SECRET，AI 关的接口就只收带对暗号的请求，别人不能绕过 Worker 直接来刷。
const PROXY_SECRET = process.env.JZ_PROXY_SECRET || '';
const viaProxy = (req) => {
  const t = req.headers['x-jz-proxy-secret'];
  if (!PROXY_SECRET || typeof t !== 'string') return false;
  const a = Buffer.from(t), b = Buffer.from(PROXY_SECRET);
  return a.length === b.length && timingSafeEqual(a, b);
};

// 玩家的地址：Worker 转过来时用它给的 X-JZ-Client-IP；nginx 在本机转过来时，用它给的 X-Real-IP
function clientIp(req) {
  const ip = req.socket.remoteAddress || '';
  const fromWorker = req.headers['x-jz-client-ip'];
  if (typeof fromWorker === 'string' && fromWorker && viaProxy(req)) return fromWorker.trim().slice(0, 60);
  const real = req.headers['x-real-ip'];
  if (typeof real === 'string' && real && /^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(ip)) return real.trim().slice(0, 60);
  return ip;
}

// 限速：每个地址每分钟最多 240 次（正常玩一关只发几次）
const hits = new Map();
function tooMany(ip) {
  const now = Date.now();
  const h = hits.get(ip) || { t: now, n: 0 };
  if (now - h.t > 60e3) { h.t = now; h.n = 0; }
  h.n += 1;
  hits.set(ip, h);
  if (hits.size > 10000) for (const [k, v] of hits) if (now - v.t > 60e3) hits.delete(k);
  return h.n > 240;
}

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
function send(res, code, body = '', type = 'text/plain; charset=utf-8', extra = {}) {
  res.writeHead(code, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store', ...extra });
  res.end(body);
}

// 检查一份记录的样子，不对就不存
function check(p) {
  if (!p || typeof p !== 'object' || p.v !== 1) return '不是试玩记录';
  if (typeof p.sid !== 'string' || !SID.test(p.sid)) return 'sid 不对';
  const R = p.record;
  if (!R || typeof R !== 'object' || !R.levels || typeof R.levels !== 'object' || Array.isArray(R.levels)) return '缺 record.levels';
  if (R.sid !== p.sid) return 'sid 和记录里的不一致';
  if (!Array.isArray(p.levels) || p.levels.length > 200) return '缺 levels';
  return null;
}

function saveSession(p) {
  const file = join(SESSIONS, p.sid + '.json');
  const tmp = file + '.tmp';
  writeFileSync(tmp, JSON.stringify({ receivedAt: new Date().toISOString(), ...p }));
  renameSync(tmp, file); // 先写临时文件再换名，读的人不会读到写了一半的文件
}

// 读请求体。太大的不存，但把剩下的读完再回 413（读到一半就断开，发的人只看到连接被重置）；大得离谱就直接断开
function readBody(req) {
  return new Promise((ok, fail) => {
    let size = 0;
    const parts = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > 16 * MAX_BODY) { req.destroy(); fail(Object.assign(new Error('太大'), { code: 413 })); return; }
      if (size <= MAX_BODY) parts.push(c);
    });
    req.on('end', () => (size > MAX_BODY ? fail(Object.assign(new Error('太大'), { code: 413 })) : ok(Buffer.concat(parts).toString('utf8'))));
    req.on('error', fail);
  });
}

const sameToken = (t) => {
  if (!TOKEN || typeof t !== 'string') return false;
  const a = Buffer.from(t), b = Buffer.from(TOKEN);
  return a.length === b.length && timingSafeEqual(a, b);
};

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      return send(res, 200, gameHtml(), 'text/html; charset=utf-8', { 'Cache-Control': 'no-cache' });
    }
    if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, 'ok');
    if (req.method === 'GET' && (url.pathname === '/ai' || url.pathname === '/ai/')) {
      return send(res, 200, aiHtml(), 'text/html; charset=utf-8', { 'Cache-Control': 'no-cache' });
    }
    if (url.pathname.startsWith('/api/ai/') && PROXY_SECRET && !viaProxy(req)) {
      return aiFail(res, 403, 'PROXY', '请从游戏网站打开 AI 关。');
    }
    if (req.method === 'GET' && url.pathname === '/api/ai/status') {
      return send(res, 200, JSON.stringify(await aiStatus()), 'application/json; charset=utf-8');
    }
    if (url.pathname === '/api/ai/persuade') {
      if (req.method !== 'POST') return send(res, 405, '只收 POST');
      return await persuadeRoute(req, res);
    }
    if (req.method === 'GET' && url.pathname === '/favicon.ico') return send(res, 204); // 网页没有图标，免得浏览器报 404
    if (url.pathname === '/api/log') {
      if (req.method === 'OPTIONS') return send(res, 204, '', 'text/plain', CORS);
      if (req.method !== 'POST') return send(res, 405, '只收 POST', undefined, CORS);
      if (tooMany(clientIp(req))) return send(res, 429, '太频繁了', undefined, CORS);
      let p;
      try { p = JSON.parse(await readBody(req)); } catch (e) { return send(res, e.code === 413 ? 413 : 400, e.code === 413 ? '太大' : '不是 JSON', undefined, CORS); }
      const bad = check(p);
      if (bad) return send(res, 400, bad, undefined, CORS);
      saveSession(p);
      return send(res, 204, '', 'text/plain', CORS);
    }
    if (req.method === 'GET' && url.pathname === '/api/summary' && TOKEN) {
      if (!sameToken(url.searchParams.get('token'))) return send(res, 403, '口令不对');
      return send(res, 200, summarize(loadDir(SESSIONS)), 'text/markdown; charset=utf-8');
    }
    return send(res, 404, '没有这个地址');
  } catch (e) {
    console.error(new Date().toISOString(), req.method, url.pathname, e);
    if (res.headersSent) return res.end();
    return send(res, 500, '服务器出错了');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`较真试玩服务器：http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}/`);
  console.log(`  游戏：${GAME}`);
  console.log(`  记录：${SESSIONS}`);
  console.log(`  汇总：${TOKEN ? '/api/summary?token=…' : '没开（要开就设 JZ_ADMIN_TOKEN）'}`);
  if (!existsSync(AI_PAGE)) { console.log(`  AI 关：没开（没有 ${AI_PAGE}，先 node build/build-ai.mjs）`); return; }
  // 先跑一次 Lean：第一次启动最慢，顺便看看装好没有
  loadAI().then((M) => {
    console.log(`  AI 关：/ai，${AI_MOCK ? '模拟模式（不调 Claude）' : `较真用 ${M.ai.MODEL()}，${M.ai.KEY_NOTES[M.ai.keyStatus()]}`}`);
    return M.lean.leanVersion();
  }).then((v) => {
    console.log(v.ok ? `  Lean：${v.version}` : `  Lean：没找到，AI 关用不了（装 Lean 或设环境变量 LEAN，见 server/README.md）\n    ${v.error}`);
  }).catch((e) => console.log(`  AI 关：读不进来（${e.message}）`));
});
