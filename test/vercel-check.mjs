// 检查 Vercel 上的 AI 关接口（api/ai.mjs → server/ai/web.mjs）：在本机照 Vercel 的样子调用（网页标准的 Request → Response），
// 用模拟的较真（不调 Claude，不用 key）和 vercel/lean/ 里精简过的 Lean。
// 先打好 Lean：node vercel/build.mjs（或 JZ_LEAN_TARBALL=下载好的包 node vercel/build.mjs），再 node test/vercel-check.mjs
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, copyFileSync, chmodSync, symlinkSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const LEAN = join(root, 'vercel/lean/bin/lean');
if (!existsSync(LEAN)) {
  console.error('vercel/lean/ 里还没有 Lean：先跑 node vercel/build.mjs');
  process.exit(1);
}
process.env.LEAN = LEAN;
const { createHandler } = await import('../server/ai/web.mjs');
const { AI_LEVELS } = await import('../src/levels-ai.mjs');

const checks = [];
const ok = (cond, msg, extra) => { checks.push(!!cond); console.log((cond ? '✓ ' : '✗ ') + msg + (!cond && extra !== undefined ? `\n    ${JSON.stringify(extra).slice(0, 500)}` : '')); };
const SECRET = 'test-secret-0123456789abcdef';
const BASE = 'https://jiaozhen-ai.example.vercel.app';
const PASS = '小明和小红手上都没有口子，谁打碎了花瓶谁手上就有口子，所以不是小明也不是小红。花瓶是他们中的一个人打碎的，那就只能是小刚。';
const quiet = () => {};

const req = (path, { method = 'GET', secret = SECRET, body, ip = '203.0.113.7', headers = {} } = {}) => new Request(BASE + path, {
  method,
  headers: { ...(secret ? { 'X-JZ-Proxy-Secret': secret } : {}), ...(ip ? { 'X-JZ-Client-IP': ip } : {}), ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
  body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
});
// 读 NDJSON：每一行什么时候到的也记下
async function events(res) {
  const t0 = Date.now(), out = [], dec = new TextDecoder();
  let buf = '';
  const rd = res.body.getReader();
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) > -1) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (line) out.push({ ...JSON.parse(line), _t: Date.now() - t0 }); }
  }
  if (buf.trim()) out.push({ ...JSON.parse(buf), _t: Date.now() - t0 });
  return out;
}

const env = { JZ_PROXY_SECRET: SECRET, JZ_AI_MOCK: '1' };
const H = createHandler({ env, log: quiet });

console.log('— 暗号 —');
let r = await H(req('/api/ai/status', { secret: null }));
ok(r.status === 403 && (await r.json()).ai === 'off', '不带暗号：/api/ai/status 回 403');
r = await H(req('/api/ai/status', { secret: SECRET.replace(/.$/, 'x') }));
ok(r.status === 403, '暗号差一个字：403');
r = await H(req('/api/ai/status', { secret: SECRET + 'x' }));
ok(r.status === 403, '暗号长一个字：403');
r = await H(req('/api/ai/persuade', { method: 'POST', secret: null, body: { level: 'A1', text: PASS } }));
let evs = await events(r);
ok(r.status === 403 && evs.length === 1 && evs[0].stage === 'error' && evs[0].code === 'PROXY', '不带暗号来作答：403，回一行出错的事件', evs);
const H0 = createHandler({ env: { JZ_AI_MOCK: '1' }, log: quiet });
r = await H0(req('/api/ai/status'));
ok(r.status === 503 && /JZ_PROXY_SECRET/.test((await r.json()).reason), '这台机器上没设 JZ_PROXY_SECRET：一律不收（503）');
r = await H0(req('/api/ai/persuade', { method: 'POST', body: { level: 'A1', text: PASS } }));
evs = await events(r);
ok(r.status === 503 && evs[0].code === 'OFF', '没设暗号时作答也不收');

console.log('— 状态 —');
r = await H(req('/api/ai/status'));
const st = await r.json();
ok(r.status === 200 && st.ai === 'mock' && st.lean === '4.35.0', '/api/ai/status：模拟模式，Lean 4.35.0（vercel/lean/ 里精简过的）', st);
ok(r.headers.get('cache-control').includes('no-store'), '状态不让缓存');
r = await H(req('/api/ai?route=status'));
ok(r.status === 200 && (await r.json()).ai === 'mock', 'Vercel 转过来的样子（/api/ai?route=status）也认');
r = await H(req('/api/ai/other'));
ok(r.status === 404, '别的地址 404');
r = await H(req('/api/ai/status', { method: 'POST', body: {} }));
ok(r.status === 405, 'POST /api/ai/status：405');

