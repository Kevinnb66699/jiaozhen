// 用无头 Chrome 玩第三章样品（第 21–25 关，说服较真）：理由不对、这条不一定、理由不够、拖进去换掉、说服成功、看 Lean 证明，
// 再看几种屏幕尺寸下关卡页放不放得下、场景和第一格是不是一进关就看得见。只依赖模板里的标记和按钮上的字，和 test/play-design.mjs 一样。
// 用法：npm i puppeteer-core，然后 CHROME=/path/to/chrome node test/play-ch3.mjs dist/jiaozhen-ch3-sample.html [截图目录]
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

if (!process.argv[2]) { console.error('用法：node test/play-ch3.mjs <样品 html> [截图目录]'); process.exit(2); }
const FILE = pathToFileURL(resolve(process.argv[2])).href;
const SHOTS = resolve(process.argv[3] || fileURLToPath(new URL('./shots-ch3/', import.meta.url))) + '/';
mkdirSync(SHOTS, { recursive: true });

const checks = [];
const notes = [];
const errors = [];
const ok = (cond, msg) => { checks.push([!!cond, msg]); console.log((cond ? '✓ ' : '✗ ') + msg); };
const note = (msg) => { notes.push(msg); console.log('· ' + msg); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const squash = (s) => String(s || '').replace(/[\s\u200B]+/g, '');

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
// 用 ?s= 直接打开某一关（预览，不读写记录）
async function openAt(st, w = 390, h = 844) {
  const P = await browser.newPage();
  await P.setViewport({ width: w, height: h, deviceScaleFactor: 2, isMobile: w < 600, hasTouch: w < 600 });
  P.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(`${st} ${w}×${h} ${m.text()}`); });
  P.on('pageerror', (e) => errors.push(`${st} ${w}×${h} ${e}`));
  await P.goto(FILE + '?s=' + st, { waitUntil: 'load' });
  const A = api(P, await findFrame(P), w, h);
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
      return F.$$eval('[data-block]', (els) => els.filter((el) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1).map((el) => el.innerText));
    },
    // 关卡页：上半部分滚到哪了，场景、各个理由格、“所以……”有没有露在积木区上面
    async layout(scenePrefix) {
      await wait(450); // 放卡以后框会慢慢往上滚
      return F.evaluate((pre) => {
        const sq = (t) => (t || '').replace(/[\s\u200B]+/g, '');
        const sc = document.querySelector('.mo-level [style*="overflow-y: auto"]');
        const top = sc.getBoundingClientRect().top, bank = document.querySelector('[data-bank]').getBoundingClientRect().top;
        const shown = (el) => { const r = el.getBoundingClientRect(); return r.top >= top - 1 && r.bottom <= bank + 1; };
        const scene = pre ? [...sc.querySelectorAll('p')].find((p) => sq(p.innerText).startsWith(sq(pre))) : null;
        const slots = [0, 1, 2].map((i) => document.querySelector(`[data-slot="${i}"]`));
        const glue = slots[0].parentElement.querySelectorAll('.jz-glue');
        const cards = [...document.querySelectorAll('[data-block]')].map((el) => el.getBoundingClientRect());
        return { scrollTop: Math.round(sc.scrollTop), scene: scene ? shown(scene.closest('div')) : null, slots: slots.map(shown), suoyi: shown(glue[glue.length - 1]),
          cardH: Math.round(Math.max(...cards.map((r) => r.height))), cols: new Set(cards.map((r) => Math.round(r.left))).size,
          texts: [...document.querySelectorAll('[data-block]')].map((el) => sq(el.innerText)) };
      }, scenePrefix);
    },
    // 点一下积木：飞着的积木最后落在哪，和放好以后框里那张卡对不对得上
    async tapAndTrack(id) {
      await F.evaluate(() => {
        window.__fly = []; const t0 = performance.now();
        (function loop() {
          const g = document.querySelector('.jz-ghost:not(.jz-bump)');
          const sc = document.querySelector('.mo-level [style*="overflow-y: auto"]');
          // 记下飞的终点（transform 里的 translate 和宽高），不记某一帧的位置：机器忙时最后一帧不一定正好在终点
          if (g && g.offsetParent) {
            const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(g.style.transform), pr = g.offsetParent.getBoundingClientRect(), k = pr.width / g.offsetParent.offsetWidth || 1;
            if (m) window.__fly.push([pr.left + parseFloat(m[1]) * k, pr.top + parseFloat(m[2]) * k, parseFloat(g.style.width) * k, parseFloat(g.style.height) * k, sc ? sc.scrollTop : 0]);
          }
          if (performance.now() - t0 < 700) requestAnimationFrame(loop);
        })();
      });
      await A.tapBlock(id);
      await wait(400);
      return F.evaluate((id) => {
        const t = document.querySelector(`[data-block="${id}"]`).innerText.replace(/[\s\u200B]+/g, '');
        const chip = [...document.querySelectorAll('[data-slot] button')].find((b) => b.innerText.replace(/[\s\u200B]+/g, '') === t);
        const r = chip && chip.getBoundingClientRect();
        // 放好以后框会往上滚（露出下一格），把滚掉的距离加回去，比的是落下那一刻的位置
        const sc = document.querySelector('.mo-level [style*="overflow-y: auto"]'), f = window.__fly[window.__fly.length - 1];
        const dy = f && sc ? sc.scrollTop - f[4] : 0;
        return { last: f ? f.slice(0, 4) : null, chip: r ? [r.left, r.top + dy, r.width, r.height] : null };
      }, id);
    },
  };
  return A;
}


