// 用无头 Chrome 把 Claude Design 做的《较真》离线版从头玩到尾，再看几种屏幕尺寸下画面是否完整。
// 只依赖设计稿模板里的标记：[data-jz]、[data-block]、[data-slot]、结果面板 [role=dialog][aria-label=结果]、按钮上的字和 aria-label。
// 用法：npm i puppeteer-core，然后 CHROME=/path/to/chrome node test/play-design.mjs <离线版 html> [截图目录]
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

if (!process.argv[2]) { console.error('用法：node test/play-design.mjs <离线版 html> [截图目录]'); process.exit(2); }
const FILE = pathToFileURL(resolve(process.argv[2])).href;
const SHOTS = resolve(process.argv[3] || fileURLToPath(new URL('./shots-design/', import.meta.url))) + '/';
mkdirSync(SHOTS, { recursive: true });

const checks = [];
const notes = [];
const errors = [];
const ok = (cond, msg) => { checks.push([!!cond, msg]); console.log((cond ? '✓ ' : '✗ ') + msg); };
const note = (msg) => { notes.push(msg); console.log('· ' + msg); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const squash = (s) => String(s || '').replace(/\s+/g, '');

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--allow-file-access-from-files'],
});

// 打开一页，找到装着游戏的那一层（可能在 iframe 里），返回一组操作
async function open(w, h, { mobile = true, fresh = true } = {}) {
  const P = await browser.newPage();
  await P.setViewport({ width: w, height: h, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile });
  P.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(`${w}×${h} ${m.text()}`); });
  P.on('pageerror', (e) => errors.push(`${w}×${h} ${e}`));
  await P.goto(FILE, { waitUntil: 'load' });
  let F = await findFrame(P);
  if (fresh) {
    await F.evaluate(() => { try { localStorage.clear(); } catch (e) { /* 没有 localStorage 也没关系 */ } });
    await P.reload({ waitUntil: 'load' });
    F = await findFrame(P);
  }
  const A = api(P, F, w, h);
  await A.settle();
  return A;
}
async function findFrame(P) {
  for (let i = 0; i < 150; i++) {
    for (const f of P.frames()) {
      try { if (await f.$('[data-jz] button')) return f; } catch (e) { /* 还没加载好 */ }
    }
    await wait(100);
  }
  throw new Error('页面里找不到游戏（没有 [data-jz]）');
}

function api(P, F, W, H) {
  const A = {
    P, F, W, H,
    // 等动画播完（循环播放的浮动、闪灯不算），面板也关好了、飞着和弹回去的积木也落定了，再量位置、截图
    async settle(max = 2500) {
      const t0 = Date.now();
      while (Date.now() - t0 < max) {
        const busy = await F.evaluate(() => !!document.querySelector('.is-closing, .jz-ghost') || document.getAnimations().some((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations !== Infinity)).catch(() => false);
        if (!busy) return true;
        await wait(40);
      }
      return false;
    },
    async shot(name) { await A.settle(); await wait(150); await P.screenshot({ path: SHOTS + name }); },
    async all(sel) { return F.$$(sel); },
    async text(sel) { return F.$eval(sel, (el) => el.innerText).catch(() => ''); },
    async count(sel) { return F.$$eval(sel, (els) => els.filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).length); },
    // 找一个看得见的按钮：字完全一样，或者以这些字开头
    async btn(label, exact = false) {
      for (const h of await F.$$('button')) {
        const info = await h.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return { t: (el.innerText || el.textContent || '').replace(/\s+/g, ''), vis: r.width > 0 && r.height > 0 };
        });
        if (info.vis && (exact ? info.t === squash(label) : info.t.startsWith(squash(label)))) return h;
      }
      return null;
    },
    async has(label) { return !!(await A.btn(label)); },
    async disabled(label) { const h = await A.btn(label); return h ? h.evaluate((el) => el.disabled) : null; },
    async center(h) {
      await h.evaluate((el) => el.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
      const b = await h.boundingBox();
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    },
    async tapEl(h) { const c = await A.center(h); await P.mouse.click(c.x, c.y); await wait(60); },
    async tap(label, exact = false) {
      const h = await A.btn(label, exact);
      if (!h) throw new Error(`找不到按钮“${label}”`);
      await A.tapEl(h);
      await wait(120);
      await A.settle();
    },
    block: (id) => F.$(`[data-block="${id}"]`),
    slot: (i) => F.$(`[data-slot="${i}"]`),
    chip: (i) => F.$(`[data-slot="${i}"] button`),
    async tapBlock(id) { await A.tapEl(await A.block(id)); await wait(380); await A.settle(); },
    async slotText(i) { return squash(await F.$eval(`[data-slot="${i}"]`, (el) => el.innerText).catch(() => '')); },
    async sentence() { return squash(await F.$eval('[data-slot="0"]', (el) => el.parentElement.innerText).catch(() => '')); },
    async drag(fromH, toH, { touch = false } = {}) {
      const a = await A.center(fromH);
      const b = await A.center(toH);
      if (touch) {
        await P.touchscreen.touchStart(a.x, a.y);
        for (let i = 1; i <= 10; i++) await P.touchscreen.touchMove(a.x + ((b.x - a.x) * i) / 10, a.y + ((b.y - a.y) * i) / 10);
        await P.touchscreen.touchEnd();
      } else {
        await P.mouse.move(a.x, a.y);
        await P.mouse.down();
        for (let i = 1; i <= 10; i++) await P.mouse.move(a.x + ((b.x - a.x) * i) / 10, a.y + ((b.y - a.y) * i) / 10);
        await P.mouse.up();
      }
      await wait(250);
      await A.settle();
    },
    async sheet() { return F.$eval('[role="dialog"][aria-label="结果"]', (el) => el.innerText).catch(() => ''); },
    async sheetOpen() { return !!(await F.$('[role="dialog"][aria-label="结果"]')); },
    async waitSheet() {
      for (let i = 0; i < 40 && !(await A.sheetOpen()); i++) await wait(50);
      await wait(100);
      await A.settle();
    },
    async title() { return squash(await F.$eval('[data-jz] h1', (el) => el.innerText).catch(() => '')); },
    // 挑错关的格子和开关
    cell: (k, d) => F.$(`button[aria-label^="钥匙 ${'ABC'[k]}"][aria-label*="开 ${d + 1} 号门"]`),
    rainBtn: (t) => F.$(`button[aria-label^="${['周一', '周二', '周三'][t]}："][aria-label*="雨"]`),
    wetBtn: (t) => F.$(`button[aria-label^="${['周一', '周二', '周三'][t]}："][aria-label*="地上"]`),
    // 第二章的挑错面板：人物卡片里的开关（垃圾、迟到、罚款），送礼物的格子（谁送给谁）
    tog: (k, kind) => F.$(`button[aria-label^="${['小明', '小红', '小刚'][k]}："][aria-label*="${{ trash: '倒', late: '到', paid: '罚款' }[kind]}"]`),
    gift: (x, y) => F.$(`button[aria-label^="${['小明', '小红', '小刚'][x]}"][aria-label*="送过${['小明', '小红', '小刚'][y]}礼物"]`),
    async pressed(h) { return h.evaluate((el) => el.getAttribute('aria-pressed') === 'true'); },
    // 画面是否完整：游戏的外框和“检查”或“开始”按钮都在窗口里
    async fits(label) {
      await A.settle();
      const root = await F.$('[data-jz]');
      const rb = await root.boundingBox();
      const h = await A.btn(label);
      const bb = h ? await h.boundingBox() : null;
      const vw = await P.evaluate(() => [window.innerWidth, window.innerHeight]);
      const inside = (b) => b && b.x >= -1 && b.y >= -1 && b.x + b.width <= vw[0] + 1 && b.y + b.height <= vw[1] + 1;
      return { root: inside(rb), button: inside(bb), rb, bb, vw };
    },
    // 积木里的字有没有撑出积木
    async overflowBlocks() {
      return F.$$eval('[data-block]', (els) => els.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.innerText));
    },
  };
  return A;
}

