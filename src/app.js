// 《较真》试玩原型第 2 版：参考界面。
// 只通过判定接口 J（见 engine.mjs）拿关卡内容、拼句子、查判定和记录结果，不自己判断对错。
// 正式界面由 Claude Design 设计；这一版是能玩的参考，也让试玩不用等设计。
const STORE = 'jiaozhen-proto-v2';
const app = document.getElementById('app');
const LV = J.levels;
const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
let state = null;
let rec = null;
let drag = null;
let suppress = null; // 拖完松手后浏览器可能补发一次 click，只忽略同一块积木的那一次
let restartArmed = false;
let restartTimer = null;
let popSlot = null;
let focusAfter = null;
let uid = 0;

// ---------- 状态 ----------
function freshState() {
  return {
    v: 2, screen: 'start', cur: 0, modal: null, rec: null,
    lv: LV.map((P) => ({
      placement: P.mode === 'build' ? P.slots.map(() => null) : null,
      facts: P.mode === 'hunt' ? J.blankFacts(P.id) : null,
      hints: 0, fails: 0, sheet: null, done: false,
    })),
  };
}
function loadState() {
  try {
    const d = JSON.parse(window.localStorage.getItem(STORE) || 'null');
    if (d && d.v === 2 && Array.isArray(d.lv)) {
      if (d.lv.length === LV.length) return d;
      // 加了新关：每关的界面状态重来，试玩记录留着（判定接口会给新关补上空白记录）
      return { ...freshState(), rec: d.rec || null };
    }
  } catch (e) { /* 没有本地存储也能玩 */ }
  return null;
}
function save() {
  state.rec = rec.data;
  try { window.localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* 忽略 */ }
}
const cur = () => LV[state.cur];
const curS = () => state.lv[state.cur];

// ---------- 小工具 ----------
// 关数写成汉字：两关、十关、十二关、二十关
function cnCount(n) {
  const d = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  if (n === 2) return '两';
  if (n < 10) return d[n];
  if (n < 20) return '十' + d[n % 10];
  if (n < 100) return d[Math.floor(n / 10)] + '十' + d[n % 10];
  return n + ' ';
}
const h = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const PCOLORS = ['#3b82f6', '#ec4899', '#10b981'];
function avatar(i, cls = '') {
  const name = J.labels.people[i];
  return `<span class="avatar ${cls}" style="--c:${PCOLORS[i]}" aria-hidden="true">${h(name.slice(-1))}</span>`;
}
const ICON = {
  key: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="7.5" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 12h10M18 12v4M21 12v3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  door: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4.5A1.5 1.5 0 0 1 6.5 3h11A1.5 1.5 0 0 1 19 4.5V21" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M3 21h18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="15.5" cy="12.5" r="1.4" fill="currentColor"/></svg>',
  gift: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="9" width="17" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.5 9h19M12 9v12M12 9C9 9 7 7.5 7.5 5.8 8 4 10.5 4.5 12 9zM12 9c3 0 5-1.5 4.5-3.2C16 4 13.5 4.5 12 9z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  trash: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13.5h9l1-13.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  clock: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  coin: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M9 8.5l3 3.5 3-3.5M12 12v5M9.5 13.5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  rain: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 15a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 7.5a3.75 3.75 0 0 1 0 7.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8.5 18l-1 2.5M12.5 18l-1 2.5M16.5 18l-1 2.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  wet: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5c3 4 5 6.6 5 9a5 5 0 0 1-10 0c0-2.4 2-5 5-9z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M3 21h18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
};
// 较真的脸：smug 得意，sulky 不服，meh 无奈
function face(mood = 'smug', cls = '') {
  const eyes = {
    smug: '<path d="M19 30q4-3 8 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="43" cy="30" r="4" fill="#fff"/><circle cx="44" cy="30" r="2" fill="#1f2430"/><path d="M37 21l11-3" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
    sulky: '<circle cx="22" cy="31" r="4" fill="#fff"/><circle cx="22" cy="32" r="2" fill="#1f2430"/><circle cx="42" cy="31" r="4" fill="#fff"/><circle cx="42" cy="32" r="2" fill="#1f2430"/><path d="M16 22l10 4M48 22l-10 4" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
    meh: '<path d="M17 31h9M38 31h9" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M51 16q3 5 0 7q-3-2 0-7z" fill="#bfe3ff"/>',
  }[mood];
  const mouth = {
    smug: '<path d="M24 43q9 5 17-3" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>',
    sulky: '<path d="M24 46q8-6 16 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>',
    meh: '<path d="M25 44h14" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
  }[mood];
  return `<svg class="face ${cls}" viewBox="0 0 64 64" aria-hidden="true"><line x1="32" y1="9" x2="32" y2="3" stroke="#7c5cff" stroke-width="3"/><circle cx="32" cy="3.5" r="3" fill="#ffb020"/><rect x="6" y="9" width="52" height="50" rx="20" fill="#7c5cff"/>${eyes}${mouth}</svg>`;
}
const stamp = (cls = '') => `<span class="stamp ${cls}" aria-hidden="true"><b>Lean</b><span>检查通过</span></span>`;
const chip = (ok) => `<span class="chip ${ok ? 'ok' : 'no'}">${ok ? `✓ ${J.text.yes}` : `✗ ${J.text.no}`}</span>`;

