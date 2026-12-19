// 模拟的较真：不调 Claude，用几条固定的说法翻译玩家的话。用在三处：
//   1. 自动测试（test/ai-check.mjs、test/play-ai.mjs）：不用 key 也能把整条路（翻译 → Lean → 判定 → 证明）走一遍；
//   2. 打包演示版（build/build-ai.mjs）：几句示范的话事先跑好，双击打开的文件和 claude.ai 上的页面也能看；
//   3. 服务器用 --ai-mock 启动时（网页上会写“模拟”）。
// 每关只认几种常见说法（下面 LEVELS 里按关卡 id 写），认不出的话就跳过。判对错的照样是真 Lean。
import { worldWords, fallbackStory } from '../../src/levels-ai.mjs';

export const name = 'mock';

// “所以”后面的话是推出来的（step）；“也……”“还……”接着前一句的身份
const STEP = /^(所以|那么|那就|就是说|说明|因此|可见|于是|只能是|那只能|肯定是|一定是)/;
const SAME = /^(也|还|又|而且|并且|同时)/;

// ---------- 第 26 关 花瓶 ----------
const VASE_OUTSIDE = [
  [/调皮|淘气|捣蛋/, '谁调皮谁不调皮，场景里没说。'],
  [/撒谎|说谎|骗人|老实/, '谁说没说谎，场景里没说。'],
  [/猫|狗/, '家里有没有猫狗，场景里没说。'],
  [/监控|摄像头|看见|看到|听见/, '谁看见了什么，场景里没说。'],
  [/不在家|在家|客厅里|房间/, '谁在哪儿，场景里没说。'],
];
const NOT_BROKE_BOTH = /不是(他俩|他们俩|他们|小明和小红|小明、小红)|(小明(和|、)?小红|他俩|他们俩)都?(没有?|不是).{0,2}(打碎|碰碎|弄碎)|不是小明.{0,6}小红/;
// [说法, 翻成的句子]。先写的先认。
const VASE_RULES = [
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

// 证明里的一步（照玩家的步骤写成人会写的样子）。find(lean)：前面的假设和步骤里有没有这一句（有就返回 { name, lean }）
function vaseTactic(lean, find) {
  const notBroke = (p) => {
    const one = find(`¬ Broke w .${p}`);
    if (one) return one.name;
    const both = find('¬ Broke w .xiaoming ∧ ¬ Broke w .xiaohong');
    if (both) return `${both.name}.${p === 'xiaoming' ? '1' : '2'}`;
    return null;
  };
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
  return null;
}

// ---------- 第 27 关 公园 ----------
const PARK_OUTSIDE = [
  [/喜欢|爱去|爱玩/, '谁喜欢公园，场景里没说。'],
  [/天气|晴天|太阳|下雨/, '天气怎么样，场景里没说。'],
  [/坐车|骑车|走路|开车/, '他们怎么去的，场景里没说。'],
];
const PARK_RULES = [
  [/小明去.{0,4}(她|小红)(就|也)?会?去/, [{ reading: '小明去，小红就去', lean: 'Went w .xiaoming → Went w .xiaohong' }]],
  [/小红去.{0,4}(他|小刚)(就|也)?会?去/, [{ reading: '小红去，小刚就去', lean: 'Went w .xiaohong → Went w .xiaogang' }]],
  [/小明没有?去/, [{ reading: '小明没去公园', lean: '¬ Went w .xiaoming' }]],
  [/小明.{0,3}去了/, [{ reading: '小明去了公园', lean: 'Went w .xiaoming' }]],
  [/小红没有?去/, [{ reading: '小红没去公园', lean: '¬ Went w .xiaohong' }]],
  [/小红.{0,4}去了/, [{ reading: '小红去了公园', lean: 'Went w .xiaohong' }]],
  [/小刚没有?去/, [{ reading: '小刚没去公园', lean: '¬ Went w .xiaogang' }]],
  [/小刚.{0,4}去了/, [{ reading: '小刚去了公园', lean: 'Went w .xiaogang' }]],
];

// ---------- 第 28 关 上学路上 ----------
const RAIN_OUTSIDE = [
  [/家.{0,3}(远|近)|离学校/, '谁家远谁家近，场景里没说。'],
  [/起晚|起床|睡过头|闹钟/, '谁起晚了，场景里没说。'],
  [/走路|打车|开车|送/, '他们不是坐公交就是骑车，别的场景里没说。'],
];
const RAIN_RULES = [
  [/小刚.{0,3}(不是|要么)坐公交.{0,3}(就是|要么)骑车|小刚.{0,3}坐公交.{0,2}(还是|或者|或)骑车/, [{ reading: '小刚不是坐公交，就是骑车', lean: 'Bus w .xiaogang ∨ ¬ Bus w .xiaogang' }]],
  [/(不是|要么)坐公交.{0,3}(就是|要么)骑车/, [{ reading: '每个人不是坐公交，就是骑车', lean: '∀ p : Person, Bus w p ∨ ¬ Bus w p' }]],
  [/坐公交的?(和|跟|、)骑车的.{0,4}迟到/, [{ reading: '坐公交的人都迟到了', lean: '∀ p : Person, Bus w p → Late w p' }, { reading: '骑车的人都迟到了', lean: '∀ p : Person, ¬ Bus w p → Late w p' }]],
  [/坐公交的.{0,4}迟到/, [{ reading: '坐公交的人都迟到了', lean: '∀ p : Person, Bus w p → Late w p' }]],
  [/骑车的.{0,4}迟到/, [{ reading: '骑车的人都迟到了', lean: '∀ p : Person, ¬ Bus w p → Late w p' }]],
  [/(大家|所有人|三个人|他们|每个人)(都|全)?迟到/, [{ reading: '三个人都迟到了', lean: '∀ p : Person, Late w p' }]],
  [/小刚.{0,2}坐公交/, [{ reading: '小刚是坐公交来的', lean: 'Bus w .xiaogang' }]],
  [/小刚.{0,2}骑车/, [{ reading: '小刚是骑车来的', lean: '¬ Bus w .xiaogang' }]],
  [/小刚(没有?|不会)迟到/, [{ reading: '小刚没迟到', lean: '¬ Late w .xiaogang' }]],
  [/小刚.{0,4}迟到/, [{ reading: '小刚迟到了', lean: 'Late w .xiaogang' }]],
];
// 分两种情况：小刚坐公交 / 骑车
function rainTactic(lean, find) {
  const m = /^Late w \.(xiaoming|xiaohong|xiaogang)$/.exec(lean);
  const bus = find('∀ p : Person, Bus w p → Late w p'), bike = find('∀ p : Person, ¬ Bus w p → Late w p');
  if (!m || !bus || !bike) return null;
  const or = find(`Bus w .${m[1]} ∨ ¬ Bus w .${m[1]}`);
  return [or ? `rcases ${or.name} with hb | hb` : `by_cases hb : Bus w .${m[1]}`, `· exact ${bus.name} _ hb`, `· exact ${bike.name} _ hb`].join('\n');
}

// ---------- 第 29 关 蛋糕 ----------
const CAKE_OUTSIDE = [
  [/奶油|嘴角|嘴上/, '谁嘴上有奶油，场景里没说。'],
  [/爱吃|嘴馋|馋/, '谁爱吃甜的，场景里没说。'],
  [/平时|老实|一向/, '谁平时怎么样，场景里没说。'],
  [/小狗|猫|看见|看到|监控/, '谁看见了什么，场景里没说。'],
];
const CAKE_RULES = [
  [/(他俩|他们俩|小明和小红|这两个人).{0,6}有一个人?说了?真话|一真一假|一个真一个假|一个说真话一个说假话/, [{ reading: '小明和小红正好一个说了真话', lean: 'Honest w .xiaoming ↔ ¬ Honest w .xiaohong' }]],
  [/小明说.{0,2}是?小红(偷)?吃的/, [{ reading: '小明说：“是小红吃的。”', lean: 'Honest w .xiaoming ↔ Ate w .xiaohong' }]],
  [/小红说.{0,3}(不是她|她没|不是我|我没)/, [{ reading: '小红说：“不是我吃的。”', lean: 'Honest w .xiaohong ↔ ¬ Ate w .xiaohong' }]],
  [/小刚说.{0,3}(不是他|他没|不是我|我没)/, [{ reading: '小刚说：“不是我吃的。”', lean: 'Honest w .xiaogang ↔ ¬ Ate w .xiaogang' }]],
  [/(只有|就)一个人说了?真话/, [{ reading: '只有一个人说了真话', lean: '∃ p : Person, Honest w p ∧ ∀ q : Person, Honest w q → q = p' }]],
  [/(只有|就)一个人(偷)?吃|是一个人(偷)?吃的/, [{ reading: '只有一个人偷吃了蛋糕', lean: '∃ p : Person, Ate w p ∧ ∀ q : Person, Ate w q → q = p' }]],
  [/小刚(说的是|说了|在说)假话|小刚.{0,2}撒谎/, [{ reading: '小刚说的是假话', lean: '¬ Honest w .xiaogang' }]],
  [/小刚(说的是|说了)真话/, [{ reading: '小刚说的是真话', lean: 'Honest w .xiaogang' }]],
  [/不是小刚|小刚没有?(偷)?吃/, [{ reading: '蛋糕不是小刚偷吃的', lean: '¬ Ate w .xiaogang' }]],
  [/(是|就是|只能是)小刚(偷)?吃的|小刚(偷)?吃了/, [{ reading: '蛋糕是小刚偷吃的', lean: 'Ate w .xiaogang' }]],
];
function cakeTactic(lean, find) {
  const m1 = find('Honest w .xiaoming ↔ Ate w .xiaohong'), h1 = find('Honest w .xiaohong ↔ ¬ Ate w .xiaohong');
  const g1 = find('Honest w .xiaogang ↔ ¬ Ate w .xiaogang'), one = find('∃ p : Person, Honest w p ∧ ∀ q : Person, Honest w q → q = p');
  const pair = find('Honest w .xiaoming ↔ ¬ Honest w .xiaohong'), lie = find('¬ Honest w .xiaogang');
  // 小明和小红的话正好相反：一真一假
  if (lean === 'Honest w .xiaoming ↔ ¬ Honest w .xiaohong' && m1 && h1) {
    return `rw [${m1.name}, ${h1.name}]\nexact ⟨fun ha hn => hn ha, fun hn => Classical.byContradiction hn⟩`;
  }
  // 说真话的在小明、小红里，只有一个人说真话，小刚说的就是假话
  if (lean === '¬ Honest w .xiaogang' && pair && one) {
    return ['intro hg', `obtain ⟨p, hp, hu⟩ := ${one.name}`, 'have hpg := hu _ hg', 'subst hpg', 'by_cases hm : Honest w .xiaoming',
      '· exact absurd (hu _ hm) (by decide)', `· exact absurd (hu _ (Classical.byContradiction fun hh => hm (${pair.name}.mpr hh))) (by decide)`].join('\n');
  }
  // 小刚说“不是我吃的”是假话，那就是他吃的
  if (lean === 'Ate w .xiaogang' && lie && g1) return `exact Classical.byContradiction fun ha => ${lie.name} (${g1.name}.mpr ha)`;
  return null;
}

// 每关：场景外的说法、认得的说法、证明里的步骤；join：先把“……去，……就去”这种被逗号隔开的一句话接起来
const LEVELS = {
  A1: { outside: VASE_OUTSIDE, rules: VASE_RULES, tactic: vaseTactic },
  A2: { outside: PARK_OUTSIDE, rules: PARK_RULES, join: [/去\s*[，,]\s*(?=[^，,。；;！!？?\n]{0,4}(就|才|也)会?去)/g, '去'] },
  A3: { outside: RAIN_OUTSIDE, rules: RAIN_RULES, tactic: rainTactic },
  A4: { outside: CAKE_OUTSIDE, rules: CAKE_RULES, tactic: cakeTactic },
};

function clauses(text, join) {
  let t = String(text).replace(/谁([^，,。；;！!？?\n]{1,12})[，,]\s*谁/g, '谁$1谁'); // “谁……，谁……”是一句话
  if (join) t = t.replace(join[0], join[1]);
  return t.split(/[，,。；;！!？?\n]+/).map((c) => c.trim()).filter(Boolean)
    .flatMap((c) => c.split(/(?=所以|那么|那就|因此|可见|于是)/).map((x) => x.trim()).filter(Boolean));
}

export async function formalize(L, text) {
  const M = LEVELS[L.id] || { outside: [], rules: [] };
  const statements = [];
  let last = 'premise';
  for (const c of clauses(text, M.join)) {
    const role = STEP.test(c) ? 'step' : SAME.test(c) ? last : 'premise';
    last = role;
    const out = M.outside.find(([re]) => re.test(c));
    if (out) { statements.push({ said: c, role, reading: c.replace(STEP, ''), outside: true, outside_reply: out[1], lean: '' }); continue; }
    const rule = M.rules.find(([re]) => re.test(c));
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

// 照玩家的步骤写证明：认得的几种步骤写成人会写的样子（每关的 tactic，加上“前面说过”“如果……就……”这两种通用的），
// 认不得的就“把这一步前面的话都拿出来，再一种种情况查一遍”
export async function prove(L, ctx) {
  const { plan } = ctx;
  const have = [...plan.hyps];
  const find = (lean) => have.find((h) => h.lean === lean);
  const own = (LEVELS[L.id] || {}).tactic;
  const tactic = (lean) => {
    const same = find(lean);
    if (same) return `exact ${same.name}`;
    const t = own && own(lean, find);
    if (t) return t;
    // A → B 和 A 都说过了：推出 B
    for (const h of have) {
      const m = /^(.+) → (.+)$/.exec(h.lean);
      if (m && m[2] === lean && !/[∀∃]/.test(m[1]) && find(m[1])) return `exact ${h.name} ${find(m[1]).name}`;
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
