// 用无头 Chrome 检查完整版（三章 25 关）里和章节有关的地方：开始页、二十关的旧记录接着玩第 21 关、
// 第二章最后一关接第三章、第三章的关能过、进度圆点按章画、结束页（二十五关、问卷多一个“说服较真”）和“复制结果”。
// 每一关本身怎么玩由 test/play-design.mjs（前两章）和 test/play-ch3.mjs（第三章）检查，这里不重复。
// 用法：npm i puppeteer-core，然后 CHROME=/path/to/chrome node test/play-full.mjs dist/jiaozhen-full.html [截图目录]
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { CH3_LEVELS } from '../src/levels-ch3.mjs';
import { api as pageApi, findFrame, wait, squash } from './lib-page.mjs';

if (!process.argv[2]) { console.error('用法：node test/play-full.mjs <完整版 html> [截图目录]'); process.exit(2); }
const FILE = pathToFileURL(resolve(process.argv[2])).href;
const SHOTS = resolve(process.argv[3] || fileURLToPath(new URL('./shots-full/', import.meta.url))) + '/';
mkdirSync(SHOTS, { recursive: true });
const KEY = 'jiaozhen_d_v2'; // 和二十关的试玩版同一个键
const NEEDS = Object.fromEntries(CH3_LEVELS.map((L) => [L.id, L.needs]));

const checks = [];
const errors = [];
const ok = (cond, msg) => { checks.push([!!cond, msg]); console.log((cond ? '✓ ' : '✗ ') + msg); };

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--allow-file-access-from-files'],
});

async function newPage(w, h, url) {
  const P = await browser.newPage();
  await P.setViewport({ width: w, height: h, deviceScaleFactor: 2, isMobile: w < 600, hasTouch: w < 600 });
  P.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(`${w}×${h} ${m.text()}`); });
  P.on('pageerror', (e) => errors.push(`${w}×${h} ${e}`));
  await P.goto(url, { waitUntil: 'load' });
  return P;
}
// 打开完整版；seed 给了就先存一份“前 n 关都过了”的记录再刷新（old 为真时只存前二十关，像二十关试玩版存下的那样）
async function open(w, h, seed = null) {
  const P = await newPage(w, h, FILE);
  let F = await findFrame(P);
  await F.evaluate((key, seed) => {
    try {
      localStorage.clear();
      if (!seed) return;
      const R = window.Jiaozhen.recorder();
      R.setTester('老玩家');
      const t = Date.now() - 3600e3;
      window.Jiaozhen.levels.slice(0, seed.n).forEach((L, k) => {
        Object.assign(R.data.levels[L.id], { t0: t + k * 60e3, tEnd: t + k * 60e3 + 45e3, attempts: 1, passed: true, log: ['（之前玩过）✓'] });
      });
      R.data.startedAt = t;
      const data = JSON.parse(JSON.stringify(R.data));
      if (seed.old) window.Jiaozhen.levels.slice(20).forEach((L) => { delete data.levels[L.id]; });
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) { /* 没有 localStorage 的浏览器不测这个 */ }
  }, KEY, seed);
  await P.reload({ waitUntil: 'load' });
  F = await findFrame(P);
  const A = pageApi(P, F, { needs: NEEDS, shots: SHOTS });
  await A.settle();
  return A;
}
async function openAt(st, w = 390, h = 844) {
  const P = await newPage(w, h, FILE + '?s=' + st);
  const A = pageApi(P, await findFrame(P), { needs: NEEDS, shots: SHOTS });
  await A.settle();
  return A;
}

// ---- 1. 新玩家：开始页，第一关，第一章的十个进度点 ----
{
  const A = await open(390, 844);
  ok((await A.P.title()).includes('完整版'), `网页标题写明完整版（${await A.P.title()}）`);
  ok(await A.has('开始', true), '新玩家看到“开始”');
  await A.shot('full-01-start.png');
  await A.tap('开始', true);
  const [, n] = await A.tag();
  const d = await A.dots();
  ok(n === '1' && d && d.n === 10 && d.inside, `进第 1 关，进度点画第一章的十关（第 ${n} 关，${JSON.stringify(d)}）`);
  await A.P.close();
}

// ---- 2. 二十关试玩版存下的记录（前二十关都过了，没有第三章的关）：接着玩第 21 关 ----
{
  const A = await open(390, 844, { n: 20, old: true });
  ok(await A.has('继续第 21 关', true), '玩完二十关的人打开完整版，看到“继续第 21 关”');
  await A.tap('继续第 21 关', true);
  const [, n, tag] = await A.tag();
  const d = await A.dots();
  ok(n === '21' && tag && tag.startsWith('说服') && d && d.n === 5 && d.inside, `进第 21 关（说服较真），进度点只画第三章的五关（第 ${n} 关·${tag}，${JSON.stringify(d)}）`);
  await A.shot('full-02-L21-continue.png');
  ok(await A.solve('L21'), '第 21 关挑对两张理由卡就说服了较真');
  await A.tap('下一关');
  const [, n2] = await A.tag();
  ok(n2 === '22', `说服以后“下一关”到第 22 关（第 ${n2} 关）`);
  const rec = await A.F.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), KEY);
  ok(rec && rec.levels.L21 && rec.levels.L21.passed && rec.levels.L1.passed && Object.keys(rec.levels).length === 25,
    `记录里前二十关照旧，第 21 关记成通过，一共 25 关（${rec ? Object.keys(rec.levels).length : '没有记录'}）`);
  await A.P.close();
}

