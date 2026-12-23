// 每日一题的“套路池”：程序先挑逻辑套路，AI 再给它编生活场景（2026-12-23 起的出题办法）。
//
// 一道题的逻辑只看“和场景对得上的情况”是哪些（3 人 × 2 个牌子共 64 种情况里的哪些）。换人、换牌子、
// 牌子正反对调（“买了”换成“没买”）以后一样的，就算同一个套路（logic.mjs 的 skeleton）：同一个套路只用一次，题就不会重样。
//
// 场景说的事用大白话里常见的几种说法拼（FORMS），2–4 件；拼出来的套路要能凑出一天：
// 至少 2 个“看着对”的漏洞（把场景看多了一处就成立，反例那一堆不一样），至少 1 句不是照抄场景的“没毛病”。
// 每个套路记下最顺口的一种写法（COST 加起来最小），给 AI 当提纲。
import { skeleton } from './logic.mjs';

export const ALL = (1n << 64n) - 1n;
const bit = (i, a, p) => (i >> (5 - (a * 3 + p))) & 1;
const tbl = (f) => { let t = 0n; for (let i = 0; i < 64; i++) if (f(i)) t |= 1n << BigInt(i); return t; };
export const ones = (t) => { let n = 0; while (t) { n += Number(t & 1n); t >>= 1n; } return n; };
export const tableStr = (t) => [...Array(64).keys()].map((i) => ((t >> BigInt(i)) & 1n ? '1' : '0')).join('');
export const fromStr = (s) => { let t = 0n; for (let i = 0; i < 64; i++) if (s[i] === '1') t |= 1n << BigInt(i); return t; };

// 牌子 [a, n]：a = 0 是 A、1 是 B；n = 1 表示“没 A”
const LIT = [[0, 0], [0, 1], [1, 0], [1, 1]];
const litName = ([a, n]) => (n ? '没' : '') + 'AB'[a];
const holds = ([a, n]) => (i, p) => bit(i, a, p) ^ n;
export const PEOPLE = ['甲', '乙', '丙'];
const cnt = (L, i) => [0, 1, 2].filter((p) => holds(L)(i, p)).length;

// Lean 写法：A、B 和三个人在写场景时才定，这里留成 {A}、{B}、{0}、{1}、{2}
const litLean = ([a, n], who) => (n ? '¬ ' : '') + '{' + 'AB'[a] + '} w ' + who;
const person = (p) => '.{' + p + '}';

// 说法越常见越好写成生活场景（数越小越顺）
export const COST = { 某人: 1, 如果就: 1, 人人: 1, 有人: 1, 正好一个: 1.5, 至少两个: 1.5, 有人既又: 1.5, 某人两样: 1.5, 某人至少一样: 2, 两人正好一个: 2, 当且仅当: 2.5, 某人如果就: 1 };

