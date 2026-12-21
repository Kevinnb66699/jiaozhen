// 用无头 Chrome 检查选关页（2026-12-21 起，设计稿 D-Game.dc.html 的选关页，落地见 build/build-d.mjs 的 SELECT_LOGIC）：
//   三个入口（开始页“选关”、关卡页右上角的进度点、结束页“选关”）和“返回”；列的章、关、玩法、状态（通过、跳过、还没过、下一关）
//   和真记录对得上；点一关进去（玩过的从头来；过了的再过一遍，记录不变；跳过的回来做对了，算通过），第四章的关去 AI 页的那一关，
//   AI 页右上角的进度点回到选关页；?s=select-new / select-mid / select-done 三种预览（不读不写记录）；
//   双击打开的完整版只列 25 关、二十关的试玩版只列 20 关；开始页没有“主持人须知”和“你的作答会自动发给主持人”那行字；
//   关卡页标题里五个字的关名排成一行（进度点外面多了一圈框）；新手指引在选关页不出，回到关卡接着带；
//   从选关页直接去最后一关（第 32 关），过了点“看看成绩”到结束页（不回开始页），标题写还有几关没玩完。
// 网页用打包好的 cloudflare/public/jiaozhen/（index.html、ai.html），这里起一个只发这两个文件的小服务器，地址和线上一样：
// /jiaozhen/、/jiaozhen/ai，/jiaozhen/api/ 下的上报一律回 204。
// 用法：node build/build-d.mjs、node build/build-full.mjs、node build/build-ai.mjs、（cd cloudflare && node scripts/build-site.mjs）以后，
//      CHROME=/path/to/chrome node test/select-check.mjs   （需要 npm i puppeteer-core）
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { AI_LEVELS, AI_TEXT } from '../src/levels-ai.mjs';
import { REFUTE_LEVELS, REFUTE_FIRST_NO, CLAIM_TEXT } from '../src/levels-refute.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const PUB = join(root, 'cloudflare/public/jiaozhen');
const FULL = pathToFileURL(join(root, 'dist/jiaozhen-full.html')).href;
const TWENTY = pathToFileURL(join(root, 'dist/jiaozhen-v2-d.html')).href;
const KEY = 'jiaozhen_d_v2', AI_KEY = 'jiaozhen_ai_rec';
// 第四章：AI 关第 26–29 关、找反例第 30–32 关（和 build/build-full.mjs 给 JZ_AI_LEVELS 的一样）
const FOURTH = [...AI_LEVELS.map((L) => ({ id: L.id, n: L.no, name: L.name, tag: AI_TEXT.tag })),
  ...REFUTE_LEVELS.map((L, k) => ({ id: L.id, n: REFUTE_FIRST_NO + k, name: L.name, tag: CLAIM_TEXT.tag }))];
const CHAPTERS = [['第一章', '第 1–10 关', 10], ['第二章', '第 11–20 关', 10], ['第三章', '第 21–25 关', 5], ['第四章', '第 26–32 关', 7]];

const checks = [];
const errors = [];
const ok = (cond, msg) => { checks.push([!!cond, msg]); console.log((cond ? '✓ ' : '✗ ') + msg); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const squash = (s) => String(s || '').replace(/[\s\u200B]+/g, '');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// 只发两个网页的小服务器
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname.startsWith('/jiaozhen/api/')) { res.writeHead(204); res.end(); return; }
  const f = u.pathname === '/jiaozhen/' ? 'index.html' : u.pathname === '/jiaozhen/ai' ? 'ai.html' : null;
  if (!f) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
  res.end(readFileSync(join(PUB, f)));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const SITE = `http://127.0.0.1:${server.address().port}/jiaozhen/`;

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--allow-file-access-from-files'],
});

