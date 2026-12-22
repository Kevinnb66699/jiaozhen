// 部署以后检查线上的《较真》（play.s2i2.si/jiaozhen）。在 cloudflare/ 文件夹里跑，要先 wrangler login：
//   CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node scripts/live-check.mjs
// 要 puppeteer-core（没有就在这个文件夹里 npm i --no-save puppeteer-core）；没有 Chrome 时加 --no-browser，只查地址和 D1。
//   1. 用 curl 查地址：/jiaozhen/ 的网页和接口、后台要密码、旧地址怎么跳、robots.txt、Worker 在哪个机房跑。
//      根路径从 2026-12-16 起归另一个项目的目录页（不是 jiaozhen 也不是 play-home），只看它不归 jiaozhen 管、打印它回了什么
//   2. 用无头 Chrome 打开 /jiaozhen/：没有报错；放一份旧键名（jiaozhen-d-v2）的存档，刷新后搬到新键名，
//      点“继续第 21 关”，网页把记录发到 /jiaozhen/api/log。AI 关看旧键名搬家和状态，不交作答（不花钱）；
//      前 25 关都过了的记录（没有编号，不上报）在开始页写“继续第 26 关”，点了到 AI 关；AI 页右上角的进度点回游戏的选关页；
//      带 #end 回来（AI 页最后一关的“看看成绩”）时还有没玩完的关也到结束页；
//      找反例（接在 AI 关后面）打开第一关看看，不交答案
//   3. 用 wrangler 在 D1 里查到这份记录（编号 livecheck- 开头），查完删掉。别的数据不碰，最后列出三张表各有几行。
// 本机试这个脚本：JZ_SITE=http://127.0.0.1:端口 JZ_D1="--local --persist-to 目录" node scripts/live-check.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findFrame, api as pageApi, wait, squash } from '../../test/lib-page.mjs';
import { AI_LEVELS, AI_TEXT } from '../../src/levels-ai.mjs';
import { REFUTE_LEVELS, REFUTE_FIRST_NO, CLAIM_TEXT } from '../../src/levels-refute.mjs';

const SITE = (process.env.JZ_SITE || 'https://play.s2i2.si').replace(/\/+$/, '');
const J = '/jiaozhen';
const CF = fileURLToPath(new URL('../', import.meta.url));
const WRANGLER = join(CF, 'node_modules/wrangler/bin/wrangler.js');
const D1 = (process.env.JZ_D1 || '--remote').split(' ').filter(Boolean);
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SID = `livecheck-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 8)}`;
const TMP = mkdtempSync(join(tmpdir(), 'jz-live-'));
const checks = [];
const ok = (cond, msg, extra) => { checks.push(!!cond); console.log((cond ? '✓ ' : '✗ ') + msg + (!cond && extra !== undefined ? `\n    ${JSON.stringify(extra).slice(0, 500)}` : '')); };

// ---------- 1. 地址 ----------
// curl 走本机的代理设置。代理偶尔报 SSL 错（35），多试两次
function curl(path, args = []) {
  const H = join(TMP, 'h'), B = join(TMP, 'b');
  for (let i = 0; ; i++) {
    try {
      const meta = execFileSync('curl', ['-sS', '--max-time', '40', '-D', H, '-o', B, '-w', '%{http_code}\t%{redirect_url}\t%{url_effective}', ...args, SITE + path], { encoding: 'utf8' });
      const [code, to, url] = meta.split('\t');
      const blocks = readFileSync(H, 'utf8').split(/\r?\n\r?\n/).filter((b) => b.trim());
      return { code: Number(code), to: to || '', url, body: readFileSync(B, 'utf8'), head: (blocks.at(-1) || '').toLowerCase() };
    } catch (e) {
      if (i >= 2) throw e;
      execFileSync('sleep', ['3']);
    }
  }
}
const header = (r, name) => { const m = new RegExp(`^${name}:[ \\t]*(.*)$`, 'mi').exec(r.head); return m ? m[1].trim() : null; };

