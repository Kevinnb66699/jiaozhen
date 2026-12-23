// 打包 D 版：照 Claude Design 设计稿原样落地的离线单文件 dist/jiaozhen-v2-d.html（双击就能玩，不用联网）。
//
// 设计稿原文放在 src/d/design/，从 Claude Design 原样拷来，不手改：
//   D-Game.dc.html  界面模板（六关完整版；2026-12-21 起多了选关页和它的三个入口）
//   jz-game.js      界面逻辑（在哪一屏、拖动、格子开关、面板开合），对错全部来自 window.Jiaozhen
//   D-Game-States.dc.html  设计稿的关键画面（只是对照用，打包不用）
// 这里做四件事：
//   1. 先跑 build/build.mjs，拿到最新的判定接口 dist/jiaozhen-engine.js；
//   2. 给设计稿打几处落地补丁（见下面 PATCHES，每处都先核对原文，对不上就报错停下）；
//   3. 用 build/dc2htm.mjs 把模板转成渲染函数，由 Preact + htm 画出来（src/d/vendor/，离线内联）；
//   4. 加上随窗口大小缩放的外壳（src/d/shell.html），拼成一个 HTML。
// 设计稿更新后：把新的 D-Game.dc.html 和 jz-game.js 拷进 src/d/design/，重跑本脚本和 test/play-design.mjs。
// 用法：node build/build-d.mjs [verdicts.json，默认 lean/verdicts.json]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { convertDc } from './dc2htm.mjs';
import { ART } from './jz-art.mjs';

const root = fileURLToPath(new URL('../', import.meta.url)); // 路径里有空格或中文时也能用
// JZ_OUT 可以改输出文件（打几个试验版本对比时用）。第三章样品（build/build-ch3.mjs）还会给：
//   JZ_ENGINE 用另一份判定接口（带第三章的关）；JZ_KEY 试玩记录存在浏览器里的键（默认 jiaozhen_d_v2，见下面的 JZSTORE）；
//   JZ_START 没有 ?s= 时打开的画面；JZ_STATES 另外能用 ?s= 打开的画面（逗号隔开）；JZ_TITLE、JZ_DESC 网页标题和简介。
const OUT = process.env.JZ_OUT || 'dist/jiaozhen-v2-d.html';
const read = (p) => readFileSync(root + p, 'utf8');
const safe = (js) => js.replace(/<\/script/gi, '<\\/script');

// 1. 判定接口
if (!process.env.JZ_ENGINE) execFileSync(process.execPath, [root + 'build/build.mjs', ...process.argv.slice(2)], { stdio: 'inherit' });
const engine = read(process.env.JZ_ENGINE || 'dist/jiaozhen-engine.js');

// 2. 落地补丁
function patch(src, list, file) {
  let out = src;
  for (const [why, from, to, times = 1] of list) { // times：原文里应当正好出现几处（同样的东西出现在两个地方时写 2，两处一起改）
    const n = out.split(from).length - 1;
    if (n !== times) throw new Error(`${file} 的补丁“${why}”对不上原文（应有 ${times} 处，找到 ${n} 处）。设计稿可能改过，请对照后更新 build/build-d.mjs。`);
    out = out.split(from).join(to);
  }
  return out;
}
// “Lean 检查通过”章（过关面板和结束页各一个）：设计稿里“检查通过”四个字比里圈在那一行的宽度还宽，
// 在 Mac 的苹方字体下两头压到里圈。把章里的勾和两行字一起绕圆心缩到 0.86，
// 比例照设计稿不变，字身框的角离里圈内沿还有约 4 个单位。
const STAMP_INNER = '<path d="M45 36 L55 46 L75 27" fill="none" stroke="#D23F24" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"></path>'
  + '<text x="60" y="74" text-anchor="middle" font-size="25" font-weight="900" fill="#D23F24">Lean</text>'
  + '<text x="60" y="94" text-anchor="middle" font-size="15" font-weight="800" fill="#D23F24">检查通过</text>';
