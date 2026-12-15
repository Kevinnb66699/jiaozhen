// 模拟的较真：不调 Claude，用几条固定的说法翻译玩家的话。用在三处：
//   1. 自动测试（test/ai-check.mjs、test/play-ai.mjs）：不用 key 也能把整条路（翻译 → Lean → 判定 → 证明）走一遍；
//   2. 打包演示版（build/build-ai.mjs）：几句示范的话事先跑好，双击打开的文件和 claude.ai 上的页面也能看；
//   3. 服务器用 --ai-mock 启动时（网页上会写“模拟”）。
// 它只认花瓶这一关里常见的几种说法，认不出的话就跳过。判对错的照样是真 Lean。
import { worldWords, fallbackStory } from '../../src/levels-ai.mjs';

export const name = 'mock';

// “所以”后面的话是推出来的（step）；“也……”“还……”接着前一句的身份
const STEP = /^(所以|那么|那就|就是说|说明|因此|可见|于是|只能是|那只能|肯定是|一定是)/;
const SAME = /^(也|还|又|而且|并且|同时)/;
const OUTSIDE = [
  [/调皮|淘气|捣蛋/, '谁调皮谁不调皮，场景里没说。'],
  [/撒谎|说谎|骗人|老实/, '谁说没说谎，场景里没说。'],
  [/猫|狗/, '家里有没有猫狗，场景里没说。'],
  [/监控|摄像头|看见|看到|听见/, '谁看见了什么，场景里没说。'],
  [/不在家|在家|客厅里|房间/, '谁在哪儿，场景里没说。'],
];
const NOT_BROKE_BOTH = /不是(他俩|他们俩|他们|小明和小红|小明、小红)|(小明(和|、)?小红|他俩|他们俩)都?(没有?|不是).{0,2}(打碎|碰碎|弄碎)|不是小明.{0,6}小红/;
// [说法, 翻成的句子]。先写的先认。
const RULES = [
  [NOT_BROKE_BOTH, [{ reading: '小明没有打碎花瓶，小红也没有', lean: '¬ Broke w .xiaoming ∧ ¬ Broke w .xiaohong' }]],
  [/(小明(和|、)?小红|他俩|他们俩).{0,6}(没有?|不).{0,4}(口子|划破|伤)/,
    [{ reading: '小明手上没有口子', lean: '¬ Cut w .xiaoming' }, { reading: '小红手上没有口子', lean: '¬ Cut w .xiaohong' }]],
  [/(有|带)(口子|伤)的.{0,8}(就是|才是|都是|打碎|弄碎)/, [{ reading: '手上有口子的人，都打碎了花瓶', lean: '∀ p : Person, Cut w p → Broke w p' }]],
  [/(打碎|碰碎|弄碎).{0,12}(口子|划破|受伤|伤)/, [{ reading: '打碎了花瓶的人，手上都有口子', lean: '∀ p : Person, Broke w p → Cut w p' }]],
  [/(他们|三个人|三人|三个).{0,8}(一个人|有人|中的一个|里的一个|之一|其中).{0,8}(打碎|碰碎|弄碎)|是他们.{0,8}(打碎|碰碎|弄碎)/,
    [{ reading: '花瓶是他们三个人里的人打碎的', lean: '∃ p : Person, Broke w p' }]],
  [/不是小明|小明没有?(打碎|碰碎|弄碎)/, [{ reading: '小明没有打碎花瓶', lean: '¬ Broke w .xiaoming' }]],
  [/不是小红|小红没有?(打碎|碰碎|弄碎)/, [{ reading: '小红没有打碎花瓶', lean: '¬ Broke w .xiaohong' }]],
  [/小刚.{0,4}(手上)?(有|带)(口子|伤)/, [{ reading: '小刚手上有口子', lean: 'Cut w .xiaogang' }]],
  [/小明.{0,4}(手上)?(没有?|不).{0,2}(口子|划破|伤)/, [{ reading: '小明手上没有口子', lean: '¬ Cut w .xiaoming' }]],
  [/小红.{0,4}(手上)?(没有?|不).{0,2}(口子|划破|伤)/, [{ reading: '小红手上没有口子', lean: '¬ Cut w .xiaohong' }]],
  [/小刚.{0,3}(打碎|碰碎|弄碎)|(是|就是|只能是|肯定是|一定是).{0,2}小刚/, [{ reading: '花瓶是小刚打碎的', lean: 'Broke w .xiaogang' }]],
  [/小明.{0,3}(打碎|碰碎|弄碎)|是小明/, [{ reading: '花瓶是小明打碎的', lean: 'Broke w .xiaoming' }]],
  [/小红.{0,3}(打碎|碰碎|弄碎)|是小红/, [{ reading: '花瓶是小红打碎的', lean: 'Broke w .xiaohong' }]],
];