const health = curl(J + '/health');
const placed = header(health, 'cf-placement');
ok(health.code === 200 && health.body === 'ok', `${J}/health 回 ok${placed ? `（Worker 在 ${placed} 跑）` : ''}`, [health.code, health.body.slice(0, 80)]);
if (SITE.startsWith('https://')) ok(placed && /HKG/i.test(placed), 'jiaozhen 照旧在香港的机房跑（cf-placement）', placed);
const root = curl('/');
console.log(`  （根路径 / 回 ${root.code}${root.to ? '，跳到 ' + root.to : ''}：那是目录页的事，这里不管）`);
if (placed) ok(!header(root, 'cf-placement'), '根路径不归 jiaozhen 管（它的回应没有 cf-placement，jiaozhen 的有）', root.head);
const page = curl(J + '/');
ok(page.code === 200 && page.body.includes(`<meta name="jz-log" content="${J}/api/log">`), `${J}/ 是游戏网页，上报地址 ${J}/api/log`, page.code);
ok(page.body.includes('var KEY = "jiaozhen_d_v2", OLD = "jiaozhen-d-v2"'), '网页存记录用 jiaozhen_d_v2，会把旧键名的存档搬过来');
ok(!page.body.includes('主持人须知'), '开始页没有“主持人须知”（2026-12-21 去掉了）');
ok(!page.body.includes('自动发给主持人') && page.body.includes('jz-sel-startbtn'), '开始页最下面没有“你的作答会自动发给主持人”那行字，“开始”旁边有“选关”（2026-12-21）');
ok(page.body.includes(`<meta name="jz-ai-page" content="${J}/ai">`) && page.body.includes('window.JZNEXT'), `游戏接上了 AI 关：第 25 关之后去 ${J}/ai`);
// 第四章：AI 关后面接着找反例，和 build/build-full.mjs 给结束页的表一样（这里的关在线上都有，进度点、结束页才对得上）
const CH4 = [...AI_LEVELS.map((L) => ({ id: L.id, n: L.no, name: L.name, tag: AI_TEXT.tag })),
  ...REFUTE_LEVELS.map((L, k) => ({ id: L.id, n: REFUTE_FIRST_NO + k, name: L.name, tag: CLAIM_TEXT.tag }))];
const R0 = CH4.find((x) => x.tag === CLAIM_TEXT.tag);
ok(page.body.includes(JSON.stringify(CH4)), `游戏的第四章 ${CH4.length} 关：${CH4.map((x) => `${x.n} ${x.name}`).join('、')}（找反例从第 ${R0.n} 关起）`);
const noSlash = curl(J);
ok(noSlash.code >= 301 && noSlash.code <= 308 && noSlash.to === `${SITE}${J}/`, `${J} 跳到 ${J}/（${noSlash.code}）`, [noSlash.code, noSlash.to]);
const aiPage = curl(J + '/ai');
ok(aiPage.code === 200 && aiPage.body.includes(`<meta name="jz-ai" content="${J}/api/ai">`) && aiPage.body.includes("'jiaozhen_ai_sid'"), `${J}/ai 是 AI 关，接口 ${J}/api/ai，键名 jiaozhen_ai_ 开头`, aiPage.code);
ok(aiPage.body.includes(`<meta name="jz-home" content="${J}/">`), `AI 关知道主游戏在 ${J}/（回开始页、玩完回结束页）`);
ok(aiPage.body.includes("'jz-sel-dots', href: HOME + '#select'"), `AI 关右上角的进度点能回游戏的选关页（${J}/#select）`);
ok(CH4.every((x) => aiPage.body.includes(`"id":"${x.id}","no":${x.n},`)), `${J}/ai 上有第四章这 ${CH4.length} 关，关号对得上`);
ok(page.body.includes('jz-ask-btn') && page.body.includes('卡住了？要不要') && page.body.includes('“最多一个”除了正好一个') && aiPage.body.includes('jz-ask-btn'),
  '卡住时的引导上了：同一关错两次问要不要看提示（游戏和 AI 页），第 15 关点错后多一句引导（2026-12-22）');
