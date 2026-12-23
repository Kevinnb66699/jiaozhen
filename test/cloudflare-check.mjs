// 检查 Cloudflare 版（cloudflare/）：在本机用 wrangler dev 跑 Worker（D1 用本地模拟库），无头 Chrome 在上面玩，
// 看记录有没有按“每人一行、每人每关一行”写进 D1；再试坏请求、晚到的旧记录、预览不发、/admin 的密码、CSV 和汇总报告。
// 地址都在 /jiaozhen 下：也试搬家前的旧地址（根路径、/admin、/ai、/api/log）怎么跳、旧键名的存档怎么搬，和根路径的 Worker（root/）。
// 每日一题（/jiaozhen/daily，静态网页）：网页对、开始页的“每日一题”按钮点得过去、左上角回得来。
// AI 关：Worker 后面接的是本机起的 server/ai/web.mjs（和 Vercel 上的一样，较真是模拟的、Lean 是真的），
// 看 /ai 网页、转发（暗号、玩家地址、不带 cookie 和密码）、一行行流回、用量和结果记进 D1、同一句话用存下的结果、每天上限、/admin/ai。
// 用法：cd cloudflare && npm install，回到上一层，CHROME=/path/to/chrome node test/cloudflare-check.mjs
// （Lean 用 vercel/lean/ 里的，没有就用 LEAN 环境变量或 PATH 里的 lean）
import puppeteer from 'puppeteer-core';
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CH3_LEVELS } from '../src/levels-ch3.mjs';
import { api as pageApi, findFrame, wait, squash } from './lib-page.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const CF = join(root, 'cloudflare');
const WRANGLER = join(CF, 'node_modules/wrangler/bin/wrangler.js');
const STATE = mkdtempSync(join(tmpdir(), 'jz-cf-'));
const PORT = 19000 + Math.floor(Math.random() * 1000);
const BASE = `http://127.0.0.1:${PORT}`;
const PW = 'pw-' + Math.random().toString(36).slice(2);
const NEEDS = Object.fromEntries(CH3_LEVELS.map((L) => [L.id, L.needs]));
const KEY = 'jiaozhen_d_v2', OLD_KEY = 'jiaozhen-d-v2'; // 2026-12-15 起键名以 jiaozhen_ 开头，旧键名的存档打开时搬过来
const J = '/jiaozhen';
const NOTE = '你的作答会自动发给主持人'; // 开始页原来最下面的一行灰字，2026-12-21 去掉了
const ENV = { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true', NO_COLOR: '1' };
const AI_SECRET = 'ai-' + Math.random().toString(36).slice(2);
// 较真改过的时间（AI_CACHE_SINCE）：设成一天前，再放一行两天前判的结果，看同一句话会不会重新判
const DAY = 24 * 3600e3;
const SINCE = new Date(Date.now() - DAY).toISOString().slice(0, 19) + 'Z', OLD_AT = new Date(Date.now() - 2 * DAY).toISOString();

// AI 关那头：本机起一个 server/ai/web.mjs（Vercel 上跑的就是它），记下收到的请求。
// 较真用模拟的说法，但每次“调用 Claude”都报一点用量，看 Worker 记账和每天上限对不对
if (!process.env.LEAN && existsSync(join(root, 'vercel/lean/bin/lean'))) process.env.LEAN = join(root, 'vercel/lean/bin/lean');
const { createHandler } = await import('../server/ai/web.mjs');
const mock = await import('../server/ai/mock.mjs');
const U = { input_tokens: 1000, output_tokens: 200, cache_read_input_tokens: 3000, cache_creation_input_tokens: 0 };
const withUsage = (f) => async (...a) => ({ ...(await f(...a)), usage: U });
const billedAI = { ...mock, MODEL: () => 'test-model', formalize: withUsage(mock.formalize), explain: withUsage(mock.explain), prove: withUsage(mock.prove) };
const aiHandle = createHandler({ env: { JZ_PROXY_SECRET: AI_SECRET, JZ_AI_PER_MIN: '30' }, log: () => {}, ai: billedAI });
const aiSeen = [];
let aiMode = 'ok'; // 第 7 节用：html（回一个出错网页）、cut（发一行就断）
const aiServer = createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = Buffer.concat(chunks);
  aiSeen.push({ method: req.method, url: req.url, headers: req.headers, body: body.toString() });
  if (aiMode === 'html') { res.writeHead(500, { 'Content-Type': 'text/html' }); res.end('<h1>500</h1>'); return; }
  if (aiMode === 'cut') { res.writeHead(200, { 'Content-Type': 'application/x-ndjson' }); res.write('{"stage":"read"}\n'); setTimeout(() => res.destroy(), 100); return; }
  const { host, connection, 'content-length': _len, ...headers } = req.headers;
  const response = await aiHandle(new Request(`http://127.0.0.1${req.url}`, { method: req.method, headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : body }));
  res.writeHead(response.status, Object.fromEntries(response.headers));
  if (response.body) for await (const chunk of response.body) res.write(chunk);
  res.end();
});
await new Promise((ok) => aiServer.listen(0, '127.0.0.1', ok));
const AI_ORIGIN = `http://127.0.0.1:${aiServer.address().port}`;

