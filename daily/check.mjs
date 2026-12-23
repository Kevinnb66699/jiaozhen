#!/usr/bin/env node
// 每日一题：Lean 把关。读 AI 出的一批题（daily/batch-*.json），一道道查，写出筛题记录。
//
//   LEAN=/path/to/lean node daily/check.mjs daily/batch-1.json daily/out
//
// 每道题查这些（查不过的写进记录，说清楚是哪一条）：
//   1. 格式：三个人、两件事、2–4 件场景的事、6 句结论、3 条提示，字数和名字合不合规矩；
//   2. 安全：AI 写的每段 Lean 过一遍白名单（和 AI 关一样，server/ai/lean.mjs 的 unsafeLean）；
//   3. Lean 算表：场景每件事、较真每句话在 64 种情况下成不成立（server/ai/judge.mjs 的第一遍），再和 daily/logic.mjs 用 JS 算的逐位核对；
//   4. 场景：不能自相矛盾；对得上的情况不能少于 3 种（太少就没有漏洞可找）；
//   5. 每句结论：在场景里至少有一种情况成立；Lean 算出的“有漏洞 / 没毛病”要和 AI 以为的一样（不一样就是 AI 想错了，这句拿掉）；
//      不能是说了等于没说；不能和前面哪句是同一个漏洞（反例一样）或同一句话换个说法；
//   6. 凑一天：从留下的结论里挑 4 句，至少 1 句没毛病、2 句有漏洞（少挑照抄场景的、多挑考法不一样的）；凑不齐这道题不要；
//   7. 套路：和已有的找反例、AI 关，还有同一批前面的题，比“场景对得上的那些情况”换人换名以后是不是一样（只提醒，不自动拿掉）；
//   8. 留下的题再用 server/ai/claims.mjs 走一遍正式打包的流程：每种反例一条定理、没毛病的一条 ∀ 定理，全用 decide 查过。
// Lean 管得了“对不对”，管不了“AI 写的 Lean 和它写的中文是不是一回事”：记录里把每段 Lean 念成大白话，人来核对。
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve, basename, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unsafeLean, vocabOf, runLean } from '../server/ai/lean.mjs';
import { pass1Source, parsePass1 } from '../server/ai/judge.mjs';
import { computeClaims, simplest } from '../server/ai/claims.mjs';
import { REFUTE_LEVELS, CLAIM_TEXT } from '../src/levels-refute.mjs';
import { AI_LEVELS } from '../src/levels-ai.mjs';
import { parseLean, tableOf, readLean, skeleton } from './logic.mjs';

// 用法：LEAN=… node daily/check.mjs <这一批.json> <输出文件夹> [已经用了的题.json …]
//   已经用了的题：比如 daily/batch-1.json（只算 picks.json 里挑进每日一题的）；这一批的套路不能和它们撞。
//   题里写了 structure（plan.mjs 挑的套路），就核对场景确实是这个套路，对不上不要。
const [batchFile, outDir, ...usedFiles] = process.argv.slice(2);
if (!batchFile || !outDir) { console.error('用法：LEAN=… node daily/check.mjs daily/batch-1.json daily/out'); process.exit(2); }
const batch = JSON.parse(readFileSync(batchFile, 'utf8'));
mkdirSync(outDir, { recursive: true });

const ROUND = 4;          // 一天说几句
const MIN_KNOWN = 3;      // 对得上的情况至少几种
const len = (s) => [...String(s || '')].length;

// 已有的关：算出“场景对得上的情况”，比套路用
const OLD = [...REFUTE_LEVELS.map((L) => ({ L, label: `找反例“${L.name}”` })), ...AI_LEVELS.filter((L) => L.attrs.length === 2).map((L) => ({ L, label: `AI 关“${L.name}”` }))];
const knownOf = (L) => {
  const ts = L.facts.map((f) => tableOf(parseLean(f.lean, L), L));
  return ts[0].split('').map((_, i) => (ts.every((t) => t[i] === '1') ? '1' : '0')).join('');
};
const oldSkel = OLD.map(({ L, label }) => ({ label, skel: skeleton(knownOf(L)) }));
{
  const picks = JSON.parse(readFileSync(new URL('./picks.json', import.meta.url), 'utf8'));
  const pickIds = new Set((picks.days || []).map((d) => d.id));
  for (const f of usedFiles) {
    const data = JSON.parse(readFileSync(f, 'utf8'));
    for (const pz of data.puzzles || []) if (pickIds.has(pz.id)) oldSkel.push({ label: `每日一题已用的 ${pz.id}“${pz.name}”`, skel: skeleton(knownOf(pz)) });
  }
  // 题库里已经排进每日一题的（这一批自己的题不算）
  const bankFile = new URL('./bank.json', import.meta.url);
  if (existsSync(bankFile)) {
    const mine = new Set((JSON.parse(readFileSync(batchFile, 'utf8')).puzzles || []).map((p) => p.id));
    for (const d of JSON.parse(readFileSync(bankFile, 'utf8')).days) if (!mine.has(d.id)) oldSkel.push({ label: `每日一题第 ${d.day} 天“${d.name}”`, skel: d.structure });
  }
}

