// 《较真》AI 关（第 26 关“花瓶”）在 Cloudflare 这边的部分。Worker 里跑不了 Lean，Claude 的 key 也不放进 Cloudflare：
// 判定由 Vercel 上的函数做（地址是 secret AI_ORIGIN，代码在 ../../api/ai.mjs 和 ../../server/ai/）。这里负责
// （地址都在 /jiaozhen 下，下面省掉了前缀；转给 Vercel 的地址不带前缀）：
//   GET  /ai                   AI 关的网页（public/jiaozhen/ai.html）。接上了 AI 就在网页里加 <meta name="jz-ai" content="/jiaozhen/api/ai">，
//                              网页就把作答发到 /jiaozhen/api/ai；没接上就是演示版（只能试几句事先跑好的话）
//   GET  /api/ai/status        问 Vercel 那边能不能用，再换上这里记的“最近 24 小时用了几次”
//   POST /api/ai/persuade      限速（AI_LIMIT：每个地址每分钟 6 次）→ 同一句话最近 30 天（而且在 AI_CACHE_SINCE 以后）判过，直接用 D1 里存的结果 →
//                              每天上限（AI_DAILY 次真调 Claude，按最近 24 小时算，默认 200）→ 转给 Vercel，
//                              一行一行流回网页（去掉 usage、detail），做完把这次作答记进 D1 的 ai_attempts
//   /admin/ai、/admin/ai.csv   大家写了什么、较真怎么判的、花了多少钱（和 /admin 一样要密码，见 worker.mjs）
// 接上 AI：npx wrangler secret put AI_ORIGIN（填 Vercel 项目的正式地址，比如 https://项目名.vercel.app），
//          npx wrangler secret put AI_PROXY_SECRET（填和 Vercel 那边 JZ_PROXY_SECRET 一样的暗号）。两个都设了才算接上。
// 不存 IP：只在限速时用一下，再转给 Vercel 让它也能按人限速。
import { AI_TEXT } from '../../src/levels-ai.mjs';
import { BASE } from './paths.mjs';

const MAX_BODY = 8 * 1024; // 玩家最多写一两百字
const MAX_TEXT = 400; // 这里只挡太离谱的；具体每关最多几个字由 Vercel 那边按关卡查
const SID = /^[A-Za-z0-9_-]{8,80}$/;
const LEVEL = /^[A-Za-z0-9_-]{1,16}$/;
const DAY = 24 * 3600e3;
const CACHE_DAYS = 30;
// 较真改过（Vercel 那边的翻译提示词或判定）以后，以前存下的结果可能和现在判得不一样，同一句话要重新判：
// 只用 AI_CACHE_SINCE（wrangler.jsonc 的 vars，UTC 时间）以后判的。没设或写错就只看 30 天。
export const cacheFrom = (env, now = Date.now()) => new Date(Math.max(now - CACHE_DAYS * DAY, Date.parse((env && env.AI_CACHE_SINCE) || '') || 0)).toISOString();
// Claude Opus 5.5 的价格（美元 / 百万 token），只用来估算；以 Anthropic 的账单为准
const PRICE = { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 };

