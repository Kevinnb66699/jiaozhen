// 检查“找反例”三关（src/levels-refute.mjs：感冒了、游乐园、跳绳比赛）：
//   较真每句话、场景每件事的表和定理（server/ai/claims.mjs，真 Lean）：哪几句没毛病、每句有几种反例、开头摆的样子、“告诉我答案”给的反例；
//   网页 dist/jiaozhen-refute.html 在无头 Chrome 里三关从头玩到尾：摆反例、和场景对不上、点“没毛病”、看答案、再来一轮、过关，成绩记录；
//   网页现写的 Lean 和打包时查过的定理一模一样；360 宽的小屏手机。
// 用法：LEAN=… node build/build-refute.mjs 以后，LEAN=/path/to/lean CHROME=/path/to/chrome node test/refute-check.mjs（要 npm i puppeteer-core）
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { COLD, FAIR, ROPE, REFUTE_LEVELS, CLAIM_TEXT } from '../src/levels-refute.mjs';
import { AI_LEVELS, worldCount, worldOf } from '../src/levels-ai.mjs';
import { computeClaims, claimLean } from '../server/ai/claims.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const FILE = join(root, 'dist/jiaozhen-refute.html');
const checks = [];
const ok = (cond, msg, extra) => { checks.push(!!cond); console.log((cond ? '✓ ' : '✗ ') + msg + (!cond && extra !== undefined ? `\n    ${JSON.stringify(extra).slice(0, 400)}` : '')); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const get = (evs, stage) => evs.find((e) => e.stage === stage);

// ---------------------------------------------------------------------
console.log('— 关卡定义 —');
ok(AI_LEVELS.every((L) => L.mode !== 'claims'), '第四章的关卡顺序里没有找反例');
ok(REFUTE_LEVELS.map((L) => `${L.id}:${L.no}`).join() === 'C1:1,C2:2,C3:3' && REFUTE_LEVELS.every((L) => L.mode === 'claims'), '三关的顺序：感冒了、游乐园、跳绳比赛');
ok(REFUTE_LEVELS.every((L) => worldCount(L) === 64), '每关 64 种情况（3 个人 × 2 个标签）');
const CLAIMS = REFUTE_LEVELS;
for (const L of CLAIMS) {
  const ids = new Set(L.claims.map((c) => c.id));
  ok(L.rounds.every((r) => r.length === L.round && r.every((id) => ids.has(id))) && L.rounds.flat().length === ids.size, `${L.name}：每一轮的说法都在 claims 里，每句都用上了`, L.rounds);
  ok(L.claims.every((c) => c.say && c.reading && c.lean && (c.caught || c.ok)), `${L.name}：每句话都写了较真说的话、要较真的那句、Lean 写法、被抓到或认出时较真说的`);
}

// ---------------------------------------------------------------------
console.log('— 较真的话，Lean 算的表和定理 —');
const CR = await computeClaims(COLD);
const byId = Object.fromEntries(CR.claims.map((c) => [c.id, c]));
ok(CR.known.length === 64 && [...CR.known].filter((c) => c === '1').length === 12, '和场景对得上的情况一共 12 种');
ok(CR.claims.filter((c) => c.valid).map((c) => c.id).join() === 'gang,nohong', '没毛病的是“小刚没感冒就没淋雨”（逆否）和“淋雨的人里没有小红”');
const counts = { ming: 6, hong: 6, more: 2, conv: 10, gang2: 4, some: 4 };
ok(Object.entries(counts).every(([id, n]) => byId[id].counters === n), '有漏洞的几句，反例的种数对', CR.claims.map((c) => [c.id, c.counters]));
ok(CR.theorems === 2 + Object.values(counts).reduce((a, b) => a + b, 0), `每种反例一条定理，没毛病的各一条，一共 ${CR.theorems} 条，Lean 都查过`);
ok(CR.claims.every((c) => CR.known[c.start] === '1' && c.holds[c.start] === '1'), '每句开头摆的情况：和场景对得上，较真的话也成立（玩家得自己改出反例）');
ok(CR.claims.every((c) => c.valid ? c.example == null : CR.known[c.example] === '1' && c.holds[c.example] === '0'), '“告诉我答案”给的反例确实是反例');
const w0 = worldOf(COLD, byId.ming.example);
ok(!w0.rained[0] && w0.cold[0] && !w0.cold[1] && !w0.cold[2], '“小明淋了雨”的反例：小明没淋雨也感冒了，别人都好好的', w0);
ok(CR.facts.map((f) => f.id).join() === 'F1,F2,F3' && CR.facts.every((f) => f.table.length === 64), '场景的三件事各有一张表（摆错时告诉玩家哪件对不上）');

// 游乐园、跳绳比赛
const CRS = { C1: CR };
const expectC = {
  C2: { known: 6, valid: 'hong,gang,notall', counts: { ming: 3, all: 4, gang2: 2, some: 2, gangno: 2 } },
  C3: { known: 5, valid: 'gang,pair,some', counts: { ming: 2, conv: 2, only: 2, mingno: 1, two: 1 } },
};
for (const L of [FAIR, ROPE]) {
  const r = await computeClaims(L);
  CRS[L.id] = r;
  const e = expectC[L.id], by = Object.fromEntries(r.claims.map((c) => [c.id, c]));
  ok([...r.known].filter((c) => c === '1').length === e.known, `${L.name}：和场景对得上的情况一共 ${e.known} 种`);
  ok(r.claims.filter((c) => c.valid).map((c) => c.id).join() === e.valid, `${L.name}：没毛病的是 ${e.valid}`, r.claims.map((c) => [c.id, c.valid]));
  ok(Object.entries(e.counts).every(([id, n]) => by[id].counters === n), `${L.name}：有漏洞的几句，反例的种数对`, r.claims.map((c) => [c.id, c.counters]));
  ok(r.theorems === e.valid.split(',').length + Object.values(e.counts).reduce((a, b) => a + b, 0), `${L.name}：一共 ${r.theorems} 条定理，Lean 都查过`);
  ok(r.claims.every((c) => r.known[c.start] === '1' && c.holds[c.start] === '1'), `${L.name}：每句开头摆的情况和场景对得上，较真的话也成立`);
  ok(r.claims.every((c) => c.valid ? c.example == null : r.known[c.example] === '1' && c.holds[c.example] === '0'), `${L.name}：“告诉我答案”给的反例确实是反例`);
}
const wm = worldOf(FAIR, CRS.C2.claims.find((c) => c.id === 'ming').example);
ok(wm.finished[0] && !wm.went[0], '游乐园“小明肯定去了”的反例：小明写完了作业，可没去', wm);
const wt = worldOf(ROPE, CRS.C3.claims.find((c) => c.id === 'two').example);
ok(wt.final.join() === 'false,false,true', '跳绳“至少两个人进了决赛”的反例：只有小刚进了决赛', wt);

// ---------------------------------------------------------------------
console.log('— 网页 —');
const puppeteer = (await import('puppeteer-core')).default;
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true,
  args: ['--no-sandbox', '--no-proxy-server', '--allow-file-access-from-files'],
});
const errors = [];
async function open(url, w = 390, h = 844) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(m.text()); });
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
    marks: [...s.querySelectorAll('.jz-mark')].map((m) => m.textContent),
    hlPeople: [...s.querySelectorAll('.jz-pers.is-hl .nm')].map((n) => n.textContent),
    stamp: !!s.querySelector('.jz-stamp'),
    buttons: [...s.querySelectorAll('button')].map((b) => b.textContent),
    pre: [...s.querySelectorAll('pre')].map((p) => p.textContent),
  };
});
async function clickSheet(page, text) {
  const found = await page.evaluate((t) => { const b = [...document.querySelectorAll('.jz-sheet:not(.is-out) button')].find((x) => x.textContent === t); if (b) b.click(); return !!b; }, text);
  await wait(260);
  return found;
}
const recOf = (page, id) => page.evaluate((i) => (JSON.parse(localStorage.getItem('jiaozhen_ai_rec') || '{}').levels || {})[i] || null, id);

