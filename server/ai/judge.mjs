// AI 关的判定：把玩家的话（AI 翻成的 Lean 命题）放进 Lean，算出每句话在每种情况下成不成立（第一遍），
// 照规则判出结果，再把判定用到的每件事写成定理，用 Lean 的 decide 检查（第二遍）。说服了时，另外检查较真照玩家思路写的证明。
//
// 规则（src/levels-ai.mjs 开头也写了）：
//   理由（premise）按原文顺序一条条看：场景里没这回事 → outside；和场景说的矛盾 → false；场景没说、可能不成立 → unsure；
//     场景说的推得出来，可不是哪一件事单独就推得出来 → derived（它自己就推得出结论时是 circular）。
//   步骤（step，“所以……”）按顺序看：和场景矛盾 → stepfalse；全部理由加上前面的步骤推不出它 → gap（它就是结论时算 short）。
//   最后：全部理由和步骤推不出结论 → short；推得出 → pass。
//   有一句较真翻不成 Lean（重翻一次也不行）→ confused（较真没看懂这句）。
// 反例挑哪种情况：先挑和场景说的事冲突最少的（最好只缺一件，较真就能说“你没说……”），缺的事按关卡的 teach 顺序挑，再挑开关少的。
import { leanPrelude, leanEnd, worldCount, worldLean } from '../../src/levels-ai.mjs';
import { unsafeLean, vocabOf, isBad } from './lean.mjs';

// 一次最多翻几句。原来是 10：2026-12-19 第 29 关一段完整的推理要 13 句，较真就把“也就是……”那几句省掉了，
// 对的推理被判成“这一步推不出来”。玩家最多写 200 字，16 句够用。claude.mjs 的提示词里也用这个数。
export const MAX_STMTS = 16;

// ---------- 检查 AI 翻出来的句子 ----------
// 去掉空白和标点，用来核对 said 是不是玩家原话里的
const norm = (s) => String(s || '').toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '');
function lcs(a, b) {
  const m = a.length, n = b.length;
  if (!m || !n) return 0;
  let prev = new Array(n + 1).fill(0);
  for (let i = 1; i <= m; i++) {
    const cur = new Array(n + 1).fill(0);
    for (let j = 1; j <= n; j++) cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    prev = cur;
  }
  return prev[n];
}
// said 得是玩家原话里的一段（允许个别字抄得不一样）
export function saidInText(said, text) {
  const a = norm(said), b = norm(text);
  if (!a) return false;
  if (b.includes(a)) return true;
  return lcs([...a], [...b]) >= Math.ceil([...a].length * 0.8);
}
// Lean 注释里放玩家的话：去掉换行和控制字符，拆开注释记号，截短
export const commentSafe = (s, max = 40) => {
  // 玩家的话会放进 Lean 的注释里：去掉换行，拆开 /- 和 -/（不然能提前结束注释，把后面的字当成 Lean 代码）
  const t = String(s || '').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ').replace(/\/-/g, '/ -').replace(/-\//g, '- /').replace(/\s+/g, ' ').trim();
  return [...t].length > max ? [...t].slice(0, max - 1).join('') + '…' : t;
};

// 整理 AI 给的句子：去掉不是玩家说过的，检查 Lean 写法安不安全。返回 { stmts, dropped, unsafe }
export function cleanStatements(L, text, raw) {
  const vocab = vocabOf(L);
  const stmts = [], dropped = [], unsafe = [];
  for (const s of (Array.isArray(raw) ? raw : []).slice(0, MAX_STMTS)) {
    if (!s || typeof s !== 'object') continue;
    const st = {
      said: commentSafe(s.said, 80),
      role: s.role === 'step' ? 'step' : 'premise',
      reading: commentSafe(s.reading, 80),
      outside: !!s.outside,
      outsideReply: commentSafe(s.outside_reply || s.outsideReply || '', 60),
      lean: typeof s.lean === 'string' ? s.lean.trim() : '',
    };
    if (!saidInText(st.said, text)) { dropped.push(st); continue; }
    if (!st.outside) {
      const why = unsafeLean(st.lean, 'prop', vocab);
      if (why) { unsafe.push({ ...st, why }); st.broken = `Lean 写法不能用：${why}`; }
    }
    stmts.push(st);
  }
  return { stmts, dropped, unsafe };
}

