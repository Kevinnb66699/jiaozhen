#!/usr/bin/env node
// 《较真》试玩汇总：大家玩到哪、卡在哪一关、常见的错法、问卷和留言，写成一份 Markdown 报告。
// 两种来源都认，可以混在一起：
//   1. 服务器收到的记录：<data>/sessions/*.json（server/server.mjs 存的，一位玩家一个文件）；
//   2. 试玩者点“复制结果”发来的文字：存成 .txt 或 .md，一个文件里可以贴好几份（第 1 版、第 2 版、完整版的格式都认）。
// 用法：node server/summarize.mjs <文件或文件夹>... [--out 报告.md]
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

// ---------- 读入：都变成同一种样子 ----------
// 玩家：{ source, file, title, tester, time, levels: [关], survey: { prefer, more, note } }
// 关：{ key, n, id, name, tag, entered, status, attempts, sec, hints, lean, log: [{ text, ok, mark }] }
function parseEntry(s) {
  const m = /^(.*?)\s*(✓|✗(.*))$/.exec(s.trim());
  if (!m) return { text: s.trim(), ok: false, mark: '' };
  return { text: m[1], ok: m[2] === '✓', mark: (m[3] || '').trim() };
}
const parseLog = (s) => s.split('；').map((x) => x.trim()).filter(Boolean).map(parseEntry);
const toSec = (t) => { const m = /^(\d+):(\d\d)$/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
const keyOf = (n, name, tag) => `第${n}关 ${name}（${tag}）`;

// 贴进来的“复制结果”：一段从“《较真》……结果”开始
export function parseText(text, file = '') {
  const players = [];
  const blocks = String(text).replace(/\r/g, '').split(/^(?=《较真》.*结果)/m).filter((b) => /^《较真》.*结果/.test(b));
  for (const b of blocks) {
    const lines = b.split('\n').map((l) => l.replace(/\s+$/, ''));
    const P = { source: 'paste', file, title: lines[0].trim(), tester: '', time: '', levels: [], survey: { prefer: '', more: '', note: '' } };
    for (const line of lines.slice(1)) {
      let m;
      if ((m = /^试玩者：(.*?)\s*　时间：(.*)$/.exec(line))) { P.tester = m[1] === '未填' ? '' : m[1]; P.time = m[2]; continue; }
      if ((m = /^第(\d+)关 (.+)（([^（）]+)）：(通过|跳过|未完成)｜提交 (\d+) 次｜用时 ([\d:—-]+)｜提示 (\d+) 次(?:｜看过 Lean 写法：(是|否))?/.exec(line))) {
        const [, n, name, tag, status, attempts, t, hints, lean] = m;
        P.levels.push({ key: keyOf(n, name, tag), n: +n, id: '', name, tag, status, attempts: +attempts, sec: toSec(t), hints: +hints,
          lean: lean ? lean === '是' : null, entered: status !== '未完成' || +attempts > 0 || +hints > 0, log: [] });
        continue;
      }
      if ((m = /^\s*提交记录：(.*)$/.exec(line)) && P.levels.length) { P.levels[P.levels.length - 1].log = parseLog(m[1]); continue; }
      if ((m = /^更喜欢哪种关：(.*)$/.exec(line))) { P.survey.prefer = m[1] === '未答' ? '' : m[1]; continue; }
      if ((m = /^(?:再出 10 关还想玩吗|愿意再玩 10 关)：(.*)$/.exec(line))) { P.survey.more = m[1] === '未答' ? '' : m[1]; continue; }
      if ((m = /^卡住或有意思的地方：(.*)$/.exec(line))) { P.survey.note = m[1] === '未填' ? '' : m[1]; continue; }
    }
    if (P.levels.length) players.push(P);
  }
  return players;
}

// 服务器存的一份记录
export function fromSession(p, file = '') {
  const R = p.record || {};
  const S = R.survey || {};
  const levels = [...(p.levels || [])].sort((a, b) => a.n - b.n).map((L) => {
    const r = (R.levels || {})[L.id] || {};
    const status = r.passed ? '通过' : r.skipped ? '跳过' : '未完成';
    return { key: keyOf(L.n, L.name, L.tag), n: L.n, id: L.id, name: L.name, tag: L.tag, status, attempts: r.attempts || 0,
      sec: r.t0 && r.tEnd ? Math.round((r.tEnd - r.t0) / 1000) : null, hints: r.hints || 0, lean: !!r.leanSeen,
      entered: !!r.t0 || (r.attempts || 0) > 0, log: (r.log || []).map(parseEntry) };
  });
  return { source: 'server', file, title: p.game || '', tester: String(R.tester || '').trim(), time: p.receivedAt || '',
    levels, survey: { prefer: S.prefer || '', more: S.more || '', note: String(S.note || '').trim() } };
}

export function loadFile(path) {
  const text = readFileSync(path, 'utf8');
  if (extname(path) === '.json') {
    try { return [fromSession(JSON.parse(text), basename(path))]; } catch (e) { return []; }
  }
  return parseText(text, basename(path));
}
export function loadDir(dir) {
  return readdirSync(dir).filter((f) => /\.(json|txt|md)$/.test(f)).sort().flatMap((f) => loadFile(join(dir, f)));
}
export function loadPaths(paths) {
  const all = paths.flatMap((p) => (statSync(p).isDirectory() ? loadDir(p) : loadFile(p)));
  // 同一份“复制结果”贴了两次，只算一次
  const seen = new Set();
  return all.filter((P) => {
    const k = JSON.stringify([P.tester, P.time, P.levels.map((L) => [L.key, L.status, L.attempts, L.sec])]);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

// ---------- 汇总 ----------
const fmt = (s) => (s == null ? '—' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`);
const median = (xs) => { if (!xs.length) return null; const a = [...xs].sort((x, y) => x - y), k = a.length >> 1; return a.length % 2 ? a[k] : (a[k - 1] + a[k]) / 2; };
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '—');
const cell = (s) => String(s).replace(/\|/g, '｜').replace(/\n/g, ' ');
const CHAPTERS = [['第一章', 1, 10], ['第二章', 11, 20], ['第三章', 21, 25]];
const done = (L) => L.status === '通过' || L.status === '跳过';

export function summarize(input, { now = new Date() } = {}) {
  const started = input.filter((P) => P.levels.some((L) => L.entered));
  const idle = input.length - started.length;
  const players = started;
  const N = players.length;
  const out = [];
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const fromServer = players.filter((P) => P.source === 'server').length;
  out.push('# 《较真》试玩汇总', '');
  out.push(`生成时间：${stamp}。共 ${N} 位试玩者（服务器收到 ${fromServer} 份，贴进来的“复制结果” ${N - fromServer} 份）${idle ? `；另有 ${idle} 位只打开没开始玩，不算在内` : ''}。`, '');
  if (!N) { out.push('还没有人玩过。'); return out.join('\n') + '\n'; }
  const versions = new Map();
  for (const P of players) versions.set(P.title || '不知道', (versions.get(P.title || '不知道') || 0) + 1);
  if (versions.size > 1) out.push(`版本：${[...versions].map(([t, k]) => `${t} ${k} 份`).join('，')}。不同版本的关不一样，下面分开列。`, '');

  // 总体
  out.push('## 总体', '', '| | 人数 |', '|---|---|');
  const first3 = players.filter((P) => P.levels.length >= 3 && P.levels.filter((L) => L.n <= 3).every((L) => L.status === '通过')).length;
  out.push(`| 前 3 关都过了（闸门 1：5 人里至少 4 人，不靠讲解；靠没靠讲解看主持人的记录） | ${first3} / ${N} |`);
  for (const [name, a, b] of CHAPTERS) {
    const has = players.filter((P) => P.levels.some((L) => L.n === b));
    if (!has.length) continue;
    const ok = has.filter((P) => P.levels.filter((L) => L.n >= a && L.n <= b).every((L) => L.status === '通过')).length;
    out.push(`| ${name}（第 ${a}–${b} 关）都过了${a === 1 ? '（闸门 2：完成率 70%）' : ''} | ${ok} / ${has.length}（${pct(ok, has.length)}） |`);
  }
  const all = players.filter((P) => P.levels.every(done)).length;
  out.push(`| 全部玩完（通过或跳过） | ${all} / ${N} |`, '');
  const tally = (key, opts) => {
    const c = new Map(opts.map((o) => [o, 0]));
    let none = 0;
    for (const P of players) { const v = P.survey[key]; if (!v) none += 1; else c.set(v, (c.get(v) || 0) + 1); }
    return [...c].filter(([, k]) => k > 0).map(([o, k]) => `${o} ${k}`).concat(none ? [`没答 ${none}`] : []).join('，');
  };
  out.push(`更喜欢哪种关：${tally('prefer', ['把话说准', '挑较真的错', '说服较真', '差不多'])}。`, '');
  out.push(`再出 10 关还想玩吗：${tally('more', ['想', '看情况', '不想'])}。`, '');

  // 每一关
  const byKey = new Map();
  for (const P of players) for (const L of P.levels) {
    if (!byKey.has(L.key)) byKey.set(L.key, { key: L.key, n: L.n, rows: [] });
    byKey.get(L.key).rows.push({ P, L });
  }
  const levels = [...byKey.values()].sort((a, b) => a.n - b.n || a.key.localeCompare(b.key));
  const stat = (Lv) => {
    const e = Lv.rows.filter((r) => r.L.entered);
    const passed = e.filter((r) => r.L.status === '通过');
    const known = e.filter((r) => r.L.lean != null);
    return {
      entered: e.length, passed: passed.length, skipped: e.filter((r) => r.L.status === '跳过').length,
      first: passed.filter((r) => r.L.attempts === 1).length,
      tries: e.length ? e.reduce((s, r) => s + r.L.attempts, 0) / e.length : null,
      time: median(passed.map((r) => r.L.sec).filter((s) => s != null)),
      hints: e.filter((r) => r.L.hints > 0).length, lean: known.length ? `${known.filter((r) => r.L.lean).length}` : '—',
    };
  };
  out.push('## 每一关', '', '| 关 | 玩到 | 通过 | 跳过 | 一次就过 | 平均提交 | 过关用时（中位数） | 用过提示 | 看过 Lean |', '|---|---|---|---|---|---|---|---|---|');
  for (const Lv of levels) {
    const s = stat(Lv);
    out.push(`| ${cell(Lv.key)} | ${s.entered} | ${s.passed} | ${s.skipped} | ${s.first} | ${s.tries == null ? '—' : s.tries.toFixed(1)} | ${fmt(s.time)} | ${s.hints} | ${s.lean} |`);
  }
  out.push('');

  // 卡在哪
  out.push('## 大家卡在哪', '');
  const hard = levels.map((Lv) => ({ Lv, s: stat(Lv) })).filter((x) => x.s.entered >= 2)
    .sort((a, b) => a.s.first / a.s.entered - b.s.first / b.s.entered || (b.s.time || 0) - (a.s.time || 0)).slice(0, 3);
  if (hard.length) {
    out.push('一次就过的人最少的几关：', '');
    for (const { Lv, s } of hard) out.push(`- ${Lv.key}：${s.entered} 人里 ${s.first} 人一次就过（${pct(s.first, s.entered)}），平均提交 ${s.tries.toFixed(1)} 次，过关用时中位数 ${fmt(s.time)}${s.skipped ? `，${s.skipped} 人跳过` : ''}。`);
    out.push('');
  }
  const stops = new Map();
  for (const P of players) {
    const L = P.levels.find((x) => !done(x));
    if (L) stops.set(L.key, (stops.get(L.key) || 0) + 1);
  }
  if (stops.size) {
    out.push('没玩完的人停在哪一关（第一个没过也没跳过的关）：', '');
    for (const [k, c] of [...stops].sort((a, b) => b[1] - a[1])) out.push(`- ${k}：${c} 人`);
    out.push('');
  } else out.push('所有人都玩完了。', '');

  // 常见错法
  out.push('## 常见错法', '', '同一个人交了好几次同样的错句，只算一次。', '');
  let any = false;
  for (const Lv of levels) {
    const c = new Map();
    for (const { L } of Lv.rows) {
      for (const k of new Set(L.log.filter((x) => !x.ok).map((x) => `「${x.text}」${x.mark || '不对'}`))) c.set(k, (c.get(k) || 0) + 1);
    }
    if (!c.size) continue;
    any = true;
    out.push(`**${Lv.key}**`, '');
    for (const [k, n] of [...c].sort((a, b) => b[1] - a[1]).slice(0, 4)) out.push(`- ${k}：${n} 人`);
    out.push('');
  }
  if (!any) out.push('没有人交过错的答案。', '');

  // 每位试玩者
  out.push('## 每位试玩者', '', '| 试玩者 | 来源 | 通过 | 跳过 | 停在 | 过关总用时 | 更喜欢 | 还想玩 |', '|---|---|---|---|---|---|---|---|');
  players.forEach((P, i) => {
    const stop = P.levels.find((x) => !done(x));
    const total = P.levels.filter((L) => L.status === '通过' && L.sec != null).reduce((s, L) => s + L.sec, 0);
    out.push(`| ${cell(P.tester || `（没填名字 ${i + 1}）`)} | ${P.source === 'server' ? '服务器' : '复制结果'} | ${P.levels.filter((L) => L.status === '通过').length} / ${P.levels.length} | ${P.levels.filter((L) => L.status === '跳过').length} | ${stop ? `第 ${stop.n} 关` : '玩完了'} | ${fmt(total)} | ${cell(P.survey.prefer || '—')} | ${cell(P.survey.more || '—')} |`);
  });
  out.push('');

  // 留言
  const notes = players.filter((P) => P.survey.note);
  out.push('## 留言（卡住或有意思的地方）', '');
  if (notes.length) for (const P of notes) out.push(`- ${P.tester || '没填名字'}：${P.survey.note}`);
  else out.push('没有人留言。');
  return out.join('\n') + '\n';
}

// ---------- 命令行 ----------
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  const oi = args.indexOf('--out');
  const outFile = oi > -1 ? args[oi + 1] : null;
  const paths = args.filter((a, i) => oi < 0 || (i !== oi && i !== oi + 1));
  if (!paths.length) { console.error('用法：node server/summarize.mjs <文件或文件夹>... [--out 报告.md]'); process.exit(2); }
  const report = summarize(loadPaths(paths));
  if (outFile) { writeFileSync(outFile, report); console.log(`已写出 ${outFile}`); } else process.stdout.write(report);
}

