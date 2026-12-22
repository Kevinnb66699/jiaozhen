// 检查“卡住时的引导”（2026-12-22 起，build/build-d.mjs 的 STUCK_TEMPLATE、STUCK_LOGIC，src/levels.mjs 的 nudge，src/ai/page.js 的 askBox）：
//   1. 判定接口（Node）：第 15、20 关没抓到的每一种情况都多一句引导，按原话、较真的说法成不成立分两种说法；抓到了没有，
//      别的挑错关都没有；recorder.hint(id, 'ask') 另记一次 hintsFromAsk，平常点“提示”不记。
//   2. 网站上的完整版（真记录）：第 1 关（说准它）错一次不问，错第二次答错了的面板里问“卡住了？要不要看一条提示？”，
//      点“看提示”提示出在面板里，做对了不问；第 15 关两种引导、看过一条再问写“再看一条”、关卡页的提示框和提示按钮跟着变、
//      提示看完不再问、抓到了没有引导；第 16 关（没有引导的挑错关）错两次只问、不加引导；第 20 关先点了关卡页的“提示”，
//      面板里问的是第 2 条；第 21 关（说服较真）错两次也问；记录里 hints、hintsFromAsk 对得上。
//   3. ?s= 预览也问，但不写记录；二十关的试玩版也有引导。
//   4. AI 页（双击打开的 dist/jiaozhen-ai.html，用打包好的演示）：AI 关错两次问，点了提示出在面板里，记录多一条提示和 hintsFromAsk，
//      提示看完不再问，过了不问；找反例错两次也问。
// 网站用打包好的 cloudflare/public/jiaozhen/index.html，这里起一个只发这个文件的小服务器（地址和线上一样，/jiaozhen/api/ 一律回 204）。
// 用法：node build/build-d.mjs、node build/build-full.mjs、node build/build-ai.mjs、（cd cloudflare && node scripts/build-site.mjs）以后，
//      CHROME=/path/to/chrome node test/stuck-check.mjs   （需要 npm i puppeteer-core）
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LEVELS } from '../src/levels.mjs';
import { CH3_LEVELS } from '../src/levels-ch3.mjs';
import { makeEngine } from '../src/engine.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const PUB = join(root, 'cloudflare/public/jiaozhen');
const TWENTY = pathToFileURL(join(root, 'dist/jiaozhen-v2-d.html')).href;
const AI_FILE = pathToFileURL(join(root, 'dist/jiaozhen-ai.html')).href;
const KEY = 'jiaozhen_d_v2', AI_KEY = 'jiaozhen_ai_rec';
const HINTS = Object.fromEntries([...LEVELS, ...CH3_LEVELS].map((L) => [L.id, L.hints]));
// 两关的引导（和 src/levels.mjs 的 nudge 一字不差）：yes 是两句话都成立时说的，no 是都不成立时说的
const N15 = { yes: '“最多一个”除了正好一个，还包括哪种情况？', no: '没倒过的超过一个，原话也不成立了。要抓到较真，得让原话成立、较真的说法不成立。' };
const N20 = { yes: '三天都对得上，所以两句话都成立。摆一天对不上的试试。', no: '地上湿却没下雨，较真的说法也不认（它说了“地上湿的日子，都下过雨”）。试试它没说到的那一半。' };
const ASK1 = '卡住了？要不要看一条提示？', ASK2 = '卡住了？要不要再看一条提示？';

