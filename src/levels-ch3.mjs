// 《较真》第三章“说服较真”（指挥关）：第 21–25 关。
//
// 玩法：较真不信一句话。玩家从积木区挑理由卡放进证明框（最多三条，不分先后，不用填满），
// 较真照着理由写证明，交给 Lean 检查。结果有四种：
//   1. 有一条理由不对：和场景里说的矛盾。较真指出框里第一条有问题的理由，说明为什么；
//   2. 有一条理由不一定：场景里没说，可能成立也可能不成立。较真摆出一种和场景说的都对得上、这条却不成立的情况；
//   3. 理由都对，但不够：较真摆出一种情况，这些理由在那里全都成立，结论却不成立；
//   4. 理由够了：较真认输，Lean 检查通过它照着理由写的证明。
// “场景说了什么”（Known）：第 21 关是一种确定的真实情况（real：今年的日历、礼堂 367 人）；
// 后四关是场景里交代过的几件事，也就是那几张“对”的理由卡（known.cards），别的事场景没说，可以是任何样子。
// 每张卡对不对、每种挑法够不够，都由 build/gen-ch3.mjs 写成 Lean 定理（lean/Ch3.lean），编译通过才算数；
// 网页只查表、画图、写解释（解释和表在构建时逐条核对，见 checkLevel）。
//
// 每关的结构：
//   cards：理由卡。lean 是 Lean 里的写法（w 是一种情况），holds(w) 是网页这边的同一个意思，用来核对。
//   W：用到的几种情况（网页的样子 + lean 写法）。concl(w)：结论在这种情况下成立不成立。
//   refute：不对的卡（为什么不对，配一种情况的图）；unsure：不一定的卡（fail 是它不成立的情况，hold 是它成立的情况）；
//   counter / counters：理由不够时按顺序找第一种让所有理由都成立的情况；needs：够用的那几张。
//   lean.defs / lean.enough / lean.falseProof / lean.notConcl：这一关要写进 Lean 的定义和证明。

export const CH3_TEXT = {
  tag: '说服它',
  origLabel: '你说',
  mineLabel: '你说',
  checkLabel: '说服较真',
  falseCard: {
    title: '这条不对！',
    lead: '可是实际上：',
    summary: '理由得是真的，较真才认。把这条换掉再试试。',
  },
  unsure: {
    title: '这条不一定！',
    lead: '说不定是这样：',
    summary: '谁也没说过这条，它可能成立，也可能不成立。理由得是确实知道的事，较真才认。把这条换掉再试试。',
  },
  short: {
    title: '理由还不够！',
    lead: '你看这种情况：',
    // 反例情况上面那句话：先说玩家没说的是哪件事（反例的 missing），再说“那就可能是这样”
    then: '那就可能是这样：',
    summary: '这种情况下，你给的理由全都成立，结论却不成立。所以光凭这几条理由，还说服不了较真。把没说的那件事补上再试试。',
  },
  pass: { title: '说服了！' },
  leanLegend: '∀ 读作“每一个”，∃ 读作“有一个”，∧ 读作“并且”，→ 读作“如果……就……”，≤ 读作“不超过”，< 读作“小于”。',
};

const TASK = '挑理由放进框里，说服较真。不用三格都填。';
const PEOPLE4 = ['小明', '小红', '小刚', '小华'];
const slots3 = () => [1, 2, 3].map((n) => ({ id: `r${n}`, hint: '理由', accepts: ['why'] }));
// 理由卡在积木区两张一行，字多的卡折成两行。| 是折行的地方：放得下就不折，放不下只在这里折，
// 免得折成“迟到的人都交了罚 / 款”这样；数字和单位之间不折开。界面用 wrap，句子和记录还用 text。
const WRAPS = {
  c1: '礼堂里有|367 个人', c2: '一年最多有|366 天', c3: '一年有|365 天', c4: '一年有|12 个月', c5: '每个月最多有|31 天', c6: '每个月都有|30 天',
  h1: '迟到的人|都交了罚款', h2: '交了罚款|就上不了光荣榜', h3: '小明|上了光荣榜', h4: '交了罚款的人|都迟到了', h5: '没迟到的人|都上了光荣榜', h6: '没上光荣榜的|都交了罚款',
  t1: '一共倒了|31 次', t2: '只有这三个人|倒过垃圾', t3: '一月有|31 天', t4: '每人倒的次数|一样多', t5: '小明|倒得最多', t6: '每个人|都倒过垃圾',
  k1: '每把钥匙|最多开一扇门', k2: '楼里|有四扇门', k3: '钥匙|只有三把', k4: '有一把钥匙|能开所有门', k5: '钥匙 A|能开 1 号门', k6: '每把钥匙|都能开一扇门',
  s1: '每次握手|都是两个人握的', s2: '每人记的都是|自己握手的次数', s3: '每两个人|最多握一次手', s4: '一共来了|四个人', s5: '每个人|都握过手', s6: '每个人握手的次数|都是双数',
};
// order 是理由卡在积木区的先后（两张一行）。要用的卡别总放在同一个位置（2026-12-22 打乱过一次）；
// 第 21 关第一张留着用不上的“一年有 12 个月”：新手指引的手示范拖的是第一张。
const blocksOf = (cards, order) => order.map((id) => {
  const text = cards.find((c) => c.id === id).text;
  if (!WRAPS[id]) return { id, group: 'why', text };
  // 原文在折行处有空格的，就在空格处折；没有的，加一个看不见的折行点；其余空格都不折开
  const [a, b] = WRAPS[id].split('|'), nb = (x) => x.replace(/ /g, '\u00A0');
  return { id, group: 'why', text, wrap: nb(a) + (text === `${a} ${b}` ? ' ' : '\u200B') + nb(b) };
});
const upTo = (n) => [...Array(n).keys()];
// 理由够了时，没用上的卡另外说一句
function extraNote(L, chosen) {
  const extra = chosen.filter((id) => !L.needs.includes(id)).map((id) => `“${L.cards.find((c) => c.id === id).text}”`);
  return extra.length ? `（${extra.join('、')}${extra.length > 1 ? '这几条' : '这条'}没用上。多说一句真话没关系。）` : '';
}
const leanBits = (a) => `bits [${a.map((x) => (x ? 'true' : 'false')).join(', ')}]`;
const leanNums = (a) => `nums [${a.join(', ')}]`;

// =====================================================================
// 第 21 关 生日
// 一种情况：礼堂里几个人，一年里每个月几天（按闰年算：2 月 29 日出生的人也在这天过生日）。
// 结论“一定有两人同一天生日”说的是：不管生日怎么排，都有两人撞上。
// =====================================================================
const MONTH_NAMES = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
const REAL_LENS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const yearOf = (s) => s.lens.reduce((a, b) => a + b, 0);

const BIRTHDAY_W = {
  real: { people: 367, lens: REAL_LENS, lean: '⟨367, [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]⟩' },
  w372: { people: 367, lens: Array(12).fill(31), lean: '⟨367, List.replicate 12 31⟩' },
  w366: { people: 366, lens: REAL_LENS, lean: '⟨366, [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]⟩' },
};

const BIRTHDAY_CARDS = [
  { id: 'c1', text: '礼堂里有 367 个人', lean: 'w.people = 367', holds: (s) => s.people === 367 },
  { id: 'c2', text: '一年最多有 366 天', lean: 'yearLen w ≤ 366', holds: (s) => yearOf(s) <= 366 },
  { id: 'c3', text: '一年有 365 天', lean: 'yearLen w = 365', holds: (s) => yearOf(s) === 365 },
  { id: 'c4', text: '一年有 12 个月', lean: 'w.lens.length = 12', holds: (s) => s.lens.length === 12 },
  { id: 'c5', text: '每个月最多有 31 天', lean: '∀ d ∈ w.lens, d ≤ 31', holds: (s) => s.lens.every((d) => d <= 31) },
  { id: 'c6', text: '每个月都有 30 天', lean: '∀ d ∈ w.lens, d = 30', holds: (s) => s.lens.every((d) => d === 30) },
];