// ---------- 情况插图 ----------
// opts.edit：挑错关里能点；opts.hl：要高亮的人、钥匙、门、日子
function viewSituation(P, f, opts = {}) {
  const hl = opts.hl || { people: [], keys: [], doors: [], days: [] };
  const L = J.labels;
  // 挑错关里每个事实是一个能点的按钮，别处是一个标签
  const fact = (key, i, on, onText, offText, icon, who, onCls = 'on') => (opts.edit
    ? `<button type="button" class="toggle ${on ? 'on' : ''}" data-act="fact" data-key="${key}" data-i="${i}" aria-pressed="${on}" aria-label="${h(who)}：${on ? onText : offText}，点一下切换">${icon}${on ? onText : offText}</button>`
    : `<span class="tag ${on ? onCls : 'off'}">${icon}${on ? onText : offText}</span>`);
  if (P.view === 'trash' || P.view === 'late') {
    return `<div class="people">${[0, 1, 2].map((i) => {
      const tags = P.view === 'trash'
        ? fact('trash', i, f.trash[i], '倒过垃圾', '没倒过', ICON.trash, L.people[i])
        : fact('late', i, f.late[i], '迟到了', '准时到', ICON.clock, L.people[i], 'warn') + fact('paid', i, f.paid[i], '交了罚款', '没交罚款', ICON.coin, L.people[i]);
      return `<div class="person ${hl.people.includes(i) ? 'hl' : ''}">${avatar(i)}<span class="pname">${h(L.people[i])}</span>${tags}</div>`;
    }).join('')}</div>`;
  }
  if (P.view === 'keys') {
    const head = [0, 1, 2].map((d) => `<th scope="col" class="${hl.doors.includes(d) ? 'hl' : ''}">${ICON.door}<span>${h(L.doors[d])}</span></th>`).join('');
    const rows = [0, 1, 2].map((k) => `<tr><th scope="row" class="${hl.keys.includes(k) ? 'hl' : ''}">${ICON.key}<span>${h(L.keys[k])}</span></th>${[0, 1, 2].map((d) => {
      const on = f.opens[k][d];
      const mark = hl.keys.includes(k) && hl.doors.includes(d) ? ' hl' : '';
      const lab = `${L.keys[k]}${on ? '能' : '打不'}开 ${L.doors[d]}`;
      return `<td>${opts.edit
        ? `<button type="button" class="cell ${on ? 'on' : ''}" data-act="cell" data-k="${k}" data-d="${d}" aria-pressed="${on}" aria-label="${h(lab)}，点一下切换">${on ? `${ICON.key}能开` : '打不开'}</button>`
        : `<span class="cell ${on ? 'on' : ''}${mark}" role="img" aria-label="${h(lab)}">${on ? `${ICON.key}能开` : '·'}</span>`}</td>`;
    }).join('')}</tr>`).join('');
    return `<table class="grid"><thead><tr><th></th>${head}</tr></thead><tbody>${rows}</tbody></table>`;
  }
  if (P.view === 'rain') {
    return `<div class="days">${[0, 1, 2].map((t) => {
      const r = f.rain[t];
      const w = f.wet[t];
      const btn = (key, on, onText, offText, icon) => (opts.edit
        ? `<button type="button" class="toggle ${on ? 'on' : ''}" data-act="fact" data-key="${key}" data-i="${t}" aria-pressed="${on}" aria-label="${h(L.days[t])}：${on ? onText : offText}，点一下切换">${icon}${on ? onText : offText}</button>`
        : `<span class="tag ${on ? 'on' : 'off'}">${icon}${on ? onText : offText}</span>`);
      return `<div class="day ${hl.days.includes(t) ? 'hl' : ''}"><span class="dname">${h(L.days[t])}</span>${btn('rain', r, '下雨', '没下雨', ICON.rain)}${btn('wet', w, '地上湿', '地上干', ICON.wet)}</div>`;
    }).join('')}</div>`;
  }
  return opts.edit ? giftGrid(f) + viewGifts(f, hl) : viewGifts(f, hl);
}
// 送礼物的挑错关：一行是送礼的人，一列是收礼的人；给自己买的不算送礼，不用点
function giftGrid(f) {
  const L = J.labels;
  const head = [0, 1, 2].map((y) => `<th scope="col">给${h(L.people[y])}</th>`).join('');
  const rows = [0, 1, 2].map((x) => `<tr><th scope="row">${h(L.people[x])}</th>${[0, 1, 2].map((y) => {
    if (x === y) return `<td><span class="cell self" role="img" aria-label="${h(L.people[x])}给自己买的不算送礼">—</span></td>`;
    const on = f.gift[x][y];
    return `<td><button type="button" class="cell ${on ? 'on' : ''}" data-act="gift" data-x="${x}" data-y="${y}" aria-pressed="${on}" aria-label="${h(L.people[x])}${on ? '送过' : '没送过'}${h(L.people[y])}礼物，点一下切换">${on ? `${ICON.gift}送过` : '没送'}</button></td>`;
  }).join('')}</tr>`).join('');
  return `<table class="grid gifts-grid"><thead><tr><th>谁送</th>${head}</tr></thead><tbody>${rows}</tbody></table>`;
}
function viewGifts(f, hl) {
  const pos = [[160, 70], [70, 205], [250, 205]];
  const r = 30;
  const cx = 160;
  const cy = (70 + 205 + 205) / 3;
  const id = `ah${++uid}`;
  const n = (x) => x.toFixed(1);
  const pt = (p) => `${n(p[0])},${n(p[1])}`;
  const toward = (x, y, tx, ty, d) => { const l = Math.hypot(tx - x, ty - y); return [x + ((tx - x) / l) * d, y + ((ty - y) / l) * d]; };
  let edges = '';
  let labels = '';
  const said = [];
  for (const x of [0, 1, 2]) {
    for (const y of [0, 1, 2]) {
      if (!f.gift[x][y]) continue;
      if (x === y) {
        const [nx, ny] = pos[x];
        const a = Math.atan2(ny - cy, nx - cx);
        const at = (ang, d) => [nx + d * Math.cos(ang), ny + d * Math.sin(ang)];
        edges += `<path class="edge self" d="M${pt(at(a - 0.5, r))} C${pt(at(a - 0.8, r + 46))} ${pt(at(a + 0.8, r + 46))} ${pt(at(a + 0.5, r + 3))}" marker-end="url(#${id}s)"/>`;
        const lp = at(a, r + 50);
        labels += `<text class="self-label" x="${n(lp[0])}" y="${n(lp[1] + 4)}" text-anchor="middle">自己买的</text>`;
        said.push(`${J.labels.people[x]}给自己买了礼物`);
      } else {
        const [x1, y1] = pos[x];
        const [x2, y2] = pos[y];
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy);
        const mx = (x1 + x2) / 2 + (-dy / len) * 22;
        const my = (y1 + y2) / 2 + (dx / len) * 22;
        edges += `<path class="edge" d="M${pt(toward(x1, y1, mx, my, r + 2))} Q${n(mx)},${n(my)} ${pt(toward(x2, y2, mx, my, r + 5))}" marker-end="url(#${id})"/>`;
        said.push(`${J.labels.people[x]}送给${J.labels.people[y]}`);
      }
    }
  }
  const nodes = [0, 1, 2].map((k) => `<g class="node ${hl.people.includes(k) ? 'hl' : ''}" style="--c:${PCOLORS[k]}"><circle cx="${pos[k][0]}" cy="${pos[k][1]}" r="${r}"/><text x="${pos[k][0]}" y="${pos[k][1] + 6}" text-anchor="middle">${h(J.labels.people[k])}</text></g>`).join('');
  const desc = said.length ? said.join('，') : '谁都没送过礼物';
  return `<svg class="gifts" viewBox="0 0 320 290" role="img" aria-label="${h(desc)}"><defs>
    <marker id="${id}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="ah" d="M0,0 L10,5 L0,10 z"/></marker>
    <marker id="${id}s" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="ah self" d="M0,0 L10,5 L0,10 z"/></marker>
  </defs>${edges}${nodes}${labels}</svg><p class="legend">箭头从送礼的人指向收礼的人。虚线是给自己买的，不算送礼。</p>`;
}
// 关卡页的场景小图：只画有哪些人或东西
function viewCast(P) {
  if (P.view === 'keys') {
    return `<div class="cast">${[0, 1, 2].map((k) => `<span class="thing key">${ICON.key}${h(J.labels.keys[k])}</span>`).join('')}${[0, 1, 2].map((d) => `<span class="thing door">${ICON.door}${h(J.labels.doors[d])}</span>`).join('')}</div>`;
  }
  if (P.view === 'rain') return `<div class="cast">${[0, 1, 2].map((t) => `<span class="thing">${ICON.rain}${h(J.labels.days[t])}</span>`).join('')}</div>`;
  const icon = { trash: ICON.trash, gifts: ICON.gift, late: ICON.clock }[P.view] || '';
  return `<div class="cast">${[0, 1, 2].map((i) => `<span class="thing">${avatar(i, 'sm')}${h(J.labels.people[i])}</span>`).join('')}<span class="thing plain">${icon}</span></div>`;
}