// 第二章补的挑错面板（垃圾、迟到、送礼物）
const PEOPLE_BOARD = '<sc-if value="{{ hpOn }}"><div class="jz-hpeople" style="display: flex; gap: 8px"><sc-for list="{{ hp }}" as="t" hint-placeholder-count="3"><div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 8px; padding: 8px 6px 10px; background: #FFFFFF; border: 2px solid #1E1E1E; border-radius: 14px"><div style="display: flex; flex-direction: column; align-items: center; gap: 2px"><svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true"><path d="M8 47 Q8 32 24 32 Q40 32 40 47" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2"></path><circle cx="24" cy="18" r="10" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2"></circle><circle cx="20.5" cy="19" r="1.4" fill="#1E1E1E"></circle><circle cx="27.5" cy="19" r="1.4" fill="#1E1E1E"></circle><path d="{{ t.hair }}" fill="{{ t.hf }}" stroke="#1E1E1E" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"></path></svg><span style="font-size: 16px; font-weight: 800">{{ t.name }}</span></div><button type="button" class="{{ t.c1 }}" aria-pressed="{{ t.p1 }}" aria-label="{{ t.a1 }}" onClick="{{ t.tap1 }}"><sc-if value="{{ t.icTrash }}"><svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M4 5 h8 l-1 9 h-6 Z M3 5 h10 M6.5 3 h3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"></path></svg></sc-if><sc-if value="{{ t.icClock }}"><svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.6"></circle><path d="M8 4.5 V8 L10.5 9.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"></path></svg></sc-if>{{ t.t1 }}</button><sc-if value="{{ t.two }}"><button type="button" class="{{ t.c2 }}" aria-pressed="{{ t.p2 }}" aria-label="{{ t.a2 }}" onClick="{{ t.tap2 }}"><svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.6"></circle><path d="M5.5 5 L8 8 L10.5 5 M8 8 V12 M5.8 9.5 h4.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"></path></svg>{{ t.t2 }}</button></sc-if></div></sc-for></div></sc-if>';
const GIFT_BOARD = '<sc-if value="{{ hgOn }}"><div style="align-self: center; display: grid; grid-template-columns: 62px repeat(3, 72px); gap: 6px; padding: 10px; background: #FFFFFF; border: 2px solid #1E1E1E; border-radius: 16px"><div class="jz-gd jz-gcorner">谁送</div><sc-for list="{{ hgTo }}" as="d" hint-placeholder-count="3"><div class="jz-gd">{{ d.name }}</div></sc-for><sc-for list="{{ hg }}" as="r" hint-placeholder-count="3"><div class="jz-gk">{{ r.name }}</div><sc-for list="{{ r.cells }}" as="x" hint-placeholder-count="3"><sc-if value="{{ x.self }}"><div class="jz-hself" title="给自己买的不算送礼">自己</div></sc-if><sc-if value="{{ x.other }}"><button type="button" class="{{ x.cls }}" aria-pressed="{{ x.pressed }}" aria-label="{{ x.aria }}" onClick="{{ x.tap }}"><sc-if value="{{ x.on }}">送过</sc-if><sc-if value="{{ x.off }}">没送</sc-if></button></sc-if></sc-for></sc-for></div></sc-if>';
const TEMPLATE_PATCHES = [
  ['“Lean 检查通过”章：勾和字一起缩小一点，不压里圈（两个章一起改）',
    STAMP_INNER + '</svg>',
    '<g transform="translate(60 60) scale(0.86) translate(-60 -60)">' + STAMP_INNER + '</g></svg>', 2],
  ['画面大小交给外壳：随窗口缩放',
    'style="position: relative; width: 390px; height: 844px; overflow: hidden;',
    'style="position: relative; width: 100%; height: 100%; overflow: hidden;'],
  // 开始页原来右上角有“主持人须知”，2026-12-21 起设计稿里也去掉了（上边距随之从 8px 改成 32px）
  ['开始页：介绍放进可以滚动的区域，“开始”按钮固定在底部，矮屏上也一眼看得到',
    '<div style="position: absolute; inset: 0; overflow-y: auto; padding: 32px 24px 28px; display: flex; flex-direction: column; gap: 16px">',
    '<div style="position: absolute; inset: 0; display: flex; flex-direction: column">\n'
      + '<div style="flex: 1; min-height: 0; overflow-y: auto; padding: 32px 24px 12px; display: flex; flex-direction: column; gap: 16px">'],
  // 底部一行是设计稿的“开始”和“选关”两个按钮（jz-sel-startrow），有试玩记录时下面再放“换下一位试玩者”。
  // 2026-12-21 起最下面不再放“你的作答会自动发给主持人，用来改进游戏。”那行灰字。
  ['开始页底部：“开始”“选关”按钮，有试玩记录时下面再放“换下一位试玩者”',
    '<div style="flex: 1"></div>\n<div class="jz-sel-startrow">\n'
      + '<button type="button" class="a-btn a-main" style="width: 100%; height: 56px; font-size: 20px; flex: none" onClick="{{ startGame }}">{{ startLabel }}</button>\n'
      + '<button type="button" class="a-btn jz-sel-startbtn" onClick="{{ openSelect }}">选关</button>\n</div>\n</div>\n</sc-if>',
    '</div>\n<div style="flex: none; padding: 4px 24px 24px; display: flex; flex-direction: column; gap: 2px">\n<div class="jz-sel-startrow">\n'
      + '<button type="button" class="a-btn a-main" style="width: 100%; height: 56px; font-size: 20px; flex: none" onClick="{{ startGame }}">{{ startLabel }}</button>\n'
      + '<button type="button" class="a-btn jz-sel-startbtn" onClick="{{ openSelect }}">选关</button>\n</div>\n'
      + '<sc-if value="{{ hasRecord }}"><button type="button" class="a-link" style="align-self: center; flex: none" onClick="{{ restart }}">{{ restartLabel }}</button></sc-if>\n'
      + '</div>\n</div>\n</sc-if>'],
  // 第 5–8 关是 2026-12-13 加的。设计稿画的是六关，关卡多了以后这几处跟着调整：
  ['“说准它”关的场景小图：下雨天（三天，各画一朵云；云的画法照设计稿“下雨”开关上的图标）',
    '</svg></sc-if>\n</div></sc-if>\n</div>\n<p style="margin: 0; font-size: 16px; line-height: 1.5">{{ lv.scene }}</p>',
    '</svg></sc-if>\n</div></sc-if>\n<sc-if value="{{ scene.rain }}"><div style="display: flex; align-items: flex-end; gap: 4px"><sc-for list="{{ scene.days }}" as="dd"><div style="width: 40px; display: flex; flex-direction: column; align-items: center"><svg viewBox="0 0 16 16" width="36" height="36" aria-hidden="true"><path d="M4.5 9.5 a3 3 0 0 1 .4 -6 a4 4 0 0 1 7.4 1.4 a2.4 2.4 0 0 1 -.5 4.6 Z" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="1" stroke-linejoin="round"></path><path d="M6 11.5 l-1 2.5 M9.5 11.5 l-1 2.5" fill="none" stroke="#1E1E1E" stroke-width="1" stroke-linecap="round"></path></svg><span style="font-size: 12px; font-weight: 700">{{ dd.name }}</span></div></sc-for></div></sc-if>\n</div>\n<p style="margin: 0; font-size: 16px; line-height: 1.5">{{ lv.scene }}</p>'],
  ['关卡页右上角的进度圆点：关卡多了以后小一点，标题不挤成两行（样式在 src/d/motion.css 的 .jz-dots）',
    '<ol aria-label="{{ progress }}" style="flex: none; display: flex;',
    '<ol aria-label="{{ progress }}" class="{{ dotsCls }}" style="flex: none; display: flex;'],
  // 九个字的标题（“二十五关都玩完了！”）在 30px 下排不进一行，会把“了！”挤到第二行：字多时缩小一点（endTitleFs）
  ['结束页标题跟着关数变', '<h1 style="margin: 0; font-size: 30px; line-height: 1.2; font-weight: 900">六关都玩完了！</h1>',
    '<h1 style="margin: 0; font-size: {{ endTitleFs }}px; line-height: 1.2; font-weight: 900">{{ endTitle }}</h1>'],
  // 第 11–20 关（第二章）是 2026-12-14 加的。挑错关多了垃圾、迟到、送礼三种场景，设计稿只画了钥匙和下雨的挑错面板，
  // 这三种照设计稿的样子补上：人物卡片照反驳面板里的人物，开关和格子照下雨、钥匙面板（样式在 src/d/motion.css 末尾）。
  ['挑错面板：垃圾、迟到（每人一张卡片，卡片里是开关）和送礼物（谁送给谁的格子，给自己买的不用点）',
    '{{ t.t2 }}</button></div></sc-for></div></sc-if>\n</sc-if>',
    '{{ t.t2 }}</button></div></sc-for></div></sc-if>\n'
      + PEOPLE_BOARD + '\n' + GIFT_BOARD + '\n</sc-if>'],
  ['结束页的进度圆点：二十关也排得下',
    '<ol aria-label="关卡进度" style="display: flex; align-items: center; gap: 6px;',
    '<ol aria-label="关卡进度" class="{{ dotsCls }}" style="display: flex; align-items: center; gap: 6px;'],
];
const LOGIC_PATCHES = [
  ['较真的插图：面板里按结果换一张', 'v.faceMeh = FACES.meh;',
    "v.faceMeh = FACES.meh; v.artSheet = JZ_ART[v.shPass ? 'meh' : v.shWin ? 'huff' : 'smug']; v.artMeh = JZ_ART.meh;"],
  ['较真的插图：三张', '  var FACES = {', '  var JZ_ART = ' + JSON.stringify(ART) + ';\n  var FACES = {'],
  ['预设画面：新加的第 5–8 关也有“先错一次再对”的玩法和用时',
    "L6: [{ rain: [0, 0, 0], wet: [1, 0, 0] }] };\n  var SECS = { L1: 52, L2: 96, L3: 75, L4: 128, L5: 64, L6: 41 };",
    "L6: [{ rain: [0, 0, 0], wet: [1, 0, 0] }],\n    L7: [['lateAll', 'paid'], ['paidAll', 'late']], L8: [['dA', 'kE'], ['kA', 'dE']], L9: [['wetD', 'rained'], ['dryD', 'noRain']], L10: [['got', 'gaveW'], ['got', 'back']],\n    L11: [['all', 'didnt'], ['some', 'didnt']], L12: [['lateAll', 'unpaid'], ['lateEx', 'unpaid']],\n    L13: [{ late: [1, 0, 0], paid: [1, 0, 0] }, { late: [1, 0, 0], paid: [0, 1, 0] }], L14: [['exactly2', 'did'], ['atLeast2', 'did']],\n    L15: [{ trash: [1, 1, 0] }, { trash: [1, 1, 1] }], L16: [{ opens: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] }, { opens: [[1, 1, 0], [0, 1, 0], [0, 0, 1]] }],\n    L17: [['dA', 'kE', 'cannot'], ['dE', 'kA', 'cannot']], L18: [{ gift: [[0, 1, 0], [0, 0, 1], [1, 0, 0]] }, { gift: [[0, 1, 1], [1, 0, 0], [0, 0, 0]] }],\n    L19: [['every', 'toSome'], ['one', 'fromAll']], L20: [{ rain: [1, 0, 0], wet: [1, 0, 0] }, { rain: [1, 0, 0], wet: [0, 0, 0] }] };\n  var SECS = { L1: 52, L2: 96, L3: 75, L4: 128, L5: 64, L6: 41, L7: 83, L8: 70, L9: 112, L10: 135,\n    L11: 47, L12: 91, L13: 58, L14: 66, L15: 49, L16: 77, L17: 154, L18: 88, L19: 121, L20: 62 };"],
  ['预设画面：新关卡各有一个“答错了”的画面',
    "'L6-win': { facts: { rain: [0, 0, 0], wet: [1, 0, 0] }, judge: true }\n  };",
    "'L6-win': { facts: { rain: [0, 0, 0], wet: [1, 0, 0] }, judge: true },\n    'L7-loose': { place: ['lateAll', 'paid'], check: true }, 'L8-loose': { place: ['dA', 'kE'], check: true },\n    'L9-strict': { place: ['wetD', 'rained'], check: true }, 'L10-loose': { place: ['got', 'gaveW'], check: true },\n    'L11-strict': { place: ['all', 'didnt'], check: true }, 'L12-strict': { place: ['lateAll', 'unpaid'], check: true },\n    'L13-win': { facts: { late: [1, 0, 0], paid: [0, 1, 0] }, judge: true }, 'L14-strict': { place: ['exactly2', 'did'], check: true },\n    'L15-win': { facts: { trash: [1, 1, 1] }, judge: true }, 'L16-win': { facts: { opens: [[1, 1, 0], [0, 1, 0], [0, 0, 1]] }, judge: true },\n    'L17-loose': { place: ['dA', 'kE', 'cannot'], check: true }, 'L18-miss': { facts: { gift: [[0, 1, 0], [0, 0, 1], [1, 0, 0]] }, judge: true },\n    'L18-win': { facts: { gift: [[0, 1, 1], [1, 0, 0], [0, 0, 0]] }, judge: true }, 'L19-loose': { place: ['every', 'toSome'], check: true },\n    'L20-win': { facts: { rain: [1, 0, 0], wet: [0, 0, 0] }, judge: true }\n  };"],
  ['预设画面按关卡 id 找关（id 不再等于第几关，也有两位数的 L10）',
    "    var m = /^L(\\d)/.exec(ini);\n    if (m) {\n      var i = +m[1] - 1, P = LV[i], L = g.lv[i], pr = PRE[ini] || {};",
    "    var m = /^(L\\d+)/.exec(ini), i = -1;\n    if (m) LV.forEach(function (Q, k) { if (Q.id === m[1]) i = k; });\n    if (i > -1) {\n      var P = LV[i], L = g.lv[i], pr = PRE[ini] || {};"],
  ['“说准它”关的场景小图：下雨天要用的三天',
    "late: P.view === 'late',\n        list:",
    "late: P.view === 'late', rain: P.view === 'rain', days: [0, 1, 2].map(function (t) { return { name: LB.days[t] }; }),\n        list:"],
  ['进度圆点：关卡多于六关时换成小一号的样式',
    "      progress: '关卡进度：第 ' + P.n + ' 关，共 ' + LV.length + ' 关',",
    "      progress: '关卡进度：第 ' + P.n + ' 关，共 ' + LV.length + ' 关',\n      dotsCls: LV.length > 6 ? 'jz-dots is-many' : 'jz-dots',"],
  ['句子最后的句号不单独占一行：最后一段字只是一个标点时，加 is-end（样式在 src/d/motion.css）',
    "      v.parts = parts; v.msg = sen.message || ''; v.hasMsg = !!sen.message;",
    "      var tail = parts[parts.length - 1];\n      if (tail && tail.isText && /^[。，！？、]$/.test(tail.text)) tail.cls += ' is-end';\n      v.parts = parts; v.msg = sen.message || ''; v.hasMsg = !!sen.message;"],
  ['挑错面板：垃圾、迟到、送礼物三种场景的开关和格子',
    "      v.cantReset = J.situationOf(P.id, F) === 0 || L.done;",
    `      v.hpOn = !!(F.trash || F.late);
      if (v.hpOn) v.hp = [0, 1, 2].map(function (k) {
        var o = { name: LB.people[k], hair: HAIR[k].d, hf: HAIR[k].f, icTrash: !!F.trash, icClock: !!F.late, two: !!F.late };
        var set = function (n, key, on, onText, offText) {
          o['t' + n] = on ? onText : offText; o['c' + n] = 'jz-tog' + (on ? ' is-on' : ''); o['p' + n] = on ? 'true' : 'false';
          o['a' + n] = LB.people[k] + '：' + o['t' + n] + '，点一下切换'; o['tap' + n] = function () { flip(c, key, k); };
        };
        if (F.trash) set(1, 'trash', !!F.trash[k], '倒过垃圾', '没倒过');
        if (F.late) { set(1, 'late', !!F.late[k], '迟到了', '准时到'); set(2, 'paid', !!F.paid[k], '交了罚款', '没交罚款'); }
        return o;
      });
      v.hgOn = !!F.gift;
      if (F.gift) {
        v.hgTo = [0, 1, 2].map(function (y) { return { name: '给' + LB.people[y] }; });
        v.hg = [0, 1, 2].map(function (x) {
          return { name: LB.people[x], cells: [0, 1, 2].map(function (y) {
            if (x === y) return { self: true, other: false };
            var on = !!F.gift[x][y];
            return { self: false, other: true, on: on, off: !on, cls: 'jz-hcell' + (on ? ' is-on' : ''), pressed: on ? 'true' : 'false',
              aria: LB.people[x] + (on ? '送过' : '没送过') + LB.people[y] + '礼物，点一下切换', tap: function () { flip(c, 'gift', x, y); } };
          }) };
        });
      }
      v.cantReset = J.situationOf(P.id, F) === 0 || L.done;`],
  ['挑错面板的开关：送礼物是二维的（谁送给谁），和钥匙格子一样按两个下标切换',
    "      if (key === 'opens') L.facts.opens[a][b] = !L.facts.opens[a][b]; else L.facts[key][a] = !L.facts[key][a];",
    "      if (key === 'opens' || key === 'gift') L.facts[key][a][b] = !L.facts[key][a][b]; else L.facts[key][a] = !L.facts[key][a];"],
  ['关卡页的进度圆点只画这一章的十关（第 1–10 关是第一章，第 11–20 关是第二章）；结束页照旧画全部',
    "      }),\n      lv: { tag: '第 ' + P.n + ' 关 · ' + P.tag,",
    "      }).filter(function (d, k) { return !isLevel || Math.floor(k / 10) === Math.floor(i / 10); }),\n      lv: { tag: '第 ' + P.n + ' 关 · ' + P.tag,"],
  ['结束页标题跟着关数变',
    "      v.passedLine = '通过了 ' + passed + ' 关。最后三个小问题：';",
    "      v.passedLine = '通过了 ' + passed + ' 关。最后三个小问题：';\n      v.endTitle = (function (n) { var d = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九']; return n === 2 ? '两' : n < 10 ? d[n] : n < 20 ? '十' + d[n % 10] : n < 100 ? d[Math.floor(n / 10)] + '十' + d[n % 10] : n + ' '; })(LV.length) + '关都玩完了！';\n      v.endTitleFs = v.endTitle.length > 8 ? 28 : 30;"],
  ['试玩记录存进浏览器，刷新后接着玩',
    "var ini = c.props.initial || 'start', g = freshGame(), rec = J.recorder();",
    "var ini = c.props.initial || 'start', g = freshGame(), rec = ini === 'start' ? JZSTORE.recorder() : J.recorder();"],
  ['换下一位试玩者时清掉浏览器里的记录',
    'clearTimeout(c._t2); c._rec = J.recorder(); c.setState({ g: freshGame() });',
    'clearTimeout(c._t2); c._rec = JZSTORE.fresh(); c.setState({ g: freshGame() });'],
  ['反驳面板标出判定接口给的格子（highlight.cells）',
    "cls: 'jz-cell ' + (on ? 'is-open' : 'is-shut') + (has(hl.keys, k) && has(hl.doors, d) ? ' is-hl' : '')",
    "cls: 'jz-cell ' + (on ? 'is-open' : 'is-shut') + ((has(hl.keys, k) && has(hl.doors, d)) || (hl.cells || []).some(function (q) { return q.key === k && q.door === d; }) ? ' is-hl' : '')"],
  ['开始页的“换下一位试玩者”（和结束页同一套两次确认）',
    "    if (g.screen === 'end') {",
    `    v.hasRecord = !!D.startedAt;
    v.restartLabel = g.armed ? '确定清空？再点一次' : '换下一位试玩者';
    v.restart = function () {
      if (!S(c).armed) {
        mut(c, function (g2) { g2.armed = true; });
        clearTimeout(c._t2); c._t2 = setTimeout(function () { mut(c, function (g2) { g2.armed = false; }); }, 4000);
        return;
      }
      clearTimeout(c._t2); c._rec = JZSTORE.fresh(); c.setState({ g: freshGame() });
    };
    if (g.screen === 'end') {`],
];
// 动画补丁：给设计稿的元素加上 mo- 开头的 class（样式在 src/d/motion.css），再加几处配合动画的界面逻辑。
// 设计稿自带的动画（积木弹一下、点积木飞过去、面板滑上来、盖章）原样保留。
const BURST = '<span class="mo-burst" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>';
// 设计稿里用小头像的几处，换成插图：按宽高找到那一个 <svg>，整个换掉
const HEAD = (w, h) => read('src/d/design/D-Game.dc.html').match(new RegExp(`<svg viewBox="0 0 128 112" width="${w}" height="${h}"[\\s\\S]*?</svg>`))[0];
const MOTION_TEMPLATE = [
  ['开始页：介绍依次升上来', '<div style="flex: 1; min-height: 0; overflow-y: auto; padding: 32px 24px 12px; display: flex; flex-direction: column; gap: 16px">',
    '<div class="mo-start" style="flex: 1; min-height: 0; overflow-y: auto; padding: 32px 24px 12px; display: flex; flex-direction: column; gap: 16px">'],
  ['开始页：较真换成插图，轻轻浮动', HEAD(124, 108),
    `<img class="mo-float" src="${ART.smug}" width="180" height="120" alt="" style="flex: none; margin: 0 -8px 0 -10px">`],
  // 插图放进原来头像的位置，宽高和原来的头像一样：人物和对话框（标题）的摆法不变
  ['结束页的较真换成插图', HEAD(76, 66), '<img src="{{ artMeh }}" width="76" height="66" alt="" style="flex: none">'],
  ['开始页：按钮最后出现', '<div style="flex: none; padding: 4px 24px 24px; display: flex; flex-direction: column; gap: 2px">',
    '<div class="mo-foot" style="flex: none; padding: 4px 24px 24px; display: flex; flex-direction: column; gap: 2px">'],
  ['每一关换一个 key，进关时重新播放进场动画',
    '<sc-if value="{{ isLevel }}" hint-placeholder-val="{{ false }}">\n<div style="position: absolute; inset: 0; display: flex; flex-direction: column">',
    '<sc-if value="{{ isLevel }}" hint-placeholder-val="{{ false }}">\n<div key="{{ lvKey }}" class="mo-level" style="position: absolute; inset: 0; display: flex; flex-direction: column">'],
  ['关卡标题', '<div style="display: flex; align-items: center; gap: 10px">\n<button type="button" aria-label="回到开始页" onClick="{{ home }}" style="flex: none;',
    '<div class="mo-rise" style="display: flex; align-items: center; gap: 10px">\n<button type="button" aria-label="回到开始页" onClick="{{ home }}" style="flex: none;'],
  ['说准它关的场景卡片', '<div style="display: flex; gap: 10px; align-items: center; padding: 10px 12px; background: #FFFFFF; border: 2px solid #1E1E1E; border-radius: 16px">',
    '<div class="mo-rise mo-d1" style="display: flex; gap: 10px; align-items: center; padding: 10px 12px; background: #FFFFFF; border: 2px solid #1E1E1E; border-radius: 16px">'],
  ['挑错关的场景', '<sc-if value="{{ isHunt }}"><p style="margin: 0; padding: 10px 14px;',
    '<sc-if value="{{ isHunt }}"><p class="mo-rise mo-d1" style="margin: 0; padding: 10px 14px;'],
  ['原话气泡', '<div style="position: relative; padding: 10px 16px 12px; background: #1E1E1E; color: #FFFFFF; border-radius: 18px">',
    '<div class="mo-bubble mo-d2" style="position: relative; padding: 10px 16px 12px; background: #1E1E1E; color: #FFFFFF; border-radius: 18px">'],
  ['挑错关：较真开口，跳一下', '<div style="display: flex; gap: 8px; align-items: flex-start; margin-top: 4px">\n<svg viewBox="0 0 128 112" width="58" height="51" aria-hidden="true" style="flex: none">',
    '<div class="mo-rise mo-d3" style="display: flex; gap: 8px; align-items: flex-start; margin-top: 4px">\n<svg class="mo-peek" viewBox="0 0 128 112" width="58" height="51" aria-hidden="true" style="flex: none">'],
  ['任务说明', '<p style="margin: 2px 0 0; font-size: 16px; line-height: 1.55; font-weight: 700">{{ lv.task }}</p>',
    '<p class="mo-rise mo-d3" style="margin: 2px 0 0; font-size: 16px; line-height: 1.55; font-weight: 700">{{ lv.task }}</p>'],
  ['句子卡片', '<div style="background: #FFFFFF; border: 2px solid #1E1E1E; border-radius: 18px; padding: 12px 12px 10px; box-shadow: 3px 4px 0 rgba(30,30,30,.12)">',
    '<div class="mo-rise mo-d4" style="background: #FFFFFF; border: 2px solid #1E1E1E; border-radius: 18px; padding: 12px 12px 10px; box-shadow: 3px 4px 0 rgba(30,30,30,.12)">'],
  ['拼不成句子的提示抖一下', '<sc-if value="{{ hasMsg }}"><p role="status" style="margin: 8px 0 0;',
    '<sc-if value="{{ hasMsg }}"><p role="status" class="mo-shake" style="margin: 8px 0 0;'],
  ['挑错关的钥匙格子', '<sc-if value="{{ board.vKeys }}"><div style="align-self: center; display: grid;',
    '<sc-if value="{{ board.vKeys }}"><div class="mo-rise mo-d4" style="align-self: center; display: grid;'],
  ['挑错关的下雨开关', '<sc-if value="{{ board.vRain }}"><div style="display: flex; gap: 8px">',
    '<sc-if value="{{ board.vRain }}"><div class="mo-rise mo-d4" style="display: flex; gap: 8px">'],
  ['提示一条条出现', '<sc-if value="{{ hasHints }}"><div aria-live="polite" style=',
    '<sc-if value="{{ hasHints }}"><div aria-live="polite" class="mo-hints" style='],
  ['“跳过这一关”淡入', '<sc-if value="{{ canSkip }}"><button type="button" class="a-link" style="align-self: flex-start" onClick="{{ skip }}">',
    '<sc-if value="{{ canSkip }}"><button type="button" class="a-link mo-fade" style="align-self: flex-start" onClick="{{ skip }}">'],
  ['积木区从底下推上来', '<div data-bank="1" style="flex: none;', '<div data-bank="1" class="mo-tray" style="flex: none;'],
  ['挑错关的按钮区从底下推上来', '<div style="flex: none; padding: 12px 18px 16px; background: #ECE9E2; border-top: 2px solid #1E1E1E; display: flex; gap: 8px">',
    '<div class="mo-tray" style="flex: none; padding: 12px 18px 16px; background: #ECE9E2; border-top: 2px solid #1E1E1E; display: flex; gap: 8px">'],
  ['结果面板的遮罩：关上时淡出', '<sc-if value="{{ sheetOpen }}" hint-placeholder-val="{{ false }}">\n<div class="jz-scrim" style=',
    '<sc-if value="{{ sheetOpen }}" hint-placeholder-val="{{ false }}">\n<div class="jz-scrim{{ scrimCls }}" style='],
  ['结果面板：按结果加 class（过关、抓到、没抓到），关上时滑下去', '<div class="jz-sheet" role="dialog"', '<div class="jz-sheet {{ sheetCls }}" role="dialog"'],
  ['过关的章：波纹和碎纸', '<div class="jz-stamp" style="align-self: center; width: 120px; height: 120px">',
    '<div class="jz-stamp mo-stamp" style="align-self: center; width: 120px; height: 120px; position: relative">' + BURST],
  ['过关面板里的较真换成插图（和原来的头像一样大，旁边的气泡不变）', HEAD(60, 53), '<img class="mo-jz" src="{{ artSheet }}" width="60" height="53" alt="" style="flex: none">'],
  ['过关面板里较真的话（气泡和里面的字分开，字等气泡出来以后再出）', '<div style="flex: 1; background: #ECE9E2; padding: 10px 14px; border-radius: 16px; font-size: 17px; font-weight: 700; line-height: 1.5">{{ r.quip }}</div>',
    '<div class="mo-say" style="flex: 1; background: #ECE9E2; padding: 10px 14px; border-radius: 16px; font-size: 17px; font-weight: 700; line-height: 1.5"><span class="mo-say-t">{{ r.quip }}</span></div>'],
  ['反驳面板里的较真换成插图（同上）', HEAD(64, 56), '<img class="mo-jz" src="{{ artSheet }}" width="64" height="56" alt="" style="flex: none">'],
  ['反驳面板里较真的话（同上，字单独包一层）', '<div style="position: relative; background: #1E1E1E; color: #FFFFFF; padding: 9px 16px; border-radius: 16px; font-size: 20px; font-weight: 900">{{ jzSays }}',
    '<div class="mo-say" style="position: relative; background: #1E1E1E; color: #FFFFFF; padding: 9px 16px; border-radius: 16px; font-size: 20px; font-weight: 900"><span class="mo-say-t">{{ jzSays }}</span>'],
  ...[0, 1, 2].map((k) => [`送礼图里被标出的人，圈闪两下（${k + 1}）`, `<circle cx="{{ sit.n${k}.x }}" cy="{{ sit.n${k}.y }}" r="35"`,
    `<circle class="mo-ring" cx="{{ sit.n${k}.x }}" cy="{{ sit.n${k}.y }}" r="35"`]),
  ['Lean 代码块往下展开', '<sc-if value="{{ codeOpen }}"><div style="background: #1E1E1E;', '<sc-if value="{{ codeOpen }}"><div class="mo-drop" style="background: #1E1E1E;'],
  ['结束页：一行行升上来', '<sc-if value="{{ isEnd }}" hint-placeholder-val="{{ false }}">\n<div style="position: absolute; inset: 0; overflow-y: auto; padding: 8px 20px 28px;',
    '<sc-if value="{{ isEnd }}" hint-placeholder-val="{{ false }}">\n<div class="mo-end" style="position: absolute; inset: 0; overflow-y: auto; padding: 8px 20px 28px;'],
  ['结束页的章：波纹和碎纸', '<div class="jz-stamp" style="flex: none; width: 76px; height: 76px">',
    '<div class="jz-stamp mo-stamp" style="flex: none; width: 76px; height: 76px; position: relative">' + BURST],
  ['“已复制”弹出来', '<sc-if value="{{ hasCopyMsg }}"><p role="status" style="margin: 0;', '<sc-if value="{{ hasCopyMsg }}"><p role="status" class="mo-pop" style="margin: 0;'],
  ['手动复制的文字框往下展开', '<sc-if value="{{ copyBox }}"><textarea class="jz-in" rows="8"', '<sc-if value="{{ copyBox }}"><textarea class="jz-in mo-drop" rows="8"'],
  ['换下来的积木弹回去时画的那一块（样式和动画在 motion.css 的 mo-knock）', '{{ ghost.text }}</div>\n</sc-if>',
    '{{ ghost.text }}</div>\n</sc-if>\n<sc-for list="{{ bumps }}" as="bmp"><div key="{{ bmp.key }}" class="{{ bmp.cls }}" aria-hidden="true" onAnimationEnd="{{ bmp.end }}" '
      + 'style="position: absolute; left: {{ bmp.x }}px; top: {{ bmp.y }}px; z-index: 39; pointer-events: none; width: {{ bmp.w }}px; height: {{ bmp.h }}px; opacity: {{ bmp.op }}; '
      + '--fx: {{ bmp.fx }}px; --fy: {{ bmp.fy }}px; --o0: {{ bmp.o0 }}">{{ bmp.text }}</div></sc-for>'],
];
const MOTION_LOGIC = [
  ['每一关的 key（换关时重新播放进场动画）',
    '    v.board = {}; v.parts = []; v.groups = []; v.hk = []; v.hr = []; v.endRows = []; v.q1 = []; v.q2 = [];',
    "    v.lvKey = 'lv' + i; v.bumps = [];\n    v.board = {}; v.parts = []; v.groups = []; v.hk = []; v.hr = []; v.endRows = []; v.q1 = []; v.q2 = [];"],
  ['结果面板的 class：过关、抓到、没抓到；正在关上',
    "    v.shMiss = !!(sh && sh.type === 'hunt' && !r.caught); v.shWin = !!(sh && sh.type === 'hunt' && r.caught);",
    "    v.shMiss = !!(sh && sh.type === 'hunt' && !r.caught); v.shWin = !!(sh && sh.type === 'hunt' && r.caught);\n"
      + "    v.sheetCls = (v.shPass ? 'is-pass' : v.shWin ? 'is-win' : v.shCaught ? 'is-caught' : 'is-miss') + (g.closing ? ' is-closing' : ''); v.scrimCls = g.closing ? ' is-closing' : '';"],
  ['点“再改改”“再试试”：面板先滑下去再关',
    '    v.retry = function () { mut(c, function (g2, L2) { if (!L2.done) L2.sheet = null; }); };',
    '    v.retry = function () { closeSheet(c, function () { mut(c, function (g2, L2) { if (!L2.done) L2.sheet = null; }); }); };'],
  ['点“下一关”：面板先滑下去再换关',
    '    v.next = function () { goNext(c); };',
    '    v.next = function () { closeSheet(c, function () { goNext(c); }); };'],
  // 计时器用 c._t4：设计稿的 c._t3 是选关页打开时滚到“下一关”用的（2026-12-21 起），两个不能互相清掉
  ['关面板：先播 0.17 秒滑下去的动画；系统设置了减少动态效果就直接关',
    '  // ---------- 给模板的值 ----------',
    `  function closeSheet(c, then) {
    if (S(c).closing) return;
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) { then(); return; }
    mut(c, function (g) { g.closing = true; });
    clearTimeout(c._t4);
    c._t4 = setTimeout(function () { then(); mut(c, function (g) { g.closing = false; }); }, 170);
  }

  // ---------- 给模板的值 ----------`],
  // 拖动（拖着的时候不要吸进空格，松手后再吸过去）：
  // 拖的时候积木一直跟着手指走，只记下松手时会落进哪个空格；松手后积木才滑进去（和点一下放进去一样 0.17 秒），
  // 没落在能放的空格上就滑回积木区。积木滑的这 0.18 秒里不接新的拖动。
  ['拖动时积木跟着手指走，记下松手时会落进哪个空格',
    "        var o = d.over;\n        mut(c, function (g) { g.drag = { id: id, from: from, x: (ev.clientX - f2.r.left) / f2.s - d.dx, y: (ev.clientY - f2.r.top) / f2.s - d.dy, w: b.w, h: b.h, over: o }; });",
    "        d.box = { x: (ev.clientX - f2.r.left) / f2.s - d.dx, y: (ev.clientY - f2.r.top) / f2.s - d.dy, w: b.w, h: b.h };\n"
      + "        d.over = aim(c, root, f2, id, d.over, d.box);\n"
      + "        var o = d.over, bx = d.box;\n"
      + "        mut(c, function (g) { g.drag = { id: id, from: from, x: bx.x, y: bx.y, w: bx.w, h: bx.h, over: o }; });"],
  ['松手后积木才滑进空格，没落在空格上就滑回积木区',
    "        var g = S(c), P = LV[g.cur];\n"
      + "        if (typeof d.over === 'number' && J.accepts(P.id, P.slots[d.over].id, id)) put(c, id, d.over, from);\n"
      + "        else if (from !== 'bank') unplace(c, from); // 拖回积木区（或拖出句子）就放回去\n"
      + "        else mut(c, function (g2) { g2.drag = null; });",
    "        land(c, root, id, from, d.over, d.box);"],
  ['积木还在滑的时候不接新的拖动',
    '      if (e.button > 0) return;',
    '      if (e.button > 0 || S(c).fly) return;'],
  ['落点和松手后的滑动',
    '  function kb(fn) {',
    `  // 松手时落进哪个空格：手指下面是能放的空格就选它；不然选和积木重叠最多、又能放的空格（重叠不到三分之一不算）
  function aim(c, root, f, id, under, box) {
    var P = LV[S(c).cur], best = null, most = 0;
    if (typeof under === 'number' && J.accepts(P.id, P.slots[under].id, id)) return under;
    P.slots.forEach(function (s, k) {
      var el = root.querySelector('[data-slot="' + k + '"]');
      if (!el || !J.accepts(P.id, s.id, id)) return;
      var r = rel(f, el.getBoundingClientRect());
      var ox = Math.min(box.x + box.w, r.x + r.w) - Math.max(box.x, r.x), oy = Math.min(box.y + box.h, r.y + r.h) - Math.max(box.y, r.y);
      var a = ox > 0 && oy > 0 ? ox * oy : 0;
      if (a > most && a >= Math.min(box.w * box.h, r.w * r.h) / 3) { most = a; best = k; }
    });
    return best;
  }
  // 松手：积木从手指下面滑进空格，落定了才算放好；没落在能放的空格上，就滑回积木区（从句子里拖出来的，落定后从句子里取下）
  function land(c, root, id, from, to, box) {
    var P = LV[S(c).cur];
    if (typeof to === 'number' && !J.accepts(P.id, P.slots[to].id, id)) to = null;
    var into = typeof to === 'number';
    function done() {
      if (into) { putK(c, root, id, to, from); return; }
      mut(c, function (g, L) { g.drag = null; g.fly = null; if (from === 'bank' || L.done || L.sheet) return; L.placement = L.placement.slice(); L.placement[from] = null; });
    }
    var t = root.querySelector(into ? '[data-slot="' + to + '"]' : '[data-block="' + id + '"]');
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!t || !box || still) { done(); return; }
    var r = rel(frame(root), t.getBoundingClientRect());
    mut(c, function (g) { g.drag = null; g.fly = { id: id, from: from, to: into ? to : null, x: r.x + (r.w - box.w) / 2, y: r.y + (r.h - box.h) / 2, w: box.w, h: box.h, go: true }; });
    clearTimeout(c._t1);
    c._t1 = setTimeout(function () { var fl = S(c).fly; if (fl && fl.id === id) done(); }, 180);
  }
  function kb(fn) {`],
  // 换下来的积木（点积木换掉句子里的积木时，原来那块也要有动画，从四个版本里选了“滑回去”）：
  // 新积木落进有积木的空格时，原来那块直接滑回积木区里它的位置（两块互换时滑到另一个空格）；
  // 点句子里的积木取下来时也这样滑回积木区。落定前，积木区里它的位置留着虚线框；滑到另一个空格时，那里的积木先藏着。
  ['换积木、取积木时，原来那块弹回去（knock）',
    '  function kb(fn) {',
    `  function chipBox(root, k) {
    var el = root && root.querySelector('[data-slot="' + k + '"] button');
    if (!el) return null;
    var r = rel(frame(root), el.getBoundingClientRect());
    r.o = parseFloat(getComputedStyle(el).opacity) || 1;
    return r;
  }
  function putK(c, root, id, ti, from) {
    var g = S(c), L = g.lv[g.cur], P = LV[g.cur], x = L.placement[ti];
    var start = x && x !== id && from !== ti && !L.done && !L.sheet && J.accepts(P.id, P.slots[ti].id, id) ? chipBox(root, ti) : null;
    var dest = typeof from === 'number' && x && J.accepts(P.id, P.slots[from].id, x) ? from : 'bank';
    put(c, id, ti, from);
    if (start) knock(c, root, x, dest, start);
  }
  function unplaceK(c, root, k) {
    var g = S(c), L = g.lv[g.cur], x = L.placement[k];
    var start = x && !L.done && !L.sheet ? chipBox(root, k) : null;
    unplace(c, k);
    if (start) knock(c, root, x, 'bank', start);
  }
  function knock(c, root, x, dest, start) {
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || typeof requestAnimationFrame === 'undefined') return;
    var n = c._kn = (c._kn || 0) + 1;
    function end() { mut(c, function (g) { g.bumps = (g.bumps || []).filter(function (q) { return q.n !== n; }); }); }
    // 先在原来的位置画一块，等新积木放好、句子排好版，再量落点、开始弹
    mut(c, function (g) { g.bumps = (g.bumps || []).filter(function (q) { return q.id !== x; }).concat([{ n: n, id: x, to: dest, x: start.x, y: start.y, w: start.w, h: start.h, fx: 0, fy: 0, o0: start.o, go: false, end: end }]); });
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      if (!(S(c).bumps || []).some(function (q) { return q.n === n; })) return;
      var el = root.querySelector(dest === 'bank' ? '[data-block="' + x + '"]' : '[data-slot="' + dest + '"] button');
      if (!el) { end(); return; }
      var r = rel(frame(root), el.getBoundingClientRect()), ex = r.x + (r.w - start.w) / 2, ey = r.y + (r.h - start.h) / 2;
      mut(c, function (g) {
        g.bumps = (g.bumps || []).map(function (q) { return q.n !== n ? q : Object.assign({}, q, { x: ex, y: ey, fx: start.x - ex, fy: start.y - ey, go: true }); });
      });
      setTimeout(end, 900); // 万一没收到动画播完的消息
    }); });
  }
  function kb(fn) {`],
  ['点一下积木飞进有积木的空格：原来那块弹回去',
    "c._t1 = setTimeout(function () { put(c, id, i, 'bank'); }, 180);",
    "c._t1 = setTimeout(function () { putK(c, root, id, i, 'bank'); }, 180);"],
  ['点句子里的积木取下来：它弹回积木区',
    "if (!d.moved) { if (from === 'bank') tapBank(c, id, el); else unplace(c, from); return; }",
    "if (!d.moved) { if (from === 'bank') tapBank(c, id, el); else unplaceK(c, root, from); return; }"],
  ['用键盘取下句子里的积木：同样弹回积木区',
    'click: kb(function () { unplace(c, k); })',
    'click: kb(function (e) { unplaceK(c, rootOf(e && e.currentTarget), k); })'],
  ['换关时清掉还在弹的积木',
    'g.drag = null; g.fly = null; }); }',
    'g.drag = null; g.fly = null; g.bumps = []; }); }'],
  ['弹回去的积木：积木区留着它的虚线框；要落进的空格先藏着积木',
    'var sen = J.sentence(P.id, L.placement), dg = g.drag, fl = g.fly, gi = {};',
    'var sen = J.sentence(P.id, L.placement), dg = g.drag, fl = g.fly, gi = {}, bps = g.bumps || [];'],
  ['弹回去的积木还没落定，积木区里它的位置是虚线框',
    "var used = L.placement.indexOf(b.id) > -1 || !!(fl && fl.id === b.id) || !!(dg && dg.id === b.id && dg.from === 'bank');",
    "var used = L.placement.indexOf(b.id) > -1 || !!(fl && fl.id === b.id) || !!(dg && dg.id === b.id && dg.from === 'bank') || bps.some(function (q) { return q.id === b.id && q.to === 'bank'; });"],
  ['两块互换时，被换的那块还没落定，另一个空格里它先藏着',
    "var cls = 'jz-slot ' + (shown ? 'is-filled' : 'is-empty');",
    "var cls = 'jz-slot ' + (shown ? 'is-filled' : 'is-empty') + (bps.some(function (q) { return q.to === k; }) ? ' is-coming' : '');"],
  ['给模板的弹回去的积木',
    '\n    } else v.ghost = { show: false',
    `
      v.bumps = bps.map(function (q) {
        var t = P.blocks.filter(function (b) { return b.id === q.id; })[0];
        return { key: 'k' + q.n, text: t ? t.text : '', cls: 'jz-blk jz-ghost jz-bump g' + gi[q.id] + (q.go ? ' mo-knock' : ''),
          x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.w), h: Math.round(q.h), op: q.go ? 1 : q.o0, o0: q.o0,
          fx: Math.round(q.fx), fy: Math.round(q.fy), end: q.end };
      });
    } else v.ghost = { show: false`],
  ['积木滑走时，原来的空格先空着',
    '        var id = p.block && p.block.id, shown = !!id && !(dg && dg.from === k);',
    '        var id = p.block && p.block.id, shown = !!id && !(dg && dg.from === k) && !(fl && fl.from === k);'],
  ['积木滑进空格的路上，那个空格保持“正对着”的样子',
    "        if (dg && dg.over === k) cls += ' is-over';",
    "        if ((dg && dg.over === k) || (fl && fl.to === k)) cls += ' is-over';"],
  ['积木滑的时候，悬空的影子也跟着落下',
    "tr: fl && fl.go ? 'transform 0.17s ease-out' : 'none'",
    "tr: fl && fl.go ? 'transform 0.17s ease-out, box-shadow 0.17s ease-out' : 'none'"],
  ['离开时清掉关面板的计时器',
    '  function unmount(c) { clearTimeout(c._t1); clearTimeout(c._t2); clearTimeout(c._t3); }',
    '  function unmount(c) { clearTimeout(c._t1); clearTimeout(c._t2); clearTimeout(c._t3); clearTimeout(c._t4); }'],
];
// 第三章“说服它”（指挥关，2026-12-14 先做样品：第 21 关 生日）。设计稿还没画这种关，照现有样子补：
// 关卡页的“原话”改叫“你说”，下面加较真不信的话；句子是“因为 [理由] [理由] [理由] 所以……”，每个理由格占一整行；
// 检查按钮叫“说服较真”；没说服时沿用“答错了”的面板，情况图是十二个月的日历，下面每条理由一行、结论一行。
// 样式在 src/d/ch3.css。这些补丁只在有第三章的关时起作用，前两章的关卡不受影响。
const CAL_SVG = "<svg viewBox=\"0 0 160 92\" width=\"132\" height=\"76\" aria-hidden=\"true\"><g stroke=\"#1E1E1E\" stroke-width=\"2.2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><rect x=\"18\" y=\"14\" width=\"66\" height=\"68\" rx=\"9\" fill=\"#FFFFFF\"></rect><path d=\"M18 23 Q18 14 27 14 H75 Q84 14 84 23 V32 H18 Z\" fill=\"#D23F24\"></path><path d=\"M34 8 V20 M68 8 V20\" fill=\"none\"></path><path d=\"M30 46 h6 M48 46 h6 M66 46 h6 M30 58 h6 M48 58 h6 M66 58 h6 M30 70 h6 M48 70 h6\" fill=\"none\"></path><path d=\"M100 60 h44 v22 h-44 Z\" fill=\"#FFFFFF\"></path><path d=\"M100 69 q5.5 5 11 0 q5.5 5 11 0 q5.5 5 11 0 q5.5 5 11 0\" fill=\"none\"></path><path d=\"M111 60 v-10 M122 60 v-12 M133 60 v-10\" fill=\"none\"></path><path d=\"M111 46 q-3 -4 0 -8 q3 4 0 8 Z M122 44 q-3 -4 0 -8 q3 4 0 8 Z M133 46 q-3 -4 0 -8 q3 4 0 8 Z\" fill=\"#D23F24\" stroke-width=\"1.6\"></path></g></svg>";
const CAL_BOARD = "<sc-if value=\"{{ sit.vCal }}\"><div class=\"jz-cal\"><sc-for list=\"{{ sit.months }}\" as=\"mo\" hint-placeholder-count=\"12\"><div class=\"{{ mo.cls }}\"><span>{{ mo.name }}</span><b>{{ mo.days }}</b></div></sc-for></div><div class=\"jz-cal-sum\"><span class=\"{{ sit.yearCls }}\">{{ sit.yearText }}</span><sc-if value=\"{{ sit.showPeople }}\"><span class=\"{{ sit.peopleCls }}\">{{ sit.peopleText }}</span></sc-if></div></sc-if>";
// 第 22–25 关的图：光荣榜的小星星；四扇门的钥匙图、握手的小图（关卡页）；面板里钥匙格子（几把钥匙、几扇门都行）、握手图、底下一行合计
const HONOR_ICON = "<sc-if value=\"{{ scene.honor }}\"><svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" aria-hidden=\"true\" style=\"margin-bottom: 18px\"><path d=\"M12 3 L14.6 8.6 L20.7 9.3 L16.2 13.4 L17.4 19.5 L12 16.5 L6.6 19.5 L7.8 13.4 L3.3 9.3 L9.4 8.6 Z\" fill=\"none\" stroke=\"#1E1E1E\" stroke-width=\"2\" stroke-linejoin=\"round\"></path></svg></sc-if>";
const KD_SVG = "<svg viewBox=\"0 0 160 92\" width=\"132\" height=\"76\" aria-hidden=\"true\"><g stroke=\"#1E1E1E\" stroke-width=\"2.2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M22 18 H50 M42 18 V25 M47 18 V24 M22 46 H50 M42 46 V53 M47 46 V52 M22 74 H50 M42 74 V81 M47 74 V80\" fill=\"none\"></path><circle cx=\"14\" cy=\"18\" r=\"10\" fill=\"#FFFFFF\"></circle><circle cx=\"14\" cy=\"46\" r=\"10\" fill=\"#FFFFFF\"></circle><circle cx=\"14\" cy=\"74\" r=\"10\" fill=\"#FFFFFF\"></circle><path d=\"M62 86 V34 a10 10 0 0 1 20 0 V86 Z\" fill=\"#FFFFFF\"></path><path d=\"M86 86 V34 a10 10 0 0 1 20 0 V86 Z\" fill=\"#FFFFFF\"></path><path d=\"M110 86 V34 a10 10 0 0 1 20 0 V86 Z\" fill=\"#FFFFFF\"></path><path d=\"M134 86 V34 a10 10 0 0 1 20 0 V86 Z\" fill=\"#FFFFFF\"></path><path d=\"M56 86 H158\" fill=\"none\"></path></g><g font-size=\"12\" font-weight=\"800\" text-anchor=\"middle\" fill=\"#1E1E1E\"><text x=\"14\" y=\"22\">A</text><text x=\"14\" y=\"50\">B</text><text x=\"14\" y=\"78\">C</text><text x=\"72\" y=\"58\">1</text><text x=\"96\" y=\"58\">2</text><text x=\"120\" y=\"58\">3</text><text x=\"144\" y=\"58\">4</text></g></svg>";
const SHAKE_SVG = "<svg viewBox=\"0 0 160 92\" width=\"132\" height=\"76\" aria-hidden=\"true\"><g stroke=\"#1E1E1E\" stroke-width=\"2.2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M20 90 Q20 56 46 54 Q72 56 72 90\" fill=\"#FFFFFF\"></path><circle cx=\"46\" cy=\"30\" r=\"14\" fill=\"#FFFFFF\"></circle><path d=\"M88 90 Q88 56 114 54 Q140 56 140 90\" fill=\"#FFFFFF\"></path><circle cx=\"114\" cy=\"30\" r=\"14\" fill=\"#FFFFFF\"></circle><path d=\"M60 70 Q70 64 80 62 Q90 64 100 70\" fill=\"none\"></path><path d=\"M36 20 L40 12 L45 18 L50 11 L55 19\" fill=\"none\"></path><path d=\"M102 22 Q103 14 114 14 Q125 14 126 22\" fill=\"#1E1E1E\"></path></g><circle cx=\"41\" cy=\"31\" r=\"1.6\" fill=\"#1E1E1E\"></circle><circle cx=\"51\" cy=\"31\" r=\"1.6\" fill=\"#1E1E1E\"></circle><circle cx=\"109\" cy=\"31\" r=\"1.6\" fill=\"#1E1E1E\"></circle><circle cx=\"119\" cy=\"31\" r=\"1.6\" fill=\"#1E1E1E\"></circle><circle cx=\"80\" cy=\"62\" r=\"6.5\" fill=\"#D23F24\" stroke=\"#1E1E1E\" stroke-width=\"2\"></circle></svg>";
const STAR14 = "<svg viewBox=\"0 0 16 16\" width=\"14\" height=\"14\" aria-hidden=\"true\"><path d=\"M8 1.8 L9.8 5.9 L14.2 6.3 L10.9 9.2 L11.9 13.6 L8 11.3 L4.1 13.6 L5.1 9.2 L1.8 6.3 L6.2 5.9 Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.4\" stroke-linejoin=\"round\"></path></svg>";
const KD_BOARD = "<sc-if value=\"{{ sit.vKd }}\"><div style=\"display: grid; grid-template-columns: {{ sit.kdCols }}; gap: 6px\"><div></div><sc-for list=\"{{ sit.kdDoors }}\" as=\"d\" hint-placeholder-count=\"4\"><div class=\"{{ d.cls }}\">{{ d.d }}</div></sc-for><sc-for list=\"{{ sit.kdRows }}\" as=\"g\" hint-placeholder-count=\"3\"><div class=\"{{ g.cls }}\">{{ g.k }}</div><sc-for list=\"{{ g.cells }}\" as=\"x\" hint-placeholder-count=\"4\"><div class=\"{{ x.cls }}\"><sc-if value=\"{{ x.open }}\">能开</sc-if><sc-if value=\"{{ x.shut }}\">×</sc-if></div></sc-for></sc-for></div></sc-if>";
const SHAKE_BOARD = "<sc-if value=\"{{ sit.vShake }}\"><svg viewBox=\"0 0 300 214\" width=\"270\" height=\"193\" aria-hidden=\"true\"><polygon points=\"{{ sit.stri.pts }}\" display=\"{{ sit.stri.show }}\" fill=\"#F6DED7\" stroke=\"#D23F24\" stroke-width=\"2.4\" stroke-dasharray=\"6 4\" stroke-linejoin=\"round\"></polygon><g fill=\"none\" stroke=\"#1E1E1E\" stroke-width=\"3\" stroke-linecap=\"round\"><path d=\"{{ sit.sh0.d }}\" display=\"{{ sit.sh0.show }}\"></path><path d=\"{{ sit.sh1.d }}\" display=\"{{ sit.sh1.show }}\"></path><path d=\"{{ sit.sh2.d }}\" display=\"{{ sit.sh2.show }}\"></path><path d=\"{{ sit.sh3.d }}\" display=\"{{ sit.sh3.show }}\"></path><path d=\"{{ sit.sh4.d }}\" display=\"{{ sit.sh4.show }}\"></path><path d=\"{{ sit.sh5.d }}\" display=\"{{ sit.sh5.show }}\"></path></g><g display=\"{{ sit.sn0.show }}\"><circle cx=\"{{ sit.sn0.x }}\" cy=\"{{ sit.sn0.y }}\" r=\"33\" fill=\"none\" stroke=\"#D23F24\" stroke-width=\"4\" display=\"{{ sit.sn0.ring }}\"></circle><circle cx=\"{{ sit.sn0.x }}\" cy=\"{{ sit.sn0.y }}\" r=\"26\" fill=\"#FFFFFF\" stroke=\"#1E1E1E\" stroke-width=\"2.4\"></circle><text x=\"{{ sit.sn0.x }}\" y=\"{{ sit.sn0.ty }}\" text-anchor=\"middle\" font-size=\"15\" font-weight=\"800\" fill=\"#1E1E1E\">{{ sit.sn0.name }}</text><text x=\"{{ sit.sn0.x }}\" y=\"{{ sit.sn0.ly }}\" text-anchor=\"middle\" font-size=\"14\" font-weight=\"800\" fill=\"{{ sit.sn0.lc }}\">{{ sit.sn0.label }}</text></g><g display=\"{{ sit.sn1.show }}\"><circle cx=\"{{ sit.sn1.x }}\" cy=\"{{ sit.sn1.y }}\" r=\"33\" fill=\"none\" stroke=\"#D23F24\" stroke-width=\"4\" display=\"{{ sit.sn1.ring }}\"></circle><circle cx=\"{{ sit.sn1.x }}\" cy=\"{{ sit.sn1.y }}\" r=\"26\" fill=\"#FFFFFF\" stroke=\"#1E1E1E\" stroke-width=\"2.4\"></circle><text x=\"{{ sit.sn1.x }}\" y=\"{{ sit.sn1.ty }}\" text-anchor=\"middle\" font-size=\"15\" font-weight=\"800\" fill=\"#1E1E1E\">{{ sit.sn1.name }}</text><text x=\"{{ sit.sn1.x }}\" y=\"{{ sit.sn1.ly }}\" text-anchor=\"middle\" font-size=\"14\" font-weight=\"800\" fill=\"{{ sit.sn1.lc }}\">{{ sit.sn1.label }}</text></g><g display=\"{{ sit.sn2.show }}\"><circle cx=\"{{ sit.sn2.x }}\" cy=\"{{ sit.sn2.y }}\" r=\"33\" fill=\"none\" stroke=\"#D23F24\" stroke-width=\"4\" display=\"{{ sit.sn2.ring }}\"></circle><circle cx=\"{{ sit.sn2.x }}\" cy=\"{{ sit.sn2.y }}\" r=\"26\" fill=\"#FFFFFF\" stroke=\"#1E1E1E\" stroke-width=\"2.4\"></circle><text x=\"{{ sit.sn2.x }}\" y=\"{{ sit.sn2.ty }}\" text-anchor=\"middle\" font-size=\"15\" font-weight=\"800\" fill=\"#1E1E1E\">{{ sit.sn2.name }}</text><text x=\"{{ sit.sn2.x }}\" y=\"{{ sit.sn2.ly }}\" text-anchor=\"middle\" font-size=\"14\" font-weight=\"800\" fill=\"{{ sit.sn2.lc }}\">{{ sit.sn2.label }}</text></g><g display=\"{{ sit.sn3.show }}\"><circle cx=\"{{ sit.sn3.x }}\" cy=\"{{ sit.sn3.y }}\" r=\"33\" fill=\"none\" stroke=\"#D23F24\" stroke-width=\"4\" display=\"{{ sit.sn3.ring }}\"></circle><circle cx=\"{{ sit.sn3.x }}\" cy=\"{{ sit.sn3.y }}\" r=\"26\" fill=\"#FFFFFF\" stroke=\"#1E1E1E\" stroke-width=\"2.4\"></circle><text x=\"{{ sit.sn3.x }}\" y=\"{{ sit.sn3.ty }}\" text-anchor=\"middle\" font-size=\"15\" font-weight=\"800\" fill=\"#1E1E1E\">{{ sit.sn3.name }}</text><text x=\"{{ sit.sn3.x }}\" y=\"{{ sit.sn3.ly }}\" text-anchor=\"middle\" font-size=\"14\" font-weight=\"800\" fill=\"{{ sit.sn3.lc }}\">{{ sit.sn3.label }}</text></g></svg><p style=\"margin: 0; font-size: 14px; color: #55534E\">{{ sit.shakeNote }}</p></sc-if>";
const SUM_ROW = "<sc-if value=\"{{ sit.sum }}\"><div class=\"jz-cal-sum\"><sc-for list=\"{{ sit.sum }}\" as=\"sm\" hint-placeholder-count=\"1\"><span class=\"{{ sm.cls }}\">{{ sm.text }}</span></sc-for></div></sc-if>";
const CH3_TEMPLATE = [
  ['说服它：深色框的标题按关卡来（前两章是“原话”，第三章是“你说”）',
    'letter-spacing: 2px">原话</div>', 'letter-spacing: 2px">{{ lv.origLabel }}</div>'],
  ['说服它：较真不信的话（和挑错关一样，画在深色框下面）',
    '<sc-if value="{{ isHunt }}">\n<div class="mo-rise mo-d3" style="display: flex; gap: 8px; align-items: flex-start; margin-top: 4px">',
    '<sc-if value="{{ hasAi }}">\n<div class="mo-rise mo-d3" style="display: flex; gap: 8px; align-items: flex-start; margin-top: 4px">'],
  ['说服它：场景小图（日历和生日蛋糕）',
    '</sc-for></div></sc-if>\n</div>\n<p style="margin: 0; font-size: 16px; line-height: 1.5">{{ lv.scene }}</p>',
    '</sc-for></div></sc-if>\n<sc-if value="{{ scene.cal }}">' + CAL_SVG + '</sc-if><sc-if value="{{ scene.kd }}">' + KD_SVG + '</sc-if><sc-if value="{{ scene.shake }}">' + SHAKE_SVG + '</sc-if>\n</div>\n<p style="margin: 0; font-size: 16px; line-height: 1.5">{{ lv.scene }}</p>'],
  ['说服它：积木区不写组名（理由卡只有一组，框里的格子已经写着“理由”），矮一点免得句子被挡住',
    '<div style="font-size: 15px; font-weight: 800; color: #55534E">{{ gr.title }}</div>',
    '<sc-if value="{{ gr.hasTitle }}"><div style="font-size: 15px; font-weight: 800; color: #55534E">{{ gr.title }}</div></sc-if>'],
  ['说服它：检查按钮叫“说服较真”', 'onClick="{{ check }}">检查</button>', 'onClick="{{ check }}">{{ checkLabel }}</button>'],
  ['说服它：理由卡在积木区两张一行（理由长的关，一张一行会把场景挤出屏幕）',
    '<div data-bank="1" class="mo-tray" style="flex: none;', '<div data-bank="1" class="mo-tray {{ bankCls }}" style="flex: none;'],
  ['说服它：面板里情况图上面那句话（理由不够时是“你看这种情况”，理由不对时是“可是实际上”）',
    '<div style="font-size: 16px; font-weight: 800">你看这种情况：</div>', '<div style="font-size: 16px; font-weight: 800">{{ r.lead }}</div>'],
  ['说服它：面板里的情况图：十二个月的日历，下面写一年几天、礼堂几个人',
    '</sc-if>\n</div>\n<p style="margin: 0; font-size: 16px; line-height: 1.55; color: #55534E">{{ r.sit }}</p>',
    '</sc-if>\n' + CAL_BOARD + KD_BOARD + SHAKE_BOARD + SUM_ROW + '\n</div>\n<p style="margin: 0; font-size: 16px; line-height: 1.55; color: #55534E">{{ r.sit }}</p>'],
  ['说服它：光荣榜那关，关卡页三个人旁边画一颗小星星',
    'stroke-linecap="round"></path></svg></sc-if>\n</div></sc-if>',
    'stroke-linecap="round"></path></svg></sc-if>' + HONOR_ICON + '\n</div></sc-if>'],
  ['说服它：面板里每个人的第三个标签（光荣榜：上没上榜）',
    '{{ pp.t2 }}</span></sc-if></div></sc-for></div></sc-if>',
    '{{ pp.t2 }}</span></sc-if><sc-if value="{{ pp.t3 }}"><span class="{{ pp.c3 }}">' + STAR14 + '{{ pp.t3 }}</span></sc-if></div></sc-for></div></sc-if>'],
];
// 情况图里第 22–25 关的板子（接在日历后面，写进 sitVM）
const CH3_SIT = "    v.vKd = P.view === 'kd'; v.vShake = P.view === 'shake'; v.sum = null;\n    var inl = function (l, x) { return (l || []).indexOf(x) > -1; };\n    if (f.honor) v.people = f.honor.people.map(function (p, k) {\n      return { name: LB.people[k], hair: HAIR[k].d, hf: HAIR[k].f, cls: 'jz-pers' + (inl(f.honor.hl, k) ? ' is-hl' : ''), icClock: true,\n        t1: p.late ? '迟到了' : '准时到', c1: 'jz-tag' + (p.late ? ' is-on' : ''), t2: p.paid ? '交了罚款' : '没交罚款', c2: 'jz-tag' + (p.paid ? ' is-on' : ''),\n        t3: p.honor ? '上了光荣榜' : '没上光荣榜', c3: 'jz-tag' + (p.honor ? ' is-on' : '') };\n    });\n    if (f.count) {\n      v.people = f.count.counts.map(function (n, k) {\n        var hr = HAIR4[k] || HAIR4[0];\n        return { name: f.count.names[k], hair: hr.d, hf: hr.f, cls: 'jz-pers' + (inl(f.count.hl, k) ? ' is-hl' : ''), icTrash: true, t1: '倒了 ' + n + ' 次', c1: 'jz-tag', t2: '' };\n      });\n      v.sum = f.count.sum.map(function (x) { return { text: x.text, cls: 'jz-tag' + (x.hl ? ' is-hl' : '') }; });\n    }\n    if (v.vKd) { v.kdCols = '64px repeat(3, 62px)'; v.kdDoors = []; v.kdRows = []; }\n    if (f.kd) {\n      var kd = f.kd, ds = [], ks = [];\n      for (var d = 0; d < kd.doors; d++) ds.push(d);\n      for (var q = 0; q < kd.keys; q++) ks.push(q);\n      v.kdCols = '64px repeat(' + kd.doors + ', ' + (kd.doors > 3 ? 54 : 62) + 'px)';\n      v.kdDoors = ds.map(function (d) { return { d: (d + 1) + ' 号门', cls: 'jz-gd' + (inl(kd.hlDoors, d) ? ' is-hl' : '') }; });\n      v.kdRows = ks.map(function (k) {\n        return { k: '钥匙 ' + 'ABCD'.charAt(k), cls: 'jz-gk' + (inl(kd.hlKeys, k) ? ' is-hl' : ''), cells: ds.map(function (d) {\n          var on = !!kd.opens[k][d], hc = (kd.hlCells || []).some(function (c) { return c[0] === k && c[1] === d; });\n          return { open: on, shut: !on, cls: 'jz-cell ' + (on ? 'is-open' : 'is-shut') + (hc ? ' is-hl' : '') };\n        }) };\n      });\n    }\n    if (v.vShake) {\n      var SP = [[70, 54], [230, 54], [230, 160], [70, 160]], PR = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]], sh = f.shake || { names: [], events: [], wrote: [], hl: [] };\n      [0, 1, 2, 3].forEach(function (k) {\n        var on = k < sh.names.length, hl = on && inl(sh.hl, k);\n        v['sn' + k] = { show: on ? 'inline' : 'none', x: SP[k][0], y: SP[k][1], ty: SP[k][1] + 5, name: on ? sh.names[k] : '', ring: hl ? 'inline' : 'none',\n          ly: k < 2 ? SP[k][1] - 36 : SP[k][1] + 48, label: on ? '记 ' + sh.wrote[k] + ' 次' : '', lc: hl ? '#B23219' : '#55534E' };\n      });\n      PR.forEach(function (pr, n) {\n        var a = SP[pr[0]], b = SP[pr[1]], on = sh.events.some(function (g) { return g.length === 2 && g.indexOf(pr[0]) > -1 && g.indexOf(pr[1]) > -1; });\n        v['sh' + n] = { d: 'M' + a[0] + ' ' + a[1] + ' L' + b[0] + ' ' + b[1], show: on ? 'inline' : 'none' };\n      });\n      var g3 = sh.events.filter(function (g) { return g.length > 2; })[0];\n      v.stri = g3 ? { show: 'inline', pts: g3.map(function (k) { return SP[k].join(','); }).join(' ') } : { show: 'none', pts: '0,0 1,0 0,1' };\n      v.shakeNote = g3 ? '连线是两个人握了一次手；红框里是三个人叠手“握”的那一次。' : '每条连线是两个人握了一次手，旁边是各人记下的次数。';\n    }";
const CH3_LOGIC = [
  ['说服它：预设画面（?s=L21、L21-false、L21-short、L21-pass）',
    '  function play(rec, g, k) {',
    "  SOL.L21 = [['c1', 'c4', null], ['c1', 'c2', null]]; SECS.L21 = 150;\n"
      + "  PRE['L21-false'] = { place: ['c3', 'c1', null], check: true }; PRE['L21-short'] = { place: ['c1', 'c4', null], check: true };\n"
      + "  PRE['L21-pass'] = { place: ['c1', 'c2', null], check: true };\n"
      + "  SOL.L22 = [['h4', 'h1', null], ['h1', 'h2', 'h3']]; SECS.L22 = 130;\n"
      + "  PRE['L22-unsure'] = { place: ['h4', 'h1', null], check: true }; PRE['L22-short'] = { place: ['h1', 'h2', null], check: true };\n"
      + "  PRE['L22-pass'] = { place: ['h1', 'h2', 'h3'], check: true };\n"
      + "  SOL.L23 = [['t3', 't2', null], ['t1', 't2', null]]; SECS.L23 = 110;\n"
      + "  PRE['L23-false'] = { place: ['t4', 't1', null], check: true }; PRE['L23-unsure'] = { place: ['t5', 't1', null], check: true };\n"
      + "  PRE['L23-short'] = { place: ['t1', 't3', null], check: true }; PRE['L23-short2'] = { place: ['t3', 't2', null], check: true };\n"
      + "  PRE['L23-pass'] = { place: ['t1', 't2', null], check: true };\n"
      + "  SOL.L24 = [['k1', 'k2', null], ['k1', 'k2', 'k3']]; SECS.L24 = 140;\n"
      + "  PRE['L24-false'] = { place: ['k4', null, null], check: true }; PRE['L24-unsure'] = { place: ['k5', 'k2', null], check: true };\n"
      + "  PRE['L24-short'] = { place: ['k1', 'k2', null], check: true }; PRE['L24-short2'] = { place: ['k2', 'k3', null], check: true };\n"
      + "  PRE['L24-pass'] = { place: ['k1', 'k2', 'k3'], check: true };\n"
      + "  SOL.L25 = [['s2', 's4', null], ['s1', 's2', null]]; SECS.L25 = 160;\n"
      + "  PRE['L25-unsure'] = { place: ['s6', 's1', null], check: true }; PRE['L25-short'] = { place: ['s2', 's4', null], check: true };\n"
      + "  PRE['L25-short2'] = { place: ['s1', 's3', null], check: true }; PRE['L25-pass'] = { place: ['s1', 's2', 's3'], check: true };\n"
      + '  function play(rec, g, k) {'],
  ['说服它：情况图里的日历',
    "vRain: P.view === 'rain' };",
    "vRain: P.view === 'rain', vCal: P.view === 'cal' };\n"
      + "    if (v.vCal) { v.months = []; v.yearText = ''; v.peopleText = ''; v.yearCls = 'jz-tag'; v.peopleCls = 'jz-tag'; v.showPeople = false; }\n"
      + "    if (f.cal) {\n"
      + "      v.months = f.cal.months.map(function (m) { return { name: m.name, days: m.days + ' 天', cls: 'jz-mon' + (m.hl ? ' is-hl' : '') }; });\n"
      + "      v.yearText = f.cal.yearText; v.yearCls = 'jz-tag' + (f.cal.hlYear ? ' is-hl' : '');\n"
      + "      v.peopleText = f.cal.peopleText; v.peopleCls = 'jz-tag' + (f.cal.hlPeople ? ' is-hl' : ''); v.showPeople = !!f.cal.showPeople;\n"
      + "    }\n"
      + CH3_SIT],
  ['说服它：还没有结果时的空日历',
    "rain: { rain: [0, 0, 0], wet: [0, 0, 0] } }[P.view]; }",
    "rain: { rain: [0, 0, 0], wet: [0, 0, 0] }, cal: { cal: null }, honor: {}, count: {}, kd: {}, shake: {} }[P.view]; }"],
  ['说服它：积木区的组名可以不写', "return { title: gr.name, cls: 'jz-group is-g' + gr.index,", "return { title: gr.name, hasTitle: !!gr.name, cls: 'jz-group is-g' + gr.index,"],
  ['说服它：深色框的标题', "original: P.original, task: P.task,", "original: P.original, origLabel: P.origLabel || '原话', task: P.task,"],
  ['说服它：场景小图', "late: P.view === 'late', rain: P.view === 'rain',", "late: P.view === 'late', rain: P.view === 'rain', cal: P.view === 'cal', honor: P.view === 'honor', kd: P.view === 'kd', shake: P.view === 'shake',"],
  ['说服它：光荣榜、倒垃圾两关，关卡页也画三个人；倒垃圾用垃圾桶的小图',
    "people: /trash|gifts|late/.test(P.view), trash: P.view === 'trash',",
    "people: /trash|gifts|late|honor|count/.test(P.view), trash: P.view === 'trash' || P.view === 'count',"],
  ['说服它：第四个人（小华）的发型',
    "  // 送礼物：三个人的位置（viewBox 300×250）和六条箭头",
    "  var HAIR4 = HAIR.concat([{ d: 'M14 18 Q13 5 24 5 Q35 5 34 18 L30 13 L26 15 L22 12 L18 15 Z', f: '#1E1E1E' }]);\n  // 送礼物：三个人的位置（viewBox 300×250）和六条箭头"],
  ['说服它：较真不信的话、检查按钮的字',
    'isBuild: isBuild, isHunt: isHunt,',
    "isBuild: isBuild, isHunt: isHunt, hasAi: isHunt || !!(isLevel && P.cmd), checkLabel: P.checkLabel || '检查', bankCls: isLevel && P.cmd ? 'is-cmd-bank' : '',"],
  // 理由卡在积木区是两行的小卡，放进框里是一行的长条：飞进框里、拖进框里、滑回积木区时，大小跟着变，
  // 直接落在它最后的位置上（框里靠左），不再先落在格子正中、再跳到左边。
  ['说服它：量理由卡放进框里以后的位置和大小',
    '  function tapBank(c, id, el) {',
    `  function pillIn(root, t, P, id) {
    var bl = P.blocks.filter(function (b) { return b.id === id; })[0];
    if (!t || !bl) return null;
    var m = document.createElement('button');
    m.className = 'jz-blk is-in g' + bl.groupIndex;
    m.textContent = bl.text;
    m.style.cssText = 'position: absolute; left: 0; top: 0; visibility: hidden; animation: none';
    t.appendChild(m);
    var f = frame(root), mr = m.getBoundingClientRect();
    t.removeChild(m);
    var s = rel(f, t.getBoundingClientRect()), w = mr.width / f.s, h = mr.height / f.s;
    return { x: s.x + 4, y: s.y + (s.h - h) / 2, w: w, h: h };
  }
  function tapBank(c, id, el) {`],
  ['说服它：点理由卡，飞到它在框里的位置，大小跟着变',
    "var f = frame(root), a = rel(f, el.getBoundingClientRect()), b = rel(f, t.getBoundingClientRect());\n    mut(c, function (g2) { g2.fly = { id: id, x: a.x, y: a.y, w: a.w, h: a.h, go: false }; });",
    "var f = frame(root), a = rel(f, el.getBoundingClientRect()), b = rel(f, t.getBoundingClientRect()), e = P.cmd ? pillIn(root, t, P, id) : null;\n    mut(c, function (g2) { g2.fly = { id: id, x: a.x, y: a.y, w: a.w, h: a.h, go: false }; });"],
  ['说服它：点理由卡飞进框里的落点',
    "mut(c, function (g2) { g2.fly = { id: id, x: b.x + (b.w - a.w) / 2, y: b.y + (b.h - a.h) / 2, w: a.w, h: a.h, go: true }; });",
    "mut(c, function (g2) { g2.fly = e ? { id: id, x: e.x, y: e.y, w: e.w, h: e.h, go: true } : { id: id, x: b.x + (b.w - a.w) / 2, y: b.y + (b.h - a.h) / 2, w: a.w, h: a.h, go: true }; });"],
  ['说服它：拖着松手，落进框里或滑回积木区，都落在最后的位置上',
    "    var r = rel(frame(root), t.getBoundingClientRect());\n    mut(c, function (g) { g.drag = null; g.fly = { id: id, from: from, to: into ? to : null, x: r.x + (r.w - box.w) / 2, y: r.y + (r.h - box.h) / 2, w: box.w, h: box.h, go: true }; });",
    "    var r = rel(frame(root), t.getBoundingClientRect()), e = P.cmd ? (into ? pillIn(root, t, P, id) : r) : null;\n    mut(c, function (g) { g.drag = null; g.fly = e ? { id: id, from: from, to: into ? to : null, x: e.x, y: e.y, w: e.w, h: e.h, go: true } : { id: id, from: from, to: into ? to : null, x: r.x + (r.w - box.w) / 2, y: r.y + (r.h - box.h) / 2, w: box.w, h: box.h, go: true }; });"],
  ['说服它：换下来的理由卡滑回积木区时，变回积木区里的大小',
    "var r = rel(frame(root), el.getBoundingClientRect()), ex = r.x + (r.w - start.w) / 2, ey = r.y + (r.h - start.h) / 2;",
    "var r = rel(frame(root), el.getBoundingClientRect()), cmd = !!LV[S(c).cur].cmd, ex = cmd ? r.x : r.x + (r.w - start.w) / 2, ey = cmd ? r.y : r.y + (r.h - start.h) / 2;"],
  ['说服它：换下来的理由卡，落点的大小',
    "return q.n !== n ? q : Object.assign({}, q, { x: ex, y: ey, fx: start.x - ex, fy: start.y - ey, go: true });",
    "return q.n !== n ? q : Object.assign({}, q, { x: ex, y: ey, fx: start.x - ex, fy: start.y - ey, go: true }, cmd ? { w: r.w, h: r.h } : {});"],
  ['说服它：积木区里的理由卡在该折行的地方折行',
    "return { id: b.id, text: b.text, used: used, cls: 'jz-blk g' + b.groupIndex + (used ? ' is-used' : ''),",
    "return { id: b.id, text: P.cmd && b.wrap ? b.wrap : b.text, used: used, cls: 'jz-blk g' + b.groupIndex + (used ? ' is-used' : ''),"],
  ['说服它：悬空的理由卡也在该折行的地方折行',
    "v.ghost = gp ? { show: true, text: P.blocks.filter(function (b) { return b.id === gp.id; })[0].text,",
    "v.ghost = gp ? { show: true, text: (function (b) { return P.cmd && b.wrap ? b.wrap : b.text; })(P.blocks.filter(function (b) { return b.id === gp.id; })[0]),"],
  ['说服它：悬空的理由卡字可以折行',
    "cls: 'jz-blk jz-ghost g' + gi[gp.id] + (dg ? ' is-lift' : ''),",
    "cls: 'jz-blk jz-ghost g' + gi[gp.id] + (dg ? ' is-lift' : '') + (P.cmd ? ' is-wrap' : ''),"],
  ['说服它：飞着的理由卡，大小也跟着变',
    "tr: fl && fl.go ? 'transform 0.17s ease-out, box-shadow 0.17s ease-out' : 'none'",
    "tr: fl && fl.go ? 'transform 0.17s ease-out, box-shadow 0.17s ease-out' + (P.cmd ? ', width 0.17s ease-out, height 0.17s ease-out' : '') : 'none'"],
  ['说服它：滑回去的理由卡字可以折行',
    "cls: 'jz-blk jz-ghost jz-bump g' + gi[q.id] + (q.go ? ' mo-knock' : ''),",
    "cls: 'jz-blk jz-ghost jz-bump g' + gi[q.id] + (q.go ? ' mo-knock' : '') + (P.cmd ? ' is-wrap' : ''),"],
  ['说服它：滑回去的理由卡也在该折行的地方折行',
    "return { key: 'k' + q.n, text: t ? t.text : '',",
    "return { key: 'k' + q.n, text: t ? (P.cmd && t.wrap ? t.wrap : t.text) : '',"],
  ['说服它：理由格每格占一整行',
    "var cls = 'jz-slot ' + (shown ? 'is-filled' : 'is-empty') + (bps.some(",
    "var cls = 'jz-slot ' + (shown ? 'is-filled' : 'is-empty') + (P.cmd ? ' is-why' : '') + (bps.some("],
  ['说服它：面板里“你说”和情况图上面那句话',
    "mine: r.sentence ? '你的句子：「' + r.sentence + '」' : '',",
    "mine: r.sentence ? (r.mineLabel || '你的句子') + '：「' + r.sentence + '」' : '', lead: r.lead || '你看这种情况：',"],
  ['说服它：面板里每条理由一行、结论一行', "var pair = r && !r.pass ? [r.original, r.yours || r.ai] : [];", "var pair = r && !r.pass ? (r.rows || [r.original, r.yours || r.ai]) : [];"],
  ['说服它：结果面板加 is-cmd（Lean 证明按行显示）',
    "v.shCaught ? 'is-caught' : 'is-miss') + (g.closing ? ' is-closing' : '');",
    "v.shCaught ? 'is-caught' : 'is-miss') + (g.closing ? ' is-closing' : '') + (isLevel && P.cmd ? ' is-cmd' : '');"],
  ['说服它：结束页问“更喜欢哪种关”时，多一个“说服较真”',
    "v.q1 = opts('prefer', ['把话说准', '挑较真的错', '差不多']);",
    "v.q1 = opts('prefer', LV.some(function (Q) { return Q.cmd; }) ? ['把话说准', '挑较真的错', '说服较真', '差不多'] : ['把话说准', '挑较真的错', '差不多']);"],
];