// ---------- 第一遍：每句话在每种情况下成不成立 ----------
export function pass1Source(L, stmts) {
  const lines = leanPrelude(L).split('\n');
  const map = { stmt: [], eval: {}, preludeEnd: lines.length };
  lines.push('-- 玩家的话（较真翻成的命题）');
  stmts.forEach((s, k) => {
    if (s.outside || s.broken || !s.lean) { map.stmt[k] = null; return; }
    const from = lines.length + 1;
    lines.push(`abbrev S${k + 1} (w : W) : Prop := ${s.lean}`);
    lines.push(`#eval table (fun w => decide (S${k + 1} w))`);
    map.stmt[k] = [from, lines.length];
    map.eval[lines.length] = `S${k}`;
  });
  for (const f of L.facts) { lines.push(`#eval table (fun w => decide (${f.id} w))`); map.eval[lines.length] = f.id; }
  lines.push('#eval table (fun w => decide (Concl w))');
  map.eval[lines.length] = 'C';
  lines.push(leanEnd(L));
  return { src: lines.join('\n'), map };
}

// 读第一遍的结果：每句话一串 0/1（第 i 位是第 i 种情况），哪几句 Lean 不认
export function parsePass1(L, stmts, run, map) {
  const N = worldCount(L);
  const T = { S: stmts.map(() => null), F: {}, C: null };
  const broken = {};
  for (const m of run.messages) {
    const k = map.stmt.findIndex((r) => r && m.line >= r[0] && m.line <= r[1]);
    if (isBad(m)) {
      if (k > -1) { broken[k] = broken[k] || m.text; continue; }
      throw new Error(`Lean 在关卡定义里报错（第 ${m.line} 行）：${m.text}`);
    }
    const label = map.eval[m.line];
    if (!label || m.severity !== 'information') continue;
    const t = m.text.replace(/"/g, '').trim();
    if (t.length !== N || /[^01]/.test(t)) throw new Error(`Lean 算出来的表不对：${label} = ${t.slice(0, 80)}`);
    if (label === 'C') T.C = t; else if (label[0] === 'S') T.S[Number(label.slice(1))] = t; else T.F[label] = t;
  }
  if (run.timedOut) throw new Error('Lean 算得太久了');
  if (!T.C || L.facts.some((f) => !T.F[f.id])) throw new Error('Lean 没算出场景的表');
  stmts.forEach((s, k) => { if (!s.outside && !s.broken && !T.S[k] && !broken[k]) broken[k] = 'Lean 没算出这句'; });
  return { T, broken };
}

// ---------- 判定 ----------
export function judge(L, stmts, T) {
  const N = worldCount(L);
  const all = [...Array(N).keys()];
  const on = (t, i) => t[i] === '1';
  const S = (k, i) => on(T.S[k], i);
  const known = (i) => L.facts.every((f) => on(T.F[f.id], i));
  const viol = (i) => L.facts.filter((f) => !on(T.F[f.id], i)).map((f) => f.id);
  const pop = (i) => i.toString(2).split('').filter((c) => c === '1').length;
  const teachRank = (id) => { const r = (L.teach || []).indexOf(id); return r < 0 ? 99 : r; };
  const firstMissing = (i) => viol(i).sort((a, b) => teachRank(a) - teachRank(b))[0] || null;
  // 挑一种情况：冲突少的、缺的事排在前面的、开关少的；再一样就挑前面的人开关开着的（先说小明再说小红）
  const pick = (cands) => [...cands].sort((a, b) => viol(a).length - viol(b).length
    || teachRank(firstMissing(a)) - teachRank(firstMissing(b)) || pop(a) - pop(b) || b - a)[0];
  const holdsAt = (i) => ({ stmts: stmts.map((s, k) => (T.S[k] ? S(k, i) : null)), concl: on(T.C, i) });

  const prem = stmts.map((_, k) => k).filter((k) => stmts[k].role === 'premise');
  const steps = stmts.map((_, k) => k).filter((k) => stmts[k].role === 'step');
  const status = stmts.map(() => null); // 每句：ok / 有问题的种类 / 没看到
  const fromFact = stmts.map(() => null);
  const certs = []; // 要用 decide 检查的定理：{ name, stmt }
  const worlds = {}; // 定理里用到的情况
  const W = (i) => { worlds[`w${i}`] = i; return `w${i}`; };
  const out = (kind, extra = {}) => ({ kind, status, fromFact, certs, worlds, ...extra });

  if (!stmts.length) return out('nothing');
  // 理由
  for (const k of prem) {
    const s = stmts[k];
    if (s.outside) { status[k] = 'outside'; return out('outside', { at: k }); }
    if (!T.S[k]) { status[k] = 'confused'; return out('confused', { at: k }); }
    const kw = all.filter(known);
    const failK = kw.filter((i) => !S(k, i));
    if (failK.length === kw.length) {
      const w = pick(failK);
      status[k] = 'false';
      certs.push({ name: `p${k + 1}_false`, stmt: `∀ w : W, Known w → ¬ S${k + 1} w` }, { name: `p${k + 1}_ex`, stmt: `Known ${W(w)} ∧ ¬ S${k + 1} ${W(w)}` });
      return out('false', { at: k, world: w, holds: holdsAt(w) });
    }
    if (failK.length) {
      const w = pick(failK);
      const hold = pick(kw.filter((i) => S(k, i)));
      status[k] = 'unsure';
      certs.push({ name: `p${k + 1}_fail`, stmt: `Known ${W(w)} ∧ ¬ S${k + 1} ${W(w)}` }, { name: `p${k + 1}_hold`, stmt: `Known ${W(hold)} ∧ S${k + 1} ${W(hold)}` });
      return out('unsure', { at: k, world: w, holds: holdsAt(w) });
    }
    const facts = L.facts.filter((f) => all.every((i) => !on(T.F[f.id], i) || S(k, i))).map((f) => f.id);
    if (!facts.length) {
      certs.push({ name: `p${k + 1}_known`, stmt: `∀ w : W, Known w → S${k + 1} w` });
      for (const f of L.facts) certs.push({ name: `p${k + 1}_not_${f.id}`, stmt: `¬ (∀ w : W, ${f.id} w → S${k + 1} w)` });
      if (all.every((i) => !S(k, i) || on(T.C, i))) {
        status[k] = 'circular';
        certs.push({ name: `p${k + 1}_concl`, stmt: `∀ w : W, S${k + 1} w → Concl w` });
        return out('circular', { at: k });
      }
      status[k] = 'derived';
      return out('derived', { at: k });
    }
    status[k] = 'ok';
    fromFact[k] = facts[0];
    certs.push({ name: `p${k + 1}_ok`, stmt: `∀ w : W, ${facts[0]} w → S${k + 1} w` });
  }
  if (!prem.length) return out('noreason');
  // 步骤
  const before = [...prem];
  for (const k of steps) {
    const s = stmts[k];
    if (s.outside) { status[k] = 'outside'; return out('outside', { at: k }); }
    if (!T.S[k]) { status[k] = 'confused'; return out('confused', { at: k }); }
    const isConcl = all.every((i) => S(k, i) === on(T.C, i));
    const kwFail = all.filter((i) => known(i) && !S(k, i));
    if (kwFail.length && !isConcl) {
      const w = pick(kwFail);
      status[k] = 'stepfalse';
      certs.push({ name: `s${k + 1}_false`, stmt: `Known ${W(w)} ∧ ¬ S${k + 1} ${W(w)}` });
      return out('stepfalse', { at: k, world: w, holds: holdsAt(w) });
    }
    const cands = all.filter((i) => before.every((j) => S(j, i)) && !S(k, i));
    const hyp = (x) => before.map((j) => `S${j + 1} ${x}`);
    if (cands.length) {
      const w = pick(cands);
      status[k] = isConcl ? 'short' : 'gap';
      certs.push({ name: `s${k + 1}_gap`, stmt: `(${hyp(W(w)).join(' ∧ ')}) ∧ ¬ S${k + 1} ${W(w)}` });
      return out(isConcl ? 'short' : 'gap', { at: k, world: w, missing: firstMissing(w), holds: holdsAt(w) });
    }
    status[k] = 'ok';
    certs.push({ name: `s${k + 1}_ok`, stmt: `∀ w : W, ${hyp('w').join(' → ')} → S${k + 1} w` });
    before.push(k);
  }
  // 最后：推得出结论吗
  const cands = all.filter((i) => before.every((j) => S(j, i)) && !on(T.C, i));
  if (cands.length) {
    const w = pick(cands);
    certs.push({ name: 'short', stmt: `(${before.map((j) => `S${j + 1} ${W(w)}`).join(' ∧ ')}) ∧ ¬ Concl ${W(w)}` });
    return out('short', { world: w, missing: firstMissing(w), holds: holdsAt(w) });
  }
  certs.push({ name: 'enough', stmt: `∀ w : W, ${prem.map((j) => `S${j + 1} w`).join(' → ')} → Concl w` });
  return out('pass');
}

// ---------- 第二遍：把判定用到的每件事写成定理，用 decide 检查 ----------
function stmtDefs(stmts) {
  return stmts.map((s, k) => (s.outside || s.broken || !s.lean ? null : `/-- 你说：${commentSafe(s.said)} -/\nabbrev S${k + 1} (w : W) : Prop := ${s.lean}`)).filter(Boolean).join('\n');
}
export function certSource(L, stmts, v) {
  let s = leanPrelude(L) + '\n-- 玩家的话（较真翻成的命题）\n' + stmtDefs(stmts) + '\n\n';
  for (const [name, i] of Object.entries(v.worlds)) s += `def ${name} : W := ${worldLean(L, i)}\n`;
  for (const c of v.certs) s += `theorem ${c.name} : ${c.stmt} := by decide\n`;
  return s + leanEnd(L);
}

// ---------- 说服了：较真照玩家的思路写的证明 ----------
// 给 AI 看的证明框架：理由是假设 h1…，步骤是 have s1…，AI 只填每一步和最后一步的策略
export function proofPlan(L, stmts) {
  const prem = stmts.map((s, k) => ({ ...s, k })).filter((s) => s.role === 'premise');
  const steps = stmts.map((s, k) => ({ ...s, k })).filter((s) => s.role === 'step');
  return {
    hyps: prem.map((s, n) => ({ name: `h${n + 1}`, lean: s.lean, said: s.said })),
    steps: steps.map((s, n) => ({ name: `s${n + 1}`, lean: s.lean, said: s.said })),
    goal: L.concl.lean,
  };
}
const indent = (code, n) => code.split('\n').map((l) => ' '.repeat(n) + l.replace(/\s+$/, '')).join('\n');
// 拼出证明。tactics：{ steps: [每一步的策略], final: 最后的策略 }；没有 tactics 就写成 decide（一种种情况查一遍）
export function proofText(L, stmts, tactics) {
  const plan = proofPlan(L, stmts);
  if (!tactics) {
    return [
      `/-- 较真把 ${worldCount(L)} 种情况一种种查了一遍 -/`,
      'theorem persuade : ∀ w : W,',
      ...plan.hyps.flatMap((h) => [`    -- 你说：${commentSafe(h.said)}`, `    (${h.lean}) →`]),
      `    ${plan.goal} := by`,
      '  decide',
    ].join('\n');
  }
  const lines = ['/-- 较真照你的话写的证明 -/', 'theorem persuade (w : W)'];
  for (const h of plan.hyps) lines.push(`    -- 你说：${commentSafe(h.said)}`, `    (${h.name} : ${h.lean})`);
  lines.push(`    : ${plan.goal} := by`);
  plan.steps.forEach((st, n) => {
    lines.push(`  -- 你说：${commentSafe(st.said)}`, `  have ${st.name} : ${st.lean} := by`, indent(tactics.steps[n], 4));
  });
  lines.push(`  -- 所以：${commentSafe(L.concl.text)}`, indent(tactics.final, 2));
  return lines.join('\n');
}
// 检查 AI 写的策略安不安全；返回不安全的原因或 null
export function unsafeTactics(L, stmts, tactics) {
  const plan = proofPlan(L, stmts);
  if (!tactics || !Array.isArray(tactics.steps) || typeof tactics.final !== 'string') return '证明的样子不对';
  if (tactics.steps.length !== plan.steps.length) return `步骤数不对：要 ${plan.steps.length} 步，写了 ${tactics.steps.length} 步`;
  const vocab = vocabOf(L, [...plan.hyps.map((h) => h.name), ...plan.steps.map((s) => s.name)]);
  for (const t of [...tactics.steps, tactics.final]) {
    const why = unsafeLean(String(t).replace(/--[^\n]*/g, ''), 'tactic', vocab);
    if (why) return why;
  }
  return null;
}
export function proofSource(L, text) {
  return `${leanPrelude(L)}\n${text}\n\n${leanEnd(L)}#print axioms ${'Jiaozhen.AI.' + L.id}.persuade\n`;
}
// 证明检查通过了吗：没有错误和警告，只用了 Lean 的标准公理
export function proofOk(run) {
  if (!run.ok) return false;
  const ax = run.messages.find((m) => /persuade/.test(m.text) && /axioms/.test(m.text));
  if (!ax) return false;
  if (/does not depend on any axioms/.test(ax.text)) return true;
  const m = /depends on axioms: \[(.*)\]/s.exec(ax.text);
  if (!m) return false;
  const allowed = new Set(['propext', 'Classical.choice', 'Quot.sound']);
  return m[1].split(',').map((x) => x.trim()).filter(Boolean).every((a) => allowed.has(a));
}
// 给 AI 改证明时看的错误（只要证明那几行的）
export function proofErrors(run, text, L) {
  const start = leanPrelude(L).split('\n').length + 1;
  return run.messages.filter(isBad)
    .map((m) => `第 ${Math.max(1, m.line - start + 1)} 行：${m.text}`).join('\n').slice(0, 3000);
}
