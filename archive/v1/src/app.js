// 《较真》试玩原型：页面逻辑。关卡数据和解释文字来自 levels.mjs，判定来自 Lean（VERDICTS）。
const STORE = 'jiaozhen-proto-v1';
const app = document.getElementById('app');
const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let state = null;
let pendingScroll = null;
let restoreFocus = null;
let restartArmed = false;
let restartTimer = null;
let uid = 0;

// ---------- 状态 ----------
function freshState() {
  return {
    v: 1, screen: 'start', tester: '', startedAt: null, cur: 0,
    lv: LEVELS.map((L) => ({
      choice: L.mode === 'build' ? L.slots.map((s) => (s.swap ? s.initial : null)) : null,
      world: 0, active: null, attempts: 0, wrong: 0, hints: 0,
      leanOpen: false, leanSeen: false, t0: null, tEnd: null,
      passed: false, skipped: false, log: [], result: null,
    })),
    survey: { prefer: '', more: '', note: '' },
  };
}
const validState = (d) => d && d.v === 1 && Array.isArray(d.lv) && d.lv.length === LEVELS.length;
function loadLocal() {
  try {
    const raw = window.localStorage.getItem(STORE);
    if (raw) { const d = JSON.parse(raw); if (validState(d)) return d; }
  } catch (e) { /* 没有本地存储也能玩 */ }
  return null;
}
function save() {
  try { window.localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* 忽略 */ }
}

