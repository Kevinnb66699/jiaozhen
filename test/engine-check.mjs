// 在 Node 里把判定接口过一遍：每一句、每一种情况都调用一次，确认不报错、和 Lean 的表一致。
import fs from 'node:fs';
import { LEVELS, placementsOf, keyOf } from '../src/levels.mjs';
import { makeEngine } from '../src/engine.mjs';
const V = JSON.parse(fs.readFileSync(new URL('../lean/verdicts.json', import.meta.url)));
const J = makeEngine(V);
let n = 0;
for (const L of LEVELS) {
  if (L.mode === 'build') {
    for (const p of placementsOf(L)) {
      const r = J.check(L.id, p);
      const v = V.levels[L.id].combos[keyOf(p)];
      if (r.pass !== v.eq) throw new Error('pass mismatch ' + L.id + keyOf(p));
      if (!r.pass) {
        if (J.situationOf(L.id, r.situation.facts) !== v.w) throw new Error('facts roundtrip');
        if (r.original.ok === r.yours.ok) throw new Error('no divergence');
        if ((r.kind === 'loose') !== (r.yours.ok && !r.original.ok)) throw new Error('kind');
      }
      const s = J.sentence(L.id, p);
      if (!s.ready || s.text !== r.sentence) throw new Error('sentence');
      n++;
    }
  } else {
    let wins = 0;
    for (let w = 0; w < L.worlds; w++) {
      const r = J.judge(L.id, J.factsOf(L.id, w));
      if (r.w !== w) throw new Error('w roundtrip');
      if (r.caught) wins++;
      n++;
    }
    if (wins !== Number(V.levels[L.id].winning)) throw new Error('wins ' + wins);
  }
}
for (const L of LEVELS) for (let w = 0; w < L.worlds; w++) if (J.situationOf(L.id, J.factsOf(L.id, w)) !== w) throw new Error('roundtrip ' + L.id + ' ' + w);
const show = (x) => console.log(JSON.stringify(x, null, 1).slice(0, 900));
show(J.check('L2', ['dA', 'kE']));
show(J.check('L2', ['kE', 'dA']));
show(J.judge('L6', 8));
console.log(J.sentence('L2', ['kE', 'kA']));
console.log(J.sentence('L4', [null, 'paid']).text, '|', J.sentence('L2', [null, null]).text);
const rec = J.recorder();
rec.enter('L1'); rec.submitBuild('L1', J.check('L1', ['some', 'did'])); rec.submitBuild('L1', J.check('L1', ['all', 'did']));
rec.enter('L5'); rec.submitHunt('L5', J.judge('L5', 7)); rec.hint('L5'); rec.submitHunt('L5', J.judge('L5', 273));
rec.setSurvey('prefer', '差不多');
console.log(rec.text());
console.log('全部调用', n, '次，没有报错');