// ======================= 1. 主流程：先错再对，把二十关玩完 =======================
const G = await open(390, 844);
ok((await G.text('[data-jz]')).includes('较真'), '开始页显示标题');
ok((await G.text('[data-jz]')).includes('事先算好、检查过'), '开始页介绍 Lean');
await G.shot('01-start.png');
await G.tap('主持人须知');
ok((await G.text('[role="dialog"][aria-label="主持人须知"]')).includes('主持人不讲解'), '主持人须知能打开');
await G.tap('知道了');
ok(!(await G.F.$('[role="dialog"][aria-label="主持人须知"]')), '主持人须知能关上');
await G.tap('开始', true);

// ---- 第 1 关：鼠标拖、点一下、换积木、看 Lean ----
ok((await G.title()).includes('倒垃圾'), '进入第 1 关');
ok((await G.disabled('检查')) === true, '没拼完时“检查”是灰的');
await G.drag(await G.block('some'), await G.slot(0));
ok((await G.slotText(0)) === '有人', '鼠标把“有人”拖进了第一个空');
await G.tapBlock('did');
ok((await G.slotText(1)) === '倒过垃圾', '点一下“倒过垃圾”自己飞进第二个空');
ok((await G.sentence()).includes('有人倒过垃圾。'), '句子读出来是“有人倒过垃圾。”');
await G.tap('检查');
await G.waitSheet();
let s = await G.sheet();
ok(s.includes('这句太松了！'), '第 1 关错答：较真说太松');
ok(s.includes('✗ 不成立') && s.includes('✓ 成立'), '反驳面板用“成立 / 不成立”');
ok(squash(s).includes(squash('原话不成立，你的句子却成立')) && s.includes('收紧'), '太松的说明是新写法');
ok((await G.count('.jz-pers.is-hl')) >= 1, '反例里高亮了没倒垃圾的人');
await G.shot('02-L1-loose.png');
await G.tap('再改改');
ok(!(await G.sheetOpen()), '“再改改”关上面板');
await G.tapBlock('all');
ok((await G.slotText(0)) === '每个人都', '点“每个人都”换掉了“有人”');
await G.tap('检查');
await G.waitSheet();
s = await G.sheet();
ok(s.includes('说准了！') && s.includes('检查通过'), '第 1 关答对：盖 Lean 章');
await G.tap('想看看 Lean 里怎么写？');
ok((await G.sheet()).includes('∀ x, Trash x'), '能展开 Lean 写法');
await G.shot('03-L1-pass.png');
await G.tap('下一关');

// ---- 第 2 关：拼不成句子、取下积木、键盘、互换 ----
ok((await G.title()).includes('同一把钥匙'), '进入第 2 关');
await G.tapBlock('kE');
await G.tapBlock('kA');
ok((await G.text('[data-jz]')).includes('要一块说钥匙、一块说门，才能拼成一句话。'), '两块都说钥匙时提示拼不成');
ok((await G.disabled('检查')) === true, '拼不成时“检查”是灰的');
await G.tapEl(await G.chip(1));
await wait(200);
ok((await G.slotText(1)) === '再说', '点句子里的积木能取下来');
await G.tapEl(await G.chip(0));
await wait(200);
await G.tapBlock('dA');
const kE = await G.block('kE');
await kE.focus();
await G.P.keyboard.press('Enter');
await wait(400);
ok((await G.slotText(1)) === '有一把钥匙', '键盘回车也能放积木');
ok((await G.sentence()).includes('每一扇门，都有一把钥匙能打开它。'), '先说门的句子拼对了');
await G.tap('检查');
await G.waitSheet();
s = await G.sheet();
ok(s.includes('这句太松了！') && s.includes('钥匙 A 能开 1 号门；钥匙 B 能开 2 号门；钥匙 C 能开 3 号门。'), '第 2 关最常见的错答：用“三把钥匙各开一扇门”反驳');
const hlCells = await G.count('.jz-cell.is-hl');
if (hlCells) ok(hlCells === 3, `反驳面板标出了 ${hlCells} 个格子（每把钥匙各有一扇打不开的门）`);
else note('第 2 关反驳面板没有标出格子（设计稿还在用旧版判定接口，或者没读 hl.cells）');
await G.shot('04-L2-loose.png');
await G.tap('再改改');
await G.drag(await G.chip(0), await G.slot(1));
ok((await G.sentence()).includes('有一把钥匙，每一扇门它都能打开。'), '把句子里的积木拖到另一个空，两块互换');
await G.tap('检查');
await G.waitSheet();
ok((await G.sheet()).includes('说准了！'), '第 2 关答对');
await G.tap('下一关');

// ---- 第 3 关：提示、送礼物的图 ----
ok((await G.title()).includes('送礼物'), '进入第 3 关');
await G.tap('提示（2）');
ok((await G.text('[data-jz]')).includes('提示 1：给自己买的不算送礼。'), '点“提示”出第一条提示');
ok(await G.has('提示（1）'), '提示按钮显示还剩 1 条');
await G.tapBlock('all');
await G.tapBlock('any');
ok((await G.sentence()).includes('每个人都给某个人（自己也算）送过礼物。'), '第 3 关拼出“自己也算”的句子');
const over3 = await G.overflowBlocks();
ok(over3.length === 0, `第 3 关积木里的字没有撑出来${over3.length ? '：' + over3.join('、') : ''}`);
await G.tap('检查');
await G.waitSheet();
s = await G.sheet();
ok(s.includes('这句太松了！') && s.includes('小明送给了自己'), '第 3 关错答：反例里小明只给自己买了');
ok(s.includes('箭头从送礼的人指向收礼的人'), '送礼物的图有说明');
await G.shot('05-L3-loose.png');
await G.tap('再改改');
await G.drag(await G.block('other'), await G.slot(1));
ok((await G.sentence()).includes('每个人都给另一个人送过礼物。'), '把“给另一个人”拖进去换掉旧积木');
await G.tap('检查');
await G.waitSheet();
ok((await G.sheet()).includes('说准了！'), '第 3 关答对');
await G.tap('下一关');

