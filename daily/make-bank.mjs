#!/usr/bin/env node
// 把 Lean 把关过的题排成每日一题的题库 daily/bank.json：第几天出哪道、用哪张场景小图。
// 网页（build/build-daily.mjs）只读 bank.json。
//
//   node daily/make-bank.mjs                    按下面 DAYS 的顺序重排（开始日期沿用 bank.json 里的）
//   node daily/make-bank.mjs --start 2026-12-24 第 1 天是哪天（玩家自己的日期；只在还没上线时改）
//
// 补题（题快用完时）：照 daily/说明.md 出下一批、Lean 把关，把新题的 id 接在 DAYS 后面再跑一次。
// 已经出过的天不要改顺序、不要换题：玩家的成绩按题的 id 记，往期列表按天排。
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { parseLean, tableOf, skeleton } from './logic.mjs';
import { REFUTE_LEVELS } from '../src/levels-refute.mjs';
import { AI_LEVELS } from '../src/levels-ai.mjs';
import { DAILY_ICON, DAILY_ART } from './icons.mjs';

const here = (f) => join(fileURLToPath(new URL('.', import.meta.url)), f);
const SOURCES = [
  { batch: 'batch-1.json', report: 'out/report.json' }, // 小样那批（AI 自己挑套路，挑了 5 道）
  { batch: 'batch-2.json', report: 'out-2/report.json' }, // 先定套路再写场景（plan-2.md），25 道
];
// 排法：第 1 天最简单；“谁……谁就……”（如果就）的题和别的题一天隔一天；小样的 5 道（试玩时玩过）放在第 6、12、17、24、30 天。
// [题, 场景小图（小样的题沿用自己的）, 为什么放这儿]
const DAYS = [
  ['D19', 'flower', '人人……、有人……：最简单，第一天'],
  ['D20', 'umbrella', '谁……谁就……，反过来不一定'],
  ['D23', 'camera', '有人……：不一定是你想的那个人'],
  ['D22', 'clock', '谁……谁就……，加上“有人”'],
  ['D27', 'pencil', '正好一个人'],
  ['D17', null, '小样第 1 天：没收手机'],
  ['D29', 'apple', '有人……又……'],
  ['D25', 'gift', '谁……谁就……，加上“正好一个”'],
  ['D26', 'note', '至少两个人'],
  ['D21', 'swim', '两条规则：谁……谁就……，谁没……谁就没……'],
  ['D43', 'star', '正好一个人，加上一个人的两样'],
  ['D06', null, '小样第 3 天：只有……才……'],
  ['D34', 'bottle', '有人……又……，加上一个人的两样'],
  ['D28', 'ticket', '谁……谁就……，加上“正好一个人没……”'],
  ['D33', 'mountain', '至少两个人，加上一个人的两样'],
  ['D32', 'bib', '谁……谁就……，加上“要是……就一定……”'],
  ['D07', null, '小样第 2 天：至少一样（或者）'],
  ['D24', 'hundred', '谁……谁就……，加上“至少两个人没……”'],
  ['D35', 'flag', '正好一个人，加上一个人两样都没有'],
  ['D31', 'sick', '谁……谁就……，加上“两个人里正好一个”'],
  ['D37', 'cola', '有人……又……，加上“两个人里正好一个”'],
  ['D40', 'calendar', '谁……谁就……，加上“有人”“有人没……”'],
  ['D36', 'mail', '正好一个人，加上“不是……就是……”'],
  ['D13', null, '小样第 4 天：正好一个，还有“反过来”'],
  ['D39', 'book', '有人两样都……，加上“没有两样都……”'],
  ['D30', 'cup', '两条规则：是不是会员都打八折'],
  ['D38', 'film', '至少两个人，加上“要是……就……”'],
  ['D41', 'baton', '谁……谁就……，加上“有人”和一个人'],
  ['D42', 'map', '两个“有人”，看起来像同一个人'],
  ['D09', null, '小样第 5 天：至少两个，数一数'],
];

const args = process.argv.slice(2);
const startArg = args.includes('--start') ? args[args.indexOf('--start') + 1] : null;
const OUT = here('bank.json');
const old = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null;
const start = startArg || (old && old.start) || '2026-12-24';
if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || Number.isNaN(Date.parse(start + 'T00:00:00Z'))) throw new Error(`开始日期 ${start} 不对，要写成 2026-12-24 这样`);

