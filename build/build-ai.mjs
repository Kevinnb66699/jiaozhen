#!/usr/bin/env node
// 打包 AI 关样品页 dist/jiaozhen-ai.html（一个文件，离线也能打开）。
//
//   node build/build-ai.mjs                 用 build/ai-demo.json 里存好的演示数据打包
//   LEAN=… node build/build-ai.mjs --demo   先把演示的几句话用“模拟的较真 + 真 Lean”重新跑一遍，存进 build/ai-demo.json，再打包
//   JZ_OUT=dist/别的名字.html …             换输出文件
//
// 同一个文件两种用法：
//   - 服务器放它时（GET /ai）会加上 <meta name="jz-ai" content="/api/ai">，玩家写什么都行，较真（Claude）现场读，Lean 现场查；
//   - 双击打开或放在 claude.ai 上是演示版：只能试下面 DEMO 里的几句话。判定、情况图、Lean 证明都是真 Lean 跑出来的，
//     较真说的话（sit、proofText、quip）是这里事先写好的，模仿 Claude 会说的样子。
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { VASE, AI_TEXT, worldCount } from '../src/levels-ai.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const OUT = join(root, process.env.JZ_OUT || 'dist/jiaozhen-ai.html');
const DEMO_FILE = join(root, 'build/ai-demo.json');
const L = VASE;

// 演示的几句话。按玩家通常的思路排：先乱说，再一步步补全。
export const DEMO = [
  { id: 'naughty', label: '小刚最调皮', text: '小刚最调皮，肯定是他打碎的。',
    sit: '谁调皮谁不调皮，场景里一个字都没提。再说，调皮的人也不一定打碎花瓶呀。' },
  { id: 'cut', label: '小刚手上有口子', text: '小刚手上有口子，所以是他打碎的。',
    sit: '场景里可没说小刚手上有口子。妈妈只看了小明和小红的手，你是怎么知道的？' },
  { id: 'gap', label: '只说了没口子', text: '小明和小红手上都没有口子，所以花瓶不是他们打碎的，那就是小刚。',
    sit: '说不定就是小明打碎的。他捡碎片的时候特别小心，手上一点口子都没有。' },
  { id: 'short', label: '补上打碎会划破手', text: '小明和小红手上都没有口子。谁打碎了花瓶，谁手上就会被划出口子。所以不是小明，也不是小红，那就是小刚。',
    sit: '说不定是窗外的风把花瓶吹倒的，三个人谁都没碰过它。那小刚也是清白的。' },
  { id: 'pass', label: '完整的推理', text: '小明和小红手上都没有口子，谁打碎了花瓶谁手上就有口子，所以不是小明也不是小红。花瓶是他们中的一个人打碎的，那就只能是小刚。',
    proofText: '较真照你的话写了证明：谁打碎花瓶谁手上就有口子，小明手上没有口子，所以不是小明；小红也一样。花瓶是他们三个里的一个人打碎的，不是小明、不是小红，那就只能是小刚。',
    quip: '好吧，小明、小红的手都好好的，不是他们，那就只能是小刚。我服了。' },
  { id: 'false', label: '是小明打碎的', text: '小明打碎了花瓶。',
    sit: '小明手上一点口子都没有，可谁打碎了花瓶谁手上就有口子，所以不是他。' },
  { id: 'circular', label: '直接说是小刚', text: '花瓶就是小刚打碎的。',
    sit: '“花瓶是小刚打碎的”，这不就是你要我信的话吗？拿它当理由，等于什么也没说。' },
];

async function runDemo() {
  if (!process.env.LEAN) console.warn('没设 LEAN，用 PATH 里的 lean');
  const { persuadeAll } = await import('../server/ai/persuade.mjs');
  const mock = await import('../server/ai/mock.mjs');
  const out = [];
  for (const d of DEMO) {
    const events = (await persuadeAll(L, d.text, { ai: mock })).map((ev) => {
      if (ev.stage === 'words' && d.sit) return { ...ev, sit: d.sit, by: 'ai' };
      if (ev.stage === 'proof') return { ...ev, proofText: d.proofText || ev.proofText, quip: d.quip || ev.quip };
      if (ev.stage === 'done') return { stage: 'done' };
      return ev;
    });
    const err = events.find((e) => e.stage === 'error');
    if (err) throw new Error(`演示“${d.label}”出错：${err.code} ${err.detail}`);
    const v = events.find((e) => e.stage === 'verdict');
    console.log(`  ${d.label}：${v.kind}`);
    out.push({ id: d.id, label: d.label, text: d.text, kind: v.kind, events });
  }
  writeFileSync(DEMO_FILE, JSON.stringify({ level: L.id, made: new Date().toISOString(), demo: out }, null, 1));
  console.log(`演示数据：${DEMO_FILE}`);
}

if (process.argv.includes('--demo') || !existsSync(DEMO_FILE)) await runDemo();
const demo = JSON.parse(readFileSync(DEMO_FILE, 'utf8')).demo;

// 网页只拿玩家看得到的东西（不给 Lean 写法、场景说的事等）
const level = {
  id: L.id, no: L.no, name: L.name, scene: L.scene, original: L.original, conclusion: L.conclusion, aiSays: L.aiSays,
  task: L.task, placeholder: L.placeholder, maxLen: L.maxLen, hints: L.hints, quipDefault: L.quipDefault,
  people: L.people.map((p) => ({ id: p.id, name: p.name })),
};
const data = { level, text: AI_TEXT, demo, worlds: worldCount(L) };
const LS = String.fromCharCode(0x2028), PS = String.fromCharCode(0x2029);
const json = JSON.stringify(data).replace(/</g, '\\u003c').split(LS).join('\\u2028').split(PS).join('\\u2029');
const src = (f) => readFileSync(join(root, 'src/ai', f), 'utf8');
let html = src('page.html');
const put = (mark, text) => {
  if (!html.includes(mark)) throw new Error(`page.html 里没有 ${mark}`);
  html = html.split(mark).join(text);
};
put('/*TITLE*/', `较真 · 第 ${L.no} 关：${L.name}（AI 关）`);
put('/*CSS*/', src('page.css'));
put('/*DATA*/', json);
put('/*JS*/', src('page.js').replace(/<\/script/gi, '<\\/script'));
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, html);
console.log(`AI 关样品页：${OUT}（${(html.length / 1024).toFixed(0)} KB，演示 ${demo.length} 句）`);
