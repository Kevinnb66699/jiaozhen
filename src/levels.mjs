// 《较真》试玩原型第 2 版：关卡定义和逻辑。
// 网页和生成 Lean 文件的脚本共用这一份。改关卡只改这里，然后重新运行 build/gen.mjs 和 build/build.mjs。
//
// 每关的积木都用大白话写；每块积木背后对应一段逻辑（语法树），由 build() 拼成完整的命题交给 Lean。
// 每关的 reason / intentReason / aiReason 用大白话解释“这句话在这种情况下对不对、为什么”，
// 构建时会逐个情况核对：它们判断的对错必须和 Lean 算出来的完全一致。
//
// blocks 里的先后就是积木区里的先后：同一组排在一起，组的先后看这一组第一块排在哪。
// 对的那块别总放在每组第一个，玩家会看出规律（2026-12-22 打乱过一次，现在分散在第 1 到第 4 个）。
// 第 1 关第一组的“每个人都”留在最前面：新手指引的手示范拖的是第一格能放的第一块积木。

export const PEOPLE = ['小明', '小红', '小刚'];
export const KEYS = ['A', 'B', 'C'];
export const DOORS = ['1', '2', '3'];
export const DAYS = ['周一', '周二', '周三'];
export const R3 = [0, 1, 2];
// 积木区里每种积木的名字（界面上可以用来分颜色、写小标题）
export const GROUP_NAMES = { who: '说谁', what: '说怎么样', key: '说钥匙', door: '说门', whom: '说给谁', day: '说哪些日子', verb: '说开不开' };
export const keyName = (k) => `钥匙 ${KEYS[k]}`;
export const doorName = (d) => `${DOORS[d]} 号门`;

// ---------- 命题的语法树 ----------
export const all = (v, dom, b) => ({ t: 'all', v, dom, b });
export const ex = (v, dom, b) => ({ t: 'ex', v, dom, b });
export const and = (a, b) => ({ t: 'and', a, b });
export const imp = (a, b) => ({ t: 'imp', a, b });
export const not = (a) => ({ t: 'not', a });
export const neq = (a, b) => ({ t: 'neq', a, b });
export const atom = (p, ...args) => ({ t: 'atom', p, args });

// 一种“情况”用一个整数编码：每个事实占一位。一元谓词占 base+i 位，二元谓词占 base+3i+j 位。
export function bitOf(atoms, p, args) {
  const a = atoms[p];
  return a.base + (a.arity === 1 ? args[0] : args[0] * 3 + args[1]);
}
export function has(w, atoms, p, ...args) {
  return ((w >> bitOf(atoms, p, args)) & 1) === 1;
}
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
// 中文之间不留空格，字母数字和中文之间留一个空格，全角标点两边不留空格。
export function tidy(s) {
  return s
    .replace(/\s+/g, ' ')
    .replace(/ ?([，。、：；！？「」（）]) ?/g, '$1')
    .replace(/([^\x00-\x7F]) (?=[^\x00-\x7F])/g, '$1')
    .replace(/([A-Za-z0-9])(?=[一-鿿])/g, '$1 ')
    .replace(/([一-鿿])(?=[A-Za-z0-9])/g, '$1 ')
    .trim();
}
export function esc(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}
export function joinAnd(items) {
  if (items.length <= 1) return items.join('');
  return items.slice(0, -1).join('、') + '和' + items[items.length - 1];
}
// 第三项可选：告诉界面这条原因具体说的是哪几格（cells）或哪几支送礼箭头（arrows），
// 每一项都带上原因声称的状态（open / gave），test/highlight-check.mjs 会逐个情况核对。
const say = (val, text, mark) => (mark ? [val, tidy(text), mark] : [val, tidy(text)]);

// ---------- 积木的摆放 ----------
export function choiceOf(L, ids) {
  const c = {};
  L.slots.forEach((s, i) => { c[s.id] = ids[i] == null ? null : L.blocks.find((b) => b.id === ids[i]); });
  return c;
}
export const keyOf = (ids) => ids.join('+');
export const isFull = (ids) => ids.every((x) => x != null);
export function isValid(L, ids) {
  return isFull(ids) && (!L.valid || L.valid(choiceOf(L, ids)));
}
// 所有合法的摆法：每个空放一块能放进去的积木，同一块不能用两次。
export function placementsOf(L) {
  const res = [];
  const rec = (i, cur) => {
    if (i === L.slots.length) { if (isValid(L, cur)) res.push([...cur]); return; }
    for (const b of L.blocks) {
      if (cur.includes(b.id) || !L.slots[i].accepts.includes(b.group)) continue;
      cur.push(b.id); rec(i + 1, cur); cur.pop();
    }
  };
  rec(0, []);
  return res;
}
// 把句子读出来（空着的格子用“＿＿”）
export function sentenceText(L, c) {
  return tidy(L.segments(c).map((p) => (typeof p === 'string' ? p : c[p.slot] ? c[p.slot].text : '＿＿')).join(' '));
}

// ---------- 关卡 ----------
const TA = { Trash: { arity: 1, base: 0 } };
const KA = { Opens: { arity: 2, base: 0 } };
const GA = { Gift: { arity: 2, base: 0 } };
const LA = { Late: { arity: 1, base: 0 }, Paid: { arity: 1, base: 3 } };
const RA = { Rain: { arity: 1, base: 0 }, Wet: { arity: 1, base: 3 } };
const P = (i) => PEOPLE[i];
const Q = (q, v, dom, b) => (q === 'all' ? all(v, dom, b) : ex(v, dom, b));

// 钥匙和门：第 2 关和第 5 关共用
const opens = (w) => (k, d) => has(w, KA, 'Opens', k, d);
function describeKeys(w) {
  const O = opens(w);
  const parts = R3.map((k) => {
    const ds = R3.filter((d) => O(k, d));
    return ds.length ? `${keyName(k)} 能开${ds.map((d) => DOORS[d]).join('、')} 号门` : `${keyName(k)} 哪扇门都开不了`;
  });
  return R3.every((k) => !R3.some((d) => O(k, d))) ? '三把钥匙哪扇门都开不了。' : tidy(parts.join('；') + '。');
}
// 原因里点到的格子：key、door 是下标，open 是原因声称的状态（能开 / 打不开）
const cell = (key, door, open) => ({ key, door, open });
const keyMarks = (list) => ({ cells: list });
function reasonKeys(order, kq, dq, w) {
  // order 'kd'：先说钥匙再说门；'dk'：先说门再说钥匙
  const O = opens(w);
  const on = (k, d) => cell(k, d, true);
  const off = (k, d) => cell(k, d, false);
  const all9 = () => R3.flatMap((k) => R3.map((d) => on(k, d)));
  if (order === 'kd') {
    const inner = (k) => (dq === 'all' ? R3.every((d) => O(k, d)) : R3.some((d) => O(k, d)));
    if (kq === 'ex') {
      const k = R3.find(inner);
      if (k !== undefined) {
        if (dq === 'all') return say(true, `${keyName(k)} 能打开全部三扇门。`, keyMarks(R3.map((d) => on(k, d))));
        const d = R3.find((x) => O(k, x));
        return say(true, `${keyName(k)} 能打开 ${doorName(d)}，有一扇就够了。`, keyMarks([on(k, d)]));
      }
      // 每把钥匙各标出一扇它打不开的门
      if (dq === 'all') return say(false, '没有哪一把钥匙能打开全部三扇门。', keyMarks(R3.map((kk) => off(kk, R3.find((d) => !O(kk, d))))));
      return say(false, '三把钥匙哪扇门都打不开。', keyMarks(R3.flatMap((kk) => R3.map((d) => off(kk, d)))));
    }
    const k = R3.find((x) => !inner(x));
    if (k === undefined) {
      if (dq === 'all') return say(true, '每把钥匙都能打开全部三扇门。', keyMarks(all9()));
      return say(true, '每把钥匙都至少能打开一扇门。', keyMarks(R3.map((kk) => on(kk, R3.find((d) => O(kk, d))))));
    }
    if (dq === 'all') {
      const d = R3.find((x) => !O(k, x));
      return say(false, `${keyName(k)} 打不开 ${doorName(d)}。`, keyMarks([off(k, d)]));
    }
    return say(false, `${keyName(k)} 一扇门都打不开。`, keyMarks(R3.map((d) => off(k, d))));
  }
  const inner = (d) => (kq === 'all' ? R3.every((k) => O(k, d)) : R3.some((k) => O(k, d)));
  if (dq === 'ex') {
    const d = R3.find(inner);
    if (d !== undefined) {
      if (kq === 'all') return say(true, `${doorName(d)}三把钥匙都能打开。`, keyMarks(R3.map((k) => on(k, d))));
      const k = R3.find((x) => O(x, d));
      return say(true, `${doorName(d)}能用${keyName(k)} 打开，有一扇就够了。`, keyMarks([on(k, d)]));
    }
    // 每扇门各标出一把打不开它的钥匙
    if (kq === 'all') return say(false, '没有哪扇门是三把钥匙都能打开的。', keyMarks(R3.map((dd) => off(R3.find((k) => !O(k, dd)), dd))));
    return say(false, '三扇门哪把钥匙都打不开。', keyMarks(R3.flatMap((k) => R3.map((dd) => off(k, dd)))));
  }
  const d = R3.find((x) => !inner(x));
  if (d === undefined) {
    if (kq === 'all') return say(true, '每扇门，三把钥匙都能打开。', keyMarks(all9()));
    const pick = R3.map((dd) => on(R3.find((k) => O(k, dd)), dd));
    return say(true, `每扇门都有钥匙能开：${pick.map((p) => `${doorName(p.door)}用${keyName(p.key)}`).join('，')}。`, keyMarks(pick));
  }
  if (kq === 'all') {
    const k = R3.find((x) => !O(x, d));
    return say(false, `${doorName(d)}，${keyName(k)} 打不开。`, keyMarks([off(k, d)]));
  }
  return say(false, `${doorName(d)}没有钥匙能打开。`, keyMarks(R3.map((k) => off(k, d))));
}