// ---- 第 4 关：手指拖动、太严 ----
ok((await G.title()).includes('迟到罚款'), '进入第 4 关');
const over4 = await G.overflowBlocks();
ok(over4.length === 0, `第 4 关积木里的字没有撑出来${over4.length ? '：' + over4.join('、') : ''}`);
await G.shot('06-L4.png');
await G.drag(await G.block('all'), await G.slot(0), { touch: true });
await G.drag(await G.block('paid'), await G.slot(1), { touch: true });
ok((await G.sentence()).includes('每个人都交了罚款。'), '手指把两块积木拖进句子');
await G.tap('检查');
await G.waitSheet();
s = await G.sheet();
ok(s.includes('这句太严了！') && squash(s).includes(squash('原话成立，你的句子却不成立')) && s.includes('放宽'), '第 4 关错答：较真说太严');
await G.tap('再改改');
await G.drag(await G.block('lateAll'), await G.slot(0), { touch: true });
ok((await G.sentence()).includes('每个迟到的人都交了罚款。'), '手指拖动换掉第一块');
await G.tap('检查');
await G.waitSheet();
ok((await G.sheet()).includes('说准了！'), '第 4 关答对');
await G.tap('下一关');

// ---- 第 5–8 关（2026-12-13 加的）：每关先答一次最常见的错，再答对 ----
async function twoTries(n, name, wrong, kind, why, right, shotName) {
  ok((await G.title()).includes(name), `进入第 ${n} 关`);
  const head = await G.F.$eval('[data-jz] h1', (el) => el.getBoundingClientRect().height).catch(() => 99);
  ok(head < 40, `第 ${n} 关的标题一行放得下（${Math.round(head)}px 高）`);
  const over = await G.overflowBlocks();
  ok(over.length === 0, `第 ${n} 关积木里的字没有撑出来${over.length ? '：' + over.join('、') : ''}`);
  for (const id of wrong) await G.tapBlock(id);
  await G.tap('检查');
  await G.waitSheet();
  const t = await G.sheet();
  ok(t.includes(kind) && squash(t).includes(squash(why)), `第 ${n} 关错答：${kind}，原因里有“${why}”`);
  if (shotName) await G.shot(shotName);
  await G.tap('再改改');
  await G.tap('清空');
  for (const id of right) await G.tapBlock(id);
  await G.tap('检查');
  await G.waitSheet();
  ok((await G.sheet()).includes('说准了！'), `第 ${n} 关答对`);
  await G.tap('下一关');
}
const dotsFit = await G.F.evaluate(() => {
  const ol = document.querySelector('[data-jz] ol.jz-dots'), root = document.querySelector('[data-jz]');
  if (!ol) return null;
  const a = ol.getBoundingClientRect(), b = root.getBoundingClientRect();
  return { many: ol.classList.contains('is-many'), n: ol.children.length, inside: a.right <= b.right + 1 };
});
ok(dotsFit && dotsFit.many && dotsFit.n === 10 && dotsFit.inside, `关卡多于六关时，进度圆点换成小一号，十个都在画面里（${JSON.stringify(dotsFit)}）`);
await twoTries(5, '谁交了罚款', ['lateAll', 'paid'], '这句太松了！', '小红交了罚款，却没迟到。', ['paidAll', 'late'], '06b-L7-loose.png');
await twoTries(6, '没用的钥匙', ['dA', 'kE'], '这句太松了！', '钥匙 C 一扇门都打不开。', ['kA', 'dE'], '06c-L8-loose.png');
ok((await G.title()).includes('下雨天'), '第 7 关是“下雨天”');
ok((await G.F.$$eval('svg path[d^="M4.5 9.5 a3 3"]', (els) => els.length)) === 3, '第 7 关的场景小图画了三天的云');
await G.tapBlock('noRainD');
await G.tapBlock('rained');
ok((await G.text('[data-jz]')).includes('要一块说下没下雨、一块说地上湿不湿，才能拼成一句话。'), '第 7 关：两块都说下雨时提示拼不成');
ok((await G.disabled('检查')) === true, '拼不成时“检查”是灰的');
await G.tap('清空');
await twoTries(7, '下雨天', ['wetD', 'rained'], '这句太严了！', '周二地上是湿的，可那天没下雨。', ['dryD', 'noRain'], '06d-L9-strict.png');
await twoTries(8, '有来有往', ['got', 'gaveW'], '这句太松了！', '小刚送给小明的礼物，没有回礼。', ['got', 'back'], '06e-L10-loose.png');

// 结果面板里几样东西的动画从第几秒起（过关时：章、标题和气泡一起出来，气泡里的字晚一点再出）
const delays = (F) => F.evaluate(() => {
  const d = (sel) => { const el = document.querySelector(sel); return el ? Math.round(parseFloat(getComputedStyle(el).animationDelay) * 100) / 100 : null; };
  return { stamp: d('.jz-sheet .jz-stamp'), title: d('.jz-sheet h2'), bubble: d('.jz-sheet .mo-say'), words: d('.jz-sheet .mo-say-t') };
});

// ---- 第 9 关：点格子，先没抓到，再抓到 ----
ok((await G.title()).includes('钥匙'), '进入第 9 关');
ok((await G.text('[data-jz]')).includes('有一把钥匙，每一扇门它都能打开。'), '第 9 关显示较真的理解');
for (const d of [0, 1, 2]) await G.tapEl(await G.cell(0, d));
ok(await G.pressed(await G.cell(0, 2)), '点格子能切换成“能开”');
await G.tap('就是这种情况！');
await G.waitSheet();
s = await G.sheet();
ok(s.includes('还没抓到我。') && s.includes('两句话都成立'), '钥匙 A 全能开时没抓到');
await G.tap('再试试');
await G.tap('清空');
ok(!(await G.pressed(await G.cell(0, 0))), '“清空”把格子全关上');
for (const k of [0, 1, 2]) await G.tapEl(await G.cell(k, k));
await G.tap('就是这种情况！');
await G.waitSheet();
s = await G.sheet();
ok(s.includes('抓到了！') && s.includes('每一扇门，都有一把钥匙能打开它。'), '三把钥匙各开一扇门时抓到，并给出正确说法');
const winT = await delays(G.F);
ok(winT.title !== null && winT.title === winT.bubble && winT.words >= winT.bubble + 0.3, `抓到较真时，标题和较真的气泡一起出来，气泡里的字晚一点再出（${JSON.stringify(winT)}）`);
await G.shot('07-L5-win.png');
await G.tap('下一关');

// ---- 第 10 关：开关 ----
ok((await G.title()).includes('下雨'), '进入第 10 关');
await G.tapEl(await G.wetBtn(0));
ok(await G.pressed(await G.wetBtn(0)), '周一的“地上湿”能打开');
await G.tap('就是这种情况！');
await G.waitSheet();
s = await G.sheet();
ok(s.includes('抓到了！') && s.includes('周一没下雨，地上却湿了'), '周一没下雨地上湿时抓到');
await G.shot('08-L6-win.png');
await G.tap('下一关');