// 变成游戏里关卡的样子（和 src/levels-refute.mjs 的找反例一样）
function toLevel(pz, no) {
  return {
    ...pz, mode: 'claims', no, chapter: 0, text: CLAIM_TEXT, round: ROUND,
    task: '有没有一种情况，和场景说的都对得上，较真这句话却不成立？有，就在下面点一点，把它摆出来。',
    concl: { text: '（没有要说服的结论）', lean: 'Known w' },
    vocab: [],
  };
}

function checkShape(pz) {
  const errs = [];
  if (!/^D\d\d$/.test(pz.id)) errs.push('id 要像 D01');
  if (!(len(pz.name) >= 2 && len(pz.name) <= 5)) errs.push(`名字“${pz.name}”要 2–5 个字`);
  if (len(pz.scene) > 90) errs.push(`场景 ${len(pz.scene)} 个字，最多 90`);
  if (!Array.isArray(pz.people) || pz.people.length !== 3) errs.push('要三个人');
  else pz.people.forEach((p) => {
    if (!/^[a-z][a-z0-9]{1,15}$/.test(p.id)) errs.push(`人的 id“${p.id}”要小写拼音`);
    if (!(len(p.name) >= 2 && len(p.name) <= 3)) errs.push(`人名“${p.name}”要 2–3 个字`);
  });
  if (!Array.isArray(pz.attrs) || pz.attrs.length !== 2) errs.push('每人要两件事');
  else pz.attrs.forEach((a) => {
    if (!/^[a-z][a-z0-9]{1,11}$/.test(a.id)) errs.push(`事的 id“${a.id}”要小写英文`);
    if (!/^[A-Z][A-Za-z0-9]{1,15}$/.test(a.lean)) errs.push(`谓词名“${a.lean}”要大写开头的英文`);
    if (len(a.on) > 4 || len(a.off) > 4) errs.push(`牌子“${a.on} / ${a.off}”每个最多 4 个字`);
    if (!/^p /.test(a.doc || '')) errs.push(`doc“${a.doc}”要以“p ”开头`);
  });
  if (!Array.isArray(pz.facts) || pz.facts.length < 2 || pz.facts.length > 4) errs.push('场景要说 2–4 件事');
  if (!Array.isArray(pz.claims) || pz.claims.length !== 6) errs.push('要 6 句结论');
  if (!Array.isArray(pz.hints) || pz.hints.length !== 3) errs.push('要 3 条提示');
  for (const c of pz.claims || []) {
    if (!['hole', 'ok'].includes(c.intent)) errs.push(`结论 ${c.id} 的 intent 要写 hole 或 ok`);
    if (len(c.say) > 40) errs.push(`结论 ${c.id} 的原话 ${len(c.say)} 个字，最多 40`);
    if (len(c.reading) > 20) errs.push(`结论 ${c.id} 的“要较真的那句” ${len(c.reading)} 个字，最多 20`);
    const quip = c.intent === 'hole' ? c.caught : c.ok;
    if (!quip) errs.push(`结论 ${c.id} 缺${c.intent === 'hole' ? ' caught' : ' ok'}`);
    else if (len(quip) > 45) errs.push(`结论 ${c.id} 较真的嘟囔 ${len(quip)} 个字，最多 45`);
  }
  return errs;
}

const hamming = (a, b) => { let x = a ^ b, n = 0; while (x) { n += x & 1; x >>= 1; } return n; };
const ones = (t) => [...t].filter((c) => c === '1').length;