// 每种说法常见的“看多了”（玩家以为它说了、其实没说的意思）：较真的漏洞大多出在这里。
// mut 里每一条是 [陷阱名, 看多了以后多出来的意思]；漏洞句“看着对”= 把场景看多了一处以后它就成立。
const everyone = (L) => (i) => cnt(L, i) === 3;
const exactly = (L, k) => (i) => cnt(L, i) === k;
const othersNot = (L, x) => (i) => [0, 1, 2].every((p) => p === x || !holds(L)(i, p));
function forms() {
  const out = [];
  const add = (kind, general, name, f, lean, mut = []) => out.push({ kind, general, name, t: tbl(f), lean, mut: mut.map(([trap, g]) => ({ trap, t: tbl(g) })) });
  for (const L of LIT) add('人人', true, '人人' + litName(L), (i) => cnt(L, i) === 3, `∀ p : Person, ${litLean(L, 'p')}`);
  for (const L1 of LIT) for (const L2 of LIT) if (L1[0] !== L2[0]) {
    add('如果就', true, '谁' + litName(L1) + '谁就' + litName(L2), (i) => [0, 1, 2].every((p) => !holds(L1)(i, p) || holds(L2)(i, p)), `∀ p : Person, ${litLean(L1, 'p')} → ${litLean(L2, 'p')}`,
      [['把“谁' + litName(L1) + '谁就' + litName(L2) + '”倒过来也当真', (i) => [0, 1, 2].every((p) => !holds(L2)(i, p) || holds(L1)(i, p))]]);
    out[out.length - 1].ante = tbl((i) => cnt(L1, i) >= 1); // 规矩管得着的人（“谁 A”的 A）得可能有，不然这条规矩说了等于没说
    add('有人既又', true, '有人' + litName(L1) + '又' + litName(L2), (i) => [0, 1, 2].some((p) => holds(L1)(i, p) && holds(L2)(i, p)), `∃ p : Person, ${litLean(L1, 'p')} ∧ ${litLean(L2, 'p')}`,
      [['把“有人' + litName(L1) + '又' + litName(L2) + '”当成“' + litName(L1) + '的都' + litName(L2) + '”', (i) => [0, 1, 2].every((p) => !holds(L1)(i, p) || holds(L2)(i, p))]]);
    add('当且仅当', true, litName(L1) + '的就是' + litName(L2) + '的', (i) => [0, 1, 2].every((p) => holds(L1)(i, p) === holds(L2)(i, p)), `∀ p : Person, (${litLean(L1, 'p')}) ↔ (${litLean(L2, 'p')})`);
  }
  for (const L of LIT) {
    add('有人', true, '有人' + litName(L), (i) => cnt(L, i) >= 1, `∃ p : Person, ${litLean(L, 'p')}`,
      [['把“有人' + litName(L) + '”当成“人人' + litName(L) + '”', everyone(L)], ['把“有人' + litName(L) + '”当成“只有一个人' + litName(L) + '”', exactly(L, 1)]]);
    add('正好一个', true, '正好一人' + litName(L), (i) => cnt(L, i) === 1, `∃ p : Person, ${litLean(L, 'p')} ∧ ∀ q : Person, ${litLean(L, 'q')} → q = p`);
    add('至少两个', true, '至少两人' + litName(L), (i) => cnt(L, i) >= 2, `∃ p : Person, ∃ q : Person, p ≠ q ∧ ${litLean(L, 'p')} ∧ ${litLean(L, 'q')}`,
      [['把“至少两人' + litName(L) + '”当成“正好两人' + litName(L) + '”', exactly(L, 2)]]);
  }
  for (let p = 0; p < 3; p++) {
    for (const L of LIT) add('某人', false, PEOPLE[p] + litName(L), (i) => holds(L)(i, p), litLean(L, person(p)),
      [['以为只有' + PEOPLE[p] + litName(L) + '（没说的就当没有）', othersNot(L, p)]]);
    for (const L1 of LIT) for (const L2 of LIT) if (L1[0] === 0 && L2[0] === 1) {
      add('某人两样', false, PEOPLE[p] + litName(L1) + '又' + litName(L2), (i) => holds(L1)(i, p) && holds(L2)(i, p), `${litLean(L1, person(p))} ∧ ${litLean(L2, person(p))}`,
        [['以为只有' + PEOPLE[p] + litName(L1) + '（没说的就当没有）', othersNot(L1, p)], ['以为只有' + PEOPLE[p] + litName(L2) + '（没说的就当没有）', othersNot(L2, p)]]);
      add('某人至少一样', false, PEOPLE[p] + litName(L1) + '或' + litName(L2), (i) => holds(L1)(i, p) || holds(L2)(i, p), `${litLean(L1, person(p))} ∨ ${litLean(L2, person(p))}`,
        [['把“' + PEOPLE[p] + litName(L1) + '或' + litName(L2) + '”当成只有一样', (i) => !(holds(L1)(i, p) && holds(L2)(i, p))]]);
    }
  }
  for (const [x, y] of [[0, 1], [0, 2], [1, 2]]) for (const a of [0, 1]) {
    const A = [a, 0];
    add('两人正好一个', false, PEOPLE[x] + PEOPLE[y] + '正好一人' + 'AB'[a], (i) => bit(i, a, x) !== bit(i, a, y),
      `(${litLean(A, person(x))} ∧ ${litLean([a, 1], person(y))}) ∨ (${litLean([a, 1], person(x))} ∧ ${litLean(A, person(y))})`);
  }
  // 一样的表只留一条（比如“谁 A 谁就 B”和“谁没 B 谁就没 A”）：留最顺口的
  const seen = new Map();
  for (const F of out) { const o = seen.get(F.t); if (!o || COST[F.kind] < COST[o.kind]) seen.set(F.t, F); }
  return [...seen.values()].filter((F) => F.t !== ALL && F.t !== 0n);
}
export const FORMS = forms();