// 第四章 AI 关（2026-12-19 接上）：AI 关是另一个网页（play.s2i2.si/jiaozhen/ai，见 src/ai/page.js），完整版第 25 关过了点“下一关”
// 直接去那里接着玩，AI 关最后一关过了点“看看成绩”回到这里的结束页（地址后面带 #end）。结束页、进度圆点和“复制结果”把 AI 关也算上
// （AI 关的成绩 AI 页记在浏览器的 jiaozhen_ai_rec 里，这里只读），“换下一位试玩者”连 AI 关的记录一起清掉。
// 只有打包时给了 JZ_AI_LEVELS（build/build-full.mjs 给：[{ id, n, name, tag }]）才打这几处补丁、加 JZNEXT；
// 网页里还要有 <meta name="jz-ai-page" content="AI 关网页的地址">（cloudflare/scripts/build-site.mjs、server/server.mjs 放游戏时加）
// 才接上：双击打开的文件、claude.ai 上的页面、?s= 预览照旧 25 关就到结束页。二十关的试玩版不受影响。
const AI_LEVELS = process.env.JZ_AI_LEVELS ? JSON.parse(process.env.JZ_AI_LEVELS) : [];
const AI_LINK_LOGIC = [
  ['第 25 关之后：有没玩完的 AI 关就去 AI 关的网页，都玩完了才到结束页',
    "    if (g.cur < LV.length - 1) enter(c, g.cur + 1);\n    else mut(c, function (g2) { g2.screen = 'end'; g2.code = false; });",
    "    if (g.cur < LV.length - 1) enter(c, g.cur + 1);\n    else if (!JZNEXT.go()) mut(c, function (g2) { g2.screen = 'end'; g2.code = false; });"],
  ['第 25 关过关面板的按钮：后面还有 AI 关时写“下一关”',
    "v.nextLabel = i === LV.length - 1 ? '看看成绩' : '下一关';",
    "v.nextLabel = i === LV.length - 1 && !JZNEXT.open() ? '看看成绩' : '下一关';"],
  ['开始页：前 25 关都玩完了、AI 关还没玩完，按钮写“继续第 26 关”',
    "startLabel: !D.startedAt ? '开始' : nx < 0 ? '看看成绩' : '继续第 ' + (nx + 1) + ' 关',",
    "startLabel: !D.startedAt ? '开始' : nx < 0 ? (JZNEXT.open() ? '继续第 ' + JZNEXT.open().n + ' 关' : '看看成绩') : '继续第 ' + (nx + 1) + ' 关',"],
  ['开始页：点“继续第 26 关”去 AI 关的网页',
    "startGame: function () { var n = nextOpen(c._rec); if (n < 0) mut(c, function (g2) { g2.screen = 'end'; }); else enter(c, n); },",
    "startGame: function () { var n = nextOpen(c._rec); if (n < 0) { if (!JZNEXT.go()) mut(c, function (g2) { g2.screen = 'end'; }); } else enter(c, n); },"],
  // 2026-12-21 起有了选关页，可以跳着玩：最后一关过了点“看看成绩”，前面还有没玩完的关也打开结束页（标题写还有几关没玩完，见 SELECT_LOGIC），
  // 不再回开始页
  ['从 AI 关回来（地址带 #end）：打开结束页',
    "rec.setSurvey('prefer', '挑较真的错'); rec.setSurvey('more', '想'); }\n    return g;",
    "rec.setSurvey('prefer', '挑较真的错'); rec.setSurvey('more', '想'); }\n    if (ini === 'start' && JZNEXT.wantEnd()) g.screen = 'end';\n    return g;"],
  ['结束页：通过了几关、进度圆点把 AI 关也算上（一行放不下时分两行：前两章一行，第三、四章一行，样式见下面的 AI_CSS）',
    "    if (g.screen === 'end') {\n      var passed = LV.filter(function (Q) { return D.levels[Q.id].passed; }).length;",
    "    if (g.screen === 'end') {\n      var passed = LV.filter(function (Q) { return D.levels[Q.id].passed; }).length + JZNEXT.passed();\n      v.dots = v.dots.concat(JZNEXT.dots());\n"
      + "      if (v.dots.length > 24) { v.dots.splice(20, 0, { cls: 'jz-dot-br', done: false, skip: false }); v.dotsCls = 'jz-dots is-many is-two'; }"],
  ['结束页：成绩表后面接上 AI 关，全过了才盖章',
    "      v.allPassed = passed === LV.length; v.notAll = !v.allPassed;",
    "      v.endRows = v.endRows.concat(JZNEXT.rows());\n      v.allPassed = passed === LV.length + JZNEXT.count(); v.notAll = !v.allPassed;"],
  ['结束页标题的关数算上 AI 关（“二十六关都玩完了！”）',
    "})(LV.length) + '关都玩完了！';",
    "})(LV.length + JZNEXT.count()) + '关都玩完了！';"],
  ['结束页问“哪种关更好玩”：第四章每种关多一个选项（“AI 关”“找反例”，就是各关的 tag）',
    "v.q1 = opts('prefer', LV.some(function (Q) { return Q.cmd; }) ? ['把话说准', '挑较真的错', '说服较真', '差不多'] : ['把话说准', '挑较真的错', '差不多']);",
    "v.q1 = opts('prefer', JZNEXT.count() ? ['把话说准', '挑较真的错', '说服较真'].concat(JZNEXT.tags(), ['差不多']) : LV.some(function (Q) { return Q.cmd; }) ? ['把话说准', '挑较真的错', '说服较真', '差不多'] : ['把话说准', '挑较真的错', '差不多']);"],
  ['“复制结果”接上 AI 关的成绩（复制不了时显示的文字也一样）',
    "v.copyText = g.copyBox ? rec.text() : '';",
    "v.copyText = g.copyBox ? JZNEXT.text(rec.text()) : '';"],
  ['“复制结果”接上 AI 关的成绩',
    "        var text = c._rec.text();",
    "        var text = JZNEXT.text(c._rec.text());"],
  ['“换下一位试玩者”（开始页和结束页）：AI 关的记录一起清掉',
    "clearTimeout(c._t2); c._rec = JZSTORE.fresh(); c.setState({ g: freshGame() });",
    "clearTimeout(c._t2); JZNEXT.clear(); c._rec = JZSTORE.fresh(); c.setState({ g: freshGame() });", 2],
  ['从 AI 页点进度点回来（地址带 #select，见 src/ai/page.js）：打开选关页，“返回”回开始页',
    "    if (ini === 'start' && JZNEXT.wantEnd()) g.screen = 'end';\n    return g;",
    "    if (ini === 'start' && JZNEXT.wantEnd()) g.screen = 'end';\n"
      + "    if (ini === 'start' && JZNEXT.wantSelect()) { g.screen = 'select'; g.selFrom = 'start'; c._selScroll = true; }\n    return g;"],
];