// ---------- 小工具 ----------
const pad = (n) => String(n).padStart(2, '0');
function fmtDur(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${pad(s % 60)}`;
}
function fmtTime(S) {
  if (!S.t0 || !S.tEnd) return '—';
  return fmtDur(S.tEnd - S.t0);
}
function chip(val) {
  return val ? '<span class="chip yes">成立</span>' : '<span class="chip no">不成立</span>';
}
const levelVerdicts = (L) => VERDICTS.levels[L.id];
function tileOrder(L, c) {
  return L.parts(c).filter((p) => typeof p !== 'string').map((p) => L.slots.findIndex((s) => s.id === p.slot));
}
function optLabel(o) {
  return o.label ? esc(o.label) : fmtHtml(o.text);
}
function optPlain(o) {
  return o.empty ? o.label : fill(o.text);
}

// ---------- 顶栏 ----------
function viewTop() {
  const dots = LEVELS.map((L, i) => {
    const S = state.lv[i];
    const cls = ['dot', S.passed ? 'done' : '', S.skipped ? 'skip' : '', state.screen === 'level' && state.cur === i ? 'cur' : ''].join(' ');
    const st = S.passed ? '已通过' : S.skipped ? '已跳过' : '';
    return `<span class="${cls}" title="第 ${i + 1} 关：${esc(L.name)}${st ? '，' + st : ''}">${i + 1}</span>`;
  }).join('');
  return `<header class="top"><div class="brand">较真<small>Lean 解谜 · 试玩原型</small></div><div class="dots" aria-label="六关进度">${dots}</div></header>`;
}

// ---------- 开始页 ----------
function viewStart() {
  const started = state.lv.some((S) => S.t0);
  const next = state.lv.findIndex((S) => !S.passed && !S.skipped);
  const label = !started ? '开始第 1 关' : next < 0 ? '看看成绩' : `继续第 ${next + 1} 关`;
  return `${viewTop()}
  <section class="hero">
    <h1 class="title"><span>较真</span><span class="seal seal-mini" aria-hidden="true"><span>Lean</span><span>核验</span></span></h1>
    <p class="lede">AI 已经能替人写证明了。可它证明的，真是你想说的那句话吗？</p>
    <dl class="cast">
      <div><dt>你</dt><dd>用积木把一句日常的话拼成一字不差的说法，或者搭一个小世界，抓出 AI 写错的地方。</dd></div>
      <div><dt class="c-critic">较真</dt><dd>一个爱挑刺的 AI。你的说法只要有空子可钻，它就能找出一个小世界来反驳你。</dd></div>
      <div><dt class="c-seal">Lean</dt><dd>数学证明助手，负责最后裁决。这里的每一个判定都事先由它算好、核对过。</dd></div>
    </dl>
    <div class="start-row">
      <label for="tester">试玩者代号（可不填）</label>
      <input id="tester" type="text" maxlength="20" autocomplete="off" value="${esc(state.tester)}" placeholder="比如 A1">
      <button type="button" class="btn primary" data-act="start">${label}</button>
      ${started ? `<button type="button" class="btn link" data-act="restart">${restartArmed ? '确定清空？再点一次' : '清空记录，从头开始'}</button>` : ''}
    </div>
    <p class="meta">共 6 关：4 关“立约”（把话写准），2 关“找茬”（抓 AI 的错）。大约 15 分钟。</p>
  </section>
  <details class="host">
    <summary>主持人须知</summary>
    <ol>
      <li>开始前只说一句：“这是一个解谜小游戏，请边玩边说出你在想什么。”之后不要讲解玩法，也不要提示答案。</li>
      <li>记下对方在哪里停住、说了什么、有没有看懂较真给的反例。游戏里的“提示”按钮可以用，不算讲解。</li>
      <li>如果对方在一关卡住超过 5 分钟，可以请对方点“跳过这一关”。</li>
      <li>玩完点“复制结果”，粘贴到记录表里；再点“换下一位试玩者”清空记录。</li>
      <li>第 1 周的门槛：5 个人里至少 4 个人不靠讲解通过前 3 关。</li>
    </ol>
    <p class="fine">判定数据：${esc(VERDICTS.lean)}，${VERDICTS.theorems} 条定理已通过 Lean 内核检查；网页里生成解释文字的程序与 Lean 的结果核对了 ${VERDICTS.comparisons.toLocaleString('zh-CN')} 次，全部一致。</p>
  </details>`;
}

// ---------- 关卡页 ----------
function viewLevel(i) {
  const L = LEVELS[i];
  const S = state.lv[i];
  const tag = L.mode === 'build' ? '<span class="tag build">立约 · 把话写准</span>' : '<span class="tag hunt">找茬 · 抓 AI 的错</span>';
  return `${viewTop()}
  <section class="level">
    <div class="eyebrow">${tag}<span>第 ${i + 1} 关，共 6 关</span></div>
    <h2>${esc(L.name)}</h2>
    <p class="setting">${esc(L.setting)}</p>
    <blockquote class="original"><span class="label">原话</span><p>${esc(L.original)}</p></blockquote>
  </section>
  ${L.mode === 'build' ? viewBuild(L, S) : viewHunt(L, S)}
  ${S.result ? (L.mode === 'build' ? viewBuildResult(i, L, S) : viewHuntResult(i, L, S)) : ''}
  ${S.passed ? '' : '<footer class="lvl-foot"><button type="button" class="btn link" data-act="skip">跳过这一关</button></footer>'}`;
}

// 立约：用积木拼句子
function viewBuild(L, S) {
  const c = choiceObj(L, S.choice);
  const locked = S.passed;
  const parts = L.parts(c);
  let n = 0;
  const sentence = parts.map((p) => {
    if (typeof p === 'string') return `<span class="fixed">${fmtHtml(p)}</span>`;
    const j = L.slots.findIndex((s) => s.id === p.slot);
    const o = c[p.slot];
    n += 1;
    const cls = ['tile', o ? 'filled' : 'empty', o && o.empty ? 'none' : '', S.active === j ? 'active' : ''].join(' ');
    const aria = `第 ${n} 块积木：${o ? optPlain(o) : '还没选'}`;
    return `<button type="button" class="${cls}" data-act="tile" data-slot="${j}" aria-label="${esc(aria)}" aria-expanded="${S.active === j}" ${locked ? 'disabled' : ''}>${o ? optLabel(o) : '<span class="q">？</span>'}</button>`;
  }).join('');
  const swapJ = L.slots.findIndex((s) => s.swap);
  const filled = S.choice.every((x) => x != null);
  const lean = filled ? leanPretty(L.build(c)) : '';
  const hint = !S.passed && S.wrong >= 2;
  return `<section class="sheet" aria-label="你的写法">
    <div class="sheet-head"><h3>你的写法</h3><span class="aside">${locked ? '已通过' : '点虚线框选积木，拼出和原话意思完全一样的说法'}</span></div>
    <p class="sentence">${sentence}</p>
    ${S.active != null && !locked ? viewTray(L, S, c) : ''}
    ${swapJ >= 0 && !locked ? `<p class="swap-row"><button type="button" class="btn small" data-act="swap">${esc(L.swapLabel)}</button></p>` : ''}
    <div class="lean-row">
      <button type="button" class="btn link" data-act="lean" aria-expanded="${S.leanOpen}">${S.leanOpen ? '收起 Lean 写法' : '看看 Lean 怎么写'}</button>
      ${S.leanOpen ? (filled ? `<code class="lean">${esc(lean)}</code>` : '<span class="aside">把积木都选好以后显示</span>') : ''}
    </div>
    ${locked ? '' : `<div class="actions">
      <button type="button" class="btn primary" data-act="submit" ${filled ? '' : 'disabled'}>交给较真检查</button>
      ${hint ? `<button type="button" class="btn link" data-act="hint">${S.hints ? '再给一点提示' : '要提示吗？'}</button>` : ''}
    </div>
    ${hint && S.hints ? `<p class="hint">${esc(buildHint(L, S))}</p>` : ''}`}
  </section>`;
}
function viewTray(L, S, c) {
  const j = S.active;
  const n = tileOrder(L, c).indexOf(j) + 1;
  const slot = L.slots[j];
  return `<div class="tray" role="group" aria-label="第 ${n} 块积木的选项">
    <span class="tray-label">第 ${n} 块积木：</span>
    ${slot.options.map((o, k) => `<button type="button" class="opt ${S.choice[j] === k ? 'on' : ''}" data-act="opt" data-slot="${j}" data-i="${k}" aria-pressed="${S.choice[j] === k}">${optLabel(o)}</button>`).join('')}
  </div>`;
}
function buildHint(L, S) {
  const combos = levelVerdicts(L).combos;
  const goods = Object.keys(combos).filter((k) => combos[k].eq).map((k) => k.split('-').map(Number));
  let best = null;
  let bestD = Infinity;
  for (const g of goods) {
    const d = g.reduce((acc, v, j) => acc + (S.choice[j] === v ? 0 : 1), 0);
    if (d < bestD) { bestD = d; best = g; }
  }
  if (!best || bestD === 0) return '现在这样就对了，交给较真检查吧。';
  const swapJ = L.slots.findIndex((s) => s.swap);
  if (swapJ >= 0 && S.choice[swapJ] !== best[swapJ]) return S.hints >= 2 ? L.slots[swapJ].hint2 : L.slots[swapJ].hint1;
  const order = tileOrder(L, choiceObj(L, S.choice));
  for (let n = 0; n < order.length; n++) {
    const j = order[n];
    if (S.choice[j] === best[j]) continue;
    if (S.choice[j] == null) return `第 ${n + 1} 块积木还空着。`;
    return S.hints >= 2 ? `第 ${n + 1} 块积木应该选「${optPlain(L.slots[j].options[best[j]])}」。` : `第 ${n + 1} 块积木要换一换。`;
  }
  return '';
}
function viewBuildResult(i, L, S) {
  const v = levelVerdicts(L).combos[S.result.key];
  const idx = S.result.key.split('-').map(Number);
  const c = choiceObj(L, idx);
  const mine = sentencePlain(L, c);
  const lean = leanPretty(L.build(c));
  if (v.eq) {
    return `<section class="result ok" id="result" tabindex="-1">
      <div class="seal" aria-hidden="true"><span>Lean</span><span>核验</span><span>通过</span></div>
      <h3>写对了！</h3>
      <p>Lean 核对了全部 ${L.worlds} 个可能的世界（${esc(L.worldNote)}）：你的写法和原话在每一个世界里都同真同假。</p>
      <p class="mine"><span class="who">你的写法</span>${varHtml(mine)}<br><code class="lean">${esc(lean)}</code></p>
      <details><summary>看 Lean 核验记录</summary><pre class="lean">${esc(v.thm)}</pre><p class="fine">这条定理由 Lean 内核逐个世界检查过，没有用 sorry，也没有用 native_decide。</p></details>
      <div class="actions"><button type="button" class="btn primary" data-act="next">${i < LEVELS.length - 1 ? '下一关' : '看看成绩'}</button></div>
    </section>`;
  }
  const ast = L.build(c);
  const ok = evalF(ast, v.w, L.atoms) === v.s && evalF(L.intent, v.w, L.atoms) === v.i;
  const loose = v.kind === 'loose';
  return `<section class="result bad ${S.result.stale ? 'stale' : ''}" id="result" tabindex="-1">
    ${S.result.stale ? '<p class="stale-note">这是上一次提交的检查结果。改好了就再交一次。</p>' : ''}
    <div class="critic"><span class="badge" aria-hidden="true">较</span>
      <p class="say"><b>${loose ? '抓到漏洞了！' : '你写得太严了！'}</b>${loose
        ? '在下面这个世界里，原话不成立，你写的却成立。你的写法放过了原话不允许的情况。'
        : '在下面这个世界里，原话成立，你写的却不成立。你的写法把原话允许的情况也拦下了。'}</p></div>
    <figure class="world"><figcaption>较真找到的世界</figcaption>${viewWorld(L, v.w, false)}</figure>
    <ul class="verdicts">
      <li><div class="v-head"><span class="who">原话</span>${chip(v.i)}</div><div>${esc(L.original)}</div><div class="why">${esc(L.intentReason(v.w))}</div></li>
      <li><div class="v-head"><span class="who">你写的</span>${chip(v.s)}</div><div>${varHtml(mine)}</div><div class="why">${varHtml(explainChoice(L, c, v.w))}</div></li>
    </ul>
    ${ok ? '' : '<p class="fine">（解释文字和 Lean 的判定对不上，请把这一关的截图发给开发者。）</p>'}
    <details><summary>看 Lean 核验记录</summary><pre class="lean">${esc(v.thm)}</pre><p class="fine">这条定理说明：在这个世界里，你的写法和原话一个成立、一个不成立。它已由 Lean 内核检查过。</p></details>
  </section>`;
}

// 找茬：搭一个世界
function viewHunt(L, S) {
  const locked = S.passed;
  const hint = !S.passed && S.wrong >= 2;
  const aiTpl = tidy(L.aiParts.join(' '));
  return `<section class="claim" aria-label="较真的写法">
      <div class="critic"><span class="badge" aria-hidden="true">较</span><p class="say"><b>较真</b>${esc(L.aiTalk)}</p></div>
      <p class="ai-sentence">${fmtHtml(aiTpl)}</p>
      <p><code class="lean">${esc(leanPretty(L.ai))}</code></p>
    </section>
    <p class="task">${esc(L.task)}</p>
    <section class="sheet" aria-label="你的世界">
      <div class="sheet-head"><h3>你的世界</h3><span class="aside">${locked ? '已通过' : L.view.type === 'grid' ? '点格子：能开 / 不能开' : '点按钮切换'}</span></div>
      <div class="world plain">${viewWorld(L, S.world, !locked)}</div>
      ${locked ? '' : `<div class="actions">
        <button type="button" class="btn primary" data-act="judge">交给 Lean 裁决</button>
        <button type="button" class="btn" data-act="clear">清空</button>
        ${hint ? `<button type="button" class="btn link" data-act="hint">${S.hints ? '再给一点提示' : '要提示吗？'}</button>` : ''}
      </div>
      ${hint && S.hints ? `<p class="hint">${esc(L.hints.slice(0, S.hints).join(' '))}</p>` : ''}`}
    </section>`;
}
function viewHuntResult(i, L, S) {
  const V = levelVerdicts(L);
  const w = S.result.w;
  const it = V.intentTbl[w] === '1';
  const at = V.aiTbl[w] === '1';
  const win = it !== at;
  const ok = evalF(L.intent, w, L.atoms) === it && evalF(L.ai, w, L.atoms) === at;
  const lines = `<ul class="verdicts">
      <li><div class="v-head"><span class="who">原话</span>${chip(it)}</div><div>${esc(L.original)}</div><div class="why">${esc(L.intentReason(w))}</div></li>
      <li><div class="v-head"><span class="who">较真写的</span>${chip(at)}</div><div>${varHtml(fill(L.aiParts.join(' ')))}</div><div class="why">${varHtml(explainAi(L, w))}</div></li>
    </ul>${ok ? '' : '<p class="fine">（解释文字和 Lean 的判定对不上，请把这一关的截图发给开发者。）</p>'}`;
  if (win) {
    return `<section class="result ok" id="result" tabindex="-1">
      <div class="seal" aria-hidden="true"><span>Lean</span><span>核验</span><span>通过</span></div>
      <h3>抓到了！</h3>
      <p>${esc(L.winText(w, it))}</p>
      ${lines}
      <p class="mine"><span class="who">正确的写法</span>${varHtml(fill(L.fixTpl))}<br><code class="lean">${esc(leanPretty(L.fix))}</code></p>
      <p class="fine">这一关一共有 ${L.worlds} 种可能的世界，其中 ${V.winning} 种能抓到较真的错。</p>
      <details><summary>看 Lean 核验记录</summary><pre class="lean">${esc(V.thms.join('\n'))}</pre><p class="fine">网页里用的两张真值表（每张 ${L.worlds} 格）已由 Lean 证明与两句话的定义完全一致，所以“哪句成立”都是 Lean 说了算。</p></details>
      <div class="actions"><button type="button" class="btn primary" data-act="next">${i < LEVELS.length - 1 ? '下一关' : '看看成绩'}</button></div>
    </section>`;
  }
  return `<section class="result bad" id="result" tabindex="-1">
    <div class="critic"><span class="badge" aria-hidden="true">较</span>
      <p class="say"><b>还没抓到我的错。</b>在你搭的这个世界里，两句话${it ? '都成立' : '都不成立'}，结论一样。改一改这个世界再交。</p></div>
    ${lines}
  </section>`;
}

// ---------- 画世界 ----------
function viewWorld(L, w, editable) {
  if (L.view.type === 'flags') return viewFlags(L, w, editable);
  if (L.view.type === 'grid') return viewGrid(L, w, editable);
  return viewArrows(L, w);
}
function viewFlags(L, w, editable) {
  const v = L.view;
  return `<div class="ents">${R3.map((e) => `<div class="ent"><div class="ent-name">${NAMES[v.dom][e]}</div>${v.flags.map((fl) => {
    const bit = bitOf(L.atoms, fl.p, [e]);
    const on = ((w >> bit) & 1) === 1;
    const txt = on ? fl.on : fl.off;
    return editable
      ? `<button type="button" class="flag ${on ? 'on' : ''}" data-act="bit" data-bit="${bit}" aria-pressed="${on}" aria-label="${NAMES[v.dom][e]}：${txt}。点一下切换">${txt}</button>`
      : `<span class="flag ${on ? 'on' : ''}">${txt}</span>`;
  }).join('')}</div>`).join('')}</div>`;
}
function viewGrid(L, w, editable) {
  const row = (k) => R3.map((d) => {
    const bit = bitOf(L.atoms, L.view.p, [k, d]);
    const on = ((w >> bit) & 1) === 1;
    const lab = tidy(`${NAMES.key[k]} ${on ? '能' : '不能'}打开 ${NAMES.door[d]}`);
    return `<td>${editable
      ? `<button type="button" class="cell ${on ? 'on' : ''}" data-act="bit" data-bit="${bit}" aria-pressed="${on}" aria-label="${lab}">${on ? '能开' : ''}</button>`
      : `<span class="cell ${on ? 'on' : ''}" role="img" aria-label="${lab}">${on ? '能开' : '·'}</span>`}</td>`;
  }).join('');
  return `<div class="grid-wrap"><table class="grid"><thead><tr><th></th>${R3.map((d) => `<th scope="col">${NAMES.door[d]}</th>`).join('')}</tr></thead>
    <tbody>${R3.map((k) => `<tr><th scope="row">${NAMES.key[k]}</th>${row(k)}</tr>`).join('')}</tbody></table></div>`;
}
function viewArrows(L, w) {
  const pos = [[160, 88], [70, 222], [250, 222]];
  const r = 30;
  const cx = 160;
  const cy = (88 + 222 + 222) / 3;
  const id = `ah${++uid}`;
  const f = (n) => n.toFixed(1);
  const pt = (p) => `${f(p[0])},${f(p[1])}`;
  const toward = (x, y, tx, ty, d) => { const l = Math.hypot(tx - x, ty - y); return [x + ((tx - x) / l) * d, y + ((ty - y) / l) * d]; };
  let edges = '';
  const listText = [];
  for (const x of R3) {
    for (const y of R3) {
      if (!has(w, L.atoms, L.view.p, x, y)) continue;
      if (x === y) {
        const [nx, ny] = pos[x];
        const a = Math.atan2(ny - cy, nx - cx);
        const at = (ang, d) => [nx + d * Math.cos(ang), ny + d * Math.sin(ang)];
        edges += `<path class="edge self" d="M${pt(at(a - 0.5, r))} C${pt(at(a - 0.75, r + 48))} ${pt(at(a + 0.75, r + 48))} ${pt(at(a + 0.5, r + 3))}" marker-end="url(#${id}s)"/>`;
        listText.push(`${NAMES.person[x]}给自己`);
      } else {
        const [x1, y1] = pos[x];
        const [x2, y2] = pos[y];
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy);
        const mx = (x1 + x2) / 2 + (-dy / len) * 22;
        const my = (y1 + y2) / 2 + (dx / len) * 22;
        edges += `<path class="edge" d="M${pt(toward(x1, y1, mx, my, r + 2))} Q${f(mx)},${f(my)} ${pt(toward(x2, y2, mx, my, r + 4))}" marker-end="url(#${id})"/>`;
        listText.push(`${NAMES.person[x]} → ${NAMES.person[y]}`);
      }
    }
  }
  const nodes = R3.map((k) => `<circle class="node" cx="${pos[k][0]}" cy="${pos[k][1]}" r="${r}"/><text x="${pos[k][0]}" y="${pos[k][1] + 5}" text-anchor="middle">${NAMES.person[k]}</text>`).join('');
  const desc = listText.length ? `送礼记录：${listText.join('，')}` : '这个世界里谁也没送过礼物。';
  return `<svg class="arrows" viewBox="0 0 320 300" role="img" aria-label="${esc(desc)}">
    <defs>
      <marker id="${id}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="ah" d="M0,0 L10,5 L0,10 z"/></marker>
      <marker id="${id}s" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="ah self" d="M0,0 L10,5 L0,10 z"/></marker>
    </defs>${edges}${nodes}</svg>
    <p class="legend">箭头表示“谁给谁送过礼物”，绕回自己的橙色箭头表示给自己买了礼物。</p>
    <p class="edge-list">${esc(desc)}</p>`;
}

// ---------- 结束页 ----------
function viewEnd() {
  const rows = LEVELS.map((L, i) => {
    const S = state.lv[i];
    const st = S.passed ? '通过' : S.skipped ? '跳过' : '未完成';
    return `<tr><td>${i + 1}. ${esc(L.name)}</td><td>${L.mode === 'build' ? '立约' : '找茬'}</td><td>${st}</td><td>${S.attempts}</td><td>${fmtTime(S)}</td><td>${S.hints}</td></tr>`;
  }).join('');
  const passed = state.lv.filter((S) => S.passed).length;
  const q = (key, text, opts) => `<div class="q"><p>${text}</p><div class="choices">${opts.map((o) => `<button type="button" class="choice ${state.survey[key] === o ? 'on' : ''}" data-act="survey" data-q="${key}" data-v="${esc(o)}" aria-pressed="${state.survey[key] === o}">${esc(o)}</button>`).join('')}</div></div>`;
  return `${viewTop()}
  <section class="end">
    <div>
      <h2>六关都走完了</h2>
      <p class="setting">通过 ${passed} 关。下面三个问题请试玩者自己回答。</p>
    </div>
    <div class="summary-wrap"><table class="summary">
      <thead><tr><th>关卡</th><th>类型</th><th>结果</th><th>提交次数</th><th>用时</th><th>提示</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
    ${q('prefer', '1. 哪种关卡更好玩？', ['立约：把话写准', '找茬：搭世界抓错', '差不多'])}
    ${q('more', '2. 如果再出 10 关，你愿意接着玩吗？', ['愿意', '看情况', '不想玩了'])}
    <div class="q"><label for="note"><p>3. 哪里让你卡住了，或者哪里觉得有意思？（可不填）</p></label><textarea id="note" maxlength="500">${esc(state.survey.note)}</textarea></div>
    <div class="actions">
      <button type="button" class="btn primary" data-act="copy">复制结果</button>
      <button type="button" class="btn" data-act="restart">${restartArmed ? '确定清空？再点一次' : '换下一位试玩者'}</button>
      <span class="aside" id="copy-status" role="status"></span>
    </div>
    <textarea id="copybox" class="copybox" readonly hidden aria-label="试玩结果文字"></textarea>
  </section>`;
}
function resultText() {
  const d = new Date();
  const lines = [
    '《较真》试玩原型 v1 结果',
    `试玩者：${state.tester.trim() || '未填'}　时间：${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`,
  ];
  LEVELS.forEach((L, i) => {
    const S = state.lv[i];
    const st = S.passed ? '通过' : S.skipped ? '跳过' : '未完成';
    let line = `第${i + 1}关 ${L.name}（${L.mode === 'build' ? '立约' : '找茬'}）：${st}｜提交 ${S.attempts} 次｜用时 ${fmtTime(S)}｜提示 ${S.hints} 次`;
    if (L.mode === 'build') line += `｜看过 Lean 写法：${S.leanSeen ? '是' : '否'}`;
    lines.push(line);
    if (S.log.length) lines.push(`　提交记录：${S.log.join('；')}`);
  });
  const first3 = state.lv.slice(0, 3).every((S) => S.passed);
  lines.push(`前 3 关：${first3 ? '全部通过' : '没有全部通过'}（有没有靠讲解，由主持人另记）`);
  lines.push(`更喜欢哪种关：${state.survey.prefer || '未答'}`);
  lines.push(`愿意再玩 10 关：${state.survey.more || '未答'}`);
  lines.push(`卡住或有意思的地方：${state.survey.note.trim() || '未填'}`);
  return lines.join('\n');
}
function copyResults() {
  const text = resultText();
  const status = document.getElementById('copy-status');
  const box = document.getElementById('copybox');
  const fallback = () => {
    if (box) { box.value = text; box.hidden = false; box.focus(); box.select(); }
    if (status) status.textContent = '浏览器没有允许自动复制，请手动复制下面的文字。';
  };
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        if (status) status.textContent = '已复制，可以粘贴到记录表了。';
        if (box) { box.value = text; box.hidden = false; }
      }, fallback);
    } else fallback();
  } catch (e) { fallback(); }
}

// ---------- 流程 ----------
function enterLevel(i) {
  state.screen = 'level';
  state.cur = i;
  if (!state.lv[i].t0) state.lv[i].t0 = Date.now();
  window.scrollTo(0, 0);
}
function goNext() {
  const i = state.cur;
  if (i < LEVELS.length - 1) enterLevel(i + 1);
  else { state.screen = 'end'; window.scrollTo(0, 0); }
  render();
}
function submitBuild(i) {
  const L = LEVELS[i];
  const S = state.lv[i];
  if (!S.choice.every((x) => x != null) || S.passed) return;
  const key = keyOf(S.choice);
  const v = levelVerdicts(L).combos[key];
  S.attempts += 1;
  S.active = null;
  S.log.push(`${leanPretty(L.build(choiceObj(L, S.choice)))} ${v.eq ? '✓' : '✗'}`);
  if (v.eq) { S.passed = true; S.tEnd = Date.now(); } else S.wrong += 1;
  S.result = { key, stale: false };
  pendingScroll = 'result';
  render();
}
function judge(i) {
  const L = LEVELS[i];
  const S = state.lv[i];
  if (S.passed) return;
  const V = levelVerdicts(L);
  const w = S.world;
  const win = V.intentTbl[w] !== V.aiTbl[w];
  S.attempts += 1;
  S.log.push(`世界 ${w} ${win ? '✓' : '✗'}`);
  if (win) { S.passed = true; S.tEnd = Date.now(); } else S.wrong += 1;
  S.result = { w };
  pendingScroll = 'result';
  render();
}
function nextEmpty(L, S, from) {
  const order = tileOrder(L, choiceObj(L, S.choice));
  const after = order.slice(order.indexOf(from) + 1).concat(order.slice(0, order.indexOf(from)));
  const j = after.find((k) => S.choice[k] == null);
  return j === undefined ? null : j;
}
function armRestart() {
  restartArmed = true;
  clearTimeout(restartTimer);
  restartTimer = setTimeout(() => { restartArmed = false; render(); }, 4000);
}

// ---------- 渲染与事件 ----------
const fkOf = (el) => ['act', 'slot', 'i', 'bit', 'q', 'v'].map((k) => el.dataset[k] || '').join('|');
function render() {
  if (state.screen === 'level') app.innerHTML = viewLevel(state.cur);
  else if (state.screen === 'end') app.innerHTML = viewEnd();
  else app.innerHTML = viewStart();
  save();
  if (pendingScroll) {
    const el = document.getElementById(pendingScroll);
    pendingScroll = null;
    if (el) {
      el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      el.focus({ preventScroll: true });
    }
  } else if (restoreFocus) {
    const target = [...app.querySelectorAll('[data-act]')].find((el) => fkOf(el) === restoreFocus);
    if (target) target.focus({ preventScroll: true });
  }
  restoreFocus = null;
}

app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const act = el.dataset.act;
  const keyboard = e.detail === 0;
  if (keyboard) restoreFocus = fkOf(el);
  const i = state.cur;
  const L = LEVELS[i];
  const S = state.lv[i];
  switch (act) {
    case 'start': {
      const next = state.lv.findIndex((x) => !x.passed && !x.skipped);
      if (!state.startedAt) state.startedAt = Date.now();
      if (next < 0) { state.screen = 'end'; window.scrollTo(0, 0); } else enterLevel(next);
      break;
    }
    case 'tile': {
      const j = Number(el.dataset.slot);
      S.active = S.active === j ? null : j;
      if (keyboard && S.active != null) restoreFocus = `opt|${j}|${S.choice[j] ?? 0}|||`;
      break;
    }
    case 'opt': {
      const j = Number(el.dataset.slot);
      S.choice[j] = Number(el.dataset.i);
      if (S.result && !S.passed) S.result.stale = true;
      S.active = nextEmpty(L, S, j);
      if (keyboard) restoreFocus = S.active != null ? `opt|${S.active}|0|||` : `tile|${j}||||`;
      break;
    }
    case 'swap': {
      const j = L.slots.findIndex((s) => s.swap);
      S.choice[j] = 1 - S.choice[j];
      S.active = null;
      if (S.result && !S.passed) S.result.stale = true;
      break;
    }
    case 'lean': S.leanOpen = !S.leanOpen; if (S.leanOpen) S.leanSeen = true; break;
    case 'submit': submitBuild(i); return;
    case 'hint': S.hints += 1; break;
    case 'bit': if (!S.passed) { S.world ^= 1 << Number(el.dataset.bit); S.result = null; } break;
    case 'clear': if (!S.passed) { S.world = 0; S.result = null; } break;
    case 'judge': judge(i); return;
    case 'next': goNext(); return;
    case 'skip': S.skipped = true; S.tEnd = Date.now(); S.active = null; goNext(); return;
    case 'survey': state.survey[el.dataset.q] = el.dataset.v; break;
    case 'copy': copyResults(); return;
    case 'restart':
      if (!restartArmed) { armRestart(); break; }
      clearTimeout(restartTimer);
      restartArmed = false;
      state = freshState();
      window.scrollTo(0, 0);
      break;
    default: return;
  }
  render();
});
app.addEventListener('input', (e) => {
  if (e.target.id === 'tester') { state.tester = e.target.value; save(); }
  if (e.target.id === 'note') { state.survey.note = e.target.value; save(); }
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !state || state.screen !== 'level') return;
  const S = state.lv[state.cur];
  if (S.active != null) { const j = S.active; S.active = null; restoreFocus = `tile|${j}||||`; render(); }
});

// 标题用的衬线字体：能加载就用，加载不了（比如离线）就用系统字体，不影响游戏。
try {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@700;900&display=swap';
  document.head.appendChild(link);
} catch (e) { /* 忽略 */ }

function boot(data) {
  state = validState(data) ? data : (loadLocal() || freshState());
  render();
}
if (window.claude && window.claude.hot && typeof window.claude.hot.snapshot === 'function') {
  window.claude.hot.snapshot(() => state);
}
if (window.claude && window.claude.hot && typeof window.claude.hot.ready === 'function') window.claude.hot.ready(boot);
else boot(window.claude && window.claude.hot ? window.claude.hot.data : null);