const ids = { c1: '礼堂里有367个人', c2: '一年最多有366天', c3: '一年有365天', c4: '一年有12个月', c5: '每个月最多有31天', c6: '每个月都有30天' };
const hlMonths = (A) => A.F.$$eval('.jz-sheet .jz-mon.is-hl', (els) => els.map((e) => e.innerText.replace(/\s+/g, '')));

// ======================= 1. 打开就是第 21 关 =======================
const G = await open(390, 844, { fresh: false });
const top = squash(await G.text('[data-jz]'));
ok(top.includes('第21关·说服它') && (await G.title()).includes('生日'), '打开样品就停在第 21 关“生日”（说服它）');
ok(top.includes('你说') && top.includes('“礼堂里一定有两人同一天生日。”'), '深色框写“你说”和要说服较真的话');
ok(top.includes('较真：「我不信。凭什么一定有？」'), '较真说它不信');
ok(top.includes('挑理由放进框里，说服较真。不用三格都填。'), '任务一行写清楚');
ok((await G.sentence()).startsWith('因为理由理由理由所以一定有两人同一天生日。'), '框里是“因为 [理由][理由][理由] 所以……”');
ok((await G.count('[data-block]')) === 6, '积木区有六张理由卡');
ok((await G.disabled('说服较真')) === true, '一张理由都没放时，“说服较真”是灰的');
ok((await G.overflowBlocks()).length === 0, '理由卡里的字没有撑出卡片');
const f0 = await G.fits('说服较真');
ok(f0.root && f0.button, '390×844 上关卡页和按钮都在窗口里');
const lay = await G.F.evaluate(() => {
  const r = (el) => el.getBoundingClientRect();
  const s = [0, 1, 2].map((i) => r(document.querySelector(`[data-slot="${i}"]`)));
  const glue = [...document.querySelectorAll('[data-slot="0"] ~ span, [data-slot="0"]')][0].parentElement.querySelectorAll('.jz-glue');
  const sc = document.querySelector('.mo-level [style*="overflow-y: auto"]');
  return { lefts: s.map((b) => Math.round(b.left)), widths: s.map((b) => Math.round(b.width)), tops: s.map((b) => Math.round(b.top)),
    yinwei: Math.round(r(glue[0]).top), suoyi: Math.round(r(glue[glue.length - 1]).top), scrolled: sc.scrollTop, room: sc.scrollHeight - sc.clientHeight };
});
ok(lay.lefts[0] === lay.lefts[1] && lay.lefts[1] === lay.lefts[2] && lay.widths[0] === lay.widths[2], `三个理由格左边对齐、一样宽（${lay.lefts.join('/')}，${lay.widths.join('/')}）`);
ok(Math.abs(lay.yinwei - lay.tops[0]) < 14 && lay.suoyi > lay.tops[2], '“因为”和第一格在同一行，“所以……”在最后一格下面');
ok(lay.room <= 0 && lay.scrolled === 0, `390×844 上关卡页不用滚动（多出 ${lay.room} 像素）`);
await G.shot('01-L21.png');