const checks = [];
const errors = [];
const ok = (cond, msg) => { checks.push([!!cond, msg]); console.log((cond ? '✓ ' : '✗ ') + msg); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const squash = (s) => String(s || '').replace(/[\s\u200B]+/g, '');

// ================= 1. 判定接口 =================
{
  const V = JSON.parse(readFileSync(join(root, 'lean/verdicts.json'), 'utf8'));
  const J = makeEngine(V);
  const NUDGE = { L15: N15, L20: N20 };
  const bad = [];
  let worlds = 0, nudged = 0;
  for (const L of LEVELS.filter((x) => x.mode === 'hunt')) {
    for (let w = 0; w < L.worlds; w++) {
      const r = J.judge(L.id, w), it = r.original.ok, at = r.ai.ok, N = NUDGE[L.id];
      worlds++;
      const want = !N || r.caught ? null : at ? N.yes : N.no;
      if (r.nudge !== want) bad.push(`${L.id} 情况 ${w}：${r.nudge}`);
      if (N && !r.caught && it !== at) bad.push(`${L.id} 情况 ${w}：没抓到却两句不一样`);
      if (r.nudge) nudged++;
    }
  }
  ok(!bad.length, `挑错关 ${worlds} 种情况：第 15、20 关没抓到时都有引导（两句都成立、都不成立各一种说法），抓到了和别的挑错关都没有（共 ${nudged} 种有引导）${bad.length ? '：' + bad.slice(0, 3).join('；') : ''}`);
  const w15 = (n) => [...Array(8).keys()].find((w) => { const r = J.judge('L15', w); return !r.caught && r.original.ok === n; });
  ok(J.judge('L15', 0).nudge === N15.no && J.judge('L15', w15(true)).nudge === N15.yes, '第 15 关：三个人都没倒过（一开始的样子）说“原话也不成立了”，只有一个人没倒过说“还包括哪种情况”');
  ok(J.judge('L20', 0).nudge === N20.yes && J.judge('L20', 0).summary.includes('两句话都成立'), '第 20 关：三天都没下雨、地上都干（一开始的样子）说“三天都对得上”，接在“两句话都成立”后面');
  const R = J.recorder();
  R.enter('L5'); R.hint('L5'); R.hint('L5', 'ask'); R.hint('L5', 'ask');
  const S5 = R.data.levels.L5;
  ok(S5.hints === 3 && S5.hintsFromAsk === 2, `recorder：点“提示”和从面板里点“看提示”都算看了提示（hints ${S5.hints}），面板里点的另记 hintsFromAsk（${S5.hintsFromAsk}）`);
  R.enter('L6'); R.hint('L6');
  ok(R.data.levels.L6.hints === 1 && !('hintsFromAsk' in R.data.levels.L6), '只点“提示”按钮的关，记录里不多 hintsFromAsk 这一项');
}

// ================= 网页 =================
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname.startsWith('/jiaozhen/api/')) { res.writeHead(204); res.end(); return; }
  if (u.pathname !== '/jiaozhen/') { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
  res.end(readFileSync(join(PUB, 'index.html')));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const SITE = `http://127.0.0.1:${server.address().port}/jiaozhen/`;

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--allow-file-access-from-files'],
});