// ---- 第 11–20 关（第二章，2026-12-14 加的）：说准它先错一次再对；挑错先摆一种没抓到的情况，再抓到 ----
const ch2 = await G.F.evaluate(() => { const ol = document.querySelector('[data-jz] ol.jz-dots'); return ol ? { n: ol.children.length, text: ol.innerText.replace(/\s+/g, '') } : null; });
ok(ch2 && ch2.n === 10 && ch2.text.includes('11'), `第 11 关的进度圆点只画第二章的十关（${JSON.stringify(ch2)}）`);
async function huntTwice(n, name, says, miss, win, fix, hl, shotName, last = false) {
  ok((await G.title()).includes(name), `进入第 ${n} 关`);
  const head = await G.F.$eval('[data-jz] h1', (el) => el.getBoundingClientRect().height).catch(() => 99);
  ok(head < 40, `第 ${n} 关的标题一行放得下（${Math.round(head)}px 高）`);
  ok((await G.text('[data-jz]')).includes(says), `第 ${n} 关显示较真的理解`);
  for (const h of miss) await G.tapEl(await h());
  await G.tap('就是这种情况！');
  await G.waitSheet();
  let t = await G.sheet();
  ok(t.includes('还没抓到我。') && t.includes('两句话都成立'), `第 ${n} 关先摆一种两句都成立的情况：没抓到`);
  await G.tap('再试试');
  for (const h of win) await G.tapEl(await h());
  await G.tap('就是这种情况！');
  await G.waitSheet();
  t = await G.sheet();
  ok(t.includes('抓到了！') && squash(t).includes(squash(fix)), `第 ${n} 关抓到了，并给出正确的说法`);
  if (hl) { const got = await G.count(hl[0]); ok(got === hl[1], `第 ${n} 关结果里高亮了 ${hl[1]} 处（${hl[0]}：${got}）`); }
  if (shotName) await G.shot(shotName);
  await G.tap(last ? '看看成绩' : '下一关');
}
await twoTries(11, '不是每个人', ['all', 'didnt'], '这句太严了！', '小明倒过垃圾。', ['some', 'didnt'], '11a-L11-strict.png');
await twoTries(12, '漏网之鱼', ['lateAll', 'unpaid'], '这句太严了！', '小明迟到了，却交了罚款。', ['lateEx', 'unpaid']);
ok(!(await G.overflowBlocks()).length, '第 13 关前：积木没有撑出来');
await huntTwice(13, '也有人', '有人迟到了，也交了罚款。', [() => G.tog(0, 'late'), () => G.tog(0, 'paid')], [() => G.tog(0, 'paid'), () => G.tog(1, 'paid')],
  '有人迟到了，也有人交了罚款，但不一定是同一个人。', ['.jz-pers.is-hl', 1], '11b-L13-win.png');
await twoTries(14, '不止一个', ['exactly2', 'did'], '这句太严了！', '是三个人，不是正好两个。', ['atLeast2', 'did']);
await huntTwice(15, '最多一个', '正好有一个人没倒过垃圾。', [() => G.tog(0, 'trash'), () => G.tog(1, 'trash')], [() => G.tog(2, 'trash')],
  '没倒过垃圾的，要么一个都没有，要么只有一个人。', ['.jz-pers.is-hl', 3]);
await huntTwice(16, '正好一扇', '每把钥匙，都至少能开一扇门。', [() => G.cell(0, 0), () => G.cell(1, 1), () => G.cell(2, 2)], [() => G.cell(0, 1)],
  '每把钥匙都能开一扇门，而且只能开这一扇。', ['.jz-cell.is-hl', 2]);
await twoTries(17, '打不开的门', ['dA', 'kE', 'cannot'], '这句太松了！', '1 号门，钥匙 B 打不开', ['dE', 'kA', 'cannot'], '11c-L17-loose.png');
ok((await G.title()).includes('收礼物'), '第 18 关是“收礼物”');
const self18 = await G.F.$$eval('.jz-hself', (els) => els.length);
ok(self18 === 3, `第 18 关的格子里，给自己的三格不能点（${self18}）`);
await huntTwice(18, '收礼物', '每个人都给别人送过礼物。', [() => G.gift(0, 1), () => G.gift(1, 2), () => G.gift(2, 0)],
  [() => G.gift(0, 2), () => G.gift(1, 2), () => G.gift(1, 0), () => G.gift(2, 0)], '每个人，都有别人给他送过礼物。', null, '11d-L18-win.png');
await twoTries(19, '同一个人', ['every', 'toSome'], '这句太松了！', '没有谁收到过另外两个人的礼物。', ['one', 'fromAll']);
await huntTwice(20, '正好对上', '地上湿的日子，都下过雨。', [() => G.rainBtn(0), () => G.wetBtn(0)], [() => G.wetBtn(0)],
  '下雨的日子地上都是湿的，地上湿的日子也都下过雨。', ['.jz-day.is-hl', 1], null, true);

