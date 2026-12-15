// 检查试玩汇总脚本（server/summarize.mjs）：读“复制结果”的文字（第 1 版、第 2 版的格式）和服务器存的记录，
// 算出来的人数、每关的数字、停在哪、常见错法对不对。服务器记录是照网页发的样子编出来的（完整版的 25 关）。
// 用法：node build/build-full.mjs 以后，node test/summarize-check.mjs
import { mkdtempSync, writeFileSync, copyFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { parseText, loadDir, loadPaths, summarize } from '../server/summarize.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const FIX = join(root, 'test/fixtures/复制结果-样例.txt');
const checks = [];
const ok = (cond, msg) => { checks.push(!!cond); console.log((cond ? '✓ ' : '✗ ') + msg); };

// ---- 1. 贴进来的文字 ----
const pasted = parseText(readFileSync(FIX, 'utf8'));
ok(pasted.length === 3, `样例里读出 3 份结果（${pasted.length}）`);
const [a, b, c] = pasted;
ok(a.tester === '试玩者甲' && b.tester === '' && a.levels.length === 6, '试玩者的名字（“未填”算没填）和关数');
const a3 = a.levels[2];
ok(a3.name === '送礼物' && a3.tag === '立约' && a3.attempts === 4 && a3.sec === 87 && a3.log.length === 4 && a3.log.filter((x) => !x.ok).length === 3, '第 1 版第 3 关：提交 4 次、用时 1:27、三错一对');
ok(a.levels[4].name === '找茬：钥匙' && a.levels[4].lean === null, '名字里带冒号的关也认得出；没写“看过 Lean”的算不知道');
ok(a.survey.more === '愿意' && b.survey.more === '不想玩了' && c.survey.more === '想' && c.survey.prefer === '差不多', '两种版本的问卷都读得出');
const c2 = c.levels[1];
ok(c2.log[0].text === '每一扇门，都有一把钥匙能打开它。' && c2.log[0].mark === '太松' && c2.log[1].ok, '第 2 版的错法：句子和“太松”分开');
ok(loadPaths([FIX, FIX]).length === 3, '同一份结果贴了两次只算一次');

// ---- 2. 服务器存的记录（照网页发的样子编 8 位玩家） ----
const require = createRequire(import.meta.url);
require(join(root, 'dist/jiaozhen-engine-full.js'));
const J = globalThis.Jiaozhen;
let seed = 7;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const dir = mkdtempSync(join(tmpdir(), 'jz-sessions-'));
const truth = { entered: {}, first: {}, stops: {}, wrong: {} };
const stopAt = [null, null, null, null, null, 7, 12, 22]; // 后三位没玩完，分别停在第 7、12、22 关（按第几关数）
for (let p = 0; p < 8; p++) {
  const R = J.recorder();
  R.setTester(p === 3 ? '' : `玩家${p + 1}`);
  R.data.sid = `test-session-${p + 1}`;
  let t = Date.parse('2026-12-15T02:00:00Z') + p * 3600e3;
  R.data.startedAt = t;
  for (const L of J.levels) {
    if (stopAt[p] && L.n > stopAt[p]) break;
    const S = R.data.levels[L.id];
    S.t0 = t;
    truth.entered[L.n] = (truth.entered[L.n] || 0) + 1;
    if (stopAt[p] === L.n) { S.attempts = 1; S.log.push(`错句${L.n}。✗太松`); truth.stops[L.n] = (truth.stops[L.n] || 0) + 1; truth.wrong[L.n] = (truth.wrong[L.n] || 0) + 1; break; }
    const wrong = rnd() < 0.4 ? (rnd() < 0.4 ? 2 : 1) : 0;
    for (let k = 0; k < wrong; k++) S.log.push(`错句${L.n}${k ? '乙' : ''}。✗${k ? '太严' : '太松'}`);
    if (wrong) truth.wrong[L.n] = (truth.wrong[L.n] || 0) + 1;
    S.log.push(`对句${L.n}。✓`);
    S.attempts = wrong + 1; S.passed = true; S.hints = rnd() < 0.2 ? 1 : 0; S.leanSeen = rnd() < 0.3;
    t += (30 + Math.floor(rnd() * 150)) * 1000; S.tEnd = t;
    if (!wrong) truth.first[L.n] = (truth.first[L.n] || 0) + 1;
  }
  R.setSurvey('prefer', ['把话说准', '挑较真的错', '说服较真', '差不多'][p % 4]);
  if (p === 0) R.setSurvey('note', '第三章最难');
  const payload = { receivedAt: new Date(t).toISOString(), v: 1, sid: R.data.sid, game: '较真 · 完整版（三章 25 关）', sentAt: t,
    levels: J.levels.map((L) => ({ id: L.id, n: L.n, name: L.name, tag: L.tag })), record: R.data, text: R.text() };
  writeFileSync(join(dir, `${R.data.sid}.json`), JSON.stringify(payload));
}
writeFileSync(join(dir, `坏文件.json`), '{ 不是 JSON');
const server = loadDir(dir);
ok(server.length === 8 && server.every((P) => P.source === 'server' && P.levels.length === 25), `文件夹里读出 8 位玩家，每位 25 关；坏文件跳过（${server.length}）`);
const report = summarize(server, { now: new Date(2026, 11, 15, 12, 0) });
ok(report.includes('共 8 位试玩者（服务器收到 8 份'), '报告开头写明人数和来源');
const row = (n) => report.split('\n').find((l) => l.startsWith(`| 第${n}关 `)) || '';
let rowsOk = true;
for (const L of J.levels) {
  const cells = row(L.n).split('|').map((x) => x.trim());
  if (+cells[2] !== (truth.entered[L.n] || 0) || +cells[5] !== (truth.first[L.n] || 0)) { rowsOk = false; console.log('  不对：', row(L.n), truth.entered[L.n], truth.first[L.n]); }
}
ok(rowsOk, '每一关的“玩到”和“一次就过”和编进去的一样');
ok(Object.entries(truth.stops).every(([n, k]) => report.includes(`- ${J.levels.find((L) => L.n === +n) && `第${n}关 ${J.levels.find((L) => L.n === +n).name}（${J.levels.find((L) => L.n === +n).tag}）`}：${k} 人`)), '没玩完的人停在第 7、12、22 关');
ok(report.includes(`- 「错句7。」太松：${truth.wrong[7]} 人`), `常见错法按人数数（第 7 关“错句7”${truth.wrong[7]} 人）`);
ok(report.includes('| 第一章（第 1–10 关）都过了（闸门 2：完成率 70%） | 7 / 8（88%） |') && report.includes('| 第二章（第 11–20 关）都过了 | 6 / 8（75%） |')
  && report.includes('| 第三章（第 21–25 关）都过了 | 5 / 8（63%） |'), '按章算完成率（停在第 7、12、22 关的三位，各章少一人）');
ok(report.includes('更喜欢哪种关：把话说准 2，挑较真的错 2，说服较真 2，差不多 2。'), '问卷“更喜欢哪种关”的四个选项都数了');
ok(report.includes('- 玩家1：第三章最难'), '留言列出来');
ok(report.includes('| （没填名字 4） | 服务器 |'), '没填名字的玩家也有一行');

// ---- 3. 两种来源混在一起，命令行 ----
copyFileSync(FIX, join(dir, '贴进来的.txt'));
const mixed = summarize(loadDir(dir));
ok(mixed.includes('共 11 位试玩者（服务器收到 8 份，贴进来的“复制结果” 3 份）') && mixed.includes('版本：'), '服务器记录和贴进来的文字可以一起汇总，分版本列');
const out = join(dir, '报告.md');
execFileSync(process.execPath, [join(root, 'server/summarize.mjs'), dir, '--out', out]);
ok(existsSync(out) && readFileSync(out, 'utf8').startsWith('# 《较真》试玩汇总'), '命令行 --out 写出报告');
const stdout = execFileSync(process.execPath, [join(root, 'server/summarize.mjs'), FIX]).toString();
ok(stdout.includes('共 3 位试玩者'), '命令行不加 --out 时直接打印');

const bad = checks.filter((x) => !x).length;
console.log(`\n${checks.length - bad}/${checks.length} 项检查通过`);
process.exit(bad ? 1 : 0);
