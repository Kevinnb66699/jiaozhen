// 《较真》AI 的第二种玩法“找反例”：换你较真（2026-12-19）。
//
//   较真一句接一句地下结论，有的有漏洞（把“如果……就……”说反了、从“没……”推出“没……”、以偏概全、“有人”当成“某个人”），有的没毛病。
//   玩家在情况图上点一点，摆出一种和场景都对得上、较真的话却不成立的情况（反例）；找不到就点“这句没毛病”。
//   较真的每句话都事先用 Lean 在 64 种情况里算过（有没有漏洞、哪些情况是反例），网页照着 Lean 算好的表判（server/ai/claims.mjs）。
//   现在较真的话是下面 claims 里事先想好的一批；以后可以改成较真现场出题（见 README“找反例”）。
//
//   先做过两版样品试玩：甲版“你说规律，较真挑刺”（玩家说规律，较真举反例），乙版就是这一种。
//   2026-12-19 试玩后觉得规律题有点枯燥，只留了乙版（甲版的代码另有备份）。
//
// 三关不在 AI_LEVELS 里（服务器不用认它们：不调 Claude，网页查打包时 Lean 算好的表）。两种放法：
//   - 接在第四章 AI 关后面，第 30–32 关：build/build-ai.mjs 把它们放进 AI 关的网页，build/build-full.mjs 让完整版的结束页也算上；
//   - 单独一页 dist/jiaozhen-refute.html（build/build-refute.mjs），第 1–3 关。
// 加关的做法见 README“找反例”。
import { KIDS, KIDS_VOCAB, AI_LEVELS } from './levels-ai.mjs';

// ---------------------------------------------------------------------
// 判定和文案
// ---------------------------------------------------------------------
export const CLAIM_TEXT = {
  tag: '找反例',
  checkLabel: '就是这种情况！',
  okLabel: '这句没毛病',
  kinds: {
    unknown: { title: '和场景对不上', lead: '可场景里说了：', summary: '反例也得和场景说的每件事都对得上。改一改再试试。' },
    holds: { title: '较真的话照样成立', summary: '这种情况下，较真说的没错。要找的是：和场景都对得上，较真的话却不成立的情况。' },
    caught: { title: '抓到漏洞了！' },
    fine: { title: '好眼力！', summary: '这句确实没毛病：和场景对得上的情况，Lean 一种种都查过了，它全都成立。' },
    missed: { title: '真的没毛病吗？', summary: '较真偷偷乐了。再找找：说不定有一种情况，和场景都对得上，他的话却不成立。' },
    shown: { title: '其实有漏洞', lead: '比如这种情况：', summary: '这种情况和场景说的都对得上，较真的话却不成立。' },
    shownOk: { title: '其实没毛病', summary: '和场景对得上的每一种情况，Lean 都查过了，较真这句全都成立，所以怎么摆都摆不出反例。' },
    done: { title: '这一轮说完了' },
  },
  leanLegend: '∀ 读作“每一个”，∃ 读作“有一个”，¬ 读作“不”，∧ 读作“并且”，∨ 读作“或者”，→ 读作“如果……就……”。',
};

const CLAIM_TASK = '有没有一种情况，和场景说的都对得上，较真这句话却不成立？有，就在下面点一点，把它摆出来。';
const NOT_SURE = '要是怎么摆都不行，说不定这句真的没毛病。';

