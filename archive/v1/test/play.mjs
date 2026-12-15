// 用无头 Chrome 把六关从头玩到尾：先故意答错，再答对，检查每一步的页面状态，顺便截图。
// 用法：npm i puppeteer-core，然后 CHROME=/path/to/chrome node test/play.mjs [html 文件，默认 jiaozhen.html]
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const FILE = 'file://' + resolve(process.argv[2] || new URL('../jiaozhen.html', import.meta.url).pathname);
const SHOTS = new URL('./shots/', import.meta.url).pathname;
mkdirSync(SHOTS, { recursive: true });
const errors = [];
const checks = [];
const ok = (cond, msg) => { checks.push([!!cond, msg]); if (!cond) console.error('✗ ' + msg); };

const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
await page.goto(FILE, { waitUntil: 'load' });

const text = (sel) => page.$eval(sel, (el) => el.innerText).catch(() => '');
const exists = async (sel) => !!(await page.$(sel));
const click = async (sel) => { await page.click(sel); };
const pick = async (slot, i) => {
  await click(`[data-act="tile"][data-slot="${slot}"]`);
  await click(`[data-act="opt"][data-slot="${slot}"][data-i="${i}"]`);
};
const shot = (name) => page.screenshot({ path: SHOTS + name, fullPage: true });

// 开始页
ok((await text('h1')).includes('较真'), '开始页显示标题');
await shot('01-start.png');
await page.type('#tester', 'T1');
await click('[data-act="start"]');

// 第 1 关：先选“存在一个人 x，x 倒过垃圾”
ok((await text('.level h2')).includes('倒垃圾'), '进入第 1 关');
ok(await page.$eval('[data-act="submit"]', (b) => b.disabled), '积木没填完时不能提交');
await pick(0, 1);
ok(await exists('[data-act="opt"][data-slot="1"]'), '选完第 1 块后自动打开第 2 块的选项');
await click('[data-act="opt"][data-slot="1"][data-i="0"]');
await click('[data-act="submit"]');
ok(await exists('.result.bad'), '第 1 关错误写法被较真抓到');
ok((await text('.result')).includes('抓到漏洞了'), '错误类型是“漏洞”');
ok((await text('.result')).includes('小红、小刚没倒过垃圾'), '原话的解释正确');
await shot('02-l1-wrong.png');
await pick(0, 0);
ok(await exists('.result.stale'), '改积木后旧结果标为“上一次提交”');
await click('[data-act="submit"]');
ok(await exists('.result.ok .seal'), '第 1 关正确写法盖章');
ok((await text('.result.ok')).includes('全部 8 个可能的世界'), '说明核对了 8 个世界');
await shot('03-l1-ok.png');
await click('[data-act="next"]');

// 第 2 关：门在前、钥匙在后（常见错误），交两次后要提示，再调换顺序
ok((await text('.level h2')).includes('万能钥匙'), '进入第 2 关');
await pick(1, 0);
await click('[data-act="opt"][data-slot="0"][data-i="0"]');
await click('[data-act="submit"]');
ok((await text('.result')).includes('没有哪一把钥匙能打开全部三扇门'), '第 2 关反例：没有万能钥匙');
ok((await page.$$('.result .cell.on')).length === 3, '反例世界是三把钥匙各开一扇门');
await shot('04-l2-wrong.png');
ok(!(await exists('[data-act="hint"]')), '错一次时还不给提示');
await click('[data-act="submit"]');
ok(await exists('[data-act="hint"]'), '错两次后出现提示按钮');
await click('[data-act="hint"]');
ok((await text('.hint')).includes('调换'), '提示指向调换顺序');
await click('[data-act="swap"]');
ok((await text('.sentence')).trim().startsWith('存在一把钥匙'), '调换后钥匙在前');
await click('[data-act="submit"]');
ok(await exists('.result.ok'), '第 2 关通过');
await click('[data-act="next"]');

// 第 3 关：不加条件（会被“给自己送礼物”的世界抓到），再改成“y 不是 x，并且”
ok((await text('.level h2')).includes('送礼物'), '进入第 3 关');
await pick(0, 0);
await click('[data-act="opt"][data-slot="1"][data-i="0"]');
await click('[data-act="opt"][data-slot="2"][data-i="2"]');
await click('[data-act="opt"][data-slot="3"][data-i="0"]');
await click('[data-act="submit"]');
ok((await text('.result')).includes('小明给小明送过礼物'), '第 3 关反例点出“给自己送礼物”');
ok(await exists('.result svg.arrows .edge.self'), '画出了给自己的箭头');
await shot('05-l3-wrong.png');
await pick(2, 0);
await click('[data-act="submit"]');
ok(await exists('.result.ok'), '第 3 关通过');
await click('[data-act="next"]');

