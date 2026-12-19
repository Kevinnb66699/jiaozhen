// 找反例三关给网页的数据：单独一页（build/build-refute.mjs，第 1–3 关）和接在第四章后面（build/build-ai.mjs，第 30–32 关）都用。
// 表和定理来自 build/refute-demo.json（node build/build-refute.mjs --demo 用 Lean 重算）。网页只拿玩家看得到的东西。
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { REFUTE_LEVELS } from '../src/levels-refute.mjs';

export const REFUTE_FILE = join(fileURLToPath(new URL('../', import.meta.url)), 'build/refute-demo.json');

// firstNo：第一关的关号（不给就用关卡里写的 1、2、3）
export function refuteLevels({ firstNo } = {}) {
  if (!existsSync(REFUTE_FILE)) throw new Error('没有 build/refute-demo.json，先 LEAN=… node build/build-refute.mjs --demo');
  const saved = JSON.parse(readFileSync(REFUTE_FILE, 'utf8'));
  return REFUTE_LEVELS.map((L, k) => {
    const r = (saved.claims || {})[L.id];
    if (!r) throw new Error(`build/refute-demo.json 里没有 ${L.id} 的表，用 node build/build-refute.mjs --demo 重算`);
    const ids = new Set(L.claims.map((c) => c.id));
    if (r.claims.length !== L.claims.length || r.claims.some((c) => !ids.has(c.id))) throw new Error(`${L.name}的说法改过了，用 node build/build-refute.mjs --demo 重算`);
    return {
      id: L.id, no: firstNo == null ? L.no : firstNo + k, mode: L.mode, name: L.name, art: L.art, scene: L.scene, aiSays: L.aiSays, task: L.task,
      hints: L.hints, quipDefault: L.quipDefault, text: L.text,
      people: L.people.map((p) => ({ id: p.id, name: p.name })),
      attrs: L.attrs.map((a) => ({ id: a.id, on: a.on, off: a.off, ask: a.ask, icon: a.icon, iconOff: a.iconOff })),
      worlds: r.worlds, known: r.known, facts: r.facts, claims: r.claims, theorems: r.theorems, rounds: L.rounds,
    };
  });
}
