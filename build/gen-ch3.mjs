// 第三章“说服较真”的 Lean 判定：生成 lean/Ch3.lean，用 Lean 编译，通过后写出 lean/ch3-verdicts.json。
// 每一关写成一个 namespace（L21 … L25），里面有：
//   - 这一关的定义（情况的样子 W、结论 Concl）、过关后给玩家看的证明（leanShow）、理由卡、用到的几种情况；
//   - enough：够用的那几张理由卡推出结论（不管情况是什么样）；
//   - Known：场景说了什么。每张卡：场景说过的（<id>_known）、和场景矛盾的（<id>_false）、
//     场景没说的（<id>_unsure：一种对得上场景、它却不成立的情况，再加一种它成立的情况）；
//   - claim_known：场景说的推得出结论；
//   - 每种只含“对”的卡的挑法（一到三张）：要么是证明（∀ w, 理由… → Concl w），
//     要么是反例（¬ (∀ w, 理由… → Concl w)，用一种具体情况推出矛盾）。
// 网页这边先用 src/levels-ch3.mjs 里的大白话模型算出该是哪一种，再把它写成定理交给 Lean；
// 模型说错了（比如该给证明的地方其实证不出来），Lean 就编译不过，构建停下。
// 用法：LEAN=/path/to/lean node build/gen-ch3.mjs [输出目录，默认 lean/]
import { CH3_LEVELS, cmdKey, statusOf, counterFor, checkLevel } from '../src/levels-ch3.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const LEAN = process.env.LEAN || '/nix/store/y4gc7as7p7p161wsiq8r33zclw43nff8-lean4-4.35.0/bin/lean';
const OUT = process.argv[2] || fileURLToPath(new URL('../lean/', import.meta.url));
mkdirSync(OUT, { recursive: true });
const NS = 'Jiaozhen.Ch3';

const HEADER = `/-
  《较真》第三章“说服较真”的全部判定。由 build/gen-ch3.mjs 生成，请勿手改。
  只用 Lean 核心库，不需要 Mathlib。
-/
namespace ${NS}

/-- 抽屉原理：0 到 n 号共 n + 1 个人，每人的 f i 都小于 n（落在 n 个抽屉里），就一定有两人落在同一个抽屉。
    对任何 n 都成立，用归纳法证明。第 21 关（生日）和第 24 关（钥匙和门）都用它。 -/
theorem php : ∀ (n : Nat) (f : Nat → Nat), (∀ i, i ≤ n → f i < n) → ∃ i j, i < j ∧ j ≤ n ∧ f i = f j := by
  intro n
  induction n with
  | zero => intro f h; have := h 0 (Nat.le_refl 0); omega
  | succ n ih =>
    intro f h
    cases (inferInstance : Decidable (∃ i, i ≤ n ∧ f i = f (n+1))) with
    | isTrue hv =>
      obtain ⟨i, hi, he⟩ := hv
      exact ⟨i, n+1, by omega, Nat.le_refl _, he⟩
    | isFalse hv =>
      -- 第 n+1 个人的抽屉里没有别人：把它拿掉，比它大的抽屉往前挪一格，剩下 n 个人落在 n - 1 个抽屉里
      have hne : ∀ i, i ≤ n → f i ≠ f (n+1) := fun i hi he => hv ⟨i, hi, he⟩
      let g := fun i => if f i < f (n+1) then f i else f i - 1
      have hg : ∀ i, i ≤ n → g i < n := by
        intro i hi
        have h1 := h i (by omega)
        have h2 := h (n+1) (Nat.le_refl _)
        have h3 := hne i hi
        simp only [g]
        split <;> omega
      obtain ⟨i, j, hij, hj, he⟩ := ih g hg
      refine ⟨i, j, hij, by omega, ?_⟩
      have h3 := hne i (by omega)
      have h4 := hne j hj
      simp only [g] at he
      split at he <;> split at he <;> omega
`;

const subsets = (ids, max) => {
  const out = [];
  const go = (k, cur) => {
    if (cur.length) out.push([...cur]);
    if (cur.length === max) return;
    for (let i = k; i < ids.length; i++) go(i + 1, [...cur, ids[i]]);
  };
  go(0, []);
  return out;
};

// 右结合的 a ∧ b ∧ c … 里取第 i 项（共 n 项）
const proj = (h, i, n) => (n === 1 ? h : i < n - 1 ? `${h}${'.2'.repeat(i)}.1` : `${h}${'.2'.repeat(n - 1)}`);

