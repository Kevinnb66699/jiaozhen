// 用无头 Chrome 把第 2 版二十关从头玩到尾：鼠标拖、手指拖、点一下、键盘都试一遍，先答错再答对，检查页面状态并截图。
// 用法：npm i puppeteer-core，然后 CHROME=/path/to/chrome node test/play.mjs [html 文件，默认 dist/jiaozhen-v2.html]
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const FILE = pathToFileURL(resolve(process.argv[2] || fileURLToPath(new URL('../dist/jiaozhen-v2.html', import.meta.url)))).href;
const SHOTS = fileURLToPath(new URL('./shots/', import.meta.url));
mkdirSync(SHOTS, { recursive: true });
const errors = [];
const checks = [];
const ok = (cond, msg) => { checks.push([!!cond, msg]); if (!cond) console.error('✗ ' + msg); };

const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(FILE, { waitUntil: 'load' });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'load' });

const text = (sel) => page.$eval(sel, (el) => el.innerText).catch(() => '');
const count = (sel) => page.$$eval(sel, (els) => els.length);
const click = (sel) => page.click(sel);
const shot = async (name) => { await new Promise((r) => setTimeout(r, 450)); await page.screenshot({ path: SHOTS + name, fullPage: false }); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function center(sel) {
  await page.$eval(sel, (el) => el.scrollIntoView({ block: 'nearest' }));
  return page.$eval(sel, (el) => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
}
const slotHas = (slot) => page.$eval(`.slot[data-slot="${slot}"]`, (el) => { const b = el.querySelector('[data-block]'); return b ? b.dataset.block : null; });
const sentence = () => page.$eval('.sentence', (el) => el.getAttribute('aria-label'));
async function mouseDrag(fromSel, toSel, probe) {
  const a = await center(fromSel);
  const b = await center(toSel);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(a.x + ((b.x - a.x) * i) / 8, a.y + ((b.y - a.y) * i) / 8);
  if (probe) await probe();
  await page.mouse.up();
  await wait(30);
}
async function touchDrag(fromSel, toSel) {
  const a = await center(fromSel);
  const b = await center(toSel);
  await page.touchscreen.touchStart(a.x, a.y);
  for (let i = 1; i <= 8; i++) await page.touchscreen.touchMove(a.x + ((b.x - a.x) * i) / 8, a.y + ((b.y - a.y) * i) / 8);
  await page.touchscreen.touchEnd();
  await wait(30);
}
const bank = (id) => `.bank [data-block="${id}"]`;
const inSlot = (slot) => `.slot[data-slot="${slot}"] [data-block]`;
const slot = (s) => `.slot[data-slot="${s}"]`;

// ---------- 开始页 ----------
ok((await text('h1')).includes('较真'), '开始页显示标题');
ok((await text('.start')).includes('游戏里的每个判定，都是它事先算好、检查过的'), '开始页介绍 Lean');
await shot('01-start.png');
await click('[data-act="host"]');
ok((await text('.modal')).includes('主持人不讲解'), '主持人须知能打开');
await click('.modal [data-act="close-modal"]');
ok((await count('.modal')) === 0, '主持人须知能关上');
await click('[data-act="start"]');

// ---------- 第 1 关：鼠标拖动、互换 ----------
ok((await text('.lv-head')).includes('倒垃圾'), '进入第 1 关');
ok(await page.$eval('[data-act="check"]', (b) => b.disabled), '没拼完时不能检查');
await mouseDrag(bank('some'), slot('who'));
ok((await slotHas('who')) === 'some', '鼠标把“有人”拖进了第一个空');
ok((await count('.bank .blk.ghost')) === 1, '积木区留下淡淡的空位');
await click(bank('did'));
ok((await slotHas('what')) === 'did', '点一下“倒过垃圾”自己飞进空格');
ok((await sentence()).includes('有人倒过垃圾。'), '句子读出来是“有人倒过垃圾。”');
await click('[data-act="check"]');
ok((await text('.sheet h3')).includes('较真：这句太松了！'), '第 1 关错答：较真说太松');
ok((await text('.sheet .sit-text')).includes('小明倒过垃圾，小红和小刚没倒过。'), '第 1 关反例情况的说明');
ok((await count('.sheet .person.hl')) === 2, '反例里高亮了没倒垃圾的两个人');
ok((await text('.sheet .verdicts')).includes('✗ 不成立') && (await text('.sheet .verdicts')).includes('✓ 成立'), '反驳面板用“成立 / 不成立”');
ok((await text('.sheet .summary')).includes('原话不成立，你的句子却成立') && (await text('.sheet .summary')).includes('收紧'), '太松的说明是新写法');
await shot('02-l1-wrong.png');
await click('.sheet [data-act="close-sheet"]');
ok((await count('.sheet')) === 0, '“再改改”关掉面板');
ok((await slotHas('who')) === 'some', '关掉面板后句子还在');
await mouseDrag(bank('all'), slot('who'));
ok((await slotHas('who')) === 'all', '拖到有积木的空格上会换掉');
ok((await count(bank('some'))) === 1, '被换下的积木回到积木区');
await click('[data-act="check"]');
ok((await text('.sheet h3')).includes('说准了！'), '第 1 关答对');
ok((await text('.sheet')).includes('一共 2×2×2 = 8 种情况') && (await text('.sheet')).includes('要么都成立，要么都不成立'), '通过面板写了情况总数和新说法');
await click('.sheet details summary');
ok((await text('.sheet details code')).includes('∀ x, Trash x'), 'Lean 写法能展开');
await shot('03-l1-pass.png');
await click('.sheet [data-act="next"]');

// ---------- 第 2 关：键盘、拼不成的组合、拖动中的高亮、空格之间换位置 ----------
ok((await text('.lv-head')).includes('同一把钥匙'), '进入第 2 关');
await page.focus(bank('kE'));
await page.keyboard.press('Enter');
ok((await slotHas('a')) === 'kE', '键盘回车也能放积木');
await click(bank('kA'));
ok((await slotHas('b')) === 'kA', '第二块放进第二个空');
ok((await text('.msg')).includes('要一块说钥匙、一块说门'), '两块都说钥匙时提示拼不成');
ok(await page.$eval('[data-act="check"]', (b) => b.disabled), '拼不成时不能检查');
await click(inSlot('b'));
ok((await slotHas('b')) === null, '点一下句子里的积木就取下来');
let probe = {};
await mouseDrag(inSlot('a'), slot('b'), async () => {
  probe = await page.evaluate(() => ({ can: document.querySelectorAll('.slot.can').length, over: document.querySelectorAll('.slot.over').length, flying: document.querySelectorAll('.blk.flying').length }));
  await shot('04a-l2-dragging.png');
});
ok(probe.can === 2 && probe.over === 1 && probe.flying === 1, `拖动时能放的空格高亮、手下的空格放大、积木跟着走（${JSON.stringify(probe)}）`);
ok((await slotHas('a')) === null && (await slotHas('b')) === 'kE', '把积木从一个空拖到另一个空');
await click(bank('dA'));
ok((await sentence()).includes('每一扇门，都有一把钥匙能打开它。'), '先说门的句子连接字正确');
await click('[data-act="check"]');
ok((await text('.sheet h3')).includes('太松'), '先说门：较真说太松');
ok((await count('.sheet .cell.on')) === 3, '反例是三把钥匙各开一扇门');
ok((await text('.sheet .sit-text')).includes('钥匙 A 能开 1 号门；钥匙 B 能开 2 号门；钥匙 C 能开 3 号门。'), '第 2 关反例说明');
await shot('04-l2-wrong.png');
await click('.sheet [data-act="close-sheet"]');
await mouseDrag(inSlot('b'), slot('a'));
ok((await slotHas('a')) === 'kE' && (await slotHas('b')) === 'dA', '两块积木在空格之间互换');
ok((await sentence()).includes('有一把钥匙，每一扇门它都能打开。'), '换位后句子正确');
await mouseDrag(inSlot('b'), '.lv-head');
ok((await slotHas('b')) === null, '把积木拖出句子就取下来');
await click(bank('dA'));
await click('[data-act="check"]');
ok((await text('.sheet h3')).includes('说准了！'), '第 2 关答对');
await click('.sheet [data-act="next"]');

// ---------- 第 3 关：手指拖动 ----------
ok((await text('.lv-head')).includes('送礼物'), '进入第 3 关');
await touchDrag(bank('all'), slot('who'));
ok((await slotHas('who')) === 'all', '手指把积木拖进空格');
await touchDrag(bank('every'), slot('whom'));
ok((await slotHas('whom')) === 'every', '手指拖第二块');
await click('[data-act="check"]');
ok((await text('.sheet h3')).includes('太严'), '“给其他每一个人”：较真说太严');
ok((await text('.sheet .summary')).includes('原话成立，你的句子却不成立') && (await text('.sheet .summary')).includes('放宽'), '太严的说明是新写法');
ok((await count('.sheet .node.hl')) === 2, '反例里高亮了小明和小刚（小明没给小刚送）');
ok((await count('.sheet .edge')) === 3, '反例画了三支送礼箭头');
await shot('05-l3-wrong.png');
await click('.sheet [data-act="close-sheet"]');
await touchDrag(bank('other'), slot('whom'));
ok((await slotHas('whom')) === 'other', '手指拖到有积木的空格上会换掉');
await click('[data-act="check"]');
ok((await text('.sheet h3')).includes('说准了！'), '第 3 关答对');
await click('.sheet [data-act="next"]');

// ---------- 第 4 关：提示、连续答错后出现跳过 ----------
ok((await text('.lv-head')).includes('迟到罚款'), '进入第 4 关');
await shot('06a-l4-level.png');
await click('[data-act="hint"]');
await click('[data-act="hint"]');
ok((await count('.hints li')) === 2, '两条提示都出来了');
ok(await page.$eval('[data-act="hint"]', (b) => b.disabled), '提示用完后按钮变灰');
await click(bank('paidAll'));
await click(bank('late'));
ok((await sentence()).includes('每个交了罚款的人都迟到了。'), '句子里自动加了“都”');
await click('[data-act="check"]');
ok((await text('.sheet h3')).includes('太松'), '说反了：较真说太松');
ok((await text('.sheet .verdicts')).includes('小红迟到了，却没交罚款。'), '原因点名小红');
ok((await count('.sheet .person.hl')) === 1, '反例里高亮了小红');
await shot('06-l4-wrong.png');
await click('.sheet [data-act="close-sheet"]');
await click(bank('all'));
await click('[data-act="check"]');
ok((await text('.sheet h3')).includes('太严'), '“每个人都迟到了”：太严');
await click('.sheet [data-act="close-sheet"]');
ok((await count('[data-act="skip"]')) === 0, '错两次还不出现跳过');
await click(bank('lateEx'));
await click('[data-act="check"]');
await click('.sheet [data-act="close-sheet"]');
ok((await count('[data-act="skip"]')) === 1, '错三次后出现“跳过这一关”');
await click(bank('lateAll'));
await click(bank('paid'));
ok((await sentence()).includes('每个迟到的人都交了罚款。'), '第 4 关正确的句子');
await click('[data-act="check"]');
ok((await text('.sheet h3')).includes('说准了！'), '第 4 关答对');
await click('.sheet [data-act="next"]');

// ---------- 第 5–8 关（2026-12-13 加的）：每关先答一次最常见的错，再答对 ----------
async function twoTries(n, name, wrong, kind, why, right) {
  ok((await text('.lv-head')).includes(name), `进入第 ${n} 关`);
  for (const id of wrong) await click(bank(id));
  await click('[data-act="check"]');
  ok((await text('.sheet h3')).includes(kind) && (await text('.sheet .verdicts')).includes(why), `第 ${n} 关错答：${kind}，原因里有“${why}”`);
  await click('.sheet [data-act="close-sheet"]');
  await click('[data-act="clear"]');
  for (const id of right) await click(bank(id));
  await click('[data-act="check"]');
  ok((await text('.sheet h3')).includes('说准了！'), `第 ${n} 关答对`);
  await click('.sheet [data-act="next"]');
}
await twoTries(5, '谁交了罚款', ['lateAll', 'paid'], '太松', '小红交了罚款，却没迟到。', ['paidAll', 'late']);
await twoTries(6, '没用的钥匙', ['dA', 'kE'], '太松', '钥匙 C 一扇门都打不开。', ['kA', 'dE']);
ok((await text('.lv-head')).includes('下雨天'), '进入第 7 关');
await shot('06b-l7-rain-build.png');
await click(bank('noRainD'));
await click(bank('rained'));
ok((await text('.msg, .sentence-msg, .lv')).includes('要一块说下没下雨、一块说地上湿不湿，才能拼成一句话。'), '第 7 关：两块都说下雨时提示拼不成');
await click('[data-act="clear"]');
await twoTries(7, '下雨天', ['wetD', 'rained'], '太严', '周二地上是湿的，可那天没下雨。', ['dryD', 'noRain']);
await twoTries(8, '有来有往', ['got', 'gaveW'], '太松', '小刚送给小明的礼物，没有回礼。', ['got', 'back']);

// ---------- 第 9 关：挑错，点格子 ----------
ok((await text('.lv-head')).includes('钥匙'), '进入第 9 关');
ok((await text('.say')).includes('有一把钥匙，每一扇门它都能打开。'), '较真说出它的理解');
for (const d of [0, 1, 2]) await click(`[data-act="cell"][data-k="0"][data-d="${d}"]`);
ok((await count('.board .cell.on')) === 3, '点了三个格子');
await click('[data-act="judge"]');
ok((await text('.sheet h3')).includes('还没抓到我'), '钥匙 A 开全部门：没抓到');
ok((await text('.sheet .summary')).includes('两句话都成立，看不出区别'), '说明两句都成立');
await click('.sheet [data-act="close-sheet"]');
await click('[data-act="reset-board"]');
ok((await count('.board .cell.on')) === 0, '清空格子');
for (const k of [0, 1, 2]) await click(`[data-act="cell"][data-k="${k}"][data-d="${k}"]`);
await click('[data-act="judge"]');
ok((await text('.sheet h3')).includes('抓到了！'), '三把钥匙各开一扇：抓到了');
ok((await text('.sheet .fix')).includes('每一扇门，都有一把钥匙能打开它。'), '给出正确的说法');
await shot('07-l5-win.png');
await click('.sheet [data-act="next"]');

// ---------- 第 10 关：挑错，开关 ----------
ok((await text('.lv-head')).includes('下雨'), '进入第 10 关');
await click('[data-act="fact"][data-key="wet"][data-i="0"]');
await shot('08-l6-board.png');
await click('[data-act="judge"]');
ok((await text('.sheet h3')).includes('抓到了！'), '周一没下雨地上湿：抓到了');
ok((await text('.sheet')).includes('洒水车'), '解释里提到洒水车');
ok((await count('.sheet .day.hl')) === 1, '高亮了周一');
await click('.sheet [data-act="next"]');

// ---------- 第 11–20 关（第二章，2026-12-14 加的）：说准它先错一次再对；挑错先摆一种没抓到的情况，再抓到 ----------
const fact = (key, i) => `[data-act="fact"][data-key="${key}"][data-i="${i}"]`;
const gift = (x, y) => `[data-act="gift"][data-x="${x}"][data-y="${y}"]`;
const cell = (k, d) => `[data-act="cell"][data-k="${k}"][data-d="${d}"]`;
async function huntTwice(n, name, says, miss, win, fix, shotName) {
  ok((await text('.lv-head')).includes(name), `进入第 ${n} 关`);
  ok((await text('.say')).includes(says), `第 ${n} 关较真说出它的理解`);
  for (const sel of miss) await click(sel);
  await click('[data-act="judge"]');
  ok((await text('.sheet h3')).includes('还没抓到我') && (await text('.sheet .summary')).includes('两句话都成立'), `第 ${n} 关先摆一种两句都成立的情况：没抓到`);
  await click('.sheet [data-act="close-sheet"]');
  for (const sel of win) await click(sel);
  await click('[data-act="judge"]');
  ok((await text('.sheet h3')).includes('抓到了！') && (await text('.sheet .fix')).includes(fix), `第 ${n} 关抓到了，并给出正确的说法`);
  ok((await count('.sheet .hl')) > 0, `第 ${n} 关的结果里高亮了出问题的地方`);
  if (shotName) await shot(shotName);
  await click('.sheet [data-act="next"]');
}
ok((await count('.dots .dot')) === 10 && (await text('.dots .dot.cur')).includes('11'), '第 11 关的顶栏只画第二章的十关');
await shot('08a-l11-build.png');
await twoTries(11, '不是每个人', ['all', 'didnt'], '太严', '小明倒过垃圾。', ['some', 'didnt']);
await twoTries(12, '漏网之鱼', ['lateAll', 'unpaid'], '太严', '小明迟到了，却交了罚款。', ['lateEx', 'unpaid']);
await huntTwice(13, '也有人', '有人迟到了，也交了罚款。', [fact('late', 0), fact('paid', 0)], [fact('paid', 0), fact('paid', 1)],
  '有人迟到了，也有人交了罚款，但不一定是同一个人。', '08b-l13-win.png');
await twoTries(14, '不止一个', ['exactly2', 'did'], '太严', '是三个人，不是正好两个。', ['atLeast2', 'did']);
await huntTwice(15, '最多一个', '正好有一个人没倒过垃圾。', [fact('trash', 0), fact('trash', 1)], [fact('trash', 2)],
  '没倒过垃圾的，要么一个都没有，要么只有一个人。');
await huntTwice(16, '正好一扇', '每把钥匙，都至少能开一扇门。', [cell(0, 0), cell(1, 1), cell(2, 2)], [cell(0, 1)],
  '每把钥匙都能开一扇门，而且只能开这一扇。');
await twoTries(17, '打不开的门', ['dA', 'kE', 'cannot'], '太松', '1 号门，钥匙 B 打不开', ['dE', 'kA', 'cannot']);
ok((await text('.lv-head')).includes('收礼物'), '进入第 18 关');
await shot('08c-l18-board.png');
await huntTwice(18, '收礼物', '每个人都给别人送过礼物。', [gift(0, 1), gift(1, 2), gift(2, 0)], [gift(0, 2), gift(1, 2), gift(1, 0), gift(2, 0)],
  '每个人，都有别人给他送过礼物。', '08d-l18-win.png');
await twoTries(19, '同一个人', ['every', 'toSome'], '太松', '没有谁收到过另外两个人的礼物。', ['one', 'fromAll']);
await huntTwice(20, '正好对上', '地上湿的日子，都下过雨。', [fact('rain', 0), fact('wet', 0)], [fact('wet', 0)],
  '下雨的日子地上都是湿的，地上湿的日子也都下过雨。');

// ---------- 结束页 ----------
ok((await text('.end h2')).includes('二十关都玩完了！'), '到达结束页');
await click('[data-act="survey"][data-q="prefer"][data-v="差不多"]');
await click('[data-act="survey"][data-q="more"][data-v="想"]');
await page.type('#note', '第二关想了一会儿');
await page.type('#tester', 'T1');
await click('[data-act="copy"]');
await page.waitForFunction(() => document.getElementById('copy-status').textContent.length > 0);
const out = await page.$eval('#copybox', (el) => el.value);
const expect = [
  '《较真》试玩原型 v2 结果', '试玩者：T1',
  '第1关 倒垃圾（说准它）：通过｜提交 2 次', '看过 Lean 写法：是', '有人倒过垃圾。✗太松；每个人都倒过垃圾。✓',
  '第2关 同一把钥匙（说准它）：通过｜提交 2 次', '每一扇门，都有一把钥匙能打开它。✗太松；有一把钥匙，每一扇门它都能打开。✓',
  '第3关 送礼物（说准它）：通过｜提交 2 次',
  '第4关 迟到罚款（说准它）：通过｜提交 4 次｜用时', '提示 2 次',
  '第5关 谁交了罚款（说准它）：通过｜提交 2 次', '每个迟到的人都交了罚款。✗太松；每个交了罚款的人都迟到了。✓',
  '第6关 没用的钥匙（说准它）：通过｜提交 2 次', '第7关 下雨天（说准它）：通过｜提交 2 次', '地上湿的日子，都下了雨。✗太严；地上干的日子，都没下雨。✓',
  '第8关 有来有往（说准它）：通过｜提交 2 次',
  '第9关 钥匙（挑错）：通过｜提交 2 次', '情况 7 ✗；情况 273 ✓',
  '第10关 下雨（挑错）：通过｜提交 1 次', '情况 8 ✓',
  '第11关 不是每个人（说准它）：通过｜提交 2 次', '每个人都没倒过垃圾。✗太严；有人没倒过垃圾。✓',
  '第12关 漏网之鱼（说准它）：通过｜提交 2 次', '每个迟到的人都没交罚款。✗太严；有个迟到的人没交罚款。✓',
  '第13关 也有人（挑错）：通过｜提交 2 次', '情况 9 ✗；情况 17 ✓',
  '第14关 不止一个（说准它）：通过｜提交 2 次', '正好两个人倒过垃圾。✗太严；至少两个人倒过垃圾。✓',
  '第15关 最多一个（挑错）：通过｜提交 2 次', '情况 3 ✗；情况 7 ✓',
  '第16关 正好一扇（挑错）：通过｜提交 2 次', '情况 273 ✗；情况 275 ✓',
  '第17关 打不开的门（说准它）：通过｜提交 2 次', '每一扇门，都有一把钥匙打不开它。✗太松；有一扇门，每一把钥匙都打不开它。✓',
  '第18关 收礼物（挑错）：通过｜提交 2 次', '情况 98 ✗；情况 14 ✓',
  '第19关 同一个人（说准它）：通过｜提交 2 次', '每个人都给别人送过礼物。✗太松；有一个人收到过其他每个人的礼物。✓',
  '第20关 正好对上（挑错）：通过｜提交 2 次', '情况 9 ✗；情况 1 ✓',
  '前 3 关：全部通过', '更喜欢哪种关：差不多', '再出 10 关还想玩吗：想', '卡住或有意思的地方：第二关想了一会儿',
];
for (const e of expect) ok(out.includes(e), `结果文字包含“${e}”`);
await shot('09-end.png');

// 刷新后记录还在；“换下一位试玩者”要点两次
await page.reload({ waitUntil: 'load' });
ok((await text('.end h2')).includes('二十关都玩完了！'), '刷新后还在结束页');
await click('[data-act="restart"]');
ok((await text('[data-act="restart"]')).includes('再点一次'), '清空前要确认');
await click('[data-act="restart"]');
ok((await text('h1')).includes('较真') && (await count('.dot.done')) === 0, '清空后回到开始页、进度归零');

// 电脑屏幕上看一眼
await page.setViewport({ width: 1280, height: 860, deviceScaleFactor: 1 });
await click('[data-act="start"]');
await click('[data-act="home"]');
await click('[data-act="start"]');
await click(bank('some'));
await click(bank('didnt'));
await click('[data-act="check"]');
await shot('10-desktop-wrong.png');

// 加关之前存下的记录（只有第一章十关，都过了）：刷新后从第 11 关接着玩，前十关不用重玩
await page.evaluate((ch2) => {
  const d = JSON.parse(localStorage.getItem('jiaozhen-proto-v2'));
  d.lv = d.lv.slice(0, 10);
  d.rec.startedAt = d.rec.startedAt || Date.now();
  for (const [id, R] of Object.entries(d.rec.levels)) {
    if (ch2.includes(id)) delete d.rec.levels[id];
    else Object.assign(R, { passed: true, skipped: false, attempts: 1, t0: 1, tEnd: 60001 });
  }
  localStorage.setItem('jiaozhen-proto-v2', JSON.stringify(d));
}, ['L11', 'L12', 'L13', 'L14', 'L15', 'L16', 'L17', 'L18', 'L19', 'L20']);
await page.reload({ waitUntil: 'load' });
ok((await text('[data-act="start"]')).includes('继续第 11 关'), '只有十关的旧记录：刷新后显示“继续第 11 关”');
await click('[data-act="start"]');
ok((await text('.lv-head')).includes('不是每个人'), '接着玩进入第 11 关');

console.log(`\n${checks.filter((c) => c[0]).length}/${checks.length} 项检查通过；控制台错误 ${errors.length} 个`);
if (errors.length) console.log(errors.join('\n'));
await browser.close();
process.exit(checks.every((c) => c[0]) && !errors.length ? 0 : 1);
