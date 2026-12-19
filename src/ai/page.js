// 《较真》AI 关的界面（第四章，第 26 关起，不用框架）。数据在 window.JZ_AI，打包时由 build/build-ai.mjs 写进来：
//   levels（每关的场景、提示、演示的几句话……）、text（判定的标题和说明）。
// 网页里有 <meta name="jz-ai" content="接口地址"> 时（服务器放这个页面时自动加上：本机的 server/server.mjs 加 /api/ai，
// play.s2i2.si 上加 /jiaozhen/api/ai），玩家写的理由发给服务器：
//   较真（Claude）翻成 Lean，Lean 判定、复查，结果一段段流回来（NDJSON，见 server/ai/persuade.mjs），这里边收边画。
// 没有这个 meta 时（双击打开的文件、claude.ai 上的页面）是演示版：只能试几句事先跑好的话，较真的话也是事先写好的。
// 网页里有 <meta name="jz-home" content="主游戏的地址"> 时（和主游戏放在一起时加，play.s2i2.si 上是 /jiaozhen/），
// 左上角有回到开始页的按钮，最后一关过了点“看看成绩”回主游戏的结束页（地址后面加 #end）。没有就只在这一页里玩。
// 打开哪一关：地址里有 ?l=关卡 id 就开那一关，不然开第一个还没过、也没跳过的关（都玩完了就开第一关）。
// 成绩记在浏览器里（jiaozhen_ai_rec，格式见下面的 newLevel），主游戏的结束页读它，把 AI 关也列进成绩和“复制结果”。
// 玩家写的字一律用 textContent 放进页面，不当 HTML。
(function () {
  'use strict';
  var D = window.JZ_AI, T = D.text, K = T.kinds, LEVELS = D.levels;
  var meta = document.querySelector('meta[name="jz-ai"]');
  var API = meta && meta.getAttribute('content');
  var DEMO = !API;
  var homeMeta = document.querySelector('meta[name="jz-home"]');
  var HOME = (homeMeta && homeMeta.getAttribute('content')) || '';

  // ---------- 小工具 ----------
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    for (var k in attrs || {}) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    (kids || []).forEach(function (c) {
      if (c == null || c === false) return;
      el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return el;
  }
  // 只用来放页面自己的图（字符串里没有玩家写的东西）
  function art(markup) { var t = document.createElement('template'); t.innerHTML = markup.trim(); return t.content.firstChild; }
  function empty(el) { while (el.firstChild) el.removeChild(el.firstChild); }
  function store(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* 不让存就算了 */ } }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  // 存在浏览器里的键名都以 jiaozhen_ 开头（2026-12-15 起，play.s2i2.si 上以后有别的游戏，大家共用一个 localStorage）。
  // 以前叫 jiaozhen-ai-sid、jiaozhen-ai-passed-<关>、jiaozhen-ai-draft-<关>：先搬到新键名（新键名已经有了就不覆盖），再删掉旧的
  (function moveOld() {
    try {
      var old = [];
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^jiaozhen-ai-(sid$|passed-|draft-)/.test(k)) old.push(k); }
      old.forEach(function (k) {
        var nk = k === 'jiaozhen-ai-sid' ? 'jiaozhen_ai_sid' : k.replace(/^jiaozhen-ai-(passed|draft)-/, 'jiaozhen_ai_$1_');
        if (localStorage.getItem(nk) === null) localStorage.setItem(nk, localStorage.getItem(k));
        localStorage.removeItem(k);
      });
    } catch (e) { /* 不让存就算了，旧的留着 */ }
  })();
  var norm = function (s) { return String(s || '').replace(/\s+/g, ''); };
  var still = function () { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); };

  // ---------- 成绩（jiaozhen_ai_rec）----------
  // { v: 1, levels: { 关卡 id: { t0 第一次进关, tEnd 过关或跳过的时间（毫秒）, attempts 交了几次（判出结果的才算）, hints 看了几条提示,
  //   passed, skipped, log: ['玩家写的话（截短）✓' 或 '……✗理由还不够'] } } }
  // 主游戏（build/build-d.mjs 的 JZNEXT）只读它，“换下一位试玩者”时连同 jiaozhen_ai_ 开头的别的键一起删掉。
  var RKEY = 'jiaozhen_ai_rec';
  function newLevel() { return { t0: null, tEnd: null, attempts: 0, hints: 0, passed: false, skipped: false, log: [] }; }
  function readRec() {
    var r = null;
    try { r = JSON.parse(load(RKEY) || 'null'); } catch (e) { r = null; }
    if (!r || typeof r !== 'object' || !r.levels || typeof r.levels !== 'object') r = { v: 1, levels: {} };
    // 2026-12-19 以前只记了过没过（jiaozhen_ai_passed_<关> = '1'）：搬进来，再删掉
    LEVELS.forEach(function (L) {
      var k = 'jiaozhen_ai_passed_' + L.id;
      if (load(k) === '1') { lvOf(r, L.id).passed = true; store(k, null); store(RKEY, JSON.stringify(r)); }
    });
    return r;
  }
  function lvOf(r, id) {
    var x = r.levels[id];
    if (!x || typeof x !== 'object') x = r.levels[id] = newLevel();
    if (!Array.isArray(x.log)) x.log = [];
    return x;
  }
  function rec(id) { return lvOf(readRec(), id); }
  // 改一关的成绩：每次都重新读一遍（主游戏在别的标签页里可能清掉了），改完存回去
  function upd(id, fn) { var r = readRec(); fn(lvOf(r, id)); store(RKEY, JSON.stringify(r)); }
  function isDone(id) { var x = rec(id); return !!(x.passed || x.skipped); }
  function clip(s, n) { var t = String(s || '').replace(/[\s；;]+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; }

  // 匿名编号：和主游戏用同一个（主游戏的记录 jiaozhen_d_v2 里的 sid），后台就能把一个人的 AI 关作答和前 25 关对上；
  // 主游戏还没有编号时（比如直接打开这一页）用自己的 jiaozhen_ai_sid
  var SID_OK = /^[A-Za-z0-9_-]{8,80}$/;
  function sid() {
    try { var m = JSON.parse(load('jiaozhen_d_v2') || 'null'); if (m && typeof m.sid === 'string' && SID_OK.test(m.sid)) return m.sid; } catch (e) { /* 读不出来就用自己的 */ }
    var s = load('jiaozhen_ai_sid');
    if (!s || !SID_OK.test(s)) { s = 'a' + Math.random().toString(36).slice(2) + Date.now().toString(36); store('jiaozhen_ai_sid', s); }
    return s;
  }

  // ---------- 图 ----------
  var FACES = {
    smug: { bl: 'M27 33 Q35 26 43 31', br: 'M57 37 Q65 35 73 37', el: 'M28 44 L42 44 Q42 51 35 51 Q28 51 28 44 Z', er: 'M58 44 L72 44 Q72 51 65 51 Q58 51 58 44 Z', m: 'M39 61 Q52 68 64 57', spark: 1 },
    meh: { bl: 'M27 37 L42 32', br: 'M73 37 L58 32', el: 'M29 47 L41 47', er: 'M59 47 L71 47', m: 'M41 62 Q45.5 59 50 62 Q54.5 65 59 62', sweat: 1 },
  };
  function head(face, w) {
    var f = FACES[face];
    return art('<svg viewBox="0 0 128 112" width="' + w + '" height="' + Math.round(w * 112 / 128) + '" aria-hidden="true" style="flex:none">' +
      '<path d="M64 4 V16" stroke="#1E1E1E" stroke-width="3" stroke-linecap="round"/><circle cx="64" cy="6" r="5" fill="#D23F24" stroke="#1E1E1E" stroke-width="2.5"/>' +
      '<path d="M64 16 C92 16 110 34 110 58 C110 84 90 100 64 100 C52 100 42 97 34 91 L18 100 L23 83 C18 76 17 67 17 58 C17 34 36 16 64 16 Z" fill="#1E1E1E"/>' +
      '<ellipse cx="64" cy="58" rx="37" ry="31" fill="#FFFFFF"/>' +
      '<g transform="translate(27 25) scale(0.74)" fill="none" stroke="#1E1E1E" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="' + f.bl + '"/><path d="' + f.br + '"/><path d="' + f.el + '" fill="#1E1E1E"/><path d="' + f.er + '" fill="#1E1E1E"/><path d="' + f.m + '"/>' +
      (f.spark ? '<path d="M88 14 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5 Z" fill="#D23F24" stroke="#D23F24" stroke-width="2"/>' : '') +
      (f.sweat ? '<path d="M86 28 Q93 38 86 42 Q79 38 86 28 Z" fill="#FFFFFF" stroke-width="2"/>' : '') +
      '</g></svg>');
  }
  var HAIR = [
    { d: 'M14 14 L17 7 L20 12 L24 5 L28 12 L31 7 L34 14', f: 'none' },
    { d: 'M14 17 Q15 6 24 7 Q33 6 34 17 Q29 11 24 12 Q19 11 14 17 Z M20 4 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 Z', f: '#1E1E1E' },
    { d: 'M13 15 Q14 4 24 4 Q34 4 35 15 Z M34 14 L42 15', f: '#1E1E1E' },
  ];
  function person(k, size) {
    var hr = HAIR[k % HAIR.length];
    return art('<svg viewBox="0 0 48 48" width="' + size + '" height="' + size + '" aria-hidden="true"><path d="M8 47 Q8 32 24 32 Q40 32 40 47" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2"/>' +
      '<circle cx="24" cy="18" r="10" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2"/><circle cx="20.5" cy="19" r="1.4" fill="#1E1E1E"/><circle cx="27.5" cy="19" r="1.4" fill="#1E1E1E"/>' +
      '<path d="' + hr.d + '" fill="' + hr.f + '" stroke="#1E1E1E" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>');
  }
  // 情况图上每件事的小图标（src/levels-ai.mjs 里 attrs 的 icon；不成立时用 iconOff，没写就同一个）
  var ICON = {
    vase: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M5.5 1.8 H10.5 M6.3 1.8 V4 C3.8 5 3.2 8.6 4.3 11.2 C5 13 6.2 14.2 8 14.2 C9.8 14.2 11 13 11.7 11.2 C12.8 8.6 12.2 5 9.7 4 V1.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    hand: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M4.6 14 V6.2 a1.1 1.1 0 0 1 2.2 0 V8.6 V3.6 a1.1 1.1 0 0 1 2.2 0 V8.4 V4.6 a1.1 1.1 0 0 1 2.2 0 V10 Q11.2 14 8.2 14 Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    tree: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><circle cx="8" cy="6.2" r="4.4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 10.6 V14.6 M5.2 14.6 H10.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    bus: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><rect x="2.4" y="2.2" width="11.2" height="9.6" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M2.4 7.2 H13.6" stroke="currentColor" stroke-width="1.4"/><circle cx="5.3" cy="13.4" r="1.3" fill="currentColor"/><circle cx="10.7" cy="13.4" r="1.3" fill="currentColor"/></svg>',
    bike: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><circle cx="3.8" cy="11" r="2.6" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="12.2" cy="11" r="2.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3.8 11 L6.4 5.6 H10.6 L12.2 11 M6.4 5.6 L8.4 11 L10.6 5.6 M5.4 3.8 H7.6 M10.6 5.6 L10 3.6 H11.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    clock: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 4.4 V8 L10.6 9.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    cake: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M2.2 14 V8.6 L13.8 5.6 V14 Z M2.2 8.6 L9.4 3 L13.8 5.6 M2.2 11.2 L13.8 9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
    say: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M2.2 3 H13.8 V10.6 H7.4 L4.4 13.4 V10.6 H2.2 Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  };
  // 场景卡片上人物旁边的小图（每关的 art）
  var ART = {
    park: '<svg viewBox="0 0 30 28" width="30" height="28" aria-hidden="true" style="margin-bottom:16px"><path d="M15 26 V17" stroke="#1E1E1E" stroke-width="2" stroke-linecap="round"/><path d="M15 3 C21 3 24 7.5 23.2 11.5 C25.5 13.5 24 18 19.5 17.6 H10.5 C6 18 4.5 13.5 6.8 11.5 C6 7.5 9 3 15 3 Z" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2" stroke-linejoin="round"/><path d="M3 26.5 H27" stroke="#1E1E1E" stroke-width="2" stroke-linecap="round"/></svg>',
    bus: '<svg viewBox="0 0 30 28" width="30" height="28" aria-hidden="true" style="margin-bottom:16px"><path d="M8 1.5 L6.8 4.5 M15 1 L13.8 4 M22 1.5 L20.8 4.5" stroke="#1E1E1E" stroke-width="1.6" stroke-linecap="round"/><rect x="4" y="8" width="22" height="14" rx="3" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2"/><path d="M4 14.5 H26 M11.3 8 V14.5 M18.6 8 V14.5" stroke="#1E1E1E" stroke-width="1.6"/><circle cx="9.5" cy="23" r="2.4" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2"/><circle cx="20.5" cy="23" r="2.4" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2"/></svg>',
    cake: '<svg viewBox="0 0 30 28" width="30" height="28" aria-hidden="true" style="margin-bottom:16px"><path d="M3.5 25 V15.5 L26.5 10 V25 Z" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2" stroke-linejoin="round"/><path d="M3.5 20 L26.5 16" stroke="#1E1E1E" stroke-width="1.6"/><path d="M3.5 15.5 L17.5 5 L26.5 10" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2" stroke-linejoin="round"/><circle cx="17.8" cy="4" r="2.3" fill="#D23F24" stroke="#1E1E1E" stroke-width="1.6"/></svg>',
    vase: '<svg viewBox="0 0 30 28" width="30" height="28" aria-hidden="true" style="margin-bottom:16px"><path d="M10 2 H18 M11.2 2 V5 C7.5 6.5 6.6 11 8 15 L9.4 17.6 L12 15.6 L14 18.4 L16.4 15.8 L19 17.4 C20.6 12.2 20 6.8 16.8 5 V2" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><path d="M4 27 L6.6 23.2 L9.4 27 Z M15 27 L17.2 23.8 L20.8 27 Z M23 27 L24.8 24.6 L27 27 Z" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  };
  var BACK = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5 L8 12 L15 19" fill="none" stroke="#1E1E1E" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var STAMP = '<div class="jz-stamp"><svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><circle cx="60" cy="60" r="54" fill="#FFFFFF" stroke="#D23F24" stroke-width="5"/><circle cx="60" cy="60" r="45" fill="none" stroke="#D23F24" stroke-width="1.8"/><path d="M45 36 L55 46 L75 27" fill="none" stroke="#D23F24" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(60 60) scale(.86) translate(-60 -60)"><text x="60" y="74" text-anchor="middle" font-size="25" font-weight="900" fill="#D23F24">Lean</text><text x="60" y="94" text-anchor="middle" font-size="15" font-weight="800" fill="#D23F24">检查通过</text></g></svg></div>';
  function dots() { return h('span', { class: 'jz-dots', 'aria-hidden': 'true' }, [h('i'), h('i'), h('i')]); }
  function wait(text) { return h('div', { class: 'jz-wait jz-fade' }, [text, dots()]); }
  function mark(text, cls) { return h('span', { class: 'jz-mark ' + cls, text: text }); }

  // 每句话的检查结果
  var MARK = {
    okPremise: ['✓ 场景说过', 'is-ok'], okStep: ['✓ 推得出', 'is-ok'],
    outside: ['✗ 场景里没有', 'is-no'], false: ['✗ 不对', 'is-no'], unsure: ['？不一定', 'is-q'],
    derived: ['？场景没直接说', 'is-q'], circular: ['✗ 这就是结论', 'is-no'], stepfalse: ['✗ 不对', 'is-no'],
    gap: ['✗ 推不出来', 'is-no'], short: ['✗ 推不出来', 'is-no'], confused: ['？没看懂', 'is-q'],
  };

  // ---------- 页面 ----------
  var app = h('div', { class: 'jz-app' });
  document.getElementById('app').appendChild(app);
  var showLean = false; // “看看较真翻成的 Lean”展开过就一直展开
  var status = null;    // 服务器那边能不能用（/status）
  var modeNote = null;  // 模拟模式、没接好时的说明（每关都放）
  var S = null;         // 这一关的状态
  var ui = null;        // 这一关的界面元素
  var idx = function (L) { return LEVELS.indexOf(L); };
  var byId = function (id) { return LEVELS.filter(function (L) { return L.id === id; })[0] || null; };
  var nextOf = function (L) { return LEVELS[idx(L) + 1] || null; };
  var firstOpen = function () { return LEVELS.filter(function (L) { return !isDone(L.id); })[0] || null; };

  function show(L) {
    if (S) quit();
    var R = rec(L.id);
    S = { L: L, hints: 0, busy: false, sheet: null, timers: [], passed: !!R.passed, status: status };
    upd(L.id, function (x) { if (!x.t0) x.t0 = Date.now(); });
    document.title = '较真 · 第 ' + L.no + ' 关：' + L.name + '（' + T.tag + '）';
    if (/^https?:$/.test(location.protocol) && LEVELS.length > 1) {
      try { history.replaceState(null, '', location.pathname + '?l=' + encodeURIComponent(L.id)); } catch (e) { /* 改不了地址就算了 */ }
    }
    empty(app);
    var main = h('div', { class: 'jz-main' });
    ui = { main: main };

    // 标题行：回到开始页、第几关、这一章的进度点
    var back = HOME ? h('a', { class: 'jz-back', href: HOME, 'aria-label': '回到开始页' }, [art(BACK)]) : null;
    ui.prog = h('ol', { class: 'jz-prog', 'aria-label': '关卡进度：第 ' + L.no + ' 关，' + T.tag + '共 ' + LEVELS.length + ' 关' });
    paintProg();
    main.appendChild(h('div', { class: 'jz-top' }, [back,
      h('div', { class: 'jz-ttl' }, [h('div', { class: 'jz-tag-s', text: '第 ' + L.no + ' 关 · ' + T.tag }), h('h1', { text: L.name })]), ui.prog]));

    var folk = h('div', { class: 'jz-folk' }, L.people.map(function (p, k) { return h('div', { class: 'jz-p' }, [person(k, 36), h('span', { text: p.name })]); }));
    if (ART[L.art]) folk.appendChild(art(ART[L.art]));
    main.appendChild(h('div', { class: 'jz-card', style: 'flex-direction:column;align-items:stretch' }, [h('div', { style: 'display:flex;justify-content:center' }, [folk]), h('p', { text: L.scene })]));
    main.appendChild(h('div', { class: 'jz-said' }, [h('div', { class: 'k', text: T.origLabel }), h('p', { text: '“' + L.original + '”' })]));
    main.appendChild(h('div', { class: 'jz-ai' }, [head('smug', 58), h('div', { class: 'b' }, [h('b', { text: '较真：' }), h('b', { text: '「' + L.aiSays + '」' })])]));
    main.appendChild(h('p', { class: 'jz-task', text: L.task }));

    var ta = ui.ta = h('textarea', { id: 'jz-text', rows: '4', maxlength: String(L.maxLen), placeholder: L.placeholder, 'aria-label': '你的理由', spellcheck: 'false' });
    ta.value = load('jiaozhen_ai_draft_' + L.id) || '';
    ui.cnt = h('span', { class: 'cnt' });
    ui.msg = h('p', { class: 'jz-msg', role: 'status', hidden: true });
    main.appendChild(h('div', { class: 'jz-write' }, [
      h('label', { class: 'lbl', for: 'jz-text', text: '因为' }), ta,
      h('div', { class: 'tail' }, [h('span', { class: 't', text: '所以，' + L.conclusion + '。' }), ui.cnt]), ui.msg]));

    ui.hintBox = h('div', { class: 'jz-hints', 'aria-live': 'polite', hidden: true });
    main.appendChild(ui.hintBox);
    // 交了三次还没说服：可以跳过（和前三章一样）
    ui.skip = h('button', { type: 'button', class: 'a-link jz-skip jz-fade', text: '卡住了？跳过这一关', hidden: true, onclick: skip });
    main.appendChild(ui.skip);

    ui.chips = [];
    if (DEMO) {
      ui.chips = L.demo.map(function (d) {
        return h('button', { type: 'button', class: 'jz-chip', text: d.label, onclick: function () { ta.value = d.text; onText(); ta.focus(); } });
      });
      main.appendChild(h('div', { class: 'jz-try' }, [h('div', { class: 'h', text: '试试这些写法：' }), h('div', { class: 'jz-chips' }, ui.chips)]));
      main.appendChild(h('p', { class: 'jz-note', text: '这是演示版：只能试上面几种写法，较真的话是事先写好的，判定是事先用 Lean 算好、查过的。放到服务器上，较真（Claude）会现场读你自己写的话，Lean 现场检查。' }));
    } else {
      main.appendChild(h('p', { class: 'jz-note', text: '你写的理由会发给 Claude（Anthropic 的 AI）来读，也会记下来用来改进游戏。对错由 Lean 检查。' }));
    }
    if (!modeNote) modeNote = h('p', { class: 'jz-note', hidden: true });
    main.appendChild(modeNote);

    ui.go = h('button', { type: 'button', class: 'a-btn a-main', style: 'flex:1', text: T.checkLabel, onclick: submit });
    ui.hint = h('button', { type: 'button', class: 'a-btn', onclick: hint });
    ui.clear = h('button', { type: 'button', class: 'a-btn', text: '清空', onclick: function () { ta.value = ''; onText(); ta.focus(); } });
    app.appendChild(main);
    app.appendChild(h('div', { class: 'jz-bar' }, [ui.go, ui.hint, ui.clear]));
    ta.addEventListener('input', onText);
    onText();
    paintSkip();
    // 进关：内容依次升上来（和前三章换关一样，简单一点）
    if (!still()) [].forEach.call(main.children, function (el, k) { el.classList.add('jz-rise'); el.style.animationDelay = Math.min(k, 6) * 45 + 'ms'; });
    main.scrollTop = 0;
  }

  // 这一章的进度点：过了 ✓，跳过 –，正在玩的这关红底写第几关（和主游戏关卡页右上角一样）
  function paintProg() {
    empty(ui.prog);
    LEVELS.forEach(function (Q) {
      var x = rec(Q.id), here = Q === S.L, st = x.passed ? 'done' : x.skipped ? 'skip' : 'todo';
      ui.prog.appendChild(h('li', { class: 'jz-pd is-' + st + (here ? ' is-cur' : ''), 'aria-hidden': 'true', text: here ? String(Q.no) : st === 'done' ? '✓' : st === 'skip' ? '–' : '' }));
    });
  }
  function paintSkip() {
    var x = rec(S.L.id);
    ui.skip.hidden = !!(x.passed || x.skipped) || x.attempts < 3;
  }

  function grow() { var ta = ui.ta; ta.style.height = 'auto'; ta.style.height = Math.max(118, ta.scrollHeight + 4) + 'px'; }
  function onText() {
    var ta = ui.ta, L = S.L, n = ta.value.length;
    ui.cnt.textContent = n + '/' + L.maxLen;
    ui.cnt.className = 'cnt' + (n >= L.maxLen ? ' is-full' : '');
    ta.className = ta.value.trim() ? 'has' : '';
    ui.chips.forEach(function (c, i) { c.className = 'jz-chip' + (norm(L.demo[i].text) === norm(ta.value) ? ' is-on' : ''); });
    say('');
    store('jiaozhen_ai_draft_' + L.id, ta.value || null);
    grow();
    paintBar();
  }
  function paintBar() {
    if (!ui) return;
    ui.go.disabled = S.busy || !ui.ta.value.trim();
    var left = S.L.hints.length - S.hints;
    ui.hint.textContent = '提示（' + left + '）';
    ui.hint.disabled = left <= 0;
    ui.clear.disabled = S.busy || !ui.ta.value;
  }
  function say(t) { ui.msg.textContent = t; ui.msg.hidden = !t; }
  function hint() {
    var L = S.L;
    if (S.hints >= L.hints.length) return;
    S.hints += 1;
    upd(L.id, function (x) { x.hints += 1; });
    empty(ui.hintBox);
    L.hints.slice(0, S.hints).forEach(function (t) { ui.hintBox.appendChild(h('p', { text: t })); });
    ui.hintBox.hidden = false;
    paintBar();
    ui.hintBox.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' });
  }

  // 这关玩完以后去哪：下一关；最后一关回主游戏的结束页；没有主游戏（双击打开的文件）就只关上面板
  function nextLabel() { return nextOf(S.L) ? '下一关' : HOME ? '看看成绩' : '好的'; }
  function goNext() {
    var n = nextOf(S.L);
    if (n) { show(n); return; }
    if (HOME) { location.href = HOME + '#end'; return; }
    close();
  }
  function skip() {
    var L = S.L;
    upd(L.id, function (x) { if (!x.passed && !x.skipped) { x.skipped = true; x.tEnd = Date.now(); } });
    goNext();
  }

  if (!DEMO) {
    fetch(API + '/status').then(function (r) { return r.json(); }).then(function (j) {
      status = j;
      if (S) S.status = j;
      if (j.ai === 'mock') { modeNote.textContent = '现在是模拟模式：较真不调 Claude，只认几种固定说法（判定照样是 Lean 现场查的）。'; modeNote.hidden = false; }
      else if (j.ai === 'off') { modeNote.textContent = '服务器上的较真还没接好：' + (j.reason || ''); modeNote.hidden = false; }
    }).catch(function () {});
  }

  // ---------- 说服较真 ----------
  function submit() {
    var L = S.L, text = ui.ta.value.trim();
    if (!text || S.busy) return;
    if (DEMO) {
      var d = L.demo.filter(function (x) { return norm(x.text) === norm(text); })[0];
      if (!d) { say('演示版只认上面那几种写法。放到服务器上就能写你自己的话了。'); return; }
      begin(text);
      var delay = { read: 0, formal: 1300, verdict: 900, words: 1000, proof: 1500, done: 100, error: 500 }, t = 0;
      d.events.forEach(function (ev) { t += delay[ev.stage] || 300; S.timers.push(setTimeout(function () { onEvent(ev); }, t)); });
      return;
    }
    begin(text);
    var sh = S.sheet, ctl = typeof AbortController === 'function' ? new AbortController() : null;
    sh.abort = ctl;
    var buf = '';
    var line = function (s) { s = s.trim(); if (!s) return; var ev; try { ev = JSON.parse(s); } catch (e) { return; } if (S.sheet === sh) onEvent(ev); };
    var end = function () { if (buf.trim()) line(buf); buf = ''; if (S.sheet === sh && !sh.ended) onEvent({ stage: 'error', code: 'NET', message: '和服务器的连接断了，再试一次吧。' }); };
    fetch(API + '/persuade', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ level: L.id, text: text, sid: sid() }), signal: ctl ? ctl.signal : undefined,
    }).then(function (res) {
      if (!res.body || !res.body.getReader) return res.text().then(function (t) { buf = t; end(); });
      var rd = res.body.getReader(), dec = new TextDecoder();
      var pump = function () {
        return rd.read().then(function (r) {
          if (r.done) { buf += dec.decode(); end(); return; }
          buf += dec.decode(r.value, { stream: true });
          var i;
          while ((i = buf.indexOf('\n')) > -1) { line(buf.slice(0, i)); buf = buf.slice(i + 1); }
          return pump();
        });
      };
      return pump();
    }).catch(function () {
      if (S.sheet === sh && !sh.ended) onEvent({ stage: 'error', code: 'NET', message: '连不上服务器，检查一下网络再试试。' });
    });
  }

  function begin(text) {
    S.busy = true;
    paintBar();
    say('');
    var scrim = h('div', { class: 'jz-scrim', onclick: function () { if (S.sheet && S.sheet.ended && !S.sheet.won) close(); } });
    var col = h('div', { class: 'jz-col' });
    var sheet = h('div', { class: 'jz-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': '较真的回答' }, [h('div', { class: 'jz-grip' }), col]);
    var sh = S.sheet = { scrim: scrim, sheet: sheet, col: col, text: text, stmts: [], rows: [], ended: false };
    sh.headRow = h('div', { class: 'jz-head' }, [head('smug', 64), sh.pill = h('div', { class: 'jz-pill' }, ['我看看', dots()])]);
    col.appendChild(sh.headRow);
    col.appendChild(h('p', { class: 'jz-you', text: '你说：「' + text + '」' }));
    sh.readBox = h('div', { class: 'jz-col', 'aria-live': 'polite' }, [wait('较真在读你的话')]);
    col.appendChild(sh.readBox);
    sh.rest = h('div', { class: 'jz-col', 'aria-live': 'polite' });
    col.appendChild(sh.rest);
    app.appendChild(scrim);
    app.appendChild(sheet);
  }

  // 换关时：停掉还在跑的作答和计时，面板直接拿掉
  function quit() {
    var sh = S.sheet;
    S.timers.forEach(clearTimeout);
    S.timers = [];
    if (sh) {
      if (sh.abort && !sh.ended) try { sh.abort.abort(); } catch (e) { /* 已经停了 */ }
      sh.sheet.remove(); sh.scrim.remove();
    }
    S.sheet = null;
    S.busy = false;
  }

  function close(after) {
    var sh = S.sheet;
    if (!sh) return;
    S.timers.forEach(clearTimeout);
    S.timers = [];
    if (sh.abort && !sh.ended) try { sh.abort.abort(); } catch (e) { /* 已经停了 */ }
    S.sheet = null;
    S.busy = false;
    paintBar();
    sh.sheet.classList.add('is-out');
    sh.scrim.classList.add('is-out');
    setTimeout(function () { sh.sheet.remove(); sh.scrim.remove(); if (after) after(); }, 170);
  }

  function setPill(text, face) {
    var sh = S.sheet;
    var row = h('div', { class: 'jz-head' }, [head(face || 'smug', 64), h('div', { class: 'jz-pill', text: text })]);
    sh.headRow.replaceWith(row);
    sh.headRow = row;
  }

  function onEvent(ev) {
    var sh = S.sheet;
    if (!sh || sh.ended) return;
    if (ev.stage === 'formal') return onFormal(sh, ev);
    if (ev.stage === 'verdict') return onVerdict(sh, ev);
    if (ev.stage === 'words') {
      if (sh.sitEl) { sh.sitEl.textContent = ev.sit; sh.sitEl.classList.add('jz-fade'); }
      return;
    }
    if (ev.stage === 'proof') return onProof(sh, ev);
    if (ev.stage === 'done') { finish(sh); return; }
    if (ev.stage === 'error') return onError(sh, ev);
  }

  function finish(sh) {
    sh.ended = true;
    S.busy = false;
    paintBar();
  }

  function onFormal(sh, ev) {
    sh.stmts = ev.statements || [];
    empty(sh.readBox);
    if (sh.stmts.length) {
      var codes = [];
      sh.readBox.appendChild(h('div', { class: 'jz-sec', text: T.readingTitle }));
      var box = h('div', { class: 'jz-rows' });
      sh.rows = sh.stmts.map(function (s, k) {
        var slot = h('span');
        var code = s.lean ? h('code', { text: s.lean, hidden: !showLean }) : null;
        if (code) codes.push(code);
        var row = h('div', { class: 'jz-row jz-fade', style: 'animation-delay:' + (k * 70) + 'ms' }, [
          h('div', { class: 'l1' }, [h('span', { class: 'rl', text: s.role === 'step' ? '所以' : '因为' }), h('span', { class: 'rd', text: s.reading }), slot]),
          code]);
        box.appendChild(row);
        return { row: row, slot: slot };
      });
      sh.readBox.appendChild(box);
      if (codes.length) {
        var tog = h('button', { type: 'button', class: 'a-link', style: 'align-self:flex-start;font-size:15px', 'aria-expanded': String(showLean) });
        var paint = function () { tog.textContent = showLean ? '收起 Lean 写法' : '看看较真翻成的 Lean'; tog.setAttribute('aria-expanded', String(showLean)); codes.forEach(function (c) { c.hidden = !showLean; }); };
        tog.addEventListener('click', function () { showLean = !showLean; paint(); });
        paint();
        sh.readBox.appendChild(tog);
      }
    }
    sh.leanWait = wait('Lean 在检查');
    sh.readBox.appendChild(sh.leanWait);
  }

  // 记一次作答（判出结果的才算）：交了几次、每次写了什么、判成什么；说服了就算过关
  function note(sh, ev) {
    var L = S.L, pass = ev.kind === 'pass';
    var title = (K[ev.kind] && K[ev.kind].title) || ev.title || ev.kind;
    upd(L.id, function (x) {
      x.attempts += 1;
      x.log.push(clip(sh.text, 40) + (pass ? '✓' : '✗' + String(title).replace(/[！!]$/, '')));
      if (x.log.length > 30) x.log = x.log.slice(-30);
      if (pass && !x.passed) { x.passed = true; x.skipped = false; x.tEnd = Date.now(); }
    });
    if (pass) { S.passed = true; sh.won = true; }
    paintProg();
    paintSkip();
  }

  function onVerdict(sh, ev) {
    if (sh.leanWait) { sh.leanWait.remove(); sh.leanWait = null; }
    if (!sh.readBox.firstChild) sh.readBox.hidden = true;
    note(sh, ev);
    var pass = ev.kind === 'pass';
    if (pass) {
      var top = h('div', { class: 'jz-col' }, [art(STAMP), h('h2', { class: 'jz-big', text: ev.title })]);
      sh.headRow.replaceWith(top);
      sh.headRow = top;
    } else {
      setPill(ev.title, 'smug');
    }
    (ev.statements || []).forEach(function (st, k) {
      var r = sh.rows[k];
      if (!r) return;
      var m = st.status === 'ok' ? MARK[sh.stmts[k].role === 'step' ? 'okStep' : 'okPremise'] : MARK[st.status];
      if (m) {
        r.slot.replaceWith(mark(m[0], m[1]));
        if (m[1] !== 'is-ok') r.row.classList.add('is-bad');
      } else if (!pass) r.row.classList.add('is-dim');
    });
    var rest = sh.rest;
    if (ev.board) {
      var lead = ev.kind === 'gap' || ev.kind === 'short' ? (ev.missing ? ev.missing + '，' : '') + K[ev.kind].then : K[ev.kind].lead;
      var leadEl = h('div', { class: 'jz-lead jz-fade', text: lead });
      rest.appendChild(leadEl);
      rest.appendChild(board(ev.board));
      sh.sitEl = h('p', { class: 'jz-sit' }, [wait('较真在想怎么说')]);
      rest.appendChild(sh.sitEl);
      var wrows = [];
      (ev.statements || []).forEach(function (st, k) {
        if (st.holds == null || (ev.at != null && k > ev.at)) return;
        wrows.push(holdRow(sh.stmts[k].reading, st.holds));
      });
      if (ev.kind === 'short' && ev.at == null && ev.conclHolds != null) wrows.push(holdRow('结论：' + S.L.conclusion, ev.conclHolds));
      if (wrows.length) {
        rest.appendChild(h('div', { class: 'jz-sec', text: '这种情况下：' }));
        rest.appendChild(h('div', { class: 'jz-rows' }, wrows));
      }
      setTimeout(function () {
        var top = leadEl.offsetTop - 70;
        if (top > sh.sheet.scrollTop + sh.sheet.clientHeight * 0.5) sh.sheet.scrollTo({ top: top, behavior: still() ? 'auto' : 'smooth' });
      }, 60);
    } else if (!pass) {
      sh.sitEl = h('div', { class: 'jz-bub' }, [wait('较真在想怎么说')]);
      rest.appendChild(h('div', { class: 'jz-ai jz-fade' }, [head('smug', 50), sh.sitEl]));
    }
    if (!pass) {
      if (K[ev.kind].summary) rest.appendChild(h('p', { class: 'jz-sum jz-fade', text: K[ev.kind].summary }));
      if (ev.theorems) rest.appendChild(h('p', { class: 'jz-small', text: '这个判定用 Lean 复查过：' + ev.theorems + ' 条定理，全部通过。' }));
      rest.appendChild(h('button', { type: 'button', class: 'a-btn a-main jz-fade', style: 'width:100%', text: '再改改', onclick: function () { close(function () { ui.ta.focus(); }); } }));
    } else {
      sh.proofWait = wait('较真在照你的话写 Lean 证明');
      rest.appendChild(sh.proofWait);
    }
  }

  function board(b) {
    return h('div', { class: 'jz-board jz-fade', role: 'img', 'aria-label': b.people.map(function (p) { return p.name + p.tags.map(function (t) { return t.text; }).join('，'); }).join('；') },
      b.people.map(function (p, k) {
        return h('div', { class: 'jz-pers' + (p.hl ? ' is-hl' : '') }, [person(k, 40), h('span', { class: 'nm', text: p.name })].concat(p.tags.map(function (t) {
          var tag = h('span', { class: 'jz-tag' + (t.on ? ' is-on' : '') });
          if (ICON[t.icon]) tag.appendChild(art(ICON[t.icon]));
          tag.appendChild(document.createTextNode(t.text));
          return tag;
        })));
      }));
  }
  function holdRow(text, holds) {
    return h('div', { class: 'jz-row' + (holds ? '' : ' is-bad') }, [h('div', { class: 'l1' }, [h('span', { class: 'rd', text: text }), mark(holds ? '✓ 成立' : '✗ 不成立', holds ? 'is-ok' : 'is-no')])]);
  }

  // 过关以后的按钮：下一关 / 看看成绩（回主游戏的结束页）/ 好的（这一页里没有下一关了）
  function nextButton() {
    return h('button', { type: 'button', class: 'a-btn a-main', style: 'width:100%', text: nextLabel(), onclick: function () {
      if (nextOf(S.L) || HOME) goNext(); else close();
    } });
  }

  function onProof(sh, ev) {
    if (sh.proofWait) { sh.proofWait.remove(); sh.proofWait = null; }
    var rest = sh.rest;
    rest.appendChild(h('p', { class: 'jz-text jz-fade', text: ev.proofText }));
    rest.appendChild(h('div', { class: 'jz-head jz-fade' }, [head('meh', 60), h('div', { class: 'jz-quip', text: ev.quip })]));
    var code = h('div', { class: 'jz-code', hidden: true }, [
      h('div', { class: 'lb', text: ev.by === 'ai' ? '较真照你的话写的证明，Lean 检查通过：' : '较真没能照你的话一步步写出来，就把 ' + (S.L.worlds || 64) + ' 种情况一种种查了一遍，Lean 检查通过：' }),
      h('pre', { text: ev.lean }),
      h('div', { class: 'lb', text: '-- 后面是注释，写着这几行对应你说的哪句话。' }),
      h('div', { class: 'lb', text: T.leanLegend }),
    ]);
    var tog = h('button', { type: 'button', class: 'a-link', style: 'align-self:center', 'aria-expanded': 'false', text: '想看看 Lean 里怎么写？', onclick: function () { code.hidden = !code.hidden; tog.setAttribute('aria-expanded', String(!code.hidden)); } });
    rest.appendChild(tog);
    rest.appendChild(code);
    rest.appendChild(nextButton());
  }

  function onError(sh, ev) {
    ['leanWait', 'proofWait'].forEach(function (k) { if (sh[k]) { sh[k].remove(); sh[k] = null; } });
    if (sh.readBox.querySelector('.jz-wait')) empty(sh.readBox);
    setPill('出岔子了', 'meh');
    sh.rest.appendChild(h('p', { class: 'jz-sum jz-fade', text: ev.message || '出了点问题，过一会儿再试试。' }));
    // 已经说服了（Lean 判过了），只是后面写证明时出了岔子：照样能往下走
    sh.rest.appendChild(sh.won ? nextButton() : h('button', { type: 'button', class: 'a-btn a-main', style: 'width:100%', text: '知道了', onclick: function () { close(); } }));
    finish(sh);
  }

  // 打开哪一关
  var want = null;
  try { want = byId(new URLSearchParams(location.search).get('l')); } catch (e) { want = null; }
  show(want || firstOpen() || LEVELS[0]);

  // 给自动测试用
  window.JZAI = {
    get state() { return S; },
    get level() { return S.L.id; },
    submit: function () { submit(); },
    setText: function (t) { ui.ta.value = t; onText(); },
    show: function (id) { show(byId(id)); },
    get status() { return status; },
    demo: DEMO,
  };
})();