// 选关页（2026-12-21 起设计稿里有了：一行一关，开始页、关卡页右上角的进度点、结束页三个入口）。设计稿的选关页用一份写死的
// 32 关清单（SEL.levels）和六关原型换算的进度（SEL_PROTO）；落地时换成这个网页真有的关和真记录：
//   列哪些关：LV（二十关版 20 关，完整版 25 关），加上接得上的第四章（JZNEXT.list()：网页里有 jz-ai-page 时第 26–32 关）；
//     一关都没有的章不画。关名、玩法照关卡数据（和设计稿那份一样）。?s=select-new / select-mid / select-done 照旧用设计稿的三种进度。
//   进度：前几章看这里的记录，第四章看 AI 页记的（JZNEXT.stat）；“下一关”就是开始页“继续第 N 关”的那一关。
//   点一关：前几章进那一关（玩过了、跳过了的关从头再来一遍；没玩完的照原样接着玩），第四章去 AI 页的那一关（?l=关卡 id）。
//   过了的关再玩一遍，记录不变，还算通过；跳过的关回来做对了，算通过（src/engine.mjs 的 recorder）。
//   跳着玩到最后一关（第 20 / 25 / 32 关）过了，点“看看成绩”照样到结束页；还有没玩完的关时标题写“还有 N 关没玩完”。
const SELECT_LOGIC = [
  ['选关页：列这个网页真有的关，进度看真记录',
    "  var SEL_PROTO = [1, 2, 3, 4, 9, 10];\n"
      + "  function selProgressLive(rec) { // 用这 6 关的真记录换算成选关页的进度\n"
      + "    var pr = { passed: [], skipped: [], next: null };\n"
      + "    LV.forEach(function (P, k) { var R = rec.data.levels[P.id]; if (R.passed) pr.passed.push(SEL_PROTO[k]); else if (R.skipped) pr.skipped.push(SEL_PROTO[k]); });\n"
      + "    var nx = nextOpen(rec);\n"
      + "    pr.next = nx < 0 ? null : SEL_PROTO[nx];\n"
      + "    return pr;\n  }",
    `  function selList() { // 这个网页真有的关：前几章（LV），加上接得上的第四章（在 AI 页，点了去那一页）
    var more = window.JZNEXT ? window.JZNEXT.list() : [];
    return LV.map(function (P) { return { n: P.n, name: P.name, mode: P.tag }; })
      .concat(more.map(function (Q) { return { n: Q.n, name: Q.name, mode: Q.tag }; }));
  }
  function selProgressLive(rec) { // 真记录换算成选关页的进度：前几章看这里的记录，第四章看 AI 页记的
    var pr = { passed: [], skipped: [], next: null }, X = window.JZNEXT;
    LV.forEach(function (P) { var R = rec.data.levels[P.id]; if (R.passed) pr.passed.push(P.n); else if (R.skipped) pr.skipped.push(P.n); });
    if (X && X.on) X.list().forEach(function (Q) { var x = X.stat(Q.id); if (x.passed) pr.passed.push(Q.n); else if (x.skipped) pr.skipped.push(Q.n); });
    var nx = nextOpen(rec), ai = nx < 0 && X ? X.open() : null;
    pr.next = nx > -1 ? LV[nx].n : ai ? ai.n : null;
    return pr;
  }`],
  ['选关页：每章列的是真有的关',
    "    var pr = prog || SEL.progress[key] || SEL.progress['select-new'];",
    "    var pr = prog || SEL.progress[key] || SEL.progress['select-new'], LIST = selList();"],
  ['选关页：“已通过 N / 共几关”按真有的关算',
    "      passedLine: '已通过 ' + pr.passed.length + ' / ' + SEL.levels.length + ' 关',",
    "      passedLine: '已通过 ' + LIST.filter(function (L) { return pr.passed.indexOf(L.n) > -1; }).length + ' / ' + LIST.length + ' 关',"],
  ['选关页：一关都没有的章不画（二十关版只有两章，双击打开的完整版没有第四章）',
    "      chapters: SEL.chapters.map(function (ch) {\n"
      + "        return { title: ch.title, range: ch.range, note: ch.note, levels: SEL.levels.filter(function (L) { return L.n >= ch.from && L.n <= ch.to; }).map(function (L) {",
    "      chapters: SEL.chapters.filter(function (ch) { return LIST.some(function (L) { return L.n >= ch.from && L.n <= ch.to; }); }).map(function (ch) {\n"
      + "        return { title: ch.title, range: ch.range, note: ch.note, levels: LIST.filter(function (L) { return L.n >= ch.from && L.n <= ch.to; }).map(function (L) {"],
  ['选关页：点一关就进去；第四章的关去 AI 页',
    "  function goSel(c, n) { // 点一关：进去；过了的关重玩一遍（这一关的界面从头来，记录里还算通过）\n"
      + "    var k = SEL_PROTO.indexOf(n);\n"
      + "    if (k < 0) return;\n"
      + "    c._rec.enter(LV[k].id);\n"
      + "    mut(c, function (g) { g.lv = g.lv.slice(); g.lv[k] = freshLevel(LV[k]); g.screen = 'level'; g.cur = k; g.code = false; g.drag = null; g.fly = null; });\n"
      + "  }",
    "  function goSel(c, n) { // 点一关：进去（玩过了、跳过了的关从头再来一遍，见 enter）；第四章的关去 AI 页的那一关\n"
      + "    var k = -1;\n"
      + "    LV.forEach(function (P, j) { if (P.n === n) k = j; });\n"
      + "    if (k > -1) enter(c, k);\n"
      + "    else if (window.JZNEXT) window.JZNEXT.goLevel(n);\n"
      + "  }"],
  // 有了选关页，玩过的关也进得去了（选关页点进去，或者重玩一关以后点“下一关”）：这一关已经过了、跳过了，界面从头来；
  // 还没玩完的关照原样接着玩
  ['进一关时，玩过了、跳过了的关从头再来',
    "  function enter(c, i) { c._rec.enter(LV[i].id); mut(c, function (g) { g.screen = 'level'; g.cur = i;",
    "  function enter(c, i) { c._rec.enter(LV[i].id); mut(c, function (g) { if (g.lv[i].done) g.lv[i] = freshLevel(LV[i]); g.screen = 'level'; g.cur = i;"],
  // 跳着玩到最后一关，过了点“看看成绩”也到结束页：前面还有没玩完的关（没过也没跳过），标题不写“都玩完了”，写还有几关没玩完
  ['结束页：还有没玩完的关时，标题写“还有 N 关没玩完”',
    "      v.endTitleFs = v.endTitle.length > 8 ? 28 : 30;",
    "      var left = LV.filter(function (Q) { var R = D.levels[Q.id]; return !R.passed && !R.skipped; }).length + (window.JZNEXT && window.JZNEXT.left ? window.JZNEXT.left() : 0);\n"
      + "      if (left) v.endTitle = '还有 ' + left + ' 关没玩完';\n"
      + "      v.endTitleFs = v.endTitle.length > 8 ? 28 : 30;"],
];