function levelLean(L) {
  checkLevel(L);
  const ns = L.id;
  const q = (name) => `${NS}.${ns}.${name}`;
  const sorted = [...L.cards].sort((a, b) => a.id.localeCompare(b.id));
  const card = (id) => L.cards.find((c) => c.id === id);
  const realWorld = L.known.world; // 第 21 关：一种确定的真实情况
  const knownCards = L.known.cards || [];
  const notConcl = (w) => (L.lean.notConcl ? L.lean.notConcl(w) : `(by decide : ¬ Concl ${w})`);
  const thms = []; // 要查公理的定理

  let s = `\n-- ===== ${L.id} ${L.name}：${L.original} =====\nnamespace ${ns}\n\n`;
  s += L.lean.defs + '\n';
  s += `-- 过关后给玩家看的证明\n${L.leanShow}\n`;
  s += '\n-- 理由卡\n';
  for (const c of sorted) s += `abbrev ${c.id} (w : W) : Prop := ${c.lean}  -- ${c.text}\n`;
  s += '\n-- 用到的几种情况\n';
  for (const [name, w] of Object.entries(L.W)) s += `def ${name} : W := ${w.lean}\n`;
  if (L.lean.extra) s += '\n' + L.lean.extra();
  s += `\n/-- 够用的理由：${L.needs.map((id) => `“${card(id).text}”`).join('、')}，不管情况是什么样，结论都成立 -/\n${L.lean.enough}`;

  // 场景说了什么
  s += realWorld
    ? `\n/-- 场景说了什么：就是 ${realWorld} 这种情况 -/\nabbrev Known (w : W) : Prop := w = ${realWorld}\n`
    : `\n/-- 场景说了什么：${knownCards.map((id) => `“${card(id).text}”`).join('、')} -/\nabbrev Known (w : W) : Prop := ${knownCards.map((id) => `${id} w`).join(' ∧ ')}\n`;

  // 1. 每张卡
  const cards = {};
  s += '\n-- 每张卡：场景说过的（known）、和场景矛盾的（false）、场景没说的（unsure）\n';
  for (const c of sorted) {
    const st = statusOf(L, c.id);
    if (st === 'true') {
      const pf = realWorld ? 'by intro w h; subst h; decide' : `fun _ h => ${proj('h', knownCards.indexOf(c.id), knownCards.length)}`;
      s += `theorem ${c.id}_known : ∀ w, Known w → ${c.id} w := ${pf}\n`;
      cards[c.id] = { status: 'true', thm: q(`${c.id}_known`) };
    } else if (st === 'false') {
      const pf = realWorld ? 'by intro w h; subst h; decide' : L.lean.falseProof && L.lean.falseProof[c.id];
      if (!pf) throw new Error(`${L.id} 的“${c.text}”不对，Lean 里要写它为什么和场景矛盾（lean.falseProof.${c.id}）`);
      s += `theorem ${c.id}_false : ∀ w, Known w → ¬ ${c.id} w := ${pf}\n`;
      cards[c.id] = { status: 'false', thm: q(`${c.id}_false`) };
      const wn = L.refute[c.id].world;
      if (wn) {
        // 配的图：对得上场景、这条不成立的一种情况
        s += `theorem ${c.id}_example : Known ${wn} ∧ ¬ ${c.id} ${wn} := ⟨by decide, by decide⟩\n`;
        cards[c.id].world = wn;
        thms.push(`${c.id}_example`);
      }
    } else {
      const u = L.unsure[c.id];
      // 每一小块单独 decide：整句一起找 Decidable 实例，钥匙那关会超出 Lean 的搜索上限
      s += `theorem ${c.id}_unsure : (Known ${u.fail} ∧ ¬ ${c.id} ${u.fail}) ∧ (Known ${u.hold} ∧ ${c.id} ${u.hold}) :=\n  ⟨⟨by decide, by decide⟩, ⟨by decide, by decide⟩⟩\n`;
      cards[c.id] = { status: 'unsure', world: u.fail, thm: q(`${c.id}_unsure`) };
    }
    thms.push(cards[c.id].thm.split('.').pop());
  }

  // 2. 场景里结论成立
  const needArgs = (h) => L.needs.map((id) => proj(h, knownCards.indexOf(id), knownCards.length)).join(' ');
  s += realWorld
    ? `\n/-- 真实情况下结论成立 -/\ntheorem claim_known : ∀ w, Known w → Concl w := by\n  intro w h; subst h\n  exact enough ${realWorld} ${L.needs.map(() => '(by decide)').join(' ')}\n`
    : `\n/-- 场景说的推得出结论 -/\ntheorem claim_known : ∀ w, Known w → Concl w := fun w h => enough w ${needArgs('h')}\n`;
  thms.push('claim_known');

  // 3. 每种只含“对”的卡的挑法
  const good = sorted.filter((c) => statusOf(L, c.id) === 'true').map((c) => c.id);
  const sets = {};
  s += '\n-- 每种挑法（只含对的卡）：理由够不够\n';
  for (const set of subsets(good, 3)) {
    const name = `s_${set.join('_')}`;
    const stmt = `∀ w : W, ${set.map((id) => `${id} w → `).join('')}Concl w`;
    const w = counterFor(L, set);
    if (w) {
      // 反例：所有理由在 w 里成立（decide），结论不成立
      if (L.concl(L.W[w])) throw new Error(`${L.id} 的反例情况 ${w} 里结论成立`);
      for (const id of set) if (!L.counters[w].why[id]) throw new Error(`${L.id} 的反例情况 ${w} 没写“${card(id).text}”为什么成立`);
      s += `theorem ${name} : ¬ (${stmt}) :=\n  fun h => ${notConcl(w)} (h ${w} ${set.map(() => '(by decide)').join(' ')})\n`;
      sets[cmdKey(set)] = { proved: false, world: w, thm: q(name) };
    } else {
      if (!L.needs.every((id) => set.includes(id))) throw new Error(`${L.id} 的挑法 ${set.join('、')}：找不到反例，也没有证明的写法`);
      const binders = set.map((id) => (L.needs.includes(id) ? `h_${id}` : '_')).join(' ');
      s += `theorem ${name} : ${stmt} :=\n  fun w ${binders} => enough w ${L.needs.map((id) => `h_${id}`).join(' ')}\n`;
      sets[cmdKey(set)] = { proved: true, thm: q(name) };
    }
    thms.push(name);
  }
  s += `end ${ns}\n`;
  return { lean: s, verdict: { cards, sets }, axiomsOf: thms.map(q) };
}