// 钥匙和门的“说准它”关（第 2 关、第 8 关）：积木、拼法、原因都一样，只有原话不同。
const KEY_PUZZLE = {
  blocks: [
    { id: 'kA', group: 'key', text: '每一把钥匙', q: 'all' },
    { id: 'kE', group: 'key', text: '有一把钥匙', q: 'ex' },
    { id: 'dA', group: 'door', text: '每一扇门', q: 'all' },
    { id: 'dE', group: 'door', text: '有一扇门', q: 'ex' },
  ],
  slots: [{ id: 'a', accepts: ['key', 'door'], hint: '先说' }, { id: 'b', accepts: ['key', 'door'], hint: '再说' }],
  valid: (c) => c.a.group !== c.b.group,
  invalidMsg: '要一块说钥匙、一块说门，才能拼成一句话。',
  segments(c) {
    const a = c.a;
    const b = c.b;
    const mid = a && b && a.q === 'all' && b.q === 'ex' && a.group !== b.group ? '，都' : '，';
    let end = '能打开';
    if (a && b && a.group !== b.group) {
      if (a.group === 'key') end = b.q === 'all' ? '它都能打开' : '它能打开';
      else end = b.q === 'all' ? '都能打开它' : '能打开它';
    }
    return [{ slot: 'a' }, mid, { slot: 'b' }, end, '。'];
  },
  build(c) {
    const body = atom('Opens', 'k', 'd');
    return c.a.group === 'key'
      ? Q(c.a.q, 'k', 'key', Q(c.b.q, 'd', 'door', body))
      : Q(c.a.q, 'd', 'door', Q(c.b.q, 'k', 'key', body));
  },
  reason(c, w) {
    const keyFirst = c.a.group === 'key';
    const kb = keyFirst ? c.a : c.b;
    const db = keyFirst ? c.b : c.a;
    return reasonKeys(keyFirst ? 'kd' : 'dk', kb.q, db.q, w);
  },
  describe: describeKeys,
};

// 送礼物：原因里点到的箭头，from 送给 to；gave 是原因声称的状态（送过 / 没送过）
const arrow = (from, to, gave) => ({ from, to, gave });
const giftMarks = (list) => ({ arrows: list });

function describeGifts(w) {
  const G = (x, y) => has(w, GA, 'Gift', x, y);
  if (!R3.some((x) => R3.some((y) => G(x, y)))) return '谁都没送过礼物。';
  return R3.map((x) => {
    const to = R3.filter((y) => G(x, y));
    return to.length ? `${P(x)}送给了${joinAnd(to.map((y) => (y === x ? '自己' : P(y))))}` : `${P(x)}没送过礼物`;
  }).join('；') + '。';
}

// 迟到和罚款
const lateOf = (w) => (x) => has(w, LA, 'Late', x);
const paidOf = (w) => (x) => has(w, LA, 'Paid', x);

// 迟到和罚款的“说准它”关（第 4 关、第 7 关）：积木、拼法、原因都一样，只有原话不同。
const LATE_PUZZLE = {
  blocks: [
    { id: 'all', group: 'who', text: '每个人', q: 'all', only: null },
    { id: 'lateAll', group: 'who', text: '每个迟到的人', q: 'all', only: 'late' },
    { id: 'lateEx', group: 'who', text: '有个迟到的人', q: 'ex', only: 'late' },
    { id: 'paidAll', group: 'who', text: '每个交了罚款的人', q: 'all', only: 'paid' },
    { id: 'late', group: 'what', text: '迟到了' },
    { id: 'paid', group: 'what', text: '交了罚款' },
    { id: 'both', group: 'what', text: '迟到了，也交了罚款' },
  ],
  slots: [{ id: 'who', accepts: ['who'], hint: '谁' }, { id: 'what', accepts: ['what'], hint: '怎么样' }],
  segments: (c) => [{ slot: 'who' }, c.who && c.who.q === 'all' ? '都' : '', { slot: 'what' }, '。'],
  build(c) {
    const pred = c.what.id === 'paid' ? atom('Paid', 'x') : c.what.id === 'late' ? atom('Late', 'x') : and(atom('Late', 'x'), atom('Paid', 'x'));
    if (c.who.id === 'lateEx') return ex('x', 'person', and(atom('Late', 'x'), pred));
    if (c.who.only === 'late') return all('x', 'person', imp(atom('Late', 'x'), pred));
    if (c.who.only === 'paid') return all('x', 'person', imp(atom('Paid', 'x'), pred));
    return all('x', 'person', pred);
  },
  reason(c, w) {
    const L = lateOf(w);
    const Pd = paidOf(w);
    const pred = { paid: Pd, late: L, both: (x) => L(x) && Pd(x) }[c.what.id];
    const why = (x) => (c.what.id === 'paid' ? '没交罚款' : c.what.id === 'late' ? '没迟到' : !L(x) ? '没迟到' : '没交罚款');
    if (c.who.id === 'lateEx') {
      const late = R3.filter(L);
      const x = late.find(pred);
      if (x !== undefined) return say(true, c.what.id === 'late' ? `${P(x)}迟到了，有一个人就够了。` : `${P(x)}迟到了，也交了罚款，有一个人就够了。`);
      if (!late.length) return say(false, '这里没有人迟到。');
      return say(false, `迟到的${joinAnd(late.map(P))}${late.length > 1 ? '都' : ''}没交罚款。`);
    }
    if ((c.who.only === 'late' && c.what.id === 'late') || (c.who.only === 'paid' && c.what.id === 'paid')) {
      return say(true, `这句话说了等于没说：${c.what.id === 'late' ? '迟到的人当然迟到了' : '交了罚款的人当然交了罚款'}，怎么摆都成立。`);
    }
    const R = c.who.only === 'late' ? L : c.who.only === 'paid' ? Pd : () => true;
    const word = c.who.only === 'late' ? '迟到了' : c.who.only === 'paid' ? '交了罚款' : '';
    const S = R3.filter(R);
    const x = S.find((i) => !pred(i));
    if (x !== undefined) return say(false, word ? `${P(x)}${word}，却${why(x)}。` : `${P(x)}${why(x)}。`);
    const pw = { paid: '交了罚款', late: '迟到了', both: '迟到了，也交了罚款' }[c.what.id];
    if (!word) return say(true, `三个人都${pw}。`);
    if (!S.length) return say(true, `这里没有人${word}，所以这句话挑不出毛病。`);
    const adj = c.who.only === 'late' ? '迟到' : '交了罚款';
    const rest = c.what.id === 'both' ? (c.who.only === 'late' ? '交了罚款' : '迟到了') : pw;
    return say(true, `${adj}的${joinAnd(S.map(P))}${S.length > 1 ? '都' : ''}${rest}。`);
  },
  describe(w) {
    const L = lateOf(w);
    const Pd = paidOf(w);
    return R3.map((x) => `${P(x)}${L(x) ? '迟到了' : '准时到'}，${Pd(x) ? '交了罚款' : '没交罚款'}`).join('；') + '。';
  },
  // 尽量用“有人迟到、也有人交了罚款”的情况当反例，免得争论“没人迟到时原话算不算成立”
  penalty: (w) => (R3.some(lateOf(w)) ? 0 : 100) + (R3.some(paidOf(w)) ? 0 : 50),
};

// 下雨和地湿
const rainOf = (w) => (t) => has(w, RA, 'Rain', t);
const wetOf = (w) => (t) => has(w, RA, 'Wet', t);

// “{哪些日子}，{怎么样}”这种说下雨和地湿的句子（第 9 关）：t1、c1 说的是哪些日子，t2、v2 说那些日子怎么样。
// topic 是 'rain'（下没下雨）或 'ground'（地上湿不湿）。
const rainPhrase = (topic, v) => (topic === 'rain' ? (v ? '下了雨' : '没下雨') : v ? '地上是湿的' : '地上是干的');
const rainAdj = (topic, v) => (topic === 'rain' ? (v ? '下雨' : '没下雨') : v ? '地上湿' : '地上干');
const rainNone = (topic, v) => (topic === 'rain' ? (v ? '都没下雨' : '都下了雨') : v ? '地上都是干的' : '地上都是湿的');
const rainSay = (topic, v, many) => (topic === 'rain' ? `${many ? '都' : ''}${v ? '下了雨' : '没下雨'}` : `地上${many ? '都' : ''}${v ? '是湿的' : '是干的'}`);
function reasonRainRule(t1, c1, t2, v2, w, who = '这句话') {
  const val = { rain: rainOf(w), ground: wetOf(w) };
  const S = R3.filter((t) => val[t1](t) === c1);
  const bad = S.find((t) => val[t2](t) !== v2);
  if (bad !== undefined) return say(false, `${DAYS[bad]}${rainPhrase(t1, c1)}，可那天${rainPhrase(t2, !v2)}。`);
  if (!S.length) return say(true, `这三天${rainNone(t1, c1)}，${who}挑不出毛病。`);
  return say(true, `${rainAdj(t1, c1)}的${joinAnd(S.map((t) => DAYS[t]))}，${rainSay(t2, v2, S.length > 1)}。`);
}
function describeRain(w) {
  const R = rainOf(w);
  const W = wetOf(w);
  return R3.map((t) => `${DAYS[t]}${R(t) ? '下雨' : '没下雨'}，地上${W(t) ? '湿' : '干'}`).join('；') + '。';
}

// 有来有往（第 10 关）：送礼物的几个小工具。给自己买的不算送礼，也不算收到礼物。
function giftsOf(w) {
  const G = (x, y) => has(w, GA, 'Gift', x, y);
  const others = (x) => R3.filter((y) => y !== x);
  const from = (y) => others(y).filter((x) => G(x, y)); // 谁送过 y 礼物
  const to = (y) => others(y).filter((z) => G(y, z)); // y 送过谁礼物
  const owe = (y) => from(y).filter((x) => !G(y, x)); // 送过 y 礼物、y 却没给他回礼的人
  // 互相送过礼物的两个人，每对只算一次；只看 list 里这些人收到的礼物
  const pairs = (list = R3) => {
    const out = [];
    for (const y of list) for (const x of from(y)) if (G(y, x)) { const pr = x < y ? [x, y] : [y, x]; if (!out.some((q) => q[0] === pr[0] && q[1] === pr[1])) out.push(pr); }
    return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  };
  return { G, others, from, to, owe, pairs };
}
const pairText = (ps) => `${ps.map(([a, b]) => `${P(a)}和${P(b)}`).join('、')}${ps.length > 1 ? '都' : ''}互相送过礼物`;
const pairMarks = (ps) => ps.flatMap(([a, b]) => [arrow(a, b, true), arrow(b, a, true)]);

// ---------- 第二章（第 11–20 关，2026-12-14 加）用到的小工具 ----------
const trashOf = (w) => (i) => has(w, TA, 'Trash', i);

// 数人数：lit(v) 是“v 倒过垃圾”或“v 没倒过垃圾”这样的一句话
const atLeast2 = (lit) => ex('x', 'person', ex('y', 'person', and(neq('x', 'y'), and(lit('x'), lit('y')))));
const exactly2 = (lit) => ex('x', 'person', ex('y', 'person', and(neq('x', 'y'), and(lit('x'), and(lit('y'), all('z', 'person', imp(neq('z', 'x'), imp(neq('z', 'y'), not(lit('z'))))))))));
const exactly1 = (lit) => ex('x', 'person', and(lit('x'), all('y', 'person', imp(neq('y', 'x'), not(lit('y'))))));
const atMost1 = (lit) => all('x', 'person', all('y', 'person', imp(neq('x', 'y'), imp(lit('x'), not(lit('y'))))));
const trashLit = (yes) => (v) => (yes ? atom('Trash', v) : not(atom('Trash', v)));
const NUM = ['零', '一', '两', '三'];

