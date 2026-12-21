// 用无头 Chrome 检查完整版（三章 25 关）里和章节有关的地方：开始页、二十关的旧记录接着玩第 21 关、
// 第二章最后一关接第三章、第三章的关能过、进度圆点按章画、结束页（二十五关、问卷多一个“说服较真”）和“复制结果”。
// 最后在模拟模式的服务器上（server/server.mjs --ai-mock，主游戏在 /，AI 关在 /ai）走一遍接上 AI 关以后的路：
// 第 25 关“下一关”进 AI 关，AI 关后面接着找反例，玩完“看看成绩”回主游戏的结束页（关数、进度点、问卷、复制结果都算上第四章），
// 开始页“继续第 26 关”、AI 页“回到开始页”、第四章每关都能跳过、换下一位试玩者清掉 AI 页的成绩。
// 每一关本身怎么玩由 test/play-design.mjs（前两章）、test/play-ch3.mjs（第三章）、test/play-ai.mjs（AI 关）和 test/refute-check.mjs（找反例）检查，这里不重复。
// 用法：npm i puppeteer-core，然后 CHROME=/path/to/chrome LEAN=/path/to/lean node test/play-full.mjs dist/jiaozhen-full.html [截图目录]
//      （先 node build/build-ai.mjs 打好 AI 关的网页；没有 Lean 时跳过最后一段）
import puppeteer from 'puppeteer-core';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { CH3_LEVELS } from '../src/levels-ch3.mjs';
import { AI_LEVELS, AI_TEXT } from '../src/levels-ai.mjs';
import { REFUTE_LEVELS, REFUTE_FIRST_NO, CLAIM_TEXT } from '../src/levels-refute.mjs';
import { parseText } from '../server/summarize.mjs';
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
  await P.evaluateOnNewDocument(() => { window.JZ_GUIDE_OFF = 1; }); // 新手指引由 test/guide-check.mjs 单独测，这里不出
  await P.setViewport({ width: w, height: h, deviceScaleFactor: 2, isMobile: w < 600, hasTouch: w < 600 });
  P.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(`${w}×${h} ${m.text()}`); });
  P.on('pageerror', (e) => errors.push(`${w}×${h} ${e}`));
  await P.goto(url, { waitUntil: 'load' });
  return P;
}
// 打开完整版；seed 给了就先存一份“前 n 关都过了”的记录再刷新（old 为真时只存前二十关，像二十关试玩版存下的那样）
async function open(w, h, seed = null, url = FILE) {
  const P = await newPage(w, h, url);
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
  ok(!(await A.text()).includes('主持人须知'), '开始页没有“主持人须知”（2026-12-21 去掉了）');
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
  ok(await A.has('看看成绩'), '预览（?s=）不接 AI 关：最后一关的按钮还是“看看成绩”');
  await A.P.close();
}