// ---------- 顶栏 ----------
function viewTop() {
  // 关卡多了以后，顶栏只画当前这一章的十关（第 1–10 关是第一章，第 11–20 关是第二章）
  const ch = Math.floor((state.cur || 0) / 10);
  const dots = LV.map((P, i) => {
    if (Math.floor(i / 10) !== ch) return '';
    const R = rec.data.levels[P.id];
    const st = R.passed ? 'done' : R.skipped ? 'skip' : '';
    const here = state.screen === 'level' && state.cur === i ? 'cur' : '';
    return `<li class="dot ${st} ${here}" title="第 ${P.n} 关：${h(P.name)}${R.passed ? '（已通过）' : R.skipped ? '（已跳过）' : ''}">${P.n}</li>`;
  }).join('');
  return `<header class="top"><button type="button" class="brand" data-act="home" aria-label="回到开始页">较真</button><ol class="dots" aria-label="关卡进度">${dots}</ol></header>`;
}

// ---------- 开始页 ----------
function nextOpen() {
  return LV.findIndex((P) => { const R = rec.data.levels[P.id]; return !R.passed && !R.skipped; });
}
function viewStart() {
  const started = !!rec.data.startedAt;
  const nx = nextOpen();
  const label = !started ? '开始' : nx < 0 ? '看看成绩' : `继续第 ${nx + 1} 关`;
  return `${viewTop()}
  <section class="start">
    <div class="hero">${face('smug', 'big')}<h1>较真</h1><p class="tagline">话说得不够准，就会被人钻空子。<br>看看你能不能把话说准。</p></div>
    <ul class="roles">
      <li><span class="role-ico you" aria-hidden="true">你</span><div><b>你</b><p>把一句平常的话，拼成一句没有空子可钻的话。</p></div></li>
      <li>${face('smug', 'role-ico')}<div><b>较真</b><p>一个爱抬杠的 AI。你的话只要有空子，它就能找出一种情况来反驳你。</p></div></li>
      <li>${stamp('role-ico')}<div><b>Lean</b><p>一个数学检查工具，负责判对错。游戏里的每个判定，都是它事先算好、检查过的。</p></div></li>
    </ul>
    <button type="button" class="btn primary big" data-act="start">${label}</button>
    <button type="button" class="link" data-act="host">主持人须知</button>
  </section>`;
}
function viewHost() {
  return `<div class="backdrop" data-act="close-modal"></div>
  <section class="modal" role="dialog" aria-modal="true" aria-labelledby="host-title">
    <h2 id="host-title" tabindex="-1">主持人须知</h2>
    <ol>
      <li>让试玩者自己读、自己玩，主持人不讲解。</li>
      <li>卡住超过 3 分钟，可以提醒一句“可以点提示”。</li>
      <li>记下前 3 关有没有靠讲解才过。</li>
      <li>玩完请试玩者点“复制结果”，把那段文字发给你。</li>
    </ol>
    <p class="fine">每一关的对错都由 Lean 事先算好：${J.meta.theorems} 条定理全部通过 Lean 检查。同一台设备换人玩之前，在结束页点“换下一位试玩者”。</p>
    <button type="button" class="btn" data-act="close-modal">知道了</button>
  </section>`;
}

