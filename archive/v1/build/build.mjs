// 把关卡定义、页面逻辑、样式和 Lean 判定数据打包成一个独立的 HTML 文件（离线也能打开）。
// 用法：node build/build.mjs [verdicts.json，默认 lean/verdicts.json] [输出文件，默认 jiaozhen.html]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const verdictsPath = process.argv[2] || root + 'lean/verdicts.json';
const outPath = process.argv[3] || root + 'jiaozhen.html';
const read = (p) => readFileSync(root + p, 'utf8');

const levels = read('src/levels.mjs').replace(/^export (const|function) /gm, '$1 ');
if (/^\s*export\b/m.test(levels)) throw new Error('levels.mjs 里还有没处理的 export');
const verdicts = readFileSync(verdictsPath, 'utf8');
JSON.parse(verdicts);
const js = `(() => {\n'use strict';\nconst VERDICTS = ${verdicts};\n${levels}\n${read('src/app.js')}\n})();`;
const html = read('src/index.template.html')
  .replace('/*__CSS__*/', () => read('src/style.css'))
  .replace('/*__JS__*/', () => js.replace(/<\/script/gi, '<\\/script'));
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, html);
console.log(`已生成 ${outPath}（${(Buffer.byteLength(html) / 1024).toFixed(1)} KB）`);
