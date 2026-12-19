// 找反例（mode: 'claims'，src/levels-refute.mjs 的三关）：较真说话，玩家摆反例。
// 网页上玩家摆的每种情况对不对，靠打包时（build/build-refute.mjs）在这里用 Lean 算好的东西：
//   - 表：场景的每件事、Known（场景说的全都对得上）、较真的每句话，在每种情况下成不成立（#eval table，一串 0/1）；
//   - 定理：没漏洞的话一条 ∀ w : W, Known w → Ck w；有漏洞的话，每一种反例 w 各一条 Known w ∧ ¬ Ck w。都用 decide 查过。
// 所以玩家在网页上不管摆出哪一种反例，它对应的定理打包时都已经查过了；网页只是查表。
import { leanPrelude, leanEnd, worldCount, worldBits, worldLean, worldWords } from '../../src/levels-ai.mjs';
import { pass1Source, parsePass1, commentSafe } from './judge.mjs';
import { runLean, isBad } from './lean.mjs';

// 条件开得少的情况（最普通的）优先，再挑前面的
const pop = (L, i) => worldBits(L, i).filter(Boolean).length;
export const simplest = (L, xs) => [...xs].sort((a, b) => pop(L, a) - pop(L, b) || a - b)[0];

export const claimDef = (c, name = 'Claim') => `abbrev ${name} (w : W) : Prop := ${c.lean}`;

// 给玩家看的 Lean（抓到漏洞、认出没毛病时）。和下面 computeClaims 查过的定理是同一条，只是换了名字。
// 网页（src/ai/page.js 的 claimLean）照同样的样子现写，test/refute-check.mjs 核对两边一样
export function claimLean(L, c, i) {
  const head = [`-- 较真说：${commentSafe(c.reading, 60)}`, claimDef(c), '-- Known w：场景说的事在 w 这种情况下都成立'];
  if (i == null) {
    return [...head,
      '-- 和场景对得上的每一种情况下，较真这句都成立',
      'theorem no_hole : ∀ w : W, Known w → Claim w := by decide',
    ].join('\n');
  }
  const names = L.people.map((p) => p.name).join('、');
  return [...head,
    `-- 你摆的情况：${commentSafe(worldWords(L, i), 120)}`,
    `-- ⟨⟩ 里依次是${L.attrs.map((a, k) => (k ? `再是三人${a.ask}` : `${names}${a.ask}`)).join('，')}（true 是，false 不是）`,
    `def yours : W := ${worldLean(L, i)}`,
    '-- 场景说的都对得上，较真这句却不成立',
    'theorem caught : Known yours ∧ ¬ Claim yours := by decide',
  ].join('\n');
}

export async function computeClaims(L) {
  const N = worldCount(L);
  const all = [...Array(N).keys()];
  const stmts = L.claims.map((c) => ({ said: c.reading, lean: c.lean }));
  const { src, map } = pass1Source(L, stmts);
  const run1 = await runLean(src);
  const { T, broken } = parsePass1(L, stmts, run1, map);
  const bad = Object.entries(broken);
  if (bad.length) throw new Error(`较真的话 Lean 不认：${bad.map(([k, m]) => `${L.claims[k].id}：${m}`).join(' / ')}`);
  const on = (t, i) => t[i] === '1';
  const known = all.map((i) => (L.facts.every((f) => on(T.F[f.id], i)) ? '1' : '0')).join('');
  const knownWorlds = all.filter((i) => known[i] === '1');
  if (!knownWorlds.length) throw new Error('场景说的事自相矛盾，一种情况都对不上');

  // 每句话：有没有漏洞、开头摆哪种情况（和场景对得上、较真的话又成立的，最普通的那种）、提示时给哪个反例
  const claims = L.claims.map((c, k) => {
    const holds = T.S[k];
    const counters = knownWorlds.filter((i) => !on(holds, i));
    const fine = knownWorlds.filter((i) => on(holds, i));
    if (!fine.length) throw new Error(`较真的“${c.reading}”在场景里怎么都不成立，换一句`);
    if (!counters.length && !c.ok) throw new Error(`较真的“${c.reading}”没漏洞，要写 ok（玩家认出来时较真说的话）`);
    if (counters.length && !c.caught) throw new Error(`较真的“${c.reading}”有漏洞，要写 caught（被抓到时较真说的话）`);
    return { c, k, holds, counters, valid: !counters.length, start: simplest(L, fine), example: counters.length ? simplest(L, counters) : null };
  });

  // 定理：没漏洞的一条 ∀；有漏洞的每个反例一条
  let s = leanPrelude(L) + '\n-- 较真说的话\n';
  s += claims.map(({ c, k }) => `/-- 较真说：${commentSafe(c.reading)} -/\n${claimDef(c, `C${k + 1}`)}`).join('\n') + '\n\n';
  const used = new Set(claims.flatMap((x) => x.counters));
  for (const i of [...used].sort((a, b) => a - b)) s += `def w${i} : W := ${worldLean(L, i)}\n`;
  let theorems = 0;
  for (const { k, valid, counters } of claims) {
    if (valid) { s += `theorem c${k + 1}_ok : ∀ w : W, Known w → C${k + 1} w := by decide\n`; theorems++; }
    for (const i of counters) { s += `theorem c${k + 1}_w${i} : Known w${i} ∧ ¬ C${k + 1} w${i} := by decide\n`; theorems++; }
  }
  s += leanEnd(L);
  const run2 = await runLean(s);
  const errs = run2.messages.filter(isBad);
  if (!run2.ok || errs.length || run2.timedOut) {
    throw new Error(`Lean 复查没通过：${errs.map((m) => `第 ${m.line} 行 ${m.text}`).join(' / ').slice(0, 400) || '超时'}`);
  }
  return {
    worlds: N,
    known,
    facts: L.facts.map((f) => ({ id: f.id, text: f.text, table: T.F[f.id] })),
    claims: claims.map(({ c, holds, valid, start, example, counters }) => ({
      id: c.id, say: c.say, reading: c.reading, lean: c.lean, caught: c.caught || '', ok: c.ok || '',
      holds, valid, start, example, counters: counters.length,
      leanOk: valid ? claimLean(L, c) : '',
    })),
    theorems,
    leanMs: run1.ms + run2.ms,
    leanSource: s,
  };
}