// ---------------------------------------------------------------------
// 第 1 关 C1 感冒了
// ---------------------------------------------------------------------
export const COLD = {
  id: 'C1',
  mode: 'claims',
  no: 1,
  chapter: 4,
  name: '感冒了',
  art: 'cloud',
  text: CLAIM_TEXT,
  scene: '昨天放学时下了一场大雨。小明、小红、小刚三个人里，凡是淋了雨的，今天都感冒了。今天，小明感冒了；小红带了伞，一点雨都没淋到。',
  aiSays: '这回换我来说，你来较真！我说的话要是有漏洞，你就摆个反例给我看。',
  task: CLAIM_TASK,
  round: 4, // 每轮较真说几句
  hints: [
    '先别管较真怎么说的，想想场景到底说了什么，又有什么没说。',
    '“淋了雨的都感冒了”，可没说“感冒的都淋了雨”。没淋雨的人，也可能感冒。',
    NOT_SURE,
  ],
  quipDefault: '好吧，被你抓住了好几回。下回我说话前，先自己较较真。',

  worldDoc: '每个人淋没淋雨、感没感冒',
  people: KIDS,
  attrs: [
    { id: 'rained', lean: 'Rained', doc: 'p 淋了雨', on: '淋了雨', off: '没淋雨', ask: '淋没淋雨', icon: 'rain', iconOff: 'umbrella' },
    { id: 'cold', lean: 'Cold', doc: 'p 感冒了', on: '感冒了', off: '没感冒', ask: '感没感冒', icon: 'sick', iconOff: 'fine' },
  ],
  facts: [
    { id: 'F1', text: '淋了雨的人都感冒了', lean: '∀ p : Person, Rained w p → Cold w p' },
    { id: 'F2', text: '小明感冒了', lean: 'Cold w .xiaoming' },
    { id: 'F3', text: '小红没淋到雨', lean: '¬ Rained w .xiaohong' },
  ],
  concl: { text: '（没有要说服的结论）', lean: 'Known w' },

  // 给 Claude 的说明（以后较真现场出题时用；现在只用来核对下面的说法）
  vocab: [
    KIDS_VOCAB,
    'Rained w p：p 昨天淋了雨。',
    'Cold w p：p 今天感冒了。',
  ],
  // 较真事先想好的说法。say：较真说的话（带着他的理由）；reading：要较真的那句话；lean：它的 Lean 写法；
  // caught：被玩家举出反例时较真说的；ok：玩家认出这句没毛病时较真说的。有没有漏洞由 Lean 算（build/build-ai.mjs --refute 算好存起来）。
  // rounds：一轮说哪几句（按这个顺序）；再来一轮就换下一组。
  claims: [
    { id: 'ming', say: '小明感冒了。淋了雨的人都会感冒，所以小明肯定淋了雨。', reading: '小明昨天淋了雨', lean: 'Rained w .xiaoming',
      caught: '哎呀，没淋雨也能着凉感冒。“淋了雨就感冒”，可不等于“感冒了就是淋了雨”。' },
    { id: 'hong', say: '小红一点雨都没淋到，那她肯定没感冒。', reading: '小红今天没感冒', lean: '¬ Cold w .xiaohong',
      caught: '好吧，没淋雨的人也可能感冒。场景只说了淋雨的会感冒，没说没淋雨的就不会。' },
    { id: 'gang', say: '淋了雨的人都感冒了。小刚要是没感冒，那他肯定没淋雨。', reading: '小刚没感冒的话，他就没淋雨', lean: '¬ Cold w .xiaogang → ¬ Rained w .xiaogang',
      ok: '对吧？他要是淋了雨，早就感冒了。没感冒，就是没淋雨。' },
    { id: 'more', say: '昨天雨那么大，感冒的肯定不止小明一个。', reading: '除了小明，还有人感冒了', lean: '∃ p : Person, p ≠ .xiaoming ∧ Cold w p',
      caught: '原来说不定只有小明一个人感冒，小红、小刚都好好的。“雨那么大”可证明不了什么。' },
    { id: 'conv', say: '淋了雨的人都感冒了，反过来，感冒了的人肯定都淋了雨。', reading: '感冒了的人都淋了雨', lean: '∀ p : Person, Cold w p → Rained w p',
      caught: '唉，这一“反过来”就不对了。感冒的人，不一定都淋了雨。' },
    { id: 'nohong', say: '小红一点雨都没淋到，所以淋了雨的人里，肯定没有小红。', reading: '淋了雨的人里没有小红', lean: '∀ p : Person, Rained w p → p ≠ .xiaohong',
      ok: '这句可是场景里白纸黑字写着的，挑不出毛病吧？' },
    { id: 'gang2', say: '小刚要是没淋雨，那他今天肯定没感冒。', reading: '小刚没淋雨的话，他就没感冒', lean: '¬ Rained w .xiaogang → ¬ Cold w .xiaogang',
      caught: '又被你抓住了。没淋雨，也可能是别的原因感冒的。' },
    { id: 'some', say: '小明都感冒了，三个人里总有一个人淋了雨吧。', reading: '至少有一个人淋了雨', lean: '∃ p : Person, Rained w p',
      caught: '好吧，说不定谁都没淋着雨，小明是自己着凉感冒的。' },
  ],
  rounds: [['ming', 'hong', 'gang', 'more'], ['conv', 'nohong', 'gang2', 'some']],
};