// ---------- 页面操作 ----------
async function settle(P, max = 2500) {
  const t0 = Date.now();
  while (Date.now() - t0 < max) {
    const busy = await P.evaluate(() => !!document.querySelector('.is-closing, .jz-ghost') || document.getAnimations().some((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations !== Infinity)).catch(() => true);
    if (!busy) return;
    await wait(40);
  }
}
async function open(url, { guide = false, w = 390, h = 844 } = {}) {
  const P = await browser.newPage();
  if (!guide) await P.evaluateOnNewDocument(() => { window.JZ_GUIDE_OFF = 1; }); // 新手指引只在最后一段测
  await P.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  P.on('console', (m) => { if (m.type() === 'error' && !/favicon|ERR_ABORTED|status of 404/.test(m.text())) errors.push(`${url} ${m.text()}`); });
  P.on('pageerror', (e) => errors.push(`${url} ${e}`));
  await P.goto(url, { waitUntil: 'load' });
  await P.waitForSelector('[data-jz] button, .jz-main', { timeout: 15000 });
  await wait(200); await settle(P);
  return P;
}
const text = (P) => P.evaluate(() => (document.querySelector('[data-jz]') || document.body).innerText);
// 真的点一下（量出按钮在屏幕上的位置再点），点了等动画走完
async function tapEl(P, h) {
  const at = () => h.evaluate((el) => {
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y);
    return { x, y, ok: !!hit && el.contains(hit) };
  });
  await h.evaluate((el) => el.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
  let p = await at();
  // 选关页顶上的标题是粘在顶上的：往上滚出来的那一行会躲在它下面，那就滚到中间再点
  if (!p.ok) { await h.evaluate((el) => el.scrollIntoView({ block: 'center', inline: 'nearest' })); await wait(60); p = await at(); }
  if (!p.ok) throw new Error('点不到：按钮被别的东西挡住了');
  await P.mouse.click(p.x, p.y);
  await wait(160); await settle(P);
}
async function tapSel(P, sel) { const h = await P.$(sel); if (!h) throw new Error('找不到 ' + sel); await tapEl(P, h); }
async function tapBtn(P, label) {
  const hs = await P.$$('[data-jz] button');
  for (const h of hs) {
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
// 选关页上看得到的东西
const sel = (P) => P.evaluate(() => {
  const box = document.querySelector('[data-jz] [data-sel-scroll]');
  if (!box) return null;
  const br = box.getBoundingClientRect(), head = box.querySelector('.jz-sel-head');
  return {
    title: box.querySelector('.jz-sel-title').textContent, count: box.querySelector('.jz-sel-count').textContent,
    headH: head.getBoundingClientRect().height, boxH: br.height,
    chapters: [...box.querySelectorAll('.jz-sel-ch')].map((s) => ({ title: s.querySelector('.jz-sel-chtitle').textContent, range: s.querySelector('.jz-sel-range').textContent, n: s.querySelectorAll('.jz-sel-row').length })),
    rows: [...box.querySelectorAll('.jz-sel-row')].map((b) => {
      const r = b.getBoundingClientRect();
      return { n: +b.querySelector('.jz-sel-no').textContent, name: b.querySelector('.jz-sel-rname').textContent, mode: b.querySelector('.jz-sel-rmode').textContent,
        st: b.getAttribute('data-sel'), aria: b.getAttribute('aria-label'), tag: (b.querySelector('.jz-sel-tag') || {}).textContent || '', ok: !!b.querySelector('.jz-sel-ok'),
        h: r.height, top: r.top - br.top, bottom: r.bottom - br.top };
    }),
  };
});
const stOf = (S) => Object.fromEntries(S.rows.map((r) => [r.n, r.st]));
// 关卡页：第几关、关名、标题排了几行、右上角进度点那一块
const level = (P) => P.evaluate(() => {
  const h1 = document.querySelector('[data-jz] .mo-level h1');
  if (!h1) return null;
  const tag = h1.previousElementSibling, lh = parseFloat(getComputedStyle(h1).lineHeight);
  const pill = document.querySelector('[data-jz] .jz-sel-dots'), btn = pill && pill.querySelector('.jz-sel-dotsbtn');
  const pr = pill && pill.getBoundingClientRect(), b = btn && btn.getBoundingClientRect();
  const hit = pr ? document.elementFromPoint(pr.left + pr.width / 2, pr.top + pr.height / 2) : null;
  return { tag: tag.textContent, name: h1.textContent, lines: Math.round(h1.getBoundingClientRect().height / lh), tagOneLine: tag.getBoundingClientRect().height < lh * 0.9 + 2,
    pillH: pr ? pr.height : 0, btnLabel: btn ? btn.getAttribute('aria-label') : '', btnCovers: !!(b && pr && b.width >= pr.width - 1 && b.height >= pr.height - 1), hitIsBtn: hit === btn,
    sheet: !!document.querySelector('[data-jz] [role="dialog"][aria-label="结果"]'), filled: document.querySelectorAll('[data-jz] .jz-slot.is-filled').length };
});
// 存一份记录：前几章哪几关过了、跳过了；第四章（AI 页记的）哪几关过了、跳过了
async function seed(P, main, ai = null) {
  await P.evaluate((KEY, AI_KEY, main, ai) => {
    localStorage.clear();
    const J = window.Jiaozhen, R = J.recorder(), t = Date.now() - 3600e3;
    J.levels.forEach((L, k) => {
      const S = R.data.levels[L.id];
      if (main.passed.includes(L.n)) Object.assign(S, { t0: t + k * 6e4, tEnd: t + k * 6e4 + 45e3, attempts: 1, passed: true, log: ['（之前玩过）✓'] });
      else if (main.skipped.includes(L.n)) Object.assign(S, { t0: t + k * 6e4, tEnd: t + k * 6e4 + 9e4, attempts: 3, skipped: true, log: ['一✗', '二✗', '三✗'] });
    });
    R.data.startedAt = t;
    localStorage.setItem(KEY, JSON.stringify(R.data));
    if (ai) {
      const levels = {};
      ai.passed.forEach((id) => { levels[id] = { t0: t, tEnd: t + 6e4, attempts: 1, hints: 0, passed: true, skipped: false, log: ['理由✓'] }; });
      ai.skipped.forEach((id) => { levels[id] = { t0: t, tEnd: t + 6e4, attempts: 3, hints: 0, passed: false, skipped: true, log: [] }; });
      localStorage.setItem(AI_KEY, JSON.stringify({ v: 1, levels }));
    }
  }, KEY, AI_KEY, main, ai);
  await P.reload({ waitUntil: 'load' });
  await P.waitForSelector('[data-jz] button');
  await wait(200); await settle(P);
}
const record = (P, id) => P.evaluate((KEY, id) => { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); return d && d.levels[id]; }, KEY, id);
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => a + k);

// 打开选关页时“下一关”那一行在屏幕上（不被顶上的标题挡住）
const nextShown = (S) => { const r = S.rows.find((x) => x.st === 'next'); return !!r && r.top >= S.headH - 1 && r.bottom <= S.boxH + 1; };

// ================= 1. 网站上的完整版：新玩家 =================
const P = await open(SITE);
const LV = await P.evaluate(() => window.Jiaozhen.levels.map((L) => ({ id: L.id, n: L.n, name: L.name, tag: L.tag })));
const ALL = [...LV, ...FOURTH];
{
  const t = squash(await text(P));
  ok(!t.includes('主持人须知') && !t.includes('自动发给主持人'), '开始页没有“主持人须知”，也没有“你的作答会自动发给主持人”那行字');
  const btns = await P.evaluate(() => {
    const row = document.querySelector('[data-jz] .jz-sel-startrow');
    return row ? [...row.querySelectorAll('button')].map((b) => ({ t: b.innerText.trim(), h: b.getBoundingClientRect().height })) : [];
  });
  ok(btns.length === 2 && btns[0].t === '开始' && btns[1].t === '选关' && btns.every((b) => b.h >= 44), `开始页底部一行是“开始”“选关”两个按钮，都不矮于 44（${JSON.stringify(btns)}）`);
}
await tapBtn(P, '选关');
let S = await sel(P);
ok(S && S.title === '选关' && S.count === '已通过 0 / 32 关', `开始页点“选关”打开选关页：${S && S.count}`);
ok(S && same(S.chapters.map((c) => [c.title, c.range, c.n]), CHAPTERS), '四章：第一、二章各 10 关，第三章 5 关，第四章 7 关，章名和关号范围对');
ok(S && S.rows.length === 32 && S.rows.every((r, k) => r.n === ALL[k].n && r.name === ALL[k].name && r.mode === ALL[k].tag), '32 关的关号、关名、玩法都和关卡数据一样（第四章是 AI 页的关）');
ok(S && S.rows[0].st === 'next' && S.rows[0].tag === '下一关' && S.rows.slice(1).every((r) => r.st === 'todo' && !r.ok && !r.tag), '新玩家：第 1 关标着“下一关”，别的关都还没过');
ok(S && S.rows.every((r) => r.h >= 44) && S.rows.every((r) => r.aria === `第 ${r.n} 关，${r.name}，${r.mode}，${{ next: '下一关', todo: '还没过', passed: '通过', skipped: '跳过' }[r.st]}`),
  '每一关是一个不矮于 44 的按钮，读屏读“第几关，关名，玩法，状态”');
await tapSel(P, '[data-jz] .jz-sel-back');
ok(!(await sel(P)) && squash(await text(P)).includes('话说得不够准'), '“返回”回到开始页');

// 从选关页直接进第 13 关；关卡页右上角的进度点打开选关页，“返回”回到这一关
await tapBtn(P, '选关');
await tapRow(P, 13);
let V = await level(P);
ok(V && V.tag === '第 13 关 · 挑错' && V.name === '也有人', `点第 13 关直接进这一关（${V && V.tag} ${V && V.name}）`);
ok((await record(P, 'L13')).t0 > 0, '进关记下了第 13 关开始的时间');
ok(V && V.pillH >= 44 && V.btnLabel === '选关' && V.btnCovers && V.hitIsBtn, '关卡页右上角的进度点那一块不矮于 44，整块都是“选关”按钮');
await tapSel(P, '[data-jz] .jz-sel-dotsbtn');
S = await sel(P);
ok(S && S.count === '已通过 0 / 32 关' && stOf(S)[1] === 'next' && stOf(S)[13] === 'todo', '关卡页点进度点打开选关页；没过的关不算，“下一关”还是第 1 关');
await tapSel(P, '[data-jz] .jz-sel-back');
V = await level(P);
ok(V && V.name === '也有人', '“返回”回到刚才那一关');
await P.close();

// ================= 2. 玩到一半：状态、自动滚到“下一关”、重玩、跳过的关回来做对了 =================
{
  const P = await open(SITE);
  const passed = [1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12];
  await seed(P, { passed, skipped: [9] }, { passed: ['A1'], skipped: ['A2'] });
  ok(squash(await text(P)).includes('继续第13关'), '开始页写“继续第 13 关”');
  await tapBtn(P, '选关');
  S = await sel(P);
  const st = stOf(S);
  ok(S.count === '已通过 12 / 32 关', `已通过 12 / 32 关（前几章 11 关，加上 AI 页的第 26 关）：${S.count}`);
  ok(passed.every((n) => st[n] === 'passed') && st[9] === 'skipped' && st[13] === 'next' && st[26] === 'passed' && st[27] === 'skipped'
    && S.rows.filter((r) => ![...passed, 9, 13, 26, 27].includes(r.n)).every((r) => r.st === 'todo'), '通过、跳过、下一关、还没过都对（第四章看 AI 页记的成绩）');
  ok(S.rows.filter((r) => r.st === 'passed').every((r) => r.ok && !r.tag) && S.rows.filter((r) => r.st === 'skipped').every((r) => r.tag === '跳过' && !r.ok), '通过的打勾，跳过的写“跳过”（不只靠颜色）');
  ok(nextShown(S), '打开时自动滚到“下一关”（第 13 关在屏幕上，不被顶上的标题挡住）');

  // 过了的关再玩一遍：从头来，做对了记录不变
  const before = await record(P, 'L1');
  await tapRow(P, 1);
  V = await level(P);
  ok(V && V.tag === '第 1 关 · 说准它' && V.filled === 0 && !V.sheet, '点过了的第 1 关：进去从头来（句子是空的）');
  for (const b of ['all', 'did']) { await tapSel(P, `[data-jz] [data-block="${b}"]`); await wait(300); await settle(P); }
  await tapBtn(P, '检查');
  await wait(400); await settle(P);
  ok(await P.evaluate(() => !!document.querySelector('[data-jz] .jz-sheet.is-pass')), '再拼对一遍，照样出过关面板');
  ok(same(await record(P, 'L1'), before), '过了的关再过一遍，记录一点没变（提交次数、用时都还是原来的）');
  await tapBtn(P, '下一关');
  V = await level(P);
  ok(V && V.tag === '第 2 关 · 说准它' && V.filled === 0 && !V.sheet, '点“下一关”进第 2 关（也是过了的关），从头来');

  // 跳过的第 9 关回来做对了：算通过
  await tapSel(P, '[data-jz] .jz-sel-dotsbtn');
  await tapRow(P, 9);
  V = await level(P);
  ok(V && V.tag === '第 9 关 · 挑错' && !V.sheet, '点跳过的第 9 关，进去从头来');
  // 钥匙 A 开 1 号门、B 开 2 号门、C 开 3 号门：较真的说法抓到了
  for (const [k, d] of [['A', 1], ['B', 2], ['C', 3]]) {
    const h = await P.evaluateHandle((k, d) => [...document.querySelectorAll('[data-jz] button[aria-pressed]')].find((b) => (b.getAttribute('aria-label') || '').startsWith('钥匙 ' + k) && (b.getAttribute('aria-label') || '').includes(d + ' 号门')), k, d);
    await tapEl(P, h.asElement());
  }
  await tapBtn(P, '就是这种情况！');
  await wait(400); await settle(P);
  const r9 = await record(P, 'L5');
  ok(r9.passed && !r9.skipped && r9.attempts === 4, `跳过的关回来做对了，记录改成通过（提交 ${r9.attempts} 次）`);
  await P.reload({ waitUntil: 'load' }); await wait(200); await settle(P);
  await tapBtn(P, '选关');
  S = await sel(P);
  ok(stOf(S)[9] === 'passed' && S.count === '已通过 13 / 32 关', `选关页里第 9 关变成通过：${S.count}`);

  // 第四章的关：去 AI 页的那一关
  await tapRow(P, 30);
  await P.waitForSelector('.jz-main h1', { timeout: 15000 }); await wait(300);
  const ai = await P.evaluate(() => ({ path: location.pathname + location.search, h1: document.querySelector('.jz-main h1').textContent, tag: document.querySelector('.jz-tag-s').textContent }));
  ok(ai.path === '/jiaozhen/ai?l=C1' && ai.h1 === '感冒了' && ai.tag.startsWith('第 30 关'), `点第 30 关去 AI 页的第 30 关（${ai.path}，${ai.tag}）`);
  const link = await P.evaluate(() => { const a = document.querySelector('.jz-top a.jz-sel-dots'); if (!a) return null; const r = a.getBoundingClientRect(); return { href: a.getAttribute('href'), label: a.getAttribute('aria-label'), h: r.height, dots: a.querySelectorAll('.jz-pd').length }; });
  ok(link && link.href === '/jiaozhen/#select' && link.label === '选关' && link.h >= 44 && link.dots === 7, `AI 页右上角的进度点也是“选关”（${JSON.stringify(link)}）`);
  await tapSel(P, '.jz-top a.jz-sel-dots');
  await P.waitForSelector('[data-jz] [data-sel-scroll]', { timeout: 15000 }); await wait(300); await settle(P);
  S = await sel(P);
  ok(S && S.count === '已通过 13 / 32 关' && (await P.evaluate(() => location.hash)) === '', 'AI 页点进度点回到选关页（地址上的 #select 去掉了）');
  await tapSel(P, '[data-jz] .jz-sel-back');
  ok(squash(await text(P)).includes('继续第13关'), '从那里“返回”到开始页');
  await P.close();
}

// ================= 3. 都玩完了：结束页的“选关” =================
{
  const P = await open(SITE);
  await seed(P, { passed: range(1, 25), skipped: [] }, { passed: FOURTH.map((Q) => Q.id), skipped: [] });
  await tapBtn(P, '看看成绩');
  const b = await P.evaluate(() => { const x = document.querySelector('[data-jz] .jz-sel-endbtn'); if (!x) return null; const r = x.getBoundingClientRect(); return { t: x.innerText.trim(), h: r.height }; });
  ok(squash(await text(P)).includes('三十二关都玩完了') && b && b.t === '选关' && b.h >= 50, `结束页有“选关”按钮，没被压扁（高 ${b && b.h}）`);
  await tapSel(P, '[data-jz] .jz-sel-endbtn');
  S = await sel(P);
  ok(S && S.count === '已通过 32 / 32 关' && S.rows.every((r) => r.st === 'passed'), '结束页点“选关”：32 关都打勾，没有“下一关”');
  await tapSel(P, '[data-jz] .jz-sel-back');
  ok(squash(await text(P)).includes('三十二关都玩完了'), '“返回”回到结束页');
  await P.close();
}

// ================= 4. 三种预览（设计稿的 select-new / select-mid / select-done） =================
{
  const P = await open(SITE);
  await seed(P, { passed: [1, 2], skipped: [] });
  const keep = await P.evaluate((KEY) => localStorage.getItem(KEY), KEY);
  const want = {
    'select-new': ['已通过 0 / 32 关', { 1: 'next' }],
    'select-mid': ['已通过 11 / 32 关', { 9: 'skipped', 12: 'passed', 13: 'next', 14: 'todo' }],
    'select-done': ['已通过 30 / 32 关', { 16: 'skipped', 28: 'skipped', 32: 'passed' }],
  };
  for (const [s, [count, sts]] of Object.entries(want)) {
    await P.goto(SITE + '?s=' + s, { waitUntil: 'load' }); await wait(500); await settle(P);
    S = await sel(P);
    const st = S && stOf(S);
    ok(S && S.count === count && Object.entries(sts).every(([n, x]) => st[n] === x) && (s === 'select-done' ? !S.rows.some((r) => r.st === 'next') : nextShown(S)),
      `?s=${s}：${S && S.count}，状态照设计稿${s === 'select-done' ? '' : '，“下一关”在屏幕上'}`);
  }
  await tapRow(P, 30);
  ok((await P.evaluate(() => location.pathname + location.search)) === '/jiaozhen/?s=select-done' && !!(await sel(P)), '预览里点第四章的关不去 AI 页');
  ok((await P.evaluate((KEY) => localStorage.getItem(KEY), KEY)) === keep, '预览不读也不写存着的记录');
  // 关卡页标题：五个字的关名排一行（一章十关，进度点外面多了一圈框）
  for (const [s, name] of [['L2', '同一把钥匙'], ['L7', '谁交了罚款'], ['L8', '没用的钥匙'], ['L11', '不是每个人'], ['L17', '打不开的门']]) {
    await P.goto(SITE + '?s=' + s, { waitUntil: 'load' }); await wait(500); await settle(P);
    V = await level(P);
    ok(V && V.name === name && V.lines === 1 && V.tagOneLine, `关卡页标题“${V && V.tag}”“${V && V.name}”都排一行`);
  }
  await P.close();
}

// ================= 5. 双击打开的完整版（25 关）、二十关的试玩版（20 关） =================
for (const [url, count, chapters, what] of [[FULL, '已通过 0 / 25 关', 3, '双击打开的完整版：没有第四章'], [TWENTY, '已通过 0 / 20 关', 2, '二十关的试玩版：只有前两章']]) {
  const P = await open(url);
  await tapBtn(P, '选关');
  S = await sel(P);
  ok(S && S.count === count && S.chapters.length === chapters && same(S.chapters.map((c) => [c.title, c.range, c.n]), CHAPTERS.slice(0, chapters)), `${what}（${S && S.count}）`);
  await tapRow(P, 20);
  V = await level(P);
  ok(V && V.tag === '第 20 关 · 挑错' && V.name === '正好对上', `${what}，点第 20 关进得去`);
  await P.close();
}

// ================= 6. 新手指引：选关页上不出，回到第 1 关接着带 =================
{
  const P = await open(SITE, { guide: true });
  await P.evaluate(() => localStorage.clear()); // 前面几段存的记录、看过指引的记录都清掉，当新玩家
  await P.reload({ waitUntil: 'load' }); await wait(300); await settle(P);
  await tapBtn(P, '开始');
  const on = async () => P.evaluate(() => !!(window.JZGUIDE && window.JZGUIDE.active));
  let t0 = Date.now(); while (!(await on()) && Date.now() - t0 < 5000) await wait(100);
  ok(await on(), '新玩家进第 1 关，新手指引出来了');
  await tapSel(P, '[data-jz] .jz-sel-dotsbtn');
  await wait(400);
  ok(!(await on()) && !!(await sel(P)), '打开选关页，指引收起来');
  await tapSel(P, '[data-jz] .jz-sel-back');
  t0 = Date.now(); while (!(await on()) && Date.now() - t0 < 5000) await wait(100);
  ok(await on(), '回到第 1 关，指引接着带（还没看完）');
  await P.close();
}

// ================= 7. 跳着玩：从选关页直接去第 32 关，过了点“看看成绩”到结束页 =================
{
  const P = await open(SITE);
  await P.evaluate(() => localStorage.clear()); // 新玩家
  await P.reload({ waitUntil: 'load' }); await P.waitForSelector('[data-jz] button'); await wait(200); await settle(P);
  await tapBtn(P, '选关');
  let nav = P.waitForNavigation({ waitUntil: 'load' });
  await tapRow(P, 32);
  await nav;
  await P.waitForFunction(() => window.JZAI && window.JZAI.claim, { timeout: 20000 });
  ok(await P.evaluate(() => window.JZAI.level) === FOURTH[FOURTH.length - 1].id, `选关页点第 32 关，到 AI 页的第 32 关（${FOURTH[FOURTH.length - 1].name}）`);
  // 照答案玩一轮（和 test/play-full.mjs 的 claimRound 一样：没毛病的点“这句没毛病”，有漏洞的摆出反例）
  const sheetButtons = () => P.evaluate(() => [...document.querySelectorAll('.jz-sheet:not(.is-out) button')].map((b) => b.textContent));
  const Q = await P.evaluate(() => { const x = window.JZ_AI.levels.find((q) => q.id === window.JZAI.level); return { round: x.rounds[0], claims: x.claims.map((c) => ({ id: c.id, valid: c.valid, example: c.example })) }; });
  let bs = [];
  for (const id of Q.round) {
    const c = Q.claims.find((x) => x.id === id);
    if (c.valid) await P.evaluate(() => window.JZAI.ok());
    else await P.evaluate((w) => { window.JZAI.setWorld(w); window.JZAI.check(); }, c.example);
    await wait(200);
    bs = await sheetButtons();
    const nx = bs.find((b) => b === '下一句' || b === '这一轮说完了');
    if (!nx) break;
    await P.evaluate((t) => { const sh = document.querySelector('.jz-sheet:not(.is-out)'); window.__jzTapped = sh; [...sh.querySelectorAll('button')].find((b) => b.textContent === t).click(); }, nx);
    await P.waitForFunction(() => !window.__jzTapped.isConnected, { timeout: 5000 });
  }
  await wait(200);
  bs = await sheetButtons();
  ok(bs.includes('看看成绩'), `第 32 关一轮全对，面板上的按钮是“看看成绩”（${bs.join('、')}）`);
  nav = P.waitForNavigation({ waitUntil: 'load' });
  await P.evaluate(() => [...document.querySelectorAll('.jz-sheet:not(.is-out) button')].find((b) => b.textContent === '看看成绩').click());
  await nav;
  await P.waitForSelector('[data-jz] button'); await wait(200); await settle(P);
  const t = squash(await text(P));
  ok(t.includes('还有31关没玩完') && t.includes('通过了1关') && !t.includes('都玩完了') && !t.includes('话说得不够准'),
    '“看看成绩”到结束页，不回开始页：标题写“还有 31 关没玩完”，“通过了 1 关”');
  ok(!P.url().includes('#end'), '地址里的 #end 去掉了（刷新不会又跳到结束页）');
  const rows = await P.evaluate(() => [...document.querySelectorAll('[data-jz] ol li')].map((li) => li.innerText.replace(/\s+/g, '')).filter((x) => /^\d+/.test(x)));
  ok(rows.length === 32 && rows.filter((r) => r.includes('通过')).length === 1 && rows.find((r) => r.startsWith('32')).includes('通过') && rows.filter((r) => r.includes('没玩完')).length === 31,
    '成绩表 32 关：第 32 关通过，别的 31 关写“没玩完”');
  await tapSel(P, '[data-jz] .jz-sel-endbtn');
  S = await sel(P);
  const st = S ? stOf(S) : {};
  ok(S && S.count === '已通过 1 / 32 关' && st[32] === 'passed' && st[1] === 'next', '结束页点“选关”：已通过 1 / 32 关，第 32 关打勾，下一关是第 1 关');
  await tapSel(P, '[data-jz] .jz-sel-back');
  ok(squash(await text(P)).includes('还有31关没玩完'), '“返回”回到结束页');
  // 都玩完了（过了或跳过了）再回来：标题照旧“三十二关都玩完了！”
  await seed(P, { passed: range(1, 24), skipped: [25] }, { passed: FOURTH.map((x) => x.id), skipped: [] });
  await P.goto('about:blank'); // 同一个地址只改 #end 不会重新打开网页
  await P.goto(SITE + '#end', { waitUntil: 'load' });
  await P.waitForSelector('[data-jz] button'); await wait(200); await settle(P);
  ok(squash(await text(P)).includes('三十二关都玩完了'), '都玩完了（第 25 关跳过）再从 AI 页回来：标题照旧“三十二关都玩完了！”');
  await P.close();
}

await browser.close();
server.close();
if (errors.length) console.log('控制台错误：\n' + errors.join('\n'));
const bad = checks.filter((c) => !c[0]);
console.log(`\n${checks.length - bad.length}/${checks.length} 项检查通过；控制台错误 ${errors.length} 个`);
process.exit(bad.length || errors.length ? 1 : 0);
