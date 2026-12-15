// AI 关的接口，写成网页标准的 Request → Response：Vercel 上的函数（../../api/ai.mjs）用它。
// 只收游戏网站（Cloudflare Worker，见 ../../cloudflare/src/ai.mjs）转过来的请求：要带对暗号 X-JZ-Proxy-Secret，
// 它等于环境变量 JZ_PROXY_SECRET。没设这个环境变量就一律不收，免得别人找到这个地址直接来用主持人的 key。
//   GET  /api/ai/status    { ai: on | mock | off, model, lean, note | reason, today }
//   POST /api/ai/persuade  { level, text, sid } → 一行一个 JSON 的事件流（./persuade.mjs）。
//        事件原样带着 usage（用了多少 token）和 detail（出错的原文）：Worker 拿去记账，发给玩家之前去掉。
// 和 ../server.mjs 的 /api/ai/ 一样：同一句话再交一次，直接用上次的结果（done 里带 cached: true，不算钱）；
// 同时最多几个人在等（JZ_AI_JOBS）；每个玩家每分钟几次（JZ_AI_PER_MIN，按 Worker 给的 X-JZ-Client-IP）；
// 每天几次（JZ_AI_DAILY）。这几样都记在内存里，换一台机器、重启就重新算，所以真正管用的上限在 Worker 那边（记在 D1 里）。
import { timingSafeEqual } from 'node:crypto';
import { persuade } from './persuade.mjs';
import * as lean from './lean.mjs';
import { AI_LEVELS } from '../../src/levels-ai.mjs';

const MAX_BODY = 8 * 1024; // 玩家最多写一两百字
const CACHE_MAX = 300;