// ---- 3. 第二章最后一关过了，“下一关”接第三章 ----
{
  const A = await openAt('L20-win');
  ok(await A.has('下一关'), '第 20 关过关面板有“下一关”');
  await A.tap('下一关');
  const [, n] = await A.tag();
  const d = await A.dots();
  ok(n === '21' && d && d.n === 5, `第 20 关之后是第 21 关，进度点换成第三章的五关（第 ${n} 关，${JSON.stringify(d)}）`);
  await A.P.close();
}

// ---- 4. 最后一关：第 25 关过了看成绩，结束页、问卷和复制结果 ----
for (const [w, h, name] of [[390, 844, 'full-04-end.png'], [375, 667, 'full-05-end-small.png'], [1280, 720, 'full-06-end-desktop.png']]) {
  const A = await open(w, h, { n: 24 });
  ok(await A.has('继续第 25 关', true), `${w}×${h}：前 24 关过了，看到“继续第 25 关”`);
  await A.tap('继续第 25 关', true);
  ok(await A.solve('L25'), `${w}×${h}：第 25 关说服了较真`);
  ok(await A.has('看看成绩'), `${w}×${h}：最后一关过关面板的按钮是“看看成绩”`);
  await A.tap('看看成绩');
  const t = squash(await A.text());
  ok(t.includes('二十五关都玩完了！') && t.includes('通过了25关'), `${w}×${h}：结束页写“二十五关都玩完了！”和“通过了 25 关”`);
  const d = await A.dots();
  ok(d && d.n === 25 && d.inside, `${w}×${h}：结束页画全部 25 个进度点，都在框里（${JSON.stringify(d)}）`);
  const chips = await A.F.evaluate(() => {
    const root = document.querySelector('[data-jz]').getBoundingClientRect();
    const want = ['把话说准', '挑较真的错', '说服较真', '差不多'];
    const bs = [...document.querySelectorAll('[data-jz] button')].filter((b) => want.includes(b.innerText.trim()));
    const rs = bs.map((b) => b.getBoundingClientRect());
    const overlap = rs.some((a, i) => rs.some((b, j) => i < j && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
    return { n: bs.length, inside: rs.every((r) => r.left >= root.left - 1 && r.right <= root.right + 1), overlap, rows: new Set(rs.map((r) => Math.round(r.top))).size };
  });
  ok(chips.n === 4 && chips.inside && !chips.overlap, `${w}×${h}：“更喜欢哪种关”有四个选项（多了“说服较真”），都在框里、不重叠（${JSON.stringify(chips)}）`);
  if (w === 390) {
    await A.tap('说服较真', true);
    await A.tap('想', true);
    await A.F.evaluate(() => {
      window.__copied = null;
      try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (s) => { window.__copied = s; return Promise.resolve(); } } }); } catch (e) { /* 看备用文本框 */ }
    });
    await A.tap('复制结果');
    await wait(300);
    let copied = await A.F.evaluate(() => window.__copied);
    if (!copied) copied = await A.F.$eval('textarea[readonly], textarea[aria-label="试玩结果文字"]', (el) => el.value).catch(() => '');
    const want = ['《较真》完整版试玩结果（25 关）', '试玩者：老玩家', '第20关 正好对上（挑错）：通过', '第21关 生日（说服它）：通过',
      '第25关 握手（说服它）：通过｜提交 1 次', '因为', '所以', '✓', '更喜欢哪种关：说服较真', '再出 10 关还想玩吗：想'];
    const missing = want.filter((x) => !(copied || '').includes(x));
    ok(copied && missing.length === 0, `“复制结果”写明完整版、25 关和第三章的提交记录${missing.length ? '，缺：' + missing.join(' / ') : ''}`);
  }
  await A.shot(name);
  await A.P.close();
}

// ---- 5. ?s= 预览：第三章的画面在完整版里也能直接打开 ----
{
  const A = await openAt('L25-pass');
  await A.waitSheet();
  ok((await A.sheet()).includes('说服了！'), '?s=L25-pass 能直接打开第 25 关的过关面板');
  await A.P.close();
}

await browser.close();
const bad = checks.filter(([c]) => !c);
console.log(`\n${checks.length - bad.length}/${checks.length} 项检查通过；控制台错误 ${errors.length} 个`);
for (const e of errors.slice(0, 10)) console.log('  ' + e);
process.exit(bad.length || errors.length ? 1 : 0);