// 板子上画的东西：十二个月各几天、一年几天、礼堂几个人；hl 是要标红的
function birthdayFacts(name, mark = {}) {
  const s = BIRTHDAY_W[name];
  const leap = name !== 'w372';
  return {
    cal: {
      months: s.lens.map((d, m) => ({ name: MONTH_NAMES[m], days: d, hl: !!(mark.months && mark.months(d, m)) })),
      yearText: `${leap ? '闰年' : '一年'} ${yearOf(s)} 天`, hlYear: !!mark.year,
      peopleText: `礼堂 ${s.people} 人`, hlPeople: !!mark.people, showPeople: mark.showPeople !== false,
    },
  };
}

export const BIRTHDAY = {
  id: 'L21', mode: 'build', cmd: true, chapter: 3, name: '生日', view: 'cal', text: CH3_TEXT,
  scene: '开学典礼，礼堂里坐满了人。签到表上一共签了 367 个名字。',
  original: '礼堂里一定有两人同一天生日。',
  conclusion: '礼堂里一定有两人同一天生日',
  conclusionShort: '一定有两人同一天生日', // 框里“所以……”那一行，短一点免得折行
  aiSays: '我不信。凭什么一定有？',
  task: TASK,
  groupNames: { why: '' }, // 积木区不写组名
  blocks: blocksOf(BIRTHDAY_CARDS, ['c4', 'c6', 'c1', 'c5', 'c3', 'c2']),
  slots: slots3(),
  hints: [
    '较真很较真：大家常说的话，不一定每一年都对。',
    '想一想：要是一年的天数比礼堂里的人还多，还能保证有两个人撞上同一天吗？',
    '要说清两件事：礼堂里有几个人，一年最多有几天。',
  ],
  countNote: '生日的排法有 366 的 367 次方种',
  cards: BIRTHDAY_CARDS,
  W: BIRTHDAY_W,
  known: { world: 'real' },
  // 不管生日怎么排都有两人撞上 ⟺ 人比天数多（人不比天数多时，一人一天就谁也不撞）
  concl: (s) => yearOf(s) < s.people,
  refute: {
    c3: { why: '闰年有 366 天。', sit: '闰年的二月有 29 天，这一年就有 366 天。2 月 29 日出生的人，也在这一天过生日。',
      facts: () => birthdayFacts('real', { months: (d, m) => m === 1, year: true, showPeople: false }) },
    c6: { why: '1 月有 31 天，2 月只有 28 或 29 天。', sit: '一年里只有 4 月、6 月、9 月、11 月是 30 天；别的月份都是 31 天，只有二月是 28 天，闰年 29 天。',
      facts: () => birthdayFacts('real', { months: (d) => d !== 30, showPeople: false }) },
  },
  unsure: {},
  counter: ['w372', 'w366'],
  counters: {
    w372: {
      miss: 'c2', missing: '你没说一年最多有几天',
      sit: '要是每个月都有 31 天，一年就有 372 天。367 个人一人占一天，还空着 5 天，谁也不和谁同一天过生日。',
      why: { c1: '这里正好 367 个人。', c4: '这里一年也是 12 个月。', c5: '这里每个月都是 31 天，没超过。' },
      whyNot: '367 个人可以各占一天，谁也不撞。',
      facts: () => birthdayFacts('w372', { year: true }),
    },
    w366: {
      miss: 'c1', missing: '你没说礼堂里有几个人',
      sit: '要是礼堂里只有 366 个人：一年 366 天（算上 2 月 29 日），一人占一天正好排满，谁也不和谁同一天过生日。',
      why: { c2: '这里一年 366 天，没超过。', c4: '这里一年也是 12 个月。', c5: '这里最长的月份是 31 天，没超过。' },
      whyNot: '366 个人可以各占一天，谁也不撞。',
      facts: () => birthdayFacts('w366', { people: true }),
    },
  },
  needs: ['c1', 'c2'],
  proofText(chosen) {
    return '较真照你的理由写了证明：一年最多 366 天，礼堂里却有 367 个人。就算前 366 个人的生日各不相同，把 366 天全占满了，'
      + '第 367 个人的生日也只能落在其中某一天，和那天的人撞上。这就是抽屉原理。'
      + `${this.countNote}，一种一种试是试不完的；Lean 检查的是这份证明本身：不管生日怎么排，都一定有两个人同一天过生日。`
      + extraNote(this, chosen);
  },
  quip: '好吧，人比日子多，总有两个人挤在同一天。我服了。',
  // 过关后给玩家看的 Lean 证明：原样写进 lean/Ch3.lean 一起编译，下面的 enough 就是用它证的
  leanShow: [
    '-- 礼堂里 367 个人，编成 0 到 366 号',
    '-- b i：i 号的生日是一年里的第几天（从 0 数）',
    '-- h：一年最多 366 天，每人的生日都在里面',
    'theorem birthday (b : Nat → Nat)',
    '    (h : ∀ i, i ≤ 366 → b i < 366) :',
    '    ∃ i j, i < j ∧ j ≤ 366 ∧ b i = b j :=',
    '  php 366 b h  -- 抽屉原理',
  ].join('\n'),
  leanNote: 'php 是抽屉原理：n + 1 个人的生日都在 n 天里，就一定有两人同一天。Lean 用归纳法证明了它对任何 n 都成立，上面这份证明直接套用 n = 366。',
  lean: {
    defs: `/-- 一种情况：礼堂里几个人（people），一年里每个月几天（lens，按闰年算）。 -/
structure W where
  people : Nat
  lens : List Nat

/-- 一年一共几天 -/
def yearLen (s : W) : Nat := s.lens.foldl (· + ·) 0
/-- 生日排法 b 说得通：每个人（0 到 people - 1 号）的生日都是一年里的某一天 -/
def Fits (s : W) (b : Nat → Nat) : Prop := ∀ i, i < s.people → b i < yearLen s
/-- 有两个人是同一天过生日 -/
def SameDay (s : W) (b : Nat → Nat) : Prop := ∃ i j, i < j ∧ j < s.people ∧ b i = b j
/-- 结论：不管生日怎么排，都一定有两人同一天生日 -/
def Concl (s : W) : Prop := ∀ b, Fits s b → SameDay s b
`,
    // 两种反例情况：一人一天（b = id）说得通，却没人同一天
    extra: () => ['w372', 'w366'].map((w) => {
      const st = BIRTHDAY_W[w];
      return `theorem ${w}_fits : Fits ${w} id := by
  intro i hi
  have hp : ${w}.people = ${st.people} := rfl
  have hy : yearLen ${w} = ${yearOf(st)} := by decide
  show i < yearLen ${w}
  omega
theorem ${w}_none : ¬ SameDay ${w} id := by
  rintro ⟨i, j, hij, _, he⟩
  simp only [id] at he
  omega
`;
    }).join(''),
    enough: `theorem enough (s : W) (h_c1 : c1 s) (h_c2 : c2 s) : Concl s := by
  intro b fits
  have hp : s.people = 367 := h_c1
  have hy : yearLen s ≤ 366 := h_c2
  obtain ⟨i, j, hij, hj, he⟩ := birthday b (fun i hi => by
    have := fits i (by omega)
    omega)
  exact ⟨i, j, hij, by omega, he⟩
`,
    notConcl: (w) => `(fun hc => ${w}_none (hc id ${w}_fits))`,
  },
};