// ---- 6. 接上 AI 关（服务器上：主游戏在 /，AI 关在 /ai）----
const LEAN_OK = (() => { try { execFileSync(process.env.LEAN || 'lean', ['--version'], { stdio: 'ignore' }); return true; } catch (e) { return false; } })();
const AI_FILE = fileURLToPath(new URL('../dist/jiaozhen-ai.html', import.meta.url));
if (!LEAN_OK || !existsSync(AI_FILE)) {
  console.log(`（跳过接 AI 关的检查：${LEAN_OK ? '没有 dist/jiaozhen-ai.html，先 node build/build-ai.mjs' : '找不到 Lean，用 LEAN=… 指定'}）`);
} else {
  // 第四章都在 AI 页上玩：AI 关（第 26–29 关）后面接着找反例（第 30–32 关）
  const CH4 = [...AI_LEVELS.map((L) => ({ id: L.id, no: L.no, name: L.name, tag: AI_TEXT.tag, mode: 'reason' })),
    ...REFUTE_LEVELS.map((L, k) => ({ id: L.id, no: REFUTE_FIRST_NO + k, name: L.name, tag: CLAIM_TEXT.tag, mode: 'claims' }))];
  const RF = CH4.filter((L) => L.mode === 'claims');
  const N = 25 + CH4.length; // 一共几关
  const CN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  const cn = (n) => (n >= 20 ? CN[Math.floor(n / 10)] : '') + '十' + (n % 10 ? CN[n % 10] : '');
  const PORT = 19000 + Math.floor(Math.random() * 1000);
  const BASE = `http://127.0.0.1:${PORT}`;
  const DATA = mkdtempSync(join(tmpdir(), 'jz-play-full-'));
  const srv = spawn(process.execPath, [fileURLToPath(new URL('../server/server.mjs', import.meta.url)), '--port', String(PORT), '--host', '127.0.0.1',
    '--game', resolve(process.argv[2]), '--data', DATA, '--ai-mock'], { env: { ...process.env, JZ_AI_PER_MIN: '60' }, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '';
  srv.stdout.on('data', (x) => { out += x; });
  srv.stderr.on('data', (x) => { out += x; });
  for (let i = 0; i < 200 && !/Lean：/.test(out); i++) await wait(50);
  // 模拟模式认得的话（server/ai/mock.mjs）：每关一句能说服的、一句不够的
  const PASS = {
    A1: '小明和小红手上都没有口子，打碎花瓶的人手上都有口子，所以不是小明，也不是小红，那就是小刚。花瓶是他们中的一个人打碎的。',
    A2: '小明去了公园。小红说小明去她就去，所以小红也去了。小刚说小红去他就去，所以小刚也去了。',
    A3: '小刚不是坐公交就是骑车来的。坐公交的都迟到了，骑车的也都迟到了，所以小刚肯定迟到了。',
    A4: '小明说是小红吃的，小红说不是她吃的，这两句话正好相反，所以他俩里正好有一个人说了真话。只有一个人说了真话，所以小刚说的是假话。小刚说不是他吃的，所以就是小刚吃的。',
  };
  const FAIL = { A1: '小刚最调皮', A2: '小刚最喜欢去公园了，他肯定去了', A3: '小刚家离学校最远，他肯定迟到了', A4: '小刚嘴上有奶油，肯定是他吃的' };
  for (const L of AI_LEVELS) if (!PASS[L.id] || !FAIL[L.id]) throw new Error(`test/play-full.mjs 的 PASS/FAIL 缺第 ${L.no} 关（${L.id}）的话`);
  const aiRows = () => readdirSync(join(DATA, 'ai')).filter((f) => f.startsWith('attempts-')).flatMap((f) => readFileSync(join(DATA, 'ai', f), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)));
  const aiPage = async (P) => {
    await P.waitForFunction(() => window.JZAI && window.JZAI.state, { timeout: 15000 });
    return P.evaluate(() => ({ path: location.pathname, level: window.JZAI.level, title: document.title, back: (document.querySelector('.jz-back') || { getAttribute: () => null }).getAttribute('href'),
      dots: [...document.querySelectorAll('.jz-prog .jz-pd')].map((d) => d.className.replace('jz-pd ', '')) }));
  };
  // 在 AI 页交一句话，等较真判完，返回面板上的按钮
  const answer = async (P, text) => {
    await P.evaluate((t) => window.JZAI.setText(t), text);
    await P.evaluate(() => window.JZAI.submit());
    await P.waitForFunction(() => !window.JZAI.state.busy, { timeout: 60000 });
    await wait(300);
    return P.evaluate(() => [...document.querySelectorAll('.jz-sheet:not(.is-out) button')].map((b) => b.textContent));
  };
  const sheetButtons = (P) => P.evaluate(() => [...document.querySelectorAll('.jz-sheet:not(.is-out) button')].map((b) => b.textContent));
  // 点面板上的按钮，等这个面板收起（收起以后才换下一句，“这一轮说完了”收起后接着弹出这一轮的结果）
  const tapSheet = async (P, text) => {
    await P.evaluate((t) => { const sh = document.querySelector('.jz-sheet:not(.is-out)'); window.__jzTapped = sh; [...sh.querySelectorAll('button')].find((b) => b.textContent === t).click(); }, text);
    await P.waitForFunction(() => !window.__jzTapped.isConnected, { timeout: 5000 });
  };
  // 找反例：照答案玩一轮（没毛病的点“这句没毛病”，有漏洞的摆出反例），返回最后一个面板上的按钮
  const claimRound = async (P) => {
    const Q = await P.evaluate(() => { const x = window.JZ_AI.levels.find((q) => q.id === window.JZAI.level); return { round: x.rounds[0], claims: x.claims.map((c) => ({ id: c.id, valid: c.valid, example: c.example })) }; });
    for (const id of Q.round) {
      const c = Q.claims.find((x) => x.id === id);
      if (c.valid) await P.evaluate(() => window.JZAI.ok());
      else await P.evaluate((w) => { window.JZAI.setWorld(w); window.JZAI.check(); }, c.example);
      await wait(200);
      const bs = await sheetButtons(P);
      const nx = bs.find((b) => b === '下一句' || b === '这一轮说完了');
      if (!nx) return bs;
      await tapSheet(P, nx);
    }
    await wait(200);
    return sheetButtons(P);
  };
  // 找反例：摆一种和场景对不上的情况交上去（算一次，过不了），点“再摆摆”关掉面板
  const claimMiss = async (P) => {
    await P.evaluate(() => { const x = window.JZ_AI.levels.find((q) => q.id === window.JZAI.level); window.JZAI.setWorld(x.known.indexOf('0')); window.JZAI.check(); });
    await wait(200);
    const bs = await sheetButtons(P);
    if (bs.includes('再摆摆')) await tapSheet(P, '再摆摆');
    return bs;
  };
  const clickAndGo = async (P, find) => {
    const nav = P.waitForNavigation({ waitUntil: 'load' });
    await P.evaluate(find);
    await nav;
  };
  try {
    // 6a. 前 24 关过了：第 25 关说服以后“下一关”进 AI 关，一路玩完回结束页
    const A = await open(390, 844, { n: 24 }, BASE + '/');
    ok(await A.has('继续第 25 关', true), '服务器上（接了 AI 关）：前 24 关过了，看到“继续第 25 关”');
    await A.tap('继续第 25 关', true);
    ok(await A.solve('L25'), '第 25 关说服了较真');
    ok(await A.has('下一关') && !(await A.has('看看成绩')), '接了 AI 关：第 25 关过关面板的按钮是“下一关”，不是“看看成绩”');
    await A.shot('full-07-L25-next-ai.png');
    const mainSid = await A.F.evaluate(() => JSON.parse(localStorage.getItem('jiaozhen_d_v2')).sid);
    const nav = A.P.waitForNavigation({ waitUntil: 'load' });
    await A.tapEl(await A.btn('下一关'));
    await nav;
    const P = A.P;
    let ai = await aiPage(P);
    const L0 = AI_LEVELS[0];
    ok(ai.path === '/ai' && ai.level === L0.id && ai.title.includes(`第 ${L0.no} 关：${L0.name}`), `“下一关”打开 AI 关的第 ${L0.no} 关（${L0.name}）`, ai);
    ok(ai.back === '/' && ai.dots.length === CH4.length, `AI 页左上角能回开始页，右上角 ${CH4.length} 个进度点（AI 关 ${AI_LEVELS.length} 个，找反例 ${RF.length} 个）`, ai);
    await P.screenshot({ path: SHOTS + 'full-08-ai-first.png' });
    for (const [k, L] of CH4.entries()) {
      if (k > 0) {
        ai = await aiPage(P);
        ok(ai.level === L.id && ai.title.includes(`第 ${L.no} 关`) && ai.dots[k - 1].includes('is-done') && ai.dots[k].includes('is-cur'), `“下一关”到第 ${L.no} 关（${L.name}${L.mode === 'claims' ? '，找反例' : ''}），前一关的进度点打了勾`, ai);
      }
      const last = k === CH4.length - 1;
      const want = last ? '看看成绩' : '下一关';
      if (L.mode === 'claims') {
        const bs = await claimRound(P);
        ok(bs.includes(want), `第 ${L.no} 关（找反例）一轮全对，按钮是“${want}”`, bs);
      } else {
        const bs = await answer(P, PASS[L.id]);
        ok(bs.includes(want), `第 ${L.no} 关说服了较真，按钮是“${want}”`, bs);
      }
      if (L === RF[0]) await P.screenshot({ path: SHOTS + 'full-08b-refute-first-pass.png' });
      if (!last) await P.evaluate(() => [...document.querySelectorAll('.jz-sheet button')].find((b) => b.textContent === '下一关').click());
    }
    const rows = aiRows();
    ok(rows.length === AI_LEVELS.length && rows.every((r) => r.sid === mainSid), 'AI 关的作答记录用的是主游戏的同一个编号（后台能把一个人的 AI 关和前 25 关对上）；找反例不调服务器，不多记', rows.map((r) => r.sid));
    await clickAndGo(P, () => [...document.querySelectorAll('.jz-sheet button')].find((b) => b.textContent === '看看成绩').click());
    let F = await findFrame(P);
    let B = pageApi(P, F, { needs: NEEDS, shots: SHOTS });
    await B.settle();
    const t = squash(await B.text());
    ok(t.includes(`${cn(N)}关都玩完了！`) && t.includes(`通过了${N}关`), `“看看成绩”回主游戏的结束页：“${cn(N)}关都玩完了！”“通过了 ${N} 关”`, t.slice(0, 80));
    ok(!P.url().includes('#end'), '回来以后地址里的 #end 去掉了（刷新不会又跳到结束页）', P.url());
    const d = await B.dots();
    ok(d && d.n === N && d.inside && d.rows === (N > 24 ? 2 : 1), `结束页画全部 ${N} 个进度点，都在框里${N > 24 ? '，分两行' : ''}（${JSON.stringify(d)}）`);
    const row = AI_LEVELS.every((L) => t.includes(`${L.no}${L.name}${squash(AI_TEXT.tag)}通过提交1次`));
    ok(row, `成绩表里有 AI 关：${AI_LEVELS.map((L) => `第 ${L.no} 关 ${L.name}`).join('、')}，通过，提交 1 次`);
    const rrow = RF.every((L) => t.includes(`${L.no}${L.name}${squash(CLAIM_TEXT.tag)}通过提交4次`));
    ok(rrow && t.indexOf(`${AI_LEVELS[AI_LEVELS.length - 1].no}${AI_LEVELS[AI_LEVELS.length - 1].name}`) < t.indexOf(`${RF[0].no}${RF[0].name}`),
      `成绩表里 AI 关后面接着找反例：${RF.map((L) => `第 ${L.no} 关 ${L.name}`).join('、')}，通过，提交 4 次（一轮 4 句）`);
    const chips = await B.F.evaluate(() => {
      const root = document.querySelector('[data-jz]').getBoundingClientRect();
      const want = ['把话说准', '挑较真的错', '说服较真', 'AI 关', '找反例', '差不多'];
      const bs = [...document.querySelectorAll('[data-jz] button')].filter((b) => want.includes(b.innerText.trim()));
      const rs = bs.map((b) => b.getBoundingClientRect());
      const overlap = rs.some((a, i) => rs.some((b, j) => i < j && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
      return { n: bs.length, inside: rs.every((r) => r.left >= root.left - 1 && r.right <= root.right + 1), overlap };
    });
    ok(chips.n === 6 && chips.inside && !chips.overlap, `“更喜欢哪种关”多了“AI 关”“找反例”，六个选项都在框里、不重叠（${JSON.stringify(chips)}）`);
    await B.shot('full-09-end-with-ai.png');
    await B.F.evaluate((no) => { const el = [...document.querySelectorAll('[data-jz] *')].find((x) => x.children.length === 0 && x.textContent.trim() === String(no)); if (el) el.scrollIntoView({ block: 'start' }); }, AI_LEVELS[AI_LEVELS.length - 1].no);
    await B.shot('full-09b-end-ch4-rows.png');
    await B.tap('找反例', true);
    await B.tap('想', true);
    await B.F.evaluate(() => {
      window.__copied = null;
      try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (s) => { window.__copied = s; return Promise.resolve(); } } }); } catch (e) { /* 看备用文本框 */ }
    });
    await B.tap('复制结果');
    await wait(300);
    let copied = await B.F.evaluate(() => window.__copied);
    if (!copied) copied = await B.F.$eval('textarea[readonly], textarea[aria-label="试玩结果文字"]', (el) => el.value).catch(() => '');
    copied = copied || '';
    const L1 = AI_LEVELS[0], R1 = RF[0], R1q = REFUTE_LEVELS[0];
    const r1log = R1q.rounds[0].map((id) => R1q.claims.find((c) => c.id === id).reading + '✓').join('；');
    const want = [`《较真》完整版试玩结果（${N} 关）`, '第25关 握手（说服它）：通过', `第${L1.no}关 ${L1.name}（${AI_TEXT.tag}）：通过｜提交 1 次｜用时 `, '　提交记录：',
      `第${R1.no}关 ${R1.name}（${CLAIM_TEXT.tag}）：通过｜提交 4 次｜用时 `, '　提交记录：' + r1log, '更喜欢哪种关：找反例'];
    const missing = want.filter((x) => !copied.includes(x));
    const order = copied.indexOf('第25关') < copied.indexOf(`第${L1.no}关`) && copied.indexOf(`第${L1.no}关`) < copied.indexOf(`第${R1.no}关`) && copied.indexOf(`第${R1.no}关`) < copied.indexOf('前 3 关：');
    ok(!missing.length && order, `“复制结果”算上第四章：${N} 关，AI 关接在第 25 关后面、找反例接在 AI 关后面，都带提交记录（找反例记较真的每句话和对错）${missing.length ? '，缺：' + missing.join(' / ') : ''}`, copied.slice(0, 600));
    const parsed = parseText(copied)[0];
    const pl = parsed && parsed.levels.find((x) => x.n === L1.no);
    const pr = parsed && parsed.levels.find((x) => x.n === R1.no);
    ok(parsed && parsed.levels.length === N && pl && pl.status === '通过' && pl.attempts === 1 && pl.log.length === 1 && pl.log[0].ok
      && pr && pr.tag === CLAIM_TEXT.tag && pr.status === '通过' && pr.attempts === 4 && pr.log.length === 4 && pr.log.every((x) => x.ok) && parsed.survey.prefer === '找反例',
      `汇总脚本（server/summarize.mjs）读得懂这段文字：${N} 关；AI 关通过、提交 1 次；找反例通过、提交 4 次、4 条对的记录；更喜欢“找反例”`, parsed && { n: parsed.levels.length, pl, pr, prefer: parsed.survey.prefer });

    // 6b. 刷新开始页：都玩完了，“看看成绩”直接到结束页；换下一位试玩者清掉 AI 关的成绩
    await P.goto(BASE + '/', { waitUntil: 'load' });
    B = pageApi(P, await findFrame(P), { needs: NEEDS, shots: SHOTS });
    await B.settle();
    ok(await B.has('看看成绩', true), 'AI 关也玩完了：开始页的按钮是“看看成绩”');
    await B.tap('看看成绩', true);
    ok(squash(await B.text()).includes(`${cn(N)}关都玩完了！`), '点“看看成绩”到结束页，不再去 AI 关');
    await B.tap('换下一位试玩者');
    await B.tap('确定清空？再点一次');
    const keys = await B.F.evaluate(() => Object.keys(localStorage).filter((k) => /^jiaozhen_ai_/.test(k)));
    ok(keys.length === 0 && await B.has('开始', true), '换下一位试玩者：AI 关的成绩、草稿、编号都清掉了，回到“开始”', keys);
    await P.close();

    // 6c. 前 25 关都过了：开始页“继续第 26 关”进 AI 关；AI 页“回到开始页”；交三次没说服就能跳过，跳过的关在结束页写“跳过”
    const C = await open(390, 844, { n: 25 }, BASE + '/');
    const nx = AI_LEVELS[0].no;
    ok(await C.has(`继续第 ${nx} 关`, true), `前 25 关都过了、AI 关还没玩：开始页写“继续第 ${nx} 关”`);
    let go = C.P.waitForNavigation({ waitUntil: 'load' });
    await C.tapEl(await C.btn(`继续第 ${nx} 关`, true));
    await go;
    ai = await aiPage(C.P);
    ok(ai.path === '/ai' && ai.level === AI_LEVELS[0].id, `点了就进 AI 关第 ${nx} 关`, ai);
    await clickAndGo(C.P, () => document.querySelector('.jz-back').click());
    let G = pageApi(C.P, await findFrame(C.P), { needs: NEEDS, shots: SHOTS });
    await G.settle();
    ok(await G.has(`继续第 ${nx} 关`, true), 'AI 页左上角“回到开始页”回主游戏的开始页，还是“继续第 ' + nx + ' 关”');
    go = C.P.waitForNavigation({ waitUntil: 'load' });
    await G.tapEl(await G.btn(`继续第 ${nx} 关`, true));
    await go;
    await aiPage(C.P);
    for (const L of CH4) {
      ok(await C.P.evaluate(() => window.JZAI.level) === L.id, `跳过上一关就到第 ${L.no} 关（${L.name}）`);
      for (let i = 0; i < 3; i++) {
        if (L.mode === 'claims') { await claimMiss(C.P); continue; }
        const bs = await answer(C.P, FAIL[L.id] + '。'.repeat(i));
        if (bs.includes('再改改')) await C.P.evaluate(() => [...document.querySelectorAll('.jz-sheet button')].find((b) => b.textContent === '再改改').click());
        await wait(250);
      }
      const sk = await C.P.evaluate(() => !document.querySelector('.jz-skip').hidden);
      ok(sk, `第 ${L.no} 关${L.mode === 'claims' ? '摆了三次都和场景对不上' : '交了三次没说服'}：出现“卡住了？跳过这一关”`);
      if (L === CH4[CH4.length - 1]) await clickAndGo(C.P, () => document.querySelector('.jz-skip').click());
      else { await C.P.evaluate(() => document.querySelector('.jz-skip').click()); await aiPage(C.P); }
    }
    G = pageApi(C.P, await findFrame(C.P), { needs: NEEDS, shots: SHOTS });
    await G.settle();
    const t2 = squash(await G.text());
    const d2 = await G.dots();
    ok(t2.includes('通过了25关') && CH4.every((L) => t2.includes(`${L.no}${L.name}${squash(L.tag)}跳过提交3次`)) && d2 && d2.n === N && d2.inside,
      `第四章都跳过：回到结束页，“通过了 25 关”，AI 关和找反例都写“跳过”、提交 3 次，进度点 ${N} 个`, { t: t2.slice(0, 60), d2 });
    await G.shot('full-10-end-ai-skipped.png');
    await C.P.close();
  } finally { srv.kill(); }
}

await browser.close();
const bad = checks.filter(([c]) => !c);
console.log(`\n${checks.length - bad.length}/${checks.length} 项检查通过；控制台错误 ${errors.length} 个`);
for (const e of errors.slice(0, 10)) console.log('  ' + e);
process.exit(bad.length || errors.length ? 1 : 0);
