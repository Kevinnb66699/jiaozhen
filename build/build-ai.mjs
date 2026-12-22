#!/usr/bin/env node
// 打包 AI 关的网页 dist/jiaozhen-ai.html（第四章，第 26 关起，一个文件，离线也能打开）。
// AI 关后面接着找反例三关（第 30–32 关，src/levels-refute.mjs；表和定理来自 build/refute-demo.json，见 build/refute-data.mjs）。
//
//   node build/build-ai.mjs                 用 build/ai-demo.json 里存好的演示数据打包
//   LEAN=… node build/build-ai.mjs --demo   先把演示的几句话用“模拟的较真 + 真 Lean”重新跑一遍，存进 build/ai-demo.json，再打包
//   JZ_OUT=dist/别的名字.html …             换输出文件
//   新手指引（src/guide/）默认放 src/guide/variant.mjs 选的那一版；JZ_GUIDE=A,B,C 三版都放，JZ_GUIDE= 空着不放
//
// 同一个文件两种用法：
//   - 服务器放它时（GET /ai）会加上 <meta name="jz-ai" content="/api/ai">，玩家写什么都行，较真（Claude）现场读，Lean 现场查；
//   - 双击打开或放在 claude.ai 上是演示版：每关只能试下面 DEMO 里的几句话。判定、情况图、Lean 证明都是真 Lean 跑出来的，
//     较真说的话（sit、proofText、quip）是这里事先写好的，模仿 Claude 会说的样子。
// 和主游戏放在一起时（play.s2i2.si、server/server.mjs），服务器还会加 <meta name="jz-home" content="主游戏的地址">：
// 网页左上角能回主游戏，最后一关过了回主游戏的结束页（见 src/ai/page.js）。
import { ART } from './jz-art.mjs';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { AI_LEVELS, AI_TEXT, worldCount } from '../src/levels-ai.mjs';
import { REFUTE_FIRST_NO } from '../src/levels-refute.mjs';
import { refuteLevels } from './refute-data.mjs';
import GUIDE_DEFAULT from '../src/guide/variant.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const OUT = join(root, process.env.JZ_OUT || 'dist/jiaozhen-ai.html');
const DEMO_FILE = join(root, 'build/ai-demo.json');