const checks = [];
const errors = [];
const ok = (cond, msg, extra) => { checks.push(!!cond); console.log((cond ? '✓ ' : '✗ ') + msg + (!cond && extra !== undefined ? `\n    ${JSON.stringify(extra).slice(0, 400)}` : '')); };
const wr = (...args) => execFileSync(process.execPath, [WRANGLER, ...args], { cwd: CF, env: ENV, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const sql = (q) => JSON.parse(wr('d1', 'execute', 'jiaozhen', '--local', '--persist-to', STATE, '--json', '--command', q))[0].results;
const auth = (pw = PW) => ({ Authorization: 'Basic ' + Buffer.from('admin:' + pw).toString('base64') });

// ---- 打包、建表、起 wrangler dev ----
execFileSync(process.execPath, [join(CF, 'scripts/build-site.mjs')], { stdio: 'inherit' });
wr('d1', 'migrations', 'apply', 'jiaozhen', '--local', '--persist-to', STATE);
const dev = spawn(process.execPath, [WRANGLER, 'dev', '--local', '--ip', '127.0.0.1', '--port', String(PORT), '--persist-to', STATE,
  '--var', `ADMIN_PASSWORD:${PW}`, '--var', `AI_ORIGIN:${AI_ORIGIN}`, '--var', `AI_PROXY_SECRET:${AI_SECRET}`, '--var', 'AI_DAILY:4', '--var', `AI_CACHE_SINCE:${SINCE}`,
  '--show-interactive-dev-session=false'], { cwd: CF, env: ENV, stdio: ['ignore', 'pipe', 'pipe'] });
let devOut = '';
dev.stdout.on('data', (d) => { devOut += d; });
dev.stderr.on('data', (d) => { devOut += d; });
for (let i = 0; i < 300 && !devOut.includes('Ready on'); i++) await wait(100);
ok(devOut.includes('Ready on'), 'wrangler dev 起来了');

try {
  const r = (path, opt) => fetch(BASE + path, opt);
  const post = (body) => r(J + '/api/log', { method: 'POST', body, headers: { 'Content-Type': 'text/plain' } });
  const goes = async (path, opt = {}) => { const res = await r(path, { ...opt, redirect: 'manual' }); const to = res.headers.get('location'); return { status: res.status, to: to && new URL(to, BASE).href.slice(BASE.length) }; };

  // ---- 1. 直接发请求 ----
  ok((await (await r(J + '/health')).text()) === 'ok', '/jiaozhen/health 回 ok');
  const home = await r(J + '/');
  const html = await home.text();
  ok(home.status === 200 && html.includes('<meta name="jz-log" content="/jiaozhen/api/log">') && html.includes('完整版（三章 25 关）'), '/jiaozhen/ 是完整版游戏，网页里带着收记录的地址 /jiaozhen/api/log');
  ok(html.includes(`var KEY = "${KEY}", OLD = "${OLD_KEY}"`), `网页存记录用 ${KEY}，会把旧键名 ${OLD_KEY} 的存档搬过来`);
  ok(html.includes('<meta name="jz-ai-page" content="/jiaozhen/ai">') && html.includes('window.JZNEXT'), '游戏接上了 AI 关：第 25 关之后去 /jiaozhen/ai');
  ok(html.includes('<meta name="jz-daily-page" content="/jiaozhen/daily">'), '游戏知道每日一题在 /jiaozhen/daily（开始页有“每日一题”按钮）');
  const daily = await r(J + '/daily');
  const dailyHtml = await daily.text();
  const dailyData = JSON.parse((dailyHtml.match(/window\.JZ_AI = (\{.*?\});<\/script>/s) || [])[1] || 'null');
  ok(daily.status === 200 && dailyData && dailyData.daily && !dailyData.daily.preview && dailyData.levels.length >= 30 && dailyHtml.includes('<meta name="jz-home" content="/jiaozhen/">'),
    `GET /jiaozhen/daily：每日一题的网页（${dailyData ? dailyData.levels.length : '?'} 天，第 1 天 ${dailyData && dailyData.daily ? dailyData.daily.start : '?'}），左上角回 /jiaozhen/`, { status: daily.status });
  const dailyFile = await goes(J + '/daily.html');
  ok(dailyFile.status >= 301 && dailyFile.status <= 308 && dailyFile.to === J + '/daily', '/jiaozhen/daily.html 跳到 /jiaozhen/daily', dailyFile);
  const slash = await goes(J);
  ok(slash.status >= 301 && slash.status <= 308 && slash.to === J + '/', `/jiaozhen 跳到 /jiaozhen/（${slash.status}）`, slash);
  ok((await (await r('/robots.txt')).text()).includes('Disallow: /'), 'robots.txt 不让搜索引擎收录');
  const pre = await r(J + '/api/log', { method: 'OPTIONS' });
  ok(pre.status === 204 && pre.headers.get('access-control-allow-origin') === '*', 'OPTIONS 允许别的网页发过来');
  ok((await r(J + '/api/log')).status === 405, 'GET /jiaozhen/api/log 不收');
  ok((await post('不是 JSON')).status === 400, '不是 JSON 的不收');
  ok((await post(JSON.stringify({ v: 1, sid: "x'; DROP TABLE players;--", levels: [], record: { sid: "x'; DROP TABLE players;--", levels: {} } }))).status === 400, '编号不对的不收');
  ok((await post(JSON.stringify({ v: 1, sid: 'abcdefgh123', levels: [], record: { sid: 'other-sid-1', levels: {} } }))).status === 400, '编号和记录里的对不上的不收');
  ok((await post('x'.repeat(600 * 1024))).status === 413, '太大的不收');
  ok(sql('SELECT count(*) AS k FROM players')[0].k === 0, '坏请求一个都没存');

  // ---- 1a. 搬家前的旧地址：根路径和网页、后台 302 到 /jiaozhen 下，接口 307（带着内容过去）；别的地址 404 ----
  // 线上根路径归 play-home（root/），它和 jiaozhen 用同一份跳转规则（src/paths.mjs）；本机 wrangler dev 时由 jiaozhen 自己跳
  const moves = [['/', 302, J + '/'], ['/?s=L23', 302, J + '/?s=L23'], ['/index.html', 302, J + '/'], ['/admin', 302, J + '/admin'],
    ['/admin/results.csv?levels=all', 302, J + '/admin/results.csv?levels=all'], ['/ai', 302, J + '/ai'], ['/health', 302, J + '/health']];
  for (const [from, code, to] of moves) { const g = await goes(from); ok(g.status === code && g.to === to, `${from} ${code} 到 ${to}`, g); }
  const oldLog = await goes('/api/log', { method: 'POST', body: '{}', headers: { 'Content-Type': 'text/plain' } });
  ok(oldLog.status === 307 && oldLog.to === J + '/api/log', 'POST /api/log（还开着的旧网页）307 到 /jiaozhen/api/log', oldLog);
  const oldAi = await goes('/api/ai/persuade', { method: 'POST', body: '{}' });
  ok(oldAi.status === 307 && oldAi.to === J + '/api/ai/persuade', 'POST /api/ai/persuade 307 到 /jiaozhen/api/ai/persuade', oldAi);
  const followed = await r('/api/log', { method: 'POST', body: '不是 JSON', headers: { 'Content-Type': 'text/plain' } });
  ok(followed.redirected && followed.url === BASE + J + '/api/log' && followed.status === 400, '跟着 307 走，内容照样发到新地址（这里故意发坏的，新地址回 400）', [followed.status, followed.url]);
  ok((await r('/favicon.ico')).status === 204, '/favicon.ico 回 204（网页没有图标）');
  for (const p of ['/foo', '/jiaozhenx', '/api/other']) ok((await r(p)).status === 404, `${p} 回 404`);
  // 根路径的 Worker（root/）：同一份规则；它的配置接整个 play.s2i2.si，jiaozhen 的只接 /jiaozhen*（不能再写自定义域名，不然部署 jiaozhen 会把根路径抢回来）
  const home2 = (await import('../cloudflare/root/src/index.mjs')).default;
  const h1 = await home2.fetch(new Request('https://play.s2i2.si/'));
  const h2 = await home2.fetch(new Request('https://play.s2i2.si/api/log', { method: 'POST', body: '{}' }));
  const h3 = await home2.fetch(new Request('https://play.s2i2.si/robots.txt'));
  ok(h1.status === 302 && h1.headers.get('location') === 'https://play.s2i2.si/jiaozhen/' && h2.status === 307 && h2.headers.get('location') === 'https://play.s2i2.si/jiaozhen/api/log'
    && (await h3.text()).includes('Disallow: /'), 'root/ 的 Worker：/ 302 到 https://play.s2i2.si/jiaozhen/，POST /api/log 307 过去，robots.txt 不让收录');
  const jsonc = (f) => JSON.parse(readFileSync(join(CF, f), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  const cfgMain = jsonc('wrangler.jsonc'), cfgHome = jsonc('root/wrangler.jsonc');
  ok(JSON.stringify(cfgMain.routes) === JSON.stringify([{ pattern: 'play.s2i2.si/jiaozhen*', zone_name: 's2i2.si' }]) && cfgMain.assets.run_worker_first.every((p) => p.startsWith(J + '/')),
    'jiaozhen 的配置：只有路由 play.s2i2.si/jiaozhen*，没有自定义域名；先进 Worker 的地址都在 /jiaozhen 下', cfgMain.routes);
  const { cacheFrom } = await import('../cloudflare/src/ai.mjs');
  const T0 = Date.parse('2026-12-20T00:00:00Z'), M30 = new Date(T0 - 30 * DAY).toISOString();
  ok(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(cfgMain.vars.AI_CACHE_SINCE) && cacheFrom({ AI_CACHE_SINCE: '2026-12-19T05:00:00Z' }, T0) === '2026-12-19T05:00:00.000Z'
    && cacheFrom({}, T0) === M30 && cacheFrom({ AI_CACHE_SINCE: '不是时间' }, T0) === M30 && cacheFrom({ AI_CACHE_SINCE: '2026-01-01T00:00:00Z' }, T0) === M30,
    `同一句话用存下的结果：只用 AI_CACHE_SINCE（配置里是 ${cfgMain.vars.AI_CACHE_SINCE}）以后、最近 30 天判的；没设或写错就只看 30 天`);
  ok(cfgHome.name === 'play-home' && JSON.stringify(cfgHome.routes) === JSON.stringify([{ pattern: 'play.s2i2.si', custom_domain: true }]) && !cfgHome.d1_databases,
    'root/ 的配置：Worker play-home 接自定义域名 play.s2i2.si，不碰 D1', cfgHome.routes);

  // ---- 1b. AI 关：网页在 Cloudflare，作答转给 Vercel 那头（带暗号和玩家地址，不带 cookie 和密码），一行一行流回，记进 D1 ----
  const PASS = '小明和小红手上都没有口子，谁打碎了花瓶谁手上就有口子，所以不是小明也不是小红。花瓶是他们中的一个人打碎的，那就只能是小刚。';
  const readNd = async (res) => {
    const t0 = performance.now(), out = [], dec = new TextDecoder();
    let buf = '';
    const rd = res.body.getReader();
    for (;;) {
      const { done, value } = await rd.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) > -1) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (l) out.push({ ...JSON.parse(l), _t: performance.now() - t0 }); }
    }
    if (buf.trim()) out.push({ ...JSON.parse(buf), _t: performance.now() - t0 });
    return out;
  };
  const persuade = (text, headers = {}) => r(J + '/api/ai/persuade', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify({ level: 'A1', text, sid: 'testsid0001' }) });
  const aiRows = () => sql('SELECT * FROM ai_attempts ORDER BY id');

  const aiPage = await r(J + '/ai', { headers: { Cookie: 'a=b' } });
  const aiHtml = await aiPage.text();
  const aiHead = aiHtml.slice(0, aiHtml.indexOf('</head>'));
  ok(aiPage.status === 200 && aiHead.includes('<meta name="jz-ai" content="/jiaozhen/api/ai">') && aiHtml.includes('window.JZ_AI'), 'GET /jiaozhen/ai：AI 关的网页从 Cloudflare 发，接上了 AI，网页里加了接口地址 /jiaozhen/api/ai');
  ok(aiHead.includes('<meta name="jz-home" content="/jiaozhen/">'), 'AI 关的网页知道主游戏在 /jiaozhen/（左上角回开始页，最后一关玩完回结束页）');
  ok(aiSeen.length === 0, '网页不用问 Vercel');
  ok((await r(J + '/ai/')).status === 200, '/jiaozhen/ai/ 也能打开');
  const aiHtmlFile = await goes(J + '/ai.html');
  ok(aiHtmlFile.status >= 301 && aiHtmlFile.status <= 308 && aiHtmlFile.to === J + '/ai', '/jiaozhen/ai.html 跳到 /jiaozhen/ai', aiHtmlFile);

  const st = await r(J + '/api/ai/status', { headers: { Cookie: 'a=b', ...auth() } });
  const stj = await st.json();
  ok(st.status === 200 && stj.ai === 'on' && stj.model === 'test-model' && stj.lean === '4.35.0' && stj.today.used === 0 && stj.today.limit === 4, 'GET /api/ai/status：问过 Vercel 那头，换上这里记的今天的次数', stj);
  let got = aiSeen.at(-1);
  ok(got.url === '/api/ai/status' && got.headers['x-jz-proxy-secret'] === AI_SECRET && !got.headers.cookie && !got.headers.authorization, '问状态时带着暗号，不带 cookie 和密码；转给 Vercel 的地址不带 /jiaozhen');

  const t0 = performance.now();
  const pr = await persuade(PASS, { Cookie: 'a=b', ...auth() });
  const evs = await readNd(pr);
  got = aiSeen.at(-1);
  ok(got.method === 'POST' && got.url === '/api/ai/persuade' && JSON.parse(got.body).text === PASS && JSON.parse(got.body).sid === 'testsid0001', 'POST /api/ai/persuade：关卡、理由、sid 转过去');
  ok(got.headers['x-jz-proxy-secret'] === AI_SECRET && 'x-jz-client-ip' in got.headers && !got.headers.cookie && !got.headers.authorization, '转过去时带着暗号和玩家地址，不带 cookie 和 /admin 的密码');
  ok(/x-ndjson/.test(pr.headers.get('content-type')) && /no-transform/.test(pr.headers.get('cache-control')), '作答回应是 NDJSON，加了 no-transform（不压缩）');
  const verdict = evs.find((e) => e.stage === 'verdict'), fin = evs.find((e) => e.stage === 'done');
  ok(verdict && verdict.kind === 'pass' && fin && evs.some((e) => e.stage === 'proof'), '一路走完：较真（模拟）翻译，Lean 判定“说服了”，写了证明', evs.map((e) => e.stage));
  ok(evs[0]._t + 150 < fin._t, `一行一行流回来，没攒到最后（第一行 ${Math.round(evs[0]._t)} 毫秒，最后一行 ${Math.round(fin._t)} 毫秒）`);
  ok(evs.every((e) => !('usage' in e) && !('detail' in e)), '发给网页的事件里没有用量和出错原文');
  await wait(300);
  let rows = aiRows();
  const row = rows[0] || {};
  ok(rows.length === 1 && row.state === 'done' && row.billed === 1 && row.kind === 'pass' && row.text === PASS && row.sid === 'testsid0001', '这次作答记进 D1 的 ai_attempts：判完了、说服了、算一次', rows);
  ok(row.calls >= 2 && row.input_tokens === 1000 * row.calls && Math.abs(row.cost_usd - 0.0086 * row.calls) < 1e-6 && row.model === 'test-model', `记了用量和估算的花费（${row.calls} 次调用，$${row.cost_usd}）`, row);
  ok(row.events && JSON.parse(row.events).every((e) => !('usage' in e)) && !Object.keys(row).some((k) => /ip/i.test(k)), '存下发给网页的结果（下次用），表里没有 IP');

  const seen = aiSeen.length;
  const again = await readNd(await persuade(`  ${PASS}\n`));
  await wait(300);
  rows = aiRows();
  ok(aiSeen.length === seen && again.find((e) => e.stage === 'done').cached === true && again.find((e) => e.stage === 'verdict').kind === 'pass', '同一句话再交（空白不同）：直接用 D1 里存的结果，不问 Vercel');
  ok(rows.length === 2 && rows[1].cached === 1 && rows[1].billed === 0, '用存下的结果也记一行，不算钱');

  // 在浏览器里交一句新的：网页经 Worker 拿到结果
  const aiBrowser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--no-proxy-server'] });
  try {
    const P = await aiBrowser.newPage();
    await P.evaluateOnNewDocument(() => { window.JZ_GUIDE_OFF = 1; }); // 新手指引由 test/guide-check.mjs 单独测，这里不出
    await P.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
    P.on('pageerror', (e) => errors.push(String(e)));
    P.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(m.text()); });
    // 开始页的“每日一题”按钮去 /jiaozhen/daily，每日一题左上角回开始页
    await P.goto(BASE + J + '/', { waitUntil: 'load' });
    await P.evaluate(() => localStorage.clear());
    await P.reload({ waitUntil: 'load' });
    const dailyBtn = await P.waitForFunction(() => { for (const f of [document, ...[...document.querySelectorAll('iframe')].map((x) => x.contentDocument)]) { const a = f && f.querySelector('a.jz-daily-btn'); if (a) return a; } return null; }, { timeout: 8000 }).catch(() => null);
    ok(dailyBtn && (await dailyBtn.evaluate((a) => a.getAttribute('href') === '/jiaozhen/daily' && a.textContent.includes('每日一题'))), '开始页有“每日一题”按钮，去 /jiaozhen/daily');
    if (dailyBtn) {
      await Promise.all([P.waitForNavigation({ waitUntil: 'load' }), dailyBtn.evaluate((a) => a.click())]);
      await P.waitForFunction(() => window.JZAI && window.JZAI.daily);
      const dv = await P.evaluate(() => ({ path: location.pathname, view: window.JZAI.view, back: (document.querySelector('.jz-back') || {}).getAttribute ? document.querySelector('.jz-back').getAttribute('href') : null, tag: (document.querySelector('.jz-tag-s') || {}).textContent }));
      ok(dv.path === '/jiaozhen/daily' && dv.back === '/jiaozhen/' && /每日一题/.test(dv.tag || ''), '点了打开每日一题（今天的题或往期），左上角回 /jiaozhen/', dv);
    }
    await P.goto(BASE + J + '/ai', { waitUntil: 'load' });
    // 搬家前存下的旧键名：编号、草稿、过关记号
    await P.evaluate(() => { localStorage.clear(); localStorage.setItem('jiaozhen-ai-sid', 'aoldsid0001x'); localStorage.setItem('jiaozhen-ai-draft-A1', '旧草稿'); localStorage.setItem('jiaozhen-ai-passed-A1', '1'); });
    await P.reload({ waitUntil: 'load' });
    await P.waitForFunction(() => window.JZAI && window.JZAI.state.status);
    ok(await P.evaluate(() => !window.JZAI.demo && window.JZAI.state.status.ai === 'on'), '浏览器里打开 /jiaozhen/ai：不是演示版，状态是接上了');
    const mig = await P.evaluate(() => ({ keys: Object.keys(localStorage).sort().join(), sid: localStorage.getItem('jiaozhen_ai_sid'), draft: document.getElementById('jz-text').value,
      rec: JSON.parse(localStorage.getItem('jiaozhen_ai_rec') || 'null'), dot: document.querySelector('.jz-pd.is-cur').className }));
    ok(mig.keys === 'jiaozhen_ai_draft_A1,jiaozhen_ai_rec,jiaozhen_ai_sid' && mig.sid === 'aoldsid0001x' && mig.draft === '旧草稿' && mig.rec && mig.rec.levels.A1.passed && /is-done/.test(mig.dot),
      'AI 关的旧键名搬到 jiaozhen_ai_ 开头的新键名，旧的删了；编号、草稿还在，过关记号搬进成绩记录 jiaozhen_ai_rec', mig);
    await P.evaluate(() => window.JZAI.setText('小刚手上有口子，所以是他打碎的。'));
    await P.evaluate(() => window.JZAI.submit());
    await P.waitForFunction(() => !window.JZAI.state.busy, { timeout: 60000 });
    const sheetText = await P.evaluate(() => (document.querySelector('.jz-sheet:not(.is-out)') || {}).innerText || '');
    ok(/这条场景里没说/.test(sheetText), '自己写一句（推出来的话当理由）：较真说“这条场景里没说”', sheetText.slice(0, 200));
    ok(JSON.parse(aiSeen.at(-1).body).sid === 'aoldsid0001x', '交作答带的还是搬过来的那个编号');
  } finally {
    await aiBrowser.close();
  }

  ok((await readNd(await persuade('所以是小刚。'))).some((e) => e.stage === 'done'), '再交一句（今天第 3 次）');
  // 两天前（AI_CACHE_SINCE 以前，较真改过以前）判过的同一句话：不拿来用，重新问 Vercel
  const OLDT = '小明打碎了花瓶。';
  const oldEvents = JSON.stringify([{ stage: 'read' }, { stage: 'verdict', kind: 'pass', title: '旧的判定' }, { stage: 'done', ms: 1 }]);
  sql(`INSERT INTO ai_attempts (at, sid, level, text, text_key, state, billed, cached, kind, events) VALUES ('${OLD_AT}', 'oldsid00001', 'A1', '${OLDT}', '${OLDT}', 'done', 0, 0, 'pass', '${oldEvents}')`);
  const seen3 = aiSeen.length;
  const fresh = await readNd(await persuade(OLDT));
  const freshV = fresh.find((e) => e.stage === 'verdict'), freshD = fresh.find((e) => e.stage === 'done');
  ok(aiSeen.length === seen3 + 1 && freshV && freshV.kind === 'false' && freshD && !freshD.cached, '较真改过以前（AI_CACHE_SINCE 以前）判过的同一句话：不用旧结果，重新判（今天第 4 次）', fresh.map((e) => e.stage + ':' + (e.kind || '')));
  const seen2 = aiSeen.length;
  const capped = await persuade('小红打碎了花瓶。');
  const cappedEv = await readNd(capped);
  ok(capped.status === 503 && cappedEv.length === 1 && cappedEv[0].code === 'DAILY' && aiSeen.length === seen2, '最近 24 小时真调满 AI_DAILY 次：回“今天较真累了”，不再问 Vercel', cappedEv);
  const st2 = await (await r(J + '/api/ai/status')).json();
  ok(st2.today.used === 4, `状态里今天用了 ${st2.today.used} 次`);
  ok((await r(J + '/api/ai/persuade', { method: 'PUT' })).status === 405, 'AI 关不收 PUT');
  // 上面一共交了 6 次（被每天上限挡下的也算），第 7 次被限速挡下，连内容都不看
  const lim = await r(J + '/api/ai/persuade', { method: 'POST', body: '{不是 JSON' });
  ok(lim.status === 429 && (await readNd(lim))[0].code === 'LIMIT', '同一个地址一分钟交满 6 次：429“你点得太快了”', lim.status);
  ok(aiRows().length === 6, 'D1 里一共 6 行（5 次作答，加上放进去的那行旧结果；被上限和限速挡下的不记）');

  // /admin/ai
  ok((await r(J + '/admin/ai')).status === 401, '/jiaozhen/admin/ai 不带密码：401');
  const adm = await r(J + '/admin/ai', { headers: auth() });
  const admHtml = await adm.text();
  ok(adm.status === 200 && admHtml.includes(PASS) && admHtml.includes('说服了') && admHtml.includes('这条场景里没说') && /真调 Claude 4 次/.test(admHtml), '/jiaozhen/admin/ai：看得到每次写了什么、较真怎么判的、调了几次', admHtml.slice(admHtml.indexOf('<ul>'), admHtml.indexOf('</ul>')));
  ok(admHtml.includes(`只用 ${SINCE.slice(0, 16).replace('T', ' ')}（UTC）以后判的`), '/admin/ai 写明同一句话只用哪个时间以后判的结果');
  ok(admHtml.includes('href="/jiaozhen/admin"') && admHtml.includes('href="/jiaozhen/admin/ai.csv"') && !/href="\/admin/.test(admHtml), '/jiaozhen/admin/ai 里的链接都在 /jiaozhen 下');
  ok(/script-src|default-src 'none'/.test(adm.headers.get('content-security-policy') || ''), '/admin/ai 不许跑脚本');
  const aiCsvBytes = new Uint8Array(await (await r(J + '/admin/ai.csv', { headers: auth() })).arrayBuffer());
  const aiCsv = new TextDecoder().decode(aiCsvBytes);
  ok(aiCsvBytes[0] === 0xef && aiCsvBytes[1] === 0xbb && aiCsvBytes[2] === 0xbf && aiCsv.split('\r\n').filter(Boolean).length === 7 && aiCsv.includes('kind_title') && aiCsv.includes('说服了'), '/admin/ai.csv：带 BOM，一行一次作答', aiCsv.slice(0, 600));

  // ---- 2. /admin 要密码 ----
  ok((await r(J + '/admin')).status === 401 && (await r(J + '/admin')).headers.get('www-authenticate').startsWith('Basic'), '/jiaozhen/admin 不带密码：401，浏览器会弹登录框');
  ok((await r(J + '/admin', { headers: auth('wrong') })).status === 401, '/jiaozhen/admin 密码不对：401');
  for (const p of ['/admin/results.csv', '/admin/report.md', '/admin/sessions.json']) ok((await r(J + p)).status === 401, `/jiaozhen${p} 不带密码：401`);
  const empty = await r(J + '/admin', { headers: auth() });
  ok(empty.status === 200 && (await empty.text()).includes('还没有人玩过'), '/jiaozhen/admin 密码对：能看，还没人玩');

  // ---- 3. 在上面玩：玩完二十关的人接着玩第 21 关，先错一次再过；第 22 关看提示、错一次就停下 ----
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    headless: true,
    args: ['--no-sandbox', '--no-proxy-server'],
  });
  const newPage = async (url) => {
    const P = await browser.newPage();
    await P.evaluateOnNewDocument(() => { window.JZ_GUIDE_OFF = 1; }); // 新手指引由 test/guide-check.mjs 单独测，这里不出
    await P.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    P.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(m.text()); });
    P.on('pageerror', (e) => errors.push(String(e)));
    await P.goto(url, { waitUntil: 'load' });
    const A = pageApi(P, await findFrame(P), { needs: NEEDS });
    await A.settle();
    return A;
  };
  let A = await newPage(BASE + J + '/');
  ok(!squash(await A.text()).includes(squash(NOTE)), '开始页不写“你的作答会自动发给主持人”（2026-12-21 起去掉了），照样自动上报（见下面）');
  // 搬家前在根路径玩的人：存档在旧键名 jiaozhen-d-v2 下，里面有匿名编号（localStorage 按域名分，/jiaozhen/ 读得到）
  const OLD_SID = 'oldsid-before-move-01';
  await A.F.evaluate((key, sid) => {
    localStorage.clear();
    const R = window.Jiaozhen.recorder();
    R.setTester('<b>小王</b>');
    const t = Date.now() - 3600e3;
    window.Jiaozhen.levels.slice(0, 20).forEach((L, k) => Object.assign(R.data.levels[L.id], { t0: t + k * 60e3, tEnd: t + k * 60e3 + 45e3, attempts: k === 2 ? 3 : 1, passed: true, log: k === 2 ? ['送礼物的人都收到了✗太松', '送礼物的人都收到了✗太松', '（之前玩过）✓'] : ['（之前玩过）✓'] }));
    R.data.startedAt = t;
    R.data.sid = sid;
    localStorage.setItem(key, JSON.stringify(R.data));
  }, OLD_KEY, OLD_SID);
  await A.P.reload({ waitUntil: 'load' });
  A = pageApi(A.P, await findFrame(A.P), { needs: NEEDS });
  await A.settle();
  await wait(1500);
  ok(sql('SELECT count(*) AS k FROM players')[0].k === 0, '只打开开始页不发');
  const movedKeys = await A.F.evaluate((key, old) => ({ old: localStorage.getItem(old), now: JSON.parse(localStorage.getItem(key) || 'null') }), KEY, OLD_KEY);
  ok(movedKeys.old === null && movedKeys.now && movedKeys.now.sid === OLD_SID && movedKeys.now.levels.L20.passed === true, `旧键名的存档搬到 ${KEY}，旧键删了，匿名编号没变`, movedKeys.old);
  await A.tap('继续第 21 关', true);
  await A.tapBlock(NEEDS.L21[0]);
  await A.tap('说服较真');
  await A.waitSheet();
  ok(squash(await A.sheet()).includes('理由还不够'), '第 21 关只放一张卡：较真说理由还不够');
  await A.tap('再改改');
  await A.tapBlock(NEEDS.L21[1]);
  await A.tap('说服较真');
  await A.waitSheet();
  ok(squash(await A.sheet()).includes('说服了！'), '再放一张：说服了');
  await wait(2000);
  const local = await A.F.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), KEY);
  let P = sql('SELECT * FROM players');
  ok(P.length === 1 && local && P[0].sid === local.sid && local.sid === OLD_SID, `D1 的 players 里有一行，编号就是搬过来的那个（${P.length}）`);
  let L21 = sql(`SELECT * FROM level_results WHERE level_id = 'L21'`)[0];
  ok(L21 && L21.n === 21 && L21.status === '通过' && L21.passed === 1 && L21.attempts === 2 && L21.retries === 1 && /✗理由不够$/.test(L21.last_wrong) && L21.time_sec >= 0,
    `第 21 关：通过、提交 2 次、重试 1 次，卡过的那一步是“理由不够”（${L21 && L21.last_wrong}），用时 ${L21 && L21.time_sec} 秒`);
  const L3 = sql(`SELECT * FROM level_results WHERE n = 3`)[0];
  ok(L3 && L3.attempts === 3 && L3.retries === 2 && L3.time_sec === 45 && L3.last_wrong === '送礼物的人都收到了✗太松', '之前玩的第 3 关：提交 3 次、重试 2 次、用时 45 秒，最后一次错的写清楚了');
  ok(P[0].passed === 21 && P[0].stop_at === 22 && P[0].levels_total === 25 && P[0].tester === '<b>小王</b>', `players：通过 21 关、停在第 22 关、一共 25 关、代号照存（${P[0].passed}/${P[0].stop_at}）`);
  await A.tap('下一关');
  await A.tap('提示');
  await A.tapBlock(NEEDS.L22[0]);
  await A.tap('说服较真');
  await A.waitSheet();
  await wait(2000);
  const L22 = sql(`SELECT * FROM level_results WHERE level_id = 'L22'`)[0];
  ok(L22 && L22.status === '未完成' && L22.passed === 0 && L22.attempts === 1 && L22.retries === 1 && L22.hints === 1 && L22.last_wrong.includes('✗') && L22.time_sec >= 0,
    `第 22 关卡住：未完成、错 1 次、看了 1 次提示、记下卡在哪一步（${L22 && L22.last_wrong}）`);
  ok(sql('SELECT count(*) AS k FROM level_results')[0].k === 22 && sql('SELECT count(*) AS k FROM players')[0].k === 1, '每人每关一行，只记玩到的 22 关；同一个人还是一行');

  // ---- 4. 同一份再发一次：只改 players 那一行；晚到的旧记录不覆盖 ----
  const sid = local.sid;
  const latest = JSON.parse(sql(`SELECT payload FROM players WHERE sid = '${sid}'`)[0].payload);
  const same = await post(JSON.stringify(latest));
  ok(same.status === 204 && same.headers.get('x-rows-written') !== null && Number(same.headers.get('x-rows-written')) <= 2, `同一份记录再发一次，几乎不用写（写了 ${same.headers.get('x-rows-written')} 行）`);
  const reports = () => sql(`SELECT reports FROM players WHERE sid = '${sid}'`)[0].reports;
  const before = reports();
  const viaOld = await r('/api/log', { method: 'POST', body: JSON.stringify(latest), headers: { 'Content-Type': 'text/plain' } });
  ok(viaOld.redirected && viaOld.status === 204 && reports() === before + 1, '旧网页发到旧地址 /api/log 的记录：跟着 307 到新地址，照样收下');
  const old = JSON.parse(JSON.stringify(latest));
  old.sentAt -= 3600e3;
  old.record.levels.L21.passed = false;
  ok((await post(JSON.stringify(old))).status === 204, '晚到的旧记录照常回 204');
  ok(sql(`SELECT status FROM level_results WHERE level_id = 'L21'`)[0].status === '通过' && sql('SELECT passed FROM players')[0].passed === 21, '晚到的旧记录没有盖掉新的');

  // ---- 5. 预览不发；换下一位试玩者是新编号 ----
  const PV = await newPage(BASE + J + '/?s=L23');
  ok(!squash(await PV.text()).includes(squash(NOTE)), '预览画面不写那句话');
  await PV.tapBlock('t1');
  await PV.tap('说服较真');
  await wait(2000);
  ok(sql('SELECT count(*) AS k FROM players')[0].k === 1, '预览里作答不发');
  await PV.P.close();
  await A.P.goto(BASE + J + '/', { waitUntil: 'load' });
  A = pageApi(A.P, await findFrame(A.P), { needs: NEEDS });
  await A.settle();
  await A.tap('换下一位试玩者');
  await A.tap('确定清空？再点一次');
  await A.tap('开始', true);
  await wait(2000);
  P = sql('SELECT * FROM players ORDER BY first_seen');
  const second = P.find((x) => x.sid !== sid);
  ok(P.length === 2 && second && second.stop_at === 1 && second.passed === 0, '换人以后是新编号、新的一行，停在第 1 关');
  ok(sql(`SELECT * FROM level_results WHERE sid = '${second.sid}'`).length === 1, '新玩家只进了第 1 关，只有一行');
  await browser.close();

  // ---- 6. 看结果 ----
  const page = await r(J + '/admin', { headers: auth() });
  const ph = await page.text();
  ok(page.status === 200 && ph.includes('2 位试玩者') && ph.includes('&lt;b&gt;小王&lt;/b&gt;') && !ph.includes('<b>小王</b>'), '/admin：两位试玩者，玩家写的字都转义了');
  const links = [...ph.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
  ok(links.length >= 5 && links.every((h) => h.startsWith(J + '/admin')), '/jiaozhen/admin 里的链接都在 /jiaozhen/admin 下', links);
  ok(ph.includes('看的是前 20 关') && ph.includes('<th title="生日（说服它）">21</th>') === false && ph.includes('匿名 ' + second.sid.slice(0, 6)), '/admin 默认只列前 20 关；没填代号的写“匿名”加编号前 6 位');
  ok(/class="ok" title="第 3 关 送礼物：通过，提交 3 次[^"]*">✓ 0:45<small>错2<\/small>/.test(ph), '/admin：第 3 关的格子写着 ✓ 0:45、错2');
  ok(page.headers.get('content-security-policy').includes("script-src 'nonce-") && page.headers.get('cache-control') === 'no-store', '/admin 有 CSP、不缓存');
  const pall = await (await r(J + '/admin?levels=all', { headers: auth() })).text();
  ok(pall.includes('<th title="生日（说服它）">21</th>') && /class="stuck"[^>]*>卡 /.test(pall) && pall.includes('第 22 关 光荣榜：1 人'), '/admin?levels=all：列出 25 关，第 22 关是“卡”，停在第 22 关 1 人');
  const c = await r(J + '/admin/results.csv?levels=all', { headers: auth() });
  const bytes = Buffer.from(await c.arrayBuffer()); // res.text() 会把开头的 BOM 吃掉，所以按字节看
  const text = bytes.toString('utf8').replace(/^﻿/, '');
  const lines = text.trim().split('\r\n');
  ok(c.headers.get('content-type').startsWith('text/csv') && bytes.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf])) && text.startsWith('匿名id,代号,第几关') && lines.length === 1 + 2 * 25,
    `CSV：开头有 BOM（Excel 认得出 UTF-8）、表头对、两人各 25 行（${lines.length - 1}）`);
  ok(lines.some((l) => l.includes(',21,L21,生日,说服它,通过,1,') && l.includes(',2,1,0,0,')), 'CSV：第 21 关一行是通过、提交 2 次、重试 1 次');
  ok(lines.filter((l) => l.includes(',没玩到,')).length === 3 + 24, 'CSV：没玩到的关也列出来（第一个人 3 关、第二个人 24 关）');
  const c20 = await (await r(J + '/admin/results.csv', { headers: auth() })).text();
  ok(c20.trim().split('\r\n').length === 1 + 2 * 20, 'CSV 默认只给前 20 关');
  const md = await (await r(J + '/admin/report.md?levels=all&tz=480', { headers: auth() })).text();
  ok(md.includes('# 《较真》试玩汇总') && md.includes('共 2 位试玩者（服务器收到 2 份') && md.includes('| 第21关 生日（说服它） | 1 | 1 | 0 | 0 |'), '汇总报告：和 summarize.mjs 一样，第 21 关的数字对');
  const md20 = await (await r(J + '/admin/report.md', { headers: auth() })).text();
  ok(!md20.includes('第21关'), '汇总报告默认只算前 20 关');
  const js = await r(J + '/admin/sessions.json', { headers: auth() });
  const arr = await js.json();
  ok(arr.length === 2 && arr[0].record && arr[0].receivedAt, '原始记录能整份导出');
  // ---- 7. AI 关没接上、Vercel 连不上或出错：直接调 Worker（不用 wrangler dev），回应的格式 AI 关网页都能显示 ----
  const worker = (await import('../cloudflare/src/worker.mjs')).default;
  const pending = [];
  const ctx = { waitUntil: (p) => pending.push(p), passThroughOnException() {} };
  const assetAsked = [];
  const ASSETS = { fetch: async (q) => { assetAsked.push(new URL(q.url).pathname); return new Response(readFileSync(join(CF, 'public/jiaozhen/ai.html'), 'utf8'), { headers: { 'Content-Type': 'text/html' } }); } };
  const call = (path, env, init) => worker.fetch(new Request('https://play.s2i2.si' + J + path, init), { ASSETS, ...env }, ctx);
  const demoPage = await call('/ai', {});
  const demoHtml = await demoPage.text();
  ok(demoPage.status === 200 && !demoHtml.slice(0, demoHtml.indexOf('</head>')).includes('<meta name="jz-ai"') && assetAsked.at(-1) === J + '/ai',
    '没接上 AI：/jiaozhen/ai 照样能打开，是演示版（网页里没有接口地址）；网页从静态文件 /jiaozhen/ai 取', assetAsked);
  const half = await call('/ai', { AI_ORIGIN });
  ok(!(await half.text()).slice(0, 12000).includes('<meta name="jz-ai"'), '只设了地址、没设暗号：也算没接上');
  const offSt = await call('/api/ai/status', { AI_ORIGIN });
  ok(offSt.status === 200 && (await offSt.json()).ai === 'off', '没接上时状态是 { ai: "off" }');
  const offP = await call('/api/ai/persuade', {}, { method: 'POST', body: '{}' });
  ok(offP.status === 503 && JSON.parse((await offP.text()).trim()).code === 'OFF', '没接上时交作答：回一行“AI 关还没开”');
  const on = { AI_ORIGIN, AI_PROXY_SECRET: AI_SECRET };
  const body = JSON.stringify({ level: 'A1', text: '所以是小明。' });
  const down = await call('/api/ai/persuade', { AI_ORIGIN: 'http://127.0.0.1:9', AI_PROXY_SECRET: 'x' }, { method: 'POST', body });
  const downEv = JSON.parse((await down.text()).trim());
  ok(down.status === 502 && downEv.code === 'NET', 'Vercel 连不上：502，回一行“连不上较真的服务器”');
  const downSt = await (await call('/api/ai/status', { AI_ORIGIN: 'http://127.0.0.1:9', AI_PROXY_SECRET: 'x' })).json();
  ok(downSt.ai === 'off' && /连不上/.test(downSt.reason), 'Vercel 连不上时状态是 off，说连不上');
  aiMode = 'html';
  const html500 = await call('/api/ai/persuade', on, { method: 'POST', body });
  ok(html500.status === 502 && JSON.parse((await html500.text()).trim()).code === 'NET', 'Vercel 回了出错网页：502，回一行出错的事件');
  aiMode = 'cut';
  const cut = await call('/api/ai/persuade', on, { method: 'POST', body });
  const cutText = await cut.text();
  const cutEv = cutText.trim().split('\n').map((l) => JSON.parse(l));
  ok(cutEv.length === 2 && cutEv[0].stage === 'read' && cutEv[1].code === 'NET', '转到一半断了：已经收到的照发，最后补一行“和较真的服务器断了”', cutEv);
  aiMode = 'ok';
  await Promise.allSettled(pending);
} finally {
  dev.kill();
  aiServer.close();
  await wait(500);
  rmSync(STATE, { recursive: true, force: true });
}
const bad = checks.filter((x) => !x).length;
console.log(`\n${checks.length - bad}/${checks.length} 项检查通过；控制台错误 ${errors.length} 个`);
for (const e of errors.slice(0, 10)) console.log('  ' + e);
process.exit(bad || errors.length ? 1 : 0);