// 第 4 关：“并且”太严，改成“如果……那么……”
ok((await text('.level h2')).includes('迟到罚款'), '进入第 4 关');
await pick(0, 0);
await click('[data-act="opt"][data-slot="1"][data-i="0"]');
await click('[data-act="opt"][data-slot="2"][data-i="1"]');
await click('[data-act="opt"][data-slot="3"][data-i="0"]');
await click('[data-act="submit"]');
ok((await text('.result')).includes('你写得太严了'), '第 4 关“并且”被判为太严');
await shot('06-l4-wrong.png');
await pick(2, 0);
ok((await text('.sentence')).includes('如果'), '选“那么”后句子里自动出现“如果”');
await click('[data-act="submit"]');
ok(await exists('.result.ok'), '第 4 关通过');
await click('[data-act="next"]');

// 第 5 关（找茬）：空世界两句都不成立；对角线世界抓到错
ok((await text('.level h2')).includes('找茬：钥匙'), '进入第 5 关');
await click('[data-act="judge"]');
ok((await text('.result')).includes('还没抓到我的错'), '空世界没抓到');
for (const b of [0, 4, 8]) await click(`[data-act="bit"][data-bit="${b}"]`);
ok(!(await exists('.result')), '改世界后清掉旧结果');
await click('[data-act="judge"]');
ok(await exists('.result.ok .seal'), '第 5 关抓到较真的错');
ok((await text('.result.ok')).includes('174 种能抓到'), '显示能抓到错的世界数');
await shot('07-l5-win.png');
await click('[data-act="next"]');

// 第 6 关（找茬）：周一地湿但没下雨
ok((await text('.level h2')).includes('找茬：下雨'), '进入第 6 关');
await click('[data-act="bit"][data-bit="3"]');
await click('[data-act="judge"]');
ok((await text('.result.ok')).includes('洒水车'), '第 6 关抓到“前后弄反”');
await shot('08-l6-win.png');
await click('[data-act="next"]');

// 结束页
ok((await text('.end h2')).includes('六关都走完了'), '进入结束页');
await click('[data-act="survey"][data-q="prefer"][data-v="找茬：搭世界抓错"]');
await click('[data-act="survey"][data-q="more"][data-v="愿意"]');
await page.type('#note', '第 3 关想了很久');
await click('[data-act="copy"]');
await new Promise((r) => setTimeout(r, 300));
const status = await text('#copy-status');
ok(status.length > 0, '复制按钮有反馈：' + status);
const copied = await page.$eval('#copybox', (t) => t.value);
ok(copied.includes('试玩者：T1') && copied.includes('第2关 万能钥匙（立约）：通过｜提交 3 次') && copied.includes('∀ d, ∃ k, Opens k d ✗'), '复制的结果文字完整');
ok(copied.includes('卡住或有意思的地方：第 3 关想了很久'), '结果里带上了试玩者的话');
await shot('09-end.png');

// 刷新后记录还在；清空需要点两次
await page.reload({ waitUntil: 'load' });
ok((await text('.end h2')).includes('六关都走完了'), '刷新后停在结束页，记录还在');
await click('[data-act="restart"]');
ok((await text('[data-act="restart"]')).includes('再点一次'), '清空要点第二次确认');
await click('[data-act="restart"]');
ok((await text('h1')).includes('较真') && (await page.$$('.dot.done')).length === 0, '换下一位试玩者后从头开始');

// 桌面宽度看一眼第 3 关“如果……那么……”的反例
await page.setViewport({ width: 1280, height: 900 });
await click('[data-act="start"]');
await click('[data-act="skip"]');
await click('[data-act="skip"]');
await pick(0, 0);
await click('[data-act="opt"][data-slot="1"][data-i="0"]');
await click('[data-act="opt"][data-slot="2"][data-i="1"]');
await click('[data-act="opt"][data-slot="3"][data-i="0"]');
await click('[data-act="lean"]');
await click('[data-act="submit"]');
ok((await text('.result')).includes('就算成立'), '“如果……那么……”的反例点明“条件不成立就算成立”');
await shot('10-desktop-l3.png');

await browser.close();
const failed = checks.filter(([c]) => !c);
console.log(`检查 ${checks.length} 项，失败 ${failed.length} 项；控制台错误 ${errors.length} 条`);
for (const e of errors) console.log('控制台错误：' + e);
process.exit(failed.length || errors.length ? 1 : 0);