// 卡住时的引导（2026-12-22 加的。12-19 的试玩汇总里 25 关没人点过提示，第 15、20 关有人一上来就摆错）：
//   1. 同一关错了两次（这一趟进关以后），答错了的面板里主动问“卡住了？要不要看一条提示？”，还有没看的提示才问；
//      点“看提示”，下一条提示就出在面板里，关卡页的提示框也多一条（和点下面的“提示”按钮一样记一次，另记 hintsFromAsk）。
//   2. 挑错关没抓到时，有的关（第 15、20 关，见 src/levels.mjs 的 nudge）在“两句话都……看不出区别”后面多一句引导，加粗。
// 样式在 src/d/motion.css 末尾（.jz-ask、.jz-nudge）。AI 页（src/ai/page.js）也问，样子一样。
const ASK = '<sc-if value="{{ ask.show }}"><div class="jz-ask{{ ask.cls }}" aria-live="polite"><sc-if value="{{ ask.q }}"><span class="jz-ask-q">{{ ask.text }}</span>'
  + '<button type="button" class="a-btn jz-ask-btn" onClick="{{ ask.take }}">看提示</button></sc-if><sc-if value="{{ ask.a }}"><p class="jz-ask-a">{{ ask.text }}</p></sc-if></div></sc-if>';
