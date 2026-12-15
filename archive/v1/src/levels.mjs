// 《较真》试玩原型：关卡定义和逻辑。
// 网页和生成 Lean 文件的脚本共用这一份。改关卡只改这里，然后重新运行 build/gen.mjs 和 build/build.mjs。

export const NAMES = {
  person: ['小明', '小红', '小刚'],
  key: ['钥匙 A', '钥匙 B', '钥匙 C'],
  door: ['门 1', '门 2', '门 3'],
  day: ['周一', '周二', '周三'],
};
export const WHO = { person: '谁', key: '哪把钥匙', door: '哪扇门', day: '哪一天' };
export const R3 = [0, 1, 2];
const list = (a) => a.join('、');

// ---------- 命题的语法树 ----------
export const all = (v, dom, b) => ({ t: 'all', v, dom, b });
export const ex = (v, dom, b) => ({ t: 'ex', v, dom, b });
export const and = (a, b) => ({ t: 'and', a, b });
export const imp = (a, b) => ({ t: 'imp', a, b });
export const not = (a) => ({ t: 'not', a });
export const neq = (a, b) => ({ t: 'neq', a, b });
export const atom = (p, ...args) => ({ t: 'atom', p, args });
const Q = (opt, v, dom, b) => (opt.q === 'all' ? all(v, dom, b) : ex(v, dom, b));

// 世界用一个整数编码：每个事实占一位。一元谓词占 base+i 位，二元谓词占 base+3i+j 位。
export function bitOf(atoms, p, args) {
  const a = atoms[p];
  return a.base + (a.arity === 1 ? args[0] : args[0] * 3 + args[1]);
}
export function has(w, atoms, p, ...args) {
  return ((w >> bitOf(atoms, p, args)) & 1) === 1;
}

// JS 求值器：只用来生成解释文字。判定本身来自 Lean，构建时会核对两者在所有世界上完全一致。
export function evalF(f, w, atoms, env = {}) {
  switch (f.t) {
    case 'all': return R3.every((i) => evalF(f.b, w, atoms, { ...env, [f.v]: i }));
    case 'ex': return R3.some((i) => evalF(f.b, w, atoms, { ...env, [f.v]: i }));
    case 'and': return evalF(f.a, w, atoms, env) && evalF(f.b, w, atoms, env);
    case 'imp': return !evalF(f.a, w, atoms, env) || evalF(f.b, w, atoms, env);
    case 'not': return !evalF(f.a, w, atoms, env);
    case 'neq': return env[f.a] !== env[f.b];
    case 'atom': return has(w, atoms, f.p, ...f.args.map((v) => env[v]));
    default: throw new Error('未知节点 ' + f.t);
  }
}

// 给 Lean 编译用的写法（显式写出世界 w 和 Fin 3）。
export function leanCompiled(f) {
  switch (f.t) {
    case 'all': return `∀ ${f.v} : Fin 3, ${leanCompiled(f.b)}`;
    case 'ex': return `∃ ${f.v} : Fin 3, ${leanCompiled(f.b)}`;
    case 'and': return `(${leanCompiled(f.a)}) ∧ (${leanCompiled(f.b)})`;
    case 'imp': return `(${leanCompiled(f.a)}) → (${leanCompiled(f.b)})`;
    case 'not': return `¬ (${leanCompiled(f.a)})`;
    case 'neq': return `${f.a} ≠ ${f.b}`;
    case 'atom': return `${f.p} w ${f.args.join(' ')} = true`;
    default: throw new Error('未知节点 ' + f.t);
  }
}

