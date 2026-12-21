/* 较真 · D 版六关的界面逻辑
   关卡内容、句子、对错、反例和试玩记录，全部来自 window.Jiaozhen（jiaozhen-engine.js，Lean 事先算好）。
   这里只管界面：在哪一屏、积木放在哪、拖动、格子和开关、面板开合。行为照着 源码/src/app.js。 */
(function () {
  var J = window.Jiaozhen;
  if (!J) return;
  var LV = J.levels, T = J.text, LB = J.labels;

  // ---------- 较真的脸（100×100 的格子里画） ----------
  function face(o) { var f = { spark: 'none', vein: 'none', blush: 'none', sweat: 'none' }; for (var k in o) f[k] = o[k]; return f; }
  var FACES = {
    smug: face({ bl: 'M27 33 Q35 26 43 31', br: 'M57 37 Q65 35 73 37', el: 'M28 44 L42 44 Q42 51 35 51 Q28 51 28 44 Z', er: 'M58 44 L72 44 Q72 51 65 51 Q58 51 58 44 Z', m: 'M39 61 Q52 68 64 57', spark: 'inline' }),
    huff: face({ bl: 'M27 32 L43 38', br: 'M73 32 L57 38', el: 'M29.5 46 a5.5 5.5 0 1 0 11 0 a5.5 5.5 0 1 0 -11 0', er: 'M59.5 46 a5.5 5.5 0 1 0 11 0 a5.5 5.5 0 1 0 -11 0', m: 'M42 64 Q50 57 58 64', vein: 'inline', blush: 'inline' }),
    meh: face({ bl: 'M27 37 L42 32', br: 'M73 37 L58 32', el: 'M29 47 L41 47', er: 'M59 47 L71 47', m: 'M41 62 Q45.5 59 50 62 Q54.5 65 59 62', sweat: 'inline' })
  };
  // 三个人：只靠发型区分（48×48 的格子里画）
  var HAIR = [
    { d: 'M14 14 L17 7 L20 12 L24 5 L28 12 L31 7 L34 14', f: 'none' },
    { d: 'M14 17 Q15 6 24 7 Q33 6 34 17 Q29 11 24 12 Q19 11 14 17 Z M20 4 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 Z', f: '#1E1E1E' },
    { d: 'M13 15 Q14 4 24 4 Q34 4 35 15 Z M34 14 L42 15', f: '#1E1E1E' }
  ];
  // 送礼物：三个人的位置（viewBox 300×250）和六条箭头
  var GP = [[150, 52], [62, 188], [238, 188]], GR = 28, GEDGES = [];
  [0, 1, 2].forEach(function (x) {
    [0, 1, 2].forEach(function (y) {
      if (x === y) return;
      var a = GP[x], b = GP[y], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy);
      var mx = (a[0] + b[0]) / 2 - dy / len * 18, my = (a[1] + b[1]) / 2 + dx / len * 18;
      var tw = function (p, d) { var l = Math.sqrt((mx - p[0]) * (mx - p[0]) + (my - p[1]) * (my - p[1])); return [(p[0] + (mx - p[0]) / l * d).toFixed(1), (p[1] + (my - p[1]) / l * d).toFixed(1)]; };
      var s = tw(a, GR + 3), e = tw(b, GR + 9);
      GEDGES.push({ x: x, y: y, d: 'M' + s[0] + ' ' + s[1] + ' Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + e[0] + ' ' + e[1] });
    });
  });

  // ---------- 状态 ----------
  function freshLevel(P) {
    return P.mode === 'build'
      ? { placement: P.slots.map(function () { return null; }), pop: P.slots.map(function () { return 0; }), hints: 0, sheet: null, fails: 0, done: false }
      : { facts: J.blankFacts(P.id), hints: 0, sheet: null, fails: 0, done: false };
  }
  function freshGame() { return { screen: 'start', cur: 0, lv: LV.map(freshLevel), drag: null, fly: null, code: false, copy: '', copyBox: false, armed: false }; }
  function bools(o) { return JSON.parse(JSON.stringify(o), function (k, v) { return v === 1 ? true : v === 0 ? false : v; }); }

  // 画板里用的预设：直接停在某一屏（判定一样来自 Jiaozhen）
  var SOL = { L1: [['some', 'did'], ['all', 'did']], L2: [['dA', 'kE'], ['kE', 'dA']], L3: [['all', 'other']], L4: [['all', 'paid'], ['lateAll', 'paid']],
    L5: [{ opens: [[1, 1, 1], [0, 0, 0], [0, 0, 0]] }, { opens: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] }], L6: [{ rain: [0, 0, 0], wet: [1, 0, 0] }] };
  var SECS = { L1: 52, L2: 96, L3: 75, L4: 128, L5: 64, L6: 41 };
  var PRE = {
    'L1-loose': { place: ['some', 'did'], check: true }, 'L2-pass': { place: ['kE', 'dA'], check: true }, 'L3-loose': { place: ['all', 'any'], check: true },
    'L4': { place: ['lateAll', null] }, 'L4-strict': { place: ['all', 'paid'], check: true },
    'L5': { facts: { opens: [[1, 0, 0], [0, 1, 0], [0, 0, 0]] } }, 'L5-miss': { facts: { opens: [[1, 1, 1], [0, 0, 0], [0, 0, 0]] }, judge: true },
    'L5-win': { facts: { opens: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] }, judge: true }, 'L6-win': { facts: { rain: [0, 0, 0], wet: [1, 0, 0] }, judge: true }
  };
  function play(rec, g, k) { // 把第 k 关按“先错一次再对”的样子玩过去
    var P = LV[k], L = g.lv[k];
    rec.enter(P.id);
    SOL[P.id].forEach(function (a) {
      if (P.mode === 'build') { var r = J.check(P.id, a); rec.submitBuild(P.id, r); L.placement = a.slice(); if (!r.pass) L.fails++; }
      else { var h = J.judge(P.id, bools(a)); rec.submitHunt(P.id, h); L.facts = bools(a); if (!h.caught) L.fails++; }
    });
    L.done = true;
    var R = rec.data.levels[P.id];
    if (R.tEnd) R.t0 = R.tEnd - SECS[P.id] * 1000;
  }
  function preset(c) {
    var ini = c.props.initial || 'start', g = freshGame(), rec = J.recorder();
    c._rec = rec;
    if (/^select-/.test(ini)) { g.screen = 'select'; g.selKey = ini; g.selFrom = 'start'; c._selScroll = true; } // 选关页的三种状态
    var m = /^L(\d)/.exec(ini);
    if (m) {
      var i = +m[1] - 1, P = LV[i], L = g.lv[i], pr = PRE[ini] || {};
      for (var k = 0; k < i; k++) play(rec, g, k);
      g.screen = 'level'; g.cur = i; rec.enter(P.id);
      if (pr.place) L.placement = pr.place.slice();
      if (pr.facts) L.facts = bools(pr.facts);
      if (pr.check) { var r = J.check(P.id, L.placement); rec.submitBuild(P.id, r); L.sheet = { type: 'build', r: r }; L.done = r.pass; L.fails += r.pass ? 0 : 1; }
      if (pr.judge) { var h = J.judge(P.id, L.facts); rec.submitHunt(P.id, h); L.sheet = { type: 'hunt', r: h }; L.done = h.caught; L.fails += h.caught ? 0 : 1; }
    }
    if (ini === 'end') { LV.forEach(function (Q, k) { play(rec, g, k); }); g.screen = 'end'; rec.setSurvey('prefer', '挑较真的错'); rec.setSurvey('more', '想'); }
    return g;
  }

  function S(c) { return (c.state && c.state.g) || c._g0; }
  function mut(c, fn) { // 复制一份当前状态（含当前这一关），改完交给 setState
    c.setState(function (st) {
      var g0 = (st && st.g) || c._g0, g = Object.assign({}, g0);
      g.lv = g0.lv.slice(); g.lv[g.cur] = Object.assign({}, g0.lv[g.cur]);
      fn(g, g.lv[g.cur], LV[g.cur]);
      return { g: g };
    });
  }

  // ---------- 积木 ----------
  function put(c, id, ti, from) {
    mut(c, function (g, L, P) {
      g.drag = null; g.fly = null;
      if (L.done || L.sheet || !J.accepts(P.id, P.slots[ti].id, id)) return;
      var p = L.placement.slice(), displaced = p[ti];
      if (typeof from === 'number') {
        if (from === ti) return;
        p[from] = displaced && J.accepts(P.id, P.slots[from].id, displaced) ? displaced : null; // 句子里两块互换
      } else { var at = p.indexOf(id); if (at >= 0) p[at] = null; }                          // 从积木区来：原来那块回积木区
      p[ti] = id; L.placement = p; L.pop = L.pop.slice(); L.pop[ti]++;
    });
  }
  function unplace(c, k) { mut(c, function (g, L) { g.drag = null; if (L.done || L.sheet) return; L.placement = L.placement.slice(); L.placement[k] = null; }); }

  function rootOf(el) { return el && el.closest ? el.closest('[data-jz]') : null; }
  function frame(root) { var r = root.getBoundingClientRect(); return { r: r, s: (r.width / root.offsetWidth) || 1 }; }
  function rel(f, b) { return { x: (b.left - f.r.left) / f.s, y: (b.top - f.r.top) / f.s, w: b.width / f.s, h: b.height / f.s }; }

  function tapBank(c, id, el) {
    var g = S(c), P = LV[g.cur], L = g.lv[g.cur], p = L.placement;
    if (L.done || L.sheet || g.fly || p.indexOf(id) > -1) return;
    var i = -1;
    P.slots.forEach(function (s, k) { if (i < 0 && p[k] == null && J.accepts(P.id, s.id, id)) i = k; });
    if (i < 0) P.slots.forEach(function (s, k) { if (i < 0 && J.accepts(P.id, s.id, id)) i = k; });
    if (i < 0) return;
    var root = rootOf(el), t = root && root.querySelector('[data-slot="' + i + '"]');
    if (!t || typeof requestAnimationFrame === 'undefined') { put(c, id, i, 'bank'); return; }
    var f = frame(root), a = rel(f, el.getBoundingClientRect()), b = rel(f, t.getBoundingClientRect());
    mut(c, function (g2) { g2.fly = { id: id, x: a.x, y: a.y, w: a.w, h: a.h, go: false }; });
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      mut(c, function (g2) { g2.fly = { id: id, x: b.x + (b.w - a.w) / 2, y: b.y + (b.h - a.h) / 2, w: a.w, h: a.h, go: true }; });
    }); });
    c._t1 = setTimeout(function () { put(c, id, i, 'bank'); }, 180);
  }
  function down(c, id, from) {
    return function (e) {
      if (e.button > 0) return;
      var el = e.currentTarget, root = rootOf(el);
      if (!root) return;
      e.preventDefault();
      var f = frame(root), b = rel(f, el.getBoundingClientRect());
      var d = { x0: e.clientX, y0: e.clientY, dx: (e.clientX - f.r.left) / f.s - b.x, dy: (e.clientY - f.r.top) / f.s - b.y, moved: false, over: null };
      function move(ev) {
        if (!d.moved && Math.abs(ev.clientX - d.x0) + Math.abs(ev.clientY - d.y0) < 6) return;
        d.moved = true;
        if (ev.cancelable) ev.preventDefault();
        var f2 = frame(root), hit = document.elementFromPoint(ev.clientX, ev.clientY), sl = hit && hit.closest ? hit.closest('[data-slot]') : null;
        d.over = sl && root.contains(sl) ? +sl.getAttribute('data-slot') : null;
        var o = d.over;
        mut(c, function (g) { g.drag = { id: id, from: from, x: (ev.clientX - f2.r.left) / f2.s - d.dx, y: (ev.clientY - f2.r.top) / f2.s - d.dy, w: b.w, h: b.h, over: o }; });
      }
      function up(ev) {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        if (ev.type === 'pointercancel') { mut(c, function (g) { g.drag = null; }); return; }
        if (!d.moved) { if (from === 'bank') tapBank(c, id, el); else unplace(c, from); return; }
        var g = S(c), P = LV[g.cur];
        if (typeof d.over === 'number' && J.accepts(P.id, P.slots[d.over].id, id)) put(c, id, d.over, from);
        else if (from !== 'bank') unplace(c, from); // 拖回积木区（或拖出句子）就放回去
        else mut(c, function (g2) { g2.drag = null; });
      }
      window.addEventListener('pointermove', move, { passive: false });
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    };
  }
  function kb(fn) { return function (e) { if (!e || e.detail === 0) fn(e); }; } // 键盘回车、空格；手指和鼠标的点由 down 处理

  // ---------- 流程 ----------
  function enter(c, i) { c._rec.enter(LV[i].id); mut(c, function (g) { g.screen = 'level'; g.cur = i; g.code = false; g.drag = null; g.fly = null; }); }
  function nextOpen(rec) { var n = -1; LV.forEach(function (P, k) { var R = rec.data.levels[P.id]; if (n < 0 && !R.passed && !R.skipped) n = k; }); return n; }
  function goNext(c) {
    var g = S(c);
    if (g.cur < LV.length - 1) enter(c, g.cur + 1);
    else mut(c, function (g2) { g2.screen = 'end'; g2.code = false; });
  }
  function check(c) {
    var g = S(c), P = LV[g.cur], L = g.lv[g.cur];
    if (L.done || !J.sentence(P.id, L.placement).ready) return;
    var r = J.check(P.id, L.placement);
    c._rec.submitBuild(P.id, r);
    mut(c, function (g2, L2) { L2.sheet = { type: 'build', r: r }; if (r.pass) L2.done = true; else L2.fails += 1; g2.code = false; });
  }
  function judge(c) {
    var g = S(c), P = LV[g.cur], L = g.lv[g.cur];
    if (L.done) return;
    var r = J.judge(P.id, L.facts);
    c._rec.submitHunt(P.id, r);
    mut(c, function (g2, L2) { L2.sheet = { type: 'hunt', r: r }; if (r.caught) L2.done = true; else L2.fails += 1; g2.code = false; });
  }
  function flip(c, key, a, b) {
    mut(c, function (g, L) {
      if (L.done) return;
      L.facts = JSON.parse(JSON.stringify(L.facts)); L.sheet = null;
      if (key === 'opens') L.facts.opens[a][b] = !L.facts.opens[a][b]; else L.facts[key][a] = !L.facts[key][a];
    });
  }

  // ---------- 情况插图 ----------
  function sitVM(P, f, hl) {
    hl = hl || { people: [], keys: [], doors: [], days: [] };
    var has = function (list, k) { return list.indexOf(k) > -1; };
    var v = { vTrash: P.view === 'trash', vKeys: P.view === 'keys', vGifts: P.view === 'gifts', vLate: P.view === 'late', vRain: P.view === 'rain' };
    if (f.trash || f.late) v.people = [0, 1, 2].map(function (k) {
      var o = { name: LB.people[k], hair: HAIR[k].d, hf: HAIR[k].f, cls: 'jz-pers' + (has(hl.people, k) ? ' is-hl' : '') };
      if (f.trash) { o.icTrash = true; o.t1 = f.trash[k] ? '倒过垃圾' : '没倒过'; o.c1 = 'jz-tag' + (f.trash[k] ? ' is-on' : ''); o.t2 = ''; }
      if (f.late) { o.icClock = true; o.t1 = f.late[k] ? '迟到了' : '准时到'; o.c1 = 'jz-tag' + (f.late[k] ? ' is-on' : ''); o.t2 = f.paid[k] ? '交了罚款' : '没交罚款'; o.c2 = 'jz-tag' + (f.paid[k] ? ' is-on' : ''); }
      return o;
    });
    if (f.opens) {
      v.gdoors = [0, 1, 2].map(function (d) { return { d: LB.doors[d], cls: 'jz-gd' + (has(hl.doors, d) ? ' is-hl' : '') }; });
      v.grid = [0, 1, 2].map(function (k) {
        return { k: LB.keys[k], cls: 'jz-gk' + (has(hl.keys, k) ? ' is-hl' : ''), cells: [0, 1, 2].map(function (d) {
          var on = !!f.opens[k][d];
          return { open: on, shut: !on, cls: 'jz-cell ' + (on ? 'is-open' : 'is-shut') + (has(hl.keys, k) && has(hl.doors, d) ? ' is-hl' : '') };
        }) };
      });
    }
    if (f.rain) v.days = [0, 1, 2].map(function (t) {
      return { name: LB.days[t], cls: 'jz-day' + (has(hl.days, t) ? ' is-hl' : ''), t1: f.rain[t] ? '下雨' : '没下雨', c1: 'jz-tag' + (f.rain[t] ? ' is-on' : ''), t2: f.wet[t] ? '地上湿' : '地上干', c2: 'jz-tag' + (f.wet[t] ? ' is-on' : '') };
    });
    if (f.gift) {
      GEDGES.forEach(function (e, n) { v['e' + n] = { d: e.d, show: f.gift[e.x][e.y] ? 'inline' : 'none' }; });
      [0, 1, 2].forEach(function (k) {
        v['s' + k] = f.gift[k][k] ? 'inline' : 'none';
        v['n' + k] = { name: LB.people[k], x: GP[k][0], y: GP[k][1], ty: GP[k][1] + 5, ring: has(hl.people, k) ? 'inline' : 'none' };
      });
    }
    return v;
  }
  function blank(P) { return { trash: { trash: [0, 0, 0] }, late: { late: [0, 0, 0], paid: [0, 0, 0] }, keys: { opens: [[0, 0, 0], [0, 0, 0], [0, 0, 0]] }, gifts: { gift: [[0, 0, 0], [0, 0, 0], [0, 0, 0]] }, rain: { rain: [0, 0, 0], wet: [0, 0, 0] } }[P.view]; }

  // ---------- 给模板的值 ----------
  function vals(c) {
    if (!c._g0) c._g0 = preset(c);
    if (!c._jzId) c._jzId = 'jg' + Math.random().toString(36).slice(2, 9);
    var g = S(c), rec = c._rec, D = rec.data, i = g.cur, P = LV[i], L = g.lv[i];
    var isLevel = g.screen === 'level', isBuild = isLevel && P.mode === 'build', isHunt = isLevel && P.mode === 'hunt';
    var nx = nextOpen(rec), left = P.hints.length - L.hints;
    var v = {
      uid: c._jzId, isStart: g.screen === 'start', isLevel: isLevel, isEnd: g.screen === 'end', isBuild: isBuild, isHunt: isHunt,
      startLabel: !D.startedAt ? '开始' : nx < 0 ? '看看成绩' : '继续第 ' + (nx + 1) + ' 关',
      startGame: function () { var n = nextOpen(c._rec); if (n < 0) mut(c, function (g2) { g2.screen = 'end'; }); else enter(c, n); },
      home: function () { mut(c, function (g2) { g2.screen = 'start'; g2.drag = null; }); },
      progress: '关卡进度：第 ' + P.n + ' 关，共 ' + LV.length + ' 关',
      dots: LV.map(function (Q, k) {
        var R = D.levels[Q.id], here = isLevel && k === i, st = R.passed ? 'done' : R.skipped ? 'skip' : 'todo';
        return { n: Q.n, cls: 'jz-dot is-' + st + (here ? ' is-cur' : ''), done: st === 'done' && !here, skip: st === 'skip' && !here, cur: here };
      }),
      lv: { tag: '第 ' + P.n + ' 关 · ' + P.tag, name: P.name, scene: P.scene, original: P.original, task: P.task, aiIntro: P.aiIntro || '', aiSays: P.aiSays || '' },
      scene: { keys: P.view === 'keys', people: /trash|gifts|late/.test(P.view), trash: P.view === 'trash', gift: P.view === 'gifts', late: P.view === 'late',
        list: [0, 1, 2].map(function (k) { return { name: LB.people[k], hair: HAIR[k].d, hf: HAIR[k].f }; }) },
      hasHints: L.hints > 0,
      hintList: P.hints.slice(0, L.hints).map(function (t, k) { return { t: '提示 ' + (k + 1) + '：' + t }; }),
      hintLabel: left ? '提示（' + left + '）' : '没有提示了', hintsDone: !left,
      hint: function () { var g2 = S(c), L2 = g2.lv[g2.cur], P2 = LV[g2.cur]; if (L2.hints < P2.hints.length) { c._rec.hint(P2.id); mut(c, function (g3, L3) { L3.hints += 1; }); } },
      canSkip: !L.done && L.fails >= 3,
      skip: function () { var g2 = S(c), P2 = LV[g2.cur]; c._rec.skip(P2.id); mut(c, function (g3, L3) { L3.done = true; L3.sheet = null; }); goNext(c); },
      faceStart: FACES.smug,
      faces: [{ name: '得意', note: '抓到玩家的空子', f: FACES.smug }, { name: '不服', note: '被玩家抓到错', f: FACES.huff }, { name: '无奈', note: '找不到空子', f: FACES.meh }]
    };

    v.board = {}; v.parts = []; v.groups = []; v.hk = []; v.hr = []; v.endRows = []; v.q1 = []; v.q2 = [];
    if (isBuild) {
      var sen = J.sentence(P.id, L.placement), dg = g.drag, fl = g.fly, gi = {};
      P.blocks.forEach(function (b) { gi[b.id] = b.groupIndex; });
      var parts = [];
      sen.parts.forEach(function (p) {
        if (p.kind === 'text') {
          var last = parts[parts.length - 1];
          if (last && last.isText) last.text += p.text; else parts.push({ isText: true, isSlot: false, text: p.text, cls: 'jz-glue' + (sen.full ? ' is-done' : '') });
          return;
        }
        var k = 0; P.slots.forEach(function (s, n) { if (s.id === p.slot) k = n; });
        var id = p.block && p.block.id, shown = !!id && !(dg && dg.from === k);
        var cls = 'jz-slot ' + (shown ? 'is-filled' : 'is-empty');
        if (dg) cls += J.accepts(P.id, p.slot, dg.id) ? ' is-live' : ' is-dim';
        if (dg && dg.over === k) cls += ' is-over';
        parts.push({ isText: false, isSlot: true, i: k, cls: cls, filled: shown, empty: !shown, hint: p.hint, text: id ? p.block.text : '',
          chip: 'jz-blk is-in g' + (id ? gi[id] : 0) + (L.pop[k] % 2 ? ' jz-pa' : ' jz-pb'),
          down: id && !L.done ? down(c, id, k) : null, click: kb(function () { unplace(c, k); }), label: id ? p.block.text + '，点一下取下来' : '' });
      });
      v.parts = parts; v.msg = sen.message || ''; v.hasMsg = !!sen.message;
      v.cantCheck = !sen.ready || L.done; v.cantClear = !L.placement.some(Boolean) || L.done;
      v.check = function () { check(c); };
      v.clear = function () { mut(c, function (g2, L2) { if (!L2.done) { L2.placement = L2.placement.map(function () { return null; }); L2.sheet = null; } }); };
      v.groups = P.groups.map(function (gr) {
        return { title: gr.name, cls: 'jz-group is-g' + gr.index, blocks: P.blocks.filter(function (b) { return b.group === gr.id; }).map(function (b) {
          var used = L.placement.indexOf(b.id) > -1 || !!(fl && fl.id === b.id) || !!(dg && dg.id === b.id && dg.from === 'bank');
          return { id: b.id, text: b.text, used: used, cls: 'jz-blk g' + b.groupIndex + (used ? ' is-used' : ''),
            down: used || L.done ? null : down(c, b.id, 'bank'), click: kb(function (e) { tapBank(c, b.id, e && e.currentTarget); }),
            label: b.text + (used ? '（已放进句子）' : '，点一下放进句子') };
        }) };
      });
      var gp = dg || fl;
      v.ghost = gp ? { show: true, text: P.blocks.filter(function (b) { return b.id === gp.id; })[0].text, cls: 'jz-blk jz-ghost g' + gi[gp.id] + (dg ? ' is-lift' : ''),
        x: Math.round(gp.x), y: Math.round(gp.y), w: Math.round(gp.w), h: Math.round(gp.h), tr: fl && fl.go ? 'transform 0.17s ease-out' : 'none', rot: dg ? 'rotate(-3deg)' : 'rotate(0deg)' }
        : { show: false, text: '', cls: '', x: 0, y: 0, w: 0, h: 0, tr: 'none', rot: 'rotate(0deg)' };
    } else v.ghost = { show: false, text: '', cls: '', x: 0, y: 0, w: 0, h: 0, tr: 'none', rot: 'rotate(0deg)' };

    if (isHunt) {
      var F = L.facts;
      v.board = sitVM(P, F);
      if (F.opens) v.hk = [0, 1, 2].map(function (k) {
        return { k: LB.keys[k], cells: [0, 1, 2].map(function (d) {
          var on = !!F.opens[k][d];
          return { on: on, off: !on, cls: 'jz-hcell' + (on ? ' is-on' : ''), pressed: on ? 'true' : 'false', aria: LB.keys[k] + (on ? '能' : '打不') + '开 ' + LB.doors[d] + '，点一下切换', tap: function () { flip(c, 'opens', k, d); } };
        }) };
      });
      if (F.rain) v.hr = [0, 1, 2].map(function (t) {
        var r = !!F.rain[t], w = !!F.wet[t];
        return { name: LB.days[t], t1: r ? '下雨' : '没下雨', t2: w ? '地上湿' : '地上干', c1: 'jz-tog' + (r ? ' is-on' : ''), c2: 'jz-tog' + (w ? ' is-on' : ''),
          p1: r ? 'true' : 'false', p2: w ? 'true' : 'false', a1: LB.days[t] + '：' + (r ? '下雨' : '没下雨') + '，点一下切换', a2: LB.days[t] + '：' + (w ? '地上湿' : '地上干') + '，点一下切换',
          tap1: function () { flip(c, 'rain', t); }, tap2: function () { flip(c, 'wet', t); } };
      });
      v.cantReset = J.situationOf(P.id, F) === 0 || L.done;
      v.judge = function () { judge(c); };
      v.resetBoard = function () { mut(c, function (g2, L2, P2) { if (!L2.done) { L2.facts = J.blankFacts(P2.id); L2.sheet = null; } }); };
    }

    var sh = isLevel && L.sheet, r = sh && sh.r;
    v.sheetOpen = !!sh;
    v.shCaught = !!(sh && sh.type === 'build' && !r.pass); v.shPass = !!(sh && sh.type === 'build' && r.pass);
    v.shMiss = !!(sh && sh.type === 'hunt' && !r.caught); v.shWin = !!(sh && sh.type === 'hunt' && r.caught);
    v.r = r ? { title: r.title, summary: r.summary || '', explain: r.explain || '', quip: r.quip || '', fix: r.fixSays ? '正确的说法应该是：「' + r.fixSays + '」' : '',
      mine: r.sentence ? '你的句子：「' + r.sentence + '」' : '', said: r.sentence ? '「' + r.sentence + '」' : '', sit: r.situation ? r.situation.text : '' } : {};
    v.sit = r && r.situation ? sitVM(P, r.situation.facts, r.situation.highlight) : sitVM(P, blank(P));
    var pair = r && !r.pass ? [r.original, r.yours || r.ai] : [];
    v.rows = pair.filter(Boolean).map(function (x) { return { who: x.label, mark: x.ok ? '✓ ' + T.yes : '✗ ' + T.no, why: x.text, cls: 'jz-row ' + (x.ok ? 'is-ok' : 'is-no') }; });
    v.lean = r && r.lean ? (r.lean.code ? [{ label: '', code: r.lean.code }] : [{ label: '原话', code: r.lean.original }, { label: '较真的说法', code: r.lean.ai }]) : [];
    v.leanNote = r && r.lean ? r.lean.note || '' : ''; v.leanLegend = r && r.lean ? r.lean.legend || '' : '';
    v.faceSheet = v.shPass ? FACES.meh : v.shWin ? FACES.huff : FACES.smug; v.faceMeh = FACES.meh;
    v.notPass = v.sheetOpen && !v.shPass; v.sheetDone = v.shPass || v.shWin; v.jzSays = r ? (v.shWin ? r.quip : r.title) : '';
    v.codeOpen = g.code; v.codeExpanded = g.code ? 'true' : 'false';
    v.toggleCode = function () { var g2 = S(c); if (!g2.code) c._rec.sawLean(LV[g2.cur].id); mut(c, function (g3) { g3.code = !g3.code; }); };
    v.retry = function () { mut(c, function (g2, L2) { if (!L2.done) L2.sheet = null; }); };
    v.next = function () { goNext(c); };
    v.nextLabel = i === LV.length - 1 ? '看看成绩' : '下一关';

    if (g.screen === 'end') {
      var passed = LV.filter(function (Q) { return D.levels[Q.id].passed; }).length;
      v.endRows = LV.map(function (Q) {
        var R = D.levels[Q.id];
        return { n: Q.n, name: Q.name, tag: Q.tag, st: R.passed ? '通过' : R.skipped ? '跳过' : '没玩完', cls: 'jz-st' + (R.passed ? ' is-ok' : ''), meta: '提交 ' + R.attempts + ' 次 · ' + rec.time(Q.id) };
      });
      v.allPassed = passed === LV.length; v.notAll = !v.allPassed;
      v.passedLine = '通过了 ' + passed + ' 关。最后三个小问题：';
      var opts = function (key, list) {
        return list.map(function (o) { var on = D.survey[key] === o; return { o: o, cls: 'jz-chip' + (on ? ' is-on' : ''), pressed: on ? 'true' : 'false', pick: function () { c._rec.setSurvey(key, o); c.forceUpdate(); } }; });
      };
      v.q1 = opts('prefer', ['把话说准', '挑较真的错', '差不多']); v.q2 = opts('more', ['想', '看情况', '不想']);
      v.note = D.survey.note || ''; v.tester = D.tester || '';
      v.onNote = function (e) { c._rec.setSurvey('note', e.target.value); c.forceUpdate(); };
      v.onTester = function (e) { c._rec.setTester(e.target.value); c.forceUpdate(); };
      v.copyMsg = g.copy; v.hasCopyMsg = !!g.copy; v.copyBox = g.copyBox; v.copyText = g.copyBox ? rec.text() : '';
      v.copy = function () {
        var text = c._rec.text();
        var ok = function () { mut(c, function (g2) { g2.copy = '已复制，发给主持人就行'; g2.copyBox = false; }); };
        var bad = function () { mut(c, function (g2) { g2.copy = '浏览器没有允许自动复制，请长按或手动复制下面的文字。'; g2.copyBox = true; }); };
        try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, bad); else bad(); } catch (e) { bad(); }
      };
      v.restartLabel = g.armed ? '确定清空？再点一次' : '换下一位试玩者';
      v.restart = function () {
        if (!S(c).armed) {
          mut(c, function (g2) { g2.armed = true; });
          clearTimeout(c._t2); c._t2 = setTimeout(function () { mut(c, function (g2) { g2.armed = false; }); }, 4000);
          return;
        }
        clearTimeout(c._t2); c._rec = J.recorder(); c.setState({ g: freshGame() });
      };
    }

    // 选关页：三个入口共用 openSelect；selBack 回到打开它的那一屏
    v.isSelect = g.screen === 'select';
    v.openSelect = function () { openSel(c); };
    v.selBack = function () { mut(c, function (g2) { g2.screen = g2.selFrom || 'start'; }); };
    v.sel = v.isSelect ? selVM(g.selKey, g.selKey ? null : selProgressLive(rec)) : { passedLine: '', chapters: [] };
    v.sel.chapters.forEach(function (ch) { ch.levels.forEach(function (L) { L.go = function () { goSel(c, L.n); }; }); });
    if (c._selScroll) { c._selScroll = false; clearTimeout(c._t3); c._t3 = setTimeout(function () { scrollSel(c); }, 120); }
    return v;
  }

  // ---------- 选关页：32 关的清单和进度（设计稿用这份数据，不接判定；落地时换成真记录） ----------
  // progress 里：passed 通过，skipped 跳过，没列出的都算“还没过”；next 是开始页“继续第 N 关”的那一关，都玩完了写 null。
  var SEL = {
    chapters: [
      { title: '第一章', range: '第 1–10 关', note: '说准它、挑错：“每个”“有一个”“只有……才……”，还有先说谁。', from: 1, to: 10 },
      { title: '第二章', range: '第 11–20 关', note: '说准它、挑错：“不是每个”“不止一个”“最多一个”“正好一个”。', from: 11, to: 20 },
      { title: '第三章', range: '第 21–25 关', note: '说服它：挑理由卡，说服较真。', from: 21, to: 25 },
      { title: '第四章', range: '第 26–32 关', note: 'AI 关、找反例：用自己的话说服较真，再换你来较真。', from: 26, to: 32 }
    ],
    levels: [
      { n: 1, name: '倒垃圾', mode: '说准它' }, { n: 2, name: '同一把钥匙', mode: '说准它' }, { n: 3, name: '送礼物', mode: '说准它' },
      { n: 4, name: '迟到罚款', mode: '说准它' }, { n: 5, name: '谁交了罚款', mode: '说准它' }, { n: 6, name: '没用的钥匙', mode: '说准它' },
      { n: 7, name: '下雨天', mode: '说准它' }, { n: 8, name: '有来有往', mode: '说准它' }, { n: 9, name: '钥匙', mode: '挑错' },
      { n: 10, name: '下雨', mode: '挑错' },
      { n: 11, name: '不是每个人', mode: '说准它' }, { n: 12, name: '漏网之鱼', mode: '说准它' }, { n: 13, name: '也有人', mode: '挑错' },
      { n: 14, name: '不止一个', mode: '说准它' }, { n: 15, name: '最多一个', mode: '挑错' }, { n: 16, name: '正好一扇', mode: '挑错' },
      { n: 17, name: '打不开的门', mode: '说准它' }, { n: 18, name: '收礼物', mode: '挑错' }, { n: 19, name: '同一个人', mode: '说准它' },
      { n: 20, name: '正好对上', mode: '挑错' },
      { n: 21, name: '生日', mode: '说服它' }, { n: 22, name: '光荣榜', mode: '说服它' }, { n: 23, name: '倒垃圾', mode: '说服它' },
      { n: 24, name: '钥匙和门', mode: '说服它' }, { n: 25, name: '握手', mode: '说服它' },
      { n: 26, name: '花瓶', mode: 'AI 关' }, { n: 27, name: '公园', mode: 'AI 关' }, { n: 28, name: '上学路上', mode: 'AI 关' },
      { n: 29, name: '蛋糕', mode: 'AI 关' }, { n: 30, name: '感冒了', mode: '找反例' }, { n: 31, name: '游乐园', mode: '找反例' },
      { n: 32, name: '跳绳比赛', mode: '找反例' }
    ],
    progress: {
      'select-new': { passed: [], skipped: [], next: 1 },
      'select-mid': { passed: [1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12], skipped: [9], next: 13 },
      'select-done': { passed: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 29, 30, 31, 32], skipped: [16, 28], next: null }
    }
  };
  var SEL_WORD = { passed: '通过', skipped: '跳过', todo: '还没过', next: '下一关' };
  // 给选关页模板的值：每章一块，每关带上状态（st）和读屏读的那句话（aria）
  // key 是 select-new / select-mid / select-done；prog 是真记录换算出来的进度（有它就用它）
  function selVM(key, prog) {
    var pr = prog || SEL.progress[key] || SEL.progress['select-new'];
    var stOf = function (n) { return n === pr.next ? 'next' : pr.passed.indexOf(n) > -1 ? 'passed' : pr.skipped.indexOf(n) > -1 ? 'skipped' : 'todo'; };
    return {
      passedLine: '已通过 ' + pr.passed.length + ' / ' + SEL.levels.length + ' 关',
      chapters: SEL.chapters.map(function (ch) {
        return { title: ch.title, range: ch.range, note: ch.note, levels: SEL.levels.filter(function (L) { return L.n >= ch.from && L.n <= ch.to; }).map(function (L) {
          var st = stOf(L.n);
          return { n: L.n, name: L.name, mode: L.mode, st: st, cls: 'is-' + st, passed: st === 'passed', skipped: st === 'skipped', next: st === 'next',
            aria: '第 ' + L.n + ' 关，' + L.name + '，' + L.mode + '，' + SEL_WORD[st] };
        }) };
      })
    };
  }

  // 选关这一屏（B 一行一关）：从开始页、关卡页右上角的进度点、结束页打开；“返回”回到打开它的那一屏。
  // 设计稿的判定接口只有 6 关（L1–L6），它们在 32 关里是第 1、2、3、4、9、10 关；别的关点了没反应，落地时都能进。
  var SEL_PROTO = [1, 2, 3, 4, 9, 10];
  function selProgressLive(rec) { // 用这 6 关的真记录换算成选关页的进度
    var pr = { passed: [], skipped: [], next: null };
    LV.forEach(function (P, k) { var R = rec.data.levels[P.id]; if (R.passed) pr.passed.push(SEL_PROTO[k]); else if (R.skipped) pr.skipped.push(SEL_PROTO[k]); });
    var nx = nextOpen(rec);
    pr.next = nx < 0 ? null : SEL_PROTO[nx];
    return pr;
  }
  function openSel(c) {
    mut(c, function (g) { if (g.screen !== 'select') g.selFrom = g.screen; g.screen = 'select'; g.drag = null; g.fly = null; });
    clearTimeout(c._t3); c._t3 = setTimeout(function () { scrollSel(c); }, 80);
  }
  function goSel(c, n) { // 点一关：进去；过了的关重玩一遍（这一关的界面从头来，记录里还算通过）
    var k = SEL_PROTO.indexOf(n);
    if (k < 0) return;
    c._rec.enter(LV[k].id);
    mut(c, function (g) { g.lv = g.lv.slice(); g.lv[k] = freshLevel(LV[k]); g.screen = 'level'; g.cur = k; g.code = false; g.drag = null; g.fly = null; });
  }
  function scrollSel(c) { // 打开时：“下一关”已经在一屏里就不滚；不在，就滚到它落在屏幕上三分之一处
    var root = document.querySelector('[data-jz="' + c._jzId + '"]');
    var box = root && root.querySelector('[data-sel-scroll]'), t = box && box.querySelector('[data-sel="next"]');
    if (!t) return;
    var br = box.getBoundingClientRect(), s = (br.height / box.offsetHeight) || 1;
    var y = (t.getBoundingClientRect().top - br.top) / s + box.scrollTop;
    if (y + t.offsetHeight <= box.clientHeight - 16) return;
    box.scrollTop = Math.max(0, y - 0.35 * box.clientHeight);
  }

  function update(c, prev) { if (prev && prev.initial !== c.props.initial) { c._g0 = preset(c); c.setState({ g: c._g0 }); } }
  function unmount(c) { clearTimeout(c._t1); clearTimeout(c._t2); clearTimeout(c._t3); }
  window.JG = { vals: vals, update: update, unmount: unmount };
  window.JG.selVM = selVM;
  window.JG.SEL = SEL;
})();