// ---------- 关卡页 ----------
function viewHints(P, S) {
  const shown = P.hints.slice(0, S.hints).map((t, i) => `<li>提示 ${i + 1}：${h(t)}</li>`).join('');
  return shown ? `<ul class="hints" aria-live="polite">${shown}</ul>` : '<ul class="hints" aria-live="polite"></ul>';
}
function hintBtn(P, S) {
  const left = P.hints.length - S.hints;
  return `<button type="button" class="btn" data-act="hint" ${left ? '' : 'disabled'}>${left ? `提示（${left}）` : '没有提示了'}</button>`;
}
function skipLink(P, S) {
  return !S.done && S.fails >= 3 ? '<button type="button" class="link skip" data-act="skip">卡住了？跳过这一关</button>' : '';
}
function viewHead(P) {
  return `<div class="lv-head"><span class="lv-tag">第 ${P.n} 关 · ${P.tag}</span><h2>${h(P.name)}</h2></div>`;
}
function blockBtn(b, from, slot) {
  const pop = from === 'slot' && popSlot === slot && !reduceMotion ? ' pop' : '';
  const tip = from === 'slot' ? '，点一下取下来' : '，点一下放进句子';
  return `<button type="button" class="blk g${b.groupIndex}${pop}" data-block="${b.id}" data-from="${from}"${slot ? ` data-slot="${slot}"` : ''} aria-label="${h(b.text + tip)}">${h(b.text)}</button>`;
}
function viewBuild(P, S) {
  const sen = J.sentence(P.id, S.placement);
  const byId = Object.fromEntries(P.blocks.map((b) => [b.id, b]));
  const parts = sen.parts.map((p) => {
    if (p.kind === 'text') return `<span class="glue">${h(p.text)}</span>`;
    return p.block
      ? `<span class="slot filled" data-slot="${p.slot}">${blockBtn(byId[p.block.id], 'slot', p.slot)}</span>`
      : `<span class="slot empty" data-slot="${p.slot}"><span class="slot-hint">${h(p.hint)}</span></span>`;
  }).join('');
  const used = new Set(S.placement.filter(Boolean));
  const bank = P.groups.map((g) => `<div class="group"><span class="gname g${g.index}">${h(g.name)}</span><div class="blocks">${P.blocks.filter((b) => b.group === g.id).map((b) => (used.has(b.id)
    ? `<span class="blk g${b.groupIndex} ghost" aria-hidden="true">${h(b.text)}</span>`
    : blockBtn(b, 'bank'))).join('')}</div></div>`).join('');
  return `${viewTop()}
  <section class="level">
    ${viewHead(P)}
    <div class="card scene">${viewCast(P)}<p>${h(P.scene)}</p></div>
    <blockquote class="original"><span class="olabel">原话</span><span class="otext">${h(P.original)}</span></blockquote>
    <p class="task">${h(P.task)}</p>
    ${viewHints(P, S)}
    <div class="sentence" aria-label="你的句子：${h(sen.text)}">${parts}</div>
    <p class="msg" role="status">${sen.message ? h(sen.message) : ''}</p>
    <div class="dock">
      <div class="bank" aria-label="积木区">${bank}</div>
      <div class="actions">${hintBtn(P, S)}<button type="button" class="btn" data-act="clear" ${S.placement.some(Boolean) ? '' : 'disabled'}>清空</button><button type="button" class="btn primary" data-act="check" ${sen.ready ? '' : 'disabled'}>检查</button></div>
      ${skipLink(P, S)}
    </div>
  </section>${viewSheet(P, S)}`;
}
function viewHunt(P, S) {
  const blank = J.situationOf(P.id, S.facts) === 0;
  return `${viewTop()}
  <section class="level">
    ${viewHead(P)}
    <div class="card scene"><p>${h(P.scene)}</p></div>
    <blockquote class="original"><span class="olabel">原话</span><span class="otext">${h(P.original)}</span></blockquote>
    <div class="say">${face('smug')}<div class="bubble"><span class="who">较真</span>${h(P.aiIntro)}<strong>「${h(P.aiSays)}」</strong></div></div>
    <p class="task goal">${h(P.task)}</p>
    ${viewHints(P, S)}
    <div class="card board">${viewSituation(P, S.facts, { edit: !S.done })}</div>
    <div class="actions">${hintBtn(P, S)}<button type="button" class="btn" data-act="reset-board" ${blank ? 'disabled' : ''}>清空</button><button type="button" class="btn primary" data-act="judge">就是这种情况！</button></div>
    ${skipLink(P, S)}
  </section>${viewSheet(P, S)}`;
}
function verdictRows(a, b) {
  const row = (x) => `<li><span class="vwho">${h(x.label)}</span>${chip(x.ok)}<span class="vwhy">${h(x.text)}</span></li>`;
  return `<ul class="verdicts">${row(a)}${row(b)}</ul>`;
}
function leanBox(lines) {
  return `<details class="leanbox" data-lean><summary>想看看 Lean 里怎么写？</summary>${lines}</details>`;
}
function viewSheet(P, S) {
  if (!S.sheet) return '';
  const r = S.sheet.r;
  const last = state.cur === LV.length - 1;
  const nextBtn = `<button type="button" class="btn primary" data-act="next">${last ? '看看成绩' : '下一关'}</button>`;
  let body;
  if (S.sheet.type === 'build' && r.pass) {
    body = `<div class="pass-head">${stamp('big' + (reduceMotion ? '' : ' slam'))}<h3 id="sheet-title" tabindex="-1">${h(r.title)}</h3></div>
      <p class="mine">「${h(r.sentence)}」</p>
      <p>${h(r.explain)}</p>
      <div class="say small">${face('meh')}<div class="bubble"><span class="who">较真</span>${h(r.quip)}</div></div>
      ${leanBox(`<code>${h(r.lean.code)}</code><p class="fine">${h(r.lean.note)}</p><p class="fine">${h(r.lean.legend)}</p>`)}
      ${nextBtn}`;
  } else if (S.sheet.type === 'build') {
    body = `<div class="jz-head">${face('smug')}<h3 id="sheet-title" tabindex="-1">较真：${h(r.title)}</h3></div>
      <p class="mine">你的句子：「${h(r.sentence)}」</p>
      <p class="see">你看这种情况：</p>
      <div class="card situation">${viewSituation(P, r.situation.facts, { hl: r.situation.highlight })}<p class="sit-text">${h(r.situation.text)}</p></div>
      ${verdictRows(r.original, r.yours)}
      <p class="summary">${h(r.summary)}</p>
      <button type="button" class="btn primary" data-act="close-sheet">再改改</button>`;
  } else if (r.caught) {
    body = `<div class="jz-head">${face('sulky')}<h3 id="sheet-title" tabindex="-1">${h(r.title)}</h3></div>
      <div class="say small"><div class="bubble"><span class="who">较真</span>${h(r.quip)}</div></div>
      <div class="card situation">${viewSituation(P, r.situation.facts, { hl: r.situation.highlight })}<p class="sit-text">${h(r.situation.text)}</p></div>
      ${verdictRows(r.original, r.ai)}
      <p>${h(r.explain)}</p>
      <p class="fix">正确的说法应该是：「${h(r.fixSays)}」</p>
      ${leanBox(`<p class="fine">原话</p><code>${h(r.lean.original)}</code><p class="fine">较真的说法</p><code>${h(r.lean.ai)}</code><p class="fine">${h(r.lean.note)}</p><p class="fine">${h(r.lean.legend)}</p>`)}
      ${nextBtn}`;
  } else {
    body = `<div class="jz-head">${face('smug')}<h3 id="sheet-title" tabindex="-1">较真：${h(r.title)}</h3></div>
      <p class="see">你摆的情况：</p>
      <div class="card situation">${viewSituation(P, r.situation.facts, { hl: r.situation.highlight })}<p class="sit-text">${h(r.situation.text)}</p></div>
      ${verdictRows(r.original, r.ai)}
      <p class="summary">${h(r.summary)}</p>
      <button type="button" class="btn primary" data-act="close-sheet">再试试</button>`;
  }
  const kind = S.sheet.type === 'build' ? (r.pass ? 'win' : 'lose') : r.caught ? 'win' : 'lose';
  return `<div class="backdrop" data-act="${kind === 'lose' ? 'close-sheet' : ''}"></div><section class="sheet ${kind}" role="dialog" aria-modal="true" aria-labelledby="sheet-title">${body}</section>`;
}

