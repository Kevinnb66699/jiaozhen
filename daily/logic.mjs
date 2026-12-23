// 每日一题：读 AI 写的 Lean 命题（只认很小的一部分写法），在网页一样的 64 种情况上算真值，再念成大白话给人核对。
//
// 用处（daily/check.mjs）：
//   1. JS 算一遍表，和 Lean 算的表逐位核对（两边都对才算数）；
//   2. 看“套路”：场景对得上的那些情况，换人名、换两件事的先后、把“是/不是”反过来以后一样，就是同一个套路；
//   3. 把 Lean 念成大白话（readLean），人一眼看出 AI 写的 Lean 和它写的中文是不是一回事——这一点 Lean 管不了。
//
// 认的写法：∀ p : Person, …　∃ p : Person, …　¬　∧　∨　→　↔　=　≠　括号　谓词 w 人（人是 .id 或者 ∀/∃ 引进来的名字）。
// 优先级照 Lean：¬ 比 ∧ 紧，∧ 比 ∨ 紧，∨ 比 → 紧，→ 往右结合，↔ 最松；∀、∃ 一直管到最右边。

const SYM = new Set(['∀', '∃', '¬', '∧', '∨', '→', '↔', '=', '≠', '(', ')', ',', ':']);

function tokenize(s) {
  const out = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (SYM.has(ch)) { out.push({ t: ch }); i++; continue; }
    if (ch === '.') {
      const m = /^\.([A-Za-z_][A-Za-z0-9_']*)/.exec(s.slice(i));
      if (!m) throw new Error(`第 ${i + 1} 个字符的“.”后面不是名字`);
      out.push({ t: 'ctor', v: m[1] }); i += m[0].length; continue;
    }
    const m = /^[A-Za-z_][A-Za-z0-9_']*/.exec(s.slice(i));
    if (!m) throw new Error(`不认识的字符“${ch}”`);
    out.push({ t: 'id', v: m[0] }); i += m[0].length;
  }
  return out;
}

// 解析成语法树：{ k: 'all'|'ex', v, b } { k: 'not', a } { k: 'and'|'or'|'imp'|'iff', a, b } { k: 'eq'|'neq', a, b }（a、b 是人）{ k: 'atom', p, x }
// 人：{ k: 'ctor', v } 或 { k: 'var', v }
export function parseLean(src, L) {
  const preds = new Set(L.attrs.map((a) => a.lean));
  const people = new Set(L.people.map((p) => p.id));
  const toks = tokenize(src);
  let i = 0;
  const peek = () => toks[i] || { t: 'eof' };
  const eat = (t) => { const x = peek(); if (x.t !== t) throw new Error(`这里要“${t}”，却是“${x.v || x.t}”`); i++; return x; };
  const bound = [];

  function expr() { return iff(); }
  function iff() { const a = imp(); if (peek().t === '↔') { i++; return { k: 'iff', a, b: imp() }; } return a; }
  function imp() { const a = or(); if (peek().t === '→') { i++; return { k: 'imp', a, b: imp() }; } return a; }
  function or() { const a = and(); if (peek().t === '∨') { i++; return { k: 'or', a, b: or() }; } return a; }
  function and() { const a = not(); if (peek().t === '∧') { i++; return { k: 'and', a, b: and() }; } return a; }
  function not() { if (peek().t === '¬') { i++; return { k: 'not', a: not() }; } return cmp(); }
  function isTermStart() {
    const x = peek();
    return x.t === 'ctor' || (x.t === 'id' && bound.includes(x.v));
  }
  function term() {
    const x = peek();
    if (x.t === 'ctor') { if (!people.has(x.v)) throw new Error(`没有叫 .${x.v} 的人`); i++; return { k: 'ctor', v: x.v }; }
    if (x.t === 'id' && bound.includes(x.v)) { i++; return { k: 'var', v: x.v }; }
    throw new Error(`这里要一个人，却是“${x.v || x.t}”`);
  }
  function cmp() {
    if (isTermStart()) {
      const a = term();
      const op = peek().t;
      if (op !== '=' && op !== '≠') throw new Error('人后面要跟“=”或“≠”');
      i++;
      return { k: op === '=' ? 'eq' : 'neq', a, b: term() };
    }
    return primary();
  }
  function primary() {
    const x = peek();
    if (x.t === '∀' || x.t === '∃') {
      i++;
      const v = eat('id').v;
      eat(':');
      if (eat('id').v !== 'Person') throw new Error('∀、∃ 只能说 Person');
      eat(',');
      bound.push(v);
      const b = expr();
      bound.pop();
      return { k: x.t === '∀' ? 'all' : 'ex', v, b };
    }
    if (x.t === '(') { i++; const e = expr(); eat(')'); return e; }
    if (x.t === 'id' && preds.has(x.v)) {
      i++;
      const w = eat('id');
      if (w.v !== 'w') throw new Error(`${x.v} 后面要先写 w`);
      return { k: 'atom', p: x.v, x: term() };
    }
    throw new Error(`看不懂“${x.v || x.t}”`);
  }
  const e = expr();
  if (i !== toks.length) throw new Error(`后面多出来“${toks[i].v || toks[i].t}”`);
  return e;
}

// 一种情况的 6 个开关：第 k 个（k = 第几件事 × 3 + 第几个人）是 (i >> (n-1-k)) & 1，和 src/levels-ai.mjs 的 worldBits、Lean 的 allW 一样
export function evalAt(e, L, i, env = {}) {
  const P = L.people.length, n = P * L.attrs.length;
  const pi = (t) => (t.k === 'ctor' ? L.people.findIndex((p) => p.id === t.v) : env[t.v]);
  switch (e.k) {
    case 'all': return L.people.every((_, k) => evalAt(e.b, L, i, { ...env, [e.v]: k }));
    case 'ex': return L.people.some((_, k) => evalAt(e.b, L, i, { ...env, [e.v]: k }));
    case 'not': return !evalAt(e.a, L, i, env);
    case 'and': return evalAt(e.a, L, i, env) && evalAt(e.b, L, i, env);
    case 'or': return evalAt(e.a, L, i, env) || evalAt(e.b, L, i, env);
    case 'imp': return !evalAt(e.a, L, i, env) || evalAt(e.b, L, i, env);
    case 'iff': return evalAt(e.a, L, i, env) === evalAt(e.b, L, i, env);
    case 'eq': return pi(e.a) === pi(e.b);
    case 'neq': return pi(e.a) !== pi(e.b);
    case 'atom': {
      const ai = L.attrs.findIndex((a) => a.lean === e.p);
      const k = ai * P + pi(e.x);
      return ((i >> (n - 1 - k)) & 1) === 1;
    }
    default: throw new Error('未知节点 ' + e.k);
  }
}
export const worldTotal = (L) => 2 ** (L.people.length * L.attrs.length);
export function tableOf(e, L) {
  let s = '';
  for (let i = 0; i < worldTotal(L); i++) s += evalAt(e, L, i) ? '1' : '0';
  return s;
}

// ---------- 念成大白话（给人核对用，不给玩家看） ----------
export function readLean(e, L, top = true) {
  const name = (t) => (t.k === 'ctor' ? L.people.find((p) => p.id === t.v).name : t.v);
  const attr = (p) => L.attrs.find((a) => a.lean === p);
  const wrap = (s, inner) => (inner ? `（${s}）` : s);
  switch (e.k) {
    case 'atom': return `${name(e.x)}「${attr(e.p).on}」`;
    case 'not':
      if (e.a.k === 'atom') return `${name(e.a.x)}「${attr(e.a.p).off}」`;
      if (e.a.k === 'eq') return `${name(e.a.a)} 不是 ${name(e.a.b)}`;
      return `并非${wrap(readLean(e.a, L, false), true)}`;
    case 'eq': return `${name(e.a)} 就是 ${name(e.b)}`;
    case 'neq': return `${name(e.a)} 不是 ${name(e.b)}`;
    case 'and': return wrap(`${readLean(e.a, L, false)} 并且 ${readLean(e.b, L, false)}`, !top);
    case 'or': return wrap(`${readLean(e.a, L, false)} 或者 ${readLean(e.b, L, false)}`, !top);
    case 'imp': return wrap(`如果 ${readLean(e.a, L, false)}，那么 ${readLean(e.b, L, false)}`, !top);
    case 'iff': return wrap(`${readLean(e.a, L, false)} 正好当 ${readLean(e.b, L, false)}`, !top);
    case 'all': return wrap(`每个人 ${e.v}：${readLean(e.b, L, true)}`, !top);
    case 'ex': return wrap(`有一个人 ${e.v}：${readLean(e.b, L, true)}`, !top);
    default: return '?';
  }
}

// ---------- 套路：场景对得上的情况，在换人、换两件事的先后、把“是/不是”反过来以后，挑字典序最小的写法 ----------
// 只管 3 个人 × 2 件事（64 种情况）的关
const PERMS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
export function skeleton(knownTable) {
  if (knownTable.length !== 64) return null;
  const worlds = [...knownTable].map((c, i) => (c === '1' ? i : -1)).filter((i) => i >= 0);
  const bitsOf = (i) => [...Array(6).keys()].map((k) => (i >> (5 - k)) & 1);
  const idxOf = (b) => b.reduce((s, x, k) => s + (x << (5 - k)), 0);
  let best = null;
  for (const perm of PERMS) for (const swap of [false, true]) for (const neg0 of [0, 1]) for (const neg1 of [0, 1]) {
    const mapped = worlds.map((i) => {
      const b = bitsOf(i), out = Array(6).fill(0);
      for (let a = 0; a < 2; a++) for (let p = 0; p < 3; p++) {
        const src = (swap ? 1 - a : a) * 3 + perm[p];
        out[a * 3 + p] = b[src] ^ (a === 0 ? neg0 : neg1);
      }
      return idxOf(out);
    }).sort((x, y) => x - y);
    const key = mapped.join(',');
    if (best === null || key < best) best = key;
  }
  return best;
}