async function settle(P, max = 2500) {
  const t0 = Date.now();
  while (Date.now() - t0 < max) {
    const busy = await P.evaluate(() => !!document.querySelector('.is-closing, .jz-ghost') || document.getAnimations().some((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations !== Infinity)).catch(() => true);
    if (!busy) return;
    await wait(40);
  }
}
async function open(url, ready = '[data-jz] button') {
  const P = await browser.newPage();
  await P.evaluateOnNewDocument(() => { window.JZ_GUIDE_OFF = 1; }); // 新手指引另有 test/guide-check.mjs
  await P.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  P.on('console', (m) => { if (m.type() === 'error' && !/favicon|ERR_ABORTED|status of 404/.test(m.text())) errors.push(`${url} ${m.text()}`); });
  P.on('pageerror', (e) => errors.push(`${url} ${e}`));
  await P.goto(url, { waitUntil: 'load' });
  await P.waitForSelector(ready, { timeout: 15000 });
  await wait(200); await settle(P);
  return P;
}
// 真的点一下（量出在屏幕上的位置，确认没被别的东西挡住再点），点了等动画走完
async function tapEl(P, h) {
  const at = () => h.evaluate((el) => {
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y);
    return { x, y, ok: !!hit && el.contains(hit) };
  });
  await h.evaluate((el) => el.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
  let p = await at();
  if (!p.ok) { await h.evaluate((el) => el.scrollIntoView({ block: 'center', inline: 'nearest' })); await wait(60); p = await at(); }
  if (!p.ok) throw new Error('点不到：被别的东西挡住了');
  await P.mouse.click(p.x, p.y);
  await wait(160); await settle(P);
}
async function tapSel(P, sel) { const h = await P.$(sel); if (!h) throw new Error('找不到 ' + sel); await tapEl(P, h); }
async function tapBtn(P, label) {
  for (const h of await P.$$('[data-jz] button')) {
    const t = await h.evaluate((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? (el.innerText || '').replace(/\s+/g, '') : ''; });
    if (t === squash(label)) { await tapEl(P, h); return; }
  }
  throw new Error('找不到按钮“' + label + '”');
}
async function tapRow(P, n) {
  const h = await P.evaluateHandle((n) => [...document.querySelectorAll('[data-jz] .jz-sel-row')].find((b) => b.querySelector('.jz-sel-no').textContent === String(n)) || null, n);
  if (!h.asElement()) throw new Error('选关页里找不到第 ' + n + ' 关');
  await tapEl(P, h.asElement());
}
const goLevel = async (P, n) => { await tapSel(P, '[data-jz] .jz-sel-dotsbtn'); await tapRow(P, n); };
const tapBlock = (P, id) => tapSel(P, `[data-jz] [data-block="${id}"]`);
// 挑错关的开关（和 test/play-design.mjs 一样按读屏的名字找）
const tog = (P, k) => tapSel(P, `[data-jz] button[aria-label^="${['小明', '小红', '小刚'][k]}："][aria-label*="倒"]`);
const rainBtn = (P, t) => tapSel(P, `[data-jz] button[aria-label^="${['周一', '周二', '周三'][t]}："][aria-label*="雨"]`);
const wetBtn = (P, t) => tapSel(P, `[data-jz] button[aria-label^="${['周一', '周二', '周三'][t]}："][aria-label*="地上"]`);
async function waitSheet(P) {
  for (let i = 0; i < 40 && !(await P.$('[data-jz] [role="dialog"][aria-label="结果"]')); i++) await wait(50);
  await wait(100); await settle(P);
}
async function submit(P, label) { await tapBtn(P, label); await waitSheet(P); return sheet(P); }
// 结果面板：字、引导句、问要不要看提示的那一框（问句、看到的提示、按钮和它的高、整框在不在屏幕里）
const sheet = (P) => P.evaluate(() => {
  const s = document.querySelector('[data-jz] [role="dialog"][aria-label="结果"]');
  if (!s) return null;
  const a = s.querySelector('.jz-ask'), n = s.querySelector('.jz-nudge'), q = a && a.querySelector('.jz-ask-q'), x = a && a.querySelector('.jz-ask-a'), b = a && a.querySelector('button');
  return {
    text: s.innerText, nudge: n ? n.textContent : null,
    ask: a && { q: q ? q.textContent : null, a: x ? x.textContent : null, btn: b ? b.textContent : null, btnH: b ? Math.round(b.getBoundingClientRect().height) : 0, live: a.getAttribute('aria-live') },
    buttons: [...s.querySelectorAll('button')].map((y) => (y.innerText || '').replace(/\s+/g, '')),
  };
});
// 关卡页：提示框里的几条、下面的“提示”按钮
const page = (P) => P.evaluate(() => {
  const out = (el) => !el.closest('[role="dialog"]');
  const list = [...document.querySelectorAll('[data-jz] p')].filter((p) => out(p) && /^提示 \d+：/.test(p.textContent)).map((p) => p.textContent);
  const b = [...document.querySelectorAll('[data-jz] button')].find((y) => out(y) && /^(提示（\d+）|没有提示了)$/.test(y.textContent.trim()));
  return { list, bar: b ? b.textContent.trim() : null, barOff: b ? b.disabled : null };
});
const record = (P, id) => P.evaluate((KEY, id) => { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); return d && d.levels[id]; }, KEY, id);
const hint = (id, k) => `提示 ${k}：${HINTS[id][k - 1]}`;

// ================= 2. 网站上的完整版：真记录 =================
const P = await open(SITE);
await tapBtn(P, '选关');
await tapRow(P, 1);