// ---- 结束页：问卷、复制结果、换人 ----
const endText = await G.text('[data-jz]');
ok(endText.includes('二十关都玩完了！') && endText.includes('通过了 20 关'), '结束页显示二十关都通过了');
await G.tap('挑较真的错', true);
await G.tap('想', true);
const note1 = await G.F.$('textarea');
await note1.click();
await note1.type('第二关想了一会儿');
await note1.evaluate((el) => el.blur());
const tester = await G.F.$('input');
await tester.click();
await tester.type('测试员');
await tester.evaluate((el) => el.blur());
await wait(200);
await G.F.evaluate(() => {
  window.__copied = null;
  try {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window.__copied = t; return Promise.resolve(); } } });
  } catch (e) { /* 改不了就看页面上的备用文本框 */ }
});
await G.tap('复制结果');
await wait(300);
let copied = await G.F.evaluate(() => window.__copied);
if (!copied) copied = await G.F.$eval('textarea[readonly], textarea[aria-label="试玩结果文字"]', (el) => el.value).catch(() => '');
const want = [
  '《较真》试玩原型 v2 结果',
  '试玩者：测试员',
  '第1关 倒垃圾（说准它）：通过｜提交 2 次',
  '看过 Lean 写法：是',
  '提交记录：有人倒过垃圾。✗太松；每个人都倒过垃圾。✓',
  '提交记录：每一扇门，都有一把钥匙能打开它。✗太松；有一把钥匙，每一扇门它都能打开。✓',
  '第3关 送礼物（说准它）：通过｜提交 2 次',
  '提示 1 次',
  '提交记录：每个人都交了罚款。✗太严；每个迟到的人都交了罚款。✓',
  '第5关 谁交了罚款（说准它）：通过｜提交 2 次',
  '提交记录：每个迟到的人都交了罚款。✗太松；每个交了罚款的人都迟到了。✓',
  '第6关 没用的钥匙（说准它）：通过｜提交 2 次',
  '提交记录：地上湿的日子，都下了雨。✗太严；地上干的日子，都没下雨。✓',
  '第8关 有来有往（说准它）：通过｜提交 2 次',
  '提交记录：每个收到过别人礼物的人，都送过别人礼物。✗太松；每个收到过别人礼物的人，都给送他礼物的人回了礼。✓',
  '第9关 钥匙（挑错）：通过｜提交 2 次',
  '提交记录：情况 7 ✗；情况 273 ✓',
  '第10关 下雨（挑错）：通过｜提交 1 次',
  '提交记录：情况 8 ✓',
  '第11关 不是每个人（说准它）：通过｜提交 2 次',
  '提交记录：每个人都没倒过垃圾。✗太严；有人没倒过垃圾。✓',
  '第12关 漏网之鱼（说准它）：通过｜提交 2 次',
  '提交记录：每个迟到的人都没交罚款。✗太严；有个迟到的人没交罚款。✓',
  '第13关 也有人（挑错）：通过｜提交 2 次',
  '提交记录：情况 9 ✗；情况 17 ✓',
  '第14关 不止一个（说准它）：通过｜提交 2 次',
  '提交记录：正好两个人倒过垃圾。✗太严；至少两个人倒过垃圾。✓',
  '第15关 最多一个（挑错）：通过｜提交 2 次',
  '提交记录：情况 3 ✗；情况 7 ✓',
  '第16关 正好一扇（挑错）：通过｜提交 2 次',
  '提交记录：情况 273 ✗；情况 275 ✓',
  '第17关 打不开的门（说准它）：通过｜提交 2 次',
  '提交记录：每一扇门，都有一把钥匙打不开它。✗太松；有一扇门，每一把钥匙都打不开它。✓',
  '第18关 收礼物（挑错）：通过｜提交 2 次',
  '提交记录：情况 98 ✗；情况 14 ✓',
  '第19关 同一个人（说准它）：通过｜提交 2 次',
  '提交记录：每个人都给别人送过礼物。✗太松；有一个人收到过其他每个人的礼物。✓',
  '第20关 正好对上（挑错）：通过｜提交 2 次',
  '提交记录：情况 9 ✗；情况 1 ✓',
  '前 3 关：全部通过',
  '更喜欢哪种关：挑较真的错',
  '再出 10 关还想玩吗：想',
  '卡住或有意思的地方：第二关想了一会儿',
];
const missing = want.filter((x) => !(copied || '').includes(x));
ok(copied && missing.length === 0, `“复制结果”的文字完整${missing.length ? '，缺：' + missing.join(' / ') : ''}`);
ok((await G.text('[data-jz]')).includes('已复制'), '复制后提示“已复制”');
await G.shot('09-end.png');
await G.tap('换下一位试玩者');
ok(await G.has('确定清空？再点一次'), '换人要再点一次确认');
await G.tap('确定清空？再点一次');
ok(await G.has('开始', true), '确认后回到开始页，记录清空');

// ======================= 2. 连错三次可以跳过 =======================
const K = await open(390, 844);
await K.tap('开始', true);
for (const [a, b] of [['some', 'did'], ['all', 'didnt'], ['some', 'didnt']]) {
  if (await K.chip(0)) { await K.tapEl(await K.chip(0)); await wait(150); }
  if (await K.chip(1)) { await K.tapEl(await K.chip(1)); await wait(150); }
  await K.tapBlock(a);
  await K.tapBlock(b);
  await K.tap('检查');
  await K.waitSheet();
  await K.tap('再改改');
}
ok(await K.has('卡住了？跳过这一关'), '连错三次后出现“跳过这一关”');
await K.tap('卡住了？跳过这一关');
await wait(300);
ok((await K.title()).includes('同一把钥匙'), '跳过后进入第 2 关');

// ======================= 3. 刷新后还能接着玩吗 =======================
const R = await open(390, 844);
await R.tap('开始', true);
await R.tapBlock('all');
await R.tapBlock('did');
await R.tap('检查');
await R.waitSheet();
await R.tap('下一关');
await R.P.reload({ waitUntil: 'load' });
const R2 = api(R.P, await findFrame(R.P), 390, 844);
if (await R2.has('继续第 2 关')) {
  ok(true, '刷新后开始页显示“继续第 2 关”，试玩记录没丢');
  await R2.shot('10-resume.png');
  ok(await R2.has('换下一位试玩者'), '开始页有记录时显示“换下一位试玩者”');
  // 用 ?s= 预览设计稿画面时，在结束页点“换下一位试玩者”不能冲掉正在试玩的记录
  const pv = await browser.newPage();
  await pv.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  pv.on('pageerror', (e) => errors.push(`预览 ${e}`));
  await pv.goto(FILE + '?s=end', { waitUntil: 'load' });
  const PV = api(pv, await findFrame(pv), 390, 844);
  ok((await PV.text('[data-jz]')).includes('复制结果'), '?s=end 能直接打开结束页');
  await PV.tap('换下一位试玩者');
  await PV.tap('确定清空？再点一次');
  await pv.close();
  await R2.P.reload({ waitUntil: 'load' });
  const R2b = api(R2.P, await findFrame(R2.P), 390, 844);
  ok(await R2b.has('继续第 2 关'), '预览画面里清空记录，不会冲掉正在试玩的记录');
  await R2b.tap('换下一位试玩者');
  await R2b.tap('确定清空？再点一次');
  ok(await R2b.has('开始', true), '开始页也能清空记录，从第 1 关重新开始');
  await R2b.P.reload({ waitUntil: 'load' });
  const R3 = api(R2b.P, await findFrame(R2b.P), 390, 844);
  ok(await R3.has('开始', true), '清空后再刷新，还是从第 1 关开始');
} else note('刷新后从头开始，试玩记录没有保存（离线版没存 localStorage）');

// 加关之前存下的记录（只有第一章十关，都过了；键名还是改成 jiaozhen_ 开头以前的 jiaozhen-d-v2）：
// 刷新后记录搬到新键名，从第 11 关接着玩，前十关不用重玩
const MG = await open(390, 844);
await MG.F.evaluate((ids) => {
  localStorage.clear();
  const levels = {};
  for (const id of ids) levels[id] = { t0: 1, tEnd: 60001, attempts: 1, hints: 0, leanSeen: false, passed: true, skipped: false, log: [] };
  localStorage.setItem('jiaozhen-d-v2', JSON.stringify({ v: 2, tester: '', startedAt: Date.now(), levels, survey: { prefer: '', more: '', note: '' } }));
}, ['L1', 'L2', 'L3', 'L4', 'L7', 'L8', 'L9', 'L10', 'L5', 'L6']);
await MG.P.reload({ waitUntil: 'load' });
const MG2 = api(MG.P, await findFrame(MG.P), 390, 844);
await MG2.settle();
ok(await MG2.has('继续第 11 关'), '只有十关的旧记录：刷新后显示“继续第 11 关”，前十关不用重玩');
const moved = await MG2.F.evaluate(() => ({ old: localStorage.getItem('jiaozhen-d-v2'), now: JSON.parse(localStorage.getItem('jiaozhen_d_v2') || 'null') }));
ok(moved.old === null && moved.now && moved.now.levels.L10.passed === true, '旧键名 jiaozhen-d-v2 的记录搬到了 jiaozhen_d_v2，旧键删掉了');
await MG2.tap('继续第 11 关');
ok((await MG2.title()).includes('不是每个人'), '接着玩进入第 11 关');
await MG2.P.close();

