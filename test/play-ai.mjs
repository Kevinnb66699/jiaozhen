// 在无头 Chrome 里玩 AI 关样品页：演示版（双击打开的文件）的 7 种写法、提示、Lean 写法、手机尺寸，
// 以及放在模拟模式服务器上（--ai-mock，判定是真 Lean）时自己写理由、出错时的面板。
// 用法：node build/build-ai.mjs 以后，CHROME=/path/to/chrome LEAN=/path/to/lean node test/play-ai.mjs   （需要 npm i puppeteer-core）
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const FILE = join(root, process.argv[2] || 'dist/jiaozhen-ai.html');
const checks = [];
const ok = (cond, msg, extra) => { checks.push(!!cond); console.log((cond ? '✓ ' : '✗ ') + msg + (!cond && extra !== undefined ? `\n    ${JSON.stringify(extra).slice(0, 300)}` : '')); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true,
  args: ['--no-sandbox', '--no-proxy-server', '--allow-file-access-from-files'],
});
const errors = [];
async function open(url, w = 390, h = 844) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(e.message));
  // 限速那一步服务器故意回 429，浏览器会在控制台记一笔，不算页面出错
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|status of 429/.test(m.text())) errors.push(m.text()); });
  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => window.JZAI);
  return page;
}
const sheet = (page) => page.evaluate(() => {
  const s = document.querySelector('.jz-sheet:not(.is-out)');
  if (!s) return null;
  return {
    text: s.innerText,
    title: (s.querySelector('.jz-pill, .jz-big') || {}).textContent || '',
    marks: [...((s.querySelector('.jz-rows') || s).querySelectorAll('.jz-mark'))].map((m) => m.textContent),
    world: [...s.querySelectorAll('.jz-rows')].slice(1).map((r) => r.innerText.replace(/\s+/g, ' ')).join(' | '),
    hl: [...s.querySelectorAll('.jz-pers.is-hl .nm')].map((n) => n.textContent),
    board: !!s.querySelector('.jz-board'),
    stamp: !!s.querySelector('.jz-stamp'),
    buttons: [...s.querySelectorAll('button')].map((b) => b.textContent),
  };
});
const done = (page) => page.waitForFunction(() => !window.JZAI.state.busy, { timeout: 60000 });
async function clickText(page, text) {
  const ok2 = await page.evaluate((t) => { const b = [...document.querySelectorAll('.jz-sheet:not(.is-out) button')].find((x) => x.textContent === t); if (b) b.click(); return !!b; }, text);
  await wait(250);
  return ok2;
}