try {
  const page = await open(pathToFileURL(FILE).href);
  const meta = await page.evaluate(() => ({
    levels: window.JZ_AI.levels.map((L) => L.id), level: window.JZAI.level,
    dots: document.querySelectorAll('.jz-pd').length, cur: document.querySelector('.jz-pd.is-cur').textContent, title: document.title,
  }));
  ok(meta.levels.join() === 'C1,C2,C3' && meta.level === 'C1' && meta.dots === 3 && meta.cur === '1' && /第 1 关：感冒了/.test(meta.title), '三关，先开第 1 关感冒了，三个进度点', meta);
  let s, r;
  const c1 = await page.evaluate(() => ({
    level: window.JZAI.level, claim: window.JZAI.claim, head: document.querySelector('.jz-tag-s').textContent,
    facts: [...document.querySelectorAll('.jz-facts li')].map((l) => l.textContent),
    toggles: document.querySelectorAll('.jz-tog').length, pressed: [...document.querySelectorAll('.jz-tog')].map((b) => b.getAttribute('aria-pressed')).join(),
    said: document.querySelector('.jz-said.is-claim p').textContent, bar: [...document.querySelectorAll('.jz-bar button')].map((b) => b.textContent),
    intro: !!document.querySelector('.jz-ai .b .intro'),
  }));
  ok(c1.level === 'C1' && c1.head === '第 1 关 · 找反例' && c1.facts.length === 3, '标题写着第 1 关 · 找反例，列出场景说的三件事', c1);
  ok(c1.claim.id === 'ming' && c1.said === byId.ming.reading && c1.intro, '较真先打招呼，说第一句“小明淋了雨”', c1);
  ok(c1.toggles === 6 && c1.bar.join() === `${CLAIM_TEXT.checkLabel},${CLAIM_TEXT.okLabel}`, '板子上 3 个人各 2 个能点的标签，下面两个按钮', c1);
  ok(c1.claim.w === byId.ming.start, '开头摆的是较真的话成立的样子', c1.claim);

  // 摆回开头的样子交一次：较真的话照样成立
  await page.evaluate(() => window.JZAI.check()); await wait(200);
  s = await sheet(page);
  ok(s.title === CLAIM_TEXT.kinds.holds.title && s.marks.join() === '✓ 成立' && s.buttons.includes('再摆摆'), '没改就交：较真的话照样成立', s);
  await clickSheet(page, '再摆摆');
  // 小明淋了雨却没感冒：和“淋了雨的都感冒了”对不上
  await page.evaluate(() => window.JZAI.flip(3)); // 小明的“感冒了”
  await page.evaluate(() => window.JZAI.check()); await wait(200);
  s = await sheet(page);
  const hit = await page.evaluate(() => [...document.querySelectorAll('.jz-facts li.is-hit')].map((l) => l.textContent));
  ok(s.title === CLAIM_TEXT.kinds.unknown.title && /淋了雨的人都感冒了/.test(s.text) && s.hlPeople.join() === '小明', '小明淋了雨却没感冒：和场景对不上，指出是哪件事、标出小明', s);
  ok(hit.join() === '淋了雨的人都感冒了', '场景说的那件事在页面上也标红', hit);
  await clickSheet(page, '再摆摆');
  await page.evaluate(() => { window.JZAI.flip(3); window.JZAI.flip(0); }); // 感冒改回来，再把“淋了雨”去掉
  const pressed = await page.evaluate(() => [...document.querySelectorAll('.jz-tog')].map((b) => b.getAttribute('aria-pressed')).join());
  ok(pressed === 'false,true,false,false,false,false', '点一下就换：小明没淋雨、感冒了（按页面顺序：小明的两个标签、小红的、小刚的）', pressed);
  await page.evaluate(() => window.JZAI.check()); await wait(200);
  s = await sheet(page);
  ok(s.stamp && s.title === CLAIM_TEXT.kinds.caught.title && s.marks.join() === '✗ 不成立' && s.text.includes(COLD.claims[0].caught), '摆出反例：抓到漏洞了，较真认栽', s);
  const lean0 = claimLean(COLD, COLD.claims[0], await page.evaluate(() => window.JZAI.claim.w));
  ok(s.pre[0] === lean0 && /theorem caught : Known yours ∧ ¬ Claim yours := by decide/.test(lean0), '给出的 Lean 定理和打包时查过的一样', s.pre[0]);
  ok(s.buttons.includes('下一句'), '能接着听下一句', s.buttons);
  await clickSheet(page, '下一句'); await wait(200);
  // 第 2 句（小红没感冒，有漏洞）：先点“没毛病”两次，再看答案
  let cl = await page.evaluate(() => window.JZAI.claim);
  ok(cl.id === 'hong' && cl.i === 1, '第 2 句是“小红没感冒”', cl);
  await page.evaluate(() => window.JZAI.ok()); await wait(200);
  s = await sheet(page);
  ok(s.title === CLAIM_TEXT.kinds.missed.title && !s.buttons.includes('告诉我答案'), '有漏洞却点“没毛病”：较真偷乐，先不给答案', s);
  await clickSheet(page, '再找找');
  await page.evaluate(() => window.JZAI.ok()); await wait(200);
  s = await sheet(page);
  ok(s.buttons.includes('告诉我答案'), '点错两次以后可以看答案', s.buttons);
  await clickSheet(page, '告诉我答案'); await wait(200);
  s = await sheet(page);
  cl = await page.evaluate(() => window.JZAI.claim);
  ok(s.title === CLAIM_TEXT.kinds.shown.title && cl.w === byId.hong.example && /小红/.test(s.text) && s.pre[0] === claimLean(COLD, COLD.claims[1], byId.hong.example), '看答案：板子换成反例（小红也感冒了），给出 Lean 定理', s);
  await clickSheet(page, '下一句'); await wait(200);
  // 第 3 句（小刚，没毛病）
  cl = await page.evaluate(() => window.JZAI.claim);
  ok(cl.id === 'gang', '第 3 句是“小刚没感冒就没淋雨”', cl);
  await page.evaluate(() => { window.JZAI.flip(2); window.JZAI.check(); }); await wait(200); // 小刚淋了雨（没感冒）：对不上
  s = await sheet(page);
  ok(s.title === CLAIM_TEXT.kinds.unknown.title && s.hlPeople.join() === '小刚', '想让小刚淋雨又不感冒：和场景对不上', s);
  await clickSheet(page, '再摆摆');
  await page.evaluate(() => window.JZAI.ok()); await wait(200);
  s = await sheet(page);
  ok(s.stamp && s.title === CLAIM_TEXT.kinds.fine.title && s.pre[0] === claimLean(COLD, COLD.claims[2]) && /∀ w : W, Known w → Claim w/.test(s.pre[0]), '认出没毛病：好眼力，给出 ∀ 的定理', s);
  await clickSheet(page, '下一句'); await wait(200);
  // 第 4 句（还有别人感冒，有漏洞）
  cl = await page.evaluate(() => window.JZAI.claim);
  await page.evaluate((w) => { window.JZAI.setWorld(w); window.JZAI.check(); }, byId.more.example); await wait(200);
  s = await sheet(page);
  ok(cl.id === 'more' && s.title === CLAIM_TEXT.kinds.caught.title && s.buttons.includes('这一轮说完了'), '第 4 句也抓到漏洞，这一轮说完了', s);
  await clickSheet(page, '这一轮说完了'); await wait(200);
  s = await sheet(page);
  ok(s.title === CLAIM_TEXT.kinds.done.title && s.marks.join() === '错 2 次后抓到,看了答案,错 1 次后认出,✓ 抓到漏洞' && s.buttons.includes('再来一轮'), '看过一次答案：这一轮不算过，列出每句的结果（错过的写错了几次），可以再来一轮', s);
  r = await recOf(page, 'C1');
  ok(r && !r.passed && r.round === 1 && r.log.includes(byId.hong.reading + '✗有漏洞却说没毛病') && r.log.includes(byId.hong.reading + '✗看了答案') && r.log.includes(byId.ming.reading + '✓') && r.log.includes(byId.gang.reading + '✗和场景对不上'), '感冒了的成绩：一轮，没过，记着每一步', r);
  await clickSheet(page, '再来一轮'); await wait(300);
  cl = await page.evaluate(() => window.JZAI.claim);
  ok(cl.id === 'conv' && cl.round === 1 && cl.i === 0, '再来一轮，较真换一组说法', cl);
  // 第二轮全对
  for (const id of COLD.rounds[1]) {
    const c = byId[id];
    if (c.valid) await page.evaluate(() => window.JZAI.ok());
    else await page.evaluate((w) => { window.JZAI.setWorld(w); window.JZAI.check(); }, c.counters ? c.example : c.start);
    await wait(200);
    s = await sheet(page);
    if (!s || !s.stamp) { ok(false, `第二轮“${c.reading}”应该对`, s); break; }
    await clickSheet(page, s.buttons.includes('下一句') ? '下一句' : '这一轮说完了');
    await wait(200);
  }
  s = await sheet(page);
  ok(s && s.stamp && s.title === '这一轮全对！' && s.text.includes(COLD.quipDefault) && s.buttons.includes('下一关'), '第二轮一句答案都没看：过关，较真服气', s);
  r = await recOf(page, 'C1');
  ok(r && r.passed && r.round === 2 && r.tEnd > 0, '过关记进成绩', r);

  // ---------- 第 2、3 关：一轮全对就过 ----------
  // slip：第一句先说错一次再说对
  const playRound = async (L, slip = false) => {
    const by = Object.fromEntries(CRS[L.id].claims.map((c) => [c.id, c]));
    for (const id of L.rounds[0]) {
      const c = by[id];
      const now = await page.evaluate(() => window.JZAI.claim.id);
      if (now !== id) return `该说“${id}”，说的是“${now}”`;
      if (slip && id === L.rounds[0][0]) {
        await page.evaluate((v) => (v ? window.JZAI.check() : window.JZAI.ok()), c.valid); await wait(200);
        await clickSheet(page, c.valid ? '再摆摆' : '再找找');
      }
      if (c.valid) await page.evaluate(() => window.JZAI.ok());
      else await page.evaluate((w) => { window.JZAI.setWorld(w); window.JZAI.check(); }, c.example);
      await wait(200);
      const t = await sheet(page);
      if (!t || !t.stamp) return t;
      await clickSheet(page, t.buttons.includes('下一句') ? '下一句' : '这一轮说完了');
      await wait(200);
    }
    return sheet(page);
  };
  for (const L of [FAIR, ROPE]) {
    await clickSheet(page, '下一关');
    await wait(300);
    const m = await page.evaluate(() => ({ level: window.JZAI.level, facts: [...document.querySelectorAll('.jz-facts li')].map((l) => l.textContent), cur: document.querySelector('.jz-pd.is-cur').textContent, toggles: document.querySelectorAll('.jz-tog').length }));
    ok(m.level === L.id && m.cur === String(L.no) && m.facts.join() === L.facts.map((f) => f.text).join() && m.toggles === 6, `下一关是${L.name}：进度点写着“${L.no}”，列出场景说的三件事，板子上 6 个标签`, m);
    s = await playRound(L);
    const last = L === ROPE;
    ok(s && s.stamp && s.title === '这一轮全对！' && s.buttons.includes(last ? '好的' : '下一关'), `${L.name}第一轮全对：过关${last ? '（最后一关，按钮是“好的”）' : ''}`, s);
    r = await recOf(page, L.id);
    ok(r && r.passed && r.round === 1, `${L.name}的成绩：一轮就过`, r);
  }
  const dots = await page.evaluate(() => [...document.querySelectorAll('.jz-pd')].map((d) => d.className));
  ok(dots.length === 3 && dots.every((d) => /is-done/.test(d)), '三个进度点都打了勾', dots);
  // 没看答案、但有一句错了才改对：照样过关，只是不说“全对”（2026-12-24 修的）
  await page.evaluate(() => { localStorage.removeItem('jiaozhen_ai_rec'); window.JZAI.show('C2'); }); await wait(300);
  s = await playRound(FAIR, true);
  r = await recOf(page, 'C2');
  ok(s && s.stamp && s.title === '这一轮过了！' && !s.text.includes('全对') && /^错 1 次后/.test(s.marks[0]) && s.marks.slice(1).every((m) => /^✓/.test(m)) && r.passed, '有一句错了才改对：过关，不说全对，写着错 1 次', s);

  // 网页现写的 Lean 和服务器的一模一样（每关每句话、每种反例）
  for (const L of CLAIMS) {
    const X = CRS[L.id];
    await page.evaluate((id) => window.JZAI.show(id), L.id);
    await wait(200);
    const pairs = [];
    for (const c of X.claims) {
      if (c.valid) pairs.push([c.id, null]);
      else for (let i = 0; i < 64; i++) if (X.known[i] === '1' && c.holds[i] === '0') pairs.push([c.id, i]);
    }
    const fromPage = await page.evaluate((ps) => ps.map(([id, i]) => window.JZAI.claimLean(id, i == null ? undefined : i)), pairs);
    const same = pairs.every(([id, i], k) => fromPage[k] === claimLean(L, L.claims.find((c) => c.id === id), i == null ? undefined : i));
    ok(same && pairs.length === X.theorems, `${L.name}：网页上 ${pairs.length} 种 Lean 写法和打包时查过的定理一一对应`);
  }
  await page.close();

  // ---------- 小屏手机 ----------
  const small = await open(pathToFileURL(FILE).href + '?l=C2', 360, 640);
  const lay = await small.evaluate(() => {
    const bar = document.querySelector('.jz-bar');
    const btns = [...bar.querySelectorAll('button')];
    return { level: window.JZAI.level, wide: document.documentElement.scrollWidth, bar: btns.every((b) => b.getBoundingClientRect().right <= 360 && b.scrollWidth <= b.clientWidth + 1),
      board: [...document.querySelectorAll('.jz-tog')].every((b) => b.getBoundingClientRect().right <= 360) };
  });
  ok(lay.level === 'C2' && lay.wide <= 360 && lay.bar && lay.board, '360 宽的手机上：?l=C2 直接开第 2 关，按钮和板子都放得下', lay);
  for (const L of REFUTE_LEVELS) {
    await small.evaluate((id) => window.JZAI.show(id), L.id); await wait(200);
    const lay2 = await small.evaluate(() => {
      const tag = document.querySelector('.jz-tag-s'), rg = document.createRange();
      rg.selectNodeContents(tag);
      const lines = new Set([...rg.getClientRects()].map((x) => Math.round(x.top))).size;
      return { wide: document.documentElement.scrollWidth, lines, bar: [...document.querySelectorAll('.jz-bar button')].every((b) => b.getBoundingClientRect().right <= 360),
        dots: [...document.querySelectorAll('.jz-pd')].every((d) => d.getBoundingClientRect().right <= 360) };
    });
    ok(lay2.wide <= 360 && lay2.bar && lay2.dots && lay2.lines === 1, `${L.name}在 360 宽的手机上放得下，标题一行，进度点不出界`, lay2);
  }
  await small.close();

  ok(!errors.length, '网页没报错', errors);
} finally {
  await browser.close();
}

const n = checks.filter(Boolean).length;
console.log(`\n${n}/${checks.length} 项通过`);
process.exit(n === checks.length ? 0 : 1);
