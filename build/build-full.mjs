// 打包完整版：dist/jiaozhen-full.html（D 版界面，三章 25 关一个文件，双击就能玩，不用联网）。
//   第一章 第 1–10 关、第二章 第 11–20 关：说准它、挑错；第三章 第 21–25 关：说服较真。
// 试玩记录存在浏览器里，键和二十关的试玩版一样（jiaozhen_d_v2，以前的 jiaozhen-d-v2 会自动搬过来）：同一个浏览器里玩完前二十关的人，
// 打开完整版直接“继续第 21 关”（engine.mjs 的 upgrade 会给存着的记录补上新关）。
// 给人试玩的二十关（dist/jiaozhen-v2-d.html）照旧由 build/build-d.mjs 单独打包，不受影响。
// 用法：先跑 build/gen.mjs 和 build/gen-ch3.mjs（改了关卡以后），再跑 node build/build-full.mjs
//   JZ_LOG_URL=https://…/api/log node build/build-full.mjs   每次作答都把试玩记录发到这个地址（见 server/README.md）；不给就不发。
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { writeFullEngine, CH3_STATES } from './engine-full.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
writeFullEngine('dist/jiaozhen-engine-full.js', '完整版，三章 25 关');

execFileSync(process.execPath, [root + 'build/build-d.mjs'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    JZ_ENGINE: 'dist/jiaozhen-engine-full.js',
    JZ_OUT: process.env.JZ_OUT || 'dist/jiaozhen-full.html',
    JZ_STATES: CH3_STATES.join(','),
    JZ_TITLE: '较真 · 完整版（三章 25 关）',
    JZ_DESC: '中文逻辑解谜小游戏《较真》完整版，三章 25 关。第一、二章：把下方的词语积木拖进句子，把一句日常的话说准；或者在格子和开关上摆出一种情况，挑出较真说法里的错。第三章：挑理由卡说服较真，较真照着写证明。所有对错都由 Lean 事先算好并检查。',
  },
});
