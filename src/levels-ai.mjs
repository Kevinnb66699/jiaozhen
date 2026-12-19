// 《较真》AI 关（第四章）：第 26 关“花瓶”、第 27 关“公园”、第 28 关“上学路上”、第 29 关“蛋糕”。
//
// 玩法：和第三章“说服较真”一样是说服较真，只是不再挑理由卡，玩家用自己的话写理由，可以一步一步推（“所以……”）。
// 服务器上的较真（Claude）把玩家的话逐句翻成 Lean 命题，Lean 把每一句放进所有可能的情况里算一遍，判出：
//   这句场景里没有（outside）、这条不对（false）、这条不一定（unsure）、这条是推出来的（derived）、
//   这就是结论本身（circular）、这一步不对（stepfalse）、这一步推不出来（gap）、理由还不够（short）、说服了（pass）。
// 判定全部由 Lean 算出、再用 Lean 的 decide 写成定理检查（见 server/ai/）；AI 只负责翻译、讲反例的故事、照玩家的思路写证明。
//
// 一种情况（W）：三个人，每人一两件事（花瓶这关是打没打碎花瓶、手上有没有口子，一共 2^6 = 64 种），Lean 可以一种种查完。
// 每关场景说了几件事（facts）。规则：理由（premise）得是场景里直接说过的事，也就是能从某一件事单独推出来；
// 要用好几件事才推得出来的话，算“推出来的”，得把怎么推的也说出来（写成“所以……”的步骤）。
// 这样玩家不能直接拿结论当理由，也不能把好几步一下跳过去。
//
// 加一关要写的东西（照下面几关的样子）：场景和提示（网页上看得到的）、people/attrs/facts/concl（Lean 里的样子）、
// teach（反例先讲缺哪件事）、vocab/examples/prompt（给 Claude 的提示词，见 server/ai/claude.mjs）、
// stories（Claude 讲不出反例时的备用说法）；再在 server/ai/mock.mjs 里写模拟较真认得的说法、
// build/build-ai.mjs 的 DEMO 里写演示的几句话、src/ai/page.js 的 ICON 和 ART 里画图标。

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
  art: 'vase', // 场景卡片上的小图（src/ai/page.js 的 ART）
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
  // 提示词里跟着关卡变的几处（server/ai/claude.mjs）：拆句的例子、方向别弄反的例子、场景外的东西、讲反例时可以补的细节
  prompt: {
    split: '比如“小明和小红手上都没有口子”拆成“小明手上没有口子”“小红手上没有口子”两句。',
    direction: '“打碎花瓶的人手上有口子”和“手上有口子的人打碎了花瓶”是两句不一样的话。',
    outside: '谁调皮、谁撒谎、谁在哪儿、时间、猫、监控……',
    outsideReply: '谁调皮，场景里没说。',
    story: '“说不定是猫碰倒的”“说不定他很小心”',
  },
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
  // Claude 讲不出反例时的备用说法：按反例里缺的那件事说（w 是那种情况，见 worldOf；返回空就用“比如这种情况：……”）
  stories: {
    F1: (w, L) => {
      const broke = names(L, w.broke, true);
      return broke.length ? `说不定是${broke.join('和')}一起打碎的。` : '说不定是猫碰倒的，三个人谁都没打碎花瓶。';
    },
    F2: (w, L) => {
      const p = L.people.find((_, k) => w.broke[k] && !w.cut[k]);
      return p ? `说不定是${p.name}打碎的，可${p.name}很小心，手上一点口子都没有。` : '';
    },
    F3: () => '要是小明手上也有口子呢？说不定花瓶是小明打碎的。',
    F4: () => '要是小红手上也有口子呢？说不定花瓶是小红打碎的。',
  },
};

export const KIDS = [
  { id: 'xiaoming', name: '小明' },
  { id: 'xiaohong', name: '小红' },
  { id: 'xiaogang', name: '小刚' },
];
export const KIDS_VOCAB = 'Person：人，只有三个：.xiaoming（小明）、.xiaohong（小红）、.xiaogang（小刚）。';
const TASK = '用你自己的话写理由，说服较真。可以一步一步推，用“所以”连起来。';
const PLACEHOLDER = '写下你的理由，可以一步步推：……，所以……';
// 某件事成立（val 为真）或不成立的人的名字
function names(L, arr, val) { return L.people.filter((_, k) => arr[k] === val).map((p) => p.name); }

