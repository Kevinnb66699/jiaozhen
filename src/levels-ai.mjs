// 《较真》AI 关（样品：第 26 关“花瓶”）。
//
// 玩法：和第三章“说服较真”一样是说服较真，只是不再挑理由卡，玩家用自己的话写理由，可以一步一步推（“所以……”）。
// 服务器上的较真（Claude）把玩家的话逐句翻成 Lean 命题，Lean 把每一句放进所有可能的情况里算一遍，判出：
//   这句场景里没有（outside）、这条不对（false）、这条不一定（unsure）、这条是推出来的（derived）、
//   这就是结论本身（circular）、这一步不对（stepfalse）、这一步推不出来（gap）、理由还不够（short）、说服了（pass）。
// 判定全部由 Lean 算出、再用 Lean 的 decide 写成定理检查（见 server/ai/）；AI 只负责翻译、讲反例的故事、照玩家的思路写证明。
//
// 一种情况（W）：三个人，每人打没打碎花瓶、手上有没有口子，一共 2^6 = 64 种，Lean 可以一种种查完。
// 场景说了四件事（facts）。规则：理由（premise）得是场景里直接说过的事，也就是能从某一件事单独推出来；
// 要用好几件事才推得出来的话，算“推出来的”，得把怎么推的也说出来（写成“所以……”的步骤）。
// 这样玩家不能直接拿结论当理由，也不能把好几步一下跳过去。

export const AI_TEXT = {
  tag: 'AI 关',
  origLabel: '你说',
  checkLabel: '说服较真',
  readingTitle: '较真是这么理解你的话的：',
  kinds: {
    nothing: { title: '较真没听懂', summary: '用你自己的话写理由：先说场景里说过的事，再用“所以”一步步推。' },
    noreason: { title: '理由呢？', summary: '你只说了结论，没说为什么。用“因为……所以……”把理由写出来。' },
    outside: { title: '场景里没这回事！', summary: '较真只认场景里说过的事。把这句换掉再试试。' },
    false: { title: '这条不对！', lead: '可是实际上：', summary: '理由得是真的，较真才认。把这句改掉再试试。' },
    unsure: { title: '这条不一定！', lead: '说不定是这样：', summary: '场景里没说过这件事，它可能成立，也可能不成立。理由得是确实知道的事。' },
    derived: { title: '这条场景里没说！', summary: '理由得是场景里直接说过的事。这句要是你推出来的，就把怎么推的也写出来，用“所以”连起来。' },
    circular: { title: '这就是你要我信的话呀！', summary: '拿结论当理由可不行。要从场景里说过的事一步步推到它。' },
    stepfalse: { title: '这一步不对！', lead: '可是实际上：', summary: '这一步推出来的话和场景对不上。看看是哪里想岔了。' },
    gap: { title: '这一步推不出来！', then: '那就可能是这样：', summary: '这种情况下，这一步前面的话全都成立，这一步却不成立。把没说的那件事补上再试试。' },
    short: { title: '理由还不够！', then: '那就可能是这样：', summary: '这种情况下，你说的话全都成立，结论却不成立。把没说的那件事补上再试试。' },
    confused: { title: '较真没看懂这句', summary: '换个说法再试试：一句只说一件事，说得越直白越好。' },
    pass: { title: '说服了！' },
  },
  leanLegend: '∀ 读作“每一个”，∃ 读作“有一个”，¬ 读作“不”，∧ 读作“并且”，∨ 读作“或者”，→ 读作“如果……就……”。',
};