const enc = new TextEncoder();
const HEAD = { 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store, no-transform' };
const json = (code, obj) => new Response(JSON.stringify(obj), { status: code, headers: { ...HEAD, 'Content-Type': 'application/json; charset=utf-8' } });
const NDJSON = { ...HEAD, 'Content-Type': 'application/x-ndjson; charset=utf-8' };
const fail = (code, err, message) => new Response(JSON.stringify({ stage: 'error', code: err, message }) + '\n', { status: code, headers: NDJSON });

// 当天的日期（按 UTC 算；Worker 那边的上限按最近 24 小时算）
const today = () => new Date().toISOString().slice(0, 10);

// ai：测试时换成假的较真（默认按 JZ_AI_MOCK 用 ./mock.mjs 或 ./claude.mjs）
export function createHandler({ env = process.env, log = console.log, ai: aiGiven = null } = {}) {
  const MOCK = !aiGiven && env.JZ_AI_MOCK === '1';
  const SECRET = env.JZ_PROXY_SECRET || '';
  const PER_MIN = Number(env.JZ_AI_PER_MIN) || 6;
  const DAILY = Number(env.JZ_AI_DAILY) || 200;
  const JOBS = Number(env.JZ_AI_JOBS) || 4;

  let aiP = null;
  const loadAI = () => {
    if (!aiP) {
      aiP = aiGiven ? Promise.resolve(aiGiven) : MOCK ? import('./mock.mjs') : import('./claude.mjs');
      aiP.catch(() => { aiP = null; });
    }
    return aiP;
  };
  const modelName = async () => { const ai = await loadAI(); return MOCK || typeof ai.MODEL !== 'function' ? null : ai.MODEL(); };

  // 暗号对不对：长度不同直接不对，长度相同时逐字比较不因为前几个字对了就早早返回
  const viaProxy = (req) => {
    const t = req.headers.get('x-jz-proxy-secret');
    if (!SECRET || typeof t !== 'string') return false;
    const a = Buffer.from(t), b = Buffer.from(SECRET);
    return a.length === b.length && timingSafeEqual(a, b);
  };

  // 每个玩家每分钟最多 PER_MIN 次
  const hits = new Map();
  const tooMany = (ip) => {
    const now = Date.now();
    const list = (hits.get(ip) || []).filter((t) => now - t < 60e3);
    if (list.length >= PER_MIN) { hits.set(ip, list); return true; }
    list.push(now);
    hits.set(ip, list);
    if (hits.size > 10000) for (const [k, v] of hits) if (!v.some((t) => now - t < 60e3)) hits.delete(k);
    return false;
  };

  // 今天真调了几次 Claude
  let day = { day: '', used: 0 };
  const used = () => {
    if (day.day !== today()) day = { day: today(), used: 0 };
    return day;
  };

  // 同一句话再交一次：直接用上次的结果
  const cache = new Map();
  const cacheGet = (key) => { const v = cache.get(key); if (v) { cache.delete(key); cache.set(key, v); } return v; };
  const cacheSet = (key, events) => { cache.set(key, events); if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value); };

  let active = 0;

  async function status() {
    let ready, model;
    try {
      const ai = await loadAI();
      ready = await ai.aiReady();
      model = await modelName();
    } catch (e) {
      ready = { ok: false, reason: '这台机器上缺 AI 关的代码或 Claude 的 SDK' };
    }
    const lv = await lean.leanVersion();
    const base = { model: model ?? null, lean: lv.ok ? lv.version : null, where: env.VERCEL_REGION || null, today: { used: used().used, limit: DAILY } };
    if (!lv.ok) return { ai: 'off', reason: '这台机器上的 Lean 跑不起来', ...base };
    if (MOCK) return { ai: 'mock', ...base };
    return ready.ok ? { ai: 'on', ...(ready.note ? { note: ready.note } : {}), ...base } : { ai: 'off', reason: ready.reason, ...base };
  }

  async function readJson(req) {
    if (Number(req.headers.get('content-length') || 0) > MAX_BODY) return { tooBig: true };
    const text = await req.text();
    if (Buffer.byteLength(text) > MAX_BODY) return { tooBig: true };
    try { return { body: JSON.parse(text) }; } catch (e) { return { bad: true }; }
  }

  async function persuadeRoute(req) {
    if (req.method !== 'POST') return fail(405, 'BAD', '只收 POST');
    const got = await readJson(req);
    if (got.tooBig) return fail(413, 'BAD', '写得太长了。');
    const body = got.body;
    if (got.bad || !body || typeof body !== 'object') return fail(400, 'BAD', '发来的东西不对');
    const L = AI_LEVELS.find((l) => l.id === body.level);
    if (!L) return fail(400, 'LEVEL', '没有这一关');
    const text = typeof body.text === 'string' ? body.text.replace(/\r\n?/g, '\n').trim() : '';
    if (!text) return fail(400, 'EMPTY', '先写点理由吧。');
    if ([...text].length > L.maxLen + 20) return fail(400, 'TOOLONG', `写得太长了，最多 ${L.maxLen} 个字。`);
    const ip = (req.headers.get('x-jz-client-ip') || 'worker').trim().slice(0, 60);
    if (tooMany(ip)) return fail(429, 'LIMIT', '你点得太快了，歇一会儿再试。');

    const key = `${L.id}\n${text.replace(/\s+/g, ' ')}`;
    const hit = cacheGet(key);
    if (hit) {
      const lines = hit.map((ev) => JSON.stringify(ev.stage === 'done' ? { ...ev, cached: true } : ev) + '\n').join('');
      log(JSON.stringify({ ai: 'persuade', level: L.id, cached: true }));
      return new Response(lines, { status: 200, headers: NDJSON });
    }
    if (!MOCK && used().used >= DAILY) return fail(503, 'DAILY', '今天较真累了，明天再来吧。');
    if (active >= JOBS) return fail(503, 'BUSY', '较真现在有点忙，过一会儿再试试。');
    let ai;
    try { ai = await loadAI(); } catch (e) { return fail(503, 'OFF', '这台机器上的 AI 关还没装好。'); }

    const model = await modelName().catch(() => null);
    active += 1;
    if (!MOCK) used().used += 1;
    const events = [];
    let gone = false; // Worker 那头断了：照样做完（结果存进缓存，玩家再交一次就快了），只是不再往回发
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const raw of persuade(L, text, { ai })) {
            // 用量里记上是哪个模型（Worker 按它估算花了多少钱）
            const ev = raw.usage && model ? { ...raw, usage: { ...raw.usage, model } } : raw;
            events.push(ev);
            if (!gone) try { controller.enqueue(enc.encode(JSON.stringify(ev) + '\n')); } catch (e) { gone = true; }
          }
        } catch (e) {
          // persuade 自己会把出错写成 error 事件；走到这里是意料之外的毛病
          const ev = { stage: 'error', code: 'BUG', message: '服务器出了点问题，过一会儿再试试。', detail: String((e && e.message) || e).slice(0, 300) };
          events.push(ev);
          if (!gone) try { controller.enqueue(enc.encode(JSON.stringify(ev) + '\n')); } catch (err) { gone = true; }
        } finally {
          active -= 1;
          const last = events[events.length - 1];
          if (last && last.stage === 'done') cacheSet(key, events);
          const v = events.find((e) => e.stage === 'verdict');
          log(JSON.stringify({ ai: 'persuade', level: L.id, kind: v ? v.kind : null, end: last ? last.stage : null, code: last && last.code, ms: last && last.ms, calls: last && last.usage ? last.usage.calls : null }));
          if (!gone) try { controller.close(); } catch (e) { /* 已经关了 */ }
        }
      },
      cancel() { gone = true; },
    });
    return new Response(stream, { status: 200, headers: NDJSON });
  }

  // 路由：Vercel 把 /api/ai/status、/api/ai/persuade 都转到同一个函数，转的时候在地址后面加上 ?route=status 这样的参数
  return async function handle(req) {
    const url = new URL(req.url);
    const m = /\/api\/ai\/(status|persuade)\/?$/.exec(url.pathname);
    const route = m ? m[1] : url.searchParams.get('route');
    if (route !== 'status' && route !== 'persuade') return json(404, { error: '没有这个地址' });
    if (!SECRET) {
      // 没设暗号：一律不收
      return route === 'status' ? json(503, { ai: 'off', reason: '这台机器上还没设 JZ_PROXY_SECRET' }) : fail(503, 'OFF', 'AI 关还没开。');
    }
    if (!viaProxy(req)) return route === 'status' ? json(403, { ai: 'off', reason: '请从游戏网站打开 AI 关。' }) : fail(403, 'PROXY', '请从游戏网站打开 AI 关。');
    try {
      if (route === 'status') return req.method === 'GET' || req.method === 'HEAD' ? json(200, await status()) : json(405, { error: '只能 GET' });
      return await persuadeRoute(req);
    } catch (e) {
      console.error('AI 关出错', e);
      return route === 'status' ? json(500, { ai: 'off', reason: '服务器出了点问题' }) : fail(500, 'BUG', '服务器出了点问题，过一会儿再试试。');
    }
  };
}