const picks = JSON.parse(readFileSync(here('picks.json'), 'utf8')); // 小样挑的 5 道（改过的图标在这里）
const iconFix = Object.fromEntries(picks.days.map((d) => [d.id, d.icons || {}]));
const pool = new Map();
for (const s of SOURCES) {
  const batch = JSON.parse(readFileSync(here(s.batch), 'utf8')).puzzles;
  const report = JSON.parse(readFileSync(here(s.report), 'utf8')).results;
  for (const pz of batch) pool.set(pz.id, { pz, R: report.find((r) => r.id === pz.id), from: s.batch });
}
const knownOf = (L) => {
  const ts = L.facts.map((f) => tableOf(parseLean(f.lean, L), L));
  return ts[0].split('').map((_, i) => (ts.every((t) => t[i] === '1') ? '1' : '0')).join('');
};
const gameSkel = new Map();
for (const L of [...REFUTE_LEVELS, ...AI_LEVELS.filter((L) => L.attrs.length === 2)]) gameSkel.set(skeleton(knownOf(L)), L.name);

const ICONS_ON_PAGE = ['vase', 'hand', 'tree', 'bus', 'bike', 'clock', 'cake', 'rain', 'umbrella', 'sick', 'fine', 'book', 'bookx', 'ferris', 'home', 'rope', 'norope', 'medal', 'nomedal', 'say'];
const seen = new Map();
const days = DAYS.map(([id, artKey, why], k) => {
  const it = pool.get(id);
  if (!it) throw new Error(`题库里没有 ${id}`);
  const { pz, R } = it;
  if (!R || R.status !== 'pass' || !R.computed) throw new Error(`${id} 没通过 Lean 把关，不能用`);
  const r = R.computed;
  if (r.claims.map((c) => c.id).join() !== R.pick.join()) throw new Error(`${id} 的把关记录和挑的结论对不上，重跑 daily/check.mjs`);
  const sk = skeleton(r.known);
  if (seen.has(sk)) throw new Error(`${id} 和 ${seen.get(sk)} 是同一个套路`);
  if (gameSkel.has(sk)) throw new Error(`${id} 和游戏里的“${gameSkel.get(sk)}”是同一个套路`);
  seen.set(sk, id);
  const attrs = pz.attrs.map((a) => ({ id: a.id, on: a.on, off: a.off, ask: a.ask, icon: a.icon, iconOff: a.iconOff, ...((iconFix[id] || {})[a.id] || {}) }));
  for (const a of attrs) for (const ic of [a.icon, a.iconOff]) if (ic && !DAILY_ICON[ic] && !ICONS_ON_PAGE.includes(ic)) throw new Error(`${id} 的图标 ${ic} 还没画（daily/icons.mjs）`);
  const art = artKey || pz.art;
  if (!DAILY_ART[art]) throw new Error(`${id} 的场景小图 ${art} 还没画（daily/icons.mjs）`);
  return {
    day: k + 1, id, name: pz.name, why, from: it.from, structure: sk, art,
    scene: pz.scene, aiSays: pz.aiSays, hints: pz.hints, quipDefault: pz.quipDefault,
    people: pz.people.map((p) => ({ id: p.id, name: p.name })), attrs,
    worlds: r.worlds, known: r.known, facts: r.facts, claims: r.claims, theorems: r.theorems,
  };
});

if (old && old.days) {
  const moved = old.days.filter((d) => days[d.day - 1] && days[d.day - 1].id !== d.id);
  if (moved.length) console.warn(`注意：这几天换了题（上线以后就别再改了）：${moved.map((d) => `第 ${d.day} 天 ${d.id}→${days[d.day - 1].id}`).join('、')}`);
}
const bank = {
  note: '每日一题的题库：第几天出哪道题。由 daily/make-bank.mjs 生成，请勿手改。第 1 天是 start 那天（玩家自己的日期），一天一道，题用完了网页上说“新题还在路上”。',
  start,
  days,
};
writeFileSync(OUT, JSON.stringify(bank, null, 1) + '\n');
const end = new Date(Date.parse(start + 'T00:00:00Z') + (days.length - 1) * 864e5).toISOString().slice(0, 10);
console.log(`daily/bank.json：${days.length} 天，${start} 到 ${end}，套路各不相同，也不和游戏里的找反例、AI 关重复`);