// ======================= 2. 理由不对：一年有 365 天 =======================
await G.tapBlock('c3');
ok((await G.slotText(0)) === ids.c3, '点一下“一年有 365 天”，放进第一格');
ok((await G.disabled('说服较真')) === false, '放了一张理由就能“说服较真”');
await G.tapBlock('c1');
ok((await G.slotText(1)) === ids.c1, '再点“礼堂里有 367 个人”，放进第二格');
await G.tap('说服较真');
await G.waitSheet();
let sh = squash(await G.sheet());
ok(sh.includes('这条不对！'), '较真说：这条不对！');
ok(sh.includes('你说：「因为一年有365天，礼堂里有367个人，所以礼堂里一定有两人同一天生日。」'), '面板里写出玩家的整句话');
ok(sh.includes('可是实际上：'), '理由不对时，情况图上面写“可是实际上”');
ok(JSON.stringify(await hlMonths(G)) === JSON.stringify(['2月29天']), '日历上标出 2 月 29 天');
ok((await G.count('.jz-sheet .jz-tag.is-hl')) === 1 && sh.includes('闰年366天'), '标出“闰年 366 天”');
ok(sh.includes('一年有365天✗不成立闰年有366天。'), '这条理由一行：不成立，闰年有 366 天');
ok(sh.includes('理由得是真的，较真才认。'), '告诉玩家理由得是真的');
ok(!(await G.has('想看看 Lean 里怎么写')), '没说服时不给看 Lean 证明');
await G.shot('02-false.png');
await G.tap('再改改');
ok(!(await G.sheetOpen()), '“再改改”关上面板');

// ======================= 3. 理由不够：367 个人 + 12 个月 =======================
await G.tapEl(await G.chip(0));
await wait(420); await G.settle();
ok((await G.slotText(0)) === '理由' && (await G.slotText(1)) === ids.c1, '点框里的“一年有 365 天”，它回到积木区');
ok(!(await G.F.$eval('[data-block="c3"]', (el) => el.className.includes('is-used'))), '积木区里“一年有 365 天”又能用了');
await G.tapBlock('c4');
ok((await G.slotText(0)) === ids.c4, '“一年有 12 个月”放进空着的第一格');
await G.tap('说服较真');
await G.waitSheet();
sh = squash(await G.sheet());
ok(sh.includes('理由还不够！'), '较真说：理由还不够！');
ok(sh.includes('你没说一年最多有几天，那就可能是这样：'), '理由不够时，情况图上面先说缺的是哪件事：没说一年最多有几天');
ok((await G.count('.jz-sheet .jz-mon')) === 12 && (await hlMonths(G)).length === 0, '日历画了十二个月，月份不标红');
ok(sh.includes('一年372天') && sh.includes('礼堂367人'), '写出这种情况：一年 372 天，礼堂 367 人');
ok((await G.F.$eval('.jz-sheet .jz-tag.is-hl', (el) => el.innerText)).replace(/\s+/g, '') === '一年372天', '标出“一年 372 天”');
ok(sh.includes('一年有12个月✓成立这里一年也是12个月。') && sh.includes('礼堂里有367个人✓成立这里正好367个人。'), '两条理由都写“成立”和原因');
ok(sh.includes('结论：礼堂里一定有两人同一天生日✗不成立367个人可以各占一天，谁也不撞。'), '结论写“不成立”和原因');
ok(sh.includes('你给的理由全都成立，结论却不成立'), '总结：理由都成立，结论却不成立');
await G.shot('03-short.png');
await G.tap('再改改');

