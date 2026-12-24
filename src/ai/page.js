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
// “找反例”三关（src/levels-refute.mjs）也用这一页：build/build-ai.mjs 把它们接在 AI 关后面（第 30–32 关），
// build/build-refute.mjs 另外打包成只有这三关的 dist/jiaozhen-refute.html。
//   mode 'claims'：较真说话，玩家在板子上点一点摆反例，对不对照打包时 Lean 算好的表判（见下面“找反例”）。
// 每关可以有自己的文案（L.text），没有就用 D.text。
// 每日一题（build/build-daily.mjs 打包，2026-12-23 起）也用这一页：数据里有 daily = { start: 第 1 天的日期, preview: 是不是把每天的题都放出来 }，
//   每关是一天的题（L.no 是第几天，玩法和找反例一样），按玩家自己的日期出今天的题，没到的天打不开；右上角“往期”列出出过的题（showList），
//   一天的 4 句说完就算做完（dailyEnd），每句都一次说对才叫“全对”；当天做完的记 onDay，算连续几天。
//   成绩记在 jiaozhen_daily_rec，不和 AI 关混在一起。
(function () {
  'use strict';
  var D = window.JZ_AI, T = D.text, K = T.kinds, LEVELS = D.levels;
  var DAILY = D.daily || null; // 每日一题（见上面）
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
  // 每日一题记在 jiaozhen_daily_rec，每天多记三样：score（每句的结果：caught、fine、shown）、bad（每句说对之前错了几次）、onDay（当天做完的）。
  //   score、bad 只认每句第一次说完时的（keepFirst）：没做完就退出重来，前面错的照样算；做完以后再做一遍，成绩不改。
  var RKEY = DAILY ? 'jiaozhen_daily_rec' : 'jiaozhen_ai_rec';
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
    // 60 宽以上的换成插图，放进原来头像的位置、一样大，旁边的气泡不变
    if (w >= 60) return art('<img src="' + window.JZ_ART[face] + '" width="' + w + '" height="' + Math.round(w * 112 / 128) + '" alt="" style="flex:none">');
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
    // 找反例用的
    rain: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M4.6 9.4 C2.6 9.4 2.2 6.6 4.2 6.1 C4.5 3.7 7.6 3 8.8 5 C10.2 3.7 12.9 4.7 12.4 6.9 C14.2 7.3 13.8 9.4 12 9.4 Z M5.6 11.6 L4.9 13.6 M8.6 11.6 L7.9 13.6 M11.4 11.6 L10.7 13.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    umbrella: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M1.8 8.2 A6.2 6.2 0 0 1 14.2 8.2 Z M8 8.2 V12.6 A1.6 1.6 0 0 1 4.8 12.6 M8 1.6 V2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    sick: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M6.6 9.2 V3 A1.4 1.4 0 0 1 9.4 3 V9.2 A2.9 2.9 0 1 1 6.6 9.2 Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8" cy="11.4" r="1.3" fill="currentColor"/><path d="M8 10 V5.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    fine: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6" cy="6.8" r=".9" fill="currentColor"/><circle cx="10" cy="6.8" r=".9" fill="currentColor"/><path d="M5.4 9.6 Q8 12 10.6 9.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    book: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M3.4 1.8 H12.6 V14.2 H3.4 Z M5.4 1.8 V14.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.9 8 L8.6 9.8 L11.2 6.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    bookx: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M3.4 1.8 H12.6 V14.2 H3.4 Z M5.4 1.8 V14.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity=".45"/><path d="M2.4 13.6 L13.6 2.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    ferris: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><circle cx="8" cy="6.6" r="4.8" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 1.8 V11.4 M3.2 6.6 H12.8 M5.6 14.4 L8 6.6 L10.4 14.4 M4.4 14.4 H11.6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    home: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M2 7.6 L8 2.4 L14 7.6 M3.8 6.2 V13.8 H12.2 V6.2 M6.6 13.8 V10 H9.4 V13.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    rope: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M3.6 10.4 C3.6 0.8 12.4 0.8 12.4 10.4 M5.6 10.4 C5.6 4.4 10.4 4.4 10.4 10.4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.6 10.8 V14.4 M12.4 10.8 V14.4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    norope: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M3.6 10.4 C3.6 0.8 12.4 0.8 12.4 10.4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" opacity=".45"/><path d="M3.6 10.8 V14.4 M12.4 10.8 V14.4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" opacity=".45"/><path d="M2.4 13.6 L13.6 2.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    medal: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M4.6 1.6 L6.8 6.2 M11.4 1.6 L9.2 6.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8" cy="10" r="4.2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M7.2 9 L8.2 8.2 V12" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    nomedal: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M4.6 1.6 L6.8 6.2 M11.4 1.6 L9.2 6.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity=".45"/><circle cx="8" cy="10" r="4.2" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".45"/><path d="M2.4 13.6 L13.6 2.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    say: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M2.2 3 H13.8 V10.6 H7.4 L4.4 13.4 V10.6 H2.2 Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  };
  // 场景卡片上人物旁边的小图（每关的 art）
  var ART = {
    park: '<svg viewBox="0 0 30 28" width="30" height="28" aria-hidden="true" style="margin-bottom:16px"><path d="M15 26 V17" stroke="#1E1E1E" stroke-width="2" stroke-linecap="round"/><path d="M15 3 C21 3 24 7.5 23.2 11.5 C25.5 13.5 24 18 19.5 17.6 H10.5 C6 18 4.5 13.5 6.8 11.5 C6 7.5 9 3 15 3 Z" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2" stroke-linejoin="round"/><path d="M3 26.5 H27" stroke="#1E1E1E" stroke-width="2" stroke-linecap="round"/></svg>',
    bus: '<svg viewBox="0 0 30 28" width="30" height="28" aria-hidden="true" style="margin-bottom:16px"><path d="M8 1.5 L6.8 4.5 M15 1 L13.8 4 M22 1.5 L20.8 4.5" stroke="#1E1E1E" stroke-width="1.6" stroke-linecap="round"/><rect x="4" y="8" width="22" height="14" rx="3" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2"/><path d="M4 14.5 H26 M11.3 8 V14.5 M18.6 8 V14.5" stroke="#1E1E1E" stroke-width="1.6"/><circle cx="9.5" cy="23" r="2.4" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2"/><circle cx="20.5" cy="23" r="2.4" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2"/></svg>',
    cake: '<svg viewBox="0 0 30 28" width="30" height="28" aria-hidden="true" style="margin-bottom:16px"><path d="M3.5 25 V15.5 L26.5 10 V25 Z" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2" stroke-linejoin="round"/><path d="M3.5 20 L26.5 16" stroke="#1E1E1E" stroke-width="1.6"/><path d="M3.5 15.5 L17.5 5 L26.5 10" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2" stroke-linejoin="round"/><circle cx="17.8" cy="4" r="2.3" fill="#D23F24" stroke="#1E1E1E" stroke-width="1.6"/></svg>',
    cloud: '<svg viewBox="0 0 30 28" width="30" height="28" aria-hidden="true" style="margin-bottom:16px"><path d="M8.5 12 C4.5 12 3.6 7 7.4 6.2 C7.8 2 13.6 0.6 15.6 4.2 C18.4 1.8 23.4 3.6 22.6 7.6 C26 8.2 25.4 12 22 12 Z" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2" stroke-linejoin="round"/><path d="M7 15.5 L6 18 M12 15.5 L11 18 M7.5 21 L6.5 23.5" stroke="#1E1E1E" stroke-width="1.8" stroke-linecap="round"/><path d="M15 21 A6.5 6.5 0 0 1 28 21 Z M21.5 21 V25.4 A1.6 1.6 0 0 1 18.3 25.4" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="21.5" cy="14" r="1" fill="#D23F24"/></svg>',
    ferris: '<svg viewBox="0 0 30 28" width="30" height="28" aria-hidden="true" style="margin-bottom:16px"><circle cx="15" cy="11" r="8.6" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2"/><path d="M15 2.4 V19.6 M6.4 11 H23.6 M8.9 4.9 L21.1 17.1 M21.1 4.9 L8.9 17.1" stroke="#1E1E1E" stroke-width="1.3"/><path d="M10 26.5 L15 11 L20 26.5 M5 26.5 H25" fill="none" stroke="#1E1E1E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="15" cy="2.4" r="2.2" fill="#D23F24" stroke="#1E1E1E" stroke-width="1.4"/></svg>',
    rope: '<svg viewBox="0 0 30 28" width="30" height="28" aria-hidden="true" style="margin-bottom:16px"><path d="M7 20.5 C7 0.5 23 0.5 23 20.5" fill="none" stroke="#1E1E1E" stroke-width="2" stroke-linecap="round"/><rect x="5.2" y="19.6" width="3.6" height="7" rx="1.6" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2"/><rect x="21.2" y="19.6" width="3.6" height="7" rx="1.6" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2"/><path d="M13.4 11.6 L14.4 15.2 M16.6 11.6 L15.6 15.2" stroke="#1E1E1E" stroke-width="1.6" stroke-linecap="round"/><circle cx="15" cy="18.4" r="3.4" fill="#D23F24" stroke="#1E1E1E" stroke-width="1.6"/></svg>',
    vase: '<svg viewBox="0 0 30 28" width="30" height="28" aria-hidden="true" style="margin-bottom:16px"><path d="M10 2 H18 M11.2 2 V5 C7.5 6.5 6.6 11 8 15 L9.4 17.6 L12 15.6 L14 18.4 L16.4 15.8 L19 17.4 C20.6 12.2 20 6.8 16.8 5 V2" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><path d="M4 27 L6.6 23.2 L9.4 27 Z M15 27 L17.2 23.8 L20.8 27 Z M23 27 L24.8 24.6 L27 27 Z" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  };
  var BACK = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5 L8 12 L15 19" fill="none" stroke="#1E1E1E" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // 进度点旁边的小图标：点进度点去选关页（和主游戏关卡页右上角一样，设计稿 D-Game.dc.html 的 jz-sel-dots）
  var LIST = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" style="flex: none"><path d="M5.5 4 H13.5 M5.5 8 H13.5 M5.5 12 H13.5 M2.5 4 H2.6 M2.5 8 H2.6 M2.5 12 H2.6" fill="none" stroke="#55534E" stroke-width="2" stroke-linecap="round"/></svg>';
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

  // ---------- 每日一题：今天是第几天（按玩家自己的日期）----------
  var DAY = 864e5;
  function dayNum(y, m, d) { return Math.round(Date.UTC(y, m, d) / DAY); }
  function todayNum() { var t = new Date(); return dayNum(t.getFullYear(), t.getMonth(), t.getDate()); }
  var START = (function () {
    var m = DAILY && /^(\d{4})-(\d{2})-(\d{2})$/.exec(DAILY.start || '');
    return m ? dayNum(+m[1], +m[2] - 1, +m[3]) : todayNum();
  })();
  function todayIdx() { return Math.max(0, todayNum() - START); } // 0 是第 1 天；还没到第 1 天（时差）也当第 1 天
  function todayLevel() { return LEVELS[todayIdx()] || null; }
  function isToday(L) { return L.no - 1 === todayIdx(); }
  function isOpen(L) { return !DAILY || !!DAILY.preview || L.no - 1 <= todayIdx(); }
  function dateOf(L) { var d = new Date((START + L.no - 1) * DAY); return (d.getUTCMonth() + 1) + '月' + d.getUTCDate() + '日'; }
  function labelOf(L) { return DAILY ? dateOf(L) : '第 ' + L.no + ' 关'; }
  // 连着几天做完了当天的题（今天的还没做就从昨天往前数）
  function streak() {
    var k = todayIdx(), n = 0;
    if (!LEVELS[k] || !rec(LEVELS[k].id).onDay) k -= 1;
    while (k >= 0 && LEVELS[k] && rec(LEVELS[k].id).onDay) { n += 1; k -= 1; }
    return n;
  }

  function show(L) {
    if (S) quit();
    T = L.text || D.text; K = T.kinds;
    var R = rec(L.id);
    S = { L: L, hints: 0, fails: 0, busy: false, sheet: null, timers: [], passed: !!R.passed, status: status }; // fails：这一趟进关以后错了几次（askBox 用）
    upd(L.id, function (x) { if (!x.t0) x.t0 = Date.now(); });
    document.title = DAILY ? '较真 · 每日一题 · ' + dateOf(L) + '：' + L.name : '较真 · 第 ' + L.no + ' 关：' + L.name + '（' + T.tag + '）';
    // 地址里写上这一关，刷新还在这一关；每日一题今天的题不写，收藏的地址每天打开都是当天的题
    if (/^https?:$/.test(location.protocol) && LEVELS.length > 1) {
      try { history.replaceState(null, '', location.pathname + (DAILY && isToday(L) ? '' : '?l=' + encodeURIComponent(L.id))); } catch (e) { /* 改不了地址就算了 */ }
    }
    empty(app);
    var main = h('div', { class: 'jz-main', 'data-lv': L.id }); // data-lv：新手指引（src/guide/guide.js）认现在是哪一关
    ui = { main: main };

    // 标题行：回到开始页、第几关、这一章的进度点。和主游戏放在一起时（有 jz-home），进度点外面一圈浅色圆角框，
    // 整块能点，去主游戏的选关页（地址后面加 #select，见 build/build-d.mjs 的 JZNEXT.wantSelect）
    var back = HOME ? h('a', { class: 'jz-back', href: HOME, 'aria-label': '回到开始页' }, [art(BACK)]) : null;
    var prog;
    if (DAILY) prog = pastButton(); // 每日一题：右上角是“往期”
    else {
      ui.prog = h('ol', { class: 'jz-prog', 'aria-label': '关卡进度：第 ' + L.no + ' 关，' + T.tag + '共 ' + LEVELS.length + ' 关' });
      paintProg();
      prog = HOME ? h('a', { class: 'jz-sel-dots', href: HOME + '#select', 'aria-label': '选关' }, [ui.prog, art(LIST)]) : ui.prog;
    }
    main.appendChild(h('div', { class: 'jz-top' }, [back,
      h('div', { class: 'jz-ttl' }, [h('div', { class: 'jz-tag-s', text: labelOf(L) + ' · ' + T.tag }), h('h1', { text: L.name })]), prog]));

    var folk = h('div', { class: 'jz-folk' }, (L.mode === 'claims' ? [] : L.people).map(function (p, k) { return h('div', { class: 'jz-p' }, [person(k, 36), h('span', { text: p.name })]); }));
    if (ART[L.art]) folk.appendChild(art(ART[L.art]));
    main.appendChild(h('div', { class: 'jz-card', style: 'flex-direction:column;align-items:stretch' }, [h('div', { style: 'display:flex;justify-content:center' }, [folk]), h('p', { text: L.scene })]));
    if (L.mode === 'claims') { showClaims(L, main); return; }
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
    if (!ui || !ui.prog) return; // 每日一题没有进度点
    empty(ui.prog);
    LEVELS.forEach(function (Q) {
      var x = rec(Q.id), here = Q === S.L, st = x.passed ? 'done' : x.skipped ? 'skip' : 'todo';
      ui.prog.appendChild(h('li', { class: 'jz-pd is-' + st + (here ? ' is-cur' : ''), 'aria-hidden': 'true', text: here ? String(Q.no) : st === 'done' ? '✓' : st === 'skip' ? '–' : '' }));
    });
  }
  function paintSkip() {
    var x = rec(S.L.id);
    ui.skip.hidden = !!DAILY || !!(x.passed || x.skipped) || x.attempts < 3; // 每日一题不用跳过：卡住了可以看答案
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
    if (S.L.mode === 'claims') { paintClaimBar(); return; }
    ui.go.disabled = S.busy || !ui.ta.value.trim();
    var left = S.L.hints.length - S.hints;
    ui.hint.textContent = '提示（' + left + '）';
    ui.hint.disabled = left <= 0;
    ui.clear.disabled = S.busy || !ui.ta.value;
  }
  function say(t) { ui.msg.textContent = t; ui.msg.hidden = !t; }
  // via 是 'ask'：从答错了的面板里问的那句点进来的（另记在 hintsFromAsk，和主游戏一样）；点“提示”按钮时传进来的是点击事件
  function hint(via) {
    var L = S.L;
    if (S.hints >= L.hints.length) return;
    S.hints += 1;
    upd(L.id, function (x) { x.hints += 1; if (via === 'ask') x.hintsFromAsk = (x.hintsFromAsk || 0) + 1; });
    empty(ui.hintBox);
    L.hints.slice(0, S.hints).forEach(function (t) { ui.hintBox.appendChild(h('p', { text: t })); });
    ui.hintBox.hidden = false;
    paintBar();
    ui.hintBox.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' });
  }
  // 卡住时（2026-12-22，和主游戏一样）：同一关错了两次（这一趟进关以后），面板里主动问要不要看提示，还有没看的提示才问；
  // 点“看提示”，下一条提示就出在面板里，关卡里的提示框也多一条（和点“提示”按钮一样记一次，另记 hintsFromAsk）。没有要问的就返回 null
  function askBox() {
    if (S.fails < 2 || S.hints >= S.L.hints.length) return null;
    var box = h('div', { class: 'jz-ask jz-fade', 'aria-live': 'polite', style: 'animation-delay:.2s' });
    box.appendChild(h('span', { class: 'jz-ask-q', text: '卡住了？要不要' + (S.hints ? '再' : '') + '看一条提示？' }));
    box.appendChild(h('button', { type: 'button', class: 'a-btn jz-ask-btn', text: '看提示', onclick: function () {
      if (S.hints >= S.L.hints.length) return;
      hint('ask');
      empty(box);
      box.classList.add('is-open');
      box.appendChild(h('p', { class: 'jz-ask-a jz-fade', text: '提示 ' + S.hints + '：' + S.L.hints[S.hints - 1] }));
    } }));
    return box;
  }
  function addAsk(col) { S.fails += 1; var a = askBox(); if (a) col.appendChild(a); }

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
      addAsk(rest);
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

  // ---------- 找反例：换你较真（mode: 'claims'）----------
  // 较真一句句下结论（L.claims，L.rounds 是每一轮说哪几句），玩家在板子上点一点，摆出一种情况：
  //   和场景说的都对得上（L.known），较真的话却不成立（claim.holds）→ 抓到漏洞；
  //   或者点“这句没毛病”（claim.valid）。表和定理都是打包时 Lean 算好、查过的（server/ai/claims.mjs）。
  // 一轮说完，一句都没看答案就过关；看了答案就再来一轮（换下一组），也可以跳过。
  var C = null; // { round 第几轮, list 这一轮的几句（id）, i 第几句, w 板子上的情况, tries 这句摆了几次, wrong 这句点错“没毛病”几次, res 这一轮每句的结果, bad 这一轮每句错了几次 }
  function nBitsC(L) { return L.people.length * L.attrs.length; }
  function bitsOf(L, i) { var n = nBitsC(L), b = []; for (var k = 0; k < n; k++) b.push(!!((i >> (n - 1 - k)) & 1)); return b; }
  function idxOf(b) { var n = b.length, i = 0; for (var k = 0; k < n; k++) if (b[k]) i += Math.pow(2, n - 1 - k); return i; }
  function claimOf(L, id) { return L.claims.filter(function (c) { return c.id === id; })[0]; }
  function curClaim() { return claimOf(S.L, C.list[C.i]); }
  function worldWordsC(L, i) {
    var b = bitsOf(L, i), P = L.people.length;
    return L.people.map(function (p, pi) { return p.name + '：' + L.attrs.map(function (a, ai) { return b[ai * P + pi] ? a.on : a.off; }).join('，'); }).join('；');
  }
  // 和 server/ai/claims.mjs 的 claimLean 一样（test/refute-check.mjs 核对）
  function leanSafe(s, n) { var t = String(s || '').replace(/[\r\n]+/g, ' ').replace(/-\/|\/-/g, '- /').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; }
  function claimLean(L, c, i) {
    var head = ['-- 较真说：' + leanSafe(c.reading, 60), 'abbrev Claim (w : W) : Prop := ' + c.lean, '-- Known w：场景说的事在 w 这种情况下都成立'];
    if (i == null) return head.concat(['-- 和场景对得上的每一种情况下，较真这句都成立', 'theorem no_hole : ∀ w : W, Known w → Claim w := by decide']).join('\n');
    var names = L.people.map(function (p) { return p.name; }).join('、');
    return head.concat([
      '-- 你摆的情况：' + leanSafe(worldWordsC(L, i), 120),
      '-- ⟨⟩ 里依次是' + L.attrs.map(function (a, k) { return k ? '再是三人' + a.ask : names + a.ask; }).join('，') + '（true 是，false 不是）',
      'def yours : W := ⟨' + bitsOf(L, i).map(String).join(', ') + '⟩',
      '-- 场景说的都对得上，较真这句却不成立',
      'theorem caught : Known yours ∧ ¬ Claim yours := by decide',
    ]).join('\n');
  }

  function showClaims(L, main) {
    var x = rec(L.id);
    var round = DAILY ? 0 : +x.round || 0; // 每日一题只有一轮，每次都从第一句说起
    C = { round: round, list: L.rounds[round % L.rounds.length], i: 0, w: 0, tries: 0, wrong: 0, res: [], bad: [] };
    ui.facts = L.facts.map(function (f) { return h('li', { text: f.text }); });
    main.appendChild(h('div', { class: 'jz-facts' }, [h('div', { class: 'k', text: '场景说了这几件事：' }), h('ol', {}, ui.facts)]));
    ui.claimB = h('div', { class: 'b' });
    ui.claimRow = h('div', { class: 'jz-ai' }, [head('smug', 58), ui.claimB]);
    main.appendChild(ui.claimRow);
    ui.claimSaid = h('p');
    main.appendChild(h('div', { class: 'jz-said is-claim' }, [h('div', { class: 'k', text: '较真的结论' }), ui.claimSaid]));
    main.appendChild(h('p', { class: 'jz-task', text: L.task }));
    ui.board = h('div', { class: 'jz-board is-live', role: 'group', 'aria-label': '摆一种情况：点一下就换一换' });
    main.appendChild(ui.board);
    ui.reset = h('button', { type: 'button', class: 'a-link', style: 'font-size:15px', text: '摆回开始的样子', onclick: function () { if (S.busy) return; C.w = curClaim().start; paintBoard(); } });
    ui.hint = h('button', { type: 'button', class: 'a-link', style: 'font-size:15px', onclick: hint });
    main.appendChild(h('div', { class: 'jz-links' }, [ui.reset, ui.hint]));
    ui.hintBox = h('div', { class: 'jz-hints', 'aria-live': 'polite', hidden: true });
    main.appendChild(ui.hintBox);
    ui.skip = h('button', { type: 'button', class: 'a-link jz-skip jz-fade', text: '卡住了？跳过这一关', hidden: true, onclick: skip });
    main.appendChild(ui.skip);
    main.appendChild(h('p', { class: 'jz-note', text: L.note || '较真的话是事先想好的一批。每句话有没有漏洞、你摆的每种情况对不对，都事先用 Lean 在 ' + L.worlds + ' 种情况里算好、查过了（' + L.theorems + ' 条定理）。' }));
    ui.go = h('button', { type: 'button', class: 'a-btn a-main', style: 'flex:1.3', text: T.checkLabel, onclick: claimCheck });
    ui.ok = h('button', { type: 'button', class: 'a-btn', style: 'flex:1', text: T.okLabel, onclick: claimOk });
    app.appendChild(main);
    app.appendChild(h('div', { class: 'jz-bar' }, [ui.go, ui.ok]));
    ui.chips = [];
    paintSkip();
    setClaim(0, true);
    if (!still()) [].forEach.call(main.children, function (el, k) { el.classList.add('jz-rise'); el.style.animationDelay = Math.min(k, 6) * 45 + 'ms'; });
    main.scrollTop = 0;
  }
  function paintClaimBar() {
    ui.go.disabled = S.busy;
    ui.ok.disabled = S.busy;
    var left = S.L.hints.length - S.hints;
    ui.hint.textContent = left > 0 ? '提示（' + left + '）' : '提示用完了';
    ui.hint.disabled = left <= 0;
  }
  function setClaim(i, first) {
    var L = S.L, c;
    C.i = i; C.tries = 0; C.wrong = 0;
    c = curClaim();
    C.w = c.start;
    empty(ui.claimB);
    if (first && C.round === 0 && i === 0) ui.claimB.appendChild(h('p', { class: 'intro', text: L.aiSays }));
    ui.claimB.appendChild(h('span', { class: 'n', text: '第 ' + (i + 1) + ' 句（共 ' + C.list.length + ' 句' + (C.round ? '，第 ' + (C.round + 1) + ' 轮' : '') + '）' }));
    ui.claimB.appendChild(h('b', { text: '「' + c.say + '」' }));
    ui.claimSaid.textContent = c.reading;
    if (!first) {
      if (!still()) { ui.claimB.classList.remove('jz-fade'); void ui.claimB.offsetWidth; ui.claimB.classList.add('jz-fade'); }
      ui.main.scrollTo({ top: Math.max(0, ui.claimRow.offsetTop - 12), behavior: still() ? 'auto' : 'smooth' });
    }
    ui.facts.forEach(function (li) { li.classList.remove('is-hit'); });
    paintBoard();
    paintBar();
  }
  function paintBoard(flipped) {
    var L = S.L, b = bitsOf(L, C.w), P = L.people.length;
    empty(ui.board);
    L.people.forEach(function (p, pi) {
      var col = h('div', { class: 'jz-pers' }, [person(pi, 40), h('span', { class: 'nm', text: p.name })]);
      L.attrs.forEach(function (a, ai) {
        var k = ai * P + pi, on = b[k];
        var btn = h('button', { type: 'button', class: 'jz-tag jz-tog' + (on ? ' is-on' : '') + (k === flipped && !still() ? ' is-flip' : ''),
          'aria-pressed': String(on), 'aria-label': p.name + a.on, 'data-k': String(k), onclick: function () { flip(k); } });
        var ic = on ? a.icon : a.iconOff || a.icon;
        if (ICON[ic]) btn.appendChild(art(ICON[ic]));
        btn.appendChild(document.createTextNode(on ? a.on : a.off));
        col.appendChild(btn);
      });
      ui.board.appendChild(col);
    });
  }
  function flip(k) {
    if (S.busy || S.sheet) return;
    var b = bitsOf(S.L, C.w);
    b[k] = !b[k];
    C.w = idxOf(b);
    ui.facts.forEach(function (li) { li.classList.remove('is-hit'); });
    paintBoard(k);
    var el = ui.board.querySelector('[data-k="' + k + '"]');
    if (el) el.focus();
  }
  // 情况 i 里，哪几个人改一个标签就能让这件事成立（和场景对不上时标出来）；人人都行或者谁都不行就不标
  function blame(L, i, table) {
    var b = bitsOf(L, i), P = L.people.length, out = [];
    L.people.forEach(function (p, pi) {
      var fix = L.attrs.some(function (a, ai) { var bb = b.slice(); bb[ai * P + pi] = !bb[ai * P + pi]; return table[idxOf(bb)] === '1'; });
      if (fix) out.push(p.id);
    });
    return out.length < L.people.length ? out : [];
  }
  function boardOf(L, i, hl) {
    var b = bitsOf(L, i), P = L.people.length;
    return board({ people: L.people.map(function (p, pi) {
      return { id: p.id, name: p.name, hl: (hl || []).indexOf(p.id) > -1, tags: L.attrs.map(function (a, ai) {
        var on = b[ai * P + pi];
        return { on: on, text: on ? a.on : a.off, icon: on ? a.icon : a.iconOff || a.icon };
      }) };
    }) });
  }
  // 记一次（摆了一种情况、点了“没毛病”、看了答案）：attempts 加一（看答案不算），log 记“较真的话✓”或“较真的话✗怎么错的”，
  // 和说服关的提交记录一个格式：完整版“复制结果”里照抄，server/summarize.mjs 的“常见错法”照样能数
  var LOG_MARK = { caught: '✓', fine: '✓', unknown: '✗和场景对不上', holds: '✗较真的话照样成立', missed: '✗有漏洞却说没毛病', shown: '✗看了答案', shownOk: '✗看了答案' };
  function isMiss(kind) { return kind === 'unknown' || kind === 'holds' || kind === 'missed'; } // 算错了一次的
  function noteC(c, kind) {
    if (isMiss(kind)) C.bad[C.i] = (C.bad[C.i] || 0) + 1;
    upd(S.L.id, function (x) {
      if (kind !== 'shown' && kind !== 'shownOk') x.attempts += 1;
      x.log.push(clip(c.reading, 40) + (LOG_MARK[kind] || '✗' + kind));
      if (x.log.length > 60) x.log = x.log.slice(-60);
      if (DAILY) keepFirst(x, C.i, kind);
    });
    paintProg();
    paintSkip();
  }
  // won：说对了、说完了，标题用大字，上面盖章（plain：不盖章）
  function claimSheet(title, face, won, plain) {
    S.busy = true;
    paintBar();
    var scrim = h('div', { class: 'jz-scrim', onclick: function () { if (S.sheet && !S.sheet.won) close(); } });
    var col = h('div', { class: 'jz-col' });
    var sheet = h('div', { class: 'jz-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, [h('div', { class: 'jz-grip' }), col]);
    var sh = S.sheet = { scrim: scrim, sheet: sheet, col: col, ended: true, won: !!won };
    if (won) col.appendChild(h('div', { class: 'jz-col' }, [plain ? null : art(STAMP), h('h2', { class: 'jz-big', text: title })]));
    else col.appendChild(h('div', { class: 'jz-head' }, [head(face || 'smug', 64), h('div', { class: 'jz-pill', text: title })]));
    app.appendChild(scrim);
    app.appendChild(sheet);
    return sh;
  }
  function leanBox(label, code) {
    var box = h('div', { class: 'jz-code', hidden: true }, [h('div', { class: 'lb', text: label }), h('pre', { class: 'wrap', text: code }), h('div', { class: 'lb', text: T.leanLegend })]);
    var tog = h('button', { type: 'button', class: 'a-link', style: 'align-self:center', 'aria-expanded': 'false', text: '想看看 Lean 里怎么写？', onclick: function () { box.hidden = !box.hidden; tog.setAttribute('aria-expanded', String(!box.hidden)); } });
    return [tog, box];
  }
  function againBtn(text) { return h('button', { type: 'button', class: 'a-btn a-main jz-fade', style: 'width:100%', text: text || '再摆摆', onclick: function () { close(); } }); }
  function onBtn(text) {
    var last = C.i + 1 >= C.list.length;
    return h('button', { type: 'button', class: 'a-btn a-main jz-fade', style: 'width:100%', text: text || (last ? T.lastLabel || '这一轮说完了' : '下一句'), onclick: function () {
      close(function () { if (last) roundEnd(); else setClaim(C.i + 1); });
    } });
  }
  function revealBtn() {
    return h('button', { type: 'button', class: 'a-btn jz-fade', style: 'width:100%', text: '告诉我答案', onclick: function () { close(function () { reveal(); }); } });
  }
  function canReveal() { return C.tries + C.wrong * 2 >= 4; }

  function claimCheck() {
    if (S.busy || S.sheet) return;
    var L = S.L, c = curClaim(), i = C.w, sh, col;
    var known = L.known[i] === '1', holds = c.holds[i] === '1';
    C.tries += 1;
    if (!known) {
      var f = L.facts.filter(function (x) { return x.table[i] !== '1'; })[0];
      noteC(c, 'unknown');
      ui.facts.forEach(function (li, k) { li.classList.toggle('is-hit', L.facts[k] === f); });
      sh = claimSheet(K.unknown.title, 'smug'); col = sh.col;
      col.appendChild(h('div', { class: 'jz-lead jz-fade' }, [K.unknown.lead, h('span', { class: 'jz-hit', text: '“' + f.text + '”' })]));
      col.appendChild(boardOf(L, i, blame(L, i, f.table)));
      col.appendChild(h('p', { class: 'jz-sum jz-fade', text: K.unknown.summary }));
      addAsk(col);
      if (canReveal()) col.appendChild(revealBtn());
      col.appendChild(againBtn());
    } else if (holds) {
      noteC(c, 'holds');
      sh = claimSheet(K.holds.title, 'smug'); col = sh.col;
      col.appendChild(h('div', { class: 'jz-rows jz-fade' }, [holdRow(c.reading, true)]));
      col.appendChild(h('p', { class: 'jz-sum jz-fade', text: K.holds.summary }));
      if (c.valid && C.tries >= 2) col.appendChild(h('p', { class: 'jz-text jz-fade', text: '要是怎么摆都不行，说不定这句真的没毛病。' }));
      addAsk(col);
      if (canReveal()) col.appendChild(revealBtn());
      col.appendChild(againBtn());
    } else {
      noteC(c, 'caught');
      if (!C.res[C.i]) C.res[C.i] = 'caught';
      sh = claimSheet(K.caught.title, 'meh', true); col = sh.col;
      col.appendChild(h('div', { class: 'jz-rows jz-fade' }, [holdRow(c.reading, false)]));
      col.appendChild(h('div', { class: 'jz-head jz-fade' }, [head('huff', 60), h('div', { class: 'jz-quip', text: c.caught })]));
      leanBox('这条定理打包时就用 Lean 查过了（你摆的这种情况也在里面）：', claimLean(L, c, i)).forEach(function (el) { col.appendChild(el); });
      col.appendChild(onBtn());
    }
    sh.kind = !known ? 'unknown' : holds ? 'holds' : 'caught';
  }
  function claimOk() {
    if (S.busy || S.sheet) return;
    var L = S.L, c = curClaim(), sh, col;
    if (c.valid) {
      noteC(c, 'fine');
      if (!C.res[C.i]) C.res[C.i] = 'fine';
      sh = claimSheet(K.fine.title, 'meh', true); col = sh.col;
      col.appendChild(h('div', { class: 'jz-rows jz-fade' }, [holdRow(c.reading, true)]));
      col.appendChild(h('div', { class: 'jz-head jz-fade' }, [head('smug', 60), h('div', { class: 'jz-quip', text: c.ok })]));
      col.appendChild(h('p', { class: 'jz-sum jz-fade', text: K.fine.summary }));
      leanBox('Lean 检查通过：', claimLean(L, c)).forEach(function (el) { col.appendChild(el); });
      col.appendChild(onBtn());
      sh.kind = 'fine';
      return;
    }
    C.wrong += 1;
    noteC(c, 'missed');
    sh = claimSheet(K.missed.title, 'smug'); col = sh.col;
    col.appendChild(h('p', { class: 'jz-sum jz-fade', text: K.missed.summary }));
    addAsk(col);
    if (canReveal()) col.appendChild(revealBtn());
    col.appendChild(againBtn('再找找'));
    sh.kind = 'missed';
  }
  function reveal() {
    var L = S.L, c = curClaim(), sh, col;
    C.res[C.i] = 'shown';
    if (c.valid) {
      noteC(c, 'shownOk');
      sh = claimSheet(K.shownOk.title, 'smug'); sh.won = true; col = sh.col;
      col.appendChild(h('div', { class: 'jz-head jz-fade' }, [head('smug', 60), h('div', { class: 'jz-quip', text: c.ok })]));
      col.appendChild(h('p', { class: 'jz-sum jz-fade', text: K.shownOk.summary }));
      leanBox('Lean 检查通过：', claimLean(L, c)).forEach(function (el) { col.appendChild(el); });
      col.appendChild(onBtn());
      sh.kind = 'shownOk';
      return;
    }
    noteC(c, 'shown');
    C.w = c.example;
    paintBoard();
    sh = claimSheet(K.shown.title, 'smug'); sh.won = true; col = sh.col;
    col.appendChild(h('div', { class: 'jz-lead jz-fade', text: K.shown.lead }));
    col.appendChild(boardOf(L, c.example));
    col.appendChild(h('div', { class: 'jz-rows jz-fade' }, [holdRow(c.reading, false)]));
    col.appendChild(h('div', { class: 'jz-head jz-fade' }, [head('meh', 60), h('div', { class: 'jz-quip', text: c.caught })]));
    col.appendChild(h('p', { class: 'jz-sum jz-fade', text: K.shown.summary }));
    leanBox('这条定理打包时就用 Lean 查过了：', claimLean(L, c, c.example)).forEach(function (el) { col.appendChild(el); });
    col.appendChild(onBtn());
    sh.kind = 'shown';
  }
  var RES = { caught: ['✓ 抓到漏洞', 'is-ok'], fine: ['✓ 认出没毛病', 'is-ok'], shown: ['看了答案', 'is-q'] };
  // 一句的结果怎么写：错过几次才说对的不打勾
  function resMark(res, bad) {
    if (bad && (res === 'caught' || res === 'fine')) return ['错 ' + bad + ' 次后' + (res === 'caught' ? '抓到' : '认出'), 'is-q'];
    return RES[res] || RES.shown;
  }
  // 几句合起来：ok 一次就说对的，bad 错过才说对的，shown 看了答案的。全是 ok 才叫“全对”
  function tally(res, bad, n) {
    var t = { ok: 0, bad: 0, shown: 0 };
    for (var k = 0; k < n; k++) t[res[k] !== 'caught' && res[k] !== 'fine' ? 'shown' : bad[k] ? 'bad' : 'ok'] += 1;
    return t;
  }
  function resRows(L, res, bad) {
    return h('div', { class: 'jz-rows jz-fade' }, C.list.map(function (id, k) {
      var m = resMark(res[k], bad[k]);
      return h('div', { class: 'jz-row' }, [h('div', { class: 'l1' }, [h('span', { class: 'rd', text: claimOf(L, id).reading }), mark(m[0], m[1])])]);
    }));
  }
  function roundEnd() {
    if (DAILY) { dailyEnd(); return; }
    var L = S.L, t = tally(C.res, C.bad, C.list.length), pass = !t.shown;
    upd(L.id, function (x) {
      x.round = (+x.round || 0) + 1;
      if (pass && !x.passed) { x.passed = true; x.skipped = false; x.tEnd = Date.now(); }
    });
    if (pass) S.passed = true;
    paintProg();
    paintSkip();
    var sh = claimSheet(!pass ? K.done.title : t.bad ? '这一轮过了！' : '这一轮全对！', 'meh', pass), col = sh.col;
    sh.won = true;
    sh.kind = pass ? 'pass' : 'done';
    col.appendChild(resRows(L, C.res, C.bad));
    if (pass) {
      col.appendChild(h('div', { class: 'jz-head jz-fade' }, [head('meh', 60), h('div', { class: 'jz-quip', text: L.quipDefault })]));
      col.appendChild(nextButton());
      return;
    }
    col.appendChild(h('p', { class: 'jz-sum jz-fade', text: '有 ' + t.shown + ' 句是看了答案的。再来一轮，较真换几句新的说；一句答案都不看就过关。' }));
    col.appendChild(h('button', { type: 'button', class: 'a-btn a-main jz-fade', style: 'width:100%', text: '再来一轮', onclick: function () {
      close(function () { C.round += 1; C.list = L.rounds[C.round % L.rounds.length]; C.res = []; C.bad = []; setClaim(0); });
    } }));
    col.appendChild(h('button', { type: 'button', class: 'a-link', style: 'align-self:center', text: nextOf(L) ? '跳过，去下一关' : '先不玩了', onclick: function () { close(skip); } }));
  }

  // ---------- 每日一题 ----------
  // 成绩只认每句第一次说完时的：说完之前错几次记在 bad，结果记在 score，结果记上了就不再改
  function keepFirst(x, k, kind) {
    if (!Array.isArray(x.score)) x.score = [];
    if (!Array.isArray(x.bad)) x.bad = [];
    if (x.score[k]) return;
    x.bad[k] = (x.bad[k] || 0) + (isMiss(kind) ? 1 : 0);
    if (!isMiss(kind)) x.score[k] = kind === 'shownOk' ? 'shown' : kind;
  }
  // 2026-12-24 以前没记 bad，错过再改对的也写成“全对”：照 log 里一步一步的记录补上
  function fixOld() {
    var r = readRec(), changed = false;
    LEVELS.forEach(function (L) {
      var x = r.levels[L.id], y = {}, list = L.rounds[0];
      if (!x || typeof x !== 'object' || Array.isArray(x.bad) || !Array.isArray(x.log) || !x.log.length) return;
      x.log.forEach(function (line) {
        list.some(function (id, k) {
          var c = claimOf(L, id), said = clip(c.reading, 40), got = String(line).slice(said.length);
          if (String(line).indexOf(said) !== 0 || !/^[✓✗]/.test(got)) return false;
          keepFirst(y, k, got === LOG_MARK.fine ? (c.valid ? 'fine' : 'caught') : got === LOG_MARK.shown ? 'shown' : 'missed');
          return true;
        });
      });
      if (!y.score) return;
      if (!x.passed || list.every(function (id, k) { return !!y.score[k]; })) x.score = y.score;
      x.bad = list.map(function (id, k) { return y.bad[k] || 0; });
      if (!x.passed) x.bad.length = y.bad.length;
      changed = true;
    });
    if (changed) store(RKEY, JSON.stringify(r));
  }
  // 一天的 4 句说完就算做完了（错过的、看了答案的也算）；当天做完的记 onDay，算连续几天。
  // 第一次做完，照成绩里记的写（中途退出重来过的，前面错的也在里面）；做完以后再做一遍，照这一遍的写
  function dailyEnd() {
    var L = S.L, today = isToday(L), again, x, t, pass;
    upd(L.id, function (y) {
      again = !!y.passed;
      if (!again) {
        // 成绩里缺的几句照这一遍的补上（浏览器不让存，或者半路在主游戏里换了人）
        C.list.forEach(function (id, k) { if (!y.score || !y.score[k]) { keepFirst(y, k, C.res[k]); y.bad[k] = C.bad[k] || 0; } });
        y.passed = true; y.skipped = false; y.tEnd = Date.now();
      }
      if (today) y.onDay = true;
      x = again ? { score: C.res, bad: C.bad } : y;
    });
    S.passed = true;
    t = tally(x.score, x.bad, C.list.length);
    pass = t.ok === C.list.length;
    var sh = claimSheet(pass ? (again ? '这次全对！' : today ? '今天全对！' : '全对！') : (today ? '今天的题做完了' : '这天的题做完了'), 'meh', true, !pass), col = sh.col;
    sh.kind = pass ? 'pass' : 'done';
    col.appendChild(resRows(L, x.score, x.bad));
    var slips = [t.bad ? '有 ' + t.bad + ' 句你错了才改对' : '', t.shown ? '有 ' + t.shown + ' 句你是看了答案的' : ''].filter(Boolean).join('，');
    col.appendChild(h('div', { class: 'jz-head jz-fade' }, [head(pass ? 'meh' : 'smug', 60),
      h('div', { class: 'jz-quip', text: pass ? L.quipDefault : '嘿嘿，' + slips + '。明天再来较真！' })]));
    if (today) {
      var n = streak(), next = LEVELS[L.no];
      col.appendChild(h('p', { class: 'jz-sum jz-fade', text: (n >= 2 ? '你已经连续 ' + n + ' 天做完当天的题了。' : '') + (next ? '明天（' + dateOf(next) + '）还有新题。' : '新题还在路上，过几天再来看看。') }));
    }
    col.appendChild(h('button', { type: 'button', class: 'a-btn a-main jz-fade', style: 'width:100%', text: today ? '好的' : '回到往期', onclick: function () { close(showList); } }));
  }
  function pastButton() {
    return h('button', { type: 'button', class: 'jz-sel-dots jz-past', 'aria-label': '往期的题', onclick: function () { if (!S || !(S.busy || S.sheet)) showList(); } }, [h('span', { text: '往期' }), art(LIST)]);
  }
  // 往期：出过的题一天一行（今天的在最上面），点哪天做哪天。今天的题做完以后，打开这一页先看到这里
  function showList() {
    if (S) quit();
    S = null;
    ui = null;
    empty(app);
    var ti = todayIdx(), tl = todayLevel(), n = streak(), box;
    document.title = '较真 · 每日一题';
    if (/^https?:$/.test(location.protocol)) { try { history.replaceState(null, '', location.pathname); } catch (e) { /* 改不了地址就算了 */ } }
    var main = h('div', { class: 'jz-main jz-list' });
    var back = HOME ? h('a', { class: 'jz-back', href: HOME, 'aria-label': '回到开始页' }, [art(BACK)]) : null;
    main.appendChild(h('div', { class: 'jz-top' }, [back, h('div', { class: 'jz-ttl' }, [h('div', { class: 'jz-tag-s', text: T.tag }), h('h1', { text: '往期的题' })])]));
    if (!tl) box = [h('p', { text: '新题还在路上，过几天再来看看。先做做往期的题吧。' })];
    else if (!isDone(tl.id)) box = [h('p', { text: '今天（' + dateOf(tl) + '）的题还没做。' }), h('button', { type: 'button', class: 'a-btn a-main', style: 'width:100%', text: '做今天的题', onclick: function () { show(tl); } })];
    else box = [h('p', { text: '今天的题做完了' + (n >= 2 ? '，已经连续 ' + n + ' 天' : '') + '。' + (LEVELS[ti + 1] ? '明天（' + dateOf(LEVELS[ti + 1]) + '）还有新题。' : '新题还在路上，过几天再来看看。') })];
    main.appendChild(h('div', { class: 'jz-sum jz-today' }, box));
    main.appendChild(h('div', { class: 'jz-days' }, LEVELS.filter(isOpen).reverse().map(function (Q) {
      var x = rec(Q.id), all = Q.rounds[0].length;
      var m = !x.passed ? null : tally(x.score || [], x.bad || [], all).ok === all ? ['✓ 全对', 'is-ok'] : ['做完了', 'is-q'];
      return h('button', { type: 'button', class: 'jz-day' + (Q.no - 1 === ti ? ' is-today' : ''), onclick: function () { show(Q); } }, [
        h('span', { class: 'dt', text: Q.no - 1 === ti ? '今天' : dateOf(Q) }),
        ART[Q.art] ? art(ART[Q.art]) : null,
        h('span', { class: 'nm', text: Q.name }),
        m ? mark(m[0], m[1]) : Q.no - 1 > ti ? h('span', { class: 'jz-soon', text: '还没到' }) : null,
      ]);
    })));
    if (DAILY.preview) main.appendChild(h('p', { class: 'jz-note', text: '这是预览：' + LEVELS.length + ' 天的题都放出来了。上线以后每天只出一道，没到的天打不开。' }));
    main.appendChild(h('p', { class: 'jz-note', text: '每天一道新题，是 AI（Claude）照生活里的小场景出的；每句话有没有漏洞，都事先用 Lean 查过。' }));
    app.appendChild(main);
    if (!still()) [].forEach.call(main.children, function (el, k) { el.classList.add('jz-rise'); el.style.animationDelay = Math.min(k, 6) * 45 + 'ms'; });
    main.scrollTop = 0;
  }

  // 打开哪一关（每日一题：地址里指定的那天到了才开；不指定就开今天的题，今天的做完了先看往期）
  var want = null;
  try { want = byId(new URLSearchParams(location.search).get('l')); } catch (e) { want = null; }
  if (DAILY) {
    fixOld();
    if (want && !isOpen(want)) want = null;
    if (want) show(want);
    else if (todayLevel() && !isDone(todayLevel().id)) show(todayLevel());
    else showList();
  } else show(want || firstOpen() || LEVELS[0]);

  // 给自动测试用
  window.JZAI = {
    get state() { return S; },
    get level() { return S.L.id; },
    submit: function () { submit(); },
    setText: function (t) { ui.ta.value = t; onText(); },
    show: function (id) { show(byId(id)); },
    get status() { return status; },
    demo: DEMO,
    // 找反例
    get claim() { return C && S.L.mode === 'claims' ? { id: curClaim().id, i: C.i, round: C.round, w: C.w, res: C.res.slice(), bad: C.bad.slice() } : null; },
    setWorld: function (i) { C.w = i; paintBoard(); },
    flip: function (k) { flip(k); },
    check: function () { claimCheck(); },
    ok: function () { claimOk(); },
    get sheetKind() { return S && S.sheet ? S.sheet.kind || null : null; },
    // 每日一题
    get view() { return S ? S.L.id : 'list'; },
    daily: DAILY ? { todayIdx: todayIdx, streak: streak, dateOf: function (id) { return dateOf(byId(id)); }, list: function () { showList(); } } : null,
    claimLean: function (id, i) { return claimLean(S.L, claimOf(S.L, id), i); },
  };
})();