// ---- 第 1 关（说准它）：错一次不问，错两次问；点了提示出在面板里；做对了不问
await tapBlock(P, 'some'); await tapBlock(P, 'did');
let s = await submit(P, '检查');
ok(s && s.buttons.includes('再改改') && !s.ask && !s.nudge, '第 1 关错第一次：答错了的面板里不问要不要看提示，也没有引导句');
await tapBtn(P, '再改改');
s = await submit(P, '检查');
ok(s && s.ask && s.ask.q === ASK1 && s.ask.btn === '看提示' && !s.ask.a, `错第二次：面板里问“${ASK1}”，旁边一个“看提示”按钮`);
ok(s && s.ask && s.ask.btnH >= 44 && s.ask.live === 'polite', `“看提示”不矮于 44（${s && s.ask && s.ask.btnH}），那一框读屏会念出新内容`);
ok(s && s.buttons.indexOf('看提示') < s.buttons.indexOf('再改改'), '问的那一框在“再改改”上面');
await tapBtn(P, '看提示');
s = await sheet(P);
ok(s && s.ask && s.ask.a === hint('L1', 1) && !s.ask.q && !s.ask.btn, `点了“看提示”：框里换成“${hint('L1', 1)}”，面板不关`);
let r = await record(P, 'L1');
ok(r && r.hints === 1 && r.hintsFromAsk === 1 && r.attempts === 2, `记录：第 1 关看了 1 条提示，其中 1 条是从面板里点的（${r && JSON.stringify({ hints: r.hints, hintsFromAsk: r.hintsFromAsk, attempts: r.attempts })}）`);
await tapBtn(P, '再改改');
let g = await page(P);
ok(g.list.length === 1 && g.list[0] === hint('L1', 1) && g.bar === `提示（${HINTS.L1.length - 1}）`, `关上面板：关卡页的提示框里也有这一条，提示按钮写“${g.bar}”`);
await tapBtn(P, '清空');
await tapBlock(P, 'all'); await tapBlock(P, 'did');
s = await submit(P, '检查');
ok(s && s.text.includes('说准了！') && !s.ask && !s.nudge, '做对了：面板里不问、没有引导句');
await tapBtn(P, '下一关');

// ---- 第 15 关：两种引导；看过一条再问写“再看一条”；提示看完不再问；抓到了没有引导
await goLevel(P, 15);
s = await submit(P, '就是这种情况！');
ok(s && s.text.includes('还没抓到我。') && s.nudge === N15.no && !s.ask, `第 15 关先交一开始的样子（三个人都没倒过）：没抓到，多一句“${N15.no.slice(0, 12)}……”，不问`);
ok(s && squash(s.text).includes(squash('两句话都不成立，看不出区别。换一种情况试试。' + N15.no)), '引导句接在“两句话都不成立，看不出区别。换一种情况试试。”后面');
await tapBtn(P, '再试试');
s = await submit(P, '就是这种情况！');
ok(s && s.nudge === N15.no && s.ask && s.ask.q === ASK1, '同样再交一次：引导句还在，这回问要不要看提示');
await tapBtn(P, '看提示');
s = await sheet(P);
ok(s && s.ask && s.ask.a === hint('L15', 1), `点了：面板里出“${hint('L15', 1)}”`);
await tapBtn(P, '再试试');
g = await page(P);
ok(g.list.join('|') === hint('L15', 1) && g.bar === '提示（1）', `关卡页提示框有第 1 条，提示按钮写“${g.bar}”`);
await tog(P, 0); await tog(P, 1);
s = await submit(P, '就是这种情况！');
ok(s && s.text.includes('两句话都成立') && s.nudge === N15.yes, `摆成只有小刚没倒过（两句都成立）：引导换成“${N15.yes}”`);
ok(s && s.ask && s.ask.q === ASK2, `看过一条以后再问，写“${ASK2}”`);
await tapBtn(P, '看提示');
s = await sheet(P);
ok(s && s.ask && s.ask.a === hint('L15', 2), `点了：面板里出第 2 条“${hint('L15', 2)}”`);
r = await record(P, 'L15');
ok(r && r.hints === 2 && r.hintsFromAsk === 2, `记录：第 15 关看了 2 条提示，都是从面板里点的（${r && r.hints}、${r && r.hintsFromAsk}）`);
await tapBtn(P, '再试试');
g = await page(P);
ok(g.list.length === 2 && g.bar === '没有提示了' && g.barOff, '关卡页提示框有两条，提示按钮变成“没有提示了”');
s = await submit(P, '就是这种情况！');
ok(s && s.nudge === N15.yes && !s.ask, '提示都看过了：再错只有引导句，不再问');
await tapBtn(P, '再试试');
await tog(P, 2);
s = await submit(P, '就是这种情况！');
ok(s && s.text.includes('抓到了！') && !s.nudge && !s.ask, '三个人都倒过：抓到了，没有引导句，也不问');
r = await record(P, 'L15');
ok(r && r.passed && r.attempts === 5 && r.hints === 2 && r.hintsFromAsk === 2, `记录：第 15 关交了 5 次、通过，提示 2 条（${r && JSON.stringify({ passed: r.passed, attempts: r.attempts, hints: r.hints, hintsFromAsk: r.hintsFromAsk })}）`);
await tapBtn(P, '下一关');