const st = curl(J + '/api/ai/status');
let stj = {};
try { stj = JSON.parse(st.body); } catch (e) { /* 下面报 */ }
ok(st.code === 200 && stj.ai === 'on', `${J}/api/ai/status：AI 关开着（Lean ${stj.lean || '?'}，最近 24 小时真调 ${stj.today ? stj.today.used : '?'} 次）`, st.body.slice(0, 200));
for (const p of ['/admin', '/admin/ai', '/admin/results.csv']) {
  const a = curl(J + p);
  ok(a.code === 401 && /^basic/i.test(header(a, 'www-authenticate') || ''), `${J}${p} 不带密码：401`, a.code);
}
// 旧地址由根路径的 Worker 转过来（/?s=L23 这种从 2026-12-16 起停在目录页，不查）
for (const [from, to] of [['/admin', '/admin'], ['/admin/results.csv?levels=all', '/admin/results.csv?levels=all'], ['/ai', '/ai'], ['/health', '/health']]) {
  const g = curl(from);
  ok(g.code === 302 && g.to === SITE + J + to, `旧地址 ${from} 302 到 ${J}${to}`, [g.code, g.to]);
}
const oldLog = curl('/api/log', ['--data', '{}', '-H', 'Content-Type: text/plain']);
ok(oldLog.code === 307 && oldLog.to === `${SITE}${J}/api/log`, `旧网页发的 POST /api/log 307 到 ${J}/api/log`, [oldLog.code, oldLog.to]);
const followed = curl('/api/log', ['-L', '--data', '不是 JSON', '-H', 'Content-Type: text/plain']);
ok(followed.code === 400 && followed.url === `${SITE}${J}/api/log`, '跟着 307 走，内容照样到了新地址（故意发坏的，新地址回 400，D1 不写）', [followed.code, followed.url]);
const oldAi = curl('/api/ai/persuade', ['--data', '{}', '-H', 'Content-Type: application/json']);
ok(oldAi.code === 307 && oldAi.to === `${SITE}${J}/api/ai/persuade`, `POST /api/ai/persuade 307 到 ${J}/api/ai/persuade（没跟过去，不花钱）`, [oldAi.code, oldAi.to]);
const robots = curl('/robots.txt');
ok(robots.code === 200 && robots.body.includes('Disallow: /'), '/robots.txt 照旧不让搜索引擎收录', robots.body.slice(0, 80));
ok(curl('/favicon.ico').code === 204 && curl('/no-such-page').code === 404, '/favicon.ico 回 204，别的地址 404');

