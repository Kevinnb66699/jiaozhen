#!/usr/bin/env node
// 打包“找反例”三关的网页 dist/jiaozhen-refute.html（一个文件，双击就能玩，不用服务器）。关卡在 src/levels-refute.mjs。
//
//   node build/build-refute.mjs                 用 build/refute-demo.json 里存好的表和定理打包
//   LEAN=… node build/build-refute.mjs --demo   先重算再打包：较真每句话、场景每件事的表和定理，用真 Lean 算一遍、查一遍
//                                               （server/ai/claims.mjs），存进 build/refute-demo.json
//   JZ_OUT=dist/别的名字.html …                 换输出文件
//
// 网页代码和 AI 关共用 src/ai/page.*（mode 'claims' 是找反例的画法）。较真的话是事先想好的，玩家摆的每种情况对不对，
// 查的是打包时 Lean 算好的表，所以这一页不联网，也不调 Claude。
import { ART } from './jz-art.mjs';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { CLAIM_TEXT, REFUTE_LEVELS } from '../src/levels-refute.mjs';
import { REFUTE_FILE as DEMO_FILE, refuteLevels } from './refute-data.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const OUT = join(root, process.env.JZ_OUT || 'dist/jiaozhen-refute.html');

async function recompute() {
  if (!process.env.LEAN) console.warn('没设 LEAN，用 PATH 里的 lean');
  const { computeClaims } = await import('../server/ai/claims.mjs');
  const out = { made: new Date().toISOString(), claims: {} };
  for (const L of REFUTE_LEVELS) {
    const r = await computeClaims(L);
    delete r.leanSource;
    out.claims[L.id] = r;
    console.log(`  ${L.name}：较真 ${r.claims.length} 句（没毛病 ${r.claims.filter((c) => c.valid).length} 句），${r.theorems} 条定理，Lean ${r.leanMs} 毫秒`);
  }
  writeFileSync(DEMO_FILE, JSON.stringify(out, null, 1));
  console.log(`表和定理：${DEMO_FILE}`);
}

if (process.argv.includes('--demo') || !existsSync(DEMO_FILE)) await recompute();
// 网页只拿玩家看得到的东西（build/refute-data.mjs）
const levels = refuteLevels();
const data = { levels, text: CLAIM_TEXT };
const LS = String.fromCharCode(0x2028), PS = String.fromCharCode(0x2029);
const json = JSON.stringify(data).replace(/</g, '\\u003c').split(LS).join('\\u2028').split(PS).join('\\u2029');
const src = (f) => readFileSync(join(root, 'src/ai', f), 'utf8');
let html = src('page.html');
const put = (mark, text) => {
  if (!html.includes(mark)) throw new Error(`page.html 里没有 ${mark}`);
  html = html.split(mark).join(text);
};
put('/*TITLE*/', '较真 · 找反例');
// 页面说明（claude.ai 上搜得到的那句）换成这一页的
const names = REFUTE_LEVELS.map((L) => L.name).join('、');
html = html.replace(/<meta name="claude:search" content="[^"]*">/, `<meta name="claude:search" content="《较真》“找反例”玩法：手机竖屏的中文逻辑解谜小游戏。爱较真的小机器人一句句下结论（${names}三关），玩家在情况图上点一点，摆出和场景对得上、他的话却不成立的情况；每句话有没有漏洞都事先用 Lean 查过。这一页不用联网。黑白灰加朱红的简洁界面。">`);
put('/*CSS*/', src('page.css'));
put('/*DATA*/', json);
put('/*JS*/', ('window.JZ_ART = ' + JSON.stringify(ART) + ';\n' + src('page.js')).replace(/<\/script/gi, '<\\/script'));
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, html);
console.log(`找反例的网页：${OUT}（${(html.length / 1024).toFixed(0)} KB，${levels.length} 关，${levels.reduce((n, l) => n + l.theorems, 0)} 条定理）`);
