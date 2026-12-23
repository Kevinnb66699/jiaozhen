/* 《较真》新手指引（2026-12-19 起，样品）
   每种玩法第一次出现时带玩家走一遍：说准它（第 1 关）、挑错（第 9 关）、说服较真（第 21 关）、AI 关（第 26 关）、找反例（第 30 关）。
   主游戏（D 版，build/build-d.mjs 打包）和 AI 页（build/build-ai.mjs 打包）共用这一个文件，打包时在前面放
     window.JZ_GUIDE_CFG = { page: 'main' 或 'ai', variants: ['A', 'B', 'C'] }
   三种样子（variants 里第一个是默认的；地址里 ?guide=B 换成另一种，?guide=off 不出指引）：
     A 手指带着做：不压暗，一只手在真的界面上比划（拖积木、点按钮），旁边一句话；玩家做了就走下一步。
       手和拖着的积木画在话框上面；话框让开手拖积木走的路（avoidFor、placeTip）；玩家放好第一块积木，手就不再比划。
   三版都一样：玩家自己拖的积木（游戏画的 .jz-ghost）照样子画一份在话框上面，话框不动；拖的时候话框不接鼠标，不挡游戏找手指下面的空格。
     B 一步步讲：画面压暗，只亮出要看的地方，一步一句话，看的步骤点“下一步”，做的步骤做了才走。
     C 先看说明卡：进关先弹一张卡，上面一小段动画演示怎么玩，点“我来试试”关掉。
   指引只看页面上的东西（不改游戏的状态），玩家做没做由界面判断：句子拼好了“检查”就能点、格子变了、写了字、结果面板出来了。
   看过的玩法记在浏览器里（jiaozhen_guide，{ v: 1, seen: { build: 1, … } }），主游戏和 AI 页同一个网站，共用。
   这种玩法以前过过关的（存着的成绩里有），也不再出指引。?s= 预览不出指引；预览里加 &guide=A 这样能强制出（每次都出，不记）。
   “换下一位试玩者”（JZSTORE.fresh）时连这条记录一起清掉，下一位从头看。 */