// ---------- 结束页 ----------
function viewEnd() {
  const R = rec.data;
  const rows = LV.map((P) => {
    const S = R.levels[P.id];
    const st = S.passed ? '通过' : S.skipped ? '跳过' : '没玩完';
    return `<li><span class="n">${P.n}</span><span class="nm">${h(P.name)}<small>${P.tag}</small></span><span class="st ${S.passed ? 'ok' : ''}">${st}</span><span class="meta">提交 ${S.attempts} 次 · ${rec.time(P.id)}</span></li>`;
  }).join('');
  const passed = LV.filter((P) => R.levels[P.id].passed).length;
  const q = (key, text, opts) => `<div class="q"><p>${text}</p><div class="choices">${opts.map((o) => `<button type="button" class="choice ${R.survey[key] === o ? 'on' : ''}" data-act="survey" data-q="${key}" data-v="${h(o)}" aria-pressed="${R.survey[key] === o}">${h(o)}</button>`).join('')}</div></div>`;
  return `${viewTop()}
  <section class="end">
    <div class="end-head">${passed === LV.length ? stamp('big') : face('meh', 'big')}<h2>${cnCount(LV.length)}关都玩完了！</h2><p>通过了 ${passed} 关。最后三个小问题：</p></div>
    <ol class="summary-list">${rows}</ol>
    ${q('prefer', '哪种关更好玩？', ['把话说准', '挑较真的错', '差不多'])}
    ${q('more', '再出 10 关，你还想玩吗？', ['想', '看情况', '不想'])}
    <div class="q"><label for="note">哪里卡住了，或者哪里觉得有意思？（可不填）</label><textarea id="note" maxlength="500">${h(R.survey.note)}</textarea></div>
    <div class="q"><label for="tester">你的名字或代号（可不填）</label><input id="tester" maxlength="40" value="${h(R.tester)}"></div>
    <div class="actions end-actions">
      <button type="button" class="btn primary" data-act="copy">复制结果</button>
      <button type="button" class="btn" data-act="restart">${restartArmed ? '确定清空？再点一次' : '换下一位试玩者'}</button>
    </div>
    <p class="fine" id="copy-status" role="status"></p>
    <textarea id="copybox" class="copybox" readonly hidden aria-label="试玩结果文字"></textarea>
  </section>`;
}
function copyResults() {
  const text = rec.text();
  const status = document.getElementById('copy-status');
  const box = document.getElementById('copybox');
  const show = (msg) => { if (status) status.textContent = msg; if (box) { box.value = text; box.hidden = false; } };
  const fallback = () => { show('浏览器没有允许自动复制，请长按或手动复制下面的文字。'); if (box) { box.focus(); box.select(); } };
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => show('已复制，发给主持人就行。'), fallback);
    else fallback();
  } catch (e) { fallback(); }
}

