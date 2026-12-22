// 从 src/levels.mjs 和 lean/verdicts.json 生成“全部关卡内容”的 Markdown，给界面设计用。
// 所有句子、反例情况和原因都直接取自关卡定义和 Lean 的判定，不手抄。
// 用法：node build/content-md.mjs [verdicts.json] [输出文件]
import fs from 'node:fs';
import { LEVELS, GROUP_NAMES, placementsOf, choiceOf, keyOf, sentenceText } from '../src/levels.mjs';
import { makeEngine } from '../src/engine.mjs';

const vPath = process.argv[2] || 'lean/verdicts.json';
const out = process.argv[3] || 'design/关卡内容.md';
const V = JSON.parse(fs.readFileSync(vPath, 'utf8'));

const KIND = { loose: '太松', strict: '太严' };
const T = makeEngine(V).text;
const mark = (ok) => (ok ? `✓ ${T.yes}` : `✗ ${T.no}`);
const lines = [];
const P = (s = '') => lines.push(s);

const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const cn = (n) => (n < 10 ? CN[n] : n < 20 ? '十' + (n % 10 ? CN[n % 10] : '') : n < 100 ? CN[Math.floor(n / 10)] + '十' + (n % 10 ? CN[n % 10] : '') : String(n));
const NUM = cn(LEVELS.length);
const nBuild = LEVELS.filter((L) => L.mode === 'build').length;
P(`# 《较真》${NUM}关完整内容`);
P();
P(`请用选定的风格，把下面${NUM}关都做进原型，界面和交互跟第 2 关一样。所有文字照抄，不要改写或加长。`);
P();
P('> 这份内容由程序从关卡定义和 Lean 的判定结果直接生成。每个“全部拼法和结果”里的结果和反例情况，都经过 Lean 检查。');
P();
P('## 通用文字');
P();
P(`- 关卡标签：说准它关是“第 N 关 · 说准它”，挑错关是“第 N 关 · 挑错”（${nBuild} 关说准它，${LEVELS.length - nBuild} 关挑错，顺序见下面各关的标题）。`);
P(`- 用词约定：一句话在某种情况下是不是真的，一律说“${T.yes}”或“${T.no}”；“对”和“错”只用来说玩家的答案。`);
P(`- 说准它的任务说明：${T.buildTask}`);
P(`- 太松的标题：较真：${T.loose.title}　总结：${T.loose.summary}`);
P(`- 太严的标题：较真：${T.strict.title}　总结：${T.strict.summary}`);
P('- 反驳面板里两行对比的开头：“原话”和“你的句子”（挑错关是“原话”和“较真的说法”）。');
P(`- 两行对比里的标签：“✓ ${T.yes}”和“✗ ${T.no}”，后面跟一句原因。`);
P(`- 通过：${T.pass.title}　${T.pass.explain.replace('{情况数}', '{这一关的情况数}')}`);
P(`- 挑错没抓到：${T.huntMiss}${T.huntMissSummary.replace('{成立或不成立}', `${T.yes}（或者都${T.no}）`)}`);
P('- 挑错抓到了：抓到了！　{这一关的解释}　正确的说法应该是：{这一关的正确说法}');
P();