// 较真能说的结论：同一套说法，再加“某人要是 A，就 B”这种把规矩用到一个人身上的
export const CLAIM_FORMS = (() => {
  const C = [...FORMS];
  for (let p = 0; p < 3; p++) for (const L1 of LIT) for (const L2 of LIT) if (L1[0] !== L2[0]) {
    const t = tbl((i) => !holds(L1)(i, p) || holds(L2)(i, p));
    if (!C.some((x) => x.t === t)) C.push({ kind: '某人如果就', general: false, name: PEOPLE[p] + '要是' + litName(L1) + '就' + litName(L2), t, lean: `${litLean(L1, person(p))} → ${litLean(L2, person(p))}` });
  }
  return C;
})();

// 一个套路（场景对得上的情况 K，场景说的事 facts）下，较真能说的每句话是漏洞还是没毛病
// 漏洞句带 traps：把场景看多了哪一处它就“成立”了（没有 traps 的漏洞句不像真的，一般不用）
export function claimsFor(K, facts) {
  const holes = [], oks = [];
  const muts = facts.flatMap((F) => (F.mut || []).map((m) => ({ trap: m.trap, K2: K & m.t }))).filter((m) => m.K2 !== 0n && m.K2 !== K);
  for (const C of CLAIM_FORMS) {
    const inK = C.t & K;
    if (inK !== 0n && inK !== K) holes.push({ ...C, counters: ones(K & ~C.t), cset: K & ~C.t, traps: muts.filter((m) => (m.K2 & ~C.t) === 0n).map((m) => m.trap) });
    else if (inK === K && C.t !== ALL && !facts.some((F) => F.t === C.t)) {
      oks.push({ ...C, deep: facts.every((F) => (F.t & ~C.t) !== 0n) }); // deep：要把两件事合起来才看得出
    }
  }
  const tempting = holes.filter((h) => h.traps.length);
  return { holes, oks, distinctHoles: new Set(holes.map((h) => h.cset)).size, tempting: new Set(tempting.map((h) => h.cset)).size,
    trapKinds: new Set(tempting.flatMap((h) => h.traps)).size };
}

// 拼出所有能用的套路：Map(套路 → 最顺口的写法)
export function buildPool({ minKnown = 3, maxKnown = 24, maxFacts = 4 } = {}) {
  const U = FORMS, n = U.length, SK = new Map(), best = new Map();
  const consider = (idx) => {
    const facts = idx.map((k) => U[k]);
    if (!facts.some((F) => F.general)) return;
    let K = ALL;
    for (const F of facts) K &= F.t;
    const size = ones(K);
    if (size < minKnown || size > maxKnown) return;
    if (facts.some((F) => F.ante !== undefined && (F.ante & K) === 0n)) return; // “谁 A 谁就 B”，可场景里根本不会有人 A
    for (let j = 0; j < facts.length; j++) { // 每件事都得有用：拿掉哪一件，对得上的情况都会变多
      let K2 = ALL;
      for (let k = 0; k < facts.length; k++) if (k !== j) K2 &= facts[k].t;
      if (K2 === K) return;
    }
    const { oks, tempting, trapKinds } = claimsFor(K, facts);
    if (tempting < 2 || oks.length < 1) return;
    const ks = tableStr(K);
    let key = SK.get(ks);
    if (key === undefined) { key = skeleton(ks); SK.set(ks, key); }
    const cost = facts.reduce((s, F) => s + COST[F.kind], 0);
    const old = best.get(key);
    if (!old || cost < old.cost) best.set(key, { key, K, size, cost, holes: tempting, trapKinds, ok: oks.length, deepOk: oks.filter((o) => o.deep).length, facts, kinds: [...new Set(facts.map((F) => F.kind))].sort() });
  };
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    consider([a, b]);
    if (maxFacts < 3) continue;
    for (let c = b + 1; c < n; c++) {
      consider([a, b, c]);
      if (maxFacts < 4) continue;
      for (let d = c + 1; d < n; d++) consider([a, b, c, d]);
    }
  }
  return best;
}
