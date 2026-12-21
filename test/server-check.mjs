// 检查试玩服务器（server/server.mjs）和网页的自动收集：起一个服务器，用无头 Chrome 在上面玩，看记录有没有存对；
// 再试几种坏请求、预览不发、换人换编号、汇总报告的口令。双击打开的文件不发，开始页也不写那句话。
// 用法：node build/build-full.mjs 以后，CHROME=/path/to/chrome node test/server-check.mjs [完整版 html]
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { CH3_LEVELS } from '../src/levels-ch3.mjs';
import { api as pageApi, findFrame, wait, squash } from './lib-page.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const GAME = resolve(process.argv[2] || join(root, 'dist/jiaozhen-full.html'));
const DATA = mkdtempSync(join(tmpdir(), 'jz-server-'));
const SESS = join(DATA, 'sessions');
const PORT = 18000 + Math.floor(Math.random() * 1000);
const BASE = `http://127.0.0.1:${PORT}`;
const TOKEN = 'test-token-' + Math.random().toString(36).slice(2);
const NEEDS = Object.fromEntries(CH3_LEVELS.map((L) => [L.id, L.needs]));
const KEY = 'jiaozhen_d_v2';
const NOTE = '你的作答会自动发给主持人'; // 开始页原来最下面的一行灰字，2026-12-21 去掉了

const checks = [];
const errors = [];
const ok = (cond, msg) => { checks.push(!!cond); console.log((cond ? '✓ ' : '✗ ') + msg); };
const sessions = () => readdirSync(SESS).filter((f) => f.endsWith('.json'));

// ---- 起服务器 ----
const srv = spawn(process.execPath, [join(root, 'server/server.mjs'), '--port', String(PORT), '--host', '127.0.0.1', '--game', GAME, '--data', DATA],
  { env: { ...process.env, JZ_ADMIN_TOKEN: TOKEN }, stdio: ['ignore', 'pipe', 'pipe'] });
let srvOut = '';
srv.stdout.on('data', (d) => { srvOut += d; });
srv.stderr.on('data', (d) => { srvOut += d; });
for (let i = 0; i < 100 && !srvOut.includes('较真试玩服务器'); i++) await wait(50);
ok(srvOut.includes('较真试玩服务器'), '服务器起来了');