LEVELS.forEach((L, i) => {
  const n = i + 1;
  const v = V.levels[L.id];
  P(`## 第 ${n} 关 · ${L.mode === 'build' ? '说准它' : '挑错'} · ${L.name.replace(/^挑错：/, '')}`);
  P();
  P(`- 场景：${L.scene}`);
  P(`- 原话：${L.original}`);
  P(`- 情况一共有多少种：${L.countNote}。`);
  if (L.mode === 'build') {
    const groups = [...new Set(L.blocks.map((b) => b.group))];
    P(`- 积木（${groups.map((g) => GROUP_NAMES[g]).join('、')}，不同种类用不同颜色）：`);
    groups.forEach((g) => P(`  - ${GROUP_NAMES[g]}：${L.blocks.filter((b) => b.group === g).map((b) => `“${b.text}”`).join('、')}`));
    const empty = sentenceText(L, Object.fromEntries(L.slots.map((s) => [s.id, null])));
    const hints = L.slots.map((s) => `［${s.hint}］`);
    let k = 0;
    P(`- 句子的样子：${empty.replace(/＿＿/g, () => hints[k++])}（空格里的小字是提示；句子里的连接字会随放进去的积木变化，见下面每一句）`);
    if (L.slots.some((s) => s.accepts.length > 1)) {
      P(`- 两个空格都能放任何一种积木。${L.invalidMsg ? `拼不成一句话时，句子下方显示：“${L.invalidMsg}”，“检查”按钮保持灰色。` : ''}`);
    } else if (L.invalidMsg) {
      P(`- 有的两块积木放在一起拼不成一句话，这时句子下方显示：“${L.invalidMsg}”，“检查”按钮保持灰色。`);
    }
    P('- 全部拼法和结果：');
    for (const ids of placementsOf(L)) {
      const c = choiceOf(L, ids);
      const s = sentenceText(L, c);
      const r = v.combos[keyOf(ids)];
      if (r.eq) { P(`  - “${s}”　→ 通过 ✓`); continue; }
      const [iv, it] = L.intentReason(r.w);
      const [sv, st] = L.reason(c, r.w);
      P(`  - “${s}”　→ ${KIND[r.kind]}`);
      P(`    - 较真摆出的情况：${L.describe(r.w)}`);
      P(`    - 原话：${mark(iv)}。${it}`);
      P(`    - 你的句子：${mark(sv)}。${st}`);
    }
  } else {
    P(`- 较真说：${L.aiIntro}“${L.aiSays}”`);
    P(`- 目标：${L.goal}`);
    // 第 9、10 关的例子是早先挑好的；其余各关自动挑：没抓到的取两句都不成立、都成立各一种，抓到了的每个方向各取事实最少的一种
    const popcount = (w) => { let c = 0; for (let x = w; x; x >>= 1) c += x & 1; return c; };
    const fewest = (list) => list.reduce((b, w) => (b === undefined || popcount(w) < popcount(b) ? w : b), undefined);
    const ws = [...Array(L.worlds).keys()];
    const same = (t) => fewest(ws.filter((w) => v.intentTbl[w] === v.aiTbl[w] && v.intentTbl[w] === t));
    const diff = (t) => fewest(ws.filter((w) => v.intentTbl[w] !== v.aiTbl[w] && v.intentTbl[w] === t));
    const samples = { L5: { fail: [7, 0], win: [273] }, L6: { fail: [0, 17], win: [8, 1] } }[L.id]
      || { fail: [same('0'), same('1')].filter((w) => w !== undefined), win: [diff('1'), diff('0')].filter((w) => w !== undefined) };
    const show = (w) => {
      const [iv, it] = L.intentReason(w);
      const [av, at] = L.aiReason(w);
      P(`    - 情况：${L.describe(w)}`);
      P(`    - 原话：${mark(iv)}。${it}`);
      P(`    - 较真的说法：${mark(av)}。${at}`);
      return iv;
    };
    P(`- 没抓到的例子（两句都${T.yes}或者都${T.no}）：`);
    samples.fail.forEach((w) => {
      if (v.intentTbl[w] !== v.aiTbl[w]) throw new Error(`${L.id} 情况 ${w} 不是没抓到`);
      P(`  - 例子`);
      const iv = show(w);
      // 有引导的关（第 15、20 关）：没抓到时面板里多说的一句
      if (L.nudge) P(`    - 多说一句引导：${L.nudge(w, iv, v.aiTbl[w] === '1')}`);
    });
    P('- 抓到了的例子：');
    samples.win.forEach((w) => {
      if (v.intentTbl[w] === v.aiTbl[w]) throw new Error(`${L.id} 情况 ${w} 不是抓到了`);
      P(`  - 例子`);
      const iv = show(w);
      P(`    - 解释：${L.winText(w, iv)}`);
    });
    P(`- 正确的说法：${L.fixSays}`);
    P(`- 能抓到较真的情况一共 ${v.winning} 种（共 ${L.worlds} 种）。`);
  }
  P(`- 提示（点一次出一条）：${L.hints.map((h, j) => `${'①②③'[j]}${h}`).join('　')}`);
  P();
});

fs.writeFileSync(out, lines.join('\n'));
console.log(`写好了 ${out}，${lines.length} 行`);