// ======================= 4. 拖进去换掉：一年最多 366 天换下 12 个月 =======================
await G.drag(await G.block('c2'), await G.slot(0));
await wait(400); await G.settle();
ok((await G.slotText(0)) === ids.c2 && (await G.slotText(1)) === ids.c1, '把“一年最多有 366 天”拖到第一格，换下“一年有 12 个月”');
ok(!(await G.F.$eval('[data-block="c4"]', (el) => el.className.includes('is-used'))), '换下来的“一年有 12 个月”回到积木区');
ok(!(await G.F.$('.jz-ghost')), '拖完没有留下悬空的积木');
await G.tap('提示');
ok(squash(await G.text('[data-jz]')).includes('提示1：较真很较真'), '“提示”显示第一条提示');
await G.tap('说服较真');
await G.waitSheet();
sh = squash(await G.sheet());
ok(sh.includes('说服了！'), '说服了！');
ok(!!(await G.F.$('.jz-sheet .jz-stamp')), '盖上“Lean 检查通过”的章');
ok(sh.includes('「因为一年最多有366天，礼堂里有367个人，所以礼堂里一定有两人同一天生日。」'), '面板里写出玩家的整句话');
ok(sh.includes('这就是抽屉原理') && sh.includes('366的367次方种'), '较真讲证明：抽屉原理，排法试不完');
ok(sh.includes('好吧，人比日子多，总有两个人挤在同一天。我服了。'), '较真认输');
ok((await G.F.$eval('.jz-sheet', (el) => el.className)).includes('is-cmd'), '结果面板标着 is-cmd');
await G.shot('04-pass.png');
await G.tap('想看看 Lean 里怎么写');
const code = await G.F.$eval('.jz-sheet code', (el) => ({ t: el.innerText, ws: getComputedStyle(el).whiteSpace, w: el.scrollWidth, cw: el.clientWidth }));
ok(code.t.includes('theorem birthday (b : Nat → Nat)') && code.t.includes('php 366 b h'), 'Lean 证明里有 theorem birthday 和 php 366 b h');
ok(code.ws === 'pre' && code.t.split('\n').length === 7, `Lean 证明按原样分 7 行显示（${code.t.split('\n').length} 行）`);
ok(code.w <= code.cw + 1, 'Lean 证明不用左右滚动');
ok(squash(await G.sheet()).includes('php是抽屉原理'), '证明下面解释 php 是抽屉原理');
await G.shot('05-lean.png');

// ======================= 5. 三张：多一条真话也没关系 =======================
const G2 = await open(390, 844, { fresh: false });
for (const id of ['c1', 'c2', 'c5']) await G2.tapBlock(id);
ok((await G2.slotText(2)) === ids.c5, '三格都放上理由');
await G2.tap('说服较真');
await G2.waitSheet();
sh = squash(await G2.sheet());
ok(sh.includes('说服了！') && sh.includes('（“每个月最多有31天”这条没用上。多说一句真话没关系。）'), '多放一条成立的理由也算说服，较真说这条没用上');
await G2.tapBlock('c6').catch(() => {});
// 再试“每个月都有 30 天”：框满了时点一下，换掉第一格
const G3 = await open(390, 844, { fresh: false });
for (const id of ['c1', 'c4', 'c2']) await G3.tapBlock(id);
await G3.tapBlock('c6');
ok((await G3.slotText(0)) === ids.c6 && !(await G3.F.$eval('[data-block="c1"]', (el) => el.className.includes('is-used'))), '框满了再点一张，换掉第一格，被换的回到积木区');
await G3.tap('说服较真');
await G3.waitSheet();
sh = squash(await G3.sheet());
ok(sh.includes('这条不对！') && sh.includes('每个月都有30天✗不成立1月有31天，2月只有28或29天。'), '“每个月都有 30 天”不对：1 月有 31 天');
ok((await hlMonths(G3)).length === 8, '日历上标出不是 30 天的八个月');
await G3.shot('06-false30.png');

