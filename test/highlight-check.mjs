// 核对每条原因给出的高亮：
// 1. 原因声称“能开”的格子在这种情况下真能开，声称“打不开”的真打不开；
//    声称“送过”的箭头真送过，声称“没送过”的真没送过。逐关、逐句、逐个情况全部检查。
// 2. 判定接口返回的每一行（原话 / 你的句子 / 较真的说法）都带着完整的高亮字段。
// 用法：node test/highlight-check.mjs
import fs from 'node:fs';
import { LEVELS, placementsOf, choiceOf } from '../src/levels.mjs';
import { makeEngine } from '../src/engine.mjs';

const V = JSON.parse(fs.readFileSync(new URL('../lean/verdicts.json', import.meta.url)));
const J = makeEngine(V);
const fail = (msg) => { throw new Error(msg); };

let marked = 0;
let checkedItems = 0;
let reasons = 0;
function verifyMark(L, w, res, where) {
  reasons++;
  const [, text, mark] = res;
  if (!mark) return;
  marked++;
  const f = J.factsOf(L.id, w);
  for (const c of mark.cells || []) {
    if (L.view !== 'keys') fail(`${where}：只有钥匙关能标格子`);
    if (![c.key, c.door].every((i) => i === 0 || i === 1 || i === 2)) fail(`${where}：格子下标不对 ${JSON.stringify(c)}`);
    if (f.opens[c.key][c.door] !== c.open) fail(`${where} 情况 ${w}：“${text}”标的格子 ${JSON.stringify(c)} 和事实不符`);
    checkedItems++;
  }
  for (const a of mark.arrows || []) {
    if (L.view !== 'gifts') fail(`${where}：只有送礼关能标箭头`);
    if (![a.from, a.to].every((i) => i === 0 || i === 1 || i === 2)) fail(`${where}：箭头下标不对 ${JSON.stringify(a)}`);
    if (f.gift[a.from][a.to] !== a.gave) fail(`${where} 情况 ${w}：“${text}”标的箭头 ${JSON.stringify(a)} 和事实不符`);
    checkedItems++;
  }
}

for (const L of LEVELS) {
  for (let w = 0; w < L.worlds; w++) {
    verifyMark(L, w, L.intentReason(w), `${L.id} 原话`);
    if (L.mode === 'hunt') verifyMark(L, w, L.aiReason(w), `${L.id} 较真`);
    else for (const p of placementsOf(L)) verifyMark(L, w, L.reason(choiceOf(L, p), w), `${L.id} ${p.join('+')}`);
  }
}

const FIELDS = ['people', 'keys', 'doors', 'days', 'cells', 'arrows'];
const okHl = (h) => h && FIELDS.every((k) => Array.isArray(h[k]));
const empty = (h) => FIELDS.every((k) => h[k].length === 0);
let rows = 0;
let emptyRows = 0;
const emptyList = [];
const note = (id, label, row) => {
  rows++;
  if (!okHl(row.highlight)) fail(`${id} ${label}：缺少高亮字段`);
  if (empty(row.highlight)) { emptyRows++; emptyList.push(`${id} ${label}：${row.text}`); }
};
for (const L of LEVELS) {
  if (L.mode === 'build') {
    for (const p of placementsOf(L)) {
      const r = J.check(L.id, p);
      if (r.pass) continue;
      if (!okHl(r.situation.highlight)) fail(`${L.id} 反驳面板缺少高亮字段`);
      note(L.id, `${p.join('+')} 原话`, r.original);
      note(L.id, `${p.join('+')} 你的句子`, r.yours);
    }
  } else {
    for (let w = 0; w < L.worlds; w++) {
      const r = J.judge(L.id, w);
      if (!okHl(r.situation.highlight)) fail(`${L.id} 挑错面板缺少高亮字段`);
      note(L.id, `情况 ${w} 原话`, r.original);
      note(L.id, `情况 ${w} 较真`, r.ai);
    }
  }
}

console.log(`原因 ${reasons} 条（逐句逐情况），其中带格子或箭头的 ${marked} 条，核对了 ${checkedItems} 个格子或箭头，全部和事实一致。`);
console.log(`判定接口返回的对比行 ${rows} 行，都带完整高亮字段；其中 ${emptyRows} 行没有可高亮的东西。`);
const buildIds = new Set(LEVELS.filter((L) => L.mode === 'build').map((L) => L.id));
const buildEmpty = emptyList.filter((x) => buildIds.has(x.split(' ')[0]));
if (buildEmpty.length) console.log('说准它关里没有高亮的行：\n  ' + buildEmpty.join('\n  '));