// =====================================================================
// 第 27 关 公园：一个接一个推（小明去 → 小红去 → 小刚去）
// =====================================================================
export const PARK = {
  id: 'A2',
  no: 27,
  chapter: 4,
  name: '公园',
  art: 'park',
  text: AI_TEXT,
  scene: '星期天，小明、小红、小刚商量去公园。小红说：“小明去，我就去。”小刚说：“小红去，我就去。”他俩都说到做到。后来，小明去了公园。',
  original: '小刚一定去了公园。',
  conclusion: '小刚去了公园',
  aiSays: '我不信。小刚只说小红去他就去，又没提小明。',
  task: TASK,
  placeholder: PLACEHOLDER,
  maxLen: 200,
  hints: [
    '小刚去不去，要看小红去没去。先想想：小红去了吗？',
    '小红说“小明去，我就去”，小明又去了。那小红呢？',
    '要说清三件事：小明去了；小明去，小红就去；小红去，小刚就去。再一步步推到小刚。',
  ],
  quipDefault: '好吧，小明去了，小红就去了；小红去了，小刚也就去了。我服了。',

  worldDoc: '每个人去没去公园',
  people: KIDS,
  attrs: [
    { id: 'went', lean: 'Went', doc: 'p 去了公园', on: '去了公园', off: '没去公园', icon: 'tree' },
  ],
  facts: [
    { id: 'F1', text: '小明去，小红就去', lean: 'Went w .xiaoming → Went w .xiaohong', missing: '你没说小明去小红就去' },
    { id: 'F2', text: '小红去，小刚就去', lean: 'Went w .xiaohong → Went w .xiaogang', missing: '你没说小红去小刚就去' },
    { id: 'F3', text: '小明去了公园', lean: 'Went w .xiaoming', missing: '你没说小明去了公园' },
  ],
  teach: ['F1', 'F2', 'F3'],
  concl: { text: '小刚去了公园', lean: 'Went w .xiaogang' },

  vocab: [
    KIDS_VOCAB,
    'Went w p：p 去了公园。',
    '“A 去，B 就去”翻成 Went w A → Went w B。“A 去，B 才去”“只有 A 去，B 才去”意思不一样：是 Went w B → Went w A。照玩家说的翻。',
    '“小红说：小明去，我就去”“小刚说他会跟着小红去”这类话，场景里说过（他俩都说到做到），照意思翻成“……就去”的命题。',
  ],
  prompt: {
    split: '比如“小明和小红都去了”拆成“小明去了公园”“小红去了公园”两句。',
    direction: '“小明去，小红就去”和“小红去，小明就去”是两句不一样的话；“就去”和“才去”也不一样。',
    outside: '谁喜欢公园、天气、时间、怎么去的、谁约了谁……',
    outsideReply: '谁喜欢公园，场景里没说。',
    story: '“说不定小红那天有事没去”“说不定小刚临时变卦了”',
  },
  examples: [
    { text: '小明去了，所以小红也去了，那小刚肯定也去了。', statements: [
      { said: '小明去了', role: 'premise', reading: '小明去了公园', lean: 'Went w .xiaoming' },
      { said: '所以小红也去了', role: 'step', reading: '小红去了公园', lean: 'Went w .xiaohong' },
      { said: '那小刚肯定也去了', role: 'step', reading: '小刚去了公园', lean: 'Went w .xiaogang' },
    ] },
    { text: '小刚最喜欢公园，天气又好。', statements: [
      { said: '小刚最喜欢公园', role: 'premise', reading: '小刚最喜欢公园', outside: true, outsideReply: '谁喜欢公园，场景里没说。' },
      { said: '天气又好', role: 'premise', reading: '天气很好', outside: true, outsideReply: '天气怎么样，场景里没说。' },
    ] },
  ],
  stories: {
    F1: (w) => (w.went[0] && !w.went[1] ? `说不定小明去了，小红却临时有事没去${w.went[2] ? '，小刚倒是自己去了' : '，小刚也就没去'}。` : ''),
    F2: (w) => (w.went[1] && !w.went[2] ? '说不定小红去了，小刚却临时变卦，待在家里没去。' : ''),
    F3: (w) => (!w.went[0] ? `说不定小明那天根本没去${!w.went[1] && !w.went[2] ? '，那小红、小刚也都没去' : ''}。` : ''),
  },
};