// ---------- 2. 浏览器 ----------
function d1(sql) {
  for (let i = 0; ; i++) {
    try {
      return JSON.parse(execFileSync(process.execPath, [WRANGLER, 'd1', 'execute', 'jiaozhen', ...D1, '--json', '--command', sql], { cwd: CF, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }))[0].results;
    } catch (e) {
      if (i >= 2) throw e;
      execFileSync('sleep', ['3']);
    }
  }
}
let wrote = false; // 网页可能已经往 D1 写了：最后一定要删
async function inBrowser() {
  const puppeteer = (await import('puppeteer-core')).default;
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
  try {
    const P = await browser.newPage();
    await P.evaluateOnNewDocument(() => { window.JZ_GUIDE_OFF = 1; }); // 新手指引由 test/guide-check.mjs 单独测，这里不出
    await P.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const errs = [], bad = [], logs = [];
    P.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
    P.on('pageerror', (e) => errs.push(String(e)));
    P.on('requestfailed', (q) => { if (!/favicon/.test(q.url())) bad.push(`没连上 ${q.url()}`); });
    P.on('response', (res) => {
      const u = res.url();
      if (res.status() >= 400 && !/favicon/.test(u)) bad.push(`${res.status()} ${u}`);
      if (u === `${SITE}${J}/api/log`) logs.push(res.status());
    });
    await P.goto(SITE + J + '/', { waitUntil: 'load' });
    ok(P.url() === `${SITE}${J}/`, `浏览器打开 ${SITE}${J}/`, P.url());
    let F = await findFrame(P);
    // 搬家前在根路径玩过前二十关的人：存档在旧键名下，里面有匿名编号
    await F.evaluate((sid) => {
      localStorage.clear();
      const R = window.Jiaozhen.recorder();
      R.setTester('线上检查');
      const t = Date.now() - 3600e3;
      window.Jiaozhen.levels.slice(0, 20).forEach((L, k) => Object.assign(R.data.levels[L.id], { t0: t + k * 60e3, tEnd: t + k * 60e3 + 45e3, attempts: 1, passed: true, log: ['（线上检查）✓'] }));
      R.data.startedAt = t;
      R.data.sid = sid;
      localStorage.setItem('jiaozhen-d-v2', JSON.stringify(R.data));
    }, SID);
    await P.reload({ waitUntil: 'load' });
    F = await findFrame(P);
    const A = pageApi(P, F);
    await A.settle();
    const moved = await F.evaluate(() => ({ old: localStorage.getItem('jiaozhen-d-v2'), now: JSON.parse(localStorage.getItem('jiaozhen_d_v2') || 'null') }));
    ok(moved.old === null && moved.now && moved.now.sid === SID && moved.now.levels.L20.passed === true, '旧键名 jiaozhen-d-v2 的存档搬到了 jiaozhen_d_v2，旧键删了，编号没变', moved.old);
    ok(await A.has('继续第 21 关', true), '开始页显示“继续第 21 关”', squash(await A.text()).slice(0, 120));
    wrote = true;
    await A.tap('继续第 21 关', true);
    for (let i = 0; i < 40 && !logs.length; i++) await wait(250);
    ok(logs.includes(204), `进第 21 关以后，网页把记录发到 ${J}/api/log（回 ${logs.join('、') || '没发'}）`, logs);
    await F.evaluate(() => localStorage.clear());

    // AI 关：旧键名搬家、状态；不交作答
    await P.goto(SITE + J + '/ai', { waitUntil: 'load' });
    await P.evaluate(() => { localStorage.clear(); localStorage.setItem('jiaozhen-ai-sid', 'alivecheck20261215'); localStorage.setItem('jiaozhen-ai-draft-A1', '线上检查的草稿'); });
    await P.reload({ waitUntil: 'load' });
    await P.waitForFunction(() => window.JZAI && window.JZAI.state.status, { timeout: 40000 });
    const ai = await P.evaluate(() => ({ demo: window.JZAI.demo, on: window.JZAI.state.status.ai, keys: Object.keys(localStorage).sort().join(), draft: document.getElementById('jz-text').value }));
    ok(!ai.demo && ai.on === 'on' && ai.keys === 'jiaozhen_ai_draft_A1,jiaozhen_ai_rec,jiaozhen_ai_sid' && ai.draft === '线上检查的草稿', 'AI 关：接上了；旧键名搬到 jiaozhen_ai_ 开头，草稿还在', ai);
    await P.evaluate(() => localStorage.clear());

    // 第 25 关之后接 AI 关：放一份前 25 关都过了的记录（没有编号，只看开始页、不进关，不会上报）
    await P.goto(SITE + J + '/', { waitUntil: 'load' });
    F = await findFrame(P);
    await F.evaluate(() => {
      localStorage.clear();
      const R = window.Jiaozhen.recorder();
      const t = Date.now() - 3600e3;
      window.Jiaozhen.levels.forEach((L, k) => Object.assign(R.data.levels[L.id], { t0: t + k * 60e3, tEnd: t + k * 60e3 + 45e3, attempts: 1, passed: true, log: ['（线上检查）✓'] }));
      R.data.startedAt = t;
      localStorage.setItem('jiaozhen_d_v2', JSON.stringify(R.data));
    });
    await P.reload({ waitUntil: 'load' });
    F = await findFrame(P);
    const B = pageApi(P, F);
    await B.settle();
    ok(await B.has('继续第 26 关', true), '前 25 关都过了：开始页写“继续第 26 关”（AI 关）', squash(await B.text()).slice(0, 120));
    const nav = P.waitForNavigation({ waitUntil: 'load' });
    await B.tapEl(await B.btn('继续第 26 关', true));
    await nav;
    await P.waitForFunction(() => window.JZAI, { timeout: 40000 });
    const at = await P.evaluate(() => { const a = document.querySelector('.jz-back'); return { path: location.pathname, level: window.JZAI.level, back: a ? a.getAttribute('href') : null }; });
    ok(at.path === J + '/ai' && at.level === 'A1' && at.back === J + '/', `点了就到 AI 关第 26 关（${J}/ai），左上角能回开始页`, at);

    // 选关页（2026-12-21）：点 AI 页右上角的进度点，回到游戏的选关页；前 25 关都过了，下一关是第 26 关（只看，不进关，不上报）
    const nav2 = P.waitForNavigation({ waitUntil: 'load' });
    await P.click('a.jz-sel-dots');
    await nav2;
    F = await findFrame(P);
    await pageApi(P, F).settle();
    const sp = await F.evaluate(() => {
      const box = document.querySelector('[data-jz] [data-sel-scroll]');
      if (!box) return { url: location.href, text: (document.body.innerText || '').slice(0, 80) };
      const rows = [...box.querySelectorAll('.jz-sel-row')], nx = rows.find((b) => b.getAttribute('data-sel') === 'next');
      return { url: location.href, count: box.querySelector('.jz-sel-count').textContent, rows: rows.length, next: nx ? nx.querySelector('.jz-sel-no').textContent : null };
    });
    ok(sp.url === `${SITE}${J}/` && sp.count === `已通过 25 / ${25 + CH4.length} 关` && sp.rows === 25 + CH4.length && sp.next === '26',
      `点 AI 页右上角的进度点回到游戏的选关页：已通过 25 / ${25 + CH4.length} 关，下一关是第 26 关`, sp);

    // 跳着玩到最后一关、过了点“看看成绩”（地址带 #end 回来）：还有没玩完的关也到结束页，标题写还有几关（这里第 26–32 关都没玩完）
    await P.goto('about:blank'); // 同一个地址只改 #end 不会重新打开网页
    await P.goto(SITE + J + '/#end', { waitUntil: 'load' });
    F = await findFrame(P);
    await pageApi(P, F).settle();
    const endT = await F.evaluate(() => { const h = document.querySelector('[data-jz] h1'); return { h1: h ? h.textContent : null, url: location.href }; });
    ok(endT.h1 === `还有 ${CH4.length} 关没玩完` && endT.url === `${SITE}${J}/`, `从 AI 页“看看成绩”回来、还有没玩完的关：到结束页，标题“还有 ${CH4.length} 关没玩完”`, endT);

    // 找反例：直接打开第一关（?l=），只看打不打得开，不交答案（找反例只查网页里的表，不发请求）
    await P.goto(SITE + J + '/ai?l=' + R0.id, { waitUntil: 'load' });
    await P.waitForFunction(() => window.JZAI && window.JZAI.claim, { timeout: 40000 });
    const rf = await P.evaluate(() => ({ level: window.JZAI.level, title: document.title, dots: document.querySelectorAll('.jz-prog .jz-pd').length, tag: (document.querySelector('.jz-tag-s') || {}).textContent }));
    ok(rf.level === R0.id && rf.title.includes(`第 ${R0.n} 关：${R0.name}`) && rf.dots === CH4.length && rf.tag === `第 ${R0.n} 关 · ${CLAIM_TEXT.tag}`,
      `找反例接在 AI 关后面：${J}/ai?l=${R0.id} 打开第 ${R0.n} 关（${R0.name}），进度点 ${CH4.length} 个`, rf);
    await P.evaluate(() => localStorage.clear());
    ok(!errs.length && !bad.length, '网页没有报错，请求都成功了', { errs, bad });
  } finally {
    await browser.close();
  }
}
if (!process.argv.includes('--no-browser')) {
  try { await inBrowser(); } catch (e) { ok(false, `浏览器这部分出错了：${e && e.message}`); }
}