// 把三个人倒没倒过垃圾说全：S 是“倒过”（yes）或“没倒过”（!yes）的人
function trashCount(w, yes) {
  const T = trashOf(w);
  const S = R3.filter((i) => (yes ? T(i) : !T(i)));
  const rest = R3.filter((i) => !S.includes(i));
  const pos = yes ? '倒过垃圾' : '没倒过垃圾';
  const neg = yes ? '没倒过垃圾' : '倒过垃圾';
  let text;
  if (!rest.length) text = `三个人都${pos}`;
  else if (!S.length) text = `三个人都${neg}`;
  else text = `${joinAnd(S.map(P))}${S.length > 1 ? '都' : ''}${pos}，${joinAnd(rest.map(P))}${rest.length > 1 ? '都' : ''}${yes ? '没倒过' : '倒过'}`;
  return { n: S.length, text };
}
// “{几个人}{倒过 / 没倒过垃圾}”这种数人数的句子
function reasonCount(kind, yes, w) {
  const { n, text } = trashCount(w, yes);
  const who = yes ? '倒过的' : '没倒过的';
  const few = n ? `${who}只有一个人` : `${who}一个都没有`;
  switch (kind) {
    case 'atLeast2': return say(n >= 2, `${text}，${n === 3 ? '够两个了' : n === 2 ? '已经有两个人了' : few}。`);
    case 'exactly2': return say(n === 2, `${text}，${n === 2 ? '正好两个人' : n === 3 ? '是三个人，不是正好两个' : few}。`);
    case 'only1': return say(n === 1, `${text}，${n === 1 ? '正好一个人' : n ? `${who}有${NUM[n]}个人` : few}。`);
    case 'all': return say(n === 3, `${text}。`);
    default: throw new Error('不认识的说法 ' + kind);
  }
}

// 钥匙和门，说“打不开”的版本（第 17 关）：和 reasonKeys 一样，只是把“能打开”换成“打不开”
function reasonKeysNeg(order, kq, dq, w) {
  const O = opens(w);
  const N = (k, d) => !O(k, d);
  const on = (k, d) => cell(k, d, true);
  const off = (k, d) => cell(k, d, false);
  const all9 = (open) => R3.flatMap((k) => R3.map((d) => cell(k, d, open)));
  if (order === 'kd') {
    const inner = (k) => (dq === 'all' ? R3.every((d) => N(k, d)) : R3.some((d) => N(k, d)));
    if (kq === 'ex') {
      const k = R3.find(inner);
      if (k !== undefined) {
        if (dq === 'all') return say(true, `${keyName(k)} 三扇门都打不开。`, keyMarks(R3.map((d) => off(k, d))));
        const d = R3.find((x) => N(k, x));
        return say(true, `${keyName(k)} 打不开 ${doorName(d)}，有一扇就够了。`, keyMarks([off(k, d)]));
      }
      // 每把钥匙各标出一扇它能打开的门
      if (dq === 'all') return say(false, '没有哪把钥匙是三扇门都打不开的。', keyMarks(R3.map((kk) => on(kk, R3.find((d) => O(kk, d))))));
      return say(false, '三把钥匙三扇门都能打开。', keyMarks(all9(true)));
    }
    const k = R3.find((x) => !inner(x));
    if (k === undefined) {
      if (dq === 'all') return say(true, '三把钥匙哪扇门都打不开。', keyMarks(all9(false)));
      return say(true, '每把钥匙都至少有一扇门打不开。', keyMarks(R3.map((kk) => off(kk, R3.find((d) => N(kk, d))))));
    }
    if (dq === 'all') {
      const d = R3.find((x) => O(k, x));
      return say(false, `${keyName(k)} 能打开 ${doorName(d)}。`, keyMarks([on(k, d)]));
    }
    return say(false, `${keyName(k)} 三扇门都能打开。`, keyMarks(R3.map((d) => on(k, d))));
  }
  const inner = (d) => (kq === 'all' ? R3.every((k) => N(k, d)) : R3.some((k) => N(k, d)));
  if (dq === 'ex') {
    const d = R3.find(inner);
    if (d !== undefined) {
      if (kq === 'all') return say(true, `${doorName(d)}三把钥匙都打不开。`, keyMarks(R3.map((k) => off(k, d))));
      const k = R3.find((x) => N(x, d));
      return say(true, `${doorName(d)}，${keyName(k)} 打不开，有一扇就够了。`, keyMarks([off(k, d)]));
    }
    // 每扇门各标出一把能打开它的钥匙
    if (kq === 'all') return say(false, '没有哪扇门是三把钥匙都打不开的。', keyMarks(R3.map((dd) => on(R3.find((k) => O(k, dd)), dd))));
    return say(false, '三扇门三把钥匙都能打开。', keyMarks(all9(true)));
  }
  const d = R3.find((x) => !inner(x));
  if (d === undefined) {
    if (kq === 'all') return say(true, '三扇门哪把钥匙都打不开。', keyMarks(all9(false)));
    const pick = R3.map((dd) => off(R3.find((k) => N(k, dd)), dd));
    return say(true, `每扇门都有钥匙打不开：${pick.map((p) => `${doorName(p.door)}，${keyName(p.key)} 打不开`).join('；')}。`, keyMarks(pick));
  }
  if (kq === 'all') {
    const k = R3.find((x) => O(x, d));
    return say(false, `${doorName(d)}能用${keyName(k)} 打开。`, keyMarks([on(k, d)]));
  }
  return say(false, `${doorName(d)}，三把钥匙都能打开。`, keyMarks(R3.map((k) => on(k, d))));
}
// 每把钥匙各能开哪几扇门
const doorsOf = (w, k) => R3.filter((d) => opens(w)(k, d));