// 每关演示的几句话（关卡 id → 几句）。按玩家通常的思路排：先乱说，再一步步补全。
export const DEMO = { A1: [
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
],
// kind：应该判成什么（重算演示时核对）
A2: [
  { id: 'like', kind: 'outside', label: '小刚最爱公园', text: '小刚最喜欢去公园了，他肯定去了。',
    sit: '谁喜欢公园，场景里一个字都没提。再说，喜欢去也不一定真去了呀。' },
  { id: 'red', kind: 'derived', label: '小红去了', text: '小红去了公园，所以小刚也去了。',
    sit: '场景里可没直接说小红去了公园。你是怎么知道她去了的？' },
  { id: 'gap', kind: 'gap', label: '跳过小红的话', text: '小明去了公园，所以小红也去了，那么小刚也去了。',
    sit: '说不定小明去了，小红却临时有事，待在家里没去。' },
  { id: 'short', kind: 'short', label: '补上小红的话', text: '小明去了公园。小红说小明去她就去，所以小红也去了。所以小刚也去了。',
    sit: '说不定小红去了，小刚却临时变卦，一个人在家看电视。' },
  { id: 'pass', kind: 'pass', label: '完整的推理', text: '小明去了公园。小红说小明去她就去，所以小红也去了。小刚说小红去他就去，所以小刚也去了。',
    proofText: '较真照你的话写了证明：小明去了；小明去，小红就去，所以小红去了；小红去，小刚就去，所以小刚也去了。',
    quip: '好吧，一个跟着一个，小刚跑不掉了。我服了。' },
  { id: 'false', kind: 'false', label: '小明没去', text: '小明没去公园。',
    sit: '场景里说得清清楚楚：后来小明去了公园。' },
],
A3: [
  { id: 'far', kind: 'outside', label: '小刚家最远', text: '小刚家离学校最远，他肯定迟到了。',
    sit: '谁家远谁家近，场景里没说。再说家远的人早点出门，也不一定迟到呀。' },
  { id: 'bus', kind: 'unsure', label: '小刚坐公交', text: '小刚是坐公交来的，坐公交的都迟到了，所以小刚迟到了。',
    sit: '你怎么知道小刚坐的是公交？说不定他是骑车来的。' },
  { id: 'short', kind: 'short', label: '只说了公交', text: '坐公交的人都迟到了，所以小刚迟到了。',
    sit: '说不定小刚是骑车来的，雨再大他也骑得飞快，一点没迟到。' },
  { id: 'all', kind: 'circular', label: '大家都迟到了', text: '大家都迟到了，所以小刚也迟到了。',
    sit: '“大家都迟到了”，那不就包括小刚吗？这正是你要我信的话，换个说法而已。' },
  { id: 'pass', kind: 'pass', label: '两种都迟到', text: '小刚不是坐公交就是骑车来的。坐公交的都迟到了，骑车的也都迟到了，所以小刚肯定迟到了。',
    proofText: '较真照你的话写了证明：小刚要么坐公交，要么骑车。坐公交的都迟到了，骑车的也都迟到了，两种情况小刚都迟到了。',
    quip: '好吧，不管小刚怎么来，都躲不过这场雨。我服了。' },
  { id: 'false', kind: 'false', label: '小刚没迟到', text: '小刚没有迟到。',
    sit: '场景里说了，坐公交的迟到了，骑车的也迟到了。小刚怎么来都得迟到。' },
],
A4: [
  { id: 'cream', kind: 'outside', label: '小刚嘴上有奶油', text: '小刚嘴上有奶油，肯定是他吃的。',
    sit: '谁嘴上有奶油，场景里可没说。你是不是自己想象的？' },
  { id: 'trust', kind: 'stepfalse', label: '信了小刚的话', text: '小刚说不是他吃的，所以不是小刚。',
    sit: '三个人里只有一个人说了真话，小刚说的偏偏是假话。他的话可不能全信。' },
  { id: 'lie', kind: 'derived', label: '小刚说了假话', text: '小刚说的是假话，所以是他吃的。',
    sit: '场景里可没直接说小刚说的是假话。你是怎么知道的？' },
  { id: 'gap', kind: 'gap', label: '只看小刚的话', text: '小刚说不是他吃的。只有一个人说了真话，所以小刚说的是假话，所以是小刚吃的。',
    sit: '说不定是小明吃的。那小刚说“不是我吃的”就是真话，他就是那个唯一说真话的人。' },
  { id: 'pass', kind: 'pass', label: '完整的推理', text: '小明说是小红吃的，小红说不是她吃的，这两句话正好相反，所以他俩里正好有一个人说了真话。只有一个人说了真话，所以小刚说的是假话。小刚说不是他吃的，所以就是小刚吃的。',
    proofText: '较真照你的话写了证明：小明和小红的话正好相反，一定一真一假；只有一个人说真话，所以小刚说的是假话；他说“不是我吃的”是假话，那就是他吃的。',
    quip: '好吧，小刚这句“不是我吃的”，偏偏是句假话。我服了。' },
  { id: 'circular', kind: 'circular', label: '直接说是小刚', text: '就是小刚偷吃的。',
    sit: '“是小刚偷吃的”，这不就是你要我信的话吗？拿它当理由可不行。' },
],
};

async function runDemo(only) {
  if (!process.env.LEAN) console.warn('没设 LEAN，用 PATH 里的 lean');
  const { persuadeAll } = await import('../server/ai/persuade.mjs');
  const mock = await import('../server/ai/mock.mjs');
  const old = existsSync(DEMO_FILE) ? JSON.parse(readFileSync(DEMO_FILE, 'utf8')) : {};
  const levels = old.levels || {};
  for (const L of AI_LEVELS) {
    if (only && !only.includes(L.id) && levels[L.id]) continue;
    const out = [];
    for (const d of DEMO[L.id] || []) {
      const events = (await persuadeAll(L, d.text, { ai: mock })).map((ev) => {
        if (ev.stage === 'words' && d.sit) return { ...ev, sit: d.sit, by: 'ai' };
        if (ev.stage === 'proof') return { ...ev, proofText: d.proofText || ev.proofText, quip: d.quip || ev.quip };
        if (ev.stage === 'done') return { stage: 'done' };
        return ev;
      });
      const err = events.find((e) => e.stage === 'error');
      if (err) throw new Error(`第 ${L.no} 关演示“${d.label}”出错：${err.code} ${err.detail}`);
      const v = events.find((e) => e.stage === 'verdict');
      if (d.kind && v.kind !== d.kind) throw new Error(`第 ${L.no} 关演示“${d.label}”应该判成 ${d.kind}，判成了 ${v.kind}`);
      console.log(`  第 ${L.no} 关 ${d.label}：${v.kind}`);
      out.push({ id: d.id, label: d.label, text: d.text, kind: v.kind, events });
    }
    levels[L.id] = out;
  }
  writeFileSync(DEMO_FILE, JSON.stringify({ made: new Date().toISOString(), levels }, null, 1));
  console.log(`演示数据：${DEMO_FILE}`);
}

