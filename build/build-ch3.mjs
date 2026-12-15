// 打包第三章样品：dist/jiaozhen-ch3-sample.html（D 版界面，前两章二十关后面接上第三章五关：第 21–25 关，打开就停在第 21 关）。
// 现在给人试玩的二十关（dist/jiaozhen-v2-d.html）不受影响。
//   1. 判定接口 dist/jiaozhen-engine-ch3.js：前两章的判定（lean/verdicts.json）加上第三章的（lean/ch3-verdicts.json），见 build/engine-full.mjs；
//   2. 用 build/build-d.mjs 打成单文件。样品打开时是预览（和 ?s= 一样），不读也不写试玩记录；记录的键也和正式版分开。
// 三章连起来的完整版见 build/build-full.mjs。
// 用法：先跑 build/gen-ch3.mjs（改了 src/levels-ch3.mjs 以后），再跑 node build/build-ch3.mjs
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { writeFullEngine, CH3_STATES } from './engine-full.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
writeFullEngine('dist/jiaozhen-engine-ch3.js', '第三章样品');

execFileSync(process.execPath, [root + 'build/build-d.mjs'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    JZ_ENGINE: 'dist/jiaozhen-engine-ch3.js',
    JZ_OUT: 'dist/jiaozhen-ch3-sample.html',
    JZ_KEY: 'jiaozhen-d-ch3-sample',
    JZ_START: 'L21',
    JZ_STATES: CH3_STATES.join(','),
    JZ_TITLE: '较真 · 第三章：说服较真',
    JZ_DESC: '中文逻辑解谜小游戏《较真》第三章“说服较真”（第 21–25 关：生日、光荣榜、倒垃圾、钥匙和门、握手）。玩家挑理由卡放进“因为……所以……”，较真照着写证明，交给 Lean 检查：理由不对、理由不一定、理由不够，或者说服成功。',
  },
});