const STUCK_TEMPLATE = [
  ['答错了（说准它、说服较真）：错了两次就问要不要看提示',
    '{{ r.summary }}</p><button type="button" class="a-btn a-main" style="width: 100%" onClick="{{ retry }}">再改改</button>',
    '{{ r.summary }}</p>' + ASK + '<button type="button" class="a-btn a-main" style="width: 100%" onClick="{{ retry }}">再改改</button>'],
  ['没抓到（挑错）：有引导的关多说一句；错了两次就问要不要看提示',
    '{{ r.summary }}</p><button type="button" class="a-btn a-main" style="width: 100%" onClick="{{ retry }}">再试试</button>',
    '{{ r.summary }}<sc-if value="{{ r.hasNudge }}"><b class="jz-nudge">{{ r.nudge }}</b></sc-if></p>' + ASK
      + '<button type="button" class="a-btn a-main" style="width: 100%" onClick="{{ retry }}">再试试</button>'],
];
const STUCK_LOGIC = [
  ['没抓到时的引导', "summary: r.summary || '',", "summary: r.summary || '', nudge: r.nudge || '', hasNudge: !!r.nudge,"],
  ['同一关错了两次：面板里问要不要看提示；点了，下一条提示出在面板里',
    '    v.retry = function () { closeSheet(c, function () { mut(c, function (g2, L2) { if (!L2.done) L2.sheet = null; }); }); };',
    `    v.retry = function () { closeSheet(c, function () { mut(c, function (g2, L2) { if (!L2.done) L2.sheet = null; }); }); };
    var asked = sh && sh.asked, wrong = v.shCaught || v.shMiss; // asked：这个面板里看了第几条提示
    v.ask = { show: !!(wrong && (asked || (L.fails >= 2 && L.hints < P.hints.length))), q: !asked, a: !!asked, cls: asked ? ' is-open' : '',
      text: asked ? '提示 ' + asked + '：' + P.hints[asked - 1] : '卡住了？要不要' + (L.hints ? '再' : '') + '看一条提示？',
      take: function () {
        var g2 = S(c), L2 = g2.lv[g2.cur], P2 = LV[g2.cur];
        if (!L2.sheet || L2.sheet.asked || L2.hints >= P2.hints.length) return;
        c._rec.hint(P2.id, 'ask');
        mut(c, function (g3, L3) { L3.hints += 1; L3.sheet = Object.assign({}, L3.sheet, { asked: L3.hints }); });
      } };`],
];