// =====================================================================
// 第 22 关 光荣榜
// 一种情况：小明、小红、小刚三个人，每人这周迟到没有（late）、交没交罚款（paid）、上没上光荣榜（honor）。
// =====================================================================
const hw = (rows) => ({ late: rows.map((r) => r[0]), paid: rows.map((r) => r[1]), honor: rows.map((r) => r[2]) });
const HONOR_W = {
  // 场景说的都对得上（Known）的几种
  kRed: hw([[0, 0, 1], [0, 1, 0], [0, 0, 0]]), // 小红没迟到却交了罚款
  kAll: hw([[0, 0, 1], [0, 0, 1], [0, 0, 1]]), // 谁都没迟到，都上了榜
  kGang: hw([[0, 0, 1], [0, 0, 1], [0, 0, 0]]), // 小刚没迟到，也没上榜
  kHong: hw([[0, 0, 1], [0, 0, 0], [1, 1, 0]]), // 小红没迟到没交罚款，也没上榜
  kLate2: hw([[0, 0, 1], [1, 1, 0], [1, 1, 0]]), // 小红、小刚迟到了，交了罚款，没上榜
  // 理由不够时的情况：小明都迟到了
  noC: hw([[1, 1, 0], [0, 0, 1], [0, 0, 1]]),
  noB: hw([[1, 1, 1], [0, 0, 1], [0, 0, 1]]),
  noA: hw([[1, 0, 1], [0, 1, 0], [0, 0, 1]]),
};
for (const w of Object.values(HONOR_W)) w.lean = `⟨${leanBits(w.late)}, ${leanBits(w.paid)}, ${leanBits(w.honor)}⟩`;
const all3 = (f) => upTo(3).every(f);
const HONOR_CARDS = [
  { id: 'h1', text: '迟到的人都交了罚款', lean: '∀ x, x < 3 → w.late x = true → w.paid x = true', holds: (w) => all3((x) => !w.late[x] || w.paid[x]) },
  { id: 'h2', text: '交了罚款就上不了光荣榜', lean: '∀ x, x < 3 → w.paid x = true → ¬ w.honor x = true', holds: (w) => all3((x) => !w.paid[x] || !w.honor[x]) },
  { id: 'h3', text: '小明上了光荣榜', lean: 'w.honor 0 = true', holds: (w) => !!w.honor[0] },
  { id: 'h4', text: '交了罚款的人都迟到了', lean: '∀ x, x < 3 → w.paid x = true → w.late x = true', holds: (w) => all3((x) => !w.paid[x] || w.late[x]) },
  { id: 'h5', text: '没迟到的人都上了光荣榜', lean: '∀ x, x < 3 → ¬ w.late x = true → w.honor x = true', holds: (w) => all3((x) => w.late[x] || w.honor[x]) },
  { id: 'h6', text: '没上光荣榜的都交了罚款', lean: '∀ x, x < 3 → ¬ w.honor x = true → w.paid x = true', holds: (w) => all3((x) => w.honor[x] || w.paid[x]) },
];
const honorFacts = (name, hl) => ({ honor: { people: upTo(3).map((x) => ({ late: !!HONOR_W[name].late[x], paid: !!HONOR_W[name].paid[x], honor: !!HONOR_W[name].honor[x] })), hl } });

export const HONOR = {
  id: 'L22', mode: 'build', cmd: true, chapter: 3, name: '光荣榜', view: 'honor', text: CH3_TEXT,
  scene: '班规：迟到要交罚款；交了罚款，这周就上不了光荣榜。周五的光荣榜上有小明。',
  original: '小明这周一定没迟到。',
  conclusion: '小明这周一定没迟到',
  conclusionShort: '小明这周没迟到',
  aiSays: '我不信。你又没看见他几点到的。',
  task: TASK,
  groupNames: { why: '' },
  blocks: blocksOf(HONOR_CARDS, ['h3', 'h4', 'h6', 'h1', 'h2', 'h5']),
  slots: slots3(),
  hints: [
    '从“小明上了光荣榜”往回想。',
    '要是小明迟到了，按班规会怎么样？一步一步往下推。',
    '要三条：迟到就得交罚款，交了罚款就上不了光荣榜，小明上了光荣榜。',
  ],
  cards: HONOR_CARDS,
  W: HONOR_W,
  known: { cards: ['h1', 'h2', 'h3'] },
  concl: (w) => !w.late[0],
  refute: {},
  unsure: {
    h4: { fail: 'kRed', hold: 'kAll', why: '小红交了罚款，可她没迟到。',
      sit: '班规只说迟到要交罚款，没说别的事不罚。说不定小红是忘了值日被罚的款，她这周一次也没迟到。', facts: () => honorFacts('kRed', [1]) },
    h5: { fail: 'kGang', hold: 'kAll', why: '小刚没迟到，可他没上光荣榜。',
      sit: '光荣榜不一定把没迟到的人都写上。说不定小刚天天准时，这周也没上榜。', facts: () => honorFacts('kGang', [2]) },
    h6: { fail: 'kHong', hold: 'kLate2', why: '小红没上光荣榜，可她没交罚款。',
      sit: '班规只说交了罚款就上不了榜，没说没上榜的都交了罚款。说不定小红没迟到，也没交罚款，只是没上榜。', facts: () => honorFacts('kHong', [1]) },
  },
  counter: ['noC', 'noB', 'noA'],
  counters: {
    noC: { miss: 'h3', missing: '你没说小明上没上光荣榜',
      sit: '要是光荣榜上没有小明：他迟到了，交了罚款，没上榜。班规一条也没破，可小明迟到了。',
      why: { h1: '迟到的小明交了罚款。', h2: '交了罚款的小明没上光荣榜。' }, whyNot: '小明迟到了。', facts: () => honorFacts('noC', [0]) },
    noB: { miss: 'h2', missing: '你没说交了罚款能不能上榜',
      sit: '要是交了罚款也能上光荣榜：小明迟到了，交了罚款，照样上了榜。',
      why: { h1: '迟到的小明交了罚款。', h3: '光荣榜上有小明。' }, whyNot: '小明迟到了。', facts: () => honorFacts('noB', [0]) },
    noA: { miss: 'h1', missing: '你没说迟到了要不要交罚款',
      sit: '要是迟到了不用交罚款：小明迟到了，没交罚款，照样上了榜。',
      why: { h2: '交了罚款的小红没上光荣榜。', h3: '光荣榜上有小明。' }, whyNot: '小明迟到了。', facts: () => honorFacts('noA', [0]) },
  },
  needs: ['h1', 'h2', 'h3'],
  proofText(chosen) {
    return '较真照你的理由写了证明：要是小明迟到了，按班规他就得交罚款；交了罚款，这周就上不了光荣榜。可光荣榜上明明有小明，所以他不可能迟到。'
      + '这份证明不用知道班里有多少人、别人迟没迟到，对任何一个班都成立；Lean 检查的就是它。' + extraNote(this, chosen);
  },
  quip: '好吧，迟到就上不了榜，他上了榜，那就是没迟到。我服了。',
  leanShow: [
    '-- Late、Paid、Honor：迟到了、交了罚款、上了榜',
    '-- h1：迟到的人都交了罚款',
    '-- h2：交了罚款就上不了光荣榜',
    '-- h3：小明（xm）上了光荣榜',
    'theorem honor {P : Type}',
    '    (Late Paid Honor : P → Prop)',
    '    (xm : P)',
    '    (h1 : ∀ x, Late x → Paid x)',
    '    (h2 : ∀ x, Paid x → ¬ Honor x)',
    '    (h3 : Honor xm) : ¬ Late xm :=',
    '  fun hl => h2 xm (h1 xm hl) h3',
  ].join('\n'),
  leanNote: '证明只有最后一行：假设小明迟到了（hl），由 h1 他交了罚款，再由 h2 他就上不了榜，和 h3 矛盾。P 可以是任何一群人，所以不用一个一个去查。',
  leanLegend: '∀ 读作“每一个”，→ 读作“如果……就……”，¬ 读作“不”。',
  lean: {
    defs: `/-- 一种情况：0、1、2 号是小明、小红、小刚；每人这周迟到没有、交没交罚款、上没上光荣榜 -/
structure W where
  late : Nat → Bool
  paid : Nat → Bool
  honor : Nat → Bool

def bits (l : List Bool) (i : Nat) : Bool := l.getD i false
/-- 结论：小明这周没迟到 -/
abbrev Concl (w : W) : Prop := ¬ w.late 0 = true
`,
    enough: `theorem enough (w : W) (h_h1 : h1 w) (h_h2 : h2 w) (h_h3 : h3 w) : Concl w := fun hl =>
  honor (fun x => x < 3 ∧ w.late x = true) (fun x => x < 3 ∧ w.paid x = true) (fun x => w.honor x = true) 0
    (fun x ⟨hx, h⟩ => ⟨hx, h_h1 x hx h⟩) (fun x ⟨hx, h⟩ => h_h2 x hx h) h_h3 ⟨by decide, hl⟩
`,
  },
};

