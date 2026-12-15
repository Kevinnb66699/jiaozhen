// 打包第 2 版：
//   dist/jiaozhen-v2.html    能直接玩的单文件（参考界面，离线也能打开）
//   dist/jiaozhen-engine.js  判定接口单文件，给 Claude Design 的设计稿接上真实判定用（window.Jiaozhen）
//   dist/jiaozhen-data.json  全部文案和 Lean 判定的数据版（说准它关的每一句、挑错关的对错表）
// 用法：node build/build.mjs [verdicts.json，默认 lean/verdicts.json]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LEVELS, placementsOf, keyOf } from '../src/levels.mjs';
import { makeEngine } from '../src/engine.mjs';

const root = fileURLToPath(new URL('../', import.meta.url)); // 路径里有空格或中文时也能用
const read = (p) => readFileSync(root + p, 'utf8');
const verdictsText = readFileSync(process.argv[2] || root + 'lean/verdicts.json', 'utf8');
const VERDICTS = JSON.parse(verdictsText);

const strip = (src, name) => {
  const out = src
    .replace(/^import\s[\s\S]*?\sfrom\s+['"][^'"]+['"];[ \t]*$/gm, '')
    .replace(/^export (const|function) /gm, '$1 ');
  if (/^\s*(export|import)\b/m.test(out)) throw new Error(`${name} 里还有没处理的 import/export`);
  return out;
};
const core = `const VERDICTS = ${verdictsText.trim()};\n${strip(read('src/levels.mjs'), 'levels.mjs')}\n${strip(read('src/engine.mjs'), 'engine.mjs')}`;
const safe = (js) => js.replace(/<\/script/gi, '<\\/script');

// 1. 能玩的单文件
const js = `(() => {\n'use strict';\n${core}\nconst J = makeEngine(VERDICTS);\n(() => {\n${read('src/app.js')}\n})();\n})();`;
const html = read('src/index.template.html')
  .replace('/*__CSS__*/', () => read('src/style.css'))
  .replace('/*__JS__*/', () => safe(js));
mkdirSync(root + 'dist', { recursive: true });
writeFileSync(root + 'dist/jiaozhen-v2.html', html);

// 2. 判定接口单文件
const engine = `// 《较真》判定接口（第 2 版），由 build/build.mjs 生成，请勿手改。
// 用法：<script src="jiaozhen-engine.js"></script> 之后用 window.Jiaozhen。接口说明见 README.md。
// 判定数据：${VERDICTS.lean}，${VERDICTS.theorems} 条定理，生成于 ${VERDICTS.generatedAt}。
(function (root) {
'use strict';
${core}
root.Jiaozhen = makeEngine(VERDICTS);
})(typeof window !== 'undefined' ? window : globalThis);
`;
writeFileSync(root + 'dist/jiaozhen-engine.js', engine);

// 3. 数据版
const J = makeEngine(VERDICTS);
const data = {
  about: '《较真》第 2 版的全部文案和 Lean 判定。说准它关列出每一种拼法的结果；挑错关给出每种情况下原话和较真说法的对错表（第 w 个字符是情况 w）。',
  meta: J.meta, labels: J.labels, text: J.text, levels: J.levels,
  build: Object.fromEntries(LEVELS.filter((L) => L.mode === 'build').map((L) => [L.id,
    Object.fromEntries(placementsOf(L).map((p) => [keyOf(p), { placement: p, ...J.check(L.id, p) }]))])),
  hunt: Object.fromEntries(LEVELS.filter((L) => L.mode === 'hunt').map((L) => [L.id, {
    originalTable: VERDICTS.levels[L.id].intentTbl, aiTable: VERDICTS.levels[L.id].aiTbl, winning: Number(VERDICTS.levels[L.id].winning),
  }])),
};
writeFileSync(root + 'dist/jiaozhen-data.json', JSON.stringify(data, null, 1));

const kb = (s) => `${(Buffer.byteLength(s) / 1024).toFixed(1)} KB`;
console.log(`已生成 dist/jiaozhen-v2.html（${kb(html)}）、dist/jiaozhen-engine.js（${kb(engine)}）、dist/jiaozhen-data.json（${kb(JSON.stringify(data, null, 1))}）`);