// 给玩家看的 Lean 写法（省掉世界参数和类型）。
const PREC = { all: 0, ex: 0, imp: 1, and: 2, not: 3, neq: 4, atom: 4 };
export function leanPretty(f, ctx = 0) {
  let s;
  switch (f.t) {
    case 'all': s = `∀ ${f.v}, ${leanPretty(f.b, 0)}`; break;
    case 'ex': s = `∃ ${f.v}, ${leanPretty(f.b, 0)}`; break;
    case 'imp': s = `${leanPretty(f.a, 2)} → ${leanPretty(f.b, 1)}`; break;
    case 'and': s = `${leanPretty(f.a, 3)} ∧ ${leanPretty(f.b, 2)}`; break;
    case 'not': s = `¬${leanPretty(f.a, 4)}`; break;
    case 'neq': s = `${f.a} ≠ ${f.b}`; break;
    case 'atom': s = `${f.p} ${f.args.join(' ')}`; break;
    default: throw new Error('未知节点 ' + f.t);
  }
  return PREC[f.t] < ctx ? `(${s})` : s;
}

// ---------- 文字工具 ----------
// 中文之间不留空格，字母数字旁边保留空格，全角标点两边不留空格。
export function tidy(s) {
  return s
    .replace(/\s+/g, ' ')
    .replace(/ ?([，。、：；！？「」（）]) ?/g, '$1')
    .replace(/([^\x00-\x7F]) (?=[^\x00-\x7F])/g, '$1')
    .replace(/([A-Za-z0-9])(?=[\u4e00-\u9fff])/g, '$1 ')
    .replace(/([\u4e00-\u9fff])(?=[A-Za-z0-9])/g, '$1 ')
    .trim();
}
export function fill(tpl, env = {}) {
  return tidy(tpl.replace(/\{(\w)\}/g, (_, v) => (env[v] !== undefined ? env[v] : v)));
}
export function esc(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}
// 模板里的 {x} 显示成斜体变量
export function fmtHtml(tpl) {
  return esc(tpl).replace(/\{(\w)\}/g, '<i class="v">$1</i>');
}
// 已经填好的句子里，单独出现的小写字母当作变量显示
export function varHtml(plain) {
  return esc(plain).replace(/(^|[^A-Za-z])([xykdt])(?=[^A-Za-z]|$)/g, '$1<i class="v">$2</i>');
}

// ---------- 选择与句子 ----------
export function choiceObj(L, idx) {
  const c = {};
  L.slots.forEach((s, j) => { c[s.id] = idx[j] == null ? null : s.options[idx[j]]; });
  return c;
}
export function allChoices(L) {
  let res = [[]];
  for (const s of L.slots) {
    const next = [];
    for (const r of res) for (let i = 0; i < s.options.length; i++) next.push([...r, i]);
    res = next;
  }
  return res;
}
export const keyOf = (idx) => idx.join('-');
export function partTpl(c, part) {
  if (typeof part === 'string') return part;
  const o = c[part.slot];
  return o && !o.empty ? o.text : '';
}
export function sentenceTpl(L, c, parts = L.parts(c)) {
  return parts.map((p) => partTpl(c, p)).join(' ');
}
export function sentencePlain(L, c) {
  return fill(sentenceTpl(L, c), {});
}

