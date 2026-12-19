// 无头 Chrome 测试共用的页面操作：找到游戏所在的那一层，点按钮、点积木、等动画、读结果面板。
// test/play-full.mjs 和 test/server-check.mjs 用它（play-design.mjs、play-ch3.mjs 各有自己的一份，没改）。
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const squash = (s) => String(s || '').replace(/[\s\u200B]+/g, '');

export async function findFrame(P) {
  for (let i = 0; i < 150; i++) {
    for (const f of P.frames()) {
      try { if (await f.$('[data-jz] button')) return f; } catch (e) { /* 还没加载好 */ }
    }
    await wait(100);
  }
  throw new Error('页面里找不到游戏（没有 [data-jz]）');
}

// needs：第三章每关要用的理由卡（关 id → 积木 id 列表），A.solve 用；shots：截图放在哪个文件夹（末尾带 /）
export function api(P, F, { needs = {}, shots = './' } = {}) {
  const A = {
    P, F,
    async settle(max = 2500) {
      const t0 = Date.now();
      while (Date.now() - t0 < max) {
        const busy = await F.evaluate(() => !!document.querySelector('.is-closing, .jz-ghost') || document.getAnimations().some((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations !== Infinity));
        if (!busy) return true;
        await wait(40);
      }
      return false;
    },
    async shot(name) { await A.settle(); await wait(150); await P.screenshot({ path: shots + name }); },
    async text(sel = '[data-jz]') { return F.$eval(sel, (el) => el.innerText).catch(() => ''); },
    async btn(label, exact = false) {
      for (const h of await F.$$('button')) {
        const info = await h.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return { t: (el.innerText || el.textContent || '').replace(/[\s​]+/g, ''), vis: r.width > 0 && r.height > 0 };
        });
        if (info.vis && (exact ? info.t === squash(label) : info.t.startsWith(squash(label)))) return h;
      }
      return null;
    },
    async has(label, exact = false) { return !!(await A.btn(label, exact)); },
    async tapEl(h) {
      await h.evaluate((el) => el.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
      const b = await h.boundingBox();
      await P.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
      await wait(60);
    },
    async tap(label, exact = false) {
      const h = await A.btn(label, exact);
      if (!h) throw new Error(`找不到按钮“${label}”`);
      await A.tapEl(h);
      await wait(120);
      await A.settle();
    },
    async tapBlock(id) { await A.tapEl(await F.$(`[data-block="${id}"]`)); await wait(380); await A.settle(); },
    async sheet() { return F.$eval('[role="dialog"][aria-label="结果"]', (el) => el.innerText).catch(() => ''); },
    async waitSheet() {
      for (let i = 0; i < 40 && !(await F.$('[role="dialog"][aria-label="结果"]')); i++) await wait(50);
      await wait(100);
      await A.settle();
    },
    // 进度圆点：几个，都在游戏框里没有，排成几行（结束页关多时在第 20 关后面换行，换行用的 .jz-dot-br 不算）
    async dots() {
      return F.evaluate(() => {
        const ol = document.querySelector('[data-jz] ol.jz-dots'), root = document.querySelector('[data-jz]');
        if (!ol) return null;
        const b = root.getBoundingClientRect();
        const lis = [...ol.children].filter((li) => !li.classList.contains('jz-dot-br'));
        const inside = lis.every((li) => { const r = li.getBoundingClientRect(); return r.left >= b.left - 1 && r.right <= b.right + 1; });
        return { n: lis.length, inside, rows: new Set(lis.map((li) => Math.round(li.getBoundingClientRect().top))).size };
      });
    },
    // 关卡页左上角的“第 N 关 · ……”
    async tag() { return squash(await A.text()).match(/第(\d+)关·(说准它|挑错|说服它)/) || []; },
    async solve(id) {
      for (const b of needs[id]) await A.tapBlock(b);
      await A.tap('说服较真');
      await A.waitSheet();
      return (await A.sheet()).includes('说服了！');
    },
  };
  return A;
}