// =====================================================================
// 第 26 关 花瓶
// =====================================================================
export const VASE = {
  id: 'A1',
  no: 26,
  chapter: 4,
  name: '花瓶',
  text: AI_TEXT,
  scene: '客厅的花瓶碎了。家里只有小明、小红、小刚三个人，花瓶是他们中的一个人打碎的。碎片很锋利，谁打碎了花瓶，谁手上就会被划出口子。妈妈看了看：小明和小红手上都没有口子。',
  original: '花瓶一定是小刚打碎的。',
  conclusion: '花瓶是小刚打碎的',
  aiSays: '我不信。小刚的手我又没看过。',
  task: '用你自己的话写理由，说服较真。可以一步一步推，用“所以”连起来。',
  placeholder: '写下你的理由，可以一步步推：……，所以……',
  maxLen: 200,
  hints: [
    '较真只认场景里说过的事。小刚手上有没有口子，场景里可没说。',
    '换个思路：先说明为什么不是小明，也不是小红，再说剩下的是谁。',
    '要说清三件事：花瓶是他们中的一个人打碎的；谁打碎了花瓶谁手上就有口子；小明和小红手上都没有口子。',
  ],
  quipDefault: '好吧，小明、小红的手都好好的，不是他们，那就只能是小刚。我服了。',

  // 三个人（Lean 里的名字用拼音）和每人两件事（Lean 里的谓词）。情况 W 的 6 个开关按 attrs × people 的顺序排。
  worldDoc: '每个人打没打碎花瓶、手上有没有口子',
  people: [
    { id: 'xiaoming', name: '小明' },
    { id: 'xiaohong', name: '小红' },
    { id: 'xiaogang', name: '小刚' },
  ],
  attrs: [
    { id: 'broke', lean: 'Broke', doc: 'p 打碎了花瓶', on: '打碎了花瓶', off: '没打碎花瓶', icon: 'vase' },
    { id: 'cut', lean: 'Cut', doc: 'p 手上有口子', on: '手上有口子', off: '手上没口子', icon: 'hand' },
  ],

  // 场景说的事。missing：反例里这件事不成立时，较真先说的那句（连同“，那就可能是这样：”一行 21 字以内）
  facts: [
    { id: 'F1', text: '花瓶是他们中的一个人打碎的', lean: '∃ p : Person, Broke w p ∧ ∀ q : Person, Broke w q → q = p', missing: '你没说花瓶是他们中的人打碎的' },
    { id: 'F2', text: '谁打碎了花瓶，谁手上就有口子', lean: '∀ p : Person, Broke w p → Cut w p', missing: '你没说打碎花瓶会划破手' },
    { id: 'F3', text: '小明手上没有口子', lean: '¬ Cut w .xiaoming', missing: '你没说小明手上有没有口子' },
    { id: 'F4', text: '小红手上没有口子', lean: '¬ Cut w .xiaohong', missing: '你没说小红手上有没有口子' },
  ],
  // 理由不够时挑哪种反例：先挑只缺一件事的情况，缺的事按这个顺序挑（先讲规矩，再讲“是他们中的人”）
  teach: ['F2', 'F1', 'F3', 'F4'],
  concl: { text: '花瓶是小刚打碎的', lean: 'Broke w .xiaogang' },

  // 给 AI 的词汇说明（server/ai/claude.mjs 的提示词用）
  vocab: [
    'Person：人，只有三个：.xiaoming（小明）、.xiaohong（小红）、.xiaogang（小刚）。',
    'Broke w p：p 打碎了花瓶。',
    'Cut w p：p 手上有口子（被划破了）。',
    '“家里只有这三个人”“就他们三个在家”是场景里说过的（Person 只有这三个人），不算场景外：翻成 ∀ p : Person, p = .xiaoming ∨ p = .xiaohong ∨ p = .xiaogang。'
      + '它不等于“花瓶是他们中的一个人打碎的”，别替玩家补这句。',
  ],
  // 给 AI 的翻译例子（玩家的话 → 一句一句）
  examples: [
    { text: '小明和小红手上都没有口子，所以花瓶不是他们打碎的，那就是小刚。', statements: [
      { said: '小明和小红手上都没有口子', role: 'premise', reading: '小明手上没有口子', lean: '¬ Cut w .xiaoming' },
      { said: '小明和小红手上都没有口子', role: 'premise', reading: '小红手上没有口子', lean: '¬ Cut w .xiaohong' },
      { said: '所以花瓶不是他们打碎的', role: 'step', reading: '小明和小红都没有打碎花瓶', lean: '¬ Broke w .xiaoming ∧ ¬ Broke w .xiaohong' },
      { said: '那就是小刚', role: 'step', reading: '花瓶是小刚打碎的', lean: 'Broke w .xiaogang' },
    ] },
    { text: '手上有口子的人才会打碎花瓶，小刚最调皮。', statements: [
      { said: '手上有口子的人才会打碎花瓶', role: 'premise', reading: '打碎了花瓶的人，手上都有口子', lean: '∀ p : Person, Broke w p → Cut w p' },
      { said: '小刚最调皮', role: 'premise', reading: '小刚最调皮', outside: true, outsideReply: '谁调皮谁不调皮，场景里没说。' },
    ] },
  ],
};

export const AI_LEVELS = [VASE];

// ---------------------------------------------------------------------
// 情况：6 个开关 → 对象。bits 顺序：attrs[0] 的三个人，再 attrs[1] 的三个人。
// ---------------------------------------------------------------------
export const worldCount = (L) => 2 ** (L.people.length * L.attrs.length);
// 第 i 种情况（和 Lean 里 allW 的顺序一样：第一个开关变得最慢）
export function worldBits(L, i) {
  const n = L.people.length * L.attrs.length;
  return [...Array(n).keys()].map((k) => !!((i >> (n - 1 - k)) & 1));
}
export function worldOf(L, i) {
  const b = worldBits(L, i);
  return Object.fromEntries(L.attrs.map((a, ai) => [a.id, L.people.map((_, pi) => b[ai * L.people.length + pi])]));
}
// 板子上画的：每个人一张卡，几个标签；hl 是要标红的人
export function worldFacts(L, i, hl = []) {
  const w = worldOf(L, i);
  return {
    people: L.people.map((p, k) => ({
      id: p.id, name: p.name, hl: hl.includes(p.id),
      tags: L.attrs.map((a) => ({ attr: a.id, on: w[a.id][k], text: w[a.id][k] ? a.on : a.off, icon: a.icon })),
    })),
  };
}
// 一种情况的大白话（给 AI 讲反例时看，也给“讲不出来”时的备用说法用）
export function worldWords(L, i) {
  const w = worldOf(L, i);
  return L.people.map((p, k) => `${p.name}：${L.attrs.map((a) => (w[a.id][k] ? a.on : a.off)).join('，')}`).join('；');
}
export function worldLean(L, i) {
  return `⟨${worldBits(L, i).map(String).join(', ')}⟩`;
}