// 解释一句话为什么在这个世界里成立或不成立：把变量换成具体的人或物。
// tpls 是句子的各段模板：[第一个量词, '，', ...剩下的部分]；如果里面还有量词，同样是 [量词, '，', ...]。
const PHRASE = {
  Trash: '{0} 倒过垃圾', Opens: '{0} 能打开 {1}', Gift: '{0} 给 {1} 送过礼物',
  Late: '{0} 迟到了', Paid: '{0} 交了罚款', Rain: '{0} 那天下了雨', Wet: '{0} 那天地是湿的',
};
function phrase(f, envN) {
  if (f.t === 'neq') return tidy(`${envN[f.a]} 不是 ${envN[f.b]}`);
  if (f.t === 'atom') return tidy(PHRASE[f.p].replace(/\{(\d)\}/g, (_, k) => envN[f.args[+k]]));
  return '';
}
export function explainTop(f, w, atoms, tpls) {
  if (f.t !== 'all' && f.t !== 'ex') return '';
  const names = NAMES[f.dom];
  const bv = (i) => evalF(f.b, w, atoms, { [f.v]: i });
  const val = f.t === 'all' ? R3.every(bv) : R3.some(bv);
  const rest = tpls.slice(2);
  const inst = (i) => instance(f.b, w, atoms, { [f.v]: i }, { [f.v]: names[i] }, rest, val);
  let s;
  if ((f.t === 'all') === val) {
    // “都成立”或“都不成立”：再举第一个当例子
    s = `把 ${f.v} 依次换成${list(names)}，${val ? '都成立' : '都不成立'}。比如 ${f.v} 取${names[0]}：${inst(0)}。`;
  } else {
    const i = R3.find((k) => bv(k) === val);
    s = `把 ${f.v} 换成${names[i]}：${inst(i)}。`;
  }
  return tidy(s);
}
function instance(g, w, atoms, envI, envN, tpls, val) {
  let s = `「${fill(tpls.join(' '), envN)}」${val ? '成立' : '不成立'}`;
  if (g.t === 'all' || g.t === 'ex') {
    const names = NAMES[g.dom];
    const gv = (j) => evalF(g.b, w, atoms, { ...envI, [g.v]: j });
    if ((g.t === 'ex') === val) {
      const j = R3.find((k) => gv(k) === val);
      const eI = { ...envI, [g.v]: j };
      const eN = { ...envN, [g.v]: names[j] };
      s += `（${g.v} 取${names[j]}：「${fill(tpls.slice(2).join(' '), eN)}」${val ? '成立' : '不成立'}${impNote(g.b, w, atoms, eI, eN, val)}）`;
    } else {
      s += `（${g.v} 换成${WHO[g.dom]}都${val ? '行' : '不行'}）`;
    }
  } else {
    s += impNote(g, w, atoms, envI, envN, val);
  }
  return s;
}
// “如果 A，那么 B”在 A 不成立时算成立：这是最容易让人意外的地方，单独点明。
function impNote(b, w, atoms, envI, envN, val) {
  if (b.t === 'imp' && val && !evalF(b.a, w, atoms, envI)) {
    return `，因为「${phrase(b.a, envN)}」不成立，这句「如果……那么……」就算成立`;
  }
  return '';
}
export function choiceTpls(L, c) {
  return L.parts(c).map((p) => partTpl(c, p));
}
export function explainChoice(L, c, w) {
  return explainTop(L.build(c), w, L.atoms, choiceTpls(L, c));
}
export function explainAi(L, w) {
  return explainTop(L.ai, w, L.atoms, L.aiParts);
}

// ---------- 关卡 ----------
const P = NAMES.person;
const KEY = NAMES.key;
const DOOR = NAMES.door;
const DAY = NAMES.day;
const TA = { Trash: { arity: 1, base: 0 } };
const KA = { Opens: { arity: 2, base: 0 } };
const GA = { Gift: { arity: 2, base: 0 } };
const LA = { Late: { arity: 1, base: 0 }, Paid: { arity: 1, base: 3 } };
const RA = { Rain: { arity: 1, base: 0 }, Wet: { arity: 1, base: 3 } };
const PERSON_Q = [
  { text: '对每个人 {x}', q: 'all' },
  { text: '存在一个人 {x}', q: 'ex' },
];