// --demo 重算全部；--demo=A2,A3 只重算这几关（别的关用存好的）
const arg = process.argv.find((a) => a === '--demo' || a.startsWith('--demo='));
let saved = existsSync(DEMO_FILE) ? JSON.parse(readFileSync(DEMO_FILE, 'utf8')) : null;
// 2026-12-19 以前的 ai-demo.json 只有第 26 关：{ level: 'A1', demo: [...] }
if (saved && !saved.levels && Array.isArray(saved.demo)) saved = { made: saved.made, levels: { [saved.level]: saved.demo } };
const lack = AI_LEVELS.filter((L) => !(saved && saved.levels && saved.levels[L.id]) && (DEMO[L.id] || []).length).map((L) => L.id);
if (arg || lack.length) {
  if (saved) writeFileSync(DEMO_FILE, JSON.stringify(saved, null, 1)); // 旧格式先存成新格式，--demo=A2 时第 26 关就不用重算
  await runDemo(arg === '--demo' ? null : arg ? arg.slice(7).split(',') : lack);
  saved = JSON.parse(readFileSync(DEMO_FILE, 'utf8'));
}

// 网页只拿玩家看得到的东西（不给 Lean 写法、场景说的事等）
const aiLevels = AI_LEVELS.map((L) => ({
  id: L.id, no: L.no, name: L.name, art: L.art, scene: L.scene, original: L.original, conclusion: L.conclusion, aiSays: L.aiSays,
  task: L.task, placeholder: L.placeholder, maxLen: L.maxLen, hints: L.hints, quipDefault: L.quipDefault,
  people: L.people.map((p) => ({ id: p.id, name: p.name })), worlds: worldCount(L),
  demo: (saved.levels[L.id] || []).filter((d) => (DEMO[L.id] || []).some((x) => x.id === d.id)),
}));
// 找反例三关接在后面（mode 'claims'，文案用自己的 CLAIM_TEXT）
const refute = refuteLevels({ firstNo: REFUTE_FIRST_NO });
const levels = [...aiLevels, ...refute];
const data = { levels, text: AI_TEXT };
const LS = String.fromCharCode(0x2028), PS = String.fromCharCode(0x2029);
const json = JSON.stringify(data).replace(/</g, '\\u003c').split(LS).join('\\u2028').split(PS).join('\\u2029');
const src = (f) => readFileSync(join(root, 'src/ai', f), 'utf8');
let html = src('page.html');
const put = (mark, text) => {
  if (!html.includes(mark)) throw new Error(`page.html 里没有 ${mark}`);
  html = html.split(mark).join(text);
};
const first = levels[0], last = levels[levels.length - 1];
put('/*TITLE*/', levels.length > 1 ? `较真 · AI 关（第 ${first.no}–${last.no} 关）` : `较真 · 第 ${first.no} 关：${first.name}（AI 关）`);
// 新手指引（src/guide/，2026-12-19 起）：默认放 src/guide/variant.mjs 选的那一版；JZ_GUIDE=A,B,C 三版都放（第一个默认），JZ_GUIDE= 空着不放
const GUIDE = (process.env.JZ_GUIDE ?? GUIDE_DEFAULT).split(',').map((v) => v.trim().toUpperCase()).filter((v) => /^[ABC]$/.test(v));
const guideSrc = (f) => readFileSync(join(root, 'src/guide', f), 'utf8');
put('/*CSS*/', src('page.css') + (GUIDE.length ? '\n' + guideSrc('guide.css') : ''));
put('/*DATA*/', json);
put('/*JS*/', ('window.JZ_ART = ' + JSON.stringify(ART) + ';\n' + src('page.js') + (GUIDE.length ? `\n;window.JZ_GUIDE_CFG = ${JSON.stringify({ page: 'ai', variants: GUIDE })};\n` + guideSrc('guide.js') : '')).replace(/<\/script/gi, '<\\/script'));
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, html);
console.log(`AI 关的网页${GUIDE.length ? `（带新手指引 ${GUIDE.join('、')}）` : ''}：${OUT}（${(html.length / 1024).toFixed(0)} KB，${levels.length} 关：AI 关 ${aiLevels.length} 关（演示 ${aiLevels.map((l) => l.demo.length).join('+')} 句），找反例 ${refute.length} 关）`);