const results = [];
const seenSkel = [];
for (const [n, pz] of batch.puzzles.entries()) {
  const R = { id: pz.id, name: pz.name, status: 'pass', reasons: [], warns: [], claims: [], facts: [] };
  results.push(R);
  const L = toLevel(pz, n + 1);
  console.log(`\n${pz.id} ${pz.name}`);
  const shape = checkShape(pz);
  if (shape.length) { R.status = 'reject'; R.reasons.push(...shape.map((m) => `格式：${m}`)); console.log('  格式不对：' + shape.join('；')); continue; }

  // 安全和解析
  const vocab = vocabOf(L);
  const parsed = {};
  for (const f of pz.facts) {
    const bad = unsafeLean(f.lean, 'prop', vocab);
    if (bad) { R.status = 'reject'; R.reasons.push(`场景第 ${f.id} 件事的 Lean 不安全：${bad}`); continue; }
    try { parsed[f.id] = parseLean(f.lean, L); } catch (e) { R.status = 'reject'; R.reasons.push(`场景 ${f.id} 的 Lean 看不懂：${e.message}`); }
    R.facts.push({ id: f.id, text: f.text, lean: f.lean, read: parsed[f.id] ? readLean(parsed[f.id], L) : '' });
  }
  if (R.status === 'reject') continue;
  const live = []; // 能交给 Lean 的结论
  for (const c of pz.claims) {
    const C = { id: c.id, reading: c.reading, say: c.say, lean: c.lean, intent: c.intent, trap: c.trap, quip: c.intent === 'hole' ? c.caught : c.ok, drop: null, notes: [] };
    R.claims.push(C);
    const bad = unsafeLean(c.lean, 'prop', vocab);
    if (bad) { C.drop = `Lean 写法不安全：${bad}`; continue; }
    try { C.ast = parseLean(c.lean, L); C.read = readLean(C.ast, L); } catch (e) { C.drop = `Lean 写法看不懂：${e.message}`; continue; }
    live.push(C);
  }

  // Lean 算表
  const stmts = live.map((C) => ({ said: C.reading, lean: C.lean }));
  const { src, map } = pass1Source(L, stmts);
  let T, broken;
  try {
    const run = await runLean(src);
    ({ T, broken } = parsePass1(L, stmts, run, map));
    R.leanMs = run.ms;
  } catch (e) { R.status = 'reject'; R.reasons.push(`Lean 报错：${e.message}`); console.log('  ' + e.message); continue; }
  for (const [k, msg] of Object.entries(broken)) live[k].drop = `Lean 不认：${String(msg).slice(0, 120)}`;
  // JS 再算一遍，逐位核对
  for (const f of pz.facts) {
    const js = tableOf(parsed[f.id], L);
    if (js !== T.F[f.id]) { R.status = 'reject'; R.reasons.push(`场景 ${f.id}：JS 和 Lean 算的表不一样（读 Lean 的程序有错，要修）`); }
  }
  live.forEach((C, k) => {
    if (C.drop) return;
    C.table = T.S[k];
    if (tableOf(C.ast, L) !== C.table) { C.drop = 'JS 和 Lean 算的表不一样（读 Lean 的程序有错，要修）'; R.status = 'reject'; }
  });
  if (R.status === 'reject') continue;

  // 场景
  const known = T.F[pz.facts[0].id].split('').map((_, i) => (pz.facts.every((f) => T.F[f.id][i] === '1') ? '1' : '0')).join('');
  R.known = ones(known);
  if (!R.known) { R.status = 'reject'; R.reasons.push('场景自相矛盾：一种情况都对不上'); continue; }
  if (R.known < MIN_KNOWN) { R.status = 'reject'; R.reasons.push(`场景把情况说得太死：只有 ${R.known} 种情况对得上，较真的话几乎没有漏洞可找`); }
  // 场景里有没有哪件事是多余的（别的几件已经能推出它）
  for (const f of pz.facts) {
    const others = pz.facts.filter((g) => g !== f);
    const redundant = [...known].every((_, i) => !others.every((g) => T.F[g.id][i] === '1') || T.F[f.id][i] === '1');
    if (redundant) R.warns.push(`场景的“${f.text}”是多余的：别的几件事已经能推出它`);
  }

  // 每句结论
  const keepTables = [];
  for (const C of R.claims) {
    if (C.drop) continue;
    const idx = [...Array(64).keys()];
    const knownIdx = idx.filter((i) => known[i] === '1');
    const fine = knownIdx.filter((i) => C.table[i] === '1');
    const counters = knownIdx.filter((i) => C.table[i] === '0');
    C.verdict = counters.length ? 'hole' : 'ok';
    C.counters = counters.length;
    if (!fine.length) { C.drop = '和场景打架：对得上场景的情况里，这句一次都不成立'; continue; }
    if (ones(C.table) === 64) { C.drop = '说了等于没说：64 种情况全都成立'; continue; }
    if (C.verdict !== C.intent) {
      C.drop = C.intent === 'hole' ? `AI 以为有漏洞，Lean 算出来没毛病（对得上场景的 ${R.known} 种情况里它全都成立）` : `AI 以为没毛病，Lean 找到 ${counters.length} 种反例`;
      continue;
    }
    const restates = pz.facts.find((f) => T.F[f.id] === C.table);
    if (restates) C.notes.push(`和场景的“${restates.text}”一模一样`);
    // 同一件事：有漏洞的两句，反例一模一样（对玩家来说就是同一道题）；没毛病的两句，64 种情况下都同真同假（换了个说法）
    const kt = C.verdict === 'hole' ? 'hole:' + knownIdx.map((i) => C.table[i]).join('') : 'ok:' + C.table;
    const dup = keepTables.find((x) => x.kt === kt);
    if (dup) {
      C.drop = C.verdict === 'hole' ? `和第 ${dup.C.id} 句是同一个漏洞（反例一模一样）` : `和第 ${dup.C.id} 句是同一句话换了个说法`;
      continue;
    }
    keepTables.push({ kt, C });
    C.start = simplest(L, fine);
    if (counters.length) {
      C.flips = Math.min(...counters.map((i) => hamming(i, C.start)));
      if (C.flips >= 4) C.notes.push(`从开头的样子要改 ${C.flips} 处才摆得出反例，偏难`);
    }
  }

  // 凑一天：挑 4 句，至少 1 句没毛病、2 句有漏洞
  const left = R.claims.filter((C) => !C.drop);
  let pick = null;
  const combos = (arr, k, start = 0, cur = []) => {
    if (cur.length === k) return [cur];
    const out = [];
    for (let i = start; i < arr.length; i++) out.push(...combos(arr, k, i + 1, [...cur, arr[i]]));
    return out;
  };
  // 凑得齐的组合里：照抄场景的结论越少越好，考的想法（trap）越不重样越好，再一样就按 AI 写的先后
  // 挑 4 句：先少要照抄场景的，再少要“照着说”这种一眼就看出来的，再让陷阱的种类多一些
const score = (set) => [set.filter((C) => C.notes.some((m) => m.startsWith('和场景的'))).length, set.filter((C) => C.trap === '照着说').length, -new Set(set.map((C) => C.trap)).size];
  for (const set of combos(left, ROUND)) {
    const ok = set.filter((C) => C.verdict === 'ok').length, hole = set.length - ok;
    if (ok < 1 || hole < 2) continue;
    if (!pick) { pick = set; continue; }
    const [a, b] = [score(set), score(pick)];
    if (a[0] < b[0] || (a[0] === b[0] && (a[1] < b[1] || (a[1] === b[1] && a[2] < b[2])))) pick = set;
  }
  if (!pick) { R.status = 'reject'; R.reasons.push(`留下的结论凑不齐一天（留下 ${left.length} 句：没毛病 ${left.filter((C) => C.verdict === 'ok').length}、有漏洞 ${left.filter((C) => C.verdict === 'hole').length}；要 4 句，至少 1 句没毛病、2 句有漏洞）`); }
  R.pick = pick ? pick.map((C) => C.id) : [];

  // 套路
  const skel = skeleton(known);
  for (const o of oldSkel) if (o.skel === skel) R.warns.push(`和${o.label}是一个套路（场景对得上的那些情况，换个名字就一样）`);
  for (const s of seenSkel) if (s.skel === skel) R.warns.push(`和同一批的 ${s.id}“${s.name}”是一个套路`);
  if (pz.structure && pz.structure !== skel) { R.status = 'reject'; R.reasons.push(`场景和提纲 ${pz.sid || ''} 的套路对不上（Lean 算出来的情况不一样）`); }
  seenSkel.push({ id: pz.id, name: pz.name, skel });

  // 留下的题：走一遍正式打包的流程（每种反例一条定理，用 decide 查）
  if (R.status === 'pass') {
    const chosen = pick.map((C) => pz.claims.find((c) => c.id === C.id));
    const LL = { ...L, claims: chosen.map((c) => ({ id: c.id, say: c.say, reading: c.reading, lean: c.lean, caught: c.intent === 'hole' ? c.caught : undefined, ok: c.intent === 'ok' ? c.ok : undefined })), rounds: [chosen.map((c) => c.id)] };
    try {
      const out = await computeClaims(LL);
      R.theorems = out.theorems;
      R.leanMs = (R.leanMs || 0) + out.leanMs;
      R.computed = { ...out, leanSource: undefined };
      R.leanSource = out.leanSource;
    } catch (e) { R.status = 'reject'; R.reasons.push(`正式打包时 Lean 没通过：${e.message}`); }
  }
  const dropped = R.claims.filter((C) => C.drop);
  console.log(`  ${R.status === 'pass' ? '留下' : '不要'}：对得上 ${R.known} 种；结论拿掉 ${dropped.length} 句${R.pick.length ? `；这一天说 ${R.pick.join('')}` : ''}${R.theorems ? `；${R.theorems} 条定理` : ''}`);
  for (const m of R.reasons) console.log('    ✗ ' + m);
  for (const C of dropped) console.log(`    – ${C.id}「${C.reading}」${C.drop}`);
  for (const m of R.warns) console.log('    ! ' + m);
}