export const LEVELS = [
  {
    id: 'L1', mode: 'build', name: '倒垃圾', worlds: 8, atoms: TA,
    worldNote: '三个人各自倒没倒过垃圾，一共 2×2×2 = 8 种情况',
    setting: '这间宿舍住着小明、小红和小刚。',
    original: '每个人都倒过垃圾。',
    slots: [
      { id: 'q', options: PERSON_Q },
      { id: 'p', options: [{ text: '{x} 倒过垃圾', neg: false }, { text: '{x} 没倒过垃圾', neg: true }] },
    ],
    parts: () => [{ slot: 'q' }, '，', { slot: 'p' }],
    build: (c) => Q(c.q, 'x', 'person', c.p.neg ? not(atom('Trash', 'x')) : atom('Trash', 'x')),
    intent: all('x', 'person', atom('Trash', 'x')),
    intentReason: (w) => {
      const no = R3.filter((i) => !has(w, TA, 'Trash', i));
      if (no.length === 3) return '三个人都没倒过垃圾。';
      return no.length ? `${list(no.map((i) => P[i]))}没倒过垃圾。` : '三个人都倒过垃圾。';
    },
    view: { type: 'flags', dom: 'person', flags: [{ p: 'Trash', on: '倒过垃圾', off: '没倒过' }] },
  },
  {
    id: 'L2', mode: 'build', name: '万能钥匙', worlds: 512, atoms: KA,
    worldNote: '每把钥匙能不能开每扇门，一共 2⁹ = 512 种情况',
    setting: '物业有三把钥匙 A、B、C，楼里有三扇门 1、2、3。',
    original: '有一把钥匙能打开所有的门。',
    slots: [
      { id: 'kq', options: [{ text: '存在一把钥匙 {k}', q: 'ex' }, { text: '对每把钥匙 {k}', q: 'all' }] },
      { id: 'dq', options: [{ text: '对每扇门 {d}', q: 'all' }, { text: '存在一扇门 {d}', q: 'ex' }] },
      {
        id: 'order', swap: true, initial: 0,
        options: [{ text: '门在前', first: 'dq' }, { text: '钥匙在前', first: 'kq' }],
        hint1: '试试点「⇄ 调换前两块积木」，换个前后顺序。',
        hint2: '说钥匙的那块积木应该放在前面。',
      },
    ],
    swapLabel: '⇄ 调换前两块积木',
    parts: (c) => (c.order.first === 'kq'
      ? [{ slot: 'kq' }, '，', { slot: 'dq' }, '，', '{k} 能打开 {d}']
      : [{ slot: 'dq' }, '，', { slot: 'kq' }, '，', '{k} 能打开 {d}']),
    build: (c) => {
      const b = atom('Opens', 'k', 'd');
      return c.order.first === 'kq'
        ? Q(c.kq, 'k', 'key', Q(c.dq, 'd', 'door', b))
        : Q(c.dq, 'd', 'door', Q(c.kq, 'k', 'key', b));
    },
    intent: ex('k', 'key', all('d', 'door', atom('Opens', 'k', 'd'))),
    intentReason: (w) => {
      const k = R3.find((kk) => R3.every((d) => has(w, KA, 'Opens', kk, d)));
      return k !== undefined ? tidy(`${KEY[k]} 能打开全部三扇门。`) : '没有哪一把钥匙能打开全部三扇门。';
    },
    view: { type: 'grid', p: 'Opens' },
    // 最常见的错误（门的量词在前）用对角线世界展示：三把钥匙各开一扇门。
    prefer: { '0-0-0': 273 },
  },
  {
    id: 'L3', mode: 'build', name: '送礼物', worlds: 512, atoms: GA,
    worldNote: '谁给谁送没送过礼物（也算上给自己买的），一共 2⁹ = 512 种情况',
    setting: '过年了，小明、小红、小刚互相送礼物，也有人顺手给自己买了一份。',
    original: '每个人都给别人送过礼物。',
    slots: [
      { id: 'q1', options: PERSON_Q },
      { id: 'q2', options: [{ text: '存在一个人 {y}', q: 'ex' }, { text: '对每个人 {y}', q: 'all' }] },
      {
        id: 'cond',
        options: [
          { text: '{y} 不是 {x}，并且', c: 'and' },
          { text: '如果 {y} 不是 {x}，那么', c: 'imp' },
          { text: '', label: '不加条件', c: 'none', empty: true },
        ],
      },
      { id: 'p', options: [{ text: '{x} 给 {y} 送过礼物', dir: 'xy' }, { text: '{y} 给 {x} 送过礼物', dir: 'yx' }] },
    ],
    parts: () => [{ slot: 'q1' }, '，', { slot: 'q2' }, '，', { slot: 'cond' }, { slot: 'p' }],
    build: (c) => {
      const g = c.p.dir === 'xy' ? atom('Gift', 'x', 'y') : atom('Gift', 'y', 'x');
      const body = c.cond.c === 'and' ? and(neq('y', 'x'), g) : c.cond.c === 'imp' ? imp(neq('y', 'x'), g) : g;
      return Q(c.q1, 'x', 'person', Q(c.q2, 'y', 'person', body));
    },
    intent: all('x', 'person', ex('y', 'person', and(neq('y', 'x'), atom('Gift', 'x', 'y')))),
    intentReason: (w) => {
      const no = R3.filter((x) => !R3.some((y) => y !== x && has(w, GA, 'Gift', x, y)));
      if (no.length === 3) return '三个人都没给别人送过礼物。';
      return no.length ? `${list(no.map((i) => P[i]))}没给别人送过礼物。` : '每个人都给别人送过礼物。';
    },
    view: { type: 'arrows', p: 'Gift' },
  },
  {
    id: 'L4', mode: 'build', name: '迟到罚款', worlds: 64, atoms: LA,
    worldNote: '每个人迟没迟到、交没交罚款，一共 2⁶ = 64 种情况',
    setting: '班里新定了规矩：迟到就要交罚款。',
    original: '迟到的人都交了罚款。',
    slots: [
      { id: 'q', options: PERSON_Q },
      { id: 'a', options: [{ text: '{x} 迟到了', p: 'Late' }, { text: '{x} 交了罚款', p: 'Paid' }] },
      { id: 'conn', options: [{ text: '那么', label: '如果……那么……', c: 'imp' }, { text: '并且', label: '……并且……', c: 'and' }] },
      { id: 'b', options: [{ text: '{x} 交了罚款', p: 'Paid' }, { text: '{x} 迟到了', p: 'Late' }] },
    ],
    parts: (c) => [{ slot: 'q' }, '，', ...(c.conn && c.conn.c === 'imp' ? ['如果'] : []), { slot: 'a' }, '，', { slot: 'conn' }, { slot: 'b' }],
    build: (c) => {
      const A = atom(c.a.p, 'x');
      const B = atom(c.b.p, 'x');
      return Q(c.q, 'x', 'person', c.conn.c === 'imp' ? imp(A, B) : and(A, B));
    },
    intent: all('x', 'person', imp(atom('Late', 'x'), atom('Paid', 'x'))),
    intentReason: (w) => {
      const late = R3.filter((x) => has(w, LA, 'Late', x));
      const bad = late.filter((x) => !has(w, LA, 'Paid', x));
      if (bad.length) return `${list(bad.map((i) => P[i]))}迟到了，却没交罚款。`;
      if (!late.length) return '这个世界里没人迟到，这条规矩没人违反。';
      return late.length === 1 ? `迟到的${P[late[0]]}交了罚款。` : `迟到的${list(late.map((i) => P[i]))}都交了罚款。`;
    },
    view: {
      type: 'flags', dom: 'person',
      flags: [{ p: 'Late', on: '迟到了', off: '准时' }, { p: 'Paid', on: '交了罚款', off: '没交罚款' }],
    },
    // 尽量不拿“没人迟到”的世界当反例，免得争论“没人迟到时这句话算不算成立”。
    penalty: (w) => (R3.some((x) => has(w, LA, 'Late', x)) ? 0 : 100),
  },
  {
    id: 'L5', mode: 'hunt', name: '找茬：钥匙', worlds: 512, atoms: KA,
    worldNote: '每把钥匙能不能开每扇门，一共 2⁹ = 512 种情况',
    setting: '还是那三把钥匙和三扇门。',
    original: '每扇门都有钥匙能打开。',
    aiTalk: '这回换我来写，你来挑错。这句话我是这么写的：',
    aiParts: ['存在一把钥匙 {k}', '，', '对每扇门 {d}', '，', '{k} 能打开 {d}'],
    ai: ex('k', 'key', all('d', 'door', atom('Opens', 'k', 'd'))),
    intent: all('d', 'door', ex('k', 'key', atom('Opens', 'k', 'd'))),
    intentReason: (w) => {
      const no = R3.filter((d) => !R3.some((k) => has(w, KA, 'Opens', k, d)));
      return no.length ? tidy(`${list(no.map((d) => DOOR[d]))} 没有钥匙能打开。`) : '每扇门都至少有一把钥匙能打开。';
    },
    task: '点表格里的格子，标出哪把钥匙能开哪扇门。搭出一个世界，让原话和较真的写法一个成立、一个不成立，就抓到它的错了。',
    fixTpl: '对每扇门 {d}，存在一把钥匙 {k}，{k} 能打开 {d}',
    fix: all('d', 'door', ex('k', 'key', atom('Opens', 'k', 'd'))),
    winText: () => '原话只要求每扇门各有钥匙能开，不一定是同一把。较真写成了「有一把钥匙能开所有门」，要求太严了。',
    hints: ['先让每扇门都有钥匙能开。', '再想想：能不能做到每扇门都能开，但没有哪一把钥匙能把三扇门全打开？'],
    view: { type: 'grid', p: 'Opens' },
  },
  {
    id: 'L6', mode: 'hunt', name: '找茬：下雨', worlds: 64, atoms: RA,
    worldNote: '每天下没下雨、地湿不湿，一共 2⁶ = 64 种情况',
    setting: '我们记下了周一到周三每天下没下雨、地湿不湿。',
    original: '下雨的日子，地都是湿的。',
    aiTalk: '这句也交给我。我是这么写的：',
    aiParts: ['对每一天 {t}', '，', '如果 {t} 那天地是湿的，那么 {t} 那天下了雨'],
    ai: all('t', 'day', imp(atom('Wet', 't'), atom('Rain', 't'))),
    intent: all('t', 'day', imp(atom('Rain', 't'), atom('Wet', 't'))),
    intentReason: (w) => {
      const rain = R3.filter((t) => has(w, RA, 'Rain', t));
      const bad = rain.filter((t) => !has(w, RA, 'Wet', t));
      if (bad.length) return `${list(bad.map((t) => DAY[t]))}下了雨，地却是干的。`;
      if (!rain.length) return '这三天都没下雨，原话说的情况没出现，不算违反。';
      return rain.length === 1 ? `下雨的${DAY[rain[0]]}，地是湿的。` : `下雨的${list(rain.map((t) => DAY[t]))}，地都是湿的。`;
    },
    task: '点按钮设置每天的天气和地面，搭出一个让原话和较真的写法结论不同的世界。',
    fixTpl: '对每一天 {t}，如果 {t} 那天下了雨，那么 {t} 那天地是湿的',
    fix: all('t', 'day', imp(atom('Rain', 't'), atom('Wet', 't'))),
    winText: (w, intentTrue) => {
      if (intentTrue) {
        const t = R3.find((d) => has(w, RA, 'Wet', d) && !has(w, RA, 'Rain', d));
        return `${DAY[t]}地湿了却没下雨（比如洒水车刚开过），原话成立，较真的写法却不成立。它把「如果……那么……」的前后弄反了。`;
      }
      const t = R3.find((d) => has(w, RA, 'Rain', d) && !has(w, RA, 'Wet', d));
      return `${DAY[t]}下了雨地却是干的，原话不成立，较真的写法却成立。它把「如果……那么……」的前后弄反了。`;
    },
    hints: ['地湿了，一定是因为下雨吗？'],
    view: {
      type: 'flags', dom: 'day',
      flags: [{ p: 'Rain', on: '下雨', off: '没下雨' }, { p: 'Wet', on: '地湿', off: '地干' }],
    },
  },
];