// ---- 第 16 关：没有引导的挑错关，错两次只问
s = await submit(P, '就是这种情况！');
ok(s && s.text.includes('还没抓到我。') && !s.nudge && !s.ask, '第 16 关（没写引导的挑错关）错第一次：没有引导句，不问');
await tapBtn(P, '再试试');
s = await submit(P, '就是这种情况！');
ok(s && !s.nudge && s.ask && s.ask.q === ASK1 && s.buttons.indexOf('看提示') < s.buttons.indexOf('再试试'), '错第二次：问要不要看提示（在“再试试”上面），还是没有引导句');
await tapBtn(P, '再试试');
r = await record(P, 'L16');
ok(r && r.hints === 0 && !r.hintsFromAsk, '没点“看提示”：记录里没看提示');

// ---- 第 20 关：先点关卡页的“提示”，面板里问的是第 2 条；两种引导
await goLevel(P, 20);
await tapBtn(P, `提示（${HINTS.L20.length}）`);
s = await submit(P, '就是这种情况！');
ok(s && s.text.includes('两句话都成立') && s.nudge === N20.yes && !s.ask, `第 20 关先交一开始的样子：引导“${N20.yes}”，错一次不问`);
await tapBtn(P, '再试试');
await wetBtn(P, 0);
s = await submit(P, '就是这种情况！');
ok(s && s.text.includes('两句话都不成立') && s.nudge === N20.no, `摆周一地上湿、没下雨（两句都不成立）：引导“${N20.no.slice(0, 14)}……”`);
ok(s && s.ask && s.ask.q === ASK2, '关卡页已经看过一条提示：面板里问“要不要再看一条”');
await tapBtn(P, '看提示');
s = await sheet(P);
ok(s && s.ask && s.ask.a === hint('L20', 2), `点了：面板里出第 2 条“${hint('L20', 2)}”`);
r = await record(P, 'L20');
ok(r && r.hints === 2 && r.hintsFromAsk === 1, `记录：第 20 关看了 2 条提示，从面板里点的 1 条（${r && r.hints}、${r && r.hintsFromAsk}）`);
await tapBtn(P, '再试试');
await wetBtn(P, 0); await rainBtn(P, 0);
s = await submit(P, '就是这种情况！');
ok(s && s.text.includes('抓到了！') && !s.nudge && !s.ask, '周一下雨、地上干：抓到了，没有引导句，不问');

