// 《较真》AI 关样品页的界面（不用框架）。数据在 window.JZ_AI，打包时由 build/build-ai.mjs 写进来。
// 网页里有 <meta name="jz-ai" content="接口地址"> 时（服务器放这个页面时自动加上：本机的 server/server.mjs 加 /api/ai，
// play.s2i2.si 上加 /jiaozhen/api/ai），玩家写的理由发给服务器：
//   较真（Claude）翻成 Lean，Lean 判定、复查，结果一段段流回来（NDJSON，见 server/ai/persuade.mjs），这里边收边画。
// 没有这个 meta 时（双击打开的文件、claude.ai 上的页面）是演示版：只能试几句事先跑好的话，较真的话也是事先写好的。
// 玩家写的字一律用 textContent 放进页面，不当 HTML。
(function () {
  'use strict';
  var D = window.JZ_AI, L = D.level, T = D.text, K = T.kinds;
  var meta = document.querySelector('meta[name="jz-ai"]');
  var API = meta && meta.getAttribute('content');
  var DEMO = !API;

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
  var ICON = {
    vase: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M5.5 1.8 H10.5 M6.3 1.8 V4 C3.8 5 3.2 8.6 4.3 11.2 C5 13 6.2 14.2 8 14.2 C9.8 14.2 11 13 11.7 11.2 C12.8 8.6 12.2 5 9.7 4 V1.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    hand: '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M4.6 14 V6.2 a1.1 1.1 0 0 1 2.2 0 V8.6 V3.6 a1.1 1.1 0 0 1 2.2 0 V8.4 V4.6 a1.1 1.1 0 0 1 2.2 0 V10 Q11.2 14 8.2 14 Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  };
  var BROKEN_VASE = '<svg viewBox="0 0 30 28" width="30" height="28" aria-hidden="true" style="margin-bottom:16px"><path d="M10 2 H18 M11.2 2 V5 C7.5 6.5 6.6 11 8 15 L9.4 17.6 L12 15.6 L14 18.4 L16.4 15.8 L19 17.4 C20.6 12.2 20 6.8 16.8 5 V2" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><path d="M4 27 L6.6 23.2 L9.4 27 Z M15 27 L17.2 23.8 L20.8 27 Z M23 27 L24.8 24.6 L27 27 Z" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="1.6" stroke-linejoin="round"/></svg>';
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

  // ---------- 状态 ----------
  var S = { hints: 0, busy: false, passed: load('jiaozhen_ai_passed_' + L.id) === '1', sheet: null, timers: [], showLean: false, status: null };
  var sid = load('jiaozhen_ai_sid');
  if (!sid) { sid = 'a' + Math.random().toString(36).slice(2) + Date.now().toString(36); store('jiaozhen_ai_sid', sid); }

  // ---------- 关卡页 ----------
  var app = h('div', { class: 'jz-app' });
  var main = h('div', { class: 'jz-main' });
  var noEl = h('div', { class: 'jz-no', title: '第 ' + L.no + ' 关' });
  function paintNo() { noEl.textContent = S.passed ? '✓' : String(L.no); noEl.className = 'jz-no' + (S.passed ? ' is-done' : ''); noEl.setAttribute('aria-label', S.passed ? '这一关过了' : '第 ' + L.no + ' 关'); }
  paintNo();
  main.appendChild(h('div', { class: 'jz-top' }, [
    h('div', { class: 'jz-ttl' }, [h('div', { class: 'jz-tag-s', text: '第 ' + L.no + ' 关 · ' + T.tag }), h('h1', { text: L.name })]), noEl]));
  var folk = h('div', { class: 'jz-folk' }, L.people.map(function (p, k) { return h('div', { class: 'jz-p' }, [person(k, 36), h('span', { text: p.name })]); }));
  folk.appendChild(art(BROKEN_VASE));
  main.appendChild(h('div', { class: 'jz-card', style: 'flex-direction:column;align-items:stretch' }, [h('div', { style: 'display:flex;justify-content:center' }, [folk]), h('p', { text: L.scene })]));
  main.appendChild(h('div', { class: 'jz-said' }, [h('div', { class: 'k', text: T.origLabel }), h('p', { text: '“' + L.original + '”' })]));
  main.appendChild(h('div', { class: 'jz-ai' }, [head('smug', 58), h('div', { class: 'b' }, [h('b', { text: '较真：' }), h('b', { text: '「' + L.aiSays + '」' })])]));
  main.appendChild(h('p', { class: 'jz-task', text: L.task }));

  var ta = h('textarea', { id: 'jz-text', rows: '4', maxlength: String(L.maxLen), placeholder: L.placeholder, 'aria-label': '你的理由', spellcheck: 'false' });
  ta.value = load('jiaozhen_ai_draft_' + L.id) || '';
  var cnt = h('span', { class: 'cnt' });
  var msg = h('p', { class: 'jz-msg', role: 'status', hidden: true });
  main.appendChild(h('div', { class: 'jz-write' }, [
    h('label', { class: 'lbl', for: 'jz-text', text: '因为' }), ta,
    h('div', { class: 'tail' }, [h('span', { class: 't', text: '所以，' + L.conclusion + '。' }), cnt]), msg]));

  var hintBox = h('div', { class: 'jz-hints', 'aria-live': 'polite', hidden: true });
  main.appendChild(hintBox);

  var chips = [];
  if (DEMO) {
    chips = D.demo.map(function (d) {
      return h('button', { type: 'button', class: 'jz-chip', text: d.label, onclick: function () { ta.value = d.text; onText(); ta.focus(); } });
    });
    main.appendChild(h('div', { class: 'jz-try' }, [h('div', { class: 'h', text: '试试这些写法：' }), h('div', { class: 'jz-chips' }, chips)]));
    main.appendChild(h('p', { class: 'jz-note', text: '这是演示版：只能试上面几种写法，较真的话是事先写好的，判定是事先用 Lean 算好、查过的。放到服务器上，较真（Claude）会现场读你自己写的话，Lean 现场检查。' }));
  } else {
    main.appendChild(h('p', { class: 'jz-note', text: '你写的理由会发给 Claude（Anthropic 的 AI）来读，也会记下来用来改进游戏。对错由 Lean 检查。' }));
  }
  var modeNote = h('p', { class: 'jz-note', hidden: true });
  main.appendChild(modeNote);

  var goBtn = h('button', { type: 'button', class: 'a-btn a-main', style: 'flex:1', text: T.checkLabel, onclick: submit });
  var hintBtn = h('button', { type: 'button', class: 'a-btn', onclick: hint });
  var clearBtn = h('button', { type: 'button', class: 'a-btn', text: '清空', onclick: function () { ta.value = ''; onText(); ta.focus(); } });
  app.appendChild(main);
  app.appendChild(h('div', { class: 'jz-bar' }, [goBtn, hintBtn, clearBtn]));
  document.getElementById('app').appendChild(app);

  function grow() { ta.style.height = 'auto'; ta.style.height = Math.max(118, ta.scrollHeight + 4) + 'px'; }
  function onText() {
    var n = ta.value.length;
    cnt.textContent = n + '/' + L.maxLen;
    cnt.className = 'cnt' + (n >= L.maxLen ? ' is-full' : '');
    ta.className = ta.value.trim() ? 'has' : '';
    chips.forEach(function (c, i) { c.className = 'jz-chip' + (norm(D.demo[i].text) === norm(ta.value) ? ' is-on' : ''); });
    say('');
    store('jiaozhen_ai_draft_' + L.id, ta.value || null);
    grow();
    paintBar();
  }
  function paintBar() {
    goBtn.disabled = S.busy || !ta.value.trim();
    var left = L.hints.length - S.hints;
    hintBtn.textContent = '提示（' + left + '）';
    hintBtn.disabled = left <= 0;
    clearBtn.disabled = S.busy || !ta.value;
  }
  function say(t) { msg.textContent = t; msg.hidden = !t; }
  function hint() {
    if (S.hints >= L.hints.length) return;
    S.hints += 1;
    empty(hintBox);
    L.hints.slice(0, S.hints).forEach(function (t) { hintBox.appendChild(h('p', { text: t })); });
    hintBox.hidden = false;
    paintBar();
    hintBox.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  ta.addEventListener('input', onText);
  onText();

  if (!DEMO) {
    fetch(API + '/status').then(function (r) { return r.json(); }).then(function (j) {
      S.status = j;
      if (j.ai === 'mock') { modeNote.textContent = '现在是模拟模式：较真不调 Claude，只认几种固定说法（判定照样是 Lean 现场查的）。'; modeNote.hidden = false; }
      else if (j.ai === 'off') { modeNote.textContent = '服务器上的较真还没接好：' + (j.reason || ''); modeNote.hidden = false; }
    }).catch(function () {});
  }

  // ---------- 说服较真 ----------
  function submit() {
    var text = ta.value.trim();
    if (!text || S.busy) return;
    if (DEMO) {
      var d = D.demo.filter(function (x) { return norm(x.text) === norm(text); })[0];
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
      body: JSON.stringify({ level: L.id, text: text, sid: sid }), signal: ctl ? ctl.signal : undefined,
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
    var scrim = h('div', { class: 'jz-scrim', onclick: function () { if (S.sheet && S.sheet.ended) close(); } });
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
        var code = s.lean ? h('code', { text: s.lean, hidden: !S.showLean }) : null;
        if (code) codes.push(code);
        var row = h('div', { class: 'jz-row jz-fade', style: 'animation-delay:' + (k * 70) + 'ms' }, [
          h('div', { class: 'l1' }, [h('span', { class: 'rl', text: s.role === 'step' ? '所以' : '因为' }), h('span', { class: 'rd', text: s.reading }), slot]),
          code]);
        box.appendChild(row);
        return { row: row, slot: slot };
      });
      sh.readBox.appendChild(box);
      if (codes.length) {
        var tog = h('button', { type: 'button', class: 'a-link', style: 'align-self:flex-start;font-size:15px', 'aria-expanded': String(S.showLean) });
        var paint = function () { tog.textContent = S.showLean ? '收起 Lean 写法' : '看看较真翻成的 Lean'; tog.setAttribute('aria-expanded', String(S.showLean)); codes.forEach(function (c) { c.hidden = !S.showLean; }); };
        tog.addEventListener('click', function () { S.showLean = !S.showLean; paint(); });
        paint();
        sh.readBox.appendChild(tog);
      }
    }
    sh.leanWait = wait('Lean 在检查');
    sh.readBox.appendChild(sh.leanWait);
  }

  function onVerdict(sh, ev) {
    if (sh.leanWait) { sh.leanWait.remove(); sh.leanWait = null; }
    if (!sh.readBox.firstChild) sh.readBox.hidden = true;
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
      if (ev.kind === 'short' && ev.at == null && ev.conclHolds != null) wrows.push(holdRow('结论：' + L.conclusion, ev.conclHolds));
      if (wrows.length) {
        rest.appendChild(h('div', { class: 'jz-sec', text: '这种情况下：' }));
        rest.appendChild(h('div', { class: 'jz-rows' }, wrows));
      }
      setTimeout(function () {
        var top = leadEl.offsetTop - 70;
        if (top > sh.sheet.scrollTop + sh.sheet.clientHeight * 0.5) sh.sheet.scrollTo({ top: top, behavior: 'smooth' });
      }, 60);
    } else if (!pass) {
      sh.sitEl = h('div', { class: 'jz-bub' }, [wait('较真在想怎么说')]);
      rest.appendChild(h('div', { class: 'jz-ai jz-fade' }, [head('smug', 50), sh.sitEl]));
    }
    if (!pass) {
      if (K[ev.kind].summary) rest.appendChild(h('p', { class: 'jz-sum jz-fade', text: K[ev.kind].summary }));
      if (ev.theorems) rest.appendChild(h('p', { class: 'jz-small', text: '这个判定用 Lean 复查过：' + ev.theorems + ' 条定理，全部通过。' }));
      rest.appendChild(h('button', { type: 'button', class: 'a-btn a-main jz-fade', style: 'width:100%', text: '再改改', onclick: function () { close(function () { ta.focus(); }); } }));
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

  function onProof(sh, ev) {
    if (sh.proofWait) { sh.proofWait.remove(); sh.proofWait = null; }
    var rest = sh.rest;
    rest.appendChild(h('p', { class: 'jz-text jz-fade', text: ev.proofText }));
    rest.appendChild(h('div', { class: 'jz-head jz-fade' }, [head('meh', 60), h('div', { class: 'jz-quip', text: ev.quip })]));
    var code = h('div', { class: 'jz-code', hidden: true }, [
      h('div', { class: 'lb', text: ev.by === 'ai' ? '较真照你的话写的证明，Lean 检查通过：' : '较真没能照你的话一步步写出来，就把 ' + (D.worlds || 64) + ' 种情况一种种查了一遍，Lean 检查通过：' }),
      h('pre', { text: ev.lean }),
      h('div', { class: 'lb', text: '-- 后面是注释，写着这几行对应你说的哪句话。' }),
      h('div', { class: 'lb', text: T.leanLegend }),
    ]);
    var tog = h('button', { type: 'button', class: 'a-link', style: 'align-self:center', 'aria-expanded': 'false', text: '想看看 Lean 里怎么写？', onclick: function () { code.hidden = !code.hidden; tog.setAttribute('aria-expanded', String(!code.hidden)); } });
    rest.appendChild(tog);
    rest.appendChild(code);
    rest.appendChild(h('button', { type: 'button', class: 'a-btn a-main', style: 'width:100%', text: '好的', onclick: function () { S.passed = true; store('jiaozhen_ai_passed_' + L.id, '1'); paintNo(); close(); } }));
  }

  function onError(sh, ev) {
    ['leanWait', 'proofWait'].forEach(function (k) { if (sh[k]) { sh[k].remove(); sh[k] = null; } });
    if (sh.readBox.querySelector('.jz-wait')) empty(sh.readBox);
    setPill('出岔子了', 'meh');
    sh.rest.appendChild(h('p', { class: 'jz-sum jz-fade', text: ev.message || '出了点问题，过一会儿再试试。' }));
    sh.rest.appendChild(h('button', { type: 'button', class: 'a-btn a-main', style: 'width:100%', text: '知道了', onclick: function () { close(); } }));
    finish(sh);
  }

  // 给自动测试用
  window.JZAI = { state: S, submit: submit, setText: function (t) { ta.value = t; onText(); }, demo: DEMO };
})();