export const LEVELS = [
  {
    id: 'L1', mode: 'build', name: '倒垃圾', worlds: 8, atoms: TA, view: 'trash',
    leanNote: 'x 代表宿舍里的任何一个人；Trash x 表示 x 倒过垃圾。',
    countNote: '三个人各自倒没倒过垃圾，一共 2×2×2 = 8 种情况',
    scene: '小明、小红、小刚住一间宿舍。',
    original: '宿舍里，没有谁没倒过垃圾。',
    blocks: [
      { id: 'all', group: 'who', text: '每个人都', q: 'all' },
      { id: 'some', group: 'who', text: '有人', q: 'ex' },
      { id: 'didnt', group: 'what', text: '没倒过垃圾' },
      { id: 'did', group: 'what', text: '倒过垃圾' },
    ],
    slots: [{ id: 'who', accepts: ['who'], hint: '谁' }, { id: 'what', accepts: ['what'], hint: '怎么样' }],
    segments: () => [{ slot: 'who' }, { slot: 'what' }, '。'],
    build: (c) => Q(c.who.q, 'x', 'person', c.what.id === 'did' ? atom('Trash', 'x') : not(atom('Trash', 'x'))),
    intent: all('x', 'person', atom('Trash', 'x')),
    reason(c, w) {
      const did = (i) => has(w, TA, 'Trash', i);
      const yes = c.what.id === 'did';
      const ok = (i) => (yes ? did(i) : !did(i));
      const pos = yes ? '倒过垃圾' : '没倒过垃圾';
      const neg = yes ? '没倒过垃圾' : '倒过垃圾';
      if (c.who.q === 'all') {
        const bad = R3.filter((i) => !ok(i));
        return bad.length ? say(false, `${joinAnd(bad.map(P))}${neg}。`) : say(true, `三个人都${pos}。`);
      }
      const good = R3.filter(ok);
      return good.length ? say(true, `${P(good[0])}${pos}，有一个人就够了。`) : say(false, `三个人都${neg}。`);
    },
    intentReason(w) {
      const no = R3.filter((i) => !has(w, TA, 'Trash', i));
      if (!no.length) return say(true, '三个人都倒过垃圾。');
      return say(false, no.length === 3 ? '三个人都没倒过垃圾。' : `${joinAnd(no.map(P))}没倒过垃圾。`);
    },
    hints: ['“没有谁没倒过垃圾”里有两个“没”。两个“没”抵消以后，意思是什么？', '“没有谁没倒过”，就是一个都不少。'],
    describe(w) {
      const did = R3.filter((i) => has(w, TA, 'Trash', i));
      const no = R3.filter((i) => !has(w, TA, 'Trash', i));
      if (!no.length) return '三个人都倒过垃圾。';
      if (!did.length) return '三个人都没倒过垃圾。';
      return `${joinAnd(did.map(P))}倒过垃圾，${joinAnd(no.map(P))}没倒过。`;
    },
  },
  {
    id: 'L2', mode: 'build', name: '同一把钥匙', worlds: 512, atoms: KA, view: 'keys',
    leanNote: 'k 代表钥匙，d 代表门；Opens k d 表示钥匙 k 能打开门 d。',
    countNote: '三把钥匙各自能不能开三扇门，一共 2⁹ = 512 种情况',
    scene: '物业有 A、B、C 三把钥匙，楼里有 1、2、3 号三扇门。',
    original: '所有的门，用同一把钥匙就能全部打开。',
    ...KEY_PUZZLE,
    intent: ex('k', 'key', all('d', 'door', atom('Opens', 'k', 'd'))),
    intentReason: (w) => reasonKeys('kd', 'ex', 'all', w),
    describe: describeKeys,
    hints: ['原话说的是一把钥匙管所有的门，还是每扇门各有各的钥匙？', '先说钥匙，再说门。'],
    // 最常见的错误（先说门）用“三把钥匙各开一扇门”展示
    prefer: { 'dA+kE': 273 },
  },
  {
    id: 'L3', mode: 'build', name: '送礼物', worlds: 512, atoms: GA, view: 'gifts',
    leanNote: 'x、y 代表人；Gift x y 表示 x 给 y 送过礼物；y ≠ x 表示 y 不是 x 自己。',
    countNote: '谁给谁送没送过礼物（也算上给自己买的），一共 2⁹ = 512 种情况',
    scene: '过年了，小明、小红、小刚互相送礼物。也有人顺手给自己买了一份，但给自己买的不算送礼。',
    original: '每个人都送过礼物。',
    blocks: [
      { id: 'some', group: 'who', text: '有人', q: 'ex' },
      { id: 'all', group: 'who', text: '每个人都', q: 'all' },
      { id: 'any', group: 'whom', text: '给某个人（自己也算）' },
      { id: 'every', group: 'whom', text: '给其他每一个人' },
      { id: 'other', group: 'whom', text: '给另一个人' },
    ],
    slots: [{ id: 'who', accepts: ['who'], hint: '谁' }, { id: 'whom', accepts: ['whom'], hint: '给谁' }],
    segments: () => [{ slot: 'who' }, { slot: 'whom' }, '送过礼物。'],
    build(c) {
      const body = c.whom.id === 'other' ? ex('y', 'person', and(neq('y', 'x'), atom('Gift', 'x', 'y')))
        : c.whom.id === 'any' ? ex('y', 'person', atom('Gift', 'x', 'y'))
          : all('y', 'person', imp(neq('y', 'x'), atom('Gift', 'x', 'y')));
      return Q(c.who.q, 'x', 'person', body);
    },
    intent: all('x', 'person', ex('y', 'person', and(neq('y', 'x'), atom('Gift', 'x', 'y')))),
    reason(c, w) {
      const G = (x, y) => has(w, GA, 'Gift', x, y);
      const others = (x) => R3.filter((y) => y !== x);
      const toOther = (x) => others(x).some((y) => G(x, y));
      const pred = { other: toOther, any: (x) => R3.some((y) => G(x, y)), every: (x) => others(x).every((y) => G(x, y)) }[c.whom.id];
      const sent = (x, y) => arrow(x, y, true);
      const missing = (x, y) => arrow(x, y, false);
      // 每个人各标出一份送出的礼物（先找送给别人的，没有才算给自己的）
      const oneGift = (x) => {
        const y = others(x).find((z) => G(x, z));
        return sent(x, y === undefined ? x : y);
      };
      if (c.who.q === 'all') {
        const x = R3.find((i) => !pred(i));
        if (x === undefined) {
          if (c.whom.id === 'other') return say(true, '每个人都给别人送过礼物。', giftMarks(R3.map(oneGift)));
          if (c.whom.id === 'every') return say(true, '每个人都给另外两个人送过礼物。', giftMarks(R3.flatMap((i) => others(i).map((y) => sent(i, y)))));
          const selfOnly = R3.filter((i) => !toOther(i));
          const marks = giftMarks(R3.map(oneGift));
          return selfOnly.length
            ? say(true, `每个人都送过礼物。${joinAnd(selfOnly.map(P))}是送给自己的，按这句话也算数。`, marks)
            : say(true, '每个人都送过礼物。', marks);
        }
        if (c.whom.id === 'every') {
          const y = others(x).find((z) => !G(x, z));
          return say(false, `${P(x)}没给${P(y)}送过礼物。`, giftMarks([missing(x, y)]));
        }
        if (c.whom.id === 'any') return say(false, `${P(x)}谁也没送过礼物。`, giftMarks(R3.map((y) => missing(x, y))));
        const miss = others(x).map((y) => missing(x, y));
        return G(x, x)
          ? say(false, `${P(x)}只给自己买过礼物，没给别人送过。`, giftMarks([sent(x, x), ...miss]))
          : say(false, `${P(x)}没给别人送过礼物。`, giftMarks(miss));
      }
      const x = R3.find(pred);
      if (x !== undefined) {
        if (c.whom.id === 'every') return say(true, `${P(x)}给另外两个人都送过礼物，有一个人这样就够了。`, giftMarks(others(x).map((y) => sent(x, y))));
        if (c.whom.id === 'any') {
          const y = R3.find((z) => G(x, z));
          return say(true, `${P(x)}给${y === x ? '自己' : P(y)}送过礼物，有一个人送过就够了。`, giftMarks([sent(x, y)]));
        }
        const y = others(x).find((z) => G(x, z));
        return say(true, `${P(x)}给${P(y)}送过礼物，有一个人送过就够了。`, giftMarks([sent(x, y)]));
      }
      if (c.whom.id === 'every') return say(false, '没有谁给另外两个人都送过礼物。', giftMarks(R3.map((i) => missing(i, others(i).find((z) => !G(i, z))))));
      if (c.whom.id === 'any') return say(false, '谁都没送过礼物。');
      return say(false, '没有谁给别人送过礼物。');
    },
    intentReason(w) {
      const G = (x, y) => has(w, GA, 'Gift', x, y);
      const others = (x) => R3.filter((y) => y !== x);
      const bad = R3.filter((x) => !others(x).some((y) => G(x, y)));
      if (!bad.length) return say(true, '每个人都给别人送过礼物。', giftMarks(R3.map((x) => arrow(x, others(x).find((y) => G(x, y)), true))));
      const selfOnly = bad.filter((x) => G(x, x));
      const who = bad.length === 3 ? '三个人都' : joinAnd(bad.map(P));
      // 三个人都没送时只标给自己买的那几份，免得满屏都是“没送”的箭头
      const marks = [
        ...selfOnly.map((x) => arrow(x, x, true)),
        ...(bad.length < 3 ? bad.flatMap((x) => others(x).map((y) => arrow(x, y, false))) : []),
      ];
      return say(false, `${who}没给别人送过礼物${selfOnly.length ? `（${joinAnd(selfOnly.map(P))}只给自己买过，不算）` : ''}。`, marks.length ? giftMarks(marks) : undefined);
    },
    hints: ['给自己买的不算送礼。', '原话只要求每个人都给别人送过，不用送给所有人。'],
    describe: describeGifts,
  },
  {
    id: 'L4', mode: 'build', name: '迟到罚款', worlds: 64, atoms: LA, view: 'late',
    leanNote: 'x 代表班里的任何一个人；Late x 表示 x 迟到了，Paid x 表示 x 交了罚款。',
    countNote: '三个人各自迟没迟到、交没交罚款，一共 2⁶ = 64 种情况',
    scene: '小明、小红、小刚在一个班。班长记下了这周谁迟到了、谁交了罚款。',
    original: '没有谁迟到了却没交罚款。',
    ...LATE_PUZZLE,
    intent: all('x', 'person', imp(atom('Late', 'x'), atom('Paid', 'x'))),
    intentReason(w) {
      const L = lateOf(w);
      const Pd = paidOf(w);
      const late = R3.filter(L);
      const bad = late.filter((x) => !Pd(x));
      if (bad.length) return say(false, `${joinAnd(bad.map(P))}迟到了，却没交罚款。`);
      if (!late.length) return say(true, '这里没有人迟到，自然没有谁迟到了却没交罚款。');
      return say(true, `迟到的${joinAnd(late.map(P))}${late.length > 1 ? '都' : ''}交了罚款。`);
    },
    hints: ['原话只说迟到的人。没迟到的人交没交罚款，原话都不管。', '“没有谁迟到了却没交罚款”，就是迟到的人一个不落，都交了罚款。'],
  },
  // ---------- 第 5–8 关（2026-12-13 加）：id 按做出来的先后编，第几关看在 LEVELS 里的位置 ----------
  {
    id: 'L7', mode: 'build', name: '谁交了罚款', worlds: 64, atoms: LA, view: 'late',
    leanNote: 'x 代表班里的任何一个人；Late x 表示 x 迟到了，Paid x 表示 x 交了罚款。',
    countNote: '三个人各自迟没迟到、交没交罚款，一共 2⁶ = 64 种情况',
    scene: '小明、小红、小刚在一个班。班长记下了这周谁迟到了、谁交了罚款。',
    original: '只有迟到的人，才交了罚款。',
    ...LATE_PUZZLE,
    intent: all('x', 'person', imp(atom('Paid', 'x'), atom('Late', 'x'))),
    intentReason(w) {
      const L = lateOf(w);
      const Pd = paidOf(w);
      const paid = R3.filter(Pd);
      const bad = paid.filter((x) => !L(x));
      if (bad.length) return say(false, `${joinAnd(bad.map(P))}交了罚款，却没迟到。`);
      if (!paid.length) return say(true, '这里没有人交罚款，原话挑不出毛病。');
      return say(true, `交了罚款的${joinAnd(paid.map(P))}${paid.length > 1 ? '都' : ''}迟到了。`);
    },
    hints: ['迟到了却没交罚款，原话管不管？交了罚款却没迟到呢？', '“只有迟到的人才交了罚款”，就是说：交了罚款的人，都是迟到的人。'],
  },
  {
    id: 'L8', mode: 'build', name: '没用的钥匙', worlds: 512, atoms: KA, view: 'keys',
    leanNote: 'k 代表钥匙，d 代表门；Opens k d 表示钥匙 k 能打开门 d。',
    countNote: '三把钥匙各自能不能开三扇门，一共 2⁹ = 512 种情况',
    scene: '物业有 A、B、C 三把钥匙，楼里有 1、2、3 号三扇门。',
    original: '没有哪把钥匙，是一扇门都打不开的。',
    ...KEY_PUZZLE,
    intent: all('k', 'key', ex('d', 'door', atom('Opens', 'k', 'd'))),
    intentReason: (w) => reasonKeys('kd', 'all', 'ex', w),
    hints: ['把话正过来说：每把钥匙，至少能打开几扇门？', '先说钥匙，再说门。'],
    // 最容易犯的错（先说门）用“每扇门都有钥匙开，可钥匙 C 一扇都开不了”展示
    prefer: { 'dA+kE': 21 },
  },
  {
    id: 'L9', mode: 'build', name: '下雨天', worlds: 64, atoms: RA, view: 'rain',
    leanNote: 't 代表日子；Rain t 表示那天下了雨，Wet t 表示那天地上湿；¬ 表示“不”。',
    countNote: '三天各自下没下雨、地上湿不湿，一共 2⁶ = 64 种情况',
    scene: '我们记下了周一到周三，每天下没下雨、地上湿不湿。',
    original: '下雨的日子，地上都是湿的。',
    blocks: [
      { id: 'wetD', group: 'day', text: '地上湿的日子', topic: 'ground', c: true },
      { id: 'noRainD', group: 'day', text: '没下雨的日子', topic: 'rain', c: false },
      { id: 'dryD', group: 'day', text: '地上干的日子', topic: 'ground', c: false },
      { id: 'rainD', group: 'day', text: '下雨的日子', topic: 'rain', c: true },
      { id: 'rained', group: 'what', text: '都下了雨', topic: 'rain', v: true },
      { id: 'noRain', group: 'what', text: '都没下雨', topic: 'rain', v: false },
      { id: 'dry', group: 'what', text: '地上都是干的', topic: 'ground', v: false },
    ],
    slots: [{ id: 'day', accepts: ['day'], hint: '哪些日子' }, { id: 'what', accepts: ['what'], hint: '怎么样' }],
    valid: (c) => c.day.topic !== c.what.topic,
    invalidMsg: '要一块说下没下雨、一块说地上湿不湿，才能拼成一句话。',
    segments: () => [{ slot: 'day' }, '，', { slot: 'what' }, '。'],
    build(c) {
      const lit = (topic, v) => { const a = atom(topic === 'rain' ? 'Rain' : 'Wet', 't'); return v ? a : not(a); };
      return all('t', 'day', imp(lit(c.day.topic, c.day.c), lit(c.what.topic, c.what.v)));
    },
    intent: all('t', 'day', imp(atom('Rain', 't'), atom('Wet', 't'))),
    reason: (c, w) => reasonRainRule(c.day.topic, c.day.c, c.what.topic, c.what.v, w),
    intentReason: (w) => reasonRainRule('rain', true, 'ground', true, w, '原话'),
    describe: describeRain,
    hints: ['积木里没有“地上都是湿的”，得换个说法。下雨了地上就湿，那地上是干的，说明那天怎么样？', '从“地上干的日子”说起。'],
    // 倒过来说（地上湿的日子都下了雨 / 没下雨的日子地上都是干的）最容易错，用“周二没下雨，地上却湿了”展示
    prefer: { 'wetD+rained': 25, 'noRainD+dry': 25 },
    penalty: (w) => (R3.some(rainOf(w)) ? 0 : 100) + (R3.some(wetOf(w)) ? 0 : 50),
  },
  {
    id: 'L10', mode: 'build', name: '有来有往', worlds: 512, atoms: GA, view: 'gifts',
    leanNote: 'x、y、z 代表人；Gift x y 表示 x 给 y 送过礼物；x ≠ y 表示 x 和 y 不是同一个人。',
    countNote: '谁给谁送没送过礼物（也算上给自己买的），一共 2⁹ = 512 种情况',
    scene: '过年了，小明、小红、小刚互相送礼物。也有人顺手给自己买了一份，但给自己买的不算送礼。',
    original: '送出去的礼物，都有回礼。',
    blocks: [
      { id: 'gave', group: 'who', text: '每个送过别人礼物的人' },
      { id: 'all', group: 'who', text: '每个人' },
      { id: 'got', group: 'who', text: '每个收到过别人礼物的人' },
      { id: 'back', group: 'what', text: '都给送他礼物的人回了礼' },
      { id: 'gotW', group: 'what', text: '都收到过别人礼物' },
      { id: 'gaveW', group: 'what', text: '都送过别人礼物' },
    ],
    slots: [{ id: 'who', accepts: ['who'], hint: '谁' }, { id: 'what', accepts: ['what'], hint: '怎么样' }],
    segments: (c) => [{ slot: 'who' }, c.who && c.who.id === 'all' ? '' : '，', { slot: 'what' }, '。'],
    build(c) {
      const gift = (a, b) => atom('Gift', a, b);
      const pred = {
        back: all('z', 'person', imp(neq('z', 'y'), imp(gift('z', 'y'), gift('y', 'z')))),
        gaveW: ex('z', 'person', and(neq('z', 'y'), gift('y', 'z'))),
        gotW: ex('z', 'person', and(neq('z', 'y'), gift('z', 'y'))),
      }[c.what.id];
      if (c.who.id === 'all') return all('y', 'person', pred);
      const cond = c.who.id === 'got' ? ex('x', 'person', and(neq('x', 'y'), gift('x', 'y'))) : ex('x', 'person', and(neq('x', 'y'), gift('y', 'x')));
      return all('y', 'person', imp(cond, pred));
    },
    intent: all('y', 'person', all('x', 'person', imp(neq('x', 'y'), imp(atom('Gift', 'x', 'y'), atom('Gift', 'y', 'x'))))),
    reason(c, w) {
      const H = giftsOf(w);
      const sub = c.who.id;
      const what = c.what.id;
      if (sub === 'got' && what === 'gotW') return say(true, '这句话说了等于没说：收到过别人礼物的人，当然收到过别人礼物，怎么摆都成立。');
      if (sub === 'gave' && what === 'gaveW') return say(true, '这句话说了等于没说：送过别人礼物的人，当然送过别人礼物，怎么摆都成立。');
      const inS = { got: (y) => H.from(y).length > 0, gave: (y) => H.to(y).length > 0, all: () => true }[sub];
      const ok = { back: (y) => !H.owe(y).length, gaveW: (y) => H.to(y).length > 0, gotW: (y) => H.from(y).length > 0 }[what];
      const S = R3.filter(inS);
      const y = S.find((v) => !ok(v));
      if (y !== undefined) {
        if (what === 'back') {
          const x = H.owe(y)[0];
          const marks = [arrow(x, y, true), arrow(y, x, false)];
          if (sub === 'gave') return say(false, `${P(y)}送过别人礼物，也收到了${P(x)}的礼物，却没给${P(x)}回礼。`, giftMarks([arrow(y, H.to(y)[0], true), ...marks]));
          return say(false, `${P(y)}收到了${P(x)}的礼物，却没给${P(x)}回礼。`, giftMarks(marks));
        }
        if (what === 'gaveW') {
          const none = H.others(y).map((z) => arrow(y, z, false));
          if (sub === 'got') { const x = H.from(y)[0]; return say(false, `${P(y)}收到过${P(x)}的礼物，自己却没送过别人礼物。`, giftMarks([arrow(x, y, true), ...none])); }
          return H.G(y, y)
            ? say(false, `${P(y)}只给自己买过礼物，没送过别人。`, giftMarks([arrow(y, y, true), ...none]))
            : say(false, `${P(y)}没送过别人礼物。`, giftMarks(none));
        }
        const none = H.others(y).map((x) => arrow(x, y, false));
        if (sub === 'gave') { const z = H.to(y)[0]; return say(false, `${P(y)}送过${P(z)}礼物，自己却没收到过别人的礼物。`, giftMarks([arrow(y, z, true), ...none])); }
        return say(false, `${P(y)}没收到过别人的礼物。`, giftMarks(none));
      }
      if (!S.length) return say(true, `这里谁也没${sub === 'got' ? '收到过别人的礼物' : '送过别人礼物'}，所以这句话挑不出毛病。`);
      const who = sub === 'all' ? '三个人' : `${sub === 'got' ? '收到过别人礼物' : '送过别人礼物'}的${joinAnd(S.map(P))}`;
      const many = S.length > 1 ? '都' : '';
      if (what === 'gaveW') return say(true, `${who}${many}送过别人礼物。`, giftMarks(S.map((v) => arrow(v, H.to(v)[0], true))));
      if (what === 'gotW') return say(true, `${who}${many}收到过别人礼物。`, giftMarks(S.map((v) => arrow(H.from(v)[0], v, true))));
      const ps = H.pairs(S);
      if (sub === 'gave') {
        return ps.length
          ? say(true, `送过别人礼物的人，收到的礼物都回了礼：${pairText(ps)}。`, giftMarks(pairMarks(ps)))
          : say(true, `${who}${many}没收到过别人的礼物，不欠谁的回礼。`);
      }
      return ps.length
        ? say(true, `收到的礼物都回了礼：${pairText(ps)}。`, giftMarks(pairMarks(ps)))
        : say(true, '这里谁也没收到过别人的礼物，自然不欠谁的回礼。');
    },
    intentReason(w) {
      const H = giftsOf(w);
      const y = R3.find((v) => H.owe(v).length);
      if (y !== undefined) {
        const x = H.owe(y)[0];
        return say(false, `${P(x)}送给${P(y)}的礼物，没有回礼。`, giftMarks([arrow(x, y, true), arrow(y, x, false)]));
      }
      const ps = H.pairs();
      if (!ps.length) return say(true, '这里谁也没给别人送过礼物，原话挑不出毛病。');
      return say(true, `送出去的礼物都有回礼：${pairText(ps)}。`, giftMarks(pairMarks(ps)));
    },
    describe: describeGifts,
    hints: ['回礼，是收礼的人回送给送礼的人。收到别的什么人的礼物，不算回礼。', '小明送小红，小红送小刚，小刚送小明：每个人都送了礼、也收到了礼，可没有一份是回礼。'],
    // 最容易犯的错（收了礼的人也送过礼）用三个人转圈送礼展示
    prefer: { 'got+gaveW': 98, 'gave+gotW': 98 },
    penalty: (w) => (R3.some((x) => R3.some((y) => x !== y && has(w, GA, 'Gift', x, y))) ? 0 : 100),
  },
  {
    id: 'L5', mode: 'hunt', name: '挑错：钥匙', worlds: 512, atoms: KA, view: 'keys',
    leanNote: 'k 代表钥匙，d 代表门；Opens k d 表示钥匙 k 能打开门 d。',
    countNote: '三把钥匙各自能不能开三扇门，一共 2⁹ = 512 种情况',
    scene: '还是那三把钥匙和三扇门。',
    original: '每扇门都有钥匙能打开。',
    aiIntro: '这回换我来说。这句话的意思，我是这么理解的：',
    aiSays: '有一把钥匙，每一扇门它都能打开。',
    ai: ex('k', 'key', all('d', 'door', atom('Opens', 'k', 'd'))),
    intent: all('d', 'door', ex('k', 'key', atom('Opens', 'k', 'd'))),
    goal: '点格子摆出一种情况：原话成立，较真的说法却不成立。',
    intentReason: (w) => reasonKeys('dk', 'ex', 'all', w),
    aiReason: (w) => reasonKeys('kd', 'ex', 'all', w),
    describe: describeKeys,
    fixSays: '每一扇门，都有一把钥匙能打开它。',
    winText: () => '每扇门都有钥匙能开，原话成立；可没有一把钥匙能打开全部的门，较真的说法就不成立了。原话说的是“每扇门各有钥匙”，较真却理解成了“有一把钥匙开所有门”。',
    hints: ['先让每扇门都有钥匙能开。', '再想想：能不能每扇门都有钥匙开，但没有哪一把钥匙能把三扇门全打开？'],
  },
  {
    id: 'L6', mode: 'hunt', name: '挑错：下雨', worlds: 64, atoms: RA, view: 'rain',
    leanNote: 't 代表日子；Rain t 表示那天下了雨，Wet t 表示那天地上湿。',
    countNote: '三天各自下没下雨、地上湿不湿，一共 2⁶ = 64 种情况',
    scene: '我们记下了周一到周三，每天下没下雨、地上湿不湿。',
    original: '下雨的日子，地上都是湿的。',
    aiIntro: '这句也交给我。它的意思是：',
    aiSays: '地上湿的日子，都下过雨。',
    ai: all('t', 'day', imp(atom('Wet', 't'), atom('Rain', 't'))),
    intent: all('t', 'day', imp(atom('Rain', 't'), atom('Wet', 't'))),
    goal: '点按钮摆出三天的情况，让原话和较真的说法一个成立、一个不成立。',
    intentReason(w) {
      const R = rainOf(w);
      const W = wetOf(w);
      const rain = R3.filter(R);
      const bad = rain.filter((t) => !W(t));
      if (bad.length) return say(false, `${joinAnd(bad.map((t) => DAYS[t]))}下了雨，地上却是干的。`);
      if (!rain.length) return say(true, '这三天都没下雨，原话挑不出毛病。');
      return say(true, `下雨的${joinAnd(rain.map((t) => DAYS[t]))}，地上${rain.length > 1 ? '都' : ''}是湿的。`);
    },
    aiReason(w) {
      const R = rainOf(w);
      const W = wetOf(w);
      const wet = R3.filter(W);
      const bad = wet.filter((t) => !R(t));
      if (bad.length) return say(false, `${joinAnd(bad.map((t) => DAYS[t]))}地上是湿的，却没下雨。`);
      if (!wet.length) return say(true, '这三天地上都是干的，较真的说法挑不出毛病。');
      return say(true, `地上湿的${joinAnd(wet.map((t) => DAYS[t]))}${wet.length > 1 ? '都' : ''}下过雨。`);
    },
    describe(w) {
      const R = rainOf(w);
      const W = wetOf(w);
      return R3.map((t) => `${DAYS[t]}${R(t) ? '下雨' : '没下雨'}，地上${W(t) ? '湿' : '干'}`).join('；') + '。';
    },
    fixSays: '下雨的日子，地上都是湿的；但地上湿，不一定是下了雨。',
    winText(w, intentTrue) {
      const R = rainOf(w);
      const W = wetOf(w);
      if (intentTrue) {
        const t = R3.find((d) => W(d) && !R(d));
        return `${DAYS[t]}没下雨，地上却湿了（比如洒水车刚开过）。原话成立，较真的说法却不成立：它把“下雨，地就湿”说反了。`;
      }
      const t = R3.find((d) => R(d) && !W(d));
      return `${DAYS[t]}下了雨，地上却是干的。原话不成立，较真的说法却成立：它把“下雨，地就湿”说反了。`;
    },
    hints: ['地上湿了，一定是因为下雨吗？', '摆一天：没下雨，地上却是湿的。'],
  },
  // ---------- 第二章：第 11–20 关（2026-12-14 加） ----------
  {
    id: 'L11', mode: 'build', name: '不是每个人', worlds: 8, atoms: TA, view: 'trash',
    leanNote: 'x 代表宿舍里的任何一个人；Trash x 表示 x 倒过垃圾；¬ 表示“不”。',
    countNote: '三个人各自倒没倒过垃圾，一共 2×2×2 = 8 种情况',
    scene: '小明、小红、小刚住一间宿舍。',
    original: '不是每个人都倒过垃圾。',
    blocks: [
      { id: 'all', group: 'who', text: '每个人都', q: 'all' },
      { id: 'some', group: 'who', text: '有人', q: 'ex' },
      { id: 'none', group: 'who', text: '没有人', q: 'none' },
      { id: 'didnt', group: 'what', text: '没倒过垃圾' },
      { id: 'did', group: 'what', text: '倒过垃圾' },
    ],
    slots: [{ id: 'who', accepts: ['who'], hint: '谁' }, { id: 'what', accepts: ['what'], hint: '怎么样' }],
    segments: () => [{ slot: 'who' }, { slot: 'what' }, '。'],
    build(c) {
      const lit = trashLit(c.what.id === 'did')('x');
      if (c.who.q === 'all') return all('x', 'person', lit);
      if (c.who.q === 'ex') return ex('x', 'person', lit);
      return not(ex('x', 'person', lit));
    },
    intent: not(all('x', 'person', atom('Trash', 'x'))),
    reason(c, w) {
      const T = trashOf(w);
      const yes = c.what.id === 'did';
      const ok = (i) => (yes ? T(i) : !T(i));
      const pos = yes ? '倒过垃圾' : '没倒过垃圾';
      const neg = yes ? '没倒过垃圾' : '倒过垃圾';
      const good = R3.filter(ok);
      const bad = R3.filter((i) => !ok(i));
      const them = (list) => (list.length === 3 ? '三个人都' : `${joinAnd(list.map(P))}${list.length > 1 ? '都' : ''}`);
      if (c.who.q === 'all') return bad.length ? say(false, `${them(bad)}${neg}。`) : say(true, `三个人都${pos}。`);
      if (c.who.q === 'ex') return good.length ? say(true, `${P(good[0])}${pos}，有一个人就够了。`) : say(false, `三个人都${neg}。`);
      return good.length ? say(false, `${them(good)}${pos}。`) : say(true, `三个人都${neg}，确实没有人${pos}。`);
    },
    intentReason(w) {
      const no = R3.filter((i) => !trashOf(w)(i));
      if (!no.length) return say(false, '三个人都倒过垃圾。');
      if (no.length === 3) return say(true, '三个人都没倒过垃圾，当然不是每个人都倒过。');
      return say(true, `${joinAnd(no.map(P))}${no.length > 1 ? '都' : ''}没倒过垃圾，所以不是每个人都倒过。`);
    },
    describe: (w) => LEVELS.find((L) => L.id === 'L1').describe(w),
    hints: ['“不是每个人都倒过”，和“每个人都没倒过”一样吗？', '只要有一个人没倒过垃圾，就不是每个人都倒过了。'],
  },
  {
    id: 'L12', mode: 'build', name: '漏网之鱼', worlds: 64, atoms: LA, view: 'late',
    leanNote: 'x 代表班里的任何一个人；Late x 表示 x 迟到了，Paid x 表示 x 交了罚款；¬ 表示“不”。',
    countNote: '三个人各自迟没迟到、交没交罚款，一共 2⁶ = 64 种情况',
    scene: '小明、小红、小刚在一个班。班长记下了这周谁迟到了、谁交了罚款。',
    original: '迟到的人，并不是个个都交了罚款。',
    blocks: [
      { id: 'lateEx', group: 'who', text: '有个迟到的人', q: 'ex', late: true },
      { id: 'lateAll', group: 'who', text: '每个迟到的人', q: 'all', late: true },
      { id: 'some', group: 'who', text: '有人', q: 'ex', late: false },
      { id: 'all', group: 'who', text: '每个人', q: 'all', late: false },
      { id: 'paid', group: 'what', text: '交了罚款' },
      { id: 'unpaid', group: 'what', text: '没交罚款' },
    ],
    slots: [{ id: 'who', accepts: ['who'], hint: '谁' }, { id: 'what', accepts: ['what'], hint: '怎么样' }],
    segments: (c) => [{ slot: 'who' }, c.who && c.who.q === 'all' ? '都' : '', { slot: 'what' }, '。'],
    build(c) {
      const pred = c.what.id === 'paid' ? atom('Paid', 'x') : not(atom('Paid', 'x'));
      if (c.who.late) return c.who.q === 'all' ? all('x', 'person', imp(atom('Late', 'x'), pred)) : ex('x', 'person', and(atom('Late', 'x'), pred));
      return Q(c.who.q, 'x', 'person', pred);
    },
    intent: not(all('x', 'person', imp(atom('Late', 'x'), atom('Paid', 'x')))),
    reason(c, w) {
      const L = lateOf(w);
      const Pd = paidOf(w);
      const yes = c.what.id === 'paid';
      const ok = (x) => (yes ? Pd(x) : !Pd(x));
      const pw = yes ? '交了罚款' : '没交罚款';
      const nw = yes ? '没交罚款' : '交了罚款';
      const S = c.who.late ? R3.filter(L) : R3;
      if (c.who.q === 'all') {
        const x = S.find((i) => !ok(i));
        if (x !== undefined) return say(false, c.who.late ? `${P(x)}迟到了，却${nw}。` : `${P(x)}${nw}。`);
        if (!S.length) return say(true, '这里没有人迟到，所以这句话挑不出毛病。');
        return say(true, c.who.late ? `迟到的${joinAnd(S.map(P))}${S.length > 1 ? '都' : ''}${pw}。` : `三个人都${pw}。`);
      }
      const x = S.find(ok);
      if (x !== undefined) return say(true, c.who.late ? `${P(x)}迟到了，${yes ? '也交了罚款' : '没交罚款'}，有一个人就够了。` : `${P(x)}${pw}，有一个人就够了。`);
      if (!S.length) return say(false, '这里没有人迟到。');
      return say(false, c.who.late ? `迟到的${joinAnd(S.map(P))}${S.length > 1 ? '都' : ''}${nw}。` : `三个人都${nw}。`);
    },
    intentReason(w) {
      const late = R3.filter(lateOf(w));
      const bad = late.filter((x) => !paidOf(w)(x));
      if (bad.length) return say(true, `${joinAnd(bad.map(P))}迟到了，却没交罚款。`);
      if (!late.length) return say(false, '这里没有人迟到，也就说不上“迟到的人里有人没交罚款”。');
      return say(false, late.length > 1 ? `迟到的${joinAnd(late.map(P))}个个都交了罚款。` : `迟到的只有${P(late[0])}，他交了罚款。`);
    },
    describe: LATE_PUZZLE.describe,
    penalty: LATE_PUZZLE.penalty,
    hints: ['原话不是说迟到的人都没交，只是说没有个个都交。', '只要有一个迟到的人没交罚款，原话就成立了。'],
  },
  {
    id: 'L13', mode: 'hunt', name: '挑错：也有人', worlds: 64, atoms: LA, view: 'late',
    leanNote: 'x、y 代表班里的人；Late x 表示 x 迟到了，Paid x 表示 x 交了罚款。',
    countNote: '三个人各自迟没迟到、交没交罚款，一共 2⁶ = 64 种情况',
    scene: '还是那个班，班长记下了这周谁迟到了、谁交了罚款。',
    original: '有人迟到了，也有人交了罚款。',
    aiIntro: '这句我来说，意思就是：',
    aiSays: '有人迟到了，也交了罚款。',
    ai: ex('x', 'person', and(atom('Late', 'x'), atom('Paid', 'x'))),
    intent: and(ex('x', 'person', atom('Late', 'x')), ex('y', 'person', atom('Paid', 'y'))),
    goal: '点按钮摆出三个人的情况，让原话和较真的说法一个成立、一个不成立。',
    intentReason(w) {
      const late = R3.filter(lateOf(w));
      const paid = R3.filter(paidOf(w));
      if (!late.length && !paid.length) return say(false, '这里没有人迟到，也没有人交罚款。');
      if (!late.length) return say(false, '这里没有人迟到。');
      if (!paid.length) return say(false, '这里没有人交罚款。');
      const x = late[0];
      const y = paid.find((i) => i !== x);
      return say(true, y === undefined ? `${P(x)}迟到了，也交了罚款。` : `${P(x)}迟到了，${P(y)}交了罚款。`);
    },
    aiReason(w) {
      const late = R3.filter(lateOf(w));
      const x = late.find(paidOf(w));
      if (x !== undefined) return say(true, `${P(x)}迟到了，也交了罚款。`);
      if (!late.length) return say(false, '这里没有人迟到。');
      return say(false, `迟到的${joinAnd(late.map(P))}${late.length > 1 ? '都' : ''}没交罚款。`);
    },
    describe: LATE_PUZZLE.describe,
    fixSays: '有人迟到了，也有人交了罚款，但不一定是同一个人。',
    winText(w) {
      const late = R3.filter(lateOf(w));
      const paid = R3.filter(paidOf(w));
      return `${P(late[0])}迟到了，${P(paid[0])}交了罚款，原话成立；可迟到的人${late.length > 1 ? '都' : ''}没交罚款，较真的说法就不成立了。“有人迟到”和“有人交罚款”，说的可以是两个不同的人。`;
    },
    hints: ['迟到的人和交罚款的人，一定是同一个人吗？', '摆一个人迟到了、没交罚款，另一个人准时到了、却交了罚款。'],
  },
  {
    id: 'L14', mode: 'build', name: '不止一个', worlds: 8, atoms: TA, view: 'trash',
    leanNote: 'x、y、z 代表宿舍里的人；Trash x 表示 x 倒过垃圾；x ≠ y 表示 x 和 y 不是同一个人。',
    countNote: '三个人各自倒没倒过垃圾，一共 2×2×2 = 8 种情况',
    scene: '小明、小红、小刚住一间宿舍。',
    original: '倒过垃圾的，不止一个人。',
    blocks: [
      { id: 'only1', group: 'who', text: '只有一个人' },
      { id: 'exactly2', group: 'who', text: '正好两个人' },
      { id: 'atLeast2', group: 'who', text: '至少两个人' },
      { id: 'all', group: 'who', text: '每个人都' },
      { id: 'did', group: 'what', text: '倒过垃圾' },
      { id: 'didnt', group: 'what', text: '没倒过垃圾' },
    ],
    slots: [{ id: 'who', accepts: ['who'], hint: '几个人' }, { id: 'what', accepts: ['what'], hint: '怎么样' }],
    segments: () => [{ slot: 'who' }, { slot: 'what' }, '。'],
    build(c) {
      const lit = trashLit(c.what.id === 'did');
      return { atLeast2, exactly2, only1: exactly1, all: (f) => all('x', 'person', f('x')) }[c.who.id](lit);
    },
    intent: atLeast2(trashLit(true)),
    reason: (c, w) => reasonCount(c.who.id, c.what.id === 'did', w),
    intentReason(w) {
      const { n, text } = trashCount(w, true);
      return say(n >= 2, n ? `${text}，${n >= 2 ? '不止一个人' : '只有一个人'}。` : `${text}。`);
    },
    describe: (w) => LEVELS.find((L) => L.id === 'L1').describe(w),
    hints: ['“不止一个”，可以是三个吗？', '三个人都倒过，也算“不止一个”。'],
    // 最容易犯的错（正好两个人）用“三个人都倒过”展示
    prefer: { 'exactly2+did': 7 },
  },
  {
    id: 'L15', mode: 'hunt', name: '挑错：最多一个', worlds: 8, atoms: TA, view: 'trash',
    leanNote: 'x、y 代表宿舍里的人；Trash x 表示 x 倒过垃圾；x ≠ y 表示 x 和 y 不是同一个人。',
    countNote: '三个人各自倒没倒过垃圾，一共 2×2×2 = 8 种情况',
    scene: '还是那间宿舍。',
    original: '没倒过垃圾的，最多一个人。',
    aiIntro: '这句简单，意思就是：',
    aiSays: '正好有一个人没倒过垃圾。',
    ai: exactly1(trashLit(false)),
    intent: atMost1(trashLit(false)),
    goal: '点按钮摆出三个人的情况，让原话和较真的说法一个成立、一个不成立。',
    intentReason(w) {
      const { n, text } = trashCount(w, false);
      if (n === 0) return say(true, `${text}，没倒过的一个都没有，没超过一个。`);
      if (n === 1) return say(true, `${text}，没倒过的只有一个人。`);
      return say(false, `${text}，没倒过的有${NUM[n]}个人，超过一个了。`);
    },
    aiReason(w) {
      const { n, text } = trashCount(w, false);
      if (n === 1) return say(true, `${text}，没倒过的正好一个人。`);
      if (n === 0) return say(false, `${text}，没倒过的一个都没有，不是正好一个。`);
      return say(false, `${text}，没倒过的有${NUM[n]}个人，不是正好一个。`);
    },
    describe: (w) => LEVELS.find((L) => L.id === 'L1').describe(w),
    fixSays: '没倒过垃圾的，要么一个都没有，要么只有一个人。',
    winText: () => '三个人都倒过垃圾，没倒过的一个都没有。原话成立：“最多一个”也包括一个都没有；较真的说法却不成立：它把“最多一个”当成了“正好一个”。',
    // 没抓到时多说一句引导（结果面板里，接在“两句话都……看不出区别”后面）。it、at：这种情况下原话、较真的说法成不成立（Lean 算的）。
    // 2026-12-19 的试玩里，三个人有两个先交了“三个人都没倒过”：较真的说法不成立了，可原话也不成立
    nudge: (w, it) => (it ? '“最多一个”除了正好一个，还包括哪种情况？' : '没倒过的超过一个，原话也不成立了。要抓到较真，得让原话成立、较真的说法不成立。'),
    hints: ['“最多一个”，能不能是零个？', '摆三个人都倒过垃圾。'],
  },
  {
    id: 'L16', mode: 'hunt', name: '挑错：正好一扇', worlds: 512, atoms: KA, view: 'keys',
    leanNote: 'k 代表钥匙，d、e 代表门；Opens k d 表示钥匙 k 能打开门 d；¬ 表示“不”。',
    countNote: '三把钥匙各自能不能开三扇门，一共 2⁹ = 512 种情况',
    scene: '还是那三把钥匙和三扇门。',
    original: '每把钥匙，都正好能开一扇门。',
    aiIntro: '我来说：',
    aiSays: '每把钥匙，都至少能开一扇门。',
    ai: all('k', 'key', ex('d', 'door', atom('Opens', 'k', 'd'))),
    intent: all('k', 'key', ex('d', 'door', and(atom('Opens', 'k', 'd'), all('e', 'door', imp(neq('e', 'd'), not(atom('Opens', 'k', 'e'))))))),
    goal: '点格子摆出一种情况，让原话和较真的说法一个成立、一个不成立。',
    intentReason(w) {
      const k = R3.find((x) => doorsOf(w, x).length !== 1);
      if (k === undefined) {
        const ds = R3.map((x) => doorsOf(w, x)[0]);
        return say(true, R3.map((x) => `${keyName(x)} 只开 ${doorName(ds[x])}`).join('，') + '。', keyMarks(R3.map((x) => cell(x, ds[x], true))));
      }
      const ds = doorsOf(w, k);
      if (!ds.length) return say(false, `${keyName(k)} 一扇门都打不开。`, keyMarks(R3.map((d) => cell(k, d, false))));
      return say(false, `${keyName(k)} 能开 ${ds.map((d) => DOORS[d]).join('、')} 号门，不止一扇。`, keyMarks(ds.map((d) => cell(k, d, true))));
    },
    aiReason: (w) => reasonKeys('kd', 'all', 'ex', w),
    describe: describeKeys,
    fixSays: '每把钥匙都能开一扇门，而且只能开这一扇。',
    winText(w) {
      const k = R3.find((x) => doorsOf(w, x).length > 1);
      return `${keyName(k)} 能开 ${doorsOf(w, k).map((d) => DOORS[d]).join('、')} 号门，不止一扇，原话不成立；可每把钥匙都至少能开一扇门，较真的说法成立。它把“正好一扇”说成了“至少一扇”。`;
    },
    hints: ['“正好一扇”和“至少一扇”，差在哪儿？', '先让每把钥匙都能开一扇门，再让其中一把多开一扇。'],
  },
  {
    id: 'L17', mode: 'build', name: '打不开的门', worlds: 512, atoms: KA, view: 'keys',
    leanNote: 'k 代表钥匙，d 代表门；Opens k d 表示钥匙 k 能打开门 d；¬ 表示“不”。',
    countNote: '三把钥匙各自能不能开三扇门，一共 2⁹ = 512 种情况',
    scene: '物业有 A、B、C 三把钥匙，楼里有 1、2、3 号三扇门。',
    original: '不是每扇门，都有钥匙能打开。',
    blocks: [
      ...KEY_PUZZLE.blocks,
      { id: 'cannot', group: 'verb', text: '打不开', open: false },
      { id: 'can', group: 'verb', text: '能打开', open: true },
    ],
    slots: [
      { id: 'a', accepts: ['key', 'door'], hint: '先说' },
      { id: 'b', accepts: ['key', 'door'], hint: '再说' },
      { id: 'c', accepts: ['verb'], hint: '开不开' },
    ],
    valid: (c) => c.a.group !== c.b.group,
    invalidMsg: '要一块说钥匙、一块说门，才能拼成一句话。',
    segments(c) {
      const a = c.a;
      const b = c.b;
      const ok = a && b && a.group !== b.group;
      const mid = ok && a.q === 'all' && b.q === 'ex' ? '，都' : '，';
      let pre = '';
      let post = '';
      if (ok) {
        if (a.group === 'key') pre = b.q === 'all' ? '它都' : '它';
        else { pre = b.q === 'all' ? '都' : ''; post = '它'; }
      }
      return [{ slot: 'a' }, mid, { slot: 'b' }, pre, { slot: 'c' }, post, '。'];
    },
    build(c) {
      const body = c.c.open ? atom('Opens', 'k', 'd') : not(atom('Opens', 'k', 'd'));
      return c.a.group === 'key'
        ? Q(c.a.q, 'k', 'key', Q(c.b.q, 'd', 'door', body))
        : Q(c.a.q, 'd', 'door', Q(c.b.q, 'k', 'key', body));
    },
    intent: not(all('d', 'door', ex('k', 'key', atom('Opens', 'k', 'd')))),
    reason(c, w) {
      const keyFirst = c.a.group === 'key';
      const kb = keyFirst ? c.a : c.b;
      const db = keyFirst ? c.b : c.a;
      return (c.c.open ? reasonKeys : reasonKeysNeg)(keyFirst ? 'kd' : 'dk', kb.q, db.q, w);
    },
    // 原话成立 = “每扇门都有钥匙能开”不成立：解释照搬那句话的，只把成立不成立反过来
    intentReason(w) {
      const r = reasonKeys('dk', 'ex', 'all', w);
      return [!r[0], ...r.slice(1)];
    },
    describe: describeKeys,
    hints: ['“不是每扇门都有钥匙能开”，就是说：有一扇门怎么样？', '先说门，再说钥匙，最后放“打不开”。'],
    // 两种最容易犯的错（每扇门都有钥匙打不开 / 每把钥匙都有门打不开）都用“三把钥匙各开一扇门”展示
    prefer: { 'dA+kE+cannot': 273, 'kA+dE+cannot': 273 },
  },
  {
    id: 'L18', mode: 'hunt', name: '挑错：收礼物', worlds: 512, atoms: GA, view: 'gifts',
    leanNote: 'x、y 代表人；Gift x y 表示 x 给 y 送过礼物；x ≠ y 表示 x 和 y 不是同一个人。',
    countNote: '谁给谁送没送过礼物（也算上给自己买的），一共 2⁹ = 512 种情况',
    scene: '过年了，小明、小红、小刚互相送礼物。给自己买的不算送礼。',
    original: '每个人都收到过别人送的礼物。',
    aiIntro: '这句我会，意思是：',
    aiSays: '每个人都给别人送过礼物。',
    ai: all('x', 'person', ex('y', 'person', and(neq('y', 'x'), atom('Gift', 'x', 'y')))),
    intent: all('y', 'person', ex('x', 'person', and(neq('x', 'y'), atom('Gift', 'x', 'y')))),
    goal: '点格子摆出谁给谁送过礼物，让原话和较真的说法一个成立、一个不成立。',
    intentReason(w) {
      const H = giftsOf(w);
      const y = R3.find((v) => !H.from(v).length);
      if (y === undefined) {
        return say(true, `每个人都收到过别人送的礼物：${R3.map((v) => `${P(v)}收到过${P(H.from(v)[0])}的`).join('，')}。`, giftMarks(R3.map((v) => arrow(H.from(v)[0], v, true))));
      }
      const none = H.others(y).map((x) => arrow(x, y, false));
      return H.G(y, y)
        ? say(false, `${P(y)}只有自己给自己买的礼物，没收到过别人送的。`, giftMarks([arrow(y, y, true), ...none]))
        : say(false, `${P(y)}没收到过别人送的礼物。`, giftMarks(none));
    },
    aiReason: (w) => LEVELS.find((L) => L.id === 'L3').intentReason(w),
    describe: describeGifts,
    fixSays: '每个人，都有别人给他送过礼物。',
    winText(w, intentTrue) {
      const H = giftsOf(w);
      if (intentTrue) {
        const x = R3.find((v) => !H.to(v).length);
        return `每个人都收到过别人送的礼物，原话成立；可${P(x)}没给别人送过礼物，较真的说法就不成立了。收到礼物和送出礼物，是两回事。`;
      }
      const y = R3.find((v) => !H.from(v).length);
      return `每个人都给别人送过礼物，较真的说法成立；可${P(y)}没收到过别人送的礼物，原话就不成立了。收到礼物和送出礼物，是两回事。`;
    },
    hints: ['收到礼物和送出礼物，是一回事吗？', '让一个人只收礼、不送礼：比如小明和小红互相送，小明再送小刚一份。'],
  },
  {
    id: 'L19', mode: 'build', name: '同一个人', worlds: 512, atoms: GA, view: 'gifts',
    leanNote: 'x、y 代表人；Gift y x 表示 y 给 x 送过礼物；y ≠ x 表示 y 和 x 不是同一个人。',
    countNote: '谁给谁送没送过礼物（也算上给自己买的），一共 2⁹ = 512 种情况',
    scene: '过年了，小明、小红、小刚互相送礼物。给自己买的不算送礼。',
    original: '大家都给同一个人送过礼物。',
    blocks: [
      { id: 'every', group: 'who', text: '每个人', q: 'all' },
      { id: 'one', group: 'who', text: '有一个人', q: 'ex' },
      { id: 'fromSome', group: 'what', text: '收到过别人的礼物' },
      { id: 'toAll', group: 'what', text: '给其他每个人送过礼物' },
      { id: 'toSome', group: 'what', text: '给别人送过礼物' },
      { id: 'fromAll', group: 'what', text: '收到过其他每个人的礼物' },
    ],
    slots: [{ id: 'who', accepts: ['who'], hint: '谁' }, { id: 'what', accepts: ['what'], hint: '怎么样' }],
    segments: (c) => [{ slot: 'who' }, c.who && c.who.q === 'all' ? '都' : '', { slot: 'what' }, '。'],
    build(c) {
      const gift = (a, b) => atom('Gift', a, b);
      const pred = {
        fromAll: all('y', 'person', imp(neq('y', 'x'), gift('y', 'x'))),
        fromSome: ex('y', 'person', and(neq('y', 'x'), gift('y', 'x'))),
        toAll: all('y', 'person', imp(neq('y', 'x'), gift('x', 'y'))),
        toSome: ex('y', 'person', and(neq('y', 'x'), gift('x', 'y'))),
      }[c.what.id];
      return Q(c.who.q, 'x', 'person', pred);
    },
    intent: ex('x', 'person', all('y', 'person', imp(neq('y', 'x'), atom('Gift', 'y', 'x')))),
    reason(c, w) {
      const H = giftsOf(w);
      const what = c.what.id;
      const incoming = what === 'fromAll' || what === 'fromSome';
      const every = what === 'fromAll' || what === 'toAll';
      // a 送给 b 的箭头：说收礼时箭头指向 x，说送礼时箭头从 x 出发
      const edge = (x, y, gave) => (incoming ? arrow(y, x, gave) : arrow(x, y, gave));
      const has1 = (x, y) => (incoming ? H.G(y, x) : H.G(x, y));
      const ok = (x) => (every ? H.others(x).every((y) => has1(x, y)) : H.others(x).some((y) => has1(x, y)));
      const verbAll = incoming ? '收到过另外两个人的礼物' : '给另外两个人都送过礼物';
      const verbSome = (x, y) => (incoming ? `收到过${P(y)}的礼物` : `给${P(y)}送过礼物`);
      if (c.who.q === 'ex') {
        const x = R3.find(ok);
        if (x !== undefined) {
          if (every) return say(true, `${P(x)}${verbAll}，有一个人这样就够了。`, giftMarks(H.others(x).map((y) => edge(x, y, true))));
          const y = H.others(x).find((z) => has1(x, z));
          return say(true, `${P(x)}${verbSome(x, y)}，有一个人就够了。`, giftMarks([edge(x, y, true)]));
        }
        if (every) return say(false, `没有谁${verbAll}。`, giftMarks(R3.map((x) => edge(x, H.others(x).find((z) => !has1(x, z)), false))));
        return say(false, incoming ? '谁也没收到过别人的礼物。' : '谁也没给别人送过礼物。');
      }
      const x = R3.find((v) => !ok(v));
      if (x === undefined) {
        if (every) return say(true, `每个人都${verbAll}。`, giftMarks(R3.flatMap((v) => H.others(v).map((y) => edge(v, y, true)))));
        return say(true, `每个人都${incoming ? '收到过别人的礼物' : '给别人送过礼物'}。`, giftMarks(R3.map((v) => edge(v, H.others(v).find((z) => has1(v, z)), true))));
      }
      if (every) {
        const y = H.others(x).find((z) => !has1(x, z));
        return say(false, incoming ? `${P(x)}没收到过${P(y)}的礼物。` : `${P(x)}没给${P(y)}送过礼物。`, giftMarks([edge(x, y, false)]));
      }
      return say(false, incoming ? `${P(x)}没收到过别人的礼物。` : `${P(x)}没给别人送过礼物。`, giftMarks(H.others(x).map((y) => edge(x, y, false))));
    },
    intentReason(w) {
      const H = giftsOf(w);
      const x = R3.find((v) => H.others(v).every((y) => H.G(y, v)));
      if (x !== undefined) return say(true, `${joinAnd(H.others(x).map(P))}都给${P(x)}送过礼物。`, giftMarks(H.others(x).map((y) => arrow(y, x, true))));
      return say(false, '没有谁收到过另外两个人的礼物。', giftMarks(R3.map((v) => arrow(H.others(v).find((y) => !H.G(y, v)), v, false))));
    },
    describe: describeGifts,
    hints: ['“同一个人”：是有一个人，收到了大家的礼物。', '从收礼物的那个人说起。'],
    // 最容易犯的错（每个人都送过、每个人都收到过）用三个人转圈送礼展示
    prefer: { 'every+toSome': 98, 'every+fromSome': 98 },
  },
  {
    id: 'L20', mode: 'hunt', name: '挑错：正好对上', worlds: 64, atoms: RA, view: 'rain',
    leanNote: 't 代表日子；Rain t 表示那天下了雨，Wet t 表示那天地上湿。',
    countNote: '三天各自下没下雨、地上湿不湿，一共 2⁶ = 64 种情况',
    scene: '还是周一到周三，每天下没下雨、地上湿不湿。',
    original: '下雨的日子，正好就是地上湿的日子。',
    aiIntro: '这句和以前那句差不多，意思是：',
    aiSays: '地上湿的日子，都下过雨。',
    ai: all('t', 'day', imp(atom('Wet', 't'), atom('Rain', 't'))),
    intent: all('t', 'day', and(imp(atom('Rain', 't'), atom('Wet', 't')), imp(atom('Wet', 't'), atom('Rain', 't')))),
    goal: '点按钮摆出三天的情况，让原话和较真的说法一个成立、一个不成立。',
    intentReason(w) {
      const R = rainOf(w);
      const W = wetOf(w);
      const bad = R3.find((t) => R(t) !== W(t));
      if (bad !== undefined) return say(false, R(bad) ? `${DAYS[bad]}下了雨，地上却是干的。` : `${DAYS[bad]}没下雨，地上却是湿的。`);
      const rain = R3.filter(R);
      const dry = R3.filter((t) => !R(t));
      if (!dry.length) return say(true, '三天都下了雨，地上也都是湿的。');
      if (!rain.length) return say(true, '三天都没下雨，地上也都是干的。');
      const days = (list) => joinAnd(list.map((t) => DAYS[t]));
      return say(true, `下雨的${days(rain)}地上${rain.length > 1 ? '都' : ''}是湿的，没下雨的${days(dry)}地上${dry.length > 1 ? '都' : ''}是干的。`);
    },
    aiReason: (w) => reasonRainRule('ground', true, 'rain', true, w, '较真的说法'),
    describe: describeRain,
    fixSays: '下雨的日子地上都是湿的，地上湿的日子也都下过雨。',
    winText(w) {
      const t = R3.find((d) => rainOf(w)(d) && !wetOf(w)(d));
      return `${DAYS[t]}下了雨，地上却是干的（比如雨很小，一会儿就干了），原话不成立；可地上湿的日子都下过雨，较真的说法成立。原话要两边正好对上，较真只说了一半。`;
    },
    // 没抓到时多说一句引导（见第 15 关）。2026-12-19 的试玩里，有人摆的是“地上湿、没下雨”：这正是较真说到的那一半，两句一起不成立
    nudge: (w, it, at) => (at ? '三天都对得上，所以两句话都成立。摆一天对不上的试试。' : '地上湿却没下雨，较真的说法也不认（它说了“地上湿的日子，都下过雨”）。试试它没说到的那一半。'),
    hints: ['“正好就是”，要两边完全对上。较真只说了哪一半？', '摆一天：下了雨，地上却是干的。'],
  },
];
