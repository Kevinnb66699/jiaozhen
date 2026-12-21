// 新手指引（src/guide/）在无头 Chrome 里走一遍：
//   1. 三版都放的样品（这里先用 JZ_GUIDE=A,B,C 打进 dist/.guide-check/，测完删掉）：五种玩法 × A、B、C 都出来、做了往下走、
//      积木拿下来退回上一步、结果面板出来就收、不挡要点的按钮、能跳过；挑错、说服较真、AI 关、找反例动一下手指引就收，不催着交。
//   2. 正式打的包（dist/jiaozhen-full.html、dist/jiaozhen-ai.html，默认 src/guide/variant.mjs 那一版）：新玩家从开始页进第 1 关会出；
//      跳过后记下、刷新不再出；“换下一位试玩者”清掉后又会出；以前过过这种关的老玩家不出；?s= 预览不出；
//      AI 页第 26 关、第 30 关各出一次；测试设了 window.JZ_GUIDE_OFF 就不出。
// 用法：node build/build-full.mjs && node build/build-ai.mjs 以后，CHROME=/path/to/chrome node test/guide-check.mjs   （需要 npm i puppeteer-core）
import puppeteer from 'puppeteer-core';
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import GUIDE_DEFAULT from '../src/guide/variant.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const FULL = join(root, 'dist/jiaozhen-full.html'), AI = join(root, 'dist/jiaozhen-ai.html');
const TMP = 'dist/.guide-check';
const S_FULL = join(root, TMP, 'full.html'), S_AI = join(root, TMP, 'ai.html');
const checks = [];
const ok = (cond, msg, extra) => { checks.push(!!cond); console.log((cond ? '✓ ' : '✗ ') + msg + (!cond && extra !== undefined ? `\n    ${JSON.stringify(extra).slice(0, 300)}` : '')); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// 三版都放的样品
for (const [script, out] of [['build/build-full.mjs', TMP + '/full.html'], ['build/build-ai.mjs', TMP + '/ai.html']]) {
  execFileSync(process.execPath, [join(root, script)], { cwd: root, env: { ...process.env, JZ_GUIDE: 'A,B,C', JZ_OUT: out }, stdio: 'ignore' });
}

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true,
  args: ['--no-sandbox', '--no-proxy-server', '--allow-file-access-from-files'],
});
async function open(file, q = '', { fresh = true, off = false, seed = 0, size = [390, 844] } = {}) {
  const P = await browser.newPage();
  P.errs = [];
  P.on('pageerror', (e) => P.errs.push(String(e)));
  P.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) P.errs.push(m.text()); });
  if (off) await P.evaluateOnNewDocument(() => { window.JZ_GUIDE_OFF = 1; });
  await P.setViewport({ width: size[0], height: size[1], deviceScaleFactor: 1, isMobile: size[0] < 600, hasTouch: size[0] < 600 });
  await P.goto(pathToFileURL(file).href + q, { waitUntil: 'load' });
  if (fresh || seed) {
    await P.evaluate((seed) => {
      localStorage.clear();
      if (!seed || !window.Jiaozhen) return;
      // 老玩家：前 seed 关都过了（和 test/play-full.mjs 的做法一样）
      const R = window.Jiaozhen.recorder(), t = Date.now() - 3600e3;
      window.Jiaozhen.levels.slice(0, seed).forEach((L, k) => { Object.assign(R.data.levels[L.id], { t0: t + k * 60e3, tEnd: t + k * 60e3 + 45e3, attempts: 1, passed: true, log: ['（之前玩过）✓'] }); });
      R.data.startedAt = t;
      localStorage.setItem('jiaozhen_d_v2', JSON.stringify(R.data));
    }, seed);
    await P.reload({ waitUntil: 'load' });
  }
  return P;
}
const G = (P) => P.evaluate(() => window.JZGUIDE ? { v: window.JZGUIDE.variant, a: window.JZGUIDE.active, s: window.JZGUIDE.step } : null);
async function until(P, fn, ms = 4000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await P.evaluate(fn)) return true; await wait(60); } return false; }
async function click(P, sel, i = 0) {
  const h = (await P.$$(sel))[i];
  if (!h) throw new Error('页面上没有 ' + sel + ' 第 ' + i + ' 个');
  await h.evaluate((el) => el.scrollIntoView({ block: 'nearest' }));
  await wait(80);
  const r = await h.boundingBox();
  await P.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
  await wait(450);
}
async function button(P, label) {
  const i = await P.evaluate((label) => [...document.querySelectorAll('button')].findIndex((b) => (b.innerText || '').replace(/\s/g, '') === label && b.getBoundingClientRect().height > 0), label);
  if (i < 0) throw new Error('页面上没有按钮“' + label + '”');
  await click(P, 'button', i);
}
const hasButton = (P, re) => P.evaluate((src) => [...document.querySelectorAll('button')].some((b) => new RegExp(src).test((b.innerText || '').replace(/\s/g, '')) && b.getBoundingClientRect().height > 0), re.source);
// 点到的是不是这个元素本身（没被指引挡住）
const reachable = (P, sel) => P.evaluate((sel) => {
  const el = document.querySelector(sel); if (!el) return false;
  const r = el.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return !!t && (t === el || el.contains(t));
}, sel);
const sheetUp = () => { const s = document.querySelector('.jz-sheet'); return !!(s && s.getBoundingClientRect().height > 0); };
const layerOn = (P) => P.evaluate(() => { const l = document.querySelector('.jzg-layer'); return !!l && l.classList.contains('is-on'); });
const guideStore = (P) => P.evaluate(() => localStorage.getItem('jiaozhen_guide'));
// 收起指引：A、B 点“跳过指引”，C 点“我来试试”
const dismiss = (P, v) => click(P, v === 'C' ? '.jzg-cbtn' : '.jzg-skip');