// ---------- 摆积木 ----------
const slotIndex = (P, sid) => P.slots.findIndex((s) => s.id === sid);
function place(P, S, blockId, fromSlot, toSlot) {
  const p = S.placement;
  const ti = slotIndex(P, toSlot);
  if (ti < 0 || !J.accepts(P.id, toSlot, blockId)) return false;
  const displaced = p[ti];
  if (fromSlot) {
    const si = slotIndex(P, fromSlot);
    if (si === ti) return false;
    p[si] = displaced && J.accepts(P.id, fromSlot, displaced) ? displaced : null;
  } else {
    const at = p.indexOf(blockId);
    if (at >= 0) p[at] = null;
  }
  p[ti] = blockId;
  popSlot = toSlot;
  return true;
}
function tapBank(P, S, blockId) {
  const p = S.placement;
  let i = P.slots.findIndex((s, k) => p[k] == null && J.accepts(P.id, s.id, blockId));
  if (i < 0) i = P.slots.findIndex((s) => J.accepts(P.id, s.id, blockId));
  if (i >= 0) place(P, S, blockId, null, P.slots[i].id);
}
function edited(S) {
  S.sheet = null;
  save();
  render();
}

// 拖动：按住积木移动超过 6 像素才算拖，否则当作点一下（交给 click 处理）
function onPointerDown(e) {
  const el = e.target.closest && e.target.closest('.blk[data-block]');
  if (!el || (e.pointerType === 'mouse' && e.button !== 0)) return;
  if (state.screen !== 'level' || cur().mode !== 'build' || curS().sheet || curS().done) return;
  drag = { el, id: el.dataset.block, from: el.dataset.from, slot: el.dataset.slot || null, x0: e.clientX, y0: e.clientY, pid: e.pointerId, moving: false, ghost: null, over: null, dx: 0, dy: 0 };
}
function onPointerMove(e) {
  if (!drag || e.pointerId !== drag.pid) return;
  if (!drag.moving) {
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return;
    beginDrag();
  }
  if (e.cancelable) e.preventDefault();
  drag.ghost.style.transform = `translate(${e.clientX - drag.dx}px, ${e.clientY - drag.dy}px)`;
  const s = slotAt(e.clientX, e.clientY);
  const over = s && s.classList.contains('can') ? s : null;
  if (over !== drag.over) {
    if (drag.over) drag.over.classList.remove('over');
    if (over) over.classList.add('over');
    drag.over = over;
  }
}
function beginDrag() {
  const P = cur();
  drag.moving = true;
  const r = drag.el.getBoundingClientRect();
  drag.dx = drag.x0 - r.left;
  drag.dy = drag.y0 - r.top;
  const g = drag.el.cloneNode(true);
  g.className = `${drag.el.className.replace(/\bpop\b/, '')} flying`;
  g.removeAttribute('data-block');
  g.setAttribute('aria-hidden', 'true');
  g.style.width = `${r.width}px`;
  g.style.transform = `translate(${r.left}px, ${r.top}px)`;
  document.body.appendChild(g);
  drag.ghost = g;
  drag.el.classList.add('lifted');
  document.body.classList.add('dragging');
  app.querySelectorAll('.slot').forEach((s) => s.classList.add(J.accepts(P.id, s.dataset.slot, drag.id) ? 'can' : 'cant'));
  try { drag.el.setPointerCapture(drag.pid); } catch (err) { /* 有的浏览器不支持 */ }
}
function slotAt(x, y) {
  const t = document.elementFromPoint(x, y);
  return t && t.closest ? t.closest('.slot') : null;
}
function endDrag(e, cancelled) {
  if (!drag || (e && e.pointerId !== drag.pid)) return;
  const d = drag;
  drag = null;
  if (!d.moving) return;
  suppress = { id: d.id, until: Date.now() + 400 };
  setTimeout(() => { suppress = null; }, 0); // 补发的 click 和松手在同一轮事件里，之后的点击照常处理
  if (d.ghost) d.ghost.remove();
  document.body.classList.remove('dragging');
  const P = cur();
  const S = curS();
  if (!cancelled) {
    const target = slotAt(e.clientX, e.clientY);
    if (target && J.accepts(P.id, target.dataset.slot, d.id)) place(P, S, d.id, d.from === 'slot' ? d.slot : null, target.dataset.slot);
    else if (d.from === 'slot') S.placement[slotIndex(P, d.slot)] = null;
  }
  edited(S);
}