// =====================================================================
// 第 23 关 倒垃圾
// 一种情况：几个人倒过垃圾（people），每人倒了几次（count），这个月几天（days）。
// =====================================================================
const TRASH_W = {
  kA: { people: 3, count: [11, 10, 10], days: 31 },
  kB: { people: 3, count: [10, 11, 10], days: 31 },
  kC: { people: 3, count: [16, 15, 0], days: 31 },
  w4: { people: 4, count: [8, 8, 8, 7], days: 31 },
  w30: { people: 3, count: [10, 10, 10], days: 31 },
};
for (const w of Object.values(TRASH_W)) w.lean = `⟨${w.people}, ${leanNums(w.count)}, ${w.days}⟩`;
const totalOf = (w) => w.count.slice(0, w.people).reduce((a, b) => a + b, 0);
const everyone = (w, f) => upTo(w.people).every((i) => f(w.count[i] ?? 0, i));
const TRASH_CARDS = [
  { id: 't1', text: '一共倒了 31 次', lean: 'total w.count w.people = 31', holds: (w) => totalOf(w) === 31 },
  { id: 't2', text: '只有这三个人倒过垃圾', lean: 'w.people = 3', holds: (w) => w.people === 3 },
  { id: 't3', text: '一月有 31 天', lean: 'w.days = 31', holds: (w) => w.days === 31 },
  { id: 't4', text: '每人倒的次数一样多', lean: '∀ i, i < w.people → w.count i = w.count 0', holds: (w) => everyone(w, (n) => n === w.count[0]) },
  { id: 't5', text: '小明倒得最多', lean: '∀ i, i < w.people → w.count i ≤ w.count 0', holds: (w) => everyone(w, (n) => n <= w.count[0]) },
  { id: 't6', text: '每个人都倒过垃圾', lean: '∀ i, i < w.people → 1 ≤ w.count i', holds: (w) => everyone(w, (n) => n >= 1) },
];
const trashFacts = (name, hl, hlSum = false) => {
  const w = TRASH_W[name];
  return { count: { names: PEOPLE4.slice(0, w.people), counts: w.count.slice(0, w.people), hl, sum: [{ text: `一共 ${totalOf(w)} 次`, hl: hlSum }] } };
};

export const TRASH = {
  id: 'L23', mode: 'build', cmd: true, chapter: 3, name: '倒垃圾', view: 'count', text: CH3_TEXT,
  scene: '一月份，宿舍的垃圾一共倒了 31 次，都是小明、小红、小刚倒的。',
  original: '一定有人倒了至少 11 次垃圾。',
  conclusion: '一定有人倒了至少 11 次垃圾',
  conclusionShort: '有人倒了至少 11 次',
  aiSays: '我不信。每人倒十次，不也差不多吗？',
  task: TASK,
  groupNames: { why: '' },
  blocks: blocksOf(TRASH_CARDS, ['t5', 't3', 't6', 't1', 't2', 't4']),
  slots: slots3(),
  hints: [
    '要是三个人都不到 11 次，一共最多能倒几次？',
    '每人最多 10 次，三个人最多 30 次，可一共倒了 31 次。',
    '要说清两件事：一共倒了几次，是几个人倒的。',
  ],
  cards: TRASH_CARDS,
  W: TRASH_W,
  known: { cards: ['t1', 't2', 't3'] },
  concl: (w) => upTo(w.people).some((i) => (w.count[i] ?? 0) >= 11),
  refute: {
    t4: { world: 'kA', lead: '可是分不平：', why: '31 次分给三个人，分不成一样多。',
      sit: '每人 10 次一共才 30 次，每人 11 次就是 33 次了。多出来的那 1 次总得有人倒，次数就不一样了。', facts: () => trashFacts('kA', [0]) },
  },
  unsure: {
    t5: { fail: 'kB', hold: 'kA', why: '这里小红比小明多倒了 1 次。',
      sit: '说不定是小红倒得最多：小明 10 次，小红 11 次，小刚 10 次，加起来也是 31 次。', facts: () => trashFacts('kB', [1]) },
    t6: { fail: 'kC', hold: 'kA', why: '这里小刚一次都没倒。',
      sit: '说不定小刚一次都没倒：小明倒了 16 次，小红倒了 15 次，加起来也是 31 次。', facts: () => trashFacts('kC', [2]) },
  },
  counter: ['w4', 'w30'],
  counters: {
    w4: { miss: 't2', missing: '你没说是几个人倒的',
      sit: '要是还有第四个人帮忙：小华也倒了 7 次，四个人一共倒了 31 次，可谁都不到 11 次。',
      why: { t1: '这里一共也是 31 次。', t3: '这里也是一月，31 天。' }, whyNot: '倒得最多的人也只倒了 8 次。', facts: () => trashFacts('w4', [3]) },
    w30: { miss: 't1', missing: '你没说一共倒了几次',
      sit: '要是这个月只倒了 30 次：三个人各倒 10 次，谁都不到 11 次。一月有 31 天，可不一定天天都倒垃圾。',
      why: { t2: '这里也只有他们三个倒。', t3: '这里也是一月，31 天。' }, whyNot: '三个人都只倒了 10 次。', facts: () => trashFacts('w30', [], true) },
  },
  needs: ['t1', 't2'],
  proofText(chosen) {
    return '较真照你的理由写了证明：要是三个人都不到 11 次，每人最多 10 次，三个人加起来最多 30 次。可一共倒了 31 次，比 30 多，所以一定有人倒了至少 11 次。'
      + '不管这 31 次怎么分，这份证明都成立；Lean 检查的就是它。' + extraNote(this, chosen);
  },
  quip: '好吧，每人十次才三十次，多出来的那次总得有人倒。我服了。',
  leanShow: [
    '-- n i：i 号倒了几次（0、1、2 号是三个人）',
    '-- total n 3：三个人一共倒了几次',
    'theorem trash (n : Nat → Nat)',
    '    (h : total n 3 = 31) :',
    '    ∃ i, i < 3 ∧ 11 ≤ n i := by',
    '  -- 把 total 展开：n 0 + n 1 + n 2 = 31',
    '  simp only [total] at h',
    '  by_cases h0 : 11 ≤ n 0',
    '  · exact ⟨0, by omega, h0⟩',
    '  by_cases h1 : 11 ≤ n 1',
    '  · exact ⟨1, by omega, h1⟩',
    '  exact ⟨2, by omega, by omega⟩',
  ].join('\n'),
  leanNote: '分三种情况：小明到了 11 次，就是他；小红到了，就是她；两人都不到，每人最多 10 次，小刚就至少 31 − 10 − 10 = 11 次。omega 负责算术。',
  leanLegend: '∃ 读作“有一个”，∧ 读作“并且”，≤ 读作“不超过”，< 读作“小于”。',
  lean: {
    defs: `/-- 一种情况：几个人倒过垃圾（0 到 people - 1 号），每人倒了几次，这个月几天 -/
structure W where
  people : Nat
  count : Nat → Nat
  days : Nat

def nums (l : List Nat) (i : Nat) : Nat := l.getD i 0
/-- total n k：0 到 k - 1 号一共倒了几次 -/
def total (n : Nat → Nat) : Nat → Nat
  | 0 => 0
  | k + 1 => total n k + n k
/-- 结论：有人倒了至少 11 次 -/
abbrev Concl (w : W) : Prop := ∃ i, i < w.people ∧ 11 ≤ w.count i
`,
    enough: `theorem enough (w : W) (h_t1 : t1 w) (h_t2 : t2 w) : Concl w := by
  have hb : w.people = 3 := h_t2
  have ha : total w.count w.people = 31 := h_t1
  rw [hb] at ha
  obtain ⟨i, hi, h⟩ := trash w.count ha
  exact ⟨i, by omega, h⟩
`,
    falseProof: {
      t4: `by
  intro w ⟨h31, h3, _⟩ e
  have hb : w.people = 3 := h3
  have ha : total w.count w.people = 31 := h31
  rw [hb] at ha
  have e1 := e 1 (by omega)
  have e2 := e 2 (by omega)
  simp only [total] at ha
  omega`,
    },
  },
};