// 结束页的进度圆点一行最多放 24 个（框宽 350，左边是返回按钮）：多了就在第 20 关后面换行
const AI_CSS = `/* ---- 第四章 AI 关（build/build-d.mjs 的 AI_LINK_LOGIC）：结束页的进度圆点分两行 ---- */
.jd .jz-dots.is-two { flex-wrap: wrap; justify-content: flex-end; row-gap: 6px; }
.jd .jz-dots .jz-dot-br { flex-basis: 100%; height: 0; }`;

// 每日一题（2026-12-23 起，网页是 build/build-daily.mjs 打的，网站上是 /jiaozhen/daily）：开始页“开始”“选关”下面一个白按钮“每日一题”。
// 和 AI 关一样，只有完整版（打包时给了 JZ_AI_LEVELS）才加，网页里还要有 <meta name="jz-daily-page" content="每日一题的地址">
// （cloudflare/scripts/build-site.mjs 加）才露出来：双击打开的文件、claude.ai 上的页面、?s= 预览都没有这个按钮。
// “换下一位试玩者”时每日一题的成绩（jiaozhen_daily_rec）也一起清掉（见下面 JZNEXT.clear）。
const DAILY_TEMPLATE = [
  ['开始页：“开始”“选关”下面放“每日一题”',
    '<button type="button" class="a-btn jz-sel-startbtn" onClick="{{ openSelect }}">选关</button>\n</div>\n<sc-if value="{{ hasRecord }}">',
    '<button type="button" class="a-btn jz-sel-startbtn" onClick="{{ openSelect }}">选关</button>\n</div>\n'
      + '<sc-if value="{{ dailyOn }}"><a class="a-btn jz-daily-btn" href="{{ dailyHref }}">'
      + '<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="12" height="11.2" rx="1.2"/><path d="M2 6.6 H14 M5.2 1.6 V4.2 M10.8 1.6 V4.2"/></g><circle cx="8" cy="10.4" r="1.6" fill="#D23F24"/></svg>'
      + '每日一题</a></sc-if>\n<sc-if value="{{ hasRecord }}">'],
];
const DAILY_LOGIC = [
  ['开始页的“每日一题”按钮：网页里有 jz-daily-page 才露出来',
    "    v.hasRecord = !!D.startedAt;\n",
    "    v.hasRecord = !!D.startedAt;\n    v.dailyHref = JZNEXT.daily(); v.dailyOn = !!v.dailyHref;\n"],
];
const DAILY_CSS = `/* ---- 每日一题（build/build-d.mjs 的 DAILY_TEMPLATE）：开始页“开始”“选关”下面的白按钮 ---- */
.jd .jz-daily-btn { flex: none; display: flex; align-items: center; justify-content: center; gap: 8px; margin-top: 10px; height: 48px; text-decoration: none; }
.jd .jz-daily-btn:focus-visible { outline: 3px solid #D23F24; outline-offset: 2px; }`;

const dc = convertDc(patch(read('src/d/design/D-Game.dc.html'), [...TEMPLATE_PATCHES, ...MOTION_TEMPLATE, ...CH3_TEMPLATE, ...STUCK_TEMPLATE, ...(AI_LEVELS.length ? DAILY_TEMPLATE : [])], 'D-Game.dc.html'));
const game = patch(read('src/d/design/jz-game.js'), [...LOGIC_PATCHES, ...MOTION_LOGIC, ...CH3_LOGIC, ...(AI_LEVELS.length ? AI_LINK_LOGIC : []), ...SELECT_LOGIC, ...STUCK_LOGIC, ...(AI_LEVELS.length ? DAILY_LOGIC : [])], 'jz-game.js');
// 设计稿只列了六关的画面；新加的关卡在这里补上（?s=L9-strict 这样打开）
const states = [...((dc.props.initial && dc.props.initial.options) || ['start']), 'L2', 'L7', 'L7-loose', 'L8', 'L8-loose', 'L9', 'L9-strict', 'L10', 'L10-loose',
  'L11', 'L11-strict', 'L12', 'L12-strict', 'L13', 'L13-win', 'L14', 'L14-strict', 'L15', 'L15-win', 'L16', 'L16-win',
  'L17', 'L17-loose', 'L18', 'L18-miss', 'L18-win', 'L19', 'L19-loose', 'L20', 'L20-win',
  ...(process.env.JZ_STATES ? process.env.JZ_STATES.split(',') : [])];
const START = process.env.JZ_START || 'start';
if (!states.includes(START)) throw new Error(`JZ_START=${START} 不是能打开的画面`);