const parts = CH3_LEVELS.map(levelLean);
const axiomTargets = parts.flatMap((p) => p.axiomsOf);
const file = HEADER + parts.map((p) => p.lean).join('') + `\nend ${NS}\n\n`
  + axiomTargets.map((t) => `#print axioms ${t}`).join('\n') + '\n';
const leanPath = OUT + 'Ch3.lean';
writeFileSync(leanPath, file);

const t0 = Date.now();
let out;
try {
  out = execFileSync(LEAN, [leanPath], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
} catch (e) {
  console.error((e.stdout || '') + (e.stderr || ''));
  throw new Error('Lean 没有通过 lean/Ch3.lean，看上面的报错');
}
const secs = ((Date.now() - t0) / 1000).toFixed(1);
// 每条结论用到的公理（只允许 Lean 的三条标准公理）
const allowed = new Set(['propext', 'Classical.choice', 'Quot.sound']);
const axioms = new Set();
const lines = out.split('\n');
let seen = 0;
for (const line of lines) {
  const m = /^'([^']+)' depends on axioms: \[(.*)\]$/.exec(line.trim());
  if (m) { seen++; m[2].split(',').map((x) => x.trim()).filter(Boolean).forEach((a) => axioms.add(a)); continue; }
  if (/does not depend on any axioms/.test(line)) { seen++; continue; }
  if (/: error:/.test(line)) throw new Error(`Lean 报错：${line}`);
  if (/: warning:/.test(line)) throw new Error(`Lean 有警告（生成的文件应当干净）：${line}`);
}
if (seen !== axiomTargets.length) throw new Error(`公理检查只看到 ${seen} 条，应有 ${axiomTargets.length} 条：\n${out}`);
for (const a of axioms) if (!allowed.has(a)) throw new Error(`用到了不该用的公理：${a}`);
const theorems = (file.match(/^theorem /gm) || []).length;
const verdicts = {
  lean: execFileSync(LEAN, ['--version'], { encoding: 'utf8' }).trim(),
  theorems, axioms: [...axioms].sort(), generatedAt: new Date().toISOString(),
  levels: Object.fromEntries(CH3_LEVELS.map((L, i) => [L.id, parts[i].verdict])),
};
writeFileSync(OUT + 'ch3-verdicts.json', JSON.stringify(verdicts, null, 1) + '\n');
const nSets = Object.values(verdicts.levels).reduce((a, v) => a + Object.keys(v.sets).length, 0);
const nCards = Object.values(verdicts.levels).reduce((a, v) => a + Object.keys(v.cards).length, 0);
console.log(`Lean 检查通过 lean/Ch3.lean（${secs} 秒）：${CH3_LEVELS.length} 关，${theorems} 条定理，${nCards} 张理由卡，${nSets} 种挑法，公理 ${[...axioms].sort().join('、') || '无'}`);