// =====================================================================
// 第 24 关 钥匙和门
// 一种情况：几把钥匙（keys）、几扇门（doors），opens k d：k 号钥匙能不能开 d 号门。
// =====================================================================
const grid = (keys, doors, pairs) => upTo(keys).map((k) => upTo(doors).map((d) => pairs.some(([a, b]) => a === k && b === d)));
const KEYS_W = {
  kDiag: { keys: 3, doors: 4, opens: grid(3, 4, [[0, 0], [1, 1], [2, 2]]) },
  kShift: { keys: 3, doors: 4, opens: grid(3, 4, [[0, 1], [1, 2], [2, 3]]) },
  kNoC: { keys: 3, doors: 4, opens: grid(3, 4, [[0, 0], [1, 1]]) },
  kd4: { keys: 4, doors: 4, opens: grid(4, 4, [[0, 0], [1, 1], [2, 2], [3, 3]]) },
  kd3: { keys: 3, doors: 3, opens: grid(3, 3, [[0, 0], [1, 1], [2, 2]]) },
  kdA: { keys: 3, doors: 4, opens: grid(3, 4, [[0, 0], [0, 1], [0, 2], [0, 3]]) },
};
for (const w of Object.values(KEYS_W)) w.lean = `⟨${w.keys}, ${w.doors}, grid [${w.opens.map((r) => `[${r.map(String).join(', ')}]`).join(', ')}]⟩`;
const opensOf = (w, k, d) => !!(w.opens[k] && w.opens[k][d]);
const KEYS_CARDS = [
  { id: 'k1', text: '每把钥匙最多开一扇门', lean: '∀ k, k < w.keys → ∀ d₁, d₁ < w.doors → ∀ d₂, d₂ < w.doors → w.opens k d₁ = true → w.opens k d₂ = true → d₁ = d₂',
    holds: (w) => upTo(w.keys).every((k) => upTo(w.doors).filter((d) => opensOf(w, k, d)).length <= 1) },
  { id: 'k2', text: '楼里有四扇门', lean: 'w.doors = 4', holds: (w) => w.doors === 4 },
  { id: 'k3', text: '钥匙只有三把', lean: 'w.keys = 3', holds: (w) => w.keys === 3 },
  { id: 'k4', text: '有一把钥匙能开所有门', lean: '∃ k, k < w.keys ∧ ∀ d, d < w.doors → w.opens k d = true',
    holds: (w) => upTo(w.keys).some((k) => upTo(w.doors).every((d) => opensOf(w, k, d))) },
  { id: 'k5', text: '钥匙 A 能开 1 号门', lean: 'w.opens 0 0 = true', holds: (w) => opensOf(w, 0, 0) },
  { id: 'k6', text: '每把钥匙都能开一扇门', lean: '∀ k, k < w.keys → ∃ d, d < w.doors ∧ w.opens k d = true',
    holds: (w) => upTo(w.keys).every((k) => upTo(w.doors).some((d) => opensOf(w, k, d))) },
];
const keysFacts = (name, mark = {}) => {
  const w = KEYS_W[name];
  return { kd: { keys: w.keys, doors: w.doors, opens: w.opens.map((r) => [...r]), hlKeys: mark.keys || [], hlDoors: mark.doors || [], hlCells: mark.cells || [] } };
};