// 3. 试玩记录存进浏览器（localStorage）。浏览器不让存时照常玩，只是刷新会丢。
//    用 ?s= 打开设计稿里的某个画面时（预览），不读也不写存着的记录，免得冲掉正在试玩的人的记录。
//    自动收集：打包时给了 JZ_LOG_URL，或者网页里有 <meta name="jz-log" content="地址">（server/server.mjs 放游戏时会加），
//    每次作答（进关、提交、提示、看 Lean、跳过、填问卷）以后，把整份试玩记录发到那个地址；同一位玩家后发的覆盖先发的。
//    记录里多一个随机编号 sid，用来分开不同的玩家；不发别的（不用 cookie，不记 IP）。发不出去（没联网、双击打开的文件）就算了，照常玩，
//    结束页的“复制结果”也照旧能用。预览时不发。
//    键名以 jiaozhen_ 开头（2026-12-15 起，play.s2i2.si 上以后有别的游戏，大家共用一个 localStorage）。以前的键名是把 _ 换成 -
//    的那个（jiaozhen-d-v2）：读记录前先把它搬到新键名（新键名已经有记录就不覆盖），再删掉旧的；sid 在记录里，跟着搬过来。
const STORE_KEY = process.env.JZ_KEY || 'jiaozhen_d_v2';
const store = `window.JZSTORE = (function () {
  var KEY = ${JSON.stringify(STORE_KEY)}, OLD = ${JSON.stringify(STORE_KEY.replace(/_/g, '-'))};
  var J = window.Jiaozhen;
  var preview = false;
  var meta = document.querySelector('meta[name="jz-log"]');
  var LOG = ${JSON.stringify(process.env.JZ_LOG_URL || '')} || (meta && meta.getAttribute('content')) || '';
  var timer = 0, pending = null;
  function moveOld() {
    if (OLD === KEY) return;
    try {
      var v = localStorage.getItem(OLD);
      if (v === null) return;
      if (localStorage.getItem(KEY) === null) localStorage.setItem(KEY, v);
      localStorage.removeItem(OLD);
    } catch (e) { /* 存不了就算了，旧的留着 */ }
  }
  function load() { if (preview) return null; moveOld(); try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function save(d) { if (preview) return; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* 存不了就算了 */ } }
  function newSid() {
    try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) { /* 老浏览器 */ }
    return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  }
  function post(body) {
    try { if (navigator.sendBeacon && navigator.sendBeacon(LOG, new Blob([body], { type: 'text/plain' }))) return; } catch (e) { /* 换 fetch 试试 */ }
    try { fetch(LOG, { method: 'POST', body: body, headers: { 'Content-Type': 'text/plain' }, keepalive: true, mode: 'no-cors' }).catch(function () {}); } catch (e) { /* 发不出去就算了 */ }
  }
  function flush() {
    clearTimeout(timer);
    var rec = pending; pending = null;
    if (!rec) return;
    post(JSON.stringify({
      v: 1, sid: rec.data.sid, game: document.title, sentAt: Date.now(),
      levels: J.levels.map(function (L) { return { id: L.id, n: L.n, name: L.name, tag: L.tag }; }),
      record: rec.data, text: rec.text(),
    }));
  }
  function queue(rec) {
    if (!LOG || preview) return;
    if (!rec.data.sid) rec.data.sid = newSid();
    pending = rec;
    clearTimeout(timer);
    timer = setTimeout(flush, 1200);
  }
  if (LOG) {
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });
  }
  function wrap(rec) {
    ['enter', 'hint', 'sawLean', 'submitBuild', 'submitHunt', 'skip', 'setSurvey', 'setTester'].forEach(function (k) {
      var f = rec[k];
      if (typeof f === 'function') rec[k] = function () { var r = f.apply(rec, arguments); queue(rec); save(rec.data); return r; };
    });
    return rec;
  }
  return {
    recorder: function () { return wrap(J.recorder(load())); },
    fresh: function () { flush(); if (!preview) { try { localStorage.removeItem(KEY); } catch (e) { /* 同上 */ } } return wrap(J.recorder()); },
    preview: function () { preview = true; },
  };
})();`;

// 3b. 第四章 AI 关（见上面的 AI_LINK_LOGIC）：AI 关有哪几关、玩到哪了、怎么过去。AI 关的成绩由 AI 页记在 jiaozhen_ai_rec
//    （格式见 src/ai/page.js），这里只读；2026-12-19 以前 AI 页只记了 jiaozhen_ai_passed_<关> = '1'，也认。
const nextJs = `window.JZNEXT = (function () {
  var LEVELS = ${JSON.stringify(AI_LEVELS)};
  var meta = document.querySelector('meta[name="jz-ai-page"]');
  var PAGE = (meta && meta.getAttribute('content')) || '';
  var q = null;
  try { q = new URLSearchParams(location.search).get('s'); } catch (e) { q = null; }
  var on = !!PAGE && LEVELS.length > 0 && !(q && q !== 'start'); // ?s= 预览时不接
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var dur = function (ms) { var s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + pad(s % 60); };
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function stat(id) {
    var r = null;
    try { r = JSON.parse(get('jiaozhen_ai_rec') || 'null'); } catch (e) { r = null; }
    var x = (r && r.levels && typeof r.levels === 'object' && r.levels[id]) || {};
    var passed = !!x.passed || get('jiaozhen_ai_passed_' + id) === '1';
    return { passed: passed, skipped: !passed && !!x.skipped, attempts: +x.attempts || 0, hints: +x.hints || 0,
      time: x.t0 && x.tEnd ? dur(x.tEnd - x.t0) : '—', log: Array.isArray(x.log) ? x.log.map(String) : [] };
  }
  var all = function () { return on ? LEVELS : []; };
  var open = function () { var L = all().filter(function (Q) { var x = stat(Q.id); return !x.passed && !x.skipped; })[0]; return L || null; };
  var word = function (x) { return x.passed ? '通过' : x.skipped ? '跳过' : '未完成'; };
  return {
    get on() { return on; },
    count: function () { return all().length; },
    // 第四章有几种关（各关的 tag，按出现的先后，不重复）：结束页问“更喜欢哪种关”时每种一个选项
    tags: function () { var t = []; all().forEach(function (Q) { if (t.indexOf(Q.tag) < 0) t.push(Q.tag); }); return t; },
    open: open,
    passed: function () { return all().filter(function (Q) { return stat(Q.id).passed; }).length; },
    // 去 AI 关（AI 页自己挑第一个没玩完的关）；AI 关都玩完了（或者没接上）就不去，返回 false
    go: function () { if (!open()) return false; location.href = PAGE; return true; },
    // 地址带 #end（AI 页最后一关过了点“看看成绩”回来）：去掉 #end，打开结束页（还有没玩完的关也打开，标题写还有几关）
    wantEnd: function () {
      if (location.hash !== '#end') return false;
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* 去不掉就算了 */ }
      return on;
    },
    // 第四章还有几关没玩完（没过也没跳过）：结束页标题用
    left: function () { return all().filter(function (Q) { var x = stat(Q.id); return !x.passed && !x.skipped; }).length; },
    // 选关页（见 SELECT_LOGIC）：第四章列哪几关（知道 AI 页在哪就列；?s= 预览时也列，只是点了不去）、每关的成绩、
    // 点一关去 AI 页的那一关（?l=关卡 id）；地址带 #select（AI 页点进度点回来）时去掉 #select，打开选关页
    list: function () { return PAGE ? LEVELS : []; },
    stat: stat,
    goLevel: function (n) {
      var Q = LEVELS.filter(function (L) { return L.n === n; })[0];
      if (!on || !Q) return false;
      location.href = PAGE + (PAGE.indexOf('?') > -1 ? '&' : '?') + 'l=' + encodeURIComponent(Q.id);
      return true;
    },
    wantSelect: function () {
      if (location.hash !== '#select') return false;
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* 去不掉就算了 */ }
      return on;
    },
    dots: function () {
      return all().map(function (Q) { var x = stat(Q.id), st = x.passed ? 'done' : x.skipped ? 'skip' : 'todo'; return { n: Q.n, cls: 'jz-dot is-' + st, done: st === 'done', skip: st === 'skip', cur: false }; });
    },
    rows: function () {
      return all().map(function (Q) {
        var x = stat(Q.id);
        return { n: Q.n, name: Q.name, tag: Q.tag, st: x.passed ? '通过' : x.skipped ? '跳过' : '没玩完', cls: 'jz-st' + (x.passed ? ' is-ok' : ''), meta: '提交 ' + x.attempts + ' 次 · ' + x.time };
      });
    },
    // “复制结果”的文字：AI 关的几行插在“前 3 关：……”前面，第一行的关数也算上 AI 关（格式和前面的关一样，server/summarize.mjs 照样认）
    text: function (t) {
      var L = all();
      if (!L.length) return t;
      var lines = String(t).split('\\n'), at = lines.length;
      lines.forEach(function (s, k) { if (at === lines.length && /^前 3 关：/.test(s)) at = k; });
      var add = [];
      L.forEach(function (Q) {
        var x = stat(Q.id);
        add.push('第' + Q.n + '关 ' + Q.name + '（' + Q.tag + '）：' + word(x) + '｜提交 ' + x.attempts + ' 次｜用时 ' + x.time + '｜提示 ' + x.hints + ' 次');
        if (x.log.length) add.push('　提交记录：' + x.log.join('；'));
      });
      lines.splice.apply(lines, [at, 0].concat(add));
      lines[0] = lines[0].replace(/（(\\d+) 关）/, function (m, n) { return '（' + (+n + L.length) + ' 关）'; });
      return lines.join('\\n');
    },
    // 每日一题的地址（网页里有 <meta name="jz-daily-page"> 才有；?s= 预览时没有）：开始页的“每日一题”按钮用
    daily: function () {
      var m = document.querySelector('meta[name="jz-daily-page"]');
      return m && !(q && q !== 'start') ? m.getAttribute('content') || '' : '';
    },
    // 换下一位试玩者：AI 关的成绩、草稿、匿名编号，每日一题的成绩都清掉
    clear: function () {
      if (!on) return;
      try {
        var ks = [];
        for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^jiaozhen_(ai|daily)_/.test(k)) ks.push(k); }
        ks.forEach(function (k) { localStorage.removeItem(k); });
      } catch (e) { /* 清不了就算了 */ }
    },
  };
})();`;

// 4. 挂载：Preact 组件照设计稿的 DCLogic 写法，渲染时调用界面逻辑的 vals()；外壳按窗口大小缩放
const mount = `(function () {
  var P = window.preact;
  var html = window.htm.bind(P.h);
  var VIEW = ${dc.view};
  var STATES = ${JSON.stringify(states)};
  var q = new URLSearchParams(location.search).get('s');
  var initial = STATES.indexOf(q) > -1 ? q : ${JSON.stringify(START)};
  if ((q && q !== 'start') || initial !== 'start') window.JZSTORE.preview();
  // 矮屏（比如 iPhone SE）上，积木多的关里句子会被底部的积木区挡住：进关时把上半部分往上滚一点，让句子露出来。
  // 用 offsetTop 量（不受进场动画和外壳缩放影响）；每关进关时滚一次，玩家自己往回滚也不会被拉回去。
  var shownKey = '';
  function topIn(el, root) { var y = 0; while (el && el !== root) { y += el.offsetTop; el = el.offsetParent; } return el === root ? y : null; }
  // 句子拼长了折成两行时（比如第 17、19 关）也再露一次；只往下滚，不往回拉。
  // 第三章的框是竖着的三格：进关时只露出第一格，让场景尽量留在屏幕上；之后每放进一张理由卡，
  // 就把下一格露出来（三格都放满了，露出“所以……”），这样点下一张卡时，它要飞去的格子总看得见。
  function showSentence() {
    var slot = stage.querySelector('[data-slot="0"]'), h1 = stage.querySelector('[data-jz] h1');
    var row = slot && slot.parentElement;
    var why = !!(slot && slot.classList.contains('is-why'));
    var n = why ? row.querySelectorAll('.jz-slot.is-filled').length : 0;
    var key = row && h1 ? h1.textContent + '|' + (why ? 'n' + n : row.offsetHeight) : '';
    if (key === shownKey) return;
    shownKey = key;
    if (!key) return;
    var root = row.closest('.mo-level'), sc = row.closest('[style*="overflow-y: auto"]');
    if (!root || !sc) return;
    var el = why && n < 3 ? row.querySelector('[data-slot="' + n + '"]') || row : row;
    var a = topIn(el, root), b = topIn(sc, root);
    if (a === null || b === null) return;
    var need = a + el.offsetHeight + (why ? 14 : 26) - (b + sc.clientHeight);
    if (need <= sc.scrollTop) return;
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (why && n > 0 && !still && sc.scrollTo) sc.scrollTo({ top: need, behavior: 'smooth' });
    else sc.scrollTop = need;
  }
  class Game extends P.Component {
    componentDidMount() { showSentence(); }
    componentDidUpdate(p) { window.JG.update(this, p); showSentence(); }
    componentWillUnmount() { window.JG.unmount(this); }
    render() { return VIEW(window.JG.vals(this), html); }
  }
  var stage = document.getElementById('stage');
  // 手机：按宽度缩放，高度占满；电脑：原大小（窗口太矮才缩小），高度最多 844，居中
  function fit() {
    var W = window.innerWidth, H = window.innerHeight, s, h, x, y;
    if (W < 600) { s = W / 390; h = H / s; x = 0; y = 0; }
    else {
      var room = H - 32;
      s = room >= 600 ? 1 : Math.max(0.5, room / 600);
      h = Math.min(844, room / s);
      x = (W - 390 * s) / 2; y = (H - h * s) / 2;
    }
    stage.style.height = h + 'px';
    stage.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')';
    document.documentElement.classList.toggle('is-wide', W >= 600);
  }
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', fit);
  stage.textContent = '';
  P.render(P.h(Game, { initial: initial }), stage);
})();`;

// 5. 新手指引（src/guide/，2026-12-19 起）：只有打包时给了 JZ_GUIDE（几种样子，逗号隔开，第一个是默认的，比如 JZ_GUIDE=A 或 A,B,C）才放进去。
//    每种玩法第一次出现时带一遍，见 src/guide/guide.js 开头的说明。
const GUIDE = (process.env.JZ_GUIDE || '').split(',').map((v) => v.trim().toUpperCase()).filter((v) => /^[ABC]$/.test(v));
const guideJs = GUIDE.length ? `window.JZ_GUIDE_CFG = ${JSON.stringify({ page: 'main', variants: GUIDE })};\n` + read('src/guide/guide.js') : '';
const scripts = [
  read('src/d/vendor/preact.min.umd.js'),
  read('src/d/vendor/htm.umd.js'),
  engine,
  store,
  ...(AI_LEVELS.length ? [nextJs] : []),
  game,
  mount,
  ...(GUIDE.length ? [guideJs] : []),
].map((js) => `<script>\n${safe(js)}\n</script>`).join('\n');
let shell = read('src/d/shell.html');
if (process.env.JZ_TITLE) shell = shell.replace(/<title>[^<]*<\/title>/, () => `<title>${process.env.JZ_TITLE}</title>`);
if (process.env.JZ_DESC) shell = shell.replace(/<meta name="claude:search" content="[^"]*">/, () => `<meta name="claude:search" content="${process.env.JZ_DESC}">`);
const html = shell
  .replace('/*__CSS__*/', () => dc.css + '\n' + read('src/d/motion.css') + '\n' + read('src/d/ch3.css') + (AI_LEVELS.length ? '\n' + AI_CSS + '\n' + DAILY_CSS : '') + (GUIDE.length ? '\n' + read('src/guide/guide.css') : ''))
  .replace('<!--__JS__-->', () => scripts);
const outPath = OUT.startsWith('/') ? OUT : root + OUT;
mkdirSync(outPath.replace(/[^/]*$/, ''), { recursive: true });
writeFileSync(outPath, html);
console.log(`已生成 ${OUT}（${(Buffer.byteLength(html) / 1024).toFixed(1)} KB）：设计稿 ${TEMPLATE_PATCHES.length + LOGIC_PATCHES.length} 处落地补丁、${MOTION_TEMPLATE.length + MOTION_LOGIC.length} 处动画补丁、${CH3_TEMPLATE.length + CH3_LOGIC.length} 处第三章补丁${AI_LEVELS.length ? `、${AI_LINK_LOGIC.length} 处接 AI 关的补丁` : ''}、${SELECT_LOGIC.length} 处选关页补丁${AI_LEVELS.length ? `、${DAILY_TEMPLATE.length + DAILY_LOGIC.length} 处每日一题入口的补丁` : ''}、${STUCK_TEMPLATE.length + STUCK_LOGIC.length} 处卡住时引导的补丁都对上了${GUIDE.length ? `；加了新手指引（${GUIDE.join('、')}）` : ''}`);
