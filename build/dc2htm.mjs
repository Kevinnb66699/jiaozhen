// 把 Claude Design 的 .dc.html 设计稿转成一个渲染函数，网页里用 Preact + htm 画出来。
// 设计稿的模板语法只有这几样，全部照搬：
//   {{ a.b }}                         取值（a 是循环变量时取它，否则取界面逻辑 vals() 返回的 v.a）
//   <sc-if value="{{ x }}">…</sc-if>  x 为真才画
//   <sc-for list="{{ xs }}" as="x">…</sc-for>  对 xs 的每一项画一遍
//   onClick / onPointerDown / onChange="{{ f }}"  事件（输入框的 onChange 换成 onInput，每打一个字都记下）
// 碰到不认识的写法就报错停下，免得悄悄画错。
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

// 模板字符串里的静态文字要转义：反斜杠、反引号、${
const esc = (s) => s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');

function expr(raw, scope) {
  const e = raw.trim();
  if (/^(true|false|null|-?\d+(\.\d+)?)$/.test(e)) return e;
  if (!/^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*$/.test(e)) throw new Error(`设计稿里有不认识的表达式：{{ ${e} }}`);
  const [head, ...rest] = e.split('.');
  const base = scope.includes(head) ? head : `v.${head}`;
  return [base, ...rest].join('?.');
}

// 一段文字里的 {{ }} 换成 ${…}，其余转义
function interp(s, scope) {
  let out = '';
  let i = 0;
  for (const m of s.matchAll(/\{\{([\s\S]*?)\}\}/g)) {
    out += esc(s.slice(i, m.index)) + '${' + expr(m[1], scope) + '}';
    i = m.index + m[0].length;
  }
  return out + esc(s.slice(i));
}

// 一个标签：属性逐个处理
function tag(name, attrs, selfClose, scope) {
  const parts = [];
  for (const m of attrs.matchAll(/([^\s=]+)(?:="([^"]*)")?/g)) {
    let [, key, val] = m;
    if (/^hint-placeholder/.test(key)) continue;
    if (key === 'onChange' && (name === 'input' || name === 'textarea')) key = 'onInput';
    if (val === undefined) { parts.push(key); continue; }
    const only = val.match(/^\s*\{\{([\s\S]*?)\}\}\s*$/);
    if (only) parts.push(`${key}=\${${expr(only[1], scope)}}`);
    else parts.push(`${key}="${interp(val, scope)}"`);
  }
  const close = selfClose || VOID.has(name.toLowerCase()) ? ' /' : '';
  return `<${name}${parts.length ? ' ' + parts.join(' ') : ''}${close}>`;
}

// 普通 HTML 片段（不含 sc-if / sc-for）
function raw(s, scope) {
  let out = '';
  let i = 0;
  const text = (t) => {
    if (/[<>]/.test(t.replace(/\{\{[\s\S]*?\}\}/g, ''))) throw new Error('设计稿里有没认出来的标签：' + t.slice(0, 80));
    return interp(t, scope);
  };
  for (const m of s.matchAll(/<(\/?)([a-zA-Z][\w:-]*)((?:\s+[^\s=>]+(?:="[^"]*")?)*)\s*(\/?)>/g)) {
    out += text(s.slice(i, m.index));
    const [, slash, name, attrs, selfClose] = m;
    out += slash ? `</${name}>` : tag(name, attrs, !!selfClose, scope);
    i = m.index + m[0].length;
  }
  return out + text(s.slice(i));
}

// 把 sc-if / sc-for 搭成一棵树
function parse(s) {
  const root = { kids: [] };
  const stack = [root];
  let i = 0;
  const re = /<sc-(if|for)((?:\s+[^\s=>]+(?:="[^"]*")?)*)\s*>|<\/sc-(if|for)>/g;
  for (const m of s.matchAll(re)) {
    const top = stack[stack.length - 1];
    if (m.index > i) top.kids.push({ t: 'raw', s: s.slice(i, m.index) });
    i = m.index + m[0].length;
    if (m[3]) {
      const node = stack.pop();
      if (!node || node.t !== m[3]) throw new Error(`设计稿里 </sc-${m[3]}> 没有配对`);
      continue;
    }
    const a = Object.fromEntries([...m[2].matchAll(/([^\s=]+)="([^"]*)"/g)].map((x) => [x[1], x[2]]));
    const node = m[1] === 'if' ? { t: 'if', cond: a.value, kids: [] } : { t: 'for', list: a.list, as: a.as, kids: [] };
    if ((node.t === 'if' && !node.cond) || (node.t === 'for' && (!node.list || !/^[A-Za-z_$][\w$]*$/.test(node.as || '')))) {
      throw new Error('设计稿里有缺少参数的 sc-' + node.t);
    }
    top.kids.push(node);
    stack.push(node);
  }
  if (stack.length !== 1) throw new Error('设计稿里有没关上的 sc-if 或 sc-for');
  if (i < s.length) root.kids.push({ t: 'raw', s: s.slice(i) });
  return root;
}

const bare = (s) => s.replace(/^\s*\{\{([\s\S]*?)\}\}\s*$/, '$1');
function gen(node, scope) {
  return node.kids.map((k) => {
    if (k.t === 'raw') return raw(k.s, scope);
    if (k.t === 'if') return '${' + expr(bare(k.cond), scope) + ' ? html`' + gen(k, scope) + '` : null}';
    return '${(' + expr(bare(k.list), scope) + ' || []).map((' + k.as + ') => html`' + gen(k, [...scope, k.as]) + '`)}';
  }).join('');
}

// 返回 { css, props, view }：view 是一段函数源码 function (v, html) { return html`…`; }
export function convertDc(src) {
  const helmet = src.match(/<helmet>\s*<style>([\s\S]*?)<\/style>\s*<\/helmet>/);
  if (!helmet) throw new Error('设计稿里找不到 <helmet><style>');
  const start = src.indexOf('</helmet>') + '</helmet>'.length;
  const end = src.lastIndexOf('</x-dc>');
  if (end < start) throw new Error('设计稿里找不到 </x-dc>');
  const body = src.slice(start, end).replace(/<!--[\s\S]*?-->/g, '').trim();
  if (/&[a-zA-Z#][\w#]*;/.test(body)) throw new Error('设计稿里有 HTML 实体（&…;），htm 不会转换，请改成字符本身');
  const props = src.match(/data-props='([^']*)'/);
  const view = 'function (v, html) {\n  return html`' + gen(parse(body), []) + '`;\n}';
  return { css: helmet[1].trim(), props: props ? JSON.parse(props[1]) : {}, view };
}