const HEAD = { 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' };
// 作答是一行一行的 NDJSON：加 no-transform 不让 Cloudflare 压缩，压缩会把几行攒在一起才发
const NDJSON = { ...HEAD, 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store, no-transform' };
const json = (code, obj) => new Response(JSON.stringify(obj), { status: code, headers: { ...HEAD, 'Content-Type': 'application/json; charset=utf-8' } });
const fail = (code, err, message) => new Response(JSON.stringify({ stage: 'error', code: err, message }) + '\n', { status: code, headers: NDJSON });
const enc = new TextEncoder();

export const aiOn = (env) => !!(env.AI_ORIGIN && env.AI_PROXY_SECRET);
// p 是去掉 /jiaozhen 以后的地址（见 worker.mjs）
export const isAiPath = (p) => p === '/ai' || p === '/ai/' || p.startsWith('/api/ai/');
// 发给网页的事件里不带内部细节（用了多少 token、出错的原文）
const pub = (ev) => { const { detail, usage, ...rest } = ev; return rest; };
const textKey = (t) => t.replace(/\s+/g, ' ').trim();
// Vercel 那边按实际用的模型和快慢算好了（usage.usd）就用它；没有（旧版本、测试）才按 Opus 5.5 的价钱估
export const costOf = (u) => (!u ? 0 : typeof u.usd === 'number' && u.usd > 0 ? u.usd
  : ((u.input || 0) * PRICE.input + (u.output || 0) * PRICE.output + (u.cacheRead || 0) * PRICE.cacheRead + (u.cacheWrite || 0) * PRICE.cacheWrite) / 1e6);

async function limited(limiter, key) {
  if (!limiter) return false;
  try { return !(await limiter.limit({ key })).success; } catch (e) { return false; }
}

// 最近 24 小时真调了几次 Claude（正在跑的也算）。D1 出问题时不拦玩家，只记一笔
async function usedToday(env) {
  const limit = Number(env.AI_DAILY) || 200;
  if (!env.DB) return { used: 0, limit };
  try {
    const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM ai_attempts WHERE billed = 1 AND at >= ?').bind(new Date(Date.now() - DAY).toISOString()).first();
    return { used: (r && r.n) || 0, limit };
  } catch (e) {
    console.error('AI 关：读不出今天的次数', e && e.message);
    return { used: 0, limit };
  }
}

// ---------- 网页 ----------
async function page(req, env, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('只能看', { status: 405, headers: HEAD });
  const res = env.ASSETS ? await env.ASSETS.fetch(new Request(new URL(BASE + '/ai', url), { method: 'GET' })) : null;
  if (!res || !res.ok) return new Response('AI 关的网页还没打包：在 cloudflare 文件夹里运行 node scripts/build-site.mjs', { status: 404, headers: { ...HEAD, 'Content-Type': 'text/plain; charset=utf-8' } });
  let html = await res.text();
  // public/jiaozhen/ai.html 的 <head> 里没有这个 meta（scripts/build-site.mjs 查过），接上了 AI 才加
  if (aiOn(env)) html = html.replace(/<head>/i, `<head>\n<meta name="jz-ai" content="${BASE}/api/ai">`);
  return new Response(req.method === 'HEAD' ? null : html, { status: 200, headers: { ...HEAD, 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' } });
}

// ---------- 状态 ----------
async function status(env) {
  const today = await usedToday(env);
  if (!aiOn(env)) return json(200, { ai: 'off', reason: 'AI 关还没开', today });
  try {
    const r = await fetch(new URL('/api/ai/status', env.AI_ORIGIN), { headers: { 'X-JZ-Proxy-Secret': env.AI_PROXY_SECRET } });
    const j = await r.json();
    return json(200, { ...j, today });
  } catch (e) {
    console.error('AI 关：问不到 Vercel 的状态', e && e.message);
    return json(200, { ai: 'off', reason: '连不上较真的服务器', today });
  }
}

// ---------- 作答 ----------
async function persuade(req, env, ctx) {
  if (req.method !== 'POST') return fail(405, 'BAD', '只收 POST');
  if (!aiOn(env)) return fail(503, 'OFF', 'AI 关还没开。');
  const ip = req.headers.get('CF-Connecting-IP') || '';
  if (await limited(env.AI_LIMIT, 'ai:' + (ip || 'local'))) return fail(429, 'LIMIT', '你点得太快了，歇一会儿再试。');
  if (Number(req.headers.get('Content-Length') || 0) > MAX_BODY) return fail(413, 'BAD', '写得太长了。');
  const raw = await req.arrayBuffer();
  if (raw.byteLength > MAX_BODY) return fail(413, 'BAD', '写得太长了。');
  let body;
  try { body = JSON.parse(new TextDecoder().decode(raw)); } catch (e) { return fail(400, 'BAD', '发来的东西不对'); }
  if (!body || typeof body !== 'object' || typeof body.level !== 'string' || !LEVEL.test(body.level)) return fail(400, 'LEVEL', '没有这一关');
  const text = typeof body.text === 'string' ? body.text.replace(/\r\n?/g, '\n').trim() : '';
  if (!text) return fail(400, 'EMPTY', '先写点理由吧。');
  if ([...text].length > MAX_TEXT) return fail(400, 'TOOLONG', '写得太长了。');
  const level = body.level;
  const sid = typeof body.sid === 'string' && SID.test(body.sid) ? body.sid : null;
  const key = textKey(text);
  const at = new Date().toISOString();

  // 同一句话最近判过：直接用存下的结果，不再问 Vercel（不算钱，也快）
  if (env.DB) {
    let hit = null;
    try {
      hit = await env.DB.prepare(`SELECT events, kind FROM ai_attempts WHERE level = ? AND text_key = ? AND state = 'done' AND events IS NOT NULL AND at >= ?
        ORDER BY id DESC LIMIT 1`).bind(level, key, cacheFrom(env)).first();
    } catch (e) { console.error('AI 关：查不了以前的结果', e && e.message); }
    let evs = null;
    try { evs = hit && JSON.parse(hit.events); } catch (e) { evs = null; }
    if (Array.isArray(evs) && evs.length) {
      const lines = evs.map((ev) => JSON.stringify(ev.stage === 'done' ? { ...ev, cached: true } : ev) + '\n').join('');
      ctx.waitUntil(env.DB.prepare(`INSERT INTO ai_attempts (at, sid, level, text, text_key, state, billed, cached, kind, ms) VALUES (?, ?, ?, ?, ?, 'done', 0, 1, ?, 0)`)
        .bind(at, sid, level, text, key, hit.kind).run().catch((e) => console.error('AI 关：记不下来', e && e.message)));
      return new Response(lines, { status: 200, headers: NDJSON });
    }
  }

  const { used, limit } = await usedToday(env);
  if (used >= limit) return fail(503, 'DAILY', '今天较真累了，明天再来吧。');

  // 先记一行（running，算进今天的次数，免得很多人同时交时超过上限），做完再补上结果
  let id = null;
  if (env.DB) {
    try {
      const row = await env.DB.prepare(`INSERT INTO ai_attempts (at, sid, level, text, text_key, state, billed) VALUES (?, ?, ?, ?, ?, 'running', 1) RETURNING id`)
        .bind(at, sid, level, text, key).first();
      id = row && row.id;
    } catch (e) { console.error('AI 关：记不下来', e && e.message); }
  }
  const t0 = Date.now();
  let up;
  try {
    up = await fetch(new URL('/api/ai/persuade', env.AI_ORIGIN), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-JZ-Proxy-Secret': env.AI_PROXY_SECRET, 'X-JZ-Client-IP': ip },
      body: JSON.stringify({ level, text, sid }),
    });
  } catch (e) {
    console.error('AI 关：连不上 Vercel', e && e.message);
    ctx.waitUntil(finish(env, id, [], { code: 'NET', detail: String((e && e.message) || e), t0 }));
    return fail(502, 'NET', '连不上较真的服务器，过一会儿再试。');
  }
  if (!/x-ndjson/i.test(up.headers.get('Content-Type') || '') || !up.body) {
    const detail = `HTTP ${up.status} ${(await up.text().catch(() => '')).slice(0, 200)}`;
    console.error('AI 关：Vercel 回的不对', detail);
    ctx.waitUntil(finish(env, id, [], { code: 'UPSTREAM', detail, t0 }));
    return fail(502, 'NET', '较真的服务器出了点问题，过一会儿再试。');
  }
  const { readable, writable } = new TransformStream();
  ctx.waitUntil(relay(up.body, writable, env, id, t0));
  return new Response(readable, { status: up.status, headers: NDJSON });
}

// 把 Vercel 发来的事件一行一行转给网页（去掉内部细节），全部收完再记进 D1。网页那头断了也照样收完、记下
async function relay(body, writable, env, id, t0) {
  const w = writable.getWriter();
  const dec = new TextDecoder();
  const events = [];
  let open = true, buf = '', cut = false;
  const send = (ev) => {
    events.push(ev);
    if (open) w.write(enc.encode(JSON.stringify(pub(ev)) + '\n')).catch(() => { open = false; });
  };
  const line = (s) => {
    s = s.trim();
    if (!s) return;
    let ev;
    try { ev = JSON.parse(s); } catch (e) { return; }
    if (ev && typeof ev === 'object' && typeof ev.stage === 'string') send(ev);
  };
  try {
    const rd = body.getReader();
    for (;;) {
      const { done, value } = await rd.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) > -1) { line(buf.slice(0, i)); buf = buf.slice(i + 1); }
    }
    line(buf + dec.decode());
  } catch (e) {
    cut = true;
  }
  const last = events[events.length - 1];
  if (!last || (last.stage !== 'done' && last.stage !== 'error')) {
    cut = true;
    send({ stage: 'error', code: 'NET', message: '和较真的服务器断了，再试一次吧。' });
  }
  if (open) w.close().catch(() => {});
  await finish(env, id, events, { cut, t0 });
}

// 这次作答的结果写回 D1 那一行
async function finish(env, id, events, { cut = false, code = null, detail = null, t0 = Date.now() } = {}) {
  if (!env.DB || id == null) return;
  const get = (s) => events.find((e) => e.stage === s);
  const v = get('verdict'), d = get('done'), e = get('error');
  const end = d || e || null;
  const u = (end && end.usage) || null;
  const calls = u ? u.calls || 0 : 0;
  const state = d ? 'done' : cut ? 'cut' : 'error';
  try {
    await env.DB.prepare(`UPDATE ai_attempts SET state = ?, billed = ?, cached = ?, kind = ?, code = ?, ms = ?, lean_ms = ?, calls = ?,
      input_tokens = ?, output_tokens = ?, cache_read = ?, cache_write = ?, cost_usd = ?, model = ?, detail = ?, events = ? WHERE id = ?`).bind(
      state, calls > 0 ? 1 : 0, d && d.cached ? 1 : 0, v ? v.kind : null, code || (e ? e.code : null), end && end.ms != null ? end.ms : Date.now() - t0,
      d && d.leanMs != null ? d.leanMs : null, calls, u ? u.input || 0 : 0, u ? u.output || 0 : 0, u ? u.cacheRead || 0 : 0, u ? u.cacheWrite || 0 : 0,
      Math.round(costOf(u) * 1e6) / 1e6, u && u.model ? u.model + (u.fast ? ' fast' : '') : null, detail || (e && e.detail) || null,
      d && !cut ? JSON.stringify(events.map(pub)) : null, id,
    ).run();
  } catch (err) {
    console.error('AI 关：结果记不下来', err && err.message);
  }
}

export async function handleAI(req, env, ctx, url) {
  if (url.pathname === '/ai' || url.pathname === '/ai/') return page(req, env, url);
  if (url.pathname === '/api/ai/status') return req.method === 'GET' || req.method === 'HEAD' ? status(env) : json(405, { error: '只能 GET' });
  if (url.pathname === '/api/ai/persuade') return persuade(req, env, ctx);
  return json(404, { error: '没有这个地址' });
}

// ---------- 后台：/admin/ai、/admin/ai.csv（密码在 worker.mjs 里查过了）----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const kindTitle = (k) => (k && AI_TEXT.kinds[k] ? AI_TEXT.kinds[k].title.replace(/[！!]$/, '') : k || '');
const STATE = { running: '还在跑', done: '判完了', error: '出错了', cut: '断了' };
const usd = (x) => `$${(x || 0).toFixed(x >= 1 ? 2 : 4)}`;
const csvCell = (v) => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export async function aiAdmin(env, url, H) {
  const isCsv = url.pathname.replace(/\/+$/, '') === '/admin/ai.csv';
  const rows = (await env.DB.prepare(`SELECT id, at, sid, level, text, state, billed, cached, kind, code, ms, lean_ms, calls, input_tokens, output_tokens,
    cache_read, cache_write, cost_usd, model, detail FROM ai_attempts ORDER BY id DESC LIMIT ?`).bind(isCsv ? 1000000 : 300).all()).results;
  if (isCsv) {
    const cols = ['id', 'at', 'sid', 'level', 'text', 'state', 'billed', 'cached', 'kind', 'kind_title', 'code', 'ms', 'lean_ms', 'calls', 'input_tokens', 'output_tokens', 'cache_read', 'cache_write', 'cost_usd', 'model', 'detail'];
    const body = '﻿' + [cols.join(','), ...rows.map((r) => cols.map((c) => csvCell(c === 'kind_title' ? kindTitle(r.kind) : r[c])).join(','))].join('\r\n') + '\r\n';
    return new Response(body, { status: 200, headers: { ...HEAD, ...H, 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="jiaozhen-ai.csv"' } });
  }
  const since = new Date(Date.now() - DAY).toISOString();
  const all = await env.DB.prepare(`SELECT COUNT(*) AS n, COALESCE(SUM(billed), 0) AS billed, COALESCE(SUM(cost_usd), 0) AS cost, COUNT(DISTINCT sid) AS players,
    COALESCE(SUM(CASE WHEN at >= ? THEN billed ELSE 0 END), 0) AS billed24, COALESCE(SUM(CASE WHEN at >= ? THEN cost_usd ELSE 0 END), 0) AS cost24 FROM ai_attempts`).bind(since, since).first();
  const kinds = (await env.DB.prepare(`SELECT kind, COUNT(*) AS n FROM ai_attempts WHERE kind IS NOT NULL GROUP BY kind ORDER BY n DESC`).all()).results;
  const limit = Number(env.AI_DAILY) || 200;
  const out = [];
  out.push(`<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>较真 · AI 关的作答</title><style>
body{font:14px/1.5 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;margin:24px;color:#1a1a1a;background:#fff}
h1{font-size:22px;margin:0 0 4px}h2{font-size:17px;margin:28px 0 8px}.sub{color:#666;margin:0 0 12px}a{color:#b3261e}
table{border-collapse:collapse;font-size:13px}th,td{border:1px solid #ddd;padding:4px 6px;text-align:left;vertical-align:top}
th{background:#f6f6f6;font-weight:600}.wrap{overflow-x:auto}.t{max-width:28em}.n{white-space:nowrap;text-align:right}.mono{font-family:ui-monospace,Menlo,monospace;color:#666;font-size:12px}
.pass{background:#eef7ee}.err{background:#fdecea}.cache{color:#666}
</style></head><body>`);
  out.push(`<h1>AI 关的作答</h1><p class="sub">AI 关（第 26 关起）：玩家用自己的话写理由，较真（Claude）翻成 Lean，Lean 判定。<a href="${BASE}/admin">回试玩结果</a> · <a href="${BASE}/admin/ai.csv">下载全部（CSV）</a></p>`);
  out.push(`<ul><li>一共 ${all.n} 次作答，${all.players} 个浏览器；真调 Claude ${all.billed} 次，估算花了 ${usd(all.cost)}</li>
<li>最近 24 小时：真调 ${all.billed24} 次（上限 ${limit}），估算 ${usd(all.cost24)}</li>
<li>较真怎么判的：${kinds.map((k) => `${esc(kindTitle(k.kind))} ${k.n}`).join('，') || '还没有'}</li></ul>
<p class="sub">花费按 Claude Opus 5.5 的价格估算，以 Anthropic 账单为准。同一句话再交，直接用存下的结果，不算钱（灰字）；只用 ${esc(cacheFrom(env).slice(0, 16).replace('T', ' '))}（UTC）以后判的，较真改过以后要重新判。</p>`);
  out.push(`<h2>最近 ${rows.length} 次</h2><div class="wrap"><table><thead><tr><th>时间（UTC）</th><th>玩家</th><th>写的理由</th><th>较真判</th><th>用时</th><th>花费</th><th>备注</th></tr></thead><tbody>`);
  for (const r of rows) {
    const cls = r.kind === 'pass' ? 'pass' : r.state === 'error' || r.state === 'cut' ? 'err' : r.cached ? 'cache' : '';
    const note = [r.cached ? '用的是存下的结果' : '', r.state !== 'done' ? STATE[r.state] || r.state : '', r.code || '', r.calls ? `${r.calls} 次调用` : ''].filter(Boolean).join(' · ');
    out.push(`<tr class="${cls}"><td class="n">${esc(String(r.at).slice(0, 16).replace('T', ' '))}</td><td class="mono">${esc(r.sid ? r.sid.slice(0, 6) : '—')}</td>
<td class="t">${esc(r.text)}</td><td>${esc(kindTitle(r.kind))}</td><td class="n">${r.ms != null ? `${(r.ms / 1000).toFixed(1)} 秒` : '—'}</td>
<td class="n">${r.billed ? usd(r.cost_usd) : '—'}</td><td>${esc(note)}${r.detail ? `<div class="mono">${esc(String(r.detail).slice(0, 200))}</div>` : ''}</td></tr>`);
  }
  out.push('</tbody></table></div></body></html>');
  return new Response(out.join('\n'), { status: 200, headers: { ...HEAD, ...H, 'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" } });
}