// ---------------------------------------------------------------------
// 第 2 关 C2 游乐园：“只有……才……”
// ---------------------------------------------------------------------
export const FAIR = {
  id: 'C2',
  mode: 'claims',
  no: 2,
  chapter: 4,
  name: '游乐园',
  art: 'ferris',
  text: CLAIM_TEXT,
  scene: '周六，小明、小红、小刚都想去游乐园。妈妈们商量好了：只有写完作业的人，才能去。到了周六，小明写完了作业，小红还没写完。',
  aiSays: '这回轮到游乐园的事了。我说，你较真！',
  task: CLAIM_TASK,
  round: 4,
  hints: [
    '“只有写完作业才能去”，说的是去了的人都写完了作业，可没说写完的人都会去。',
    '小明写完了作业，可他到底去没去游乐园，场景说了吗？',
    NOT_SURE,
  ],
  quipDefault: '好吧，“只有……才……”被你看得透透的。',

  worldDoc: '每个人写没写完作业、去没去游乐园',
  people: KIDS,
  attrs: [
    { id: 'finished', lean: 'Finished', doc: 'p 写完了作业', on: '写完作业', off: '没写完', ask: '写没写完作业', icon: 'book', iconOff: 'bookx' },
    { id: 'went', lean: 'Went', doc: 'p 去了游乐园', on: '去玩了', off: '没去', ask: '去没去游乐园', icon: 'ferris', iconOff: 'home' },
  ],
  facts: [
    { id: 'F1', text: '只有写完作业的人，才能去游乐园', lean: '∀ p : Person, Went w p → Finished w p' },
    { id: 'F2', text: '小明写完了作业', lean: 'Finished w .xiaoming' },
    { id: 'F3', text: '小红没写完作业', lean: '¬ Finished w .xiaohong' },
  ],
  concl: { text: '（没有要说服的结论）', lean: 'Known w' },
  vocab: [
    KIDS_VOCAB,
    'Finished w p：p 写完了作业。',
    'Went w p：p 周六去了游乐园。',
  ],
  claims: [
    { id: 'ming', say: '小明写完了作业，写完作业就能去，所以小明肯定去了游乐园。', reading: '小明去了游乐园', lean: 'Went w .xiaoming',
      caught: '哎呀，“写完才能去”可不是“写完就一定去”。小明也许写完作业，在家睡大觉。' },
    { id: 'hong', say: '小红没写完作业，那她肯定没去游乐园。', reading: '小红没去游乐园', lean: '¬ Went w .xiaohong',
      ok: '对吧？只有写完作业才能去，她没写完，当然去不了。' },
    { id: 'all', say: '去了的人都写完了作业，反过来，写完作业的人都去了游乐园。', reading: '写完作业的人都去了游乐园', lean: '∀ p : Person, Finished w p → Went w p',
      caught: '“反过来”又出错了。写完作业只是能去，去不去还得看他自己。' },
    { id: 'gang', say: '小刚要是去了游乐园，他肯定写完了作业。', reading: '小刚去了游乐园的话，他就写完了作业', lean: 'Went w .xiaogang → Finished w .xiaogang',
      ok: '没错，没写完作业的人根本去不了。' },
    { id: 'gang2', say: '小刚要是写完了作业，那他肯定去了游乐园。', reading: '小刚写完了作业的话，他就去了游乐园', lean: 'Finished w .xiaogang → Went w .xiaogang',
      caught: '又被你抓住了。写完作业也可以不去，说不定小刚想在家看书。' },
    { id: 'some', say: '游乐园那么好玩，三个人里总有人去了吧。', reading: '有人去了游乐园', lean: '∃ p : Person, Went w p',
      caught: '好吧，说不定那天谁都没去。场景可没说有人去了。' },
    { id: 'notall', say: '小红没写完作业，所以不是每个人都去了游乐园。', reading: '不是每个人都去了游乐园', lean: '¬ (∀ p : Person, Went w p)',
      ok: '小红就没去嘛，所以肯定不是每个人都去了。' },
    { id: 'gangno', say: '小刚要是没去游乐园，那他肯定是没写完作业。', reading: '小刚没去游乐园的话，他就没写完作业', lean: '¬ Went w .xiaogang → ¬ Finished w .xiaogang',
      caught: '唉，没去不一定是没写完。小刚写完了作业，也可以不想去。' },
  ],
  rounds: [['ming', 'hong', 'all', 'gang'], ['gang2', 'some', 'notall', 'gangno']],
};

