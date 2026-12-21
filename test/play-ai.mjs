// 在无头 Chrome 里玩 AI 关的网页：演示版（双击打开的文件）的几种写法、提示、Lean 写法、成绩记录、跳过、手机尺寸，
// 以及放在模拟模式服务器上（--ai-mock，判定是真 Lean）时自己写理由、出错时的面板。
// 第 25 关接 AI 关、AI 关玩完回主游戏结束页的整条路由 test/play-full.mjs 检查。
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
  await page.evaluateOnNewDocument(() => { window.JZ_GUIDE_OFF = 1; }); // 新手指引由 test/guide-check.mjs 单独测，这里不出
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
  const LV = await page.evaluate(() => window.JZ_AI.levels.map((L) => ({ id: L.id, no: L.no, name: L.name, mode: L.mode || '' })));
  const demo = await page.evaluate(() => window.JZ_AI.levels[0].demo.map((d) => ({ id: d.id, label: d.label, text: d.text, kind: d.kind })));
  const rec = (p, id = LV[0].id) => p.evaluate((id) => { const r = JSON.parse(localStorage.getItem('jiaozhen_ai_rec') || 'null'); return r && r.levels[id]; }, id);
  ok(await page.evaluate(() => window.JZAI.demo), '双击打开的文件是演示版');
  ok(await page.evaluate(() => window.JZAI.level) === LV[0].id && (await page.title()).includes(`第 ${LV[0].no} 关：${LV[0].name}`), `先打开第一关（第 ${LV[0].no} 关 ${LV[0].name}），网页标题写着第几关`);
  const top = await page.evaluate(() => ({ back: !!document.querySelector('.jz-back'), dots: document.querySelectorAll('.jz-prog .jz-pd').length, cur: (document.querySelector('.jz-pd.is-cur') || {}).textContent }));
  ok(!top.back && top.dots === LV.length && top.cur === String(LV[0].no), `双击打开的文件没有“回到开始页”；右上角 ${LV.length} 个进度点，这一关红底写着 ${LV[0].no}`, top);
  ok(await page.evaluate(() => document.querySelectorAll('.jz-chip').length) === demo.length && demo.length === 7, '有 7 种写法可以试');
  ok(await page.evaluate(() => document.querySelector('.a-main').disabled), '没写字时“说服较真”是灰的');
  await page.click('.jz-chip');
  ok(await page.evaluate(() => document.querySelector('textarea').value) === demo[0].text, '点一种写法，框里就填上那句话');
  ok(!(await page.evaluate(() => document.querySelector('.a-main').disabled)), '有字了就能点“说服较真”');
  const TITLE = { outside: '场景里没这回事！', derived: '这条场景里没说！', gap: '这一步推不出来！', short: '理由还不够！', pass: '说服了！', false: '这条不对！', circular: '这就是你要我信的话呀！' };
  let tries = 0;
  for (const d of demo) {
    if (tries === 3 && d.kind !== 'pass') ok(await page.evaluate(() => !document.querySelector('.jz-skip').hidden), '交了三次还没说服：出现“卡住了？跳过这一关”');
    if (tries < 3) ok(await page.evaluate(() => document.querySelector('.jz-skip').hidden), `交了 ${tries} 次：还没有“跳过”`);
    tries += 1;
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
      ok(LV.length > 1 || s.buttons.includes('好的'), '只有一关、又没接主游戏：说服了以后的按钮是“好的”', s.buttons);
      if (LV.length > 1) ok(s.buttons.includes('下一关'), '后面还有 AI 关：说服了以后的按钮是“下一关”', s.buttons);
      else ok(await clickText(page, '好的'), '点“好的”关掉面板');
      const r = await rec(page);
      ok(await page.evaluate(() => /is-done/.test(document.querySelector('.jz-pd.is-cur').className)) && r && r.passed && r.tEnd >= r.t0 && r.t0 > 0,
        '这一关标成过了：进度点打勾，成绩里记了通过和用时', r);
      ok(await page.evaluate(() => document.querySelector('.jz-skip').hidden), '过了以后不再有“跳过”');
      if (LV.length > 1) await page.evaluate((id) => window.JZAI.show(id), LV[0].id);
    } else {
      ok(s.buttons.includes('再改改') && await clickText(page, '再改改'), '没说服时点“再改改”回去改');
    }
    await wait(200);
  }
  const r7 = await rec(page);
  const want = demo.map((d) => d.kind === 'pass' ? '✓' : '✗' + TITLE[d.kind].replace(/！$/, ''));
  ok(r7 && r7.attempts === 7 && r7.log.length === 7 && r7.log.every((x, i) => x.endsWith(want[i])) && r7.log[0].startsWith(demo[0].text.slice(0, 8)),
    '成绩里记了 7 次提交，每次写了什么（截短）、判成什么', r7 && r7.log);
  await page.evaluate(() => window.JZAI.setText('我觉得就是小刚'));
  await page.click('.a-main');
  await wait(200);
  ok(!(await sheet(page)) && /演示版只认/.test(await page.evaluate(() => document.querySelector('.jz-msg').textContent)), '演示版里写别的话：提示只能试那几种');
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelectorAll('.jz-bar .a-btn')[1].click());
  const hints = await page.evaluate(() => ({ n: document.querySelectorAll('.jz-hints p').length, dis: document.querySelectorAll('.jz-bar .a-btn')[1].disabled, label: document.querySelectorAll('.jz-bar .a-btn')[1].textContent }));
  ok(hints.n === 3 && hints.dis && hints.label === '提示（0）', '三条提示一条条出来，用完按钮变灰', hints);
  ok((await rec(page)).hints === 3, '成绩里记了看过 3 条提示');
  await page.reload();
  await page.waitForFunction(() => window.JZAI);
  if (LV.length > 1) {
    ok(await page.evaluate(() => window.JZAI.level) === LV[1].id, `第 ${LV[0].no} 关过了：刷新以后打开还没过的第 ${LV[1].no} 关`);
    await page.evaluate((id) => window.JZAI.show(id), LV[0].id);
  }
  ok(await page.evaluate(() => document.querySelector('textarea').value) === '我觉得就是小刚', '刷新以后框里写的字还在');

  // 后面几关：每种写法都判成预想的结果，情况图上的小图标都画出来了；“下一关”一关关往后走
  if (LV.length > 1) {
    const K = await page.evaluate(() => window.JZ_AI.text.kinds);
    await page.evaluate((id) => window.JZAI.show(id), LV[1].id);
    for (const [k, L] of LV.entries()) {
      if (k === 0) continue;
      await wait(800); // 换关时整页从下面升上来，等它停稳再点
      if (L.mode === 'claims') {
        // 找反例（接在 AI 关后面）：较真说话，玩家摆反例。这里只玩一轮全对；每种结果怎么画由 test/refute-check.mjs 检查
        const info = await page.evaluate(() => ({ level: window.JZAI.level, title: document.title, cur: (document.querySelector('.jz-pd.is-cur') || {}).textContent,
          done: [...document.querySelectorAll('.jz-prog .jz-pd')].map((d) => /is-done/.test(d.className)), tag: document.querySelector('.jz-tag-s').textContent,
          facts: document.querySelectorAll('.jz-facts li').length, toggles: document.querySelectorAll('.jz-tog').length }));
        ok(info.level === L.id && info.title.includes(`第 ${L.no} 关：${L.name}`) && info.cur === String(L.no) && info.done.slice(0, k).every(Boolean) && info.tag === `第 ${L.no} 关 · 找反例` && info.facts === 3 && info.toggles === 6,
          `第 ${L.no} 关（${L.name}，找反例）：标题、进度点对，前面的关打了勾，列出场景说的三件事，板子上 6 个标签`, info);
        const Q = await page.evaluate((id) => { const x = window.JZ_AI.levels.find((q) => q.id === id); return { round: x.rounds[0], claims: x.claims.map((c) => ({ id: c.id, valid: c.valid, example: c.example })) }; }, L.id);
        let s = null;
        for (const id of Q.round) {
          const c = Q.claims.find((x) => x.id === id);
          if (c.valid) await page.evaluate(() => window.JZAI.ok());
          else await page.evaluate((w) => { window.JZAI.setWorld(w); window.JZAI.check(); }, c.example);
          await wait(250);
          s = await sheet(page);
          if (!s || !s.stamp) break;
          await clickText(page, s.buttons.includes('下一句') ? '下一句' : '这一轮说完了');
          await wait(250);
          s = await sheet(page);
        }
        const last = k === LV.length - 1;
        ok(s && s.stamp && s.title === '这一轮全对！' && s.buttons.includes(last ? '好的' : '下一关'), `第 ${L.no} 关一轮全对：过关，按钮是“${last ? '好的' : '下一关'}”`, s && { title: s.title, buttons: s.buttons });
        const r = await rec(page, L.id);
        ok(r && r.passed && r.round === 1 && r.attempts === Q.round.length, `第 ${L.no} 关的成绩：通过，交了 ${Q.round.length} 次`, r);
        if (!last) ok(await clickText(page, '下一关') && await page.evaluate(() => window.JZAI.level) === LV[k + 1].id, `点“下一关”到第 ${LV[k + 1].no} 关`);
        else ok(await clickText(page, '好的'), '最后一关、又没接主游戏：点“好的”关掉面板');
        await wait(300);
        continue;
      }
      const info = await page.evaluate(() => ({ level: window.JZAI.level, title: document.title, cur: (document.querySelector('.jz-pd.is-cur') || {}).textContent,
        done: [...document.querySelectorAll('.jz-prog .jz-pd')].map((d) => /is-done/.test(d.className)),
        folk: document.querySelectorAll('.jz-folk > *').length, people: window.JZ_AI.levels.find((x) => x.id === window.JZAI.level).people.length,
        chips: document.querySelectorAll('.jz-chip').length, text: document.querySelector('textarea').value }));
      const LD = await page.evaluate((id) => window.JZ_AI.levels.find((x) => x.id === id).demo.map((d) => ({ label: d.label, text: d.text, kind: d.kind })), L.id);
      ok(info.level === L.id && info.title.includes(`第 ${L.no} 关：${L.name}`) && info.cur === String(L.no) && info.done.slice(0, k).every(Boolean),
        `第 ${L.no} 关（${L.name}）：标题、进度点对，前面的关打了勾`, info);
      ok(info.folk === info.people + 1 && info.chips === LD.length && LD.length >= 5 && !info.text, `第 ${L.no} 关：场景卡片上有小图，${LD.length} 种写法可以试，框是空的`, info);
      for (const d of LD) {
        await page.evaluate((t) => window.JZAI.setText(t), d.text);
        await page.click('.a-main');
        await done(page);
        await wait(400);
        const s = await sheet(page);
        const icons = await page.evaluate(() => [...document.querySelectorAll('.jz-sheet:not(.is-out) .jz-tag')].map((t) => !!t.querySelector('svg')));
        const boardWant = ['gap', 'short', 'unsure', 'false', 'stepfalse'].includes(d.kind);
        ok(s && s.title === K[d.kind].title && (!boardWant || (s.board && icons.length && icons.every(Boolean))),
          `第 ${L.no} 关 ${d.label}：“${K[d.kind].title}”${boardWant ? '，情况图的每个标签都有小图标' : ''}`, s && { title: s.title, board: s.board, icons });
        if (d.kind === 'pass') {
          const last = k === LV.length - 1;
          ok(s.stamp && s.marks.every((m) => m.startsWith('✓')) && s.buttons.includes(last ? '好的' : '下一关'), `第 ${L.no} 关说服了：盖章，按钮是“${last ? '好的' : '下一关'}”`, s.buttons);
          const r = await rec(page, L.id);
          ok(r && r.passed && r.attempts === LD.findIndex((x) => x.kind === 'pass') + 1, `第 ${L.no} 关的成绩：通过，提交 ${LD.findIndex((x) => x.kind === 'pass') + 1} 次`, r);
          if (!last) { await page.evaluate((id) => window.JZAI.show(id), L.id); await wait(800); } // 先把剩下的写法试完，再点“下一关”
          else ok(await clickText(page, '好的'), '最后一关、又没接主游戏：点“好的”关掉面板');
        } else {
          await clickText(page, '再改改');
        }
        await wait(150);
      }
      if (k < LV.length - 1) {
        // 再交一次能过的话，点“下一关”
        await page.evaluate((t) => window.JZAI.setText(t), LD.find((d) => d.kind === 'pass').text);
        await page.click('.a-main');
        await done(page);
        await wait(300);
        ok(await clickText(page, '下一关') && await page.evaluate(() => window.JZAI.level) === LV[k + 1].id, `点“下一关”到第 ${LV[k + 1].no} 关`);
        await wait(300);
      }
    }
  }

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
    ok(await live.evaluate(() => { const a = document.querySelector('.jz-back'); return !!a && a.getAttribute('href') === '/'; }), '和主游戏放在一起：左上角有“回到开始页”，链到 /');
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
    ok(s && s.buttons.includes(LV.length > 1 ? '下一关' : '看看成绩'), LV.length > 1 ? '说服了以后的按钮是“下一关”' : '最后一个 AI 关说服了以后的按钮是“看看成绩”（回主游戏的结束页）', s && s.buttons);
    await live.evaluate((id) => window.JZAI.show(id), LV[0].id);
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