// AI 讲不出来时的备用说法：照反例里缺的那件事说
export function fallbackStory(L, i, missingFact) {
  const w = worldOf(L, i);
  const who = (attr, val) => L.people.filter((_, k) => w[attr][k] === val).map((p) => p.name);
  if (L.id === 'A1') {
    const broke = who('broke', true);
    if (missingFact === 'F1') {
      if (!broke.length) return '说不定是猫碰倒的，三个人谁都没打碎花瓶。';
      return `说不定是${broke.join('和')}一起打碎的。`;
    }
    if (missingFact === 'F2') {
      const p = L.people.find((_, k) => w.broke[k] && !w.cut[k]);
      if (p) return `说不定是${p.name}打碎的，可${p.name}很小心，手上一点口子都没有。`;
    }
    if (missingFact === 'F3') return '要是小明手上也有口子呢？说不定花瓶是小明打碎的。';
    if (missingFact === 'F4') return '要是小红手上也有口子呢？说不定花瓶是小红打碎的。';
  }
  return `比如这种情况：${worldWords(L, i)}。`;
}

// ---------------------------------------------------------------------
// Lean：这一关的定义（每次检查都先写这一段，后面接玩家的话翻成的命题）
// ---------------------------------------------------------------------
export function leanPrelude(L) {
  const P = L.people, A = L.attrs, n = P.length * A.length;
  const field = (ai, pi) => `${A[ai].id}${pi}`;
  const vars = [...Array(n).keys()].map((k) => `a${k}`);
  const fields = A.flatMap((_, ai) => P.map((_, pi) => field(ai, pi)));
  let s = `/-
  《较真》AI 关 ${L.id}（第 ${L.no} 关 ${L.name}）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.${L.id}

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：${P.map((p) => `${p.id}（${p.name}）`).join('、')} -/
inductive Person where
  | ${P.map((p) => p.id).join(' | ')}
  deriving DecidableEq, Repr

/-- 一种情况：${L.worldDoc} -/
structure W where
${fields.map((f) => `  ${f} : Bool`).join('\n')}

`;
  A.forEach((a, ai) => {
    s += `def W.${a.id} (w : W) : Person → Bool\n${P.map((p, pi) => `  | .${p.id} => w.${field(ai, pi)}`).join('\n')}\n`;
    s += `/-- ${a.doc} -/\nabbrev ${a.lean} (w : W) (p : Person) : Prop := w.${a.id} p = true\n\n`;
  });
  const conj = (f) => P.map((p) => f(p.id)).join(' ∧ ');
  const disj = (f) => P.map((p) => f(p.id)).join(' ∨ ');
  s += `instance (q : Person → Prop) [DecidablePred q] : Decidable (∀ p, q p) :=
  decidable_of_iff (${conj((id) => `q .${id}`)})
    ⟨fun ⟨${P.map((_, k) => `h${k}`).join(', ')}⟩ p => by cases p <;> assumption, fun h => ⟨${P.map(() => 'h _').join(', ')}⟩⟩

instance (q : Person → Prop) [DecidablePred q] : Decidable (∃ p, q p) :=
  decidable_of_iff (${disj((id) => `q .${id}`)})
    ⟨fun h => by rcases h with ${P.map(() => 'h').join(' | ')} <;> exact ⟨_, h⟩,
     fun ⟨p, h⟩ => by cases p <;> simp_all⟩

/-- 情况一共 ${2 ** n} 种：对每一种都成立，就是对所有情况都成立 -/
instance (q : W → Prop) [DecidablePred q] : Decidable (∀ w, q w) :=
  decidable_of_iff (∀ ${vars.join(' ')} : Bool, q ⟨${vars.join(', ')}⟩)
    ⟨fun h w => by cases w; exact h ${vars.map(() => '_').join(' ')}, fun h ${vars.map(() => '_').join(' ')} => h _⟩

/-- 全部 ${2 ** n} 种情况，第一个开关变得最慢（和 src/levels-ai.mjs 的 worldBits 一样） -/
def allW : List W :=
  let bs := [false, true]
${vars.map((v) => `  bs.flatMap fun ${v} =>`).join('\n')}
  [⟨${vars.join(', ')}⟩]

/-- 一句话在每种情况下成不成立，写成一串 0 和 1 -/
def table (f : W → Bool) : String := allW.foldl (fun s w => s ++ (if f w then "1" else "0")) ""

-- 场景说的事
${L.facts.map((f) => `/-- ${f.text} -/\nabbrev ${f.id} (w : W) : Prop := ${f.lean}`).join('\n')}
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := ${L.facts.map((f) => `${f.id} w`).join(' ∧ ')}
/-- 结论：${L.concl.text} -/
abbrev Concl (w : W) : Prop := ${L.concl.lean}
`;
  return s;
}
export const leanEnd = (L) => `end Jiaozhen.AI.${L.id}\n`;
export const leanNs = (L) => `Jiaozhen.AI.${L.id}`;