// ---------- 写记录 ----------
const strip = (R) => ({ ...R, leanSource: undefined, claims: R.claims.map((C) => ({ ...C, ast: undefined })) });
writeFileSync(join(outDir, 'report.json'), JSON.stringify({ batch: relative(fileURLToPath(new URL('../', import.meta.url)), resolve(batchFile)), checked: new Date().toISOString(), results: results.map(strip) }, null, 1));
for (const R of results) if (R.leanSource) writeFileSync(join(outDir, `${R.id}.lean`), R.leanSource);

const md = [];
const pass = results.filter((R) => R.status === 'pass');
md.push(`# 每日一题：${basename(batchFile, '.json')} 的 Lean 把关记录`, '');
md.push(`AI 出了 ${results.length} 道，Lean 把关后留下 ${pass.length} 道。“留下”只说明题目没错、凑得齐一天，好不好玩还要人挑。`, '');
md.push('| 题 | 对得上的情况 | 结论拿掉 | 结果 | 说明 |', '| --- | --- | --- | --- | --- |');
for (const R of results) {
  const dropped = R.claims.filter((C) => C.drop).length;
  const why = [...R.reasons, ...R.warns].join('；').replace(/\|/g, '｜');
  md.push(`| ${R.id} ${R.name} | ${R.known ?? '–'} 种 | ${dropped} 句 | ${R.status === 'pass' ? '留下' : '不要'} | ${why || ''} |`);
}
md.push('');
for (const R of results) {
  md.push(`## ${R.id} ${R.name}（${R.status === 'pass' ? '留下' : '不要'}）`, '');
  const pz = batch.puzzles.find((p) => p.id === R.id);
  md.push(`> ${pz.scene}`, '');
  for (const m of R.reasons) md.push(`- ✗ ${m}`);
  for (const m of R.warns) md.push(`- ! ${m}`);
  if (R.reasons.length || R.warns.length) md.push('');
  md.push('场景的事（后面是把 Lean 念回来的样子，核对用）：', '');
  for (const f of R.facts) md.push(`- ${f.id} ${f.text}　→　${f.read}`);
  md.push('', '较真的结论：', '');
  for (const C of R.claims) {
    const mark = C.drop ? '拿掉' : R.pick.includes(C.id) ? '这一天说' : '备用';
    const v = C.verdict ? (C.verdict === 'hole' ? `有漏洞（${C.counters} 种反例${C.flips ? `，最少改 ${C.flips} 处` : ''}）` : '没毛病') : '';
    md.push(`- **${C.id}**「${C.reading}」（${C.trap}）${v ? '　Lean：' + v : ''}　**${mark}**`);
    if (C.read) md.push(`  - 念回来：${C.read}`);
    if (C.drop) md.push(`  - 拿掉的原因：${C.drop}`);
    for (const m of C.notes) md.push(`  - 注意：${m}`);
  }
  if (R.theorems) md.push('', `打包时 Lean 查过 ${R.theorems} 条定理（${R.leanMs} 毫秒）。`);
  md.push('');
}
writeFileSync(join(outDir, 'report.md'), md.join('\n'));
console.log(`\n留下 ${pass.length} / ${results.length} 道。记录：${join(outDir, 'report.md')}`);
