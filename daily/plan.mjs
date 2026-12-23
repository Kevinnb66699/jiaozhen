// 给下一批题挑套路：从套路池（pool.mjs）里挑没用过、顺口、能出好题的，说法的种类错开，
// 写成提纲交给 AI 编场景（提纲 + prompt-scene.md）。AI 写回来的题由 check.mjs 核对“场景确实是这个套路”。
//
// 用法：node daily/plan.mjs <挑几个> <输出前缀> [已用过的题.json …]
//   例：node daily/plan.mjs 30 daily/plan-3
//   已用过的套路：游戏里已有的找反例关和 AI 关、题库 daily/bank.json 里每一天的题（自动算上），
//   再加上命令行给的 batch 文件里挑进每日一题的（picks.json 里的）。
// 输出：<前缀>.json（套路 key、提纲、可说的结论）和 <前缀>.md（给人和 AI 看的提纲）。
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { buildPool, claimsFor, COST, tableStr } from './pool.mjs';
import { parseLean, tableOf, skeleton } from './logic.mjs';
import { REFUTE_LEVELS } from '../src/levels-refute.mjs';
import { AI_LEVELS } from '../src/levels-ai.mjs';

const [nArg, outPrefix, ...usedFiles] = process.argv.slice(2);
const N = +nArg || 24;
if (!outPrefix) { console.error('用法：node daily/plan.mjs 24 daily/plan-2 daily/batch-1.json'); process.exit(2); }

// 用过的套路：游戏里的找反例关、AI 关（3 人 × 2 个牌子的），已经进了每日一题的
const knownOf = (L) => {
  const ts = L.facts.map((f) => tableOf(parseLean(f.lean, L), L));
  return ts[0].split('').map((_, i) => (ts.every((t) => t[i] === '1') ? '1' : '0')).join('');
};
const used = new Map();
for (const L of [...REFUTE_LEVELS, ...AI_LEVELS.filter((L) => L.attrs.length === 2)]) used.set(skeleton(knownOf(L)), `游戏里的“${L.name}”`);
if (existsSync('daily/bank.json')) for (const d of JSON.parse(readFileSync('daily/bank.json', 'utf8')).days) used.set(d.structure, `每日一题第 ${d.day} 天“${d.name}”`);
const picks = existsSync('daily/picks.json') ? JSON.parse(readFileSync('daily/picks.json', 'utf8')) : { days: [] };
const pickIds = new Set((picks.days || []).map((d) => d.id));
for (const f of usedFiles) {
  const data = JSON.parse(readFileSync(f, 'utf8'));
  const list = Array.isArray(data) ? data : data.puzzles || data.days || [];
  for (const pz of list) {
    if (f.includes('batch') && !pickIds.has(pz.id)) continue;
    used.set(skeleton(knownOf(pz)), `每日一题 ${pz.id}“${pz.name}”`);
  }
}
console.log('已用过的套路', used.size, '个');
// 人看过、不要的套路（plan-skip.json：key 和原因）
const skipped = existsSync('daily/plan-skip.json') ? JSON.parse(readFileSync('daily/plan-skip.json', 'utf8')) : [];
for (const s of skipped) used.set(s.key, '不要：' + s.why);

const pool = buildPool();
const cands = [...pool.values()]
  .filter((v) => !used.has(v.key) && v.cost <= 4.5 && v.size >= 4 && v.size <= 16 && v.holes >= 3 && v.ok >= 2 && v.facts.length <= 3)
  .sort((a, b) => (b.deepOk > 0) - (a.deepOk > 0) || (b.trapKinds >= 2) - (a.trapKinds >= 2) || a.cost - b.cost || Math.abs(a.size - 8) - Math.abs(b.size - 8) || (a.key < b.key ? -1 : 1));
console.log('合格的套路', cands.length, '个');