// ======================= 6. 预设画面 =======================
for (const [st, want] of [['L21-false', '这条不对！'], ['L21-short', '理由还不够！'], ['L21-pass', '说服了！']]) {
  const P = await browser.newPage();
  await P.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  P.on('pageerror', (e) => errors.push(`${st} ${e}`));
  await P.goto(FILE + '?s=' + st, { waitUntil: 'load' });
  const F = await findFrame(P);
  await wait(600);
  const t = await F.$eval('[role="dialog"][aria-label="结果"]', (el) => el.innerText).catch(() => '');
  ok(squash(t).includes(want), `?s=${st} 打开就是“${want}”的面板`);
  await P.close();
}
{
  const P = await browser.newPage();
  await P.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await P.goto(FILE + '?s=start', { waitUntil: 'load' });
  const F = await findFrame(P);
  ok((await F.$eval('[data-jz]', (el) => el.innerText)).includes('较真'), '?s=start 还是开始页');
  await P.close();
}

// ======================= 7. 几种屏幕 =======================
for (const [w, h, name] of [[375, 667, 'iPhone SE'], [360, 740, '安卓小屏'], [430, 932, 'iPhone Pro Max'], [1280, 800, '电脑']]) {
  const A = await open(w, h, { fresh: false, mobile: w < 600 });
  const f = await A.fits('说服较真');
  ok(f.root && f.button, `${name}（${w}×${h}）第 21 关完整显示`);
  const l0 = await A.layout();
  ok(l0.slots[0], `${name}：进关时第一个理由格没被积木区挡住（上半部分滚了 ${l0.scrollTop} 像素）`);
  await A.tapBlock('c1');
  await A.tapBlock('c2');
  const l2 = await A.layout();
  ok(l2.slots[2], `${name}：放了两张理由，第三格也露出来了`);
  await A.shot(`07-${w}x${h}.png`);
}