// 第 1 关的两块积木：第一格放“每个人都”，第二格放能放进去的第一块
const blockFor = (P, slot) => P.evaluate((slot) => {
  const J = window.Jiaozhen, L = J.levels.find((x) => x.id === 'L1');
  return [...document.querySelectorAll('[data-bank] .jz-blk[data-block]')].findIndex((b) => !b.disabled && J.accepts('L1', L.slots[slot].id, b.getAttribute('data-block')));
}, slot);
// [玩法, 网页, 地址, 交的按钮, 按钮上的字, 动手, 再动一下（只有说准它：两格都放了才算拼好）]
const MODES = [
  ['build', S_FULL, '?s=L1', '.mo-level .mo-tray .a-main', '检查', async (P) => { await click(P, '[data-bank] .jz-blk[data-block]', await blockFor(P, 0)); }, async (P) => { await click(P, '[data-bank] .jz-blk[data-block]', await blockFor(P, 1)); }],
  ['hunt', S_FULL, '?s=L5', '.mo-level .mo-tray .a-main', '就是这种情况！', async (P) => { await click(P, '.mo-level button[aria-pressed]', 2); }],
  ['cmd', S_FULL, '?s=L21', '.mo-level .mo-tray .a-main', '说服较真', async (P) => { await click(P, '[data-bank] .jz-blk[data-block]:not([disabled])', 1); }],
  ['ai', S_AI, '?l=A1', '.jz-bar .a-main', '说服较真', async (P) => { await click(P, '.jz-chip'); }],
  ['claims', S_AI, '?l=C1', '.jz-bar .a-main', '就是这种情况！', async (P) => { await click(P, '.jz-board.is-live .jz-tog', 1); }],
];