function clauses(text) {
  const t = String(text).replace(/谁([^，,。；;！!？?\n]{1,12})[，,]\s*谁/g, '谁$1谁'); // “谁……，谁……”是一句话
  return t.split(/[，,。；;！!？?\n]+/).map((c) => c.trim()).filter(Boolean)
    .flatMap((c) => c.split(/(?=所以|那么|那就|因此|可见|于是)/).map((x) => x.trim()).filter(Boolean));
}

export async function formalize(L, text) {
  const statements = [];
  let last = 'premise';
  for (const c of clauses(text)) {
    const role = STEP.test(c) ? 'step' : SAME.test(c) ? last : 'premise';
    last = role;
    const out = OUTSIDE.find(([re]) => re.test(c));
    if (out) { statements.push({ said: c, role, reading: c.replace(STEP, ''), outside: true, outside_reply: out[1], lean: '' }); continue; }
    const rule = RULES.find(([re]) => re.test(c));
    if (!rule) continue;
    for (const s of rule[1]) statements.push({ said: c, role, reading: s.reading, outside: false, outside_reply: '', lean: s.lean });
  }
  return { statements, reply: statements.length ? '' : '你在说什么？我只听理由。' };
}

export async function fixStatements(L, text, stmts, problems) {
  return { fixes: problems.map((p) => ({ index: p.index, lean: '', outside: true })) };
}

export async function explain(L, ctx) {
  const s = ctx.at != null ? ctx.stmts[ctx.at] : null;
  switch (ctx.kind) {
    case 'gap': case 'short': return { sit: fallbackStory(L, ctx.world, ctx.missing) };
    case 'false': case 'stepfalse': return { sit: `场景里可不是这样。按场景说的，${worldWords(L, ctx.knownWorld)}。` };
    case 'unsure': return { sit: '场景里没说过这件事，说不定不是这样。' };
    case 'derived': return { sit: `场景里可没直接说“${s.reading}”。你是怎么知道的？` };
    case 'circular': return { sit: `“${s.reading}”，这不就是你要我信的话吗？` };
    default: return { sit: '' };
  }
}

// 照玩家的步骤写证明：认得的几种步骤写成人会写的样子，认不得的就“把这一步前面的话都拿出来，再一种种情况查一遍”
export async function prove(L, ctx) {
  const { plan } = ctx;
  const have = [...plan.hyps];
  const find = (lean) => have.find((h) => h.lean === lean);
  const notBroke = (p) => {
    const one = find(`¬ Broke w .${p}`);
    if (one) return one.name;
    const both = find('¬ Broke w .xiaoming ∧ ¬ Broke w .xiaohong');
    if (both) return `${both.name}.${p === 'xiaoming' ? '1' : '2'}`;
    return null;
  };
  const tactic = (lean) => {
    const same = find(lean);
    if (same) return `exact ${same.name}`;
    const rule = find('∀ p : Person, Broke w p → Cut w p');
    const noCut = (p) => find(`¬ Cut w .${p}`);
    if (lean === '¬ Broke w .xiaoming ∧ ¬ Broke w .xiaohong' && rule && noCut('xiaoming') && noCut('xiaohong')) {
      return `exact ⟨fun hb => ${noCut('xiaoming').name} (${rule.name} _ hb), fun hb => ${noCut('xiaohong').name} (${rule.name} _ hb)⟩`;
    }
    const m = /^¬ Broke w \.(xiaoming|xiaohong)$/.exec(lean);
    if (m && rule && noCut(m[1])) return `exact fun hb => ${noCut(m[1]).name} (${rule.name} _ hb)`;
    const some = find('∃ p : Person, Broke w p');
    if (lean === 'Broke w .xiaogang' && some && notBroke('xiaoming') && notBroke('xiaohong')) {
      return [`obtain ⟨p, hp⟩ := ${some.name}`, 'cases p with', `| xiaoming => exact absurd hp ${notBroke('xiaoming')}`,
        `| xiaohong => exact absurd hp ${notBroke('xiaohong')}`, '| xiaogang => exact hp'].join('\n');
    }
    return 'revert w\ndecide';
  };
  const steps = plan.steps.map((st) => { const t = tactic(st.lean); have.push(st); return t; });
  return {
    proof: { steps, final: tactic(plan.goal) },
    proofText: `较真照你的话写了证明：${ctx.stmts.map((s) => s.reading).join('；')}。所以，${L.conclusion}。`,
    quip: L.quipDefault,
  };
}

export async function aiReady() { return { ok: true, note: '模拟模式：不调 Claude，只认几种固定说法' }; }