console.log('— 作答 —');
const bad = async (opts, code, err, msg) => {
  const res = await H(req('/api/ai/persuade', { method: 'POST', ...opts }));
  const e = await events(res);
  ok(res.status === code && e.length === 1 && e[0].stage === 'error' && e[0].code === err, msg, { status: res.status, e });
};
await bad({ method: 'GET', body: undefined }, 405, 'BAD', 'GET /api/ai/persuade：405');
await bad({ body: '{不是 JSON' }, 400, 'BAD', '不是 JSON：400');
await bad({ body: { level: 'Z9', text: PASS } }, 400, 'LEVEL', '没有这一关：400');
await bad({ body: { level: 'A1', text: '   ' } }, 400, 'EMPTY', '空的：400');
await bad({ body: { level: 'A1', text: '花'.repeat(400) } }, 400, 'TOOLONG', '写得太长：400');
await bad({ body: { level: 'A1', text: 'x'.repeat(9000) } }, 413, 'BAD', '发来的东西超过 8 KB：413');

let t0 = Date.now();
r = await H(req('/api/ai/persuade', { method: 'POST', body: { level: 'A1', text: PASS, sid: 'abcdefgh12' } }));
ok(r.status === 200 && /x-ndjson/.test(r.headers.get('content-type')), '作答：200，一行一个 JSON');
ok(/no-transform/.test(r.headers.get('cache-control') || ''), '加了 no-transform（别让中间的服务器攒着一起发）');
evs = await events(r);
const stages = evs.map((e) => e.stage);
const done = evs.find((e) => e.stage === 'done');
const verdict = evs.find((e) => e.stage === 'verdict');
ok(stages[0] === 'read' && stages.includes('formal') && verdict && verdict.kind === 'pass' && stages.includes('proof') && done, '一路走完：读 → 翻译 → 判定（说服了）→ 证明 → 完', stages);
ok(evs[0]._t + 150 < done._t, `边做边发：第一行 ${evs[0]._t} ms 就到了，最后一行 ${done._t} ms`, evs.map((e) => [e.stage, e._t]));
ok(done.usage && typeof done.usage.calls === 'number' && !done.cached, '完的事件带着用量（给 Worker 记账），不是缓存', done);
const firstMs = Date.now() - t0;

t0 = Date.now();
r = await H(req('/api/ai/persuade', { method: 'POST', body: { level: 'A1', text: `  ${PASS}\n` } }));
const evs2 = await events(r);
const done2 = evs2.find((e) => e.stage === 'done');
ok(done2 && done2.cached === true && evs2.find((e) => e.stage === 'verdict').kind === 'pass', '同一句话再交一次：直接用上次的结果（cached: true）');
ok(Date.now() - t0 < Math.max(200, firstMs / 2), `缓存的快：${Date.now() - t0} ms（第一次 ${firstMs} ms）`);

// 第 27 关起的 AI 关也认（Vercel 上的函数要和网页一起重新部署，才认得新关）
const MORE = {
  A2: '小明去了公园。小红说小明去她就去，所以小红也去了。小刚说小红去他就去，所以小刚也去了。',
  A3: '小刚不是坐公交就是骑车来的。坐公交的都迟到了，骑车的也都迟到了，所以小刚肯定迟到了。',
  A4: '小明说是小红吃的，小红说不是她吃的，这两句话正好相反，所以他俩里正好有一个人说了真话。只有一个人说了真话，所以小刚说的是假话。小刚说不是他吃的，所以就是小刚吃的。',
};
for (const [k, L] of AI_LEVELS.slice(1).entries()) {
  r = await H(req('/api/ai/persuade', { method: 'POST', ip: `192.0.2.${10 + k}`, body: { level: L.id, text: MORE[L.id] || '所以是小刚。' } }));
  const e = await events(r);
  const v = e.find((x) => x.stage === 'verdict');
  ok(r.status === 200 && MORE[L.id] && v && v.kind === 'pass' && e.some((x) => x.stage === 'proof'), `第 ${L.no} 关（${L.id} ${L.name}）：说服了，证明也写了`, e.map((x) => x.stage + ':' + (x.kind || x.code || '')));
}

