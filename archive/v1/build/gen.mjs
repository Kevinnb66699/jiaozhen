// 生成 Lean 文件、运行 Lean，得到全部判定；再核对网页里的 JS 求值器与 Lean 在所有世界上完全一致。
// 用法：LEAN=/path/to/lean node build/gen.mjs [输出目录，默认 lean/]
import {
  LEVELS, NAMES, allChoices, choiceObj, keyOf, evalF, leanCompiled, leanPretty,
  explainChoice, explainAi, sentencePlain,
} from '../src/levels.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const LEAN = process.env.LEAN || '/nix/store/y4gc7as7p7p161wsiq8r33zclw43nff8-lean4-4.35.0/bin/lean';
const OUT = process.argv[2] || new URL('../lean/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const popcount = (w) => { let c = 0; while (w) { c += w & 1; w >>= 1; } return c; };

function propsOf(L) {
  const props = [{ name: 'intent', ast: L.intent }];
  if (L.mode === 'build') {
    allChoices(L).forEach((idx, n) => props.push({ name: `c${n}`, key: keyOf(idx), idx, ast: L.build(choiceObj(L, idx)) }));
  } else {
    props.push({ name: 'ai', ast: L.ai });
  }
  return props;
}

const HEADER = `/-
  《较真》试玩原型的全部判定。由 build/gen.mjs 生成，请勿手改。
  每个小世界用一个自然数 w 编码，每个事实占一位（位的含义见 src/levels.mjs 里各关的 atoms）。
  intent 是原话的意思，c0、c1…是玩家能拼出的每一种写法，ai 是“找茬”关里较真写错的那句。
  只用 Lean 核心库，不需要 Mathlib。
-/
set_option maxRecDepth 1000000

def table (n : Nat) (p : Nat → Prop) [DecidablePred p] : String :=
  (List.range n).foldl (fun s w => s.push (if decide (p w) then '1' else '0')) ""
`;

function defsOf(L, props) {
  let s = `\nnamespace ${L.id}\n`;
  for (const [p, a] of Object.entries(L.atoms)) {
    s += a.arity === 1
      ? `def ${p} (w : Nat) (x : Fin 3) : Bool := w.testBit (${a.base} + x.val)\n`
      : `def ${p} (w : Nat) (x y : Fin 3) : Bool := w.testBit (${a.base} + x.val * 3 + y.val)\n`;
  }
  for (const pr of props) {
    s += `-- ${leanPretty(pr.ast)}\n`;
    s += `def ${pr.name} (w : Nat) : Prop := ${leanCompiled(pr.ast)}\n`;
    s += `instance dec_${pr.name} : DecidablePred ${pr.name} := fun w => by unfold ${pr.name}; infer_instance\n`;
  }
  return s + `end ${L.id}\n`;
}
const evalsOf = (L, props) =>
  props.map((pr) => `#eval IO.println s!"T ${L.id} ${pr.name} {table ${L.worlds} ${L.id}.${pr.name}}"`).join('\n') + '\n';

function runLean(file) {
  const t0 = Date.now();
  try {
    const out = execFileSync(LEAN, [file], { encoding: 'utf8', maxBuffer: 64 << 20 });
    return { out, ms: Date.now() - t0 };
  } catch (e) {
    console.error(e.stdout || '', e.stderr || '');
    throw new Error('Lean 运行失败：' + file);
  }
}
function parseTables(out) {
  const t = {};
  for (const line of out.split('\n')) {
    const m = line.match(/^T (\w+) (\w+) ([01]+)$/);
    if (m) (t[m[1]] ??= {})[m[2]] = m[3];
  }
  return t;
}

// ---------- 第一步：算出所有真值表 ----------
const all = LEVELS.map((L) => ({ L, props: propsOf(L) }));
let body = HEADER;
for (const { L, props } of all) body += defsOf(L, props);
let evals = '\n/-! ## 真值表：第 w 个字符是 1 表示这句话在世界 w 里成立 -/\n';
for (const { L, props } of all) evals += evalsOf(L, props);
const phase1 = join(tmpdir(), 'jiaozhen-phase1.lean');
writeFileSync(phase1, body + evals);
const p1 = runLean(phase1);
const tables = parseTables(p1.out);
console.log(`第一步：Lean 算真值表用时 ${p1.ms} ms`);

// ---------- 第二步：JS 求值器逐个世界核对 ----------
let comparisons = 0;
let mismatches = 0;
for (const { L, props } of all) {
  for (const pr of props) {
    const tbl = tables[L.id]?.[pr.name];
    if (!tbl || tbl.length !== L.worlds) throw new Error(`缺少真值表 ${L.id}.${pr.name}`);
    for (let w = 0; w < L.worlds; w++) {
      comparisons++;
      if ((evalF(pr.ast, w, L.atoms) ? '1' : '0') !== tbl[w]) {
        mismatches++;
        if (mismatches < 10) console.error(`不一致：${L.id}.${pr.name} 世界 ${w}`);
      }
    }
  }
  // 原话的解释文字也要和 Lean 一致：解释说“成立”的世界，Lean 也得说成立
  for (let w = 0; w < L.worlds; w++) {
    const r = L.intentReason(w);
    const saysFalse = /没|却|不是|没有/.test(r) && !/没人违反|不算违反|没出现/.test(r);
    const lean = tables[L.id].intent[w] === '1';
    if (saysFalse === lean) { mismatches++; console.error(`原话解释与 Lean 不符：${L.id} 世界 ${w}：${r}`); }
  }
}
if (mismatches) throw new Error(`JS 与 Lean 有 ${mismatches} 处不一致`);
console.log(`第二步：核对 ${comparisons} 个“写法×世界”，JS 与 Lean 全部一致`);

// ---------- 第三步：挑反例世界 ----------
const verdicts = { levels: {} };
let certs = '\n/-! ## 核验\n  错误写法：给出一个反例世界，证明它和原话在那里结论相反。\n  正确写法：证明它和原话在全部世界里同真同假。\n  找茬关：证明网页里用的两张真值表与定义完全一致。\n-/\n';
const thmNames = [];
const review = [];
for (const { L, props } of all) {
  const it = tables[L.id].intent;
  if (L.mode === 'build') {
    const combos = {};
    for (const pr of props.slice(1)) {
      const st = tables[L.id][pr.name];
      if (st === it) {
        const thm = `theorem ${L.id}_${pr.name}_equiv : ∀ w, w < ${L.worlds} → (${L.id}.${pr.name} w ↔ ${L.id}.intent w) := by decide`;
        certs += thm + '\n';
        thmNames.push(`${L.id}_${pr.name}_equiv`);
        combos[pr.key] = { eq: true, thm };
        review.push(`${L.id} ${pr.key} ✓ ${leanPretty(pr.ast)}`);
        continue;
      }
      const cands = [];
      for (let w = 0; w < L.worlds; w++) if (st[w] !== it[w]) cands.push(w);
      let w;
      const pref = L.prefer?.[pr.key];
      if (pref !== undefined) {
        if (!cands.includes(pref)) throw new Error(`${L.id} ${pr.key} 的指定反例 ${pref} 不成立`);
        w = pref;
      } else {
        const score = (x) => popcount(x) * 10 + (st[x] === '1' ? 0 : 3) + (L.penalty ? L.penalty(x) : 0);
        w = cands.reduce((b, x) => (score(x) < score(b) ? x : b), cands[0]);
      }
      const s = st[w] === '1';
      const i = it[w] === '1';
      const thm = `theorem ${L.id}_${pr.name}_counter : ${s ? '' : '¬ '}${L.id}.${pr.name} ${w} ∧ ${i ? '' : '¬ '}${L.id}.intent ${w} := by decide`;
      certs += thm + '\n';
      thmNames.push(`${L.id}_${pr.name}_counter`);
      combos[pr.key] = { eq: false, w, kind: s ? 'loose' : 'strict', s, i, thm };
      const c = choiceObj(L, pr.idx);
      review.push(`${L.id} ${pr.key} ✗ ${leanPretty(pr.ast)} | 「${sentencePlain(L, c)}」 | 世界 ${w} | 你写的${s ? '成立' : '不成立'}：${explainChoice(L, c, w)} | 原话${i ? '成立' : '不成立'}：${L.intentReason(w)}`);
    }
    verdicts.levels[L.id] = { mode: 'build', worlds: L.worlds, combos };
  } else {
    const at = tables[L.id].ai;
    const big = (tbl) => [...tbl].reduce((acc, ch, w) => (ch === '1' ? acc + (1n << BigInt(w)) : acc), 0n).toString();
    const thms = [];
    for (const [nm, tbl] of [['intent', it], ['ai', at]]) {
      certs += `def ${L.id}.${nm}Table : Nat := ${big(tbl)}\n`;
      const thm = `theorem ${L.id}_${nm}_table : ∀ w, w < ${L.worlds} → decide (${L.id}.${nm} w) = ${L.id}.${nm}Table.testBit w := by decide`;
      certs += thm + '\n';
      thmNames.push(`${L.id}_${nm}_table`);
      thms.push(thm);
    }
    let diff = 0;
    for (let w = 0; w < L.worlds; w++) if (it[w] !== at[w]) diff++;
    // 解释文字在所有世界上都能生成
    for (let w = 0; w < L.worlds; w++) { explainAi(L, w); L.intentReason(w); if (it[w] !== at[w]) L.winText(w, it[w] === '1'); }
    verdicts.levels[L.id] = { mode: 'hunt', worlds: L.worlds, intentTbl: it, aiTbl: at, thms, winning: diff };
    review.push(`${L.id} 找茬：${L.worlds} 个世界里有 ${diff} 个能抓到错`);
  }
}
certs += '\n/-! ## 检查：所有定理都没有用 sorry，也没有用 native_decide -/\n';
for (const n of thmNames) certs += `#print axioms ${n}\n`;

// ---------- 第四步：内核核验 ----------
const finalFile = join(OUT, 'Jiaozhen.lean');
writeFileSync(finalFile, body + evals + certs);
const p2 = runLean(finalFile);
const axioms = new Set();
let printed = 0;
for (const line of p2.out.split('\n')) {
  const m = line.match(/^'(\S+)' (?:depends on axioms: \[(.*)\]|does not depend on any axioms)/);
  if (!m) continue;
  printed++;
  for (const a of (m[2] || '').split(',').map((x) => x.trim()).filter(Boolean)) axioms.add(a);
}
if (printed !== thmNames.length) throw new Error(`只看到 ${printed}/${thmNames.length} 条公理检查结果`);
const bad = [...axioms].filter((a) => !['propext', 'Quot.sound', 'Classical.choice'].includes(a));
if (bad.length) throw new Error('定理用到了不该用的公理：' + bad.join(', '));
const leanVersion = execFileSync(LEAN, ['--version'], { encoding: 'utf8' }).trim();
Object.assign(verdicts, {
  lean: leanVersion,
  generatedAt: new Date().toISOString(),
  theorems: thmNames.length,
  axioms: [...axioms],
  comparisons,
  checkMs: p2.ms,
});
writeFileSync(join(OUT, 'verdicts.json'), JSON.stringify(verdicts));
writeFileSync(join(OUT, 'review.txt'), review.join('\n') + '\n');
console.log(`第三、四步：${thmNames.length} 条定理全部通过 Lean 内核检查，用时 ${p2.ms} ms；用到的公理：${[...axioms].join(', ') || '无'}`);