// ---- 1. 样品：五种玩法 × 三版 ----
for (const v of ['A', 'B', 'C']) {
  for (const [mode, file, q, check, label, act, act2] of MODES) {
    const tag = `${mode} · ${v}`;
    const P = await open(file, q + '&guide=' + v);
    const up = await until(P, () => window.JZGUIDE && window.JZGUIDE.active);
    let g = await G(P);
    ok(up && g.a === mode && g.v === v, `${tag}：进关出指引，认出玩法`, g);
    if (v === 'C') {
      ok(!!(await P.$('.jzg-card')) && !(await reachable(P, check)), `${tag}：说明卡盖住底下的按钮`);
      await click(P, '.jzg-cbtn');
      await wait(300);
      g = await G(P);
      ok(!g.a && !(await P.$('.jzg-card')) && (await reachable(P, check)), `${tag}：点“我来试试”卡片收起，按钮能点`, g);
    } else {
      if (v === 'B') {
        ok(g.s === 0 && !!(await P.$('.jzg-next:not([hidden])')) && !!(await P.$('.jzg-mask')), `${tag}：先压暗讲一句，带“下一步”`, g);
        await click(P, '.jzg-next');
      }
      const s0 = (await G(P)).s;
      const said = await P.evaluate(() => { const t = document.querySelector('.jzg-tip .jzg-text'); return t ? t.textContent : ''; });
      if (mode !== 'build') ok(said.includes('“' + label + '”'), `${tag}：动手那一步的话里说了什么时候点“${label}”`, said);
      if (v === 'A') {
        await wait(1500);
        ok(await P.evaluate(() => !!document.querySelector('.jzg-hand') && !document.querySelector('.jzg-mask')), `${tag}：有手、不压暗`);
      }
      await act(P);
      if (act2) {
        ok((await G(P)).s === s0, `${tag}：只放了一块，还停在这一步`);
        await act2(P);
      }
      g = await G(P);
      if (mode !== 'build') {
        // 放了一张理由卡、点了一个格子、写了一个字，按钮就能点了，但不等于做完：指引收起，不指着按钮催
        await wait(300);
        g = await G(P);
        ok(!g.a && !(await layerOn(P)) && (await reachable(P, check)), `${tag}：动了一下手指引就收起，不催着交`, g);
        await click(P, check);
        ok(await until(P, sheetUp, 6000), `${tag}：自己点“${label}”照常出结果`);
        ok(P.errs.length === 0, `${tag}：页面没报错`, P.errs);
        await P.close();
        continue;
      }
      ok(g.s === s0 + 1, `${tag}：做完这一步，走到下一步`, g);
      {
        await click(P, '[data-slot="1"]');
        await wait(300);
        const back = (await G(P)).s;
        await act2(P);
        ok(back === s0 && (await G(P)).s === s0 + 1, `${tag}：积木拿下来退回上一步，放回去又往前走`, { back, now: await G(P) });
      }
      ok(await reachable(P, check), `${tag}：要点的按钮没被挡住`);
      await click(P, check);
      const done = await until(P, sheetUp, 6000);
      await wait(300);
      g = await G(P);
      ok(done && !g.a && !(await layerOn(P)), `${tag}：点了按钮出结果，指引收起`, g);
    }
    ok(P.errs.length === 0, `${tag}：页面没报错`, P.errs);
    await P.close();
  }
}
{
  const P = await open(S_FULL, '?s=L1&guide=A');
  await until(P, () => window.JZGUIDE && window.JZGUIDE.active);
  await wait(600);
  await click(P, '.jzg-skip');
  const g1 = await G(P);
  await wait(1500);
  const g2 = await G(P);
  ok(!g1.a && !g2.a && P.errs.length === 0, '点“跳过指引”马上收，同一关不再出', { g1, g2 });
  await P.close();
}
// 第 1 关 A：手和拖着的积木画在话框上面，话框不挡手拖积木走的路；放好第一块，手就不再比划、话框不挪
for (const size of [[390, 844], [375, 667], [1280, 800]]) {
  const tag = `说准它 · A · ${size.join('×')}`;
  const P = await open(S_FULL, '?s=L1&guide=A', { size });
  await until(P, () => window.JZGUIDE && window.JZGUIDE.active);
  const z = await P.evaluate(() => { const zi = (s) => +getComputedStyle(document.querySelector(s)).zIndex || 0; return { tip: zi('.jzg-tip'), hand: zi('.jzg-hand'), ring: zi('.jzg-ring') }; });
  ok(z.hand > z.tip && z.ring > z.tip, `${tag}：手和点下去的圈画在话框上面`, z);
  const seen = await P.evaluate(() => new Promise((res) => {
    const out = { ghost: 0, hit: 0, ghostZ: null }, t0 = performance.now(), R = (e) => e.getBoundingClientRect();
    const cut = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    (function f() {
      const tip = document.querySelector('.jzg-tip'), g = document.querySelector('.jzg-ghost');
      if (g && tip && +getComputedStyle(g).opacity > 0.05) {
        out.ghost++;
        if (out.ghostZ === null) out.ghostZ = +getComputedStyle(g).zIndex || 0;
        if (cut(R(g), R(tip)) > 0) out.hit++;
      }
      if (performance.now() - t0 < 4500) requestAnimationFrame(f); else res(out);
    })();
  }));
  ok(seen.ghost > 10 && seen.hit === 0 && seen.ghostZ > z.tip, `${tag}：手拖积木走的路上没有话框，拖着的积木也画在话框上面`, seen);
  const tipAt = () => P.evaluate(() => document.querySelector('.jzg-tip').style.transform);
  const before = await tipAt();
  await click(P, '[data-bank] .jz-blk[data-block]', await blockFor(P, 0));
  await wait(2500);
  const st = await P.evaluate(() => ({ hand: +getComputedStyle(document.querySelector('.jzg-hand')).opacity, ghost: !!document.querySelector('.jzg-ghost'), s: window.JZGUIDE.step }));
  const after = await tipAt();
  ok(st.hand === 0 && !st.ghost && st.s === 0 && after === before, `${tag}：放好第一块，手就不再比划，话框也不挪`, { st, before, after });
  ok(P.errs.length === 0, `${tag}：页面没报错`, P.errs);
  await P.close();
}
// 玩家自己拖积木经过话框：拖着的积木画在话框上面（话框不藏），话框也不挡游戏找手指下面的空格；松手放进空格后都恢复
for (const v of ['A', 'B']) {
  const tag = `说准它 · ${v} · 自己拖积木`;
  const P = await open(S_FULL, '?s=L1&guide=' + v);
  await until(P, () => window.JZGUIDE && window.JZGUIDE.active);
  if (v === 'B') await click(P, '.jzg-next');
  await wait(600);
  const tipNow = () => P.evaluate(() => { const t = document.querySelector('.jzg-tip'), r = t.getBoundingClientRect(), cs = getComputedStyle(t); return { x: r.x + r.width / 2, y: r.y + r.height / 2, shown: cs.filter === 'none' && cs.opacity === '1' && cs.visibility === 'visible', pe: cs.pointerEvents }; });
  const t0 = await tipNow();
  const a = await (await P.$$('[data-bank] .jz-blk[data-block]'))[await blockFor(P, 0)].boundingBox();
  await P.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await P.mouse.down();
  await P.mouse.move(t0.x, t0.y, { steps: 12 });
  await wait(250);
  const mid = await tipNow();
  const hit = await P.evaluate((x, y) => { const e = document.elementFromPoint(x, y); return !!(e && e.closest('.jzg-layer')); }, t0.x, t0.y);
  const mir = await P.evaluate(() => {
    const g = document.querySelector('.jd .jz-ghost:not(.jzg-mirror)'), m = document.querySelector('.jzg-layer .jzg-mirror');
    if (!g || !m) return { g: !!g, m: !!m };
    const a = g.getBoundingClientRect(), b = m.getBoundingClientRect();
    return { off: Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.width - b.width), Math.abs(a.height - b.height)), same: m.textContent === g.textContent, gv: getComputedStyle(g).visibility, mz: +getComputedStyle(m).zIndex, tz: +getComputedStyle(document.querySelector('.jzg-tip')).zIndex };
  });
  ok(t0.shown && mid.shown && mir.off <= 1 && mir.same && mir.gv === 'hidden' && mir.mz > mir.tz, `${tag}：拖到话框上时积木画在话框上面，话框照样在`, { t0, mid, mir });
  ok(mid.pe === 'none' && !hit, `${tag}：拖的时候话框不挡游戏找手指下面的空格`, { mid, hit });
  const sl = await (await P.$('[data-slot="0"]')).boundingBox();
  await P.mouse.move(sl.x + sl.width / 2, sl.y + sl.height / 2, { steps: 8 });
  await P.mouse.up();
  await wait(700);
  const end = await tipNow();
  const placed = await P.evaluate(() => !document.querySelector('[data-slot="0"]').classList.contains('is-empty'));
  const left = await P.evaluate(() => ({ mirrors: document.querySelectorAll('.jzg-mirror').length, html: document.documentElement.classList.contains('jzg-mirroring') }));
  ok(placed && end.shown && end.pe === 'auto' && !left.mirrors && !left.html, `${tag}：松手放进空格，照着画的那块收掉，一切照旧`, { placed, end, left });
  ok(P.errs.length === 0, `${tag}：页面没报错`, P.errs);
  await P.close();
}