// ---- 第 21 关（说服较真）：错两次也问
await tapBtn(P, '下一关');
await goLevel(P, 21);
await tapBlock(P, 'c3');
s = await submit(P, '说服较真');
ok(s && s.text.includes('这条不对！') && s.buttons.includes('再改改') && !s.ask, '第 21 关（说服较真）错第一次：不问');
await tapBtn(P, '再改改');
s = await submit(P, '说服较真');
ok(s && s.ask && s.ask.q === ASK1, '错第二次：问要不要看提示');
await tapBtn(P, '看提示');
s = await sheet(P);
ok(s && s.ask && s.ask.a === hint('L21', 1), `点了：面板里出“${hint('L21', 1)}”`);
r = await record(P, 'L21');
ok(r && r.hints === 1 && r.hintsFromAsk === 1, '记录：第 21 关从面板里看了 1 条提示');
await tapBtn(P, '再改改');
await tapBtn(P, '清空');
for (const id of CH3_LEVELS[0].needs) await tapBlock(P, id);
s = await submit(P, '说服较真');
ok(s && s.text.includes('说服了！') && !s.ask, '说服了：不问');
const saved = await P.evaluate((KEY) => localStorage.getItem(KEY), KEY);
await P.close();

// ================= 3. 预览和二十关的试玩版 =================
{
  const Q = await open(SITE + '?s=L15');
  await submit(Q, '就是这种情况！');
  await tapBtn(Q, '再试试');
  s = await submit(Q, '就是这种情况！');
  ok(s && s.nudge === N15.no && s.ask && s.ask.q === ASK1, '?s=L15 预览：一样有引导，错两次也问');
  await tapBtn(Q, '看提示');
  s = await sheet(Q);
  ok(s && s.ask && s.ask.a === hint('L15', 1), '预览里也能点“看提示”');
  ok(await Q.evaluate((KEY) => localStorage.getItem(KEY), KEY) === saved, '预览不写记录（存着的记录和预览之前一字不差）');
  await Q.close();

  const T = await open(TWENTY + '?s=L20');
  s = await submit(T, '就是这种情况！');
  ok(s && s.nudge === N20.yes && !s.ask, '二十关的试玩版：第 20 关也有引导句');
  await tapBtn(T, '再试试');
  s = await submit(T, '就是这种情况！');
  ok(s && s.ask && s.ask.q === ASK1, '二十关的试玩版：错两次也问');
  await T.close();
}