// ---------- 3. D1：查到刚才那份记录，再删掉 ----------
if (wrote) {
  const P = d1(`SELECT sid, tester, passed, stop_at, levels_total, reports FROM players WHERE sid = '${SID}'`);
  const L = d1(`SELECT level_id, status FROM level_results WHERE sid = '${SID}' ORDER BY n`);
  ok(P.length === 1 && P[0].passed === 20 && P[0].stop_at === 21 && L.length === 21 && L.at(-1).level_id === 'L21' && L.at(-1).status === '未完成',
    `D1 里查到了：players 一行（通过 20 关、停在第 21 关），level_results ${L.length} 行`, { P, n: L.length });
  d1(`DELETE FROM level_results WHERE sid = '${SID}'; DELETE FROM players WHERE sid = '${SID}'`); // 只删这次检查写的
  const left = d1(`SELECT (SELECT count(*) FROM players WHERE sid = '${SID}') + (SELECT count(*) FROM level_results WHERE sid = '${SID}') AS k`)[0].k;
  ok(left === 0, `测试记录（${SID}）删掉了`);
}
const n = d1('SELECT (SELECT count(*) FROM players) AS players, (SELECT count(*) FROM level_results) AS level_results, (SELECT count(*) FROM ai_attempts) AS ai_attempts')[0];
console.log(`D1 现在：players ${n.players} 行，level_results ${n.level_results} 行，ai_attempts ${n.ai_attempts} 行`);

rmSync(TMP, { recursive: true, force: true });
const failed = checks.filter((x) => !x).length;
console.log(`\n${checks.length - failed}/${checks.length} 项检查通过`);
process.exit(failed ? 1 : 0);