// =====================================================================
// 第 28 关 上学路上：不知道是哪种，可两种都一样（分情况）
// =====================================================================
export const RAIN = {
  id: 'A3',
  no: 28,
  chapter: 4,
  name: '上学路上',
  art: 'bus',
  text: AI_TEXT,
  scene: '早上下大雨。小明、小红、小刚去上学，每个人不是坐公交，就是骑车。公交在路上堵了半个小时，坐公交的人都迟到了；雨太大，骑车骑不快，骑车的人也都迟到了。',
  original: '小刚今天肯定迟到了。',
  conclusion: '小刚迟到了',
  aiSays: '我不信。你又不知道小刚是怎么来的。',
  task: TASK,
  placeholder: PLACEHOLDER,
  maxLen: 200,
  hints: [
    '小刚是坐公交还是骑车，场景里确实没说。不知道也没关系。',
    '换个思路：小刚要是坐公交，会怎么样？要是骑车呢？',
    '要说清三件事：小刚不是坐公交就是骑车；坐公交的都迟到了；骑车的也都迟到了。',
  ],
  quipDefault: '好吧，不管小刚怎么来，都躲不过这场雨。我服了。',

  worldDoc: '每个人是不是坐公交来的（不是就是骑车来的）、迟没迟到',
  people: KIDS,
  attrs: [
    { id: 'bus', lean: 'Bus', doc: 'p 是坐公交来的（不然就是骑车来的）', on: '坐公交', off: '骑车', icon: 'bus', iconOff: 'bike' },
    { id: 'late', lean: 'Late', doc: 'p 迟到了', on: '迟到了', off: '没迟到', icon: 'clock' },
  ],
  facts: [
    { id: 'F1', text: '每个人不是坐公交，就是骑车', lean: '∀ p : Person, Bus w p ∨ ¬ Bus w p', missing: '你没说他们怎么来的' },
    { id: 'F2', text: '坐公交的人都迟到了', lean: '∀ p : Person, Bus w p → Late w p', missing: '你没说坐公交的都迟到了' },
    { id: 'F3', text: '骑车的人也都迟到了', lean: '∀ p : Person, ¬ Bus w p → Late w p', missing: '你没说骑车的也迟到了' },
  ],
  teach: ['F3', 'F2', 'F1'],
  concl: { text: '小刚迟到了', lean: 'Late w .xiaogang' },

  vocab: [
    KIDS_VOCAB,
    'Bus w p：p 是坐公交来的。',
    '骑车来的就是没坐公交：¬ Bus w p（每个人不是坐公交就是骑车，没有第三种）。',
    'Late w p：p 迟到了。',
  ],
  prompt: {
    split: '比如“坐公交的和骑车的都迟到了”拆成“坐公交的人都迟到了”“骑车的人都迟到了”两句。',
    direction: '“坐公交的人都迟到了”和“迟到的人都是坐公交来的”是两句不一样的话。',
    outside: '谁家远、谁起晚了、走路、打车、家长送、几点出门……',
    outsideReply: '谁家远谁家近，场景里没说。',
    story: '“说不定小刚骑得飞快”“说不定那趟公交没堵车”',
  },
  examples: [
    { text: '坐公交和骑车的都迟到了，所以大家都迟到了。', statements: [
      { said: '坐公交和骑车的都迟到了', role: 'premise', reading: '坐公交的人都迟到了', lean: '∀ p : Person, Bus w p → Late w p' },
      { said: '坐公交和骑车的都迟到了', role: 'premise', reading: '骑车的人都迟到了', lean: '∀ p : Person, ¬ Bus w p → Late w p' },
      { said: '所以大家都迟到了', role: 'step', reading: '三个人都迟到了', lean: '∀ p : Person, Late w p' },
    ] },
    { text: '小刚是骑车来的，他起晚了。', statements: [
      { said: '小刚是骑车来的', role: 'premise', reading: '小刚是骑车来的', lean: '¬ Bus w .xiaogang' },
      { said: '他起晚了', role: 'premise', reading: '小刚起晚了', outside: true, outsideReply: '谁起晚了，场景里没说。' },
    ] },
  ],
  // 先说小刚（玩家要说服的是小刚迟到了），他对不上再说别人
  stories: {
    F2: (w, L) => {
      const k = [2, 0, 1].find((i) => w.bus[i] && !w.late[i]);
      return k != null ? `说不定${L.people[k].name}是坐公交来的，那趟公交偏偏没堵车，一点没迟到。` : '';
    },
    F3: (w, L) => {
      const k = [2, 0, 1].find((i) => !w.bus[i] && !w.late[i]);
      return k != null ? `说不定${L.people[k].name}是骑车来的，雨再大他也骑得飞快，一点没迟到。` : '';
    },
  },
};