// 说法的种类错开：每种“说大家”的说法最多用几次；同一组说法只用一次
const CAP = { 如果就: 9, 有人: 6, 正好一个: 5, 至少两个: 5, 有人既又: 4, 人人: 1, 当且仅当: 1 };
const count = {}, combos = new Set(), chosen = [];
for (const v of cands) {
  if (chosen.length >= N) break;
  const gk = [...new Set(v.facts.filter((F) => F.general).map((F) => F.kind))];
  const combo = v.kinds.join('+');
  if (combos.has(combo)) continue;
  if (gk.some((k) => (count[k] || 0) >= (CAP[k] ?? 3))) continue;
  combos.add(combo);
  gk.forEach((k) => { count[k] = (count[k] || 0) + 1; });
  chosen.push(v);
}
if (chosen.length < N) console.log(`只挑到 ${chosen.length} 个，放宽：同一组说法可以用两次`);
for (const v of cands) {
  if (chosen.length >= N) break;
  if (chosen.includes(v)) continue;
  const gk = [...new Set(v.facts.filter((F) => F.general).map((F) => F.kind))];
  if (gk.some((k) => (count[k] || 0) >= (CAP[k] ?? 3) + 2)) continue;
  gk.forEach((k) => { count[k] = (count[k] || 0) + 1; });
  chosen.push(v);
}
console.log('挑了', chosen.length, '个；说大家的说法各用了：', count);

const show = (C) => ({ kind: C.kind, name: C.name, lean: C.lean });
const out = chosen.map((v, k) => {
  const { holes, oks } = claimsFor(v.K, v.facts);
  // 漏洞先列“看着对”的（把场景看多了一处就成立，traps 写着是哪一处），再按反例少的排（越少越难找）；同一堆反例只留一句
  const seen = new Set(), hs = [];
  for (const h of holes.sort((a, b) => (b.traps.length > 0) - (a.traps.length > 0) || a.counters - b.counters || COST[a.kind] - COST[b.kind])) {
    if (seen.has(h.cset)) continue;
    seen.add(h.cset); hs.push({ ...show(h), counters: h.counters, traps: h.traps });
  }
  const os = oks.sort((a, b) => b.deep - a.deep || COST[a.kind] - COST[b.kind]).map((o) => ({ ...show(o), deep: o.deep }));
  return { sid: 'S' + String(k + 1).padStart(2, '0'), key: v.key, known: tableStr(v.K), size: v.size, cost: v.cost, kinds: v.kinds,
    facts: v.facts.map(show), holes: hs.filter((h) => h.traps.length).slice(0, 8).concat(hs.filter((h) => !h.traps.length).slice(0, 2)), oks: os.slice(0, 8) };
});
writeFileSync(outPrefix + '.json', JSON.stringify(out, null, 1));
const md = [`# 出题提纲（${out.length} 个套路）`, '',
  '每个套路写一道题。甲乙丙换成三个人（顺序随你），A、B 换成两件事（随你，也可以正反对调：A 写成“没买”也行），',
  '只要场景对得上的情况和提纲一样（check.mjs 会用 Lean 核对）。提纲里的 Lean 把 {A}{B} 换成谓词名、{0}{1}{2} 换成人的 id。', ''];
for (const s of out) {
  md.push(`## ${s.sid}（对得上 ${s.size} 种情况；${s.kinds.join('、')}）`, '', '场景说的事：');
  s.facts.forEach((F, i) => md.push(`${i + 1}. ${F.name}　\`${F.lean}\``));
  md.push('', '较真可以说、其实有漏洞的（括号里是反例有几种，越少越难找；→ 后面是玩家会怎么看多了，没有 → 的不像真的，少用）：');
  s.holes.forEach((h) => md.push(`- ${h.name}（${h.counters}）${h.traps.length ? '　→ ' + h.traps.join('；') : ''}　\`${h.lean}\``));
  md.push('', '较真可以说、没毛病的（★ 要把两件事合起来才看得出）：');
  s.oks.forEach((o) => md.push(`- ${o.deep ? '★ ' : ''}${o.name}　\`${o.lean}\``));
  md.push('');
}
writeFileSync(outPrefix + '.md', md.join('\n'));
console.log('写好了', outPrefix + '.json', outPrefix + '.md');