// ---------- 流程 ----------
function enterLevel(i) {
  state.screen = 'level';
  state.cur = i;
  rec.enter(LV[i].id);
  save();
  render();
  window.scrollTo(0, 0);
}
function goNext() {
  const S = curS();
  S.sheet = null;
  if (state.cur < LV.length - 1) enterLevel(state.cur + 1);
  else { state.screen = 'end'; save(); render(); window.scrollTo(0, 0); }
}
function check() {
  const P = cur();
  const S = curS();
  if (!J.sentence(P.id, S.placement).ready) return;
  const r = J.check(P.id, S.placement);
  rec.submitBuild(P.id, r);
  S.sheet = { type: 'build', r };
  if (r.pass) S.done = true; else S.fails += 1;
  focusAfter = '#sheet-title';
  save();
  render();
}
function judge() {
  const P = cur();
  const S = curS();
  const r = J.judge(P.id, S.facts);
  rec.submitHunt(P.id, r);
  S.sheet = { type: 'hunt', r };
  if (r.caught) S.done = true; else S.fails += 1;
  focusAfter = '#sheet-title';
  save();
  render();
}
function closeSheet() {
  const S = curS();
  if (!S.sheet || S.done) return;
  S.sheet = null;
  focusAfter = cur().mode === 'build' ? '[data-act="check"]' : '[data-act="judge"]';
  save();
  render();
}
function armRestart() {
  restartArmed = true;
  clearTimeout(restartTimer);
  restartTimer = setTimeout(() => { restartArmed = false; if (state.screen === 'end') render(); }, 4000);
}