// ======================= 4. 几种屏幕尺寸 =======================
const SIZES = [
  [390, 844, true, 'iPhone 12–15'],
  [375, 667, true, 'iPhone SE'],
  [360, 740, true, '安卓小屏'],
  [430, 932, true, 'iPhone Pro Max'],
  [1280, 720, false, '笔记本 720 高'],
  [1440, 900, false, '笔记本 900 高'],
];
for (const [w, h, mobile, name] of SIZES) {
  const V = await open(w, h, { mobile });
  const a = await V.fits('开始');
  ok(a.root && a.button, `${name}（${w}×${h}）开始页完整显示${a.root ? '' : '，外框超出窗口'}${a.button ? '' : '，“开始”按钮在窗口外'}`);
  await V.shot(`size-${w}x${h}-start.png`);
  await V.tap('开始', true);
  await wait(300);
  const b = await V.fits('检查');
  ok(b.root && b.button, `${name}（${w}×${h}）第 1 关完整显示${b.root ? '' : '，外框超出窗口'}${b.button ? '' : '，“检查”按钮在窗口外'}`);
  await V.shot(`size-${w}x${h}-L1.png`);
  await V.P.close();
}

// 小屏手机上，积木多的关卡要把整句露出来，不能被下面的积木区挡住（build-d.mjs 的 showSentence）：
// 进关时看一次，拼好答案（句子变长、可能折成两行）以后再看一次。量法：句子最后一行的左、中、右三点，最上面那层要还是句子卡片。
const RIGHT = { L1: ['all', 'did'], L2: ['kE', 'dA'], L3: ['all', 'other'], L4: ['lateAll', 'paid'], L7: ['paidAll', 'late'], L8: ['kA', 'dE'],
  L9: ['dryD', 'noRain'], L10: ['got', 'back'], L11: ['some', 'didnt'], L12: ['lateEx', 'unpaid'], L14: ['atLeast2', 'did'],
  L17: ['dE', 'kA', 'cannot'], L19: ['one', 'fromAll'] };
