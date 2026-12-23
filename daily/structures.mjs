// 数一数套路池里有多少种不重样的套路（每日一题能撑多少天）。套路池的定义见 pool.mjs。
// 用法：node daily/structures.mjs
// 2026-12-23 的结果：能用的 1068 种；只用最常见的说法（人人、如果就、有人、某人）46 种，
// 再加上正好一个、至少两个、有人既又、某人两样 241 种。
import { buildPool, COST } from './pool.mjs';

const pool = buildPool();
const all = [...pool.values()];
const by = (f) => { const m = {}; for (const v of all) { const g = f(v); m[g] = (m[g] || 0) + 1; } return m; };
console.log('能用的套路（不重样）', all.length, '种');
console.log('按几件事：', by((v) => v.facts.length + ' 件'));
console.log('按对得上的情况数：', by((v) => (v.size <= 4 ? '3–4' : v.size <= 8 ? '5–8' : v.size <= 12 ? '9–12' : v.size <= 16 ? '13–16' : '17–24') + ' 种'));
console.log('有“要合起来才看得出”的没毛病：', by((v) => (v.deepOk ? '有' : '没有')));
console.log('只用最常见说法（人人、如果就、有人、某人）：', all.filter((v) => v.kinds.every((k) => COST[k] === 1)).length);
console.log('再加上正好一个、至少两个、有人既又、某人两样：', all.filter((v) => v.kinds.every((k) => COST[k] <= 1.5)).length);