// ======================= 8. 第 22–25 关 =======================
// 每关：进关的样子；一张不对或不一定的理由；理由不够；说服了（看 Lean 证明）
const NEW = [
  { st: 'L22', name: '光荣榜', scene: '班规：迟到要交罚款', quote: '“小明这周一定没迟到。”', ai: '较真：「我不信。你又没看见他几点到的。」',
    cards: ['小明上了光荣榜', '交了罚款的人都迟到了', '没上光荣榜的都交了罚款', '迟到的人都交了罚款', '交了罚款就上不了光荣榜', '没迟到的人都上了光荣榜'],
    bad: [['h4', '这条不一定！', '说不定是这样：', '交了罚款的人都迟到了✗不成立小红交了罚款，可她没迟到。', '班规只说迟到要交罚款，没说别的事不罚。'],
      ['h6', '这条不一定！', '说不定是这样：', '没上光荣榜的都交了罚款✗不成立小红没上光荣榜，可她没交罚款。', '只是没上榜。']],
    short: [['h1', 'h2'], '要是光荣榜上没有小明：他迟到了，交了罚款，没上榜。', '结论：小明这周一定没迟到✗不成立小明迟到了。', '你没说小明上没上光荣榜，那就可能是这样：'],
    win: [['h3'], null], thm: 'theorem honor', proof: '要是小明迟到了，按班规他就得交罚款', quip: '好吧，迟到就上不了榜，他上了榜，那就是没迟到。我服了。' },
  { st: 'L23', name: '倒垃圾', scene: '一月份，宿舍的垃圾一共倒了31次', quote: '“一定有人倒了至少11次垃圾。”', ai: '较真：「我不信。每人倒十次，不也差不多吗？」',
    cards: ['小明倒得最多', '一月有31天', '每个人都倒过垃圾', '一共倒了31次', '只有这三个人倒过垃圾', '每人倒的次数一样多'],
    bad: [['t4', '这条不对！', '可是分不平：', '每人倒的次数一样多✗不成立31次分给三个人，分不成一样多。', '多出来的那1次总得有人倒'],
      ['t5', '这条不一定！', '说不定是这样：', '小明倒得最多✗不成立这里小红比小明多倒了1次。', '说不定是小红倒得最多']],
    short: [['t1', 't3'], '要是还有第四个人帮忙：小华也倒了7次', '结论：一定有人倒了至少11次垃圾✗不成立倒得最多的人也只倒了8次。', '你没说是几个人倒的，那就可能是这样：'],
    win: [['t2'], '（“一月有31天”这条没用上。多说一句真话没关系。）'], thm: 'theorem trash', proof: '要是三个人都不到11次', quip: '好吧，每人十次才三十次，多出来的那次总得有人倒。我服了。' },
  { st: 'L24', name: '钥匙和门', scene: '楼里有四扇门', quote: '“至少有一扇门，三把钥匙都打不开。”', ai: '较真：「我不信。说不定哪扇门都有钥匙能开。」',
    cards: ['每把钥匙最多开一扇门', '有一把钥匙能开所有门', '钥匙只有三把', '钥匙A能开1号门', '每把钥匙都能开一扇门', '楼里有四扇门'],
    bad: [['k4', '这条不对！', '可是做不到：', '有一把钥匙能开所有门✗不成立每把钥匙最多开一扇门，开不了四扇。', '能开所有门的万能钥匙，这里没有'],
      ['k6', '这条不一定！', '说不定是这样：', '每把钥匙都能开一扇门✗不成立这里钥匙C一扇门都开不了。', '比如它其实是别的楼的钥匙']],
    short: [['k2', 'k3'], '要是一把钥匙能开好几扇门：钥匙A一把就把四扇门全打开了。', '结论：至少有一扇门，三把钥匙都打不开✗不成立四扇门钥匙A都能开。', '你没说一把钥匙能开几扇门，那就可能是这样：'],
    win: [['k1'], null], thm: 'theorem keys34', proof: '三把钥匙，每把最多开一扇门', quip: '好吧，三把钥匙顶多开三扇门，第四扇只能干瞪眼。我服了。' },
  { st: 'L25', name: '握手', scene: '四个朋友聚会', quote: '“记的是单数的人，一定有双数个。”', ai: '较真：「我不信。大家想怎么握就怎么握，凭什么？」',
    cards: ['每两个人最多握一次手', '每次握手都是两个人握的', '每个人握手的次数都是双数', '每个人都握过手', '每人记的都是自己握手的次数', '一共来了四个人'],
    bad: [['s6', '这条不一定！', '说不定是这样：', '每个人握手的次数都是双数✗不成立这里小明和小刚都只握了1次，是单数。', '小红又和小刚握了手'],
      ['s5', '这条不一定！', '说不定是这样：', '每个人都握过手✗不成立这里小刚和小华一次都没握。', '小刚和小华谁都没握']],
    short: [['s2', 's4'], '要是有一次是三个人把手叠在一起“握”的', '结论：记的是单数的人，一定有双数个✗不成立记单数的有3个人，是单数个。', '你没说一次握手是几个人，那就可能是这样：'],
    short2: [['s1', 's3'], '要是小刚记错了：他只握了1次手，却记成了2次。', '你没说大家记得对不对，那就可能是这样：'],
    hints: ['先别管谁记了单数。每握一次手，大家记的次数加起来会多几？', '每握一次都多2，所以大家记的加起来一定是双数。', '这两步各靠一条理由：一次握手是几个人的事，大家记得对不对。'],
    win: [['s1'], '（“一共来了四个人”这条没用上。多说一句真话没关系。）'], thm: 'theorem handshake', proof: '每握一次手，正好有两个人各记1次', quip: '好吧，每次握手都给总数加2，单数只能成对出现。我服了。' },
];
for (const T of NEW) {
  const A = await openAt(T.st);
  const tag = `第 ${T.st.slice(1)} 关“${T.name}”`;
  const page = squash(await A.text('[data-jz]'));
  ok(page.includes(`第${T.st.slice(1)}关·说服它`) && (await A.title()).includes(T.name), `${tag}：标题对`);
  ok(page.includes('你说' + T.quote) && page.includes(T.ai), `${tag}：“你说”和较真不信的话`);
  const l0 = await A.layout(T.scene);
  ok(JSON.stringify(l0.texts) === JSON.stringify(T.cards), `${tag}：六张理由卡，顺序对`);
  ok(l0.cols === 2 && l0.cardH <= 60, `${tag}：理由卡两张一行，最多折成两行（最高 ${l0.cardH} 像素）`);
  ok((await A.overflowBlocks()).length === 0, `${tag}：理由卡里的字没有撑出卡片`);
  ok(l0.scrollTop === 0 && l0.scene && l0.slots[0], `${tag}：390×844 上一进关，场景和第一个理由格都看得见`);
  ok((await A.disabled('说服较真')) === true, `${tag}：没放理由时“说服较真”是灰的`);
  await A.shot(`08-${T.st}.png`);
  // 不对、不一定
  for (const [id, title, lead, row, sit] of T.bad) {
    await A.tapBlock(id);
    await A.tap('说服较真');
    await A.waitSheet();
    const sh = squash(await A.sheet());
    ok(sh.includes(title) && sh.includes(lead), `${tag}：放“${T.cards[0] && row.split('✗')[0]}”，较真说“${title}”，情况图上写“${lead}”`);
    ok(sh.includes(row), `${tag}：这条理由一行写“不成立”和原因`);
    ok(sh.includes(squash(sit)), `${tag}：情况图下面说清楚是什么情况`);
    ok(sh.includes(title === '这条不对！' ? '理由得是真的，较真才认。' : '谁也没说过这条，它可能成立，也可能不成立。'), `${tag}：告诉玩家${title === '这条不对！' ? '理由得是真的' : '理由得是确实知道的事'}`);
    ok((await A.count('.jz-sheet .is-hl')) > 0 || T.st === 'L25', `${tag}：情况图上标出了不一样的地方`);
    await A.shot(`08-${T.st}-${id}.png`);
    await A.tap('再改改');
    await A.tapEl(await A.chip(0));
    await wait(420); await A.settle();
    ok((await A.slotText(0)) === '理由', `${tag}：点框里的卡，它回到积木区`);
  }
  // 理由不够
  for (const id of T.short[0]) await A.tapBlock(id);
  await A.tap('说服较真');
  await A.waitSheet();
  let sh = squash(await A.sheet());
  ok(sh.includes('理由还不够！'), `${tag}：只放 ${T.short[0].join('、')}，较真说“理由还不够！”`);
  ok(sh.includes(T.short[3]), `${tag}：先说缺的是哪件事：${T.short[3]}`);
  ok(sh.includes(squash(T.short[1])), `${tag}：给出反例：${T.short[1].slice(0, 16)}……`);
  ok(sh.includes(T.short[2]), `${tag}：结论写“不成立”和原因`);
  ok(sh.includes('你给的理由全都成立，结论却不成立'), `${tag}：总结：理由都成立，结论却不成立`);
  await A.shot(`08-${T.st}-short.png`);
  await A.tap('再改改');
  if (T.short2) {
    // 另一种缺法：缺的是另一张卡，较真说的也跟着变
    for (let i = 0; i < 3; i++) { const c = await A.chip(i); if (c) { await A.tapEl(c); await wait(420); await A.settle(); } }
    for (const id of T.short2[0]) await A.tapBlock(id);
    await A.tap('说服较真');
    await A.waitSheet();
    const s2 = squash(await A.sheet());
    ok(s2.includes(T.short2[2]) && s2.includes(squash(T.short2[1])), `${tag}：只放 ${T.short2[0].join('、')}，较真说“${T.short2[2]}”，再给情况`);
    await A.shot(`08-${T.st}-short2.png`);
    await A.tap('再改改');
    for (let i = 0; i < 3; i++) { const c = await A.chip(i); if (c) { await A.tapEl(c); await wait(420); await A.settle(); } }
    for (const id of T.short[0]) await A.tapBlock(id);
  }
  if (T.hints) {
    for (let i = 0; i < T.hints.length; i++) await A.tap('提示');
    const pg = squash(await A.text('[data-jz]'));
    ok(T.hints.every((h, i) => pg.includes(`提示${i + 1}：${squash(h)}`)), `${tag}：三条提示一步一步带到答案`);
  }
  // 说服了
  let track = null;
  for (const id of T.win[0]) track = await A.tapAndTrack(id);
  const near = track && track.last && track.chip && track.last.every((v, i) => Math.abs(v - track.chip[i]) <= 6);
  ok(near, `${tag}：点一下，理由卡正好飞到它在框里的位置，大小也对（${track && track.last && track.last.map(Math.round).join(',')} → ${track && track.chip && track.chip.map(Math.round).join(',')}）`);
  const l3 = await A.layout(T.scene);
  ok(l3.slots[2] && l3.suoyi, `${tag}：三格都放满时，“所以……”也露出来了`);
  await A.tap('说服较真');
  await A.waitSheet();
  sh = squash(await A.sheet());
  ok(sh.includes('说服了！') && !!(await A.F.$('.jz-sheet .jz-stamp')), `${tag}：说服了，盖上 Lean 的章`);
  ok(sh.includes(squash(T.proof)) && sh.includes(squash(T.quip)), `${tag}：较真讲证明，然后认输`);
  ok(T.win[1] ? sh.includes(T.win[1]) : !sh.includes('这条没用上'), T.win[1] ? `${tag}：多放的那条真话，较真说没用上` : `${tag}：理由正好够，不提没用上的卡`);
  await A.shot(`08-${T.st}-pass.png`);
  await A.tap('想看看 Lean 里怎么写');
  const code = await A.F.$eval('.jz-sheet code', (el) => ({ t: el.innerText, w: el.scrollWidth, cw: el.clientWidth }));
  ok(code.t.includes(T.thm), `${tag}：Lean 证明里有 ${T.thm}`);
  if (code.w > code.cw + 1) note(`${tag}：Lean 证明最长的一行要左右滚动（${code.w} > ${code.cw} 像素）`);
  await A.shot(`08-${T.st}-lean.png`);
  await A.P.close();
}
// 小屏上第 25 关（理由卡最长）：进关先露出第一格，放两张以后第三格也露出来
for (const [w, h, name] of [[375, 667, 'iPhone SE'], [360, 740, '安卓小屏']]) {
  const A = await openAt('L25', w, h);
  const l0 = await A.layout('四个朋友聚会');
  ok(l0.slots[0], `${name}：第 25 关一进关，第一个理由格看得见（上半部分滚了 ${l0.scrollTop} 像素）`);
  await A.tapBlock('s1');
  await A.tapBlock('s2');
  const l2 = await A.layout();
  ok(l2.slots[2], `${name}：第 25 关放了两张理由，第三格也露出来了`);
  await A.shot(`08-L25-${w}x${h}.png`);
  await A.P.close();
}

const bad = checks.filter(([c]) => !c);
console.log(`\n${checks.length - bad.length}/${checks.length} 项检查通过；提示 ${notes.length} 条；控制台错误 ${errors.length} 个`);
errors.forEach((e) => console.log('  错误：' + e));
await browser.close();
process.exit(bad.length || errors.length ? 1 : 0);