export const KEYDOORS = {
  id: 'L24', mode: 'build', cmd: true, chapter: 3, name: '钥匙和门', view: 'kd', text: CH3_TEXT,
  scene: '楼里有四扇门，管理员只有 A、B、C 三把钥匙。这种锁很特别：每把钥匙最多只能开一扇门。',
  original: '至少有一扇门，三把钥匙都打不开。',
  conclusion: '至少有一扇门，三把钥匙都打不开',
  conclusionShort: '有一扇门谁也打不开',
  aiSays: '我不信。说不定哪扇门都有钥匙能开。',
  task: TASK,
  groupNames: { why: '' },
  blocks: blocksOf(KEYS_CARDS, ['k1', 'k4', 'k3', 'k5', 'k6', 'k2']),
  slots: slots3(),
  hints: [
    '三把钥匙，每把最多开一扇门，最多能开几扇？',
    '三把钥匙最多开三扇门，可楼里有四扇门。',
    '要说清三件事：钥匙有几把，门有几扇，每把钥匙能开几扇。',
  ],
  cards: KEYS_CARDS,
  W: KEYS_W,
  known: { cards: ['k1', 'k2', 'k3'] },
  concl: (w) => upTo(w.doors).some((d) => upTo(w.keys).every((k) => !opensOf(w, k, d))),
  refute: {
    k4: { world: 'kDiag', lead: '可是做不到：', why: '每把钥匙最多开一扇门，开不了四扇。',
      sit: '这种锁一把钥匙最多开一扇门，能开所有门的万能钥匙，这里没有。比如可能是这样：钥匙 A 只开 1 号门。', facts: () => keysFacts('kDiag', { keys: [0] }) },
  },
  unsure: {
    k5: { fail: 'kShift', hold: 'kDiag', why: '这里钥匙 A 开的是 2 号门。',
      sit: '说不定钥匙 A 开的是 2 号门，1 号门哪把钥匙都打不开。', facts: () => keysFacts('kShift', { keys: [0], doors: [0], cells: [[0, 0]] }) },
    k6: { fail: 'kNoC', hold: 'kDiag', why: '这里钥匙 C 一扇门都开不了。',
      sit: '说不定钥匙 C 哪扇门都开不了，比如它其实是别的楼的钥匙。', facts: () => keysFacts('kNoC', { keys: [2] }) },
  },
  counter: ['kd4', 'kd3', 'kdA'],
  counters: {
    kd4: { miss: 'k3', missing: '你没说钥匙有几把',
      sit: '要是还有第四把钥匙 D：四把钥匙各开一扇门，四扇门都能打开。',
      why: { k1: '这里每把钥匙也只开一扇门。', k2: '这里也是四扇门。' }, whyNot: '四扇门都有钥匙能开。', facts: () => keysFacts('kd4', { keys: [3] }) },
    kd3: { miss: 'k2', missing: '你没说楼里有几扇门',
      sit: '要是楼里只有三扇门：三把钥匙各开一扇，三扇门都能打开。',
      why: { k1: '这里每把钥匙也只开一扇门。', k3: '这里也只有三把钥匙。' }, whyNot: '三扇门都有钥匙能开。', facts: () => keysFacts('kd3', {}) },
    kdA: { miss: 'k1', missing: '你没说一把钥匙能开几扇门',
      sit: '要是一把钥匙能开好几扇门：钥匙 A 一把就把四扇门全打开了。',
      why: { k2: '这里也是四扇门。', k3: '这里也只有三把钥匙。' }, whyNot: '四扇门钥匙 A 都能开。', facts: () => keysFacts('kdA', { keys: [0] }) },
  },
  needs: ['k1', 'k2', 'k3'],
  proofText(chosen) {
    return '较真照你的理由写了证明：三把钥匙，每把最多开一扇门，加起来最多开三扇门。楼里却有四扇门，所以至少有一扇门，三把钥匙都打不开。'
      + '这又是抽屉原理：要是四扇门都有钥匙能开，就有两扇门得靠同一把钥匙，可一把钥匙最多开一扇门。Lean 检查的就是这份证明。' + extraNote(this, chosen);
  },
  quip: '好吧，三把钥匙顶多开三扇门，第四扇只能干瞪眼。我服了。',
  leanShow: [
    '-- 钥匙 0、1、2 号，门 0 到 3 号',
    '-- opens k d：k 号钥匙能开 d 号门吗',
    '-- one：每把钥匙最多开一扇门',
    'theorem keys34',
    '    (opens : Nat → Nat → Bool)',
    '    (one : ∀ k < 3, ∀ d₁ < 4, ∀ d₂ < 4,',
    '      opens k d₁ → opens k d₂ →',
    '      d₁ = d₂) :',
    '    ∃ d < 4, ∀ k < 3,',
    '      opens k d = false :=',
    '  locked 3 4 opens (by decide) one',
  ].join('\n'),
  leanNote: 'locked 是 Lean 证明过的一般道理：钥匙比门少（3 < 4，by decide 算出来），每把钥匙又最多开一扇门，就一定有门打不开。它的证明用的是生日那关的抽屉原理 php：要是每扇门都有钥匙能开，就有两扇门挑到同一把钥匙。',
  leanLegend: '∀ 读作“每一个”，∃ 读作“有一个”，→ 读作“如果……就……”，< 读作“小于”。',
  lean: {
    defs: `/-- 一种情况：几把钥匙（0 到 keys - 1 号）、几扇门（0 到 doors - 1 号），opens k d：k 号钥匙能不能开 d 号门 -/
structure W where
  keys : Nat
  doors : Nat
  opens : Nat → Nat → Bool

def grid (rows : List (List Bool)) (k d : Nat) : Bool := (rows.getD k []).getD d false
/-- 结论：有一扇门，哪把钥匙都打不开 -/
abbrev Concl (w : W) : Prop := ∃ d, d < w.doors ∧ ∀ k, k < w.keys → w.opens k d = false

/-- 钥匙比门少，每把钥匙最多开一扇门，就一定有一扇门哪把钥匙都打不开（对任何几把钥匙、几扇门都成立）。 -/
theorem locked (keys doors : Nat) (opens : Nat → Nat → Bool) (hlt : keys < doors)
    (one : ∀ k, k < keys → ∀ d₁, d₁ < doors → ∀ d₂, d₂ < doors → opens k d₁ = true → opens k d₂ = true → d₁ = d₂) :
    ∃ d, d < doors ∧ ∀ k, k < keys → opens k d = false := by
  apply Classical.byContradiction
  intro hno
  -- 反过来假设每扇门都有钥匙能开
  have hall : ∀ d, d < doors → ∃ k, k < keys ∧ opens k d = true := by
    intro d hd
    apply Classical.byContradiction
    intro hk
    apply hno
    refine ⟨d, hd, fun k hk' => ?_⟩
    cases h : opens k d
    · rfl
    · exact absurd ⟨k, hk', h⟩ hk
  -- 每扇门挑一把能开它的钥匙：f d 是那把钥匙的号
  let f := fun d => if hd : d < doors then Classical.choose (hall d hd) else 0
  have spec : ∀ d (hd : d < doors), f d < keys ∧ opens (f d) d = true := by
    intro d hd
    have := Classical.choose_spec (hall d hd)
    simp only [f, hd, dite_true]
    exact this
  -- 前 keys + 1 扇门落在 keys 把钥匙上：有两扇门挑到了同一把钥匙（抽屉原理）
  obtain ⟨i, j, hij, hj, he⟩ := php keys f (fun i hi => (spec i (by omega)).1)
  have si := spec i (by omega)
  have sj := spec j (by omega)
  rw [he] at si
  -- 这把钥匙开了两扇不同的门，和“最多开一扇”矛盾
  have := one (f j) sj.1 i (by omega) j (by omega) si.2 sj.2
  omega
`,
    enough: `theorem enough (w : W) (h_k1 : k1 w) (h_k2 : k2 w) (h_k3 : k3 w) : Concl w := by
  have hd : w.doors = 4 := h_k2
  have hk : w.keys = 3 := h_k3
  obtain ⟨d, hd', h⟩ := keys34 w.opens (fun k hk' d₁ h₁ d₂ h₂ => h_k1 k (by omega) d₁ (by omega) d₂ (by omega))
  exact ⟨d, by omega, fun k hk' => h k (by omega)⟩
`,
    falseProof: {
      k4: `by
  rintro w ⟨one, hd, _⟩ ⟨k, hk, h⟩
  have hb : w.doors = 4 := hd
  have := one k hk 0 (by omega) 1 (by omega) (h 0 (by omega)) (h 1 (by omega))
  omega`,
    },
  },
};

// =====================================================================
// 第 25 关 握手
// 一种情况：几个人（people），每一次握手是哪几个人（events），每人记下的次数（wrote）。
// =====================================================================
const SHAKE_W = {
  kPair: { people: 4, events: [[0, 1]], wrote: [1, 1, 0, 0] },
  kTwo: { people: 4, events: [[0, 1], [2, 3]], wrote: [1, 1, 1, 1] },
  kPath: { people: 4, events: [[0, 1], [1, 2]], wrote: [1, 2, 1, 0] },
  kRing: { people: 4, events: [[0, 1], [1, 2], [2, 3], [3, 0]], wrote: [2, 2, 2, 2] },
  tri: { people: 4, events: [[0, 1, 2]], wrote: [1, 1, 1, 0] },
  miss: { people: 4, events: [[0, 1], [1, 2]], wrote: [1, 2, 2, 0] },
};
for (const w of Object.values(SHAKE_W)) w.lean = `⟨${w.people}, [${w.events.map((g) => `[${g.join(', ')}]`).join(', ')}], ${leanNums(w.wrote)}⟩`;
const degOf = (w, i) => w.events.filter((g) => g.includes(i)).length;
const wroteOf = (w, i) => w.wrote[i] ?? 0;
const SHAKE_CARDS = [
  { id: 's1', text: '每次握手都是两个人握的', lean: '∀ g ∈ w.events, pairIn w.people g = true',
    holds: (w) => w.events.every((g) => g.length === 2 && g[0] !== g[1] && g[0] < w.people && g[1] < w.people) },
  { id: 's2', text: '每人记的都是自己握手的次数', lean: '∀ i, i < w.people → w.wrote i = deg w.events i',
    holds: (w) => upTo(w.people).every((i) => wroteOf(w, i) === degOf(w, i)) },
  { id: 's3', text: '每两个人最多握一次手', lean: '∀ i, i < w.people → ∀ j, j < w.people → i < j → both w.events i j ≤ 1',
    holds: (w) => upTo(w.people).every((i) => upTo(w.people).every((j) => !(i < j) || w.events.filter((g) => g.includes(i) && g.includes(j)).length <= 1)) },
  { id: 's4', text: '一共来了四个人', lean: 'w.people = 4', holds: (w) => w.people === 4 },
  { id: 's5', text: '每个人都握过手', lean: '∀ i, i < w.people → 1 ≤ deg w.events i', holds: (w) => upTo(w.people).every((i) => degOf(w, i) >= 1) },
  { id: 's6', text: '每个人握手的次数都是双数', lean: '∀ i, i < w.people → deg w.events i % 2 = 0', holds: (w) => upTo(w.people).every((i) => degOf(w, i) % 2 === 0) },
];
const shakeFacts = (name, hl) => {
  const w = SHAKE_W[name];
  return { shake: { names: PEOPLE4.slice(0, w.people), events: w.events.map((g) => [...g]), wrote: upTo(w.people).map((i) => wroteOf(w, i)), hl } };
};