try {
  // ---- 1. 直接发请求 ----
  const r = (path, opt) => fetch(BASE + path, opt);
  ok((await (await r('/health')).text()) === 'ok', '/health 回 ok');
  const home = await r('/');
  const html = await home.text();
  ok(home.status === 200 && html.includes('<meta name="jz-log" content="/api/log">'), '首页是游戏，服务器在网页里加了收记录的地址');
  if (existsSync(join(root, 'dist/jiaozhen-ai.html'))) {
    const aiH = await (await r('/ai')).text();
    ok(html.includes('<meta name="jz-ai-page" content="/ai">') && aiH.includes('<meta name="jz-home" content="/">'),
      '游戏和 AI 关接上了：游戏里加了 AI 关的地址 /ai（第 25 关之后去），AI 关里加了主游戏的地址 /（玩完回来）');
  }
  const pre = await r('/api/log', { method: 'OPTIONS' });
  ok(pre.status === 204 && pre.headers.get('access-control-allow-origin') === '*', 'OPTIONS 允许别的网页发过来（双击打开的文件也能发）');
  const post = (body) => r('/api/log', { method: 'POST', body, headers: { 'Content-Type': 'text/plain' } });
  ok((await post('不是 JSON')).status === 400, '不是 JSON 的不收');
  ok((await post(JSON.stringify({ v: 1, sid: '../../etc/passwd', levels: [], record: { sid: '../../etc/passwd', levels: {} } }))).status === 400, '编号里有路径的不收');
  ok((await post(JSON.stringify({ v: 1, sid: 'abcdefgh123', levels: [], record: { sid: 'other-sid-1', levels: {} } }))).status === 400, '编号和记录里的对不上的不收');
  ok((await post('x'.repeat(600 * 1024))).status === 413, '太大的不收');
  ok(sessions().length === 0, '坏请求一个都没存');
  ok((await r('/api/summary')).status === 403 && (await r('/api/summary?token=wrong')).status === 403, '汇总报告没有口令或口令不对时不给看');
  ok((await r('/nope')).status === 404, '别的地址回 404');

  // ---- 2. 在服务器上玩：玩完二十关的人接着玩第 21 关 ----
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    headless: true,
    args: ['--no-sandbox', '--no-proxy-server', '--allow-file-access-from-files'],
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
  let A = await newPage(BASE + '/');
  ok(!squash(await A.text()).includes(squash(NOTE)), '开始页不写“你的作答会自动发给主持人”（2026-12-21 起去掉了），照样自动上报（见下面）');
  await A.F.evaluate((key) => {
    localStorage.clear();
    const R = window.Jiaozhen.recorder();
    R.setTester('老玩家');
    const t = Date.now() - 3600e3;
    window.Jiaozhen.levels.slice(0, 20).forEach((L, k) => Object.assign(R.data.levels[L.id], { t0: t + k * 60e3, tEnd: t + k * 60e3 + 45e3, attempts: 1, passed: true, log: ['（之前玩过）✓'] }));
    R.data.startedAt = t;
    const d = JSON.parse(JSON.stringify(R.data));
    window.Jiaozhen.levels.slice(20).forEach((L) => { delete d.levels[L.id]; });
    localStorage.setItem(key, JSON.stringify(d));
  }, KEY);
  await A.P.reload({ waitUntil: 'load' });
  A = pageApi(A.P, await findFrame(A.P), { needs: NEEDS });
  await A.settle();
  ok(sessions().length === 0, '只打开开始页不发');
  await A.tap('继续第 21 关', true);
  ok(await A.solve('L21'), '第 21 关说服了较真');
  await wait(2000);
  let files = sessions();
  ok(files.length === 1, `玩了以后服务器收到一份记录（${files.length}）`);
  const saved = files.length ? JSON.parse(readFileSync(join(SESS, files[0]), 'utf8')) : {};
  const local = await A.F.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), KEY);
  ok(saved.sid && local && saved.sid === local.sid && files[0] === saved.sid + '.json', '记录的编号和浏览器里存的一样，文件名就是编号');
  const L21 = saved.record && saved.record.levels.L21;
  ok(L21 && L21.passed && L21.attempts === 1 && /✓$/.test(L21.log[0]) && saved.record.levels.L1.passed && saved.record.tester === '老玩家',
    '服务器存的记录：第 21 关通过、提交记录、之前的二十关和名字都在');
  ok(Array.isArray(saved.levels) && saved.levels.length === 25 && saved.levels[20].name === '生日' && String(saved.text).startsWith('《较真》完整版试玩结果（25 关）'),
    '记录里带着 25 关的名字和“复制结果”的文字');
  ok(saved.receivedAt && !JSON.stringify(saved).includes('127.0.0.1'), '服务器记下收到的时间，不记 IP');
  await A.tap('下一关');
  await A.tapBlock('h1');
  await wait(2000);
  const again = JSON.parse(readFileSync(join(SESS, files[0]), 'utf8'));
  ok(sessions().length === 1 && again.record.levels.L22.t0, '接着玩，同一位玩家的记录覆盖原来那份，不多出文件');

  // ---- 3. 预览不发 ----
  const PV = await newPage(BASE + '/?s=L23');
  ok(!squash(await PV.text()).includes(squash(NOTE)), '预览画面不写那句话');
  await PV.tapBlock('t1');
  await PV.tap('说服较真');
  await wait(2000);
  ok(sessions().length === 1, '预览里作答不发');
  await PV.P.close();

  // ---- 4. 换下一位试玩者：新编号 ----
  await A.P.goto(BASE + '/', { waitUntil: 'load' });
  A = pageApi(A.P, await findFrame(A.P), { needs: NEEDS });
  await A.settle();
  await A.tap('换下一位试玩者');
  await A.tap('确定清空？再点一次');
  await A.tap('开始', true);
  await wait(2000);
  files = sessions();
  const second = files.map((f) => JSON.parse(readFileSync(join(SESS, f), 'utf8'))).find((p) => p.sid !== saved.sid);
  ok(files.length === 2 && second && second.record.levels.L1.t0 && !second.record.levels.L21.passed, '换人以后是新编号、新记录（第二份）');
  await A.P.close();

  // ---- 5. 双击打开的文件：不发，也不写那句话 ----
  const FF = await newPage(pathToFileURL(GAME).href);
  ok(!squash(await FF.text()).includes(squash(NOTE)), '双击打开的文件（没有收记录的地址）开始页不写那句话');
  await FF.P.close();
  await browser.close();

  // ---- 6. 汇总报告 ----
  const sum = await r('/api/summary?token=' + TOKEN);
  const md = await sum.text();
  ok(sum.status === 200 && md.includes('共 2 位试玩者（服务器收到 2 份') && md.includes('| 第21关 生日（说服它） | 1 | 1 |'), '带对口令能看汇总报告，人数和第 21 关的数字对');
} finally {
  srv.kill();
}
const bad = checks.filter((x) => !x).length;
console.log(`\n${checks.length - bad}/${checks.length} 项检查通过；控制台错误 ${errors.length} 个`);
for (const e of errors.slice(0, 10)) console.log('  ' + e);
process.exit(bad || errors.length ? 1 : 0);