// ---- 2. 正式打的包 ----
const V = GUIDE_DEFAULT;
{
  const P = await open(FULL);
  ok(await P.evaluate(() => !!window.JZ_GUIDE_CFG && window.JZ_GUIDE_CFG.variants.join() === (window.JZGUIDE && window.JZGUIDE.variant)), `完整版里放了一版指引（${V}）`);
  await button(P, '开始');
  const up = await until(P, () => window.JZGUIDE && window.JZGUIDE.active === 'build', 5000);
  ok(up && (await G(P)).v === V, `新玩家点“开始”进第 1 关，出指引（${V} 版）`, await G(P));
  await dismiss(P, V);
  ok(/"build":1/.test((await guideStore(P)) || ''), '收起后记下看过“说准它”', await guideStore(P));
  await P.reload({ waitUntil: 'load' });
  await wait(400);
  ok(await hasButton(P, /^继续第1关$/), '刷新后开始页是“继续第 1 关”');
  await button(P, '继续第1关');
  await wait(2200);
  ok(!(await G(P)).a, '看过的不再出');
  await P.reload({ waitUntil: 'load' });
  await wait(400);
  await button(P, '换下一位试玩者');
  await button(P, '确定清空？再点一次');
  ok((await guideStore(P)) === null, '“换下一位试玩者”把看过指引的记录也清掉', await guideStore(P));
  await button(P, '开始');
  ok(await until(P, () => window.JZGUIDE && window.JZGUIDE.active === 'build', 5000), '下一位进第 1 关，又出指引');
  ok(P.errs.length === 0, '完整版页面没报错', P.errs);
  await P.close();
}
{
  const P = await open(FULL, '', { seed: 1 });
  ok(await hasButton(P, /^继续第2关$/), '老玩家（第 1 关过了）开始页是“继续第 2 关”');
  await button(P, '继续第2关');
  await wait(2200);
  ok(!(await G(P)).a && (await guideStore(P)) === null, '老玩家进第 2 关不出指引（说准它以前玩过）');
  await P.close();
}
{
  const P = await open(FULL, '?s=L1');
  await wait(2200);
  ok(!(await G(P)), '?s= 预览不出指引');
  await P.close();
}
{
  const P = await open(FULL, '', { off: true });
  await button(P, '开始');
  await wait(2200);
  ok(!(await layerOn(P)) && !(await G(P)), '设了 window.JZ_GUIDE_OFF 不出指引（其他测试用）');
  await P.close();
}
{
  const P = await open(AI, '?l=A1');
  const up = await until(P, () => window.JZGUIDE && window.JZGUIDE.active === 'ai', 5000);
  ok(up && (await G(P)).v === V, `AI 页第 26 关出指引（${V} 版）`, await G(P));
  await dismiss(P, V);
  await P.reload({ waitUntil: 'load' });
  await wait(2200);
  ok(!(await G(P)).a && /"ai":1/.test((await guideStore(P)) || ''), 'AI 关看过的不再出');
  await P.goto(pathToFileURL(AI).href + '?l=C1', { waitUntil: 'load' });
  ok(await until(P, () => window.JZGUIDE && window.JZGUIDE.active === 'claims', 5000), '第 30 关（找反例）另出一次');
  ok(P.errs.length === 0, 'AI 页没报错', P.errs);
  await P.close();
}

await browser.close();
rmSync(join(root, TMP), { recursive: true, force: true });
const bad = checks.filter((c) => !c).length;
console.log(`\n${checks.length - bad}/${checks.length} 项通过`);
process.exit(bad ? 1 : 0);