export const SHAKE = {
  id: 'L25', mode: 'build', cmd: true, chapter: 3, name: '握手', view: 'shake', text: CH3_TEXT,
  scene: '四个朋友聚会，有人握了手，每两人最多握一次。散场后，每人都如实记下自己握了几次手。',
  original: '记的是单数的人，一定有双数个。',
  conclusion: '记的是单数的人，一定有双数个',
  conclusionShort: '记单数的人有双数个',
  aiSays: '我不信。大家想怎么握就怎么握，凭什么？',
  task: TASK,
  groupNames: { why: '' },
  blocks: blocksOf(SHAKE_CARDS, ['s3', 's1', 's6', 's5', 's2', 's4']),
  slots: slots3(),
  // 这关要连想两步：结论不变，只加引导，提示一步一步带到两条理由
  hints: [
    '先别管谁记了单数。每握一次手，大家记的次数加起来会多几？',
    '每握一次都多 2，所以大家记的加起来一定是双数。一堆数加起来是双数，里面的单数就只能两个两个成对。',
    '这两步各靠一条理由：一次握手是几个人的事，大家记得对不对。',
  ],
  cards: SHAKE_CARDS,
  W: SHAKE_W,
  known: { cards: ['s1', 's2', 's3', 's4'] },
  concl: (w) => upTo(w.people).filter((i) => wroteOf(w, i) % 2 === 1).length % 2 === 0,
  refute: {},
  unsure: {
    s5: { fail: 'kPair', hold: 'kTwo', why: '这里小刚和小华一次都没握。',
      sit: '说不定只有小明和小红握了一次手，小刚和小华谁都没握。', facts: () => shakeFacts('kPair', [2, 3]) },
    s6: { fail: 'kPath', hold: 'kRing', why: '这里小明和小刚都只握了 1 次，是单数。',
      sit: '说不定是这样：小明和小红握了手，小红又和小刚握了手。小明和小刚都只握了 1 次。', facts: () => shakeFacts('kPath', [0, 2]) },
  },
  counter: ['tri', 'miss'],
  counters: {
    tri: { miss: 's1', missing: '你没说一次握手是几个人',
      sit: '要是有一次是三个人把手叠在一起“握”的：小明、小红、小刚各记 1 次，记单数的就有 3 个人。',
      why: { s2: '每人记的都没错。', s3: '每两个人也只“握”了这一次。', s4: '这里也是四个人。' },
      whyNot: '记单数的有 3 个人，是单数个。', facts: () => shakeFacts('tri', [0, 1, 2]) },
    miss: { miss: 's2', missing: '你没说大家记得对不对',
      sit: '要是小刚记错了：他只握了 1 次手，却记成了 2 次。这样记单数的只有小明一个人。',
      why: { s1: '每次握手都是两个人。', s3: '每两个人最多握了一次。', s4: '这里也是四个人。' },
      whyNot: '记单数的只有小明一个，是单数个。', facts: () => shakeFacts('miss', [2]) },
  },
  needs: ['s1', 's2'],
  proofText(chosen) {
    return '较真照你的理由写了证明：每握一次手，正好有两个人各记 1 次，大家记的次数加起来就多 2。所以不管怎么握，加起来总是双数。'
      + '一堆数加起来是双数，里面的单数就得成对出现，所以记单数的人一定有双数个。这份证明不管多少人、怎么握都成立；Lean 检查的就是它。' + extraNote(this, chosen);
  },
  quip: '好吧，每次握手都给总数加 2，单数只能成对出现。我服了。',
  leanShow: [
    '-- p 个人；E：每次握手是哪几个人',
    '-- r i：i 号记的次数；deg E i：他真握了几次',
    '-- h1：每次都是两个人；h2：每人都记得没错',
    'theorem handshake (p : Nat)',
    '    (E : List (List Nat))',
    '    (r : Nat → Nat)',
    '    (h1 : ∀ g ∈ E, pairIn p g)',
    '    (h2 : ∀ i < p, r i = deg E i) :',
    '    oddCount r p % 2 = 0 := by',
    '  -- 单数的个数和次数之和同单双',
    '  rw [← sum_odd,',
    '    sumTo_congr r (deg E) p h2]',
    '  -- 次数之和是握手次数的两倍',
    '  rw [deg_sum p E h1]',
    '  omega',
  ].join('\n'),
  leanNote: 'sum_odd、sumTo_congr、deg_sum 是另外用归纳法证明的三条小定理：一堆数加起来，和其中单数的个数同单同双；记的和真握的一样，加起来也一样；每次握手给总数加 2。',
  leanLegend: '∀ 读作“每一个”，∈ 读作“是其中一个”，% 2 是除以 2 的余数：余 0 就是双数。',
  lean: {
    defs: `/-- sumTo f n：0 到 n - 1 号的 f 加起来 -/
def sumTo (f : Nat → Nat) : Nat → Nat
  | 0 => 0
  | n + 1 => sumTo f n + f n
/-- oddCount f n：0 到 n - 1 号里，f 是单数的有几个 -/
def oddCount (f : Nat → Nat) : Nat → Nat
  | 0 => 0
  | n + 1 => oddCount f n + f n % 2

/-- 一堆数加起来，和其中单数的个数同单同双 -/
theorem sum_odd (f : Nat → Nat) : ∀ n, sumTo f n % 2 = oddCount f n % 2 := by
  intro n; induction n with
  | zero => rfl
  | succ n ih => simp only [sumTo, oddCount]; omega

theorem sumTo_congr (f g : Nat → Nat) : ∀ n, (∀ i, i < n → f i = g i) → sumTo f n = sumTo g n := by
  intro n; induction n with
  | zero => intro _; rfl
  | succ n ih => intro h; simp only [sumTo]; rw [ih (fun i hi => h i (by omega)), h n (by omega)]

theorem sumTo_add (f g : Nat → Nat) : ∀ n, sumTo (fun i => f i + g i) n = sumTo f n + sumTo g n := by
  intro n; induction n with
  | zero => rfl
  | succ n ih => simp only [sumTo]; rw [ih]; omega

theorem sumTo_zero : ∀ n, sumTo (fun _ => 0) n = 0 := by
  intro n; induction n with
  | zero => rfl
  | succ n ih => simp only [sumTo]; rw [ih]

theorem sumTo_ind (a : Nat) : ∀ n, sumTo (fun i => if i = a then 1 else 0) n = if a < n then 1 else 0 := by
  intro n; induction n with
  | zero => simp [sumTo]
  | succ n ih =>
    simp only [sumTo]; rw [ih]
    by_cases h1 : a < n
    · have h2 : n ≠ a := by omega
      have h3 : a < n + 1 := by omega
      simp [h1, h2, h3]
    · by_cases h2 : n = a
      · subst h2; simp
      · have h3 : ¬ a < n + 1 := by omega
        simp [h1, h2, h3]

/-- deg E i：i 号一共参加了几次握手（E 里有几次含 i） -/
def deg : List (List Nat) → Nat → Nat
  | [], _ => 0
  | g :: E, i => deg E i + (if i ∈ g then 1 else 0)

/-- both E i j：i 号和 j 号一起握了几次 -/
def both : List (List Nat) → Nat → Nat → Nat
  | [], _, _ => 0
  | g :: E, i, j => both E i j + (if i ∈ g ∧ j ∈ g then 1 else 0)

/-- 这次握手正好是在场的两个人（0 到 p - 1 号里两个不同的人） -/
def pairIn (p : Nat) : List Nat → Bool
  | [a, b] => a != b && decide (a < p) && decide (b < p)
  | _ => false

theorem pairIn_spec (p : Nat) (g : List Nat) (h : pairIn p g = true) : ∃ a b, g = [a, b] ∧ a ≠ b ∧ a < p ∧ b < p := by
  match g, h with
  | [a, b], h =>
    simp [pairIn] at h
    exact ⟨a, b, rfl, h.1.1, h.1.2, h.2⟩

/-- 每次握手都是两个人，大家握的次数加起来就是握手次数的两倍 -/
theorem deg_sum (p : Nat) : ∀ E : List (List Nat), (∀ g ∈ E, pairIn p g = true) → sumTo (deg E) p = 2 * E.length := by
  intro E
  induction E with
  | nil =>
    intro _
    have : deg [] = fun _ => 0 := by funext i; rfl
    rw [this, sumTo_zero]; rfl
  | cons g E ih =>
    intro h
    have hE := ih (fun g' hg' => h g' (List.mem_cons_of_mem _ hg'))
    obtain ⟨a, b, rfl, hab, ha, hb⟩ := pairIn_spec p g (h g (List.mem_cons_self ..))
    have hf : deg ([a, b] :: E) = fun i => deg E i + ((if i = a then 1 else 0) + (if i = b then 1 else 0)) := by
      funext i
      simp only [deg, List.mem_cons, List.not_mem_nil, or_false]
      by_cases h1 : i = a <;> by_cases h2 : i = b <;> simp_all
    rw [hf, sumTo_add, sumTo_add, sumTo_ind, sumTo_ind, hE]
    simp [ha, hb]
    omega

def nums (l : List Nat) (i : Nat) : Nat := l.getD i 0

/-- 一种情况：几个人（0 到 people - 1 号），每一次握手是哪几个人，每人记下的次数 -/
structure W where
  people : Nat
  events : List (List Nat)
  wrote : Nat → Nat

/-- 结论：记的是单数的人有双数个 -/
abbrev Concl (w : W) : Prop := oddCount w.wrote w.people % 2 = 0
`,
    enough: `theorem enough (w : W) (h_s1 : s1 w) (h_s2 : s2 w) : Concl w := handshake w.people w.events w.wrote h_s1 h_s2
`,
  },
};