// ================= 4. AI 页（演示） =================
{
  const A = await open(AI_FILE, '.jz-main');
  await A.evaluate(() => localStorage.clear());
  await A.reload({ waitUntil: 'load' });
  await A.waitForFunction(() => window.JZAI && window.JZAI.level);
  await wait(300);
  const lv = await A.evaluate(() => { const L = window.JZ_AI.levels.find((x) => x.id === window.JZAI.level); return { id: L.id, no: L.no, hints: L.hints, demo: window.JZAI.demo[L.id] || L.demo }; });
  const demo = (lv.demo || []).map((d) => ({ text: d.text, kind: d.kind }));
  const wrong = demo.filter((d) => d.kind !== 'pass'), pass = demo.find((d) => d.kind === 'pass');
  const aiSheet = () => A.evaluate(() => {
    const s = document.querySelector('.jz-sheet:not(.is-out)');
    if (!s) return null;
    const a = s.querySelector('.jz-ask'), q = a && a.querySelector('.jz-ask-q'), x = a && a.querySelector('.jz-ask-a'), b = a && a.querySelector('button');
    return { text: s.innerText, ask: a && { q: q ? q.textContent : null, a: x ? x.textContent : null, btn: b ? b.textContent : null, btnH: b ? Math.round(b.getBoundingClientRect().height) : 0 },
      buttons: [...s.querySelectorAll('button')].map((y) => y.textContent) };
  });
  const click = async (t) => {
    const h = await A.evaluateHandle((t) => [...document.querySelectorAll('.jz-sheet:not(.is-out) button, .jz-bar button')].find((b) => b.textContent === t) || null, t);
    if (!h.asElement()) throw new Error('AI 页找不到按钮“' + t + '”');
    await tapEl(A, h.asElement()); await wait(300);
  };
  const say = async (t) => {
    await A.evaluate((t) => window.JZAI.setText(t), t);
    await tapSel(A, '.jz-bar .a-main');
    await A.waitForFunction(() => !window.JZAI.state.busy, { timeout: 60000 });
    await wait(500); await settle(A);
    return aiSheet();
  };
  const aiRec = () => A.evaluate((K) => { const d = JSON.parse(localStorage.getItem(K) || 'null'); return d && d.levels[window.JZAI.level]; }, AI_KEY);
  const bar = () => A.evaluate(() => document.querySelectorAll('.jz-bar .a-btn')[1].textContent);
  ok(wrong.length >= 1 && pass && lv.hints.length >= 2, `AI 页先开第 ${lv.no} 关，演示里有说不对的话和说对的话，有 ${lv.hints.length} 条提示`);
  let a = await say(wrong[0].text);
  ok(a && a.buttons.includes('再改改') && !a.ask, `AI 关说不对第一次（${wrong[0].kind}）：不问`);
  await click('再改改');
  a = await say(wrong[1 % wrong.length].text);
  ok(a && a.ask && a.ask.q === ASK1 && a.ask.btn === '看提示' && a.ask.btnH >= 44 && a.buttons.indexOf('看提示') < a.buttons.indexOf('再改改'), `说不对第二次：问“${ASK1}”，按钮不矮于 44，在“再改改”上面`);
  await click('看提示');
  a = await aiSheet();
  ok(a && a.ask && a.ask.a === `提示 1：${lv.hints[0]}` && !a.ask.btn, '点了“看提示”：面板里出第 1 条提示');
  let ar = await aiRec();
  ok(ar && ar.hints === 1 && ar.hintsFromAsk === 1, `记录：看了 1 条提示，从面板里点的 1 条（${ar && ar.hints}、${ar && ar.hintsFromAsk}）`);
  await click('再改改');
  ok(await bar() === `提示（${lv.hints.length - 1}）` && await A.evaluate(() => document.querySelectorAll('.jz-hints p').length) === 1, '关上面板：关卡里的提示框有这一条，提示按钮少一条');
  a = await say(wrong[2 % wrong.length].text);
  ok(a && a.ask && a.ask.q === ASK2, `说不对第三次：问“${ASK2}”`);
  await click('再改改');
  for (let k = 1; k < lv.hints.length; k++) await click(`提示（${lv.hints.length - k}）`);
  a = await say(wrong[0].text);
  ok(a && !a.ask, '提示都看过了（关卡里点完）：再说不对不问');
  ar = await aiRec();
  ok(ar && ar.hints === lv.hints.length && ar.hintsFromAsk === 1, `记录：提示 ${ar && ar.hints} 条，从面板里点的还是 1 条`);
  await click('再改改');
  a = await say(pass.text);
  ok(a && !a.ask && !a.buttons.includes('再改改'), 'AI 关说服了：不问');

  // 找反例：摆和场景对不上的情况两次
  const cid = await A.evaluate(() => window.JZ_AI.levels.find((L) => L.mode === 'claims').id);
  await A.evaluate((id) => window.JZAI.show(id), cid); await wait(500); await settle(A);
  const bad = async () => {
    await A.evaluate(() => { const x = window.JZ_AI.levels.find((q) => q.id === window.JZAI.level); window.JZAI.setWorld(x.known.indexOf('0')); window.JZAI.check(); });
    await wait(500); await settle(A);
    return aiSheet();
  };
  a = await bad();
  ok(a && a.buttons.includes('再摆摆') && !a.ask, '找反例摆错第一次：不问');
  await click('再摆摆');
  a = await bad();
  ok(a && a.ask && a.ask.q === ASK1 && a.buttons.indexOf('看提示') < a.buttons.indexOf('再摆摆'), '找反例摆错第二次：问要不要看提示（在“再摆摆”上面）');
  await click('看提示');
  a = await aiSheet();
  const ch = await A.evaluate(() => window.JZ_AI.levels.find((x) => x.id === window.JZAI.level).hints[0]);
  ok(a && a.ask && a.ask.a === `提示 1：${ch}`, '点了：面板里出第 1 条提示');
  await A.close();
}

await browser.close();
server.close();
ok(!errors.length, `网页没有报错${errors.length ? '：' + errors.slice(0, 3).join('；') : ''}`);
const failed = checks.filter(([c]) => !c);
console.log(`\n${checks.length - failed.length}/${checks.length} 项通过`);
process.exit(failed.length ? 1 : 0);
