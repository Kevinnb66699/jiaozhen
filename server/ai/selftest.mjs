#!/usr/bin/env node
// 设好 key 以后跑一下，看 AI 关能不能用：Lean 装好没有、SDK 装好没有、key 能不能用，再真的让较真读一句话（会花一点点钱，几美分）。
//
//   node --env-file=server/claude-key.txt server/ai/selftest.mjs   （key 写在 server/claude-key.txt 里时；要 Node 20 以上）
//   node server/ai/selftest.mjs                                    （key 已经在环境变量 ANTHROPIC_API_KEY 里时）
//   node --env-file=server/claude-key.txt server/ai/selftest.mjs "你自己写的理由……"   （换一句话试）
//
// 不会把 key 打印出来。
import { VASE } from '../../src/levels-ai.mjs';
import { leanVersion, leanBin } from './lean.mjs';
import { persuadeAll } from './persuade.mjs';

const L = VASE;
const text = process.argv[2] || '小明和小红手上都没有口子，谁打碎了花瓶谁手上就有口子，所以不是小明也不是小红。花瓶是他们中的一个人打碎的，那就只能是小刚。';
const say = (s) => console.log(s);

say('1. Lean');
const lean = await leanVersion();
if (!lean.ok) {
  say(`   ✗ 找不到能用的 Lean（${leanBin()}）。装法见 server/README.md 的“AI 关”；装好了就用环境变量 LEAN 指过去。\n   ${lean.error || ''}`);
  process.exit(1);
}
say(`   ✓ Lean ${lean.version}`);

say('2. Claude 的 SDK');
try {
  await import('@anthropic-ai/sdk');
  say('   ✓ 装好了');
} catch (e) {
  say('   ✗ 还没装：在 源码/server 里运行 npm install');
  process.exit(1);
}

const claude = await import('./claude.mjs');
say('3. key');
const ks = claude.keyStatus();
say(`   ${{ ok: '✓', odd: '!', empty: '✗', none: '·' }[ks]} ${claude.KEY_NOTES[ks]}`);

say(`4. 让较真（${claude.MODEL()}）读一句话：\n   “${text}”`);
const t0 = Date.now();
const events = await persuadeAll(L, text, { ai: claude });
const get = (s) => events.find((e) => e.stage === s);
const err = get('error');
if (err) {
  say(`   ✗ ${err.message}（${err.code}）\n   ${err.detail || ''}`);
  if (err.code === 'NOKEY') say('   key 要放在环境变量 ANTHROPIC_API_KEY 里：写进 server/claude-key.txt，再用 node --env-file=server/claude-key.txt 启动，见 server/README.md 的“AI 关”。');
  if (err.code === 'AUTH') say('   Claude 不认这个 key：看看 server/claude-key.txt 里贴的是不是完整的 key（sk-ant- 开头），或者在 Claude Console 里重新建一个。');
  process.exit(1);
}
const f = get('formal'), v = get('verdict'), w = get('words'), p = get('proof'), d = get('done');
say('   较真是这么理解的：');
f.statements.forEach((s, k) => say(`     ${s.role === 'step' ? '所以' : '因为'} ${s.reading}${s.lean ? `    [${s.lean}]` : ''}    → ${v.statements[k].status || '-'}`));
say(`   结果：${v.title}${v.missing ? `（${v.missing}）` : ''}`);
if (w) say(`   较真说：${w.sit}${w.by === 'fallback' ? '（Claude 没讲出来，用的是备用说法）' : ''}`);
if (p) say(`   证明：${p.by === 'ai' ? '较真照你的话写的，Lean 通过' : '较真没写出来，改成一种种情况查（decide），Lean 通过'}\n   ${p.proofText}\n   较真：${p.quip}`);
const u = d.usage;
// Opus 5.5：输入每百万 token 4 美元，读缓存 0.2 美元，写缓存 5 美元，输出 20 美元
const usd = (u.input * 4 + u.cacheRead * 0.2 + u.cacheWrite * 5 + u.output * 20) / 1e6;
say(`   用时 ${((Date.now() - t0) / 1000).toFixed(1)} 秒（Lean ${(d.leanMs / 1000).toFixed(1)} 秒），问了 Claude ${u.calls} 次，输入 ${u.input + u.cacheRead + u.cacheWrite} token，输出 ${u.output} token，`
  + `大约 ${usd.toFixed(3)} 美元（按 Opus 5.5 的价格估算，以账单为准）`);
say('✓ AI 关能用了。启动服务器后打开 http://服务器地址:8080/ai');