(function () {
  'use strict';
  var CFG = window.JZ_GUIDE_CFG || {};
  var PAGE = CFG.page === 'ai' ? 'ai' : 'main';
  var VARIANTS = (CFG.variants && CFG.variants.length ? CFG.variants : ['A']).map(function (v) { return String(v).toUpperCase(); });
  var KEY = 'jiaozhen_guide';
  var query = {};
  try { new URLSearchParams(location.search).forEach(function (v, k) { query[k] = v; }); } catch (e) { /* 老浏览器：没有参数 */ }
  if (query.guide === 'off' || window.JZ_GUIDE_OFF) return; // 自动测试在页面脚本跑之前设 window.JZ_GUIDE_OFF，不出指引
  var forced = query.guide && VARIANTS.indexOf(String(query.guide).toUpperCase()) > -1 ? String(query.guide).toUpperCase() : null;
  var VAR = forced || VARIANTS[0];
  if (PAGE === 'main' && query.s && query.s !== 'start' && !forced) return; // 预览（设计稿画面、测试）不出

  var still = function () { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); };
  var raf = window.requestAnimationFrame ? function (f) { return window.requestAnimationFrame(f); } : function (f) { return setTimeout(f, 33); };

  // ---------- 记下看过的玩法 ----------
  var forcedSeen = {};
  function seenAll() { try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); return (d && d.seen && typeof d.seen === 'object') ? d.seen : {}; } catch (e) { return {}; } }
  function markSeen(mode) {
    if (forced) { forcedSeen[mode] = 1; return; }
    var s = seenAll(); s[mode] = 1;
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, seen: s })); } catch (e) { /* 存不了就算了，下次还会出 */ }
  }
  function readJSON(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  // 这种玩法以前过过关（老玩家），就不用再带了
  function playedBefore(mode, curId) {
    if (PAGE === 'main') {
      var d = readJSON('jiaozhen_d_v2'), J = window.Jiaozhen;
      if (!d || !d.levels || !J) return false;
      return J.levels.some(function (L) { var R = d.levels[L.id]; return L.id !== curId && R && (R.passed || R.skipped) && modeOf(L) === mode; });
    }
    var D = window.JZ_AI, r = readJSON(D && D.daily ? 'jiaozhen_daily_rec' : 'jiaozhen_ai_rec'); // 每日一题的成绩另记
    if (!r || !r.levels || !D) return false;
    return D.levels.some(function (L) { var x = r.levels[L.id]; return L.id !== curId && x && (x.passed || x.skipped) && modeOf(L) === mode; });
  }
  function seen(mode, curId) { return forced ? !!forcedSeen[mode] : !!seenAll()[mode] || playedBefore(mode, curId); }
  // 换下一位试玩者：主游戏清成绩时（JZSTORE.fresh），看过指引的记录也清掉（预览里不动）
  if (PAGE === 'main' && window.JZSTORE && typeof window.JZSTORE.fresh === 'function' && (!query.s || query.s === 'start')) {
    var fresh0 = window.JZSTORE.fresh;
    window.JZSTORE.fresh = function () { try { localStorage.removeItem(KEY); } catch (e) { /* 清不了就算了 */ } forcedSeen = {}; return fresh0.apply(this, arguments); };
  }

  // ---------- 现在在哪一关 ----------
  function modeOf(L) {
    if (PAGE === 'ai') return L.mode === 'claims' ? 'claims' : 'ai';
    return L.mode === 'hunt' ? 'hunt' : L.cmd ? 'cmd' : 'build';
  }
  function frameEl() { return PAGE === 'main' ? document.getElementById('stage') : document.querySelector('.jz-app'); }
  function curLevel() {
    var F = frameEl();
    if (!F) return null;
    var tag, list, m, n;
    if (PAGE === 'main') {
      var h1 = F.querySelector('[data-jz] .mo-level h1');
      tag = h1 && h1.previousElementSibling;
      list = window.Jiaozhen ? window.Jiaozhen.levels : [];
    } else {
      list = window.JZ_AI ? window.JZ_AI.levels : [];
      // AI 页给关卡的 .jz-main 标了 data-lv（关卡 id）；每日一题标题行写的是日期，不是“第 N 关”
      var lvEl = F.querySelector('.jz-main[data-lv]'), byId = lvEl && list.filter(function (x) { return x.id === lvEl.getAttribute('data-lv'); })[0];
      if (lvEl) return byId ? { n: byId.no, id: byId.id, L: byId, mode: modeOf(byId) } : null;
      tag = F.querySelector('.jz-main .jz-tag-s');
    }
    m = tag && /第\s*(\d+)\s*关/.exec(tag.textContent || '');
    if (!m) return null;
    n = +m[1];
    var L = list.filter(function (x) { return (PAGE === 'main' ? x.n : x.no) === n; })[0];
    return L ? { n: n, id: L.id, L: L, mode: modeOf(L) } : null;
  }

  // ---------- 找界面上的东西 ----------
  function q1(sel) { var F = frameEl(); return F ? F.querySelector(sel) : null; }
  function qa(sel) { var F = frameEl(); return F ? [].slice.call(F.querySelectorAll(sel)) : []; }
  function inSheet(el) { return !!(el && el.closest && el.closest('.jz-sheet')); }
  function vis(el) { if (!el) return false; var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  function sheetOpen() { var s = q1('.jz-sheet'); return !!(s && vis(s)); }
  // 两个以上元素的最近公共祖先（挑错关的格子、开关所在的那块板子）
  function common(els) {
    if (!els.length) return null;
    var a = els[0].parentElement;
    while (a && !els.every(function (e) { return a.contains(e); })) a = a.parentElement;
    return a;
  }
  var T = PAGE === 'main' ? {
    orig: function () { return q1('.mo-level .mo-bubble'); },
    task: function (lv) { return qa('.mo-level p').filter(function (p) { return !inSheet(p) && (p.textContent || '').trim() === String(lv.L.task || '').trim(); })[0] || null; },
    jz: function () { var b = qa('.mo-level b').filter(function (x) { return !inSheet(x) && x.textContent === '较真：'; })[0]; return b ? b.parentElement.parentElement : null; },
    sentence: function () { var s = q1('[data-slot="0"]'); return s ? s.parentElement.parentElement : null; },
    bank: function () { return q1('[data-bank]'); },
    check: function () { return q1('.mo-level .mo-tray .a-main'); },
    hint: function () { return q1('.mo-level .mo-tray .a-btn:not(.a-main)'); },
    board: function () { return common(qa('.mo-level button[aria-pressed]').filter(function (b) { return !inSheet(b); })); },
    cell: function () { var bs = qa('.mo-level button[aria-pressed]').filter(function (b) { return !inSheet(b); }); return bs.filter(function (b) { return b.getAttribute('aria-pressed') !== 'true'; })[0] || bs[0] || null; },
  } : {
    orig: function () { return q1('.jz-main .jz-said'); },
    jz: function () { return q1('.jz-main .jz-ai'); },
    task: function () { return q1('.jz-main .jz-task'); },
    write: function () { return q1('.jz-main .jz-write'); },
    text: function () { return q1('#jz-text'); },
    check: function () { return q1('.jz-bar .a-main'); },
    bar: function () { return q1('.jz-bar'); },
    board: function () { return q1('.jz-main .jz-board.is-live'); },
    // 点哪块牌子来示范：挑一块点了也不会直接成为答案的（第 30 关：小红感冒了）
    cell: function () { return q1('.jz-board.is-live .jz-tog[data-k="4"]') || q1('.jz-board.is-live .jz-tog'); },
  };
  // 拖积木示范：第一个空着的格子，配一块放得进去、还没用过的积木
  function dragPair(lv) {
    var J = window.Jiaozhen, P = lv.L;
    if (!J || !P.slots) return null;
    for (var k = 0; k < P.slots.length; k++) {
      var s = q1('[data-slot="' + k + '"]');
      if (!s || !s.classList.contains('is-empty')) continue;
      var bs = qa('[data-bank] .jz-blk[data-block]');
      for (var i = 0; i < bs.length; i++) {
        if (bs[i].disabled) continue;
        if (J.accepts(P.id, P.slots[k].id, bs[i].getAttribute('data-block'))) return { from: bs[i], to: s };
      }
    }
    return null;
  }
  function anyFilled() { return qa('[data-slot]').some(function (s) { return !inSheet(s) && !s.classList.contains('is-empty'); }); }
  function pressed() { return qa(PAGE === 'main' ? '.mo-level button[aria-pressed]' : '.jz-board.is-live .jz-tog').filter(function (b) { return !inSheet(b); }).map(function (b) { return b.getAttribute('aria-pressed'); }).join(''); }
  var ready = function () { var b = T.check(); return !!(b && !b.disabled && b.getAttribute('aria-disabled') !== 'true'); };

  // ---------- 每种玩法的几步 ----------
  // explain：只在 B 里出的“看”的一步（点“下一步”）；hole：B 里亮出来的地方（merge 时合成一块）；anchor：话框指着哪；
  // text：B 的话，textA：A 的话（没有就用 text）；drag / tap：A 里手怎么比划；done：做到了没有（每一帧看一次）；
  // start：这一步开始时记下点什么（比如格子原来的样子）。
  var FLOWS = {
    build: [
      { explain: 1, hole: ['orig', 'task'], merge: 1, anchor: 'task', text: '这是原话。你要用积木拼一句话，意思和它一模一样。' },
      { hole: ['sentence', 'bank'], anchor: 'sentence', place: 'below', text: '把积木拖进空格，点一下也行。', textA: '把积木拖进空格（点一下也行），拼一句和原话意思一样的话。',
        drag: dragPair, done: ready },
      { hole: ['check'], anchor: 'check', text: '拼好了，点“检查”。说得不准，较真会摆一种情况来反驳你。', textA: '拼好了，点“检查”。', tap: 'check', done: sheetOpen },
    ],
    // 下面四种玩法“能交”不等于“做完了”（放一张理由卡、点一个格子、写一个字，按钮就能点了），所以玩家第一次动手后指引就收起，
    // 什么时候交写在这句话里，由玩家自己定，不再指着按钮催（2026-12-19 试玩时被催着在理由没选完时就交）。
    hunt: [
      { explain: 1, hole: ['orig', 'jz'], merge: 1, anchor: 'jz', text: '这回反过来：较真来说，你来挑错。他把原话的意思理解错了。' },
      { hole: ['board', 'check'], anchor: 'board', place: 'above', text: '点格子，摆一种情况：原话成立，较真的说法却不成立。摆好了，你再点“就是这种情况！”。',
        textA: '这回你来挑较真的错：点格子摆一种情况，原话成立、他的说法却不成立。摆好了再点“就是这种情况！”。',
        tap: 'cell', start: function (st) { st.was = pressed(); }, done: function (st) { return pressed() !== st.was; } },
    ],
    cmd: [
      { explain: 1, hole: ['orig', 'jz'], merge: 1, anchor: 'jz', text: '这回较真不信你的话。你要挑理由，说服他。' },
      { hole: ['sentence', 'bank', 'check'], anchor: 'sentence', place: 'above', text: '把理由卡拖进框里，点一下也行，不用三格都填。你觉得理由够了，再点“说服较真”：较真会照着你的理由写证明，交给 Lean 检查。',
        textA: '这回挑理由说服较真：把理由卡拖进框里（点一下也行），你觉得理由够了再点“说服较真”。',
        drag: dragPair, done: ready },
    ],
    ai: [
      { explain: 1, hole: ['orig', 'jz'], merge: 1, anchor: 'jz', text: '这回没有理由卡了：用你自己的话说服较真。' },
      { hole: ['write', 'check'], anchor: 'write', place: 'above', text: '在这里写理由。可以一步一步推，用“所以”连起来。写完了再点“说服较真”，较真读完要想几秒钟。',
        textA: '这回用你自己的话写理由：一步一步推，用“所以”连起来，写完了再点“说服较真”。',
        tap: 'text', done: function () { var t = T.text(); return !!(t && t.value.trim()); } },
    ],
    claims: [
      { explain: 1, hole: ['jz', 'orig'], merge: 1, anchor: 'orig', text: '这回换你来较真：较真下结论，你来找他的漏洞。' },
      { hole: ['board', 'bar'], anchor: 'board', place: 'above', text: '点人物下面的牌子，摆一种情况：和场景说的都对得上，较真的结论却不成立。摆好了点“就是这种情况！”；找不到漏洞，就点“这句没毛病”。',
        textA: '这回你来找较真的漏洞：点人物下面的牌子摆一种情况，再点“就是这种情况！”；没漏洞就点“这句没毛病”。',
        tap: 'cell', start: function (st) { st.was = pressed(); }, done: function (st) { return pressed() !== st.was; } },
    ],
  };
  function flowOf(mode) { return (FLOWS[mode] || []).filter(function (s) { return VAR === 'B' || !s.explain; }); }

  // ---------- 画在最上面的一层（跟着游戏画面的位置和缩放走） ----------
  var NS = 'http://www.w3.org/2000/svg';
  function mk(tag, cls, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  var layer = null, geo = { x: 0, y: 0, s: 1, w: 390, h: 844 };
  function ensureLayer() {
    if (layer && layer.parentNode) return layer;
    layer = mk('div', 'jzg-layer' + (PAGE === 'main' ? ' is-main' : ''), document.body);
    layer.setAttribute('data-variant', VAR);
    return layer;
  }
  function syncLayer() {
    var F = frameEl();
    if (!F || !layer) return false;
    var R = F.getBoundingClientRect(), w = F.offsetWidth || R.width, h = F.offsetHeight || R.height, s = R.width / (w || 1) || 1;
    if (Math.abs(R.left - geo.x) > 0.1 || Math.abs(R.top - geo.y) > 0.1 || Math.abs(s - geo.s) > 0.0001 || w !== geo.w || h !== geo.h) {
      geo = { x: R.left, y: R.top, s: s, w: w, h: h };
      layer.style.left = R.left + 'px'; layer.style.top = R.top + 'px';
      layer.style.width = w + 'px'; layer.style.height = h + 'px';
      layer.style.transform = 'scale(' + s + ')';
      if (mask) mask.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    }
    layer.classList.toggle('is-wide', document.documentElement.classList.contains('is-wide'));
    return true;
  }
  // 元素在游戏画面里的位置（画面自己的单位，不受缩放影响）
  function box(el) {
    if (!el) return null;
    var r = el.getBoundingClientRect();
    if (!r.width && !r.height) return null;
    return { x: (r.left - geo.x) / geo.s, y: (r.top - geo.y) / geo.s, w: r.width / geo.s, h: r.height / geo.s };
  }
  function union(bs) {
    bs = bs.filter(Boolean);
    if (!bs.length) return null;
    var x0 = Math.min.apply(null, bs.map(function (b) { return b.x; })), y0 = Math.min.apply(null, bs.map(function (b) { return b.y; }));
    var x1 = Math.max.apply(null, bs.map(function (b) { return b.x + b.w; })), y1 = Math.max.apply(null, bs.map(function (b) { return b.y + b.h; }));
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  // 要看的东西不在屏幕里（被底部按钮挡住、在下面），先把页面滚过去
  function scroller(el) {
    var p = el && el.parentElement;
    while (p && p !== document.body) {
      var cs = getComputedStyle(p);
      if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 2) return p;
      p = p.parentElement;
    }
    return null;
  }
  function reveal(els) {
    els = els.filter(function (e) { return e && !e.closest('[data-bank]') && !e.closest('.mo-tray') && !e.closest('.jz-bar'); });
    if (!els.length) return;
    var sc = scroller(els[0]);
    if (!sc) return;
    var S = sc.getBoundingClientRect(), top = Infinity, bot = -Infinity;
    els.forEach(function (e) { if (!sc.contains(e)) return; var r = e.getBoundingClientRect(); top = Math.min(top, r.top); bot = Math.max(bot, r.bottom); });
    if (top === Infinity) return;
    var pad = 14 * geo.s, room = S.height - 2 * pad, d = 0;
    if (bot - top > room) d = top - S.top - pad;                 // 放不下：顶上对齐
    else if (bot > S.bottom - pad) d = bot - (S.bottom - pad);
    else if (top < S.top + pad) d = top - (S.top + pad);
    if (Math.abs(d) < 2) return;
    var to = Math.max(0, Math.min(sc.scrollHeight - sc.clientHeight, sc.scrollTop + d / 1));
    if (sc.scrollTo && !still()) sc.scrollTo({ top: to, behavior: 'smooth' }); else sc.scrollTop = to;
  }

  // ---------- 手（A）：一只线描的手，指尖在 (12, 3) ----------
  var HAND = '<svg viewBox="0 0 40 50" width="40" height="50" aria-hidden="true"><path d="M8 26 V7.5 a4 4 0 0 1 8 0 V20 a3.5 3.5 0 0 1 7 0 V22 a3.5 3.5 0 0 1 7 0 V24 a3 3 0 0 1 6 0 V35 c0 7.5 -5 12.5 -12.5 12.5 h-4.5 c-4.2 0 -7 -2 -9 -5 L3.4 33 c-1.4 -2.1 -.8 -4.6 1.2 -5.6 c1.6 -.8 3.1 -.1 3.4 .9 Z" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2.2" stroke-linejoin="round"/><path d="M16 20 V27 M23 22 V28 M30 24 V29" fill="none" stroke="#1E1E1E" stroke-width="1.8" stroke-linecap="round"/></svg>';
  var TIP_X = 12, TIP_Y = 3;
  var hand = null, ring = null, ghost = null, playing = null, handGen = 0;
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function anim(el, frames, opt) {
    if (!el || !el.animate) return Promise.resolve();
    var a = el.animate(frames, opt);
    return a.finished ? a.finished.catch(function () {}) : sleep(opt.duration || 0);
  }
  function hp(p) { return 'translate(' + (p.x - TIP_X) + 'px,' + (p.y - TIP_Y) + 'px)'; }
  function center(b) { return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; }
  // 点一下：手从右下方伸过来，按下去，点的地方漾开一圈，再收回
  function tapOnce(host, h, rg, pt, ok) {
    var from = { x: pt.x + 26, y: pt.y + 34 };
    h.style.opacity = '1';
    return anim(h, [{ transform: hp(from) + ' scale(1)', opacity: 0 }, { transform: hp(pt) + ' scale(1)', opacity: 1, offset: 0.55 }, { transform: hp(pt) + ' scale(1)', opacity: 1 }],
      { duration: 620, easing: 'ease-out', fill: 'forwards' })
      .then(function () {
        if (!ok()) return null;
        rg.style.left = pt.x + 'px'; rg.style.top = pt.y + 'px';
        anim(rg, [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0.9 }, { transform: 'translate(-50%,-50%) scale(1.5)', opacity: 0 }], { duration: 560, easing: 'ease-out', fill: 'forwards' });
        return anim(h, [{ transform: hp(pt) + ' scale(1)' }, { transform: hp(pt) + ' scale(.86)', offset: 0.45 }, { transform: hp(pt) + ' scale(1)' }], { duration: 300, easing: 'ease-in-out', fill: 'forwards' });
      })
      .then(function () { return ok() ? sleep(420) : null; })
      .then(function () { return ok() ? anim(h, [{ transform: hp(pt), opacity: 1 }, { transform: hp({ x: pt.x + 14, y: pt.y + 18 }), opacity: 0 }], { duration: 360, easing: 'ease-in', fill: 'forwards' }) : null; });
  }
  // 拖一块：手按住积木，带着一块一模一样的影子拖到空格上，松手，影子淡掉
  // lift：说明卡的小动画里，拿起来时原处那块藏起来（像真的拿走了）；真界面上只演示，原处不动
  function dragOnce(host, h, srcEl, a, b, ok, lift) {
    if (ghost) ghost.remove();
    ghost = srcEl.cloneNode(true);
    ghost.removeAttribute('data-block'); ghost.removeAttribute('id'); ghost.setAttribute('aria-hidden', 'true'); ghost.disabled = false;
    ghost.classList.add('jzg-ghost');
    if (srcEl.closest && srcEl.closest('.is-cmd-bank')) ghost.classList.add('is-wrap'); // 第三章的理由卡字会折行
    ghost.style.width = a.w + 'px'; ghost.style.height = a.h + 'px';
    if (host === layer && PAGE === 'main') {
      // 积木的样子写在 .jd 下面（设计稿的样式），影子也放进一个 .jd 里
      var gh = host.querySelector('.jzg-ghosthost');
      if (!gh) { gh = mk('div', 'jd jzg-ghosthost'); host.insertBefore(gh, h); }
      gh.appendChild(ghost);
    } else host.insertBefore(ghost, h);
    var pa = { x: a.x + Math.min(a.w * 0.5, 30), y: a.y + a.h * 0.55 }, off = { x: pa.x - a.x, y: pa.y - a.y };
    var pb = { x: b.x + b.w / 2 - a.w / 2 + off.x, y: b.y + b.h / 2 - a.h / 2 + off.y };
    var gt = function (p, r) { return 'translate(' + (p.x - off.x) + 'px,' + (p.y - off.y) + 'px) rotate(' + (r || 0) + 'deg)'; };
    ghost.style.opacity = '0';
    return anim(h, [{ transform: hp({ x: pa.x + 24, y: pa.y + 30 }) + ' scale(1)', opacity: 0 }, { transform: hp(pa) + ' scale(1)', opacity: 1 }], { duration: 520, easing: 'ease-out', fill: 'forwards' })
      .then(function () { return ok() ? anim(h, [{ transform: hp(pa) + ' scale(1)' }, { transform: hp(pa) + ' scale(.88)' }], { duration: 160, fill: 'forwards' }) : null; })
      .then(function () {
        if (!ok()) return null;
        anim(ghost, [{ transform: gt(pa, 0), opacity: 0 }, { transform: gt(pa, -3), opacity: 1 }], { duration: 140, fill: 'forwards' });
        if (lift) setTimeout(function () { if (ok()) srcEl.style.visibility = 'hidden'; }, 140);
        return sleep(160);
      })
      .then(function () {
        if (!ok()) return null;
        var opt = { duration: 900, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' };
        anim(ghost, [{ transform: gt(pa, -3), opacity: 1 }, { transform: gt(pb, -3), opacity: 1 }], opt);
        return anim(h, [{ transform: hp(pa) + ' scale(.88)' }, { transform: hp(pb) + ' scale(.88)' }], opt);
      })
      .then(function () {
        if (!ok()) return null;
        anim(ghost, [{ transform: gt(pb, -3), opacity: 1 }, { transform: gt(pb, 0), opacity: 0.9, offset: 0.4 }, { transform: gt(pb, 0), opacity: 0 }], { duration: 520, fill: 'forwards' });
        return anim(h, [{ transform: hp(pb) + ' scale(.88)' }, { transform: hp(pb) + ' scale(1)' }], { duration: 160, fill: 'forwards' });
      })
      .then(function () { return ok() ? sleep(380) : null; })
      .then(function () { return ok() ? anim(h, [{ transform: hp(pb), opacity: 1 }, { transform: hp({ x: pb.x + 14, y: pb.y + 18 }), opacity: 0 }], { duration: 340, easing: 'ease-in', fill: 'forwards' }) : null; });
  }
  function stopHand() {
    handGen++;
    playing = null;
    [hand, ring, ghost].forEach(function (e) { if (e && e.getAnimations) e.getAnimations().forEach(function (a) { a.cancel(); }); });
    if (hand) hand.style.opacity = '0';
    if (ghost) { ghost.remove(); ghost = null; }
  }
  // 一步里手一遍遍比划，直到这一步做完（或者玩家正在动手：按着屏幕时先不比划）
  var touching = false, lastTouch = 0;
  function handLoop(step, gen) {
    if (gen !== handGen) return;
    if (touching || Date.now() - lastTouch < 1200 || sheetOpen()) { setTimeout(function () { handLoop(step, gen); }, 300); return; }
    var p;
    if (step.drag) {
      if (anyFilled()) { hand.style.opacity = '0'; setTimeout(function () { handLoop(step, gen); }, 400); return; }
      var pr = step.drag(cur.lv);
      if (!pr) { setTimeout(function () { handLoop(step, gen); }, 400); return; }
      var a = box(pr.from), b = box(pr.to);
      if (!a || !b) { setTimeout(function () { handLoop(step, gen); }, 400); return; }
      if (still()) { hand.style.opacity = '1'; hand.style.transform = hp(center(a)); return; }
      p = dragOnce(layer, hand, pr.from, a, b, function () { return gen === handGen; });
    } else if (step.tap) {
      var t = box(T[step.tap](cur.lv));
      if (!t) { setTimeout(function () { handLoop(step, gen); }, 400); return; }
      var pt = { x: t.x + Math.min(t.w / 2, 70), y: t.y + Math.min(t.h / 2, 26) };
      if (still()) { hand.style.opacity = '1'; hand.style.transform = hp(pt); return; }
      p = tapOnce(layer, hand, ring, pt, function () { return gen === handGen; });
    } else return;
    p.then(function () { if (gen === handGen) setTimeout(function () { handLoop(step, gen); }, step.drag ? 700 : 900); });
  }

  // ---------- 压暗和亮出来的地方（B） ----------
  var mask = null, maskPath = null, holes = [], holeFrom = null, holeT0 = 0;
  function rr(b, r) {
    var x = b.x, y = b.y, w = b.w, h = b.h;
    r = Math.min(r, w / 2, h / 2);
    return 'M' + (x + r) + ' ' + y + 'H' + (x + w - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (x + w) + ' ' + (y + r) + 'V' + (y + h - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (x + w - r) + ' ' + (y + h) +
      'H' + (x + r) + 'A' + r + ' ' + r + ' 0 0 1 ' + x + ' ' + (y + h - r) + 'V' + (y + r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (x + r) + ' ' + y + 'Z';
  }
  function lerp(a, b, t) { return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t, h: a.h + (b.h - a.h) * t }; }
  function paintMask(target) {
    if (!mask) {
      mask = document.createElementNS(NS, 'svg');
      mask.setAttribute('class', 'jzg-mask');
      mask.setAttribute('preserveAspectRatio', 'none');
      mask.setAttribute('viewBox', '0 0 ' + geo.w + ' ' + geo.h);
      maskPath = document.createElementNS(NS, 'path');
      maskPath.setAttribute('fill-rule', 'evenodd');
      mask.appendChild(maskPath);
      layer.insertBefore(mask, layer.firstChild);
    }
    var t = still() ? 1 : Math.min(1, (Date.now() - holeT0) / 260), e = 1 - Math.pow(1 - t, 3);
    var shown = target.map(function (b, k) { var f = holeFrom && (holeFrom[k] || holeFrom[0]); return f && t < 1 ? lerp(f, b, e) : b; });
    holes = shown;
    var d = 'M-20 -20H' + (geo.w + 20) + 'V' + (geo.h + 20) + 'H-20Z';
    shown.forEach(function (b) { d += rr({ x: b.x - 6, y: b.y - 6, w: b.w + 12, h: b.h + 12 }, 18); });
    maskPath.setAttribute('d', d);
  }

  // ---------- 话框 ----------
  var tip = null, tipText = null, tipFoot = null, tipCount = null, tipNext = null, tipSkip = null, tipTail = null, tipSize = null;
  function makeTip() {
    tip = mk('div', 'jzg-tip', layer);
    tip.setAttribute('role', 'dialog');
    tip.setAttribute('aria-label', '新手指引');
    tipText = mk('p', 'jzg-text', tip);
    tipText.setAttribute('aria-live', 'polite');
    tipFoot = mk('div', 'jzg-foot', tip);
    tipCount = mk('span', 'jzg-count', tipFoot);
    tipSkip = mk('button', 'jzg-skip', tipFoot);
    tipSkip.type = 'button'; tipSkip.textContent = '跳过指引';
    tipSkip.addEventListener('click', function () { finish(true); });
    tipNext = mk('button', 'jzg-next', tipFoot);
    tipNext.type = 'button'; tipNext.textContent = '下一步';
    tipNext.addEventListener('click', function () { if (cur) go(cur.k + 1); });
    tipTail = mk('i', 'jzg-tail', tip);
  }
  function setTip(step, k, n) {
    if (!tip) makeTip();
    tipText.textContent = (VAR === 'A' && step.textA) || step.text;
    // 没有页数、没有“下一步”时（A 版），“跳过指引”跟在文字后面，话框矮一截，少挡点东西
    var compact = VAR !== 'B' && !step.explain;
    if (compact) tipText.appendChild(tipSkip); else tipFoot.insertBefore(tipSkip, tipNext);
    tipFoot.hidden = compact;
    tip.classList.toggle('is-compact', compact);
    tipCount.textContent = VAR === 'B' ? (k + 1) + ' / ' + n : '';
    tipCount.hidden = VAR !== 'B';
    tipNext.hidden = !step.explain;
    tip.classList.toggle('is-explain', !!step.explain);
    tip.classList.remove('is-in');
    void tip.offsetWidth;
    tip.classList.add('is-in');
    tipSize = null;
  }
  function overlap(a, b) {
    var w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return w > 0 && h > 0 ? w * h : 0;
  }
  // avoid：[{ b: 方框, k: 有多要紧 }]。上下两个位置各算一下挡住了多少，挑挡得少的；差不多时按 place 来
  var tipPick = null, tipT0 = 0; // 这一步话框放在哪（上下、左中右、宽窄），定下来就不再变
  var NARROW = 230, tipNarrow = 0; // A 的话框可以收窄一点，好给手拖积木让出路
  function measureTip() {
    tip.style.maxWidth = '';
    var r = { w: tip.offsetWidth, h: tip.offsetHeight };
    if (VAR === 'A') {
      tip.style.maxWidth = NARROW + 'px';
      r.nw = tip.offsetWidth; r.nh = tip.offsetHeight;
      tip.style.maxWidth = tipNarrow ? NARROW + 'px' : '';
    }
    return r;
  }
  function placeTip(anchor, place, avoid) {
    if (!tip || !anchor) return;
    if (!tipSize) tipSize = measureTip();
    var W = geo.w, H = geo.h, gap = 14, m = 10;
    var cx = anchor.x + Math.min(anchor.w / 2, 120);
    var prefUp = place === 'below' ? false : place === 'above' ? true : anchor.y + anchor.h / 2 > H / 2;
    // 对着锚点居中放在上面或下面，挑挡得少的（差不多时按 place）。A 里手要拖积木时，另外还能靠左、靠右、收窄，
    // 但要比居中少挡一大截才换（居中会挡住手拖积木的路时），平常还是居中
    var alt = (avoid || []).some(function (a) { return a.lane; }) || !!(tipPick && tipPick.alt);
    var sizes = [{ w: tipSize.w, h: tipSize.h, n: 0 }];
    if (alt && tipSize.nw && tipSize.nw < tipSize.w - 8) sizes.push({ w: tipSize.nw, h: tipSize.nh, n: 1 });
    var best = null, keep = null;
    sizes.forEach(function (sz) {
      var w = sz.w, h = sz.h, xc = Math.max(m, Math.min(W - w - m, cx - w / 2)), xs = alt ? [xc, m, W - w - m] : [xc];
      [prefUp, !prefUp].forEach(function (u, ui) {
        var yy = Math.max(m, Math.min(H - h - m, u ? anchor.y - gap - h : anchor.y + anchor.h + gap));
        xs.forEach(function (xx, xi) {
          var r = { x: xx, y: yy, w: w, h: h }, c = overlap(r, anchor) * 10 + (ui ? 400 : 0) + (xi && xx !== xc ? 2500 : 0) + sz.n * 2500;
          (avoid || []).forEach(function (a) { c += overlap(r, a.b) * a.k; });
          var o = { c: c, x: xx, y: yy, w: w, up: u, xi: xi, n: sz.n };
          if (!best || c < best.c) best = o;
          if (tipPick && tipPick.up === u && tipPick.xi === xi && tipPick.n === sz.n) keep = o;
        });
      });
    });
    // 一步刚开始界面还在动，每帧重挑；过了这一会儿就定住，玩家放积木、拖东西时话框不跟着跳
    if (tipPick && tipPick.w === W && tipPick.h === H && keep) best = keep;
    else if (Date.now() - tipT0 > 700) tipPick = { w: W, h: H, up: best.up, xi: best.xi, n: best.n, alt: alt };
    if (best.n !== tipNarrow) { tipNarrow = best.n; tip.style.maxWidth = tipNarrow ? NARROW + 'px' : ''; }
    var x = best.x, y = best.y, up = best.up;
    tip.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
    tip.classList.toggle('is-up', up);
    tipTail.style.left = Math.max(18, Math.min(best.w - 18, cx - x)) + 'px';
  }

  // ---------- 玩家自己拖的积木画在话框上面 ----------
  // 游戏把拖着的积木（还有松手后滑进空格、被换下来滑回去的）画成 .jz-ghost，在指引层下面，会被话框盖住。
  // 指引开着时，每一帧照它的样子（同样的 class 和字、大小、转角、透明度）在指引层里画一份，叠在话框上面（z-index 2）；
  // 游戏里原来那块先藏起来（html.jzg-mirroring），免得两份叠在一起影子变深。游戏的状态和判定都不碰。
  var mirrors = [];
  function mirrorGhosts() {
    var src = PAGE === 'main' && layer ? qa('.jz-ghost') : [];
    document.documentElement.classList.toggle('jzg-mirroring', src.length > 0);
    while (mirrors.length > src.length) mirrors.pop().remove();
    if (!src.length) return;
    var gh = layer.querySelector('.jzg-ghosthost');
    if (!gh) { gh = mk('div', 'jd jzg-ghosthost'); layer.insertBefore(gh, layer.firstChild); }
    src.forEach(function (g, i) {
      var m = mirrors[i];
      if (!m || !m.parentNode) { m = mirrors[i] = mk('div', '', gh); m.setAttribute('aria-hidden', 'true'); }
      var cls = g.className + ' jzg-mirror';
      if (m.className !== cls) m.className = cls;
      if (m._html !== g.innerHTML) { m._html = g.innerHTML; m.innerHTML = g.innerHTML; }
      var b = box(g), cs = getComputedStyle(g), w = g.offsetWidth, h = g.offsetHeight;
      if (!b) { m.style.display = 'none'; return; }
      // 位置用外框的中心（转了角也不变），转角、缩放用算好的 transform 去掉平移那部分
      var mt = /^matrix\(([^)]+)\)/.exec(cs.transform || ''), lin = 'none';
      if (mt) { var v = mt[1].split(','); lin = 'matrix(' + [v[0], v[1], v[2], v[3], 0, 0].join(',') + ')'; }
      m.style.cssText = 'position:absolute;left:' + (b.x + b.w / 2 - w / 2) + 'px;top:' + (b.y + b.h / 2 - h / 2) + 'px;width:' + w + 'px;height:' + h + 'px;margin:0;'
        + 'transform:' + lin + ';opacity:' + cs.opacity + ';transition:none;animation:none;pointer-events:none;z-index:2';
    });
  }

  // ---------- 一次指引 ----------
  var cur = null; // { lv, flow, k, st, t0 }
  function begin(lv) {
    ensureLayer();
    syncLayer();
    if (VAR === 'C') { showCard(lv); return; }
    cur = { lv: lv, flow: flowOf(lv.mode), k: -1, st: {} };
    if (!hand) { hand = mk('div', 'jzg-hand', layer); hand.innerHTML = HAND; ring = mk('div', 'jzg-ring', layer); }
    layer.classList.add('is-on');
    go(0);
    raf(tick);
  }
  function go(k) {
    if (!cur) return;
    if (k >= cur.flow.length) { finish(false); return; }
    var step = cur.flow[k];
    cur.k = k; cur.st = {}; tipPick = null; tipT0 = Date.now();
    if (step.start) step.start(cur.st);
    stopHand();
    var els = (step.hole || []).map(function (n) { return T[n] ? T[n](cur.lv) : null; }).filter(Boolean);
    reveal(els);
    setTip(step, k, cur.flow.length);
    holeFrom = holes.length ? holes.slice() : null; holeT0 = Date.now();
    if (VAR === 'A' && (step.drag || step.tap)) { var gen = handGen; setTimeout(function () { if (cur && cur.k === k) handLoop(step, gen); }, 650); }
  }
  function tick() {
    if (!cur) return;
    var lv = curLevel();
    if (!lv || lv.id !== cur.lv.id) { abort(); return; }
    if (sheetOpen()) { finish(false); return; }
    syncLayer();
    mirrorGhosts();
    var flow = cur.flow, step = flow[cur.k];
    // 前面做过的一步又不成立了（比如把积木都取下来了），回到那一步
    for (var j = 0; j < cur.k; j++) {
      if (flow[j].done && !flow[j].start && !flow[j].done(cur.st)) { go(j); return raf(tick); }
    }
    if (step.done && step.done(cur.st)) { go(cur.k + 1); return raf(tick); }
    var els = (step.hole || []).map(function (n) { return T[n] ? T[n](cur.lv) : null; }).filter(Boolean);
    var bs = els.map(box).filter(Boolean);
    if (step.merge && bs.length) bs = [union(bs)];
    if (VAR === 'B' && bs.length) paintMask(bs);
    var an = box(T[step.anchor] ? T[step.anchor](cur.lv) : els[0]) || bs[0];
    placeTip(an, step.place, avoidFor(bs));
    raf(tick);
  }
  // 话框别挡的东西。B：亮出来的地方（别的都压暗了）。A：这一步要点要拖的地方最要紧，其次是底下那排按钮，再次是原话、较真的话、题目
  var READ = ['orig', 'jz', 'task'];
  function avoidFor(bs) {
    var out = bs.map(function (b) { return { b: b, k: VAR === 'B' ? 5 : 4 }; });
    if (VAR === 'B') return out;
    var add = function (el, k) { var b = box(el); if (b) out.push({ b: b, k: k }); };
    add(PAGE === 'main' ? q1('.mo-level .mo-tray') : q1('.jz-bar'), 2);
    if (PAGE === 'ai') add(q1('.jz-main .jz-try'), 3); // 演示版里“试试这些写法”的按钮
    // A 里手拖积木要走的那一路（从积木到空格围起来的一块），话框别挡在路上
    var step = cur.flow[cur.k];
    if (step && step.drag && !anyFilled()) {
      var pr = step.drag(cur.lv), a = pr && box(pr.from), b = pr && box(pr.to);
      if (a && b) out.push({ b: union([a, b]), k: 6, lane: true });
    }
    READ.forEach(function (n) { add(T[n](cur.lv), 1); });
    return out;
  }
  function teardown() {
    stopHand();
    cur = null;
    mirrors = [];
    document.documentElement.classList.remove('jzg-mirroring');
    if (layer) { layer.classList.remove('is-on'); layer.innerHTML = ''; }
    hand = ring = ghost = tip = mask = maskPath = null;
    holes = []; holeFrom = null;
  }
  function finish(skipped) { var c = cur; if (c) markSeen(c.lv.mode); teardown(); if (skipped) lastLevel = c ? c.lv.id : lastLevel; }
  function abort() { teardown(); lastLevel = null; }

  // ---------- 说明卡（C） ----------
  var CARDS = {
    build: { title: '说准它', lines: ['先读原话。', '把积木拖进空格（点一下也行），拼一句意思一模一样的话。', '点“检查”。说得不准，较真会摆一种情况反驳你；改到他挑不出毛病，就过关。'], mini: 'build' },
    hunt: { title: '挑错', lines: ['这回较真来说，他把原话的意思理解错了。', '点格子摆一种情况：原话成立，较真的说法却不成立。', '摆好了，点“就是这种情况！”。'], mini: 'hunt' },
    cmd: { title: '说服较真', lines: ['较真不信你说的话。', '挑理由卡放进框里，不用三格都填。', '点“说服较真”。理由够了，较真就照着写证明，交给 Lean 检查。'], mini: 'cmd' },
    ai: { title: '用自己的话说服较真', lines: ['这回没有理由卡，用你自己的话写理由。', '一步一步推，用“所以”连起来。', '较真把你的话翻成 Lean，对不对由 Lean 判。'], mini: 'ai' },
    claims: { title: '换你较真', lines: ['较真下结论，你来找漏洞。', '点人物下面的牌子，摆一种和场景都对得上、较真的结论却不成立的情况。', '找不到漏洞，就点“这句没毛病”。'], mini: 'claims' },
  };
  var card = null, miniGen = 0;
  function showCard(lv) {
    var C = CARDS[lv.mode];
    if (!C) return;
    cur = { lv: lv, card: true };
    layer.classList.add('is-on');
    card = mk('div', 'jzg-cardwrap', layer);
    var scrim = mk('div', 'jzg-scrim', card);
    var sh = mk('div', 'jzg-card', card);
    sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.setAttribute('aria-label', '怎么玩：' + C.title);
    mk('div', 'jzg-grip', sh);
    var hd = mk('div', 'jzg-chead', sh);
    mk('div', 'jzg-ckicker', hd).textContent = '新玩法 · 怎么玩';
    mk('h2', 'jzg-ctitle', hd).textContent = C.title;
    var mini = mk('div', 'jzg-mini', sh);
    mini.setAttribute('aria-hidden', 'true');
    var ol = mk('ol', 'jzg-clist', sh);
    C.lines.forEach(function (t) { mk('li', '', ol).textContent = t; });
    var btn = mk('button', 'jzg-cbtn', sh);
    btn.type = 'button'; btn.textContent = '我来试试';
    var close = function () {
      if (!card) return;
      miniGen++;
      markSeen(lv.mode);
      var c = card; card = null;
      c.classList.add('is-closing');
      setTimeout(function () { teardown(); }, still() ? 0 : 180);
    };
    btn.addEventListener('click', close);
    scrim.addEventListener('click', close);
    buildMini(mini, C.mini);
    // 焦点放在卡片本身（不放按钮上，免得一打开就出现一圈焦点框）；Esc、回车都能关
    sh.tabIndex = -1;
    sh.addEventListener('keydown', function (e) { if (e.key === 'Escape' || (e.key === 'Enter' && e.target === sh)) { e.preventDefault(); close(); } });
    setTimeout(function () { try { sh.focus({ preventScroll: true }); } catch (e) { /* 老浏览器 */ } }, 50);
    var watch = function () {
      if (!card) return;
      var now = curLevel();
      if (!now || now.id !== lv.id) { miniGen++; teardown(); lastLevel = null; return; }
      syncLayer();
      raf(watch);
    };
    raf(watch);
  }
  // 卡片上的小动画：一个缩小的、简化的界面，手在上面比划一遍，停一下，重来
  function el(tag, cls, parent, text, style) { var e = mk(tag, cls, parent); if (text != null) e.textContent = text; if (style) e.setAttribute('style', style); return e; }
  function buildMini(box0, kind) {
    var gen = ++miniGen, st = still();
    var stage = el('div', 'm-stage', box0);
    var h = el('div', 'jzg-hand is-mini', stage); h.innerHTML = HAND;
    var rg = el('div', 'jzg-ring', stage);
    var rect = function (e) { var a = stage.getBoundingClientRect(), r = e.getBoundingClientRect(), s = a.width / (stage.offsetWidth || 1) || 1; return { x: (r.left - a.left) / s, y: (r.top - a.top) / s, w: r.width / s, h: r.height / s }; };
    var alive = function () { return gen === miniGen && !!card; };
    var tapEl = function (e) { var b = rect(e); return tapOnce(stage, h, rg, { x: b.x + b.w / 2, y: b.y + b.h / 2 }, alive); };
    var dragEl = function (src, dst) { return dragOnce(stage, h, src, rect(src), rect(dst), alive, true); };
    var scene = MINI[kind](stage, el);
    var run = function () {
      if (!alive()) return;
      scene.reset();
      if (st) { scene.end(); return; }
      var p = sleep(500);
      scene.script.forEach(function (a) {
        p = p.then(function () {
          if (!alive()) return null;
          if (a[0] === 'drag') return dragEl(a[1], a[2]).then(function () { if (alive() && a[3]) a[3](); });
          if (a[0] === 'tap') return tapEl(a[1]).then(function () { if (alive() && a[2]) a[2](); });
          if (a[0] === 'type') return a[1]();
          if (a[0] === 'wait') return sleep(a[1]);
          return null;
        });
      });
      p.then(function () { return alive() ? sleep(1600) : null; }).then(run);
    };
    run();
  }
  var MINI = {
    build: function (s, e) {
      var row = e('div', 'm-sent', s);
      var s1 = e('span', 'm-slot', row, '谁'), s2 = e('span', 'm-slot', row, '怎么样'); e('span', 'm-glue', row, '。');
      var bank = e('div', 'm-bank', s);
      var b1 = e('span', 'm-chip is-dark', bank, '有人'), b2 = e('span', 'm-chip', bank, '倒过垃圾');
      var go = e('span', 'm-btn', s, '检查');
      var say = e('div', 'm-say', s, '太松了！');
      var put = function (slot, chip, dark) { slot.textContent = chip.textContent; slot.className = 'm-slot is-full' + (dark ? ' is-dark' : ''); chip.style.visibility = 'hidden'; };
      return {
        reset: function () { s1.textContent = '谁'; s2.textContent = '怎么样'; s1.className = s2.className = 'm-slot'; b1.style.visibility = b2.style.visibility = ''; go.classList.remove('is-on'); say.classList.remove('is-on'); },
        end: function () { put(s1, b1, true); put(s2, b2); go.classList.add('is-on'); say.classList.add('is-on'); },
        script: [['drag', b1, s1, function () { put(s1, b1, true); }], ['drag', b2, s2, function () { put(s2, b2); go.classList.add('is-on'); }], ['tap', go, function () { say.classList.add('is-on'); }]],
      };
    },
    hunt: function (s, e) {
      var grid = e('div', 'm-grid', s), cells = [];
      for (var i = 0; i < 9; i++) cells.push(e('span', 'm-cell', grid, '×'));
      var go = e('span', 'm-btn is-on', s, '就是这种情况！');
      var say = e('div', 'm-say', s, '被你抓到了！');
      var on = function (c) { c.className = 'm-cell is-on'; c.textContent = '能开'; };
      return {
        reset: function () { cells.forEach(function (c) { c.className = 'm-cell'; c.textContent = '×'; }); say.classList.remove('is-on'); },
        end: function () { on(cells[0]); on(cells[4]); on(cells[8]); say.classList.add('is-on'); },
        script: [['tap', cells[0], function () { on(cells[0]); }], ['tap', cells[4], function () { on(cells[4]); }], ['tap', cells[8], function () { on(cells[8]); }], ['tap', go, function () { say.classList.add('is-on'); }]],
      };
    },
    cmd: function (s, e) {
      var bx = e('div', 'm-why is-col', s);
      e('span', 'm-k', bx, '因为');
      var w1 = e('span', 'm-slot is-wide', bx, '理由'), w2 = e('span', 'm-slot is-wide', bx, '理由');
      e('span', 'm-k is-so', bx, '所以……');
      var bank = e('div', 'm-bank is-cards is-col', s);
      var c1 = e('span', 'm-chip', bank, '理由卡'), c2 = e('span', 'm-chip', bank, '理由卡');
      var go = e('span', 'm-btn', s, '说服较真');
      var say = e('div', 'm-say is-r', s, '我信了！');
      var put = function (slot, chip) { slot.textContent = '理由卡'; slot.className = 'm-slot is-wide is-full'; chip.style.visibility = 'hidden'; };
      return {
        reset: function () { [w1, w2].forEach(function (w) { w.textContent = '理由'; w.className = 'm-slot is-wide'; }); c1.style.visibility = c2.style.visibility = ''; go.classList.remove('is-on'); say.classList.remove('is-on'); },
        end: function () { put(w1, c1); put(w2, c2); go.classList.add('is-on'); say.classList.add('is-on'); },
        script: [['drag', c1, w1, function () { put(w1, c1); go.classList.add('is-on'); }], ['drag', c2, w2, function () { put(w2, c2); }], ['tap', go, function () { say.classList.add('is-on'); }]],
      };
    },
    ai: function (s, e) {
      var bx = e('div', 'm-write', s);
      e('span', 'm-k', bx, '因为');
      var ta = e('div', 'm-ta', bx);
      var go = e('span', 'm-btn', s, '说服较真');
      var say = e('div', 'm-say is-bl', s, '我看看……');
      var full = '小明、小红手上没口子，所以……';
      var typing = function () {
        var k = 0;
        return new Promise(function (done) {
          var step = function () {
            if (!card) return done();
            k += 1; ta.textContent = full.slice(0, k);
            if (k < full.length) setTimeout(step, 70); else { go.classList.add('is-on'); done(); }
          };
          step();
        });
      };
      return {
        reset: function () { ta.textContent = ''; ta.classList.remove('is-on'); go.classList.remove('is-on'); say.classList.remove('is-on'); },
        end: function () { ta.textContent = full; ta.classList.add('is-on'); go.classList.add('is-on'); say.classList.add('is-on'); },
        script: [['tap', ta, function () { ta.classList.add('is-on'); }], ['wait', 120], ['type', typing], ['tap', go, function () { say.classList.add('is-on'); }]],
      };
    },
    claims: function (s, e) {
      var row = e('div', 'm-folk', s), tags = [];
      ['小明', '小红', '小刚'].forEach(function (n) {
        var c = e('div', 'm-pers', row);
        e('b', '', c, n);
        tags.push(e('span', 'm-tag' + (n === '小明' ? ' is-on' : ''), c, n === '小明' ? '淋了雨' : '没淋雨'));
      });
      var go = e('span', 'm-btn is-on', s, '就是这种情况！');
      var ok = e('span', 'm-btn is-ghost', s, '这句没毛病');
      var say = e('div', 'm-say', s, '被你找到漏洞了！');
      return {
        reset: function () { tags[0].className = 'm-tag is-on'; tags[0].textContent = '淋了雨'; say.classList.remove('is-on'); },
        end: function () { tags[0].className = 'm-tag'; tags[0].textContent = '没淋雨'; say.classList.add('is-on'); },
        script: [['tap', tags[0], function () { tags[0].className = 'm-tag'; tags[0].textContent = '没淋雨'; }], ['tap', go, function () { say.classList.add('is-on'); }]],
        ok: ok,
      };
    },
  };
  // ---------- 什么时候开始 ----------
  var lastLevel = null;
  // 玩家自己按住拖东西（挪了 6 像素以上，和游戏里算拖动的一样）时，话框不接鼠标：不挡游戏找手指下面是哪个空格
  // （游戏用 elementFromPoint）；松手后等积木滑完再恢复。拖着的积木由 mirrorGhosts 画在话框上面
  var downAt = null, dragOffT = 0;
  function dragging(on) {
    clearTimeout(dragOffT);
    if (!layer) return;
    if (on) layer.classList.add('is-dragging');
    else dragOffT = setTimeout(function () { if (!touching && layer) layer.classList.remove('is-dragging'); }, 250);
  }
  document.addEventListener('pointermove', function (e) {
    if (!touching || !downAt || downAt.onTip) return;
    if (Math.abs(e.clientX - downAt.x) + Math.abs(e.clientY - downAt.y) >= 6) dragging(true);
  }, true);
  document.addEventListener('pointerdown', function (e) {
    touching = true; lastTouch = Date.now();
    downAt = { x: e.clientX, y: e.clientY, onTip: !!(tip && tip.contains(e.target)) };
    if (!cur || cur.card || VAR !== 'A' || !hand || (tip && tip.contains(e.target))) return;
    var k = cur.k, step = cur.flow[k];
    stopHand();
    if (step && (step.drag || step.tap)) { var gen = handGen; setTimeout(function () { if (cur && cur.k === k) handLoop(step, gen); }, 300); }
  }, true);
  document.addEventListener('pointerup', function () { touching = false; lastTouch = Date.now(); downAt = null; dragging(false); }, true);
  document.addEventListener('pointercancel', function () { touching = false; downAt = null; dragging(false); }, true);
  function watch() {
    if (!cur) {
      var lv = curLevel();
      if (!lv) lastLevel = null;
      else if (lv.id !== lastLevel) {
        lastLevel = lv.id;
        if (!seen(lv.mode, lv.id) && !sheetOpen()) {
          var id = lv.id;
          setTimeout(function () { var now = curLevel(); if (!cur && now && now.id === id && !sheetOpen()) begin(now); }, 700); // 等进关的动画走完
        }
      }
    }
    setTimeout(watch, 250);
  }
  window.addEventListener('resize', function () { tipSize = null; });
  // 给测试和对比页用：现在是哪种样子、正在带哪种玩法
  window.JZGUIDE = {
    variant: VAR,
    get active() { return cur ? cur.lv.mode : null; },
    get step() { return cur && !cur.card ? cur.k : -1; },
    skip: function () { if (card) { miniGen++; markSeen(cur.lv.mode); card = null; teardown(); } else finish(true); },
    reset: function () { try { localStorage.removeItem(KEY); } catch (e) { /* 同上 */ } forcedSeen = {}; lastLevel = null; },
  };
  watch();
})();
