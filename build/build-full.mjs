// 打包完整版：dist/jiaozhen-full.html（D 版界面，三章 25 关一个文件，双击就能玩，不用联网）。
//   第一章 第 1–10 关、第二章 第 11–20 关：说准它、挑错；第三章 第 21–25 关：说服较真。
// 试玩记录存在浏览器里，键和二十关的试玩版一样（jiaozhen_d_v2，以前的 jiaozhen-d-v2 会自动搬过来）：同一个浏览器里玩完前二十关的人，
// 打开完整版直接“继续第 21 关”（engine.mjs 的 upgrade 会给存着的记录补上新关）。
// 给人试玩的二十关（dist/jiaozhen-v2-d.html）照旧由 build/build-d.mjs 单独打包，不受影响。
// 第四章 AI 关（第 26–29 关）和后面的找反例（第 30–32 关）是另一个网页（build/build-ai.mjs 打包）。和游戏放在同一个网站上时
// （play.s2i2.si、server/server.mjs），第 25 关过了接着去 AI 关，都玩完回到这里的结束页；双击打开的文件照旧 25 关就到结束页。
// 用法：先跑 build/gen.mjs 和 build/gen-ch3.mjs（改了关卡以后），再跑 node build/build-full.mjs
//   JZ_LOG_URL=https://…/api/log node build/build-full.mjs   每次作答都把试玩记录发到这个地址（见 server/README.md）；不给就不发。
//   新手指引（src/guide/）默认放 src/guide/variant.mjs 选的那一版；JZ_GUIDE=A,B,C 三版都放（地址加 ?guide=B 换着看），JZ_GUIDE= 空着不放。
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { writeFullEngine, CH3_STATES } from './engine-full.mjs';
import { AI_LEVELS, AI_TEXT } from '../src/levels-ai.mjs';
import { REFUTE_LEVELS, REFUTE_FIRST_NO, CLAIM_TEXT } from '../src/levels-refute.mjs';
import GUIDE_DEFAULT from '../src/guide/variant.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
writeFullEngine('dist/jiaozhen-engine-full.js', '完整版，三章 25 关');

execFileSync(process.execPath, [root + 'build/build-d.mjs'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    JZ_ENGINE: 'dist/jiaozhen-engine-full.js',
    JZ_OUT: process.env.JZ_OUT || 'dist/jiaozhen-full.html',
    JZ_GUIDE: process.env.JZ_GUIDE ?? GUIDE_DEFAULT, // 新手指引（src/guide/），JZ_GUIDE= 空着就不放
    JZ_STATES: CH3_STATES.join(','),
    // 第四章 AI 关和找反例（另一个网页 dist/jiaozhen-ai.html）：放在服务器上、网页里有 <meta name="jz-ai-page"> 时，第 25 关后面接着玩（见 build-d.mjs 的 AI_LINK_LOGIC）
    JZ_AI_LEVELS: JSON.stringify([
      ...AI_LEVELS.map((L) => ({ id: L.id, n: L.no, name: L.name, tag: AI_TEXT.tag })),
      ...REFUTE_LEVELS.map((L, k) => ({ id: L.id, n: REFUTE_FIRST_NO + k, name: L.name, tag: CLAIM_TEXT.tag })),
    ]),
    JZ_TITLE: '较真 · 完整版（三章 25 关）',
    JZ_DESC: '中文逻辑解谜小游戏《较真》完整版，三章 25 关。第一、二章：把下方的词语积木拖进句子，把一句日常的话说准；或者在格子和开关上摆出一种情况，挑出较真说法里的错。第三章：挑理由卡说服较真，较真照着写证明。所有对错都由 Lean 事先算好并检查。',
  },
});