// =====================================================================
// 第 29 关 蛋糕：三个人只有一个说真话（谁说的是真话）
// =====================================================================
export const CAKE = {
  id: 'A4',
  no: 29,
  chapter: 4,
  name: '蛋糕',
  art: 'cake',
  text: AI_TEXT,
  scene: '桌上的蛋糕少了一块，是小明、小红、小刚里的一个人偷吃的。妈妈问是谁吃的。小明说：“是小红吃的。”小红说：“不是我吃的。”小刚说：“不是我吃的。”后来发现，三个人里只有一个人说了真话。',
  original: '蛋糕是小刚偷吃的。',
  conclusion: '蛋糕是小刚偷吃的',
  aiSays: '我不信。小刚自己都说不是他吃的。',
  task: TASK,
  placeholder: PLACEHOLDER,
  maxLen: 200,
  hints: [
    '小刚说不是他吃的，可三个人里只有一个人说了真话，他说的不一定是真话。',
    '看小明和小红的话：一个说是小红吃的，一个说不是小红吃的。这两句话里，一定正好一句真、一句假。',
    '那唯一说真话的人在小明和小红里，小刚说的就是假话。小刚说“不是我吃的”是假话，说明什么？',
  ],
  quipDefault: '好吧，小刚这句“不是我吃的”，偏偏是句假话。我服了。',

  worldDoc: '每个人偷没偷吃蛋糕、说的那句话是不是真话',
  people: KIDS,
  attrs: [
    { id: 'ate', lean: 'Ate', doc: 'p 偷吃了蛋糕', on: '偷吃了蛋糕', off: '没偷吃', icon: 'cake' },
    { id: 'honest', lean: 'Honest', doc: 'p 说的那句话是真话', on: '说了真话', off: '说了假话', icon: 'say' },
  ],
  facts: [
    { id: 'F1', text: '蛋糕是他们中的一个人偷吃的', lean: '∃ p : Person, Ate w p ∧ ∀ q : Person, Ate w q → q = p', missing: '你没说只有一个人偷吃' },
    { id: 'F2', text: '小明说：“是小红吃的。”', lean: 'Honest w .xiaoming ↔ Ate w .xiaohong', missing: '你没说小明说了什么' },
    { id: 'F3', text: '小红说：“不是我吃的。”', lean: 'Honest w .xiaohong ↔ ¬ Ate w .xiaohong', missing: '你没说小红说了什么' },
    { id: 'F4', text: '小刚说：“不是我吃的。”', lean: 'Honest w .xiaogang ↔ ¬ Ate w .xiaogang', missing: '你没说小刚说了什么' },
    { id: 'F5', text: '三个人里只有一个人说了真话', lean: '∃ p : Person, Honest w p ∧ ∀ q : Person, Honest w q → q = p', missing: '你没说只有一个人说真话' },
  ],
  teach: ['F5', 'F4', 'F1', 'F3', 'F2'],
  concl: { text: '蛋糕是小刚偷吃的', lean: 'Ate w .xiaogang' },

  vocab: [
    KIDS_VOCAB,
    'Ate w p：p 偷吃了蛋糕。',
    'Honest w p：p 说的那句话是真话（每个人只说了一句话）。¬ Honest w p：p 说的是假话。',
    '“小明说：是小红吃的”这种“某人说了什么”的话，场景里说过：翻成 Honest w .xiaoming ↔ Ate w .xiaohong（小明说的是真话，当且仅当真是小红吃的）。'
      + '“小红说不是她吃的”翻成 Honest w .xiaohong ↔ ¬ Ate w .xiaohong。“小明说的是真话”是另一句话：Honest w .xiaoming。',
    // 2026-12-19：分两种情况、用“也就是……”说清小明和小红的假话各等于什么，这样的推理是对的；
    // 可“也就是……”那几句没翻出来（或翻成推出来的话），较真就以为玩家没用上小明、小红说的话
    '说某人的话是假话（或真话）“也就是”“意思是”“就是说”什么，比如“小明说的是假话，也就是不是小红吃的”“小刚说的假话就是是他吃的”，'
      + '这是玩家在用那个人说了什么（场景里说过），要翻出来，role 是 premise：¬ Honest w .xiaoming → ¬ Ate w .xiaohong、¬ Honest w .xiaogang → Ate w .xiaogang。'
      + '它只说了“他说假话的话会怎样”，不等于说了他说的是假话。',
  ],
  prompt: {
    split: '比如“小明和小红说的都是假话”拆成“小明说的是假话”“小红说的是假话”两句。',
    direction: '“小明说是小红吃的”和“小明说的是真话”是两句不一样的话；“只有一个人说了真话”和“有人说了真话”也不一样。',
    outside: '谁嘴上有奶油、谁爱吃甜的、谁平时老实、时间、小狗……',
    outsideReply: '谁嘴上有奶油，场景里没说。',
    story: '“说不定是小明吃的”“那说真话的就有两个人了”',
  },
  examples: [
    { text: '小明说是小红吃的，小刚说的是假话，所以是小刚吃的。', statements: [
      { said: '小明说是小红吃的', role: 'premise', reading: '小明说：“是小红吃的。”', lean: 'Honest w .xiaoming ↔ Ate w .xiaohong' },
      { said: '小刚说的是假话', role: 'premise', reading: '小刚说的是假话', lean: '¬ Honest w .xiaogang' },
      { said: '所以是小刚吃的', role: 'step', reading: '蛋糕是小刚偷吃的', lean: 'Ate w .xiaogang' },
    ] },
    { text: '如果小刚说了真话，那小明、小红说的都是假话，也就是不是小红吃的，又是小红吃的，矛盾。', statements: [
      { said: '如果小刚说了真话，那小明、小红说的都是假话', role: 'step', reading: '小刚说真话的话，小明小红都说假话', lean: 'Honest w .xiaogang → ¬ Honest w .xiaoming ∧ ¬ Honest w .xiaohong' },
      { said: '也就是不是小红吃的', role: 'premise', reading: '小明说的是假话，就是不是小红吃的', lean: '¬ Honest w .xiaoming → ¬ Ate w .xiaohong' },
      { said: '又是小红吃的', role: 'premise', reading: '小红说的是假话，就是小红吃的', lean: '¬ Honest w .xiaohong → Ate w .xiaohong' },
      { said: '矛盾', role: 'step', reading: '小刚说的不是真话', lean: '¬ Honest w .xiaogang' },
    ] },
    { text: '小刚嘴上有奶油，他平时就爱撒谎。', statements: [
      { said: '小刚嘴上有奶油', role: 'premise', reading: '小刚嘴上有奶油', outside: true, outsideReply: '谁嘴上有奶油，场景里没说。' },
      { said: '他平时就爱撒谎', role: 'premise', reading: '小刚平时爱撒谎', outside: true, outsideReply: '谁平时怎么样，场景里没说。' },
    ] },
  ],
  stories: {
    F5: (w, L) => {
      const ate = names(L, w.ate, true), honest = names(L, w.honest, true);
      if (ate.length !== 1) return '';
      if (honest.length > 1) return `说不定是${ate[0]}吃的。那${honest.join('和')}说的都是真话，说真话的就不止一个人了。`;
      if (!honest.length) return `说不定是${ate[0]}吃的，三个人说的都是假话。`;
      return '';
    },
    F1: (w, L) => {
      const ate = names(L, w.ate, true);
      return ate.length ? `说不定是${ate.join('和')}一起吃的。` : '说不定蛋糕是被小狗叼走的，三个人谁都没吃。';
    },
    F4: (w, L) => {
      const ate = names(L, w.ate, true);
      return ate.length === 1 ? `你没提小刚说了什么，那他的话是真是假，就和蛋糕没关系了。说不定是${ate[0]}吃的。` : '';
    },
    // 没用上小明（小红）的话：反例里不是小刚吃的，小刚说“不是我吃的”就成了真话
    F2: (w, L) => {
      const ate = names(L, w.ate, true);
      return ate.length === 1 && !w.ate[2] ? `你没用上小明的话。说不定是${ate[0]}吃的，那小刚说“不是我吃的”就是真话。` : '';
    },
    F3: (w, L) => {
      const ate = names(L, w.ate, true);
      return ate.length === 1 && !w.ate[2] ? `你没用上小红的话。说不定是${ate[0]}吃的，那小刚说“不是我吃的”就是真话。` : '';
    },
  },
};

export const AI_LEVELS = [VASE, PARK, RAIN, CAKE];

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
      tags: L.attrs.map((a) => ({ attr: a.id, on: w[a.id][k], text: w[a.id][k] ? a.on : a.off, icon: w[a.id][k] ? a.icon : a.iconOff || a.icon })),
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

// AI 讲不出来时的备用说法：照反例里缺的那件事说（每关的 stories），没写的就把那种情况念一遍
export function fallbackStory(L, i, missingFact) {
  const story = L.stories && L.stories[missingFact];
  const s = story ? story(worldOf(L, i), L) : '';
  return s || `比如这种情况：${worldWords(L, i)}。`;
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