console.log('— 限速和上限 —');
const H2 = createHandler({ env: { ...env, JZ_AI_PER_MIN: '2' }, log: quiet });
const codes = [];
for (let k = 0; k < 3; k++) {
  const res = await H2(req('/api/ai/persuade', { method: 'POST', ip: '198.51.100.1', body: { level: 'A1', text: `所以是小刚。${k}` } }));
  const e = await events(res);
  codes.push(res.status === 429 ? e[0].code : res.status);
}
ok(codes[0] === 200 && codes[1] === 200 && codes[2] === 'LIMIT', '同一个玩家每分钟最多 JZ_AI_PER_MIN 次（按 Worker 给的 X-JZ-Client-IP 算）', codes);
r = await H2(req('/api/ai/persuade', { method: 'POST', ip: '198.51.100.2', body: { level: 'A1', text: '所以是小刚。' } }));
ok(r.status === 200, '换一个玩家不受影响');
await events(r);

// 假装是真的较真（算钱的），其实还是模拟的：不联网
const mock = await import('../server/ai/mock.mjs');
const H3 = createHandler({ env: { JZ_PROXY_SECRET: SECRET, JZ_AI_DAILY: '1' }, log: quiet, ai: { ...mock, MODEL: () => 'fake-model' } });
r = await H3(req('/api/ai/status'));
const st3 = await r.json();
ok(st3.ai === 'on' && st3.model === 'fake-model' && st3.today.limit === 1, '真调模式的状态：on，报模型名和今天的上限', st3);
r = await H3(req('/api/ai/persuade', { method: 'POST', body: { level: 'A1', text: '所以是小刚。' } }));
evs = await events(r);
ok(evs.some((e) => e.stage === 'done'), '今天第一次：照常作答');
r = await H3(req('/api/ai/persuade', { method: 'POST', body: { level: 'A1', text: '所以是小刚。' } }));
evs = await events(r);
ok(evs.find((e) => e.stage === 'done').cached === true, '用完次数以后，交过的话还能从缓存里拿（不算钱）');
r = await H3(req('/api/ai/persuade', { method: 'POST', body: { level: 'A1', text: '所以是小明。' } }));
evs = await events(r);
ok(r.status === 503 && evs[0].code === 'DAILY', '这台机器今天的次数用完：503 DAILY', evs);

console.log('— api/ai.mjs（Vercel 的入口）—');
// 另开一个进程：不设 LEAN，看入口自己找到 vercel/lean/ 里的 Lean
const probe = (file, extraEnv = {}) => spawnSync(process.execPath, ['--input-type=module', '-e', `
  const m = await import(${JSON.stringify(new URL(`file://${file}`).href)});
  const res = await m.default.fetch(new Request('https://x.vercel.app/api/ai/status', { headers: { 'X-JZ-Proxy-Secret': 's3cret' } }));
  console.log(JSON.stringify({ status: res.status, body: await res.json(), lean: process.env.LEAN }));
`], { encoding: 'utf8', env: { PATH: process.env.PATH, JZ_PROXY_SECRET: 's3cret', JZ_AI_MOCK: '1', ...extraEnv }, timeout: 60000 });
let p = probe(join(root, 'api/ai.mjs'));
let out = (() => { try { return JSON.parse(p.stdout.trim().split('\n').pop()); } catch (e) { return { err: p.stdout + p.stderr }; } })();
ok(out.status === 200 && out.body.lean === '4.35.0' && out.lean === LEAN, '入口自己用上 vercel/lean/bin/lean', out);

// Lean 丢了“可执行”标记时：拷到 /tmp 再跑
const T = mkdtempSync(join(tmpdir(), 'jz-vercel-'));
mkdirSync(join(T, 'api'));
copyFileSync(join(root, 'api/ai.mjs'), join(T, 'api/ai.mjs'));
symlinkSync(join(root, 'server'), join(T, 'server'));
symlinkSync(join(root, 'src'), join(T, 'src'));
mkdirSync(join(T, 'vercel/lean/bin'), { recursive: true });
symlinkSync(join(root, 'vercel/lean/lib'), join(T, 'vercel/lean/lib'));
copyFileSync(LEAN, join(T, 'vercel/lean/bin/lean'));
chmodSync(join(T, 'vercel/lean/bin/lean'), 0o644);
p = probe(join(T, 'api/ai.mjs'));
out = (() => { try { return JSON.parse(p.stdout.trim().split('\n').pop()); } catch (e) { return { err: p.stdout + p.stderr }; } })();
ok(out.status === 200 && out.body.lean === '4.35.0' && out.lean === '/tmp/jz-lean/bin/lean', 'Lean 没有可执行标记时，拷到 /tmp 照样能跑', out);
rmSync(T, { recursive: true, force: true });
rmSync('/tmp/jz-lean', { recursive: true, force: true });

const pass = checks.filter(Boolean).length;
console.log(`\n${pass}/${checks.length} 项通过`);
process.exit(pass === checks.length ? 0 : 1);
