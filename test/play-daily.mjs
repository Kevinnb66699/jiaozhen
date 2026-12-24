#!/usr/bin/env node
// 检查每日一题的网页 dist/jiaozhen-daily.html（node build/build-daily.mjs 打的包）：
//   数据：30 天、每天 4 句（有漏洞的、没毛病的都有），开头摆的样子和“告诉我答案”的反例都对（照 Lean 算的表核对），
//         套路天天不一样，图标、场景小图都画了；
//   网页（无头 Chrome，把浏览器的日期改成上线后的某一天）：按日期出今天的题，标题写日期；从头玩到尾（摆错、和场景对不上、
//         抓到漏洞、认出没毛病、点错两次看答案）；一天说完记成绩、说明天还有新题；往期列出出过的题、点了能补做，没到的天打不开；
//         连着几天做完算连续天数；题用完了说“新题还在路上”；第 1 天之前打开也是第 1 天的题；地址：今天的题不带 ?l=；
//         每句都一次说对才写“全对”：错过再改对的、做错后刷新重来的都不算，以前记错的旧成绩也改过来；
//         第一次玩有新手指引；成绩只记在 jiaozhen_daily_rec；360 宽的小屏上 30 天的牌子都放得下；没有报错。
// 用法：node build/build-daily.mjs && node test/play-daily.mjs [截图目录]（要 npm i puppeteer-core；CHROME=… 指定 Chrome）
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const FILE = join(root, process.env.JZ_DAILY_FILE || 'dist/jiaozhen-daily.html');
const SHOTS = process.argv[2] || null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const checks = [];
const ok = (cond, msg, extra) => { checks.push(!!cond); console.log((cond ? '✓ ' : '✗ ') + msg + (!cond && extra !== undefined ? `\n    ${JSON.stringify(extra).slice(0, 600)}` : '')); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------
console.log('— 数据 —');
const html = readFileSync(FILE, 'utf8');
const D = JSON.parse(html.match(/window\.JZ_AI = (\{.*?\});<\/script>/s)[1]);
const bank = JSON.parse(readFileSync(join(root, 'daily/bank.json'), 'utf8'));
ok(D.daily && D.daily.start === bank.start && !D.daily.preview, `开始日期 ${bank.start}，不是预览版`, D.daily);
ok(D.levels.length === 30 && D.levels.every((L, k) => L.no === k + 1 && L.id === bank.days[k].id), '30 天，一天一道，和 daily/bank.json 一样', D.levels.map((L) => L.id));
ok(new Set(bank.days.map((d) => d.structure)).size === bank.days.length, '30 道题的套路各不相同');
const iconsOf = (src) => new Set([...src.matchAll(/^\s{4}([a-z]+): '<svg/gm)].map((m) => m[1]));
const pageIcons = iconsOf(readFileSync(join(root, 'src/ai/page.js'), 'utf8'));
const dailyIcons = new Set(Object.keys(JSON.parse(html.match(/window\.JZ_DAILY_ICON = (\{.*?\});\n/s)[1])));
const dailyArt = new Set(Object.keys(JSON.parse(html.match(/window\.JZ_DAILY_ART = (\{.*?\});\n/s)[1])));
const pageArt = new Set(['park', 'bus', 'cake', 'cloud', 'ferris', 'rope', 'vase']);
let dataBad = [];
for (const L of D.levels) {
  const ids = L.rounds[0];
  const nOk = L.claims.filter((c) => c.valid).length;
  if (ids.length !== 4 || L.claims.length !== 4 || L.claims.map((c) => c.id).join() !== ids.join()) dataBad.push(`${L.name}：不是 4 句`);
  if (!(nOk >= 1 && 4 - nOk >= 2)) dataBad.push(`${L.name}：没毛病 ${nOk} 句`);
  if (!L.claims.every((c) => L.known[c.start] === '1' && c.holds[c.start] === '1')) dataBad.push(`${L.name}：开头摆的样子不对`);
  if (!L.claims.every((c) => (c.valid ? c.example == null : L.known[c.example] === '1' && c.holds[c.example] === '0'))) dataBad.push(`${L.name}：答案给的反例不对`);
  if (!L.claims.every((c) => c.valid === [...c.holds].every((h, i) => L.known[i] !== '1' || h === '1'))) dataBad.push(`${L.name}：“没毛病”和表对不上`);
  const known = [...L.known].map((x, i) => x === '1' && L.facts.every((f) => f.table[i] === '1'));
  if (!known.every((x, i) => x === (L.known[i] === '1'))) dataBad.push(`${L.name}：Known 不是几件事都成立`);
  if (!L.attrs.every((a) => [...a.on].length <= 4 && [...a.off].length <= 4)) dataBad.push(`${L.name}：牌子超过 4 个字`);
  for (const a of L.attrs) for (const ic of [a.icon, a.iconOff]) if (!pageIcons.has(ic) && !dailyIcons.has(ic)) dataBad.push(`${L.name}：没有图标 ${ic}`);
  if (!pageArt.has(L.art) && !dailyArt.has(L.art)) dataBad.push(`${L.name}：没有场景小图 ${L.art}`);
  if (!/AI（Claude）出的/.test(L.note) || !/Lean/.test(L.note)) dataBad.push(`${L.name}：小字说明不对`);
}
ok(!dataBad.length, '每天 4 句，有漏洞的和没毛病的都有；开头的样子、答案的反例、“没毛病”都和 Lean 算的表对得上；图标、小图都有', dataBad);

// ---------------------------------------------------------------------
console.log('— 网页 —');
// 用本机的小服务器放网页（看地址栏怎么变）
const server = createServer((req, res) => {
  if (req.url.split('?')[0] === '/jiaozhen/daily') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(html); return; }
  if (req.url === '/favicon.ico') { res.writeHead(204); res.end(); return; }
  res.writeHead(404); res.end();
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/jiaozhen/daily`;
const puppeteer = (await import('puppeteer-core')).default;
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--no-proxy-server'] });
const errors = [];
const startMs = Date.parse(bank.start + 'T00:00:00Z');
const dayStr = (k) => new Date(startMs + k * 864e5).toISOString().slice(0, 10); // 第 k+1 天的日期
const md = (k) => { const d = new Date(startMs + k * 864e5); return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`; };
let ctx = null;
// 开一页：浏览器的日期是 day（YYYY-MM-DD，上海时间上午 10 点），rec 是事先放进去的成绩
async function open({ day, query = '', rec, w = 390, h = 844, guide = false, keep = false } = {}) {
  if (!keep || !ctx) ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 2 });
  await page.emulateTimezone('Asia/Shanghai');
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(m.text()); });
  await page.evaluateOnNewDocument((iso, off) => {
    const Real = Date, fake = Real.parse(iso + 'T10:00:00+08:00'), shift = fake - Real.now();
    class FakeDate extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + shift); } static now() { return Real.now() + shift; } }
    window.Date = FakeDate;
    if (off) window.JZ_GUIDE_OFF = true;
  }, day, !guide);
  if (rec !== undefined) {
    await page.goto(BASE + '?blank');
    await page.evaluate((r) => { localStorage.clear(); if (r) localStorage.setItem('jiaozhen_daily_rec', JSON.stringify(r)); }, rec);
  }
  await page.goto(BASE + query);
  await page.waitForFunction(() => window.JZAI);
  await wait(450);
  return page;
}
const sheet = (page) => page.evaluate(() => {
  const s = document.querySelector('.jz-sheet:not(.is-out)');
  if (!s) return null;
  return {
    text: s.innerText, title: (s.querySelector('.jz-pill, .jz-big') || {}).textContent || '',
    marks: [...s.querySelectorAll('.jz-mark')].map((m) => m.textContent), stamp: !!s.querySelector('.jz-stamp'),
    buttons: [...s.querySelectorAll('button')].map((b) => b.textContent), kind: window.JZAI.sheetKind,
  };
});
async function clickSheet(page, text) {
  const found = await page.evaluate((t) => { const b = [...document.querySelectorAll('.jz-sheet:not(.is-out) button')].find((x) => x.textContent === t); if (b) b.click(); return !!b; }, text);
  await wait(330);
  return found;
}
const shot = async (page, name) => { if (SHOTS) { await wait(250); await page.screenshot({ path: join(SHOTS, name + '.png') }); } };
const recOf = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('jiaozhen_daily_rec') || 'null'));
const view = (page) => page.evaluate(() => ({
  view: window.JZAI.view, url: location.pathname + location.search, title: document.title,
  tag: (document.querySelector('.jz-tag-s') || {}).textContent || '', h1: (document.querySelector('.jz-top h1') || {}).textContent || '',
  past: !!document.querySelector('.jz-past'), dots: document.querySelectorAll('.jz-pd').length,
  today: (document.querySelector('.jz-today') || {}).innerText || '',
  days: [...document.querySelectorAll('.jz-day')].map((b) => b.innerText.replace(/\s+/g, ' ').trim()),
}));
const bits = (i) => [...Array(6).keys()].map((k) => (i >> (5 - k)) & 1);
const breakOne = (L, start) => { for (let k = 0; k < 6; k++) { const i = start ^ (1 << (5 - k)); if (L.known[i] !== '1') return i; } return null; };
async function catchIt(page, L, c) {
  const counters = [...Array(64).keys()].filter((i) => L.known[i] === '1' && c.holds[i] === '0');
  const pop = (x) => bits(x).reduce((a, b) => a + b, 0);
  const target = counters.sort((a, b) => pop(a ^ c.start) - pop(b ^ c.start))[0];
  for (let kk = 0; kk < 6; kk++) if (((target ^ c.start) >> (5 - kk)) & 1) await page.evaluate((x) => window.JZAI.flip(x), kk);
  await page.evaluate(() => window.JZAI.check()); await wait(260);
  return target;
}
// 说错一次再关掉：有漏洞的说“没毛病”，没毛病的硬说摆出了反例
async function slip(page, c) {
  await page.evaluate((v) => (v ? window.JZAI.check() : window.JZAI.ok()), c.valid); await wait(260);
  const s = await sheet(page);
  if (!(s && s.kind === (c.valid ? 'holds' : 'missed') && !s.stamp)) ok(false, `“${c.reading}”该算说错`, s);
  await clickSheet(page, c.valid ? '再摆摆' : '再找找');
}
// 一天从头玩到尾。mode：'clean' 全对；'messy' 先交错的、摆对不上的、点错“没毛病”两次再看一次答案；'slip' 前两句各说错一次再说对，不看答案
async function playDay(page, L, mode = 'clean') {
  let s, revealed = false, first = true;
  for (const [k, c] of L.claims.entries()) {
    const cl = await page.evaluate(() => window.JZAI.claim);
    if (!(cl.id === c.id && cl.i === k && cl.w === c.start)) ok(false, `${L.name}第 ${k + 1} 句开头不对`, cl);
    if (mode === 'slip' && k < 2) await slip(page, c);
    if (mode === 'messy' && first) {
      await page.evaluate(() => window.JZAI.check()); await wait(260);
      s = await sheet(page);
      ok(s && s.kind === 'holds' && s.buttons.includes('再摆摆'), '没改就交：较真的话照样成立', s);
      await clickSheet(page, '再摆摆');
      await page.evaluate((w) => { window.JZAI.setWorld(w); window.JZAI.check(); }, breakOne(L, c.start)); await wait(260);
      s = await sheet(page);
      const hit = await page.evaluate(() => document.querySelectorAll('.jz-facts li.is-hit').length);
      ok(s && s.kind === 'unknown' && hit === 1, '摆得和场景对不上：指出是场景的哪件事', s);
      await shot(page, '2-和场景对不上');
      await clickSheet(page, '再摆摆');
      await page.evaluate(() => { const b = [...document.querySelectorAll('.jz-links button')].find((x) => x.textContent === '摆回开始的样子'); if (b) b.click(); });
      first = false;
    }
    if (mode === 'messy' && !c.valid && !revealed && k > 0) { // 第一句前面已经错过两次（可以看答案了），换一句试
      await page.evaluate(() => window.JZAI.ok()); await wait(260);
      s = await sheet(page);
      ok(s && s.kind === 'missed' && !s.buttons.includes('告诉我答案'), '有漏洞却点“没毛病”：先不给答案', s);
      await clickSheet(page, '再找找');
      await page.evaluate(() => window.JZAI.ok()); await wait(260);
      await clickSheet(page, '告诉我答案'); await wait(200);
      s = await sheet(page);
      const w = await page.evaluate(() => window.JZAI.claim.w);
      ok(s && s.kind === 'shown' && w === c.example, '点错两次以后看答案：板子换成反例', { s, w });
      await shot(page, '3-看答案');
      revealed = true;
    } else if (c.valid) {
      await page.evaluate(() => window.JZAI.ok()); await wait(260);
      s = await sheet(page);
      if (!(s && s.kind === 'fine' && s.stamp)) ok(false, `${L.name}：认出“${c.reading}”没毛病`, s);
    } else {
      await catchIt(page, L, c);
      s = await sheet(page);
      if (!(s && s.kind === 'caught' && s.stamp && s.text.includes(c.caught))) ok(false, `${L.name}：抓到“${c.reading}”的漏洞`, s);
    }
    const last = k === L.claims.length - 1;
    if (!s.buttons.includes(last ? '看看结果' : '下一句')) ok(false, `${L.name}：按钮不对`, s.buttons);
    await clickSheet(page, last ? '看看结果' : '下一句');
    await wait(160);
  }
  return sheet(page);
}