try {
  // ---------- 演示版 ----------
  const page = await open(pathToFileURL(FILE).href);
  const demo = await page.evaluate(() => window.JZ_AI.demo.map((d) => ({ id: d.id, label: d.label, text: d.text, kind: d.kind })));
  ok(await page.evaluate(() => window.JZAI.demo), '双击打开的文件是演示版');
  ok(await page.evaluate(() => document.querySelectorAll('.jz-chip').length) === demo.length && demo.length === 7, '有 7 种写法可以试');
  ok(await page.evaluate(() => document.querySelector('.a-main').disabled), '没写字时“说服较真”是灰的');
  await page.click('.jz-chip');
  ok(await page.evaluate(() => document.querySelector('textarea').value) === demo[0].text, '点一种写法，框里就填上那句话');
  ok(!(await page.evaluate(() => document.querySelector('.a-main').disabled)), '有字了就能点“说服较真”');
  const TITLE = { outside: '场景里没这回事！', derived: '这条场景里没说！', gap: '这一步推不出来！', short: '理由还不够！', pass: '说服了！', false: '这条不对！', circular: '这就是你要我信的话呀！' };
  for (const d of demo) {
    await page.evaluate((t) => window.JZAI.setText(t), d.text);
    await page.click('.a-main');
    await wait(300);
    const s0 = await sheet(page);
    ok(s0 && /我看看/.test(s0.title) && /较真在读你的话/.test(s0.text), `${d.label}：先显示“较真在读你的话”`);
    await done(page);
    await wait(400);
    const s = await sheet(page);
    ok(s && s.title === TITLE[d.kind], `${d.label}：结果是“${TITLE[d.kind]}”`, s && s.title);
    if (d.kind === 'gap') ok(s.board && s.hl.join() === '小明' && /你没说打碎花瓶会划破手/.test(s.text) && s.marks.includes('✗ 推不出来'), '跳步：情况图标出小明，说清缺了哪件事，那一句标“推不出来”', s);
    if (d.kind === 'short') ok(s.board && /你没说花瓶是他们中的人打碎的/.test(s.text) && /花瓶是小刚打碎的 ✗ 不成立/.test(s.world) && /小明没有打碎花瓶 ✓ 成立/.test(s.world), '理由不够：画出反例，前面的话都成立，最后“是小刚”那句不成立', s.world);
    if (d.kind === 'outside') ok(!s.board && /调皮/.test(s.text) && s.marks.includes('✗ 场景里没有'), '场景里没有的话：较真说清楚，没画情况图');
    if (d.kind === 'pass') {
      ok(s.stamp && /较真照你的话写了证明/.test(s.text) && s.marks.every((m) => m.startsWith('✓')), '说服了：盖章，每句都打勾，较真讲了证明');
      const shown0 = await page.evaluate(() => !document.querySelector('.jz-code').hidden);
      await clickText(page, '想看看 Lean 里怎么写？');
      const code = await page.evaluate(() => { const c = document.querySelector('.jz-code'); return c.hidden ? '' : c.innerText; });
      ok(!shown0 && /theorem persuade/.test(code) && /你说：/.test(code), '点“想看看 Lean 里怎么写？”才展开证明，注释里写着玩家的话');
      const leanRows = await page.evaluate(() => [...document.querySelectorAll('.jz-row code')].filter((c) => !c.hidden).length);
      await page.evaluate(() => { const b = [...document.querySelectorAll('.jz-sheet button')].find((x) => /看看较真翻成的 Lean/.test(x.textContent)); b.click(); });
      const leanRows2 = await page.evaluate(() => [...document.querySelectorAll('.jz-row code')].filter((c) => !c.hidden).length);
      ok(leanRows === 0 && leanRows2 === 6, '每句话翻成的 Lean 默认收着，点一下才显示');
      ok(await clickText(page, '好的'), '说服了以后点“好的”关掉');
      ok(await page.evaluate(() => document.querySelector('.jz-no').textContent === '✓'), '这一关标成过了');
    } else {
      ok(s.buttons.includes('再改改') && await clickText(page, '再改改'), '没说服时点“再改改”回去改');
    }
    await wait(200);
  }
  await page.evaluate(() => window.JZAI.setText('我觉得就是小刚'));
  await page.click('.a-main');
  await wait(200);
  ok(!(await sheet(page)) && /演示版只认/.test(await page.evaluate(() => document.querySelector('.jz-msg').textContent)), '演示版里写别的话：提示只能试那几种');
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelectorAll('.jz-bar .a-btn')[1].click());
  const hints = await page.evaluate(() => ({ n: document.querySelectorAll('.jz-hints p').length, dis: document.querySelectorAll('.jz-bar .a-btn')[1].disabled, label: document.querySelectorAll('.jz-bar .a-btn')[1].textContent }));
  ok(hints.n === 3 && hints.dis && hints.label === '提示（0）', '三条提示一条条出来，用完按钮变灰', hints);
  await page.reload();
  await page.waitForFunction(() => window.JZAI);
  ok(await page.evaluate(() => document.querySelector('textarea').value) === '我觉得就是小刚', '刷新以后框里写的字还在');

  // 手机小屏
  const small = await open(pathToFileURL(FILE).href, 360, 640);
  const lay = await small.evaluate(() => ({ w: document.documentElement.scrollWidth, bar: document.querySelector('.jz-bar').getBoundingClientRect().bottom, h: innerHeight }));
  ok(lay.w <= 360 && lay.bar <= lay.h + 1, '360×640 的手机上不用左右滚，底下的按钮在屏幕里', lay);
  await small.evaluate((t) => window.JZAI.setText(t), demo.find((d) => d.kind === 'gap').text);
  await small.click('.a-main');
  await done(small);
  await wait(500);
  const fit = await small.evaluate(() => { const s = document.querySelector('.jz-sheet'); return { sw: s.scrollWidth, cw: s.clientWidth, top: s.getBoundingClientRect().top }; });
  ok(fit.sw <= fit.cw + 1 && fit.top >= 0, '小屏上结果面板也不用左右滚', fit);

  // ---------- 模拟模式的服务器 ----------
  const PORT = 18000 + Math.floor(Math.random() * 1000);
  const DATA = mkdtempSync(join(tmpdir(), 'jz-play-ai-'));
  const srv = spawn(process.execPath, [join(root, 'server/server.mjs'), '--port', String(PORT), '--host', '127.0.0.1', '--data', DATA, '--ai-mock'],
    { env: { ...process.env, JZ_AI_PER_MIN: '2' }, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '';
  srv.stdout.on('data', (x) => { out += x; });
  srv.stderr.on('data', (x) => { out += x; });
  for (let i = 0; i < 200 && !/Lean：/.test(out); i++) await wait(50);
  try {
    const live = await open(`http://127.0.0.1:${PORT}/ai`);
    ok(!(await live.evaluate(() => window.JZAI.demo)), '服务器上的页面不是演示版');
    await live.waitForFunction(() => !document.querySelectorAll('.jz-note')[1].hidden, { timeout: 5000 }).catch(() => {});
    ok(/模拟模式/.test(await live.evaluate(() => document.body.innerText)) && !(await live.evaluate(() => document.querySelector('.jz-chip'))), '写着现在是模拟模式，没有“试试这些写法”');
    const own = '小明和小红手上都没有口子，打碎花瓶的人手上都有口子，所以不是小明，也不是小红，那就是小刚。';
    await live.evaluate((t) => window.JZAI.setText(t), own);
    await live.click('.a-main');
    await done(live);
    await wait(300);
    let s = await sheet(live);
    ok(s && s.title === '理由还不够！' && /你没说花瓶是他们中的人打碎的/.test(s.text), '自己写的话交给服务器：Lean 现场判出“理由还不够”', s && s.title);
    await clickText(live, '再改改');
    await live.evaluate((t) => window.JZAI.setText(t + '花瓶是他们中的一个人打碎的。'), own);
    await live.click('.a-main');
    await done(live);
    await wait(300);
    s = await sheet(live);
    ok(s && s.stamp && /较真照你的话写了证明/.test(s.text), '补上以后说服了较真');
    await clickText(live, '好的');
    await live.evaluate(() => window.JZAI.setText('小刚最调皮'));
    await live.click('.a-main');
    await done(live);
    await wait(300);
    s = await sheet(live);
    ok(s && s.title === '出岔子了' && /歇一会儿/.test(s.text) && s.buttons.includes('知道了'), '交得太快：面板里说“歇一会儿再试”', s && s.text);
  } finally { srv.kill(); }

  ok(errors.length === 0, '页面没有报错', errors);
} finally {
  await browser.close();
}
const n = checks.filter(Boolean).length;
console.log(`\n${n}/${checks.length} 项通过`);
process.exit(n === checks.length ? 0 : 1);