// ---------------------------------------------------------------------
// 第 3 关 C3 跳绳比赛：“都”“有人”“只有”
// ---------------------------------------------------------------------
export const ROPE = {
  id: 'C3',
  mode: 'claims',
  no: 3,
  chapter: 4,
  name: '跳绳比赛',
  art: 'rope',
  text: CLAIM_TEXT,
  scene: '班上举行跳绳比赛，小明、小红、小刚都参加了。会跳双摇的人都进了决赛，可也有人没进决赛。小刚会跳双摇。',
  aiSays: '这回我说说跳绳比赛，你可得较真！',
  task: CLAIM_TASK,
  round: 4,
  hints: [
    '“有人没进决赛”，可没说是谁。',
    '会双摇的都进了决赛，可不会双摇的，也可能进决赛。',
    NOT_SURE,
  ],
  quipDefault: '好吧，“都”“有人”“只有”，你一个都没放过。',

  worldDoc: '每个人会不会跳双摇、进没进决赛',
  people: KIDS,
  attrs: [
    { id: 'double', lean: 'DoubleUnder', doc: 'p 会跳双摇', on: '会双摇', off: '不会双摇', ask: '会不会双摇', icon: 'rope', iconOff: 'norope' },
    { id: 'final', lean: 'InFinal', doc: 'p 进了决赛', on: '进决赛', off: '没进决赛', ask: '进没进决赛', icon: 'medal', iconOff: 'nomedal' },
  ],
  facts: [
    { id: 'F1', text: '会跳双摇的人都进了决赛', lean: '∀ p : Person, DoubleUnder w p → InFinal w p' },
    { id: 'F2', text: '有人没进决赛', lean: '∃ p : Person, ¬ InFinal w p' },
    { id: 'F3', text: '小刚会跳双摇', lean: 'DoubleUnder w .xiaogang' },
  ],
  concl: { text: '（没有要说服的结论）', lean: 'Known w' },
  vocab: [
    KIDS_VOCAB,
    'DoubleUnder w p：p 会跳双摇。',
    'InFinal w p：p 进了决赛。',
  ],
  claims: [
    { id: 'gang', say: '小刚会跳双摇，会跳双摇的都进了决赛，所以小刚进了决赛。', reading: '小刚进了决赛', lean: 'InFinal w .xiaogang',
      ok: '这句我可是一步步推的：小刚会双摇，会双摇的都进了决赛。' },
    { id: 'ming', say: '有人没进决赛，那肯定是小明。', reading: '小明没进决赛', lean: '¬ InFinal w .xiaoming',
      caught: '好吧，没进决赛的也可能是小红。场景只说了“有人”，没说是谁。' },
    { id: 'conv', say: '会双摇的都进了决赛，反过来，进了决赛的肯定都会双摇。', reading: '进了决赛的人都会跳双摇', lean: '∀ p : Person, InFinal w p → DoubleUnder w p',
      caught: '又是“反过来”。不会双摇的，也可能靠单摇跳得快进了决赛。' },
    { id: 'pair', say: '小刚进了决赛，可又有人没进，那没进的人就在小明和小红里。', reading: '小明和小红里，至少有一个没进决赛', lean: '¬ InFinal w .xiaoming ∨ ¬ InFinal w .xiaohong',
      ok: '对吧？小刚进了决赛，没进的只能是他们俩里的。' },
    { id: 'only', say: '小刚会跳双摇，看来只有小刚会跳双摇。', reading: '会跳双摇的只有小刚', lean: '∀ p : Person, DoubleUnder w p → p = .xiaogang',
      caught: '说不定小明也会双摇，也进了决赛。“小刚会”可不等于“只有小刚会”。' },
    { id: 'some', say: '有人没进决赛，所以有人不会跳双摇。', reading: '有人不会跳双摇', lean: '∃ p : Person, ¬ DoubleUnder w p',
      ok: '没进决赛的那个人，要是会双摇，早就进决赛了。' },
    { id: 'mingno', say: '小明要是不会跳双摇，那他肯定没进决赛。', reading: '小明不会跳双摇的话，他就没进决赛', lean: '¬ DoubleUnder w .xiaoming → ¬ InFinal w .xiaoming',
      caught: '不会双摇也能进决赛啊，场景可没说不会双摇的都进不了。' },
    { id: 'two', say: '三个人里，至少有两个人进了决赛。', reading: '至少两个人进了决赛', lean: '(InFinal w .xiaoming ∧ InFinal w .xiaohong) ∨ (InFinal w .xiaoming ∧ InFinal w .xiaogang) ∨ (InFinal w .xiaohong ∧ InFinal w .xiaogang)',
      caught: '说不定只有小刚一个人进了决赛，小明、小红都没进。' },
  ],
  rounds: [['gang', 'ming', 'conv', 'pair'], ['only', 'some', 'mingno', 'two']],
};

export const REFUTE_LEVELS = [COLD, FAIR, ROPE];
// 接在第四章 AI 关后面时，第一关的关号（AI 关最后一关的下一关，现在是第 30 关）
export const REFUTE_FIRST_NO = AI_LEVELS[AI_LEVELS.length - 1].no + 1;