for (const id of Object.keys(RIGHT)) {
  const sp = await browser.newPage();
  await sp.setViewport({ width: 375, height: 667, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  sp.on('pageerror', (e) => errors.push(`小屏 ${id} ${e}`));
  await sp.goto(FILE + '?s=' + id, { waitUntil: 'load' });
  const SF = await findFrame(sp);
  const SA = api(sp, SF, 375, 667);
  await wait(900);
  const shown = () => SF.evaluate(() => {
    const slot = document.querySelector('[data-slot="0"]');
    if (!slot) return null;
    const row = slot.parentElement, card = row.parentElement, r = row.getBoundingClientRect();
    const y = r.bottom - 4;
    const pts = [r.left + 6, r.left + r.width / 2, r.right - 6].map((x) => document.elementFromPoint(x, y));
    return { bottom: Math.round(r.bottom), seen: pts.every((e) => e && card.contains(e)), text: row.innerText.replace(/\s+/g, '') };
  });
  const m = await shown();
  ok(m && m.seen, `iPhone SE（375×667）上 ${id} 进关时整句露在积木区上面${m ? `（句子底 ${m.bottom}）` : '，找不到句子'}`);
  for (const b of RIGHT[id]) await SA.tapBlock(b);
  const m2 = await shown();
  ok(m2 && m2.seen, `iPhone SE 上 ${id} 拼好“${m2 ? m2.text : ''}”以后，整句也露在积木区上面${m2 ? `（句子底 ${m2.bottom}）` : ''}`);
  if (id === 'L17') await SA.shot('size-375x667-L17-filled.png');
  await sp.close();
}

// ======================= 5. 动画 =======================
// 动画名字在 src/d/motion.css；这里只看该播的有没有播、关面板的先后对不对，以及“减少动态效果”时是不是都关掉了
const anims = (F, sel) => F.$$eval(sel, (els) => els.map((el) => getComputedStyle(el).animationName));
const M = await open(390, 844);
ok((await anims(M.F, '.mo-start > :nth-child(2)'))[0] === 'moRise', '开始页的内容会依次升上来');
ok((await anims(M.F, '.mo-float'))[0] === 'moFloat', '开始页的较真轻轻浮动');
await M.tapEl(await M.btn('开始', true));
await wait(80);
const enter = await M.F.evaluate(() => document.getAnimations().map((a) => a.animationName).filter(Boolean));
ok(['moRise', 'moBubble', 'moTray', 'moPop'].every((n) => enter.includes(n)), '进关时标题、原话气泡、积木区和积木依次出现');
await M.settle();
await M.tapBlock('some');
await M.tapBlock('did');
await M.tap('检查');
await M.waitSheet();
const caught = await M.F.$eval('.jz-sheet', (el) => el.className).catch(() => '');
ok(/is-caught/.test(caught), '没说准时，结果面板标成“抓到空子”');
ok((await anims(M.F, '.jz-sheet .mo-jz'))[0] === 'moHop' && (await anims(M.F, '.jz-sheet .mo-say'))[0] === 'moSay', '较真得意地跳一下，它的话从嘴边弹出来');
await M.tapEl(await M.btn('再改改'));
const closing = await M.F.evaluate(() => !!document.querySelector('.jz-sheet.is-closing') && !!document.querySelector('.jz-scrim.is-closing'));
ok(closing, '点“再改改”时面板先滑下去');
await M.settle();
ok(!(await M.sheetOpen()), '滑下去以后面板关掉');
await M.tapBlock('all');
await M.tap('检查');
await M.waitSheet();
ok(/is-pass/.test(await M.F.$eval('.jz-sheet', (el) => el.className).catch(() => '')), '说准了时，结果面板标成“过关”');
const passT = await delays(M.F);
ok(passT.stamp !== null && passT.stamp === passT.title && passT.title === passT.bubble && passT.words >= passT.bubble + 0.3,
  `过关时章、标题和较真的气泡一起出来，气泡里的字晚一点再出（${JSON.stringify(passT)}）`);
// 章里的字不能压到里圈（里圈半径 45、线宽 1.8）。按字身框算：汉字从底线上 0.88 个字高到底线下 0.12，英文从上 0.75 到下 0.02
const stampFit = await M.F.$eval('.jz-sheet .jz-stamp svg', (svg) => {
  const inner = 45 - 0.9 - 1, m0 = svg.getScreenCTM().inverse();
  return [...svg.querySelectorAll('text')].map((t) => {
    const fs = parseFloat(t.getAttribute('font-size')), y = parseFloat(t.getAttribute('y')), w = t.getComputedTextLength();
    const cjk = /[一-鿿]/.test(t.textContent), top = y - (cjk ? 0.88 : 0.75) * fs, bot = y + (cjk ? 0.12 : 0.02) * fs;
    const m = m0.multiply(t.getScreenCTM());
    const far = Math.max(...[[60 - w / 2, top], [60 + w / 2, top], [60 - w / 2, bot], [60 + w / 2, bot]].map(([x, yy]) => { const p = new DOMPoint(x, yy).matrixTransform(m); return Math.hypot(p.x - 60, p.y - 60); }));
    return { text: t.textContent, far, inner };
  });
}).catch(() => []);
ok(stampFit.length === 2 && stampFit.every((s) => s.far <= s.inner), `过关章里的字都在里圈以内，不压线（${stampFit.map((s) => `${s.text} 离圆心 ${s.far.toFixed(1)}`).join('，')}，里圈内沿 ${(45 - 0.9).toFixed(1)}）`);
ok((await anims(M.F, '.mo-burst i')).length === 8 && (await anims(M.F, '.mo-burst i'))[0] === 'moBit', '盖章时溅出 8 片碎纸，章边一圈波纹');
await M.shot('11-pass-motion.png');
await M.tapEl(await M.btn('下一关'));
ok((await M.title()).includes('倒垃圾'), '点“下一关”后，面板滑下去之前还停在这一关');
await M.settle();
ok((await M.title()).includes('同一把钥匙'), '面板滑下去以后才换到第 2 关');
await M.P.close();

// 系统设置了“减少动态效果”
const Q = await browser.newPage();
await Q.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await Q.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
Q.on('pageerror', (e) => errors.push(`减少动态效果 ${e}`));
await Q.goto(FILE, { waitUntil: 'load' });
await (await findFrame(Q)).evaluate(() => { try { localStorage.clear(); } catch (e) { /* 没有也没关系 */ } });
await Q.reload({ waitUntil: 'load' });
const QF = await findFrame(Q);
const QA = api(Q, QF, 390, 844);
const dur = await QF.$eval('.mo-float', (el) => parseFloat(getComputedStyle(el).animationDuration));
ok(dur <= 0.01, '减少动态效果时，动画都缩成一瞬间');
await QA.tap('开始', true);
await QA.tapBlock('some');
await QA.tapBlock('did');
await QA.tap('检查');
await QA.waitSheet();
await QA.tapEl(await QA.btn('再改改'));
ok(!(await QF.$('.is-closing')) && !(await QA.sheetOpen()), '减少动态效果时，点“再改改”面板直接关掉');
await Q.close();

// ======================= 6. 拖动时的样子 =======================
// 拖的时候积木一直跟着手指走，松手后才滑进空格；没落在空格上就滑回积木区。
// 能放的空格是灰色虚线，正对着的空格深一点；不用红色，空格不放大、不画光圈。
const Dg = await open(390, 844, { mobile: false });
await Dg.tap('开始', true);
const look = (sel) => Dg.F.$eval(sel, (el) => { const s = getComputedStyle(el); return { cls: el.className, shadow: s.boxShadow, transform: s.transform, border: s.borderTopColor, bstyle: s.borderTopStyle, bg: s.backgroundColor, color: s.color, outline: s.outlineStyle, ocolor: s.outlineColor, opacity: s.opacity }; });
const reddish = (rgb) => { const m = String(rgb).match(/[\d.]+/g); if (!m) return false; const [r, , b] = m.map(Number); return r - b > 20; };
const ghostNow = () => Dg.F.$eval('.jz-ghost', (el) => ({ cls: el.className, r: el.getBoundingClientRect().toJSON(), tr: el.style.transition })).catch(() => null);
const away = await Dg.center(await Dg.F.$('[data-jz] h1')); // 关卡标题：离句子远，不会落进空格
const press = async (p) => { await Dg.P.mouse.move(p.x, p.y); await Dg.P.mouse.down(); await Dg.P.mouse.move(p.x + 10, p.y - 120, { steps: 6 }); await wait(200); };

// 拖进空着的空格
let from = await Dg.center(await Dg.block('did'));
await press(from);
let s1 = await look('[data-slot="1"]');
ok(/is-live/.test(s1.cls) && s1.bstyle === 'dashed' && !reddish(s1.border) && !reddish(s1.bg) && !reddish(s1.color), '拖动时，能放的空格是灰色虚线，不是红色');
const sb = await (await Dg.slot(1)).boundingBox();
const aimAt = { x: sb.x + sb.width / 2 + 20, y: sb.y + sb.height / 2 + 6 }; // 手指在空格里，但不在正中
await Dg.P.mouse.move(aimAt.x, aimAt.y, { steps: 8 });
await wait(200);
let gh = await ghostNow();
const gc = gh && { x: gh.r.x + gh.r.width / 2, y: gh.r.y + gh.r.height / 2 };
ok(gh && /is-lift/.test(gh.cls) && Math.abs(gc.x - aimAt.x) < 3 && Math.abs(gc.y - aimAt.y) < 3, '拖到空格上时，积木还在手指下面，不会自己吸进空格');
s1 = await look('[data-slot="1"]');
ok(/is-over/.test(s1.cls) && s1.bstyle === 'dashed' && s1.shadow === 'none' && s1.transform === 'none' && !reddish(s1.border), '正对着的空格虚线深一点，不放大、不画光圈');
await Dg.P.mouse.up();
await wait(30);
gh = await ghostNow();
ok(gh && /transform 0\.17s/.test(gh.tr) && !/is-lift/.test(gh.cls) && (await Dg.slotText(1)) !== '倒过垃圾', '松手后积木才滑进空格');
await Dg.settle();
await wait(100);
ok((await Dg.slotText(1)) === '倒过垃圾' && !(await Dg.F.$('.jz-ghost')), '滑到以后放好');

// 拖到已经有积木的空格上
await press(await Dg.center(await Dg.block('didnt')));
const chipLive = await look('[data-slot="1"] button');
ok(chipLive.outline === 'dashed' && !reddish(chipLive.ocolor), '已经有积木的空格，积木外面是一圈灰色虚线');
const to = await Dg.center(await Dg.slot(1));
await Dg.P.mouse.move(to.x, to.y, { steps: 8 });
await wait(250);
const chipOver = await look('[data-slot="1"] button');
const slotOver = await look('[data-slot="1"]');
ok(Number(chipOver.opacity) < 0.5 && slotOver.shadow === 'none' && slotOver.transform === 'none' && slotOver.bstyle !== 'solid', '正对着有积木的空格时，原来的积木变淡，空格不放大、不画框');
await Dg.P.mouse.up();
await Dg.settle();
await wait(100);
ok((await Dg.slotText(1)) === '没倒过垃圾', '松手后换成新拖进来的积木');

// 没落在空格上：滑回积木区
await press(await Dg.center(await Dg.block('did')));
await Dg.P.mouse.move(away.x, away.y, { steps: 8 });
await wait(120);
await Dg.P.mouse.up();
await wait(30);
gh = await ghostNow();
ok(gh && /transform 0\.17s/.test(gh.tr), '没落在空格上，积木滑回积木区');
await Dg.settle();
await wait(100);
ok(!(await Dg.F.$('.jz-ghost')) && !/is-used/.test(await Dg.F.$eval('[data-block="did"]', (el) => el.className)) && (await Dg.slotText(1)) === '没倒过垃圾', '滑回去以后，积木区和句子都和原来一样');

// 手指在空格边上，积木大半压在空格上：松手也放得进去
const bb = await (await Dg.block('did')).boundingBox();
const sb2 = await (await Dg.slot(1)).boundingBox();
const grab = { x: bb.x + 6, y: bb.y + bb.height / 2 };
await Dg.P.mouse.move(grab.x, grab.y);
await Dg.P.mouse.down();
await Dg.P.mouse.move(grab.x + 10, grab.y - 100, { steps: 5 });
await Dg.P.mouse.move(sb2.x - 3, sb2.y + sb2.height / 2, { steps: 8 });
await wait(200);
const aimed = /is-over/.test((await look('[data-slot="1"]')).cls);
await Dg.P.mouse.up();
await Dg.settle();
await wait(100);
ok(aimed && (await Dg.slotText(1)) === '倒过垃圾', '手指在空格边上、积木大半压在空格上，松手也能放进去');

// 把句子里的积木拖出去：滑回积木区，空格先空出来
await press(await Dg.center(await Dg.chip(1)));
await Dg.P.mouse.move(away.x, away.y, { steps: 8 });
await wait(120);
await Dg.P.mouse.up();
await wait(30);
gh = await ghostNow();
const emptied = /is-empty/.test((await look('[data-slot="1"]')).cls);
ok(gh && /transform 0\.17s/.test(gh.tr) && emptied, '把句子里的积木拖出去，它滑回积木区，空格先空出来');
await Dg.settle();
await wait(100);
ok(!(await Dg.chip(1)) && !/is-used/.test(await Dg.F.$eval('[data-block="did"]', (el) => el.className)), '滑回去以后，积木回到积木区');
await Dg.P.close();

// ======================= 7. 换下来的积木滑回去 =======================
// 新积木落进有积木的空格时，原来那块滑回积木区（两块互换时滑到另一个空格）；点句子里的积木取下来时也一样
const Kn = await open(390, 844, { mobile: false });
await Kn.tap('开始', true);
const knockNow = async () => {
  for (let i = 0; i < 30; i++) {
    const k = await Kn.F.evaluate(() => { const el = document.querySelector('.mo-knock'); return el ? { text: el.textContent, anim: getComputedStyle(el).animationName, cls: el.className } : null; });
    if (k) return k;
    await wait(20);
  }
  return null;
};
// 动画开头和结尾，弹回去的积木在哪（暂停动画量一下再接着播）
const knockEnds = () => Kn.F.evaluate(() => {
  const el = document.querySelector('.mo-knock'), a = el && el.getAnimations()[0];
  if (!a) return null;
  const mid = () => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
  const t = a.currentTime, total = a.effect.getComputedTiming().duration;
  a.pause(); a.currentTime = 0; const s = mid(); a.currentTime = total - 1; const e = mid(); a.currentTime = t; a.play();
  return { s, e };
});
const midOf = (b) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
const near = (p, q) => p && q && Math.abs(p.x - q.x) < 3 && Math.abs(p.y - q.y) < 3;

// 点一下换积木
await Kn.tapBlock('did');
const oldChip = midOf(await (await Kn.chip(1)).boundingBox());
const didHome = midOf(await (await Kn.block('did')).boundingBox());
await Kn.tapEl(await Kn.block('didnt'));
let kn = await knockNow();
const ends = await knockEnds();
const holds = /is-used/.test(await Kn.F.$eval('[data-block="did"]', (el) => el.className));
ok(kn && kn.text === '倒过垃圾' && /^moKnock/.test(kn.anim) && holds, '点积木换掉句子里的积木时，原来那块滑回积木区，积木区里给它留着位置');
ok(ends && near(ends.s, oldChip) && near(ends.e, didHome), '它从原来的空格出发，正好滑回积木区里自己的位置');
await Kn.settle();
await wait(100);
ok(!(await Kn.F.$('.jz-bump')) && !/is-used/.test(await Kn.F.$eval('[data-block="did"]', (el) => el.className)) && (await Kn.slotText(1)) === '没倒过垃圾', '落定以后积木区里的它又能用，句子里是新积木');

// 拖积木换掉句子里的积木
const dFrom = await Kn.center(await Kn.block('did'));
const dTo = await Kn.center(await Kn.slot(1));
await Kn.P.mouse.move(dFrom.x, dFrom.y);
await Kn.P.mouse.down();
await Kn.P.mouse.move(dTo.x, dTo.y, { steps: 10 });
await wait(80);
await Kn.P.mouse.up();
kn = await knockNow();
ok(kn && kn.text === '没倒过垃圾', '拖积木换掉句子里的积木时，原来那块也滑回积木区');
await Kn.settle();
await wait(100);

// 点句子里的积木取下来
await Kn.tapEl(await Kn.chip(1));
kn = await knockNow();
ok(kn && kn.text === '倒过垃圾' && !(await Kn.chip(1)), '点句子里的积木取下来时，它滑回积木区，空格马上空出来');
await Kn.settle();
await wait(100);
ok(!/is-used/.test(await Kn.F.$eval('[data-block="did"]', (el) => el.className)) && !(await Kn.F.$('.jz-bump')), '落定以后积木区里的它又能用');

// 两块互换：被换的那块弹到另一个空格（先过第 1 关）
await Kn.tapBlock('all');
await Kn.tapBlock('did');
await Kn.tap('检查');
await Kn.waitSheet();
await Kn.tap('下一关');
await Kn.tapBlock('dA');
await Kn.tapBlock('kE');
ok((await Kn.sentence()).includes('每一扇门，都有一把钥匙能打开它。'), '第 2 关先拼出先说门的句子');
const sFrom = await Kn.center(await Kn.chip(0));
const sTo = await Kn.center(await Kn.slot(1));
await Kn.P.mouse.move(sFrom.x, sFrom.y);
await Kn.P.mouse.down();
await Kn.P.mouse.move(sTo.x, sTo.y, { steps: 10 });
await wait(80);
await Kn.P.mouse.up();
kn = await knockNow();
const coming = await Kn.F.$eval('[data-slot="0"]', (el) => /is-coming/.test(el.className) && getComputedStyle(el.querySelector('button')).visibility === 'hidden').catch(() => false);
ok(kn && kn.text === '有一把钥匙' && coming, '两块互换时，被换的那块滑到另一个空格，落定前那里先空着');
await Kn.settle();
await wait(100);
ok((await Kn.sentence()).includes('有一把钥匙，每一扇门它都能打开。') && !(await Kn.F.$('.is-coming')), '落定以后两块换好了');
await Kn.P.close();

await browser.close();
const passed = checks.filter((c) => c[0]).length;
console.log(`\n${passed}/${checks.length} 项检查通过；提示 ${notes.length} 条；控制台错误 ${errors.length} 个`);
for (const e of errors.slice(0, 10)) console.log('  错误：' + e);
process.exit(passed === checks.length && errors.length === 0 ? 0 : 1);