function onClick(e) {
  const el = e.target.closest('[data-act], .blk[data-block]');
  if (!el || !app.contains(el)) return;
  const act = el.dataset.act;
  const P = cur();
  const S = curS();
  if (!act && el.dataset.block) {
    if ((suppress && suppress.id === el.dataset.block && Date.now() < suppress.until) || S.sheet || S.done) return;
    suppress = null;
    if (el.dataset.from === 'bank') tapBank(P, S, el.dataset.block);
    else S.placement[slotIndex(P, el.dataset.slot)] = null;
    // 用键盘操作时，把焦点留在下一个合适的地方
    if (e.detail === 0) focusAfter = J.sentence(P.id, S.placement).ready ? '[data-act="check"]' : '.bank button.blk';
    edited(S);
    return;
  }
  switch (act) {
    case 'home': state.screen = 'start'; state.modal = null; break;
    case 'start': { const nx = nextOpen(); if (nx < 0) { state.screen = 'end'; break; } enterLevel(nx); return; }
    case 'host': state.modal = 'host'; focusAfter = '#host-title'; break;
    case 'close-modal': state.modal = null; focusAfter = '[data-act="host"]'; break;
    case 'hint': if (S.hints < P.hints.length) { S.hints += 1; rec.hint(P.id); } break;
    case 'clear': if (S.placement) S.placement = S.placement.map(() => null); S.sheet = null; break;
    case 'check': check(); return;
    case 'cell': if (!S.done) { S.facts.opens[+el.dataset.k][+el.dataset.d] = !S.facts.opens[+el.dataset.k][+el.dataset.d]; S.sheet = null; } break;
    case 'fact': if (!S.done) { S.facts[el.dataset.key][+el.dataset.i] = !S.facts[el.dataset.key][+el.dataset.i]; S.sheet = null; } break;
    case 'gift': if (!S.done) { S.facts.gift[+el.dataset.x][+el.dataset.y] = !S.facts.gift[+el.dataset.x][+el.dataset.y]; S.sheet = null; } break;
    case 'reset-board': if (!S.done) { S.facts = J.blankFacts(P.id); S.sheet = null; } break;
    case 'judge': judge(); return;
    case 'close-sheet': closeSheet(); return;
    case 'next': goNext(); return;
    case 'skip': rec.skip(P.id); S.done = true; S.sheet = null; goNext(); return;
    case 'survey': rec.setSurvey(el.dataset.q, el.dataset.v); break;
    case 'copy': copyResults(); return;
    case 'restart':
      if (!restartArmed) { armRestart(); break; }
      restartArmed = false;
      clearTimeout(restartTimer);
      state = freshState();
      rec = J.recorder();
      break;
    default: return;
  }
  if (act === 'cell') focusAfter = `[data-act="cell"][data-k="${el.dataset.k}"][data-d="${el.dataset.d}"]`;
  if (act === 'fact') focusAfter = `[data-act="fact"][data-key="${el.dataset.key}"][data-i="${el.dataset.i}"]`;
  if (act === 'gift') focusAfter = `[data-act="gift"][data-x="${el.dataset.x}"][data-y="${el.dataset.y}"]`;
  if (act === 'hint') focusAfter = '[data-act="hint"]';
  save();
  render();
}
function onInput(e) {
  if (e.target.id === 'note') { rec.setSurvey('note', e.target.value); save(); }
  if (e.target.id === 'tester') { rec.setTester(e.target.value); save(); }
}
function onToggle(e) {
  if (e.target.matches && e.target.matches('details[data-lean]') && e.target.open) { rec.sawLean(cur().id); save(); }
}
function onKey(e) {
  if (e.key !== 'Escape') return;
  if (state.modal) { state.modal = null; render(); return; }
  if (state.screen === 'level' && curS().sheet && !curS().done) closeSheet();
}

function render() {
  let html;
  if (state.screen === 'level') html = cur().mode === 'build' ? viewBuild(cur(), curS()) : viewHunt(cur(), curS());
  else if (state.screen === 'end') html = viewEnd();
  else html = viewStart();
  if (state.modal === 'host') html += viewHost();
  app.innerHTML = html;
  document.body.classList.toggle('locked', !!(state.screen === 'level' && curS().sheet) || !!state.modal);
  popSlot = null;
  if (focusAfter) {
    const f = app.querySelector(focusAfter);
    if (f) f.focus({ preventScroll: false });
    focusAfter = null;
  }
}

function boot() {
  state = loadState() || freshState();
  rec = J.recorder(state.rec);
  app.addEventListener('click', onClick);
  app.addEventListener('input', onInput);
  app.addEventListener('toggle', onToggle, true);
  app.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: false });
  window.addEventListener('pointerup', (e) => endDrag(e, false));
  window.addEventListener('pointercancel', (e) => endDrag(e, true));
  document.addEventListener('keydown', onKey);
  render();
}
boot();
