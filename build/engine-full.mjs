// 三章 25 关的判定接口：前两章的二十关（src/levels.mjs，判定在 lean/verdicts.json），
// 后面接上第三章“说服较真”五关（src/levels-ch3.mjs，判定在 lean/ch3-verdicts.json）。
// build/build-full.mjs（完整版）和 build/build-ch3.mjs（第三章样品）都用它。
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (p) => readFileSync(root + p, 'utf8');
const strip = (src, name) => {
  const out = src
    .replace(/^import\s[\s\S]*?\sfrom\s+['"][^'"]+['"];[ \t]*$/gm, '')
    .replace(/^export (const|function) /gm, '$1 ');
  if (/^\s*(export|import)\b/m.test(out)) throw new Error(`${name} 里还有没处理的 import/export`);
  return out;
};

// 第三章各关能用 ?s= 直接打开的画面（预览，不读写记录）
export const CH3_STATES = ['L21', 'L21-false', 'L21-short', 'L21-pass', 'L22', 'L22-unsure', 'L22-short', 'L22-pass',
  'L23', 'L23-false', 'L23-unsure', 'L23-short', 'L23-short2', 'L23-pass', 'L24', 'L24-false', 'L24-unsure', 'L24-short', 'L24-short2', 'L24-pass',
  'L25', 'L25-unsure', 'L25-short', 'L25-short2', 'L25-pass'];

// 写出判定接口（out 是相对源码根目录的路径），返回关卡数和定理数
export function writeFullEngine(out, label) {
  const main = JSON.parse(read('lean/verdicts.json'));
  const ch3 = JSON.parse(read('lean/ch3-verdicts.json'));
  const VERDICTS = { ...main, levels: { ...main.levels, ...ch3.levels }, ch3: { lean: ch3.lean, theorems: ch3.theorems, axioms: ch3.axioms, generatedAt: ch3.generatedAt } };
  const engine = `// 《较真》判定接口（${label}），由 build/engine-full.mjs 生成，请勿手改。
// 前两章：${main.theorems} 条定理；第三章：${ch3.theorems} 条定理（lean/Ch3.lean）。
(function (root) {
'use strict';
const VERDICTS = ${JSON.stringify(VERDICTS)};
${strip(read('src/levels.mjs'), 'levels.mjs')}
${strip(read('src/levels-ch3.mjs'), 'levels-ch3.mjs')}
${strip(read('src/engine.mjs'), 'engine.mjs')}
root.Jiaozhen = makeEngine(VERDICTS, [...LEVELS, ...CH3_LEVELS]);
})(typeof window !== 'undefined' ? window : globalThis);
`;
  writeFileSync(root + out, engine);
  return { theorems: main.theorems + ch3.theorems };
}