try {
  const L1 = D.levels[0], L3 = D.levels[2], L4 = D.levels[3];
  // 第 3 天打开：出第 3 天的题
  let page = await open({ day: dayStr(2), rec: null });
  let v = await view(page);
  ok(v.view === L3.id && v.tag === `${md(2)} · 每日一题` && v.h1 === L3.name && v.title === `较真 · 每日一题 · ${md(2)}：${L3.name}`, `${md(2)}（第 3 天）打开：出第 3 天的题“${L3.name}”，标题写日期`, v);
  ok(v.past && !v.dots && v.url === '/jiaozhen/daily', '右上角是“往期”，没有进度点；今天的题地址不带 ?l=', v);
  const meta = await page.evaluate(() => ({
    note: [...document.querySelectorAll('.jz-note')].map((n) => n.textContent).join(' '), art: !!document.querySelector('.jz-folk svg'),
    icons: [...document.querySelectorAll('.jz-tog')].map((b) => !!b.querySelector('svg')), skip: [...document.querySelectorAll('.jz-skip')].every((b) => b.hidden),
  }));
  ok(/AI（Claude）出的/.test(meta.note) && meta.art && meta.icons.length === 6 && meta.icons.every(Boolean), '小字说明 AI 出题、Lean 查过；场景小图和 6 个牌子的图标都在', meta);
  await shot(page, '1-今天的题');
  let s = await playDay(page, L3, 'messy');
  ok(s && s.kind === 'done' && !s.stamp && s.title === '今天的题做完了' && s.text.includes('有 1 句你是看了答案的') && s.text.includes(`明天（${md(3)}）还有新题`) && s.buttons.join() === '好的', '今天的题说完（看过一次答案）：做完了，说明天还有新题', s);
  ok(skipOk(s), '做完不再来一轮、不跳关', s && s.buttons);
  let r = (await recOf(page)).levels[L3.id];
  ok(r && r.passed && r.onDay === true && r.score.length === 4 && r.score.filter((x) => x === 'shown').length === 1, '成绩记下了：做完、当天做的、哪句看了答案', r);
  await shot(page, '4-今天做完了');
  await clickSheet(page, '好的'); await wait(400);
  v = await view(page);
  ok(v.view === 'list' && v.h1 === '往期的题' && v.today.includes('今天的题做完了') && v.today.includes(`明天（${md(3)}）还有新题`) && v.url === '/jiaozhen/daily', '点“好的”到往期：今天的做完了，明天还有', v);
  ok(v.days.length === 3 && v.days[0].startsWith('今天') && v.days[0].includes('做完了') && v.days[1].startsWith(md(1)) && v.days[2].startsWith(md(0)) && !v.days.some((d) => d.includes('还没到')), '往期列出三天（今天在最上面），没到的天不列', v.days);
  await shot(page, '5-往期');
  // 补做第 1 天
  await page.evaluate(() => [...document.querySelectorAll('.jz-day')][2].click()); await wait(450);
  v = await view(page);
  ok(v.view === L1.id && v.tag === `${md(0)} · 每日一题` && v.url === `/jiaozhen/daily?l=${L1.id}`, `点 ${md(0)}：补做第 1 天“${L1.name}”，地址带 ?l=`, v);
  s = await playDay(page, L1, 'clean');
  ok(s && s.kind === 'pass' && s.stamp && s.title === '全对！' && !s.text.includes('明天') && s.buttons.join() === '回到往期', '补做往期全对：全对！不说明天，按钮回往期', s);
  r = (await recOf(page)).levels[L1.id];
  ok(r && r.passed && !r.onDay && r.score.every((x) => x === 'caught' || x === 'fine'), '补做的不算当天做的（不算连续天数）', r);
  await clickSheet(page, '回到往期'); await wait(400);
  v = await view(page);
  ok(v.view === 'list' && v.days[2].includes('✓ 全对'), '往期里第 1 天打了 ✓ 全对', v.days);
  // 再做一遍今天的：成绩不改
  await page.evaluate(() => [...document.querySelectorAll('.jz-day')][0].click()); await wait(450);
  s = await playDay(page, L3, 'clean');
  r = (await recOf(page)).levels[L3.id];
  ok(s && s.kind === 'pass' && s.title === '这次全对！' && r.score.filter((x) => x === 'shown').length === 1, '今天的再做一遍：这次全对，但记的还是第一次的成绩', { s: s && s.title, score: r.score });
  await clickSheet(page, '好的'); await wait(300);
  const both = await page.evaluate(() => ({ daily: !!localStorage.getItem('jiaozhen_daily_rec'), ai: localStorage.getItem('jiaozhen_ai_rec') }));
  ok(both.daily && both.ai === null, '成绩只记在 jiaozhen_daily_rec，不碰 AI 关的成绩', both);
  const saved = await recOf(page);
  await page.close();

  // 第二天再来：今天的题还没做，往期写着做过的；做完连续 2 天
  page = await open({ day: dayStr(3), rec: saved });
  v = await view(page);
  ok(v.view === L4.id && v.tag.startsWith(md(3)), `第二天（${md(3)}）打开：出第 4 天的题“${L4.name}”`, v);
  s = await playDay(page, L4, 'clean');
  ok(s && s.kind === 'pass' && s.title === '今天全对！' && s.text.includes('你已经连续 2 天做完当天的题了') && s.text.includes(`明天（${md(4)}）还有新题`), '做完：今天全对，连续 2 天', s && s.text);
  await shot(page, '6-连续两天');
  await clickSheet(page, '好的'); await wait(400);
  v = await view(page);
  ok(v.today.includes('已经连续 2 天') && v.days.length === 4, '往期：已经连续 2 天，列出四天', v);
  const saved2 = await recOf(page);
  await page.close();

  // 今天的做完了再打开：先看到往期
  page = await open({ day: dayStr(3), rec: saved2 });
  v = await view(page);
  ok(v.view === 'list' && v.today.includes('今天的题做完了'), '今天的做完了再打开：先看到往期', v);
  await page.close();
  // 隔了一天没来：连续天数从头算
  page = await open({ day: dayStr(5), rec: saved2 });
  v = await view(page);
  ok(v.view === D.levels[5].id, `隔一天再来（${md(5)}）：出第 6 天的题`, v);
  await page.evaluate(() => window.JZAI.daily.list()); await wait(400);
  v = await view(page);
  ok(v.today.includes('还没做') && !v.today.includes('连续') && v.days.length === 6 && v.days.filter((d) => /✓ 全对|做完了/.test(d)).length === 3, '往期：今天的还没做（有“做今天的题”），断了的连续天数不提', v);
  const streak = await page.evaluate(() => window.JZAI.daily.streak());
  ok(streak === 0, '连续天数：昨天没做就是 0', streak);
  await page.close();

  // 做错过的不能说全对（2026-12-24 修的）
  const okMark = (c) => (c.valid ? '✓ 认出没毛病' : '✓ 抓到漏洞'), badMark = (c, n = 1) => `错 ${n} 次后${c.valid ? '认出' : '抓到'}`;
  page = await open({ day: dayStr(2), rec: null });
  s = await playDay(page, L3, 'slip');
  ok(s && s.kind === 'done' && !s.stamp && s.title === '今天的题做完了' && !s.text.includes('全对') && s.text.includes('有 2 句你错了才改对。') && !s.text.includes('看了答案'), '错了两句再改对，没看答案：不说全对、不盖章，说有 2 句错了才改对', s);
  ok(s && s.marks.join() === L3.claims.map((c, k) => (k < 2 ? badMark(c) : okMark(c))).join(), '每句的结果：错过的写错了几次，一次说对的打勾', s && s.marks);
  await shot(page, '10-错过再改对');
  r = (await recOf(page)).levels[L3.id];
  ok(r.passed && r.onDay && r.bad.join() === '1,1,0,0' && r.score.every((x) => x === 'caught' || x === 'fine'), '成绩里记着每句错了几次，照样算当天做完', r);
  await clickSheet(page, '好的'); await wait(400);
  v = await view(page);
  ok(v.days[0].includes('做完了') && !v.days[0].includes('全对'), '往期里这天写“做完了”，不打 ✓ 全对', v.days);
  await page.evaluate(() => [...document.querySelectorAll('.jz-day')][0].click()); await wait(450);
  s = await playDay(page, L3, 'clean');
  await clickSheet(page, '好的'); await wait(400);
  v = await view(page);
  ok(s && s.title === '这次全对！' && v.days[0].includes('做完了') && !v.days[0].includes('全对'), '再做一遍都对了：说这次全对，往期还是第一次的成绩', { t: s && s.title, d: v.days });
  await page.close();
  // 做错以后刷新、从头再来：前面错的照样算
  page = await open({ day: dayStr(2), rec: null });
  await slip(page, L3.claims[0]);
  await page.reload(); await page.waitForFunction(() => window.JZAI); await wait(450);
  s = await playDay(page, L3, 'clean');
  ok(s && s.kind === 'done' && s.title === '今天的题做完了' && s.marks[0] === badMark(L3.claims[0]) && s.text.includes('有 1 句你错了才改对。'), '做错以后刷新、从头都说对：也不算全对', s);
  await page.close();
  // 说对了几句再刷新：不算错
  page = await open({ day: dayStr(2), rec: null });
  if (L3.claims[0].valid) await page.evaluate(() => window.JZAI.ok()); else await catchIt(page, L3, L3.claims[0]);
  await wait(260); await page.reload(); await page.waitForFunction(() => window.JZAI); await wait(450);
  s = await playDay(page, L3, 'clean');
  ok(s && s.kind === 'pass' && s.title === '今天全对！' && s.stamp, '说对一句以后刷新、从头都说对：还是全对', s);
  await page.close();
  // 修好以前记的成绩（没有 bad）：错过的照 log 改成“做完了”，真全对的不动，做到一半的接着算
  const L2 = D.levels[1], good = (c) => c.reading + '✓', kindOf = (c) => (c.valid ? 'fine' : 'caught');
  const old = (L, log, more = {}) => ({ t0: 1, tEnd: null, attempts: log.length, hints: 0, passed: false, skipped: false, log, ...more });
  const done = (L) => ({ passed: true, tEnd: 2, onDay: true, score: L.claims.map(kindOf) });
  page = await open({ day: dayStr(2), rec: { v: 1, levels: {
    [L1.id]: old(L1, [L1.claims[0].reading + '✗有漏洞却说没毛病', ...L1.claims.map(good)], done(L1)),
    [L2.id]: old(L2, [...L2.claims.map(good), L2.claims[0].reading + '✗和场景对不上', ...L2.claims.map(good)], done(L2)),
    [L3.id]: old(L3, [L3.claims[0].reading + '✗较真的话照样成立']),
  } } });
  await page.evaluate(() => window.JZAI.daily.list()); await wait(400);
  v = await view(page);
  ok(v.days.length === 3 && v.days[2].includes('做完了') && !v.days[2].includes('全对') && v.days[1].includes('✓ 全对'), '以前错过再改对、写成全对的：改成“做完了”；第一遍真全对的还是全对', v.days);
  r = (await recOf(page)).levels;
  ok(r[L1.id].bad.join() === '1,0,0,0' && r[L2.id].bad.join() === '0,0,0,0' && r[L1.id].onDay && r[L3.id].bad.join() === '1' && !r[L3.id].passed, '旧成绩补上了每句错几次，连续天数不变', r);
  await page.close();

  // 没到的天打不开；第 1 天以前打开当第 1 天；题用完了
  page = await open({ day: dayStr(2), query: `?l=${D.levels[29].id}`, rec: null });
  v = await view(page);
  ok(v.view === L3.id, '地址里写了还没到的那天（?l=第 30 天）：不开，开今天的', v);
  await page.close();
  page = await open({ day: dayStr(-1), rec: null });
  v = await view(page);
  ok(v.view === L1.id && v.tag.startsWith(md(0)), '第 1 天以前（时差）打开：出第 1 天的题', v);
  await page.close();
  page = await open({ day: dayStr(31), rec: null });
  v = await view(page);
  ok(v.view === 'list' && v.today.includes('新题还在路上') && v.days.length === 30, '题用完了：说新题还在路上，30 天都能补做', v);
  await shot(page, '7-题用完了');
  await page.close();

  // 新手指引：第一次玩“找反例”带着做；往期列表里不出
  page = await open({ day: dayStr(0), rec: null, guide: true });
  await wait(1500);
  const g = await page.evaluate(() => (window.JZGUIDE ? window.JZGUIDE.active : 'none'));
  ok(g === 'claims', '第一次打开：新手指引带着摆一遍', g);
  await shot(page, '8-新手指引');
  await page.close();

  // 预览版：30 天都放出来
  const prevFile = join(root, 'dist/jiaozhen-daily-preview.html'); // JZ_DAILY_PREVIEW=1 node build/build-daily.mjs 打的，没打就不查
  if (existsSync(prevFile)) {
    const DP = JSON.parse(readFileSync(prevFile, 'utf8').match(/window\.JZ_AI = (\{.*?\});<\/script>/s)[1]);
    ok(DP.daily.preview === true && DP.levels.length === D.levels.length, '预览版的数据：每天的题都放出来');
  }

  // 小屏：30 天的牌子都放得下，页面不横着滚
  page = await open({ day: dayStr(29), rec: null, w: 360, h: 740 });
  const tight = [];
  for (const L of D.levels) {
    await page.evaluate((id) => window.JZAI.show(id), L.id); await wait(250);
    for (let i = 0; i < 64; i += 9) {
      await page.evaluate((x) => window.JZAI.setWorld(x), i);
      const lay = await page.evaluate(() => {
        const over = [...document.querySelectorAll('.jz-tog')].filter((b) => { const r = b.getBoundingClientRect(), col = b.closest('.jz-pers').getBoundingClientRect(); return r.left < col.left - 1 || r.right > col.right + 1 || b.scrollWidth > b.clientWidth + 1; }).map((b) => b.textContent);
        return { over, wide: document.scrollingElement.scrollWidth > window.innerWidth + 1 };
      });
      if (lay.over.length || lay.wide) { tight.push([L.name, lay]); break; }
    }
  }
  ok(!tight.length, '360 宽：30 天的牌子都放得下，页面不横着滚', tight);
  await page.evaluate(() => window.JZAI.daily.list()); await wait(400);
  const listW = await page.evaluate(() => ({ wide: document.scrollingElement.scrollWidth > window.innerWidth + 1, over: [...document.querySelectorAll('.jz-day')].filter((b) => b.scrollWidth > b.clientWidth + 1).length }));
  ok(!listW.wide && !listW.over, '360 宽：往期列表一行放得下', listW);
  await shot(page, '9-360宽-往期');
  await page.close();
} catch (e) {
  ok(false, '出错：' + (e && e.stack || e));
} finally {
  ok(!errors.length, '页面没有报错', errors);
  await browser.close();
  server.close();
}
function skipOk(s) { return s && !s.buttons.includes('再来一轮') && !s.text.includes('跳过'); }
const failed = checks.filter((c) => !c).length;
console.log(`\n${checks.length - failed} / ${checks.length} 通过`);
process.exit(failed ? 1 : 0);