export const CH3_LEVELS = [BIRTHDAY, HONOR, TRASH, KEYDOORS, SHAKE];

// 一种挑法的键：卡片 id 排好序用逗号连起来（和 src/engine.mjs 查表时一样）
export const cmdKey = (chosen) => [...chosen].sort().join(',');

// 场景说的都对得上吗（Known）
export const knownIn = (L, name) => (L.known.world ? name === L.known.world : L.known.cards.every((id) => L.cards.find((c) => c.id === id).holds(L.W[name])));

// 每张卡：场景说过的（true）、和场景矛盾的（false）、场景没说的（unsure）
export function statusOf(L, id) {
  const c = L.cards.find((x) => x.id === id);
  if (!c) throw new Error(`${L.id} 没有这张卡：${id}`);
  if (L.known.world) return c.holds(L.W[L.known.world]) ? 'true' : 'false';
  if (L.known.cards.includes(id)) return 'true';
  if (L.refute[id]) return 'false';
  if (L.unsure[id]) return 'unsure';
  throw new Error(`${L.id} 的“${c.text}”：没说它是对的、不对的还是不一定的`);
}

// 理由都对时：按顺序找第一种让所有理由都成立的反例情况（没有就该是理由够了）
export const counterFor = (L, chosen) => L.counter.find((w) => chosen.every((id) => L.cards.find((c) => c.id === id).holds(L.W[w])));

// 构建时把一关的大白话模型从头核对一遍（gen-ch3.mjs 和测试都会调）
export function checkLevel(L) {
  const card = (id) => L.cards.find((c) => c.id === id);
  const ids = L.cards.map((c) => c.id);
  const err = (m) => { throw new Error(`${L.id} ${L.name}：${m}`); };
  if (new Set(ids).size !== ids.length) err('卡片 id 重复');
  if (L.blocks.length !== L.cards.length || !L.blocks.every((b) => ids.includes(b.id))) err('积木和卡片对不上');
  for (const b of L.blocks) if (b.wrap && b.wrap.replace('\u200B', '').replace(/\u00A0/g, ' ') !== b.text) err(`${b.id} 折行的字和卡片对不上`);
  for (const k of L.counter) {
    const c = L.counters[k];
    if (!c.missing || !L.needs.includes(c.miss) || card(c.miss).holds(L.W[k])) err(`反例 ${k} 没说清缺的是哪张要用的卡`);
    // 面板上这句话要一行放得下（手机上一行 21 个字），免得最后两三个字单独折到下一行
    if ([...`${c.missing}，${L.text.short.then}`].length > 21) err(`反例 ${k} 的“${c.missing}”太长，一行放不下`);
  }
  for (const id of ids) {
    const st = statusOf(L, id);
    if (st === 'false') {
      const f = L.refute[id];
      if (!f || !f.why || !f.sit || !f.facts) err(`“${card(id).text}”不对，却没写为什么`);
      const wn = L.known.world || f.world;
      if (!wn || !knownIn(L, wn) || card(id).holds(L.W[wn])) err(`“${card(id).text}”配的情况 ${wn} 不对`);
    }
    if (st === 'unsure') {
      const u = L.unsure[id];
      if (!u.why || !u.sit || !u.facts) err(`“${card(id).text}”不一定，却没写为什么`);
      if (!knownIn(L, u.fail) || card(id).holds(L.W[u.fail])) err(`“${card(id).text}”不成立的情况 ${u.fail} 不对`);
      if (!knownIn(L, u.hold) || !card(id).holds(L.W[u.hold])) err(`“${card(id).text}”成立的情况 ${u.hold} 不对`);
    }
  }
  if (L.known.cards && L.known.cards.some((id) => statusOf(L, id) !== 'true')) err('场景说过的卡得是对的');
  for (const id of L.needs) if (statusOf(L, id) !== 'true') err(`够用的理由“${card(id).text}”得是对的`);
  // 场景里结论成立（拿几种对得上场景的情况看一眼；一般的证明交给 Lean）
  for (const name of Object.keys(L.W)) if (knownIn(L, name) && !L.concl(L.W[name])) err(`情况 ${name} 和场景对得上，结论却不成立`);
  for (const name of L.counter) {
    if (L.concl(L.W[name])) err(`反例情况 ${name} 里结论居然成立`);
    if (!L.counters[name] || !L.counters[name].sit || !L.counters[name].whyNot || !L.counters[name].facts) err(`反例情况 ${name} 没写说明`);
  }
  return true;
}
