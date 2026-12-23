#!/usr/bin/env node
// 打包每日一题的网页 dist/jiaozhen-daily.html（一个文件，不联网；放到网站上是 /jiaozhen/daily，见 cloudflare/scripts/build-site.mjs）。
// 题在 daily/bank.json（daily/make-bank.mjs 排的：第几天出哪道，每道题的表和定理都是 Lean 算好、查过的）。
//
//   node build/build-daily.mjs              打包（第 1 天是 bank.json 的 start，按玩家自己的日期出今天的题）
//   JZ_DAILY_PREVIEW=1 node build/build-daily.mjs   预览版：每天的题都放出来（给自己看、在 claude.ai 上看）
//   JZ_OUT=dist/别的名字.html …             换输出文件
//
// 网页代码和 AI 关、找反例共用 src/ai/page.*（数据里有 daily 时是每日一题的画法），新手指引和 AI 页一样（src/guide/）。
// 题里用到的新图标、场景小图在 daily/icons.mjs，打包时合进页面的图标表。
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { ART } from './jz-art.mjs';
import { CLAIM_TEXT } from '../src/levels-refute.mjs';
import GUIDE_DEFAULT from '../src/guide/variant.mjs';
import { DAILY_ICON, DAILY_ART } from '../daily/icons.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const PREVIEW = !!process.env.JZ_DAILY_PREVIEW;
const OUT = join(root, process.env.JZ_OUT || (PREVIEW ? 'dist/jiaozhen-daily-preview.html' : 'dist/jiaozhen-daily.html'));
const bank = JSON.parse(readFileSync(join(root, 'daily/bank.json'), 'utf8'));
if (!/^\d{4}-\d{2}-\d{2}$/.test(bank.start || '')) throw new Error('daily/bank.json 里没有开始日期（start）');

export const DAILY_TEXT = {
  ...CLAIM_TEXT,
  tag: '每日一题',
  lastLabel: '看看结果',
};

const task = '有没有一种情况，和场景说的都对得上，较真这句话却不成立？有，就在下面点一点，把它摆出来。';
const levels = bank.days.map((d, k) => {
  if (d.day !== k + 1) throw new Error(`daily/bank.json 第 ${k + 1} 个写的是第 ${d.day} 天`);
  return {
    id: d.id, no: d.day, mode: 'claims', name: d.name, art: d.art, scene: d.scene, aiSays: d.aiSays, task,
    hints: d.hints, quipDefault: d.quipDefault,
    note: `这道题是 AI（Claude）出的。每句话有没有漏洞、你摆的每种情况对不对，都事先用 Lean 在 ${d.worlds} 种情况里算好、查过了（${d.theorems} 条定理）。`,
    people: d.people, attrs: d.attrs,
    worlds: d.worlds, known: d.known, facts: d.facts.map((f) => ({ id: f.id, text: f.text, table: f.table })),
    claims: d.claims.map((c) => ({ id: c.id, say: c.say, reading: c.reading, lean: c.lean, caught: c.caught, ok: c.ok, holds: c.holds, valid: c.valid, start: c.start, example: c.example })),
    theorems: d.theorems, rounds: [d.claims.map((c) => c.id)],
  };
});
const data = { levels, text: DAILY_TEXT, daily: { start: bank.start, preview: PREVIEW } };
const LS = String.fromCharCode(0x2028), PS = String.fromCharCode(0x2029);
const json = JSON.stringify(data).replace(/</g, '\\u003c').split(LS).join('\\u2028').split(PS).join('\\u2029');
const src = (f) => readFileSync(join(root, 'src/ai', f), 'utf8');
const guideSrc = (f) => readFileSync(join(root, 'src/guide', f), 'utf8');
let html = src('page.html');
const put = (mark, text) => {
  if (!html.includes(mark)) throw new Error(`page.html 里没有 ${mark}`);
  html = html.split(mark).join(text);
};
put('/*TITLE*/', PREVIEW ? '较真 · 每日一题（预览）' : '较真 · 每日一题');
html = html.replace(/<meta name="claude:search" content="[^"]*">/, `<meta name="claude:search" content="《较真》每日一题：手机竖屏的中文逻辑解谜小游戏。每天一道生活小场景（${levels.slice(0, 5).map((L) => L.name).join('、')}……），爱较真的小机器人一句句下结论，玩家摆出反例抓漏洞，或者认出“这句没毛病”；每句话有没有漏洞都事先用 Lean 查过。往期的题可以补做。这一页不用联网。">`);
// 新手指引：和 AI 页一样（第一次玩“找反例”时手指带着做一遍）
const GUIDE = GUIDE_DEFAULT.split(',').map((v) => v.trim().toUpperCase()).filter((v) => /^[ABC]$/.test(v));
put('/*CSS*/', src('page.css') + (GUIDE.length ? '\n' + guideSrc('guide.css') : ''));
put('/*DATA*/', json);
// daily/icons.mjs 的图标、场景小图合进页面的 ICON、ART（同名的不盖掉页面原有的）
const pageJs = src('page.js');
const ICON_AT = '  // 场景卡片上人物旁边的小图（每关的 art）\n  var ART = {';
const ART_AT = "  var BACK = '<svg";
if (pageJs.split(ICON_AT).length !== 2 || pageJs.split(ART_AT).length !== 2) throw new Error('src/ai/page.js 里找不到 ICON、ART 的位置');
const js = pageJs
  .replace(ICON_AT, '  if (window.JZ_DAILY_ICON) for (var dk in window.JZ_DAILY_ICON) if (!ICON[dk]) ICON[dk] = window.JZ_DAILY_ICON[dk];\n' + ICON_AT)
  .replace(ART_AT, '  if (window.JZ_DAILY_ART) for (var da in window.JZ_DAILY_ART) if (!ART[da]) ART[da] = window.JZ_DAILY_ART[da];\n' + ART_AT);
put('/*JS*/', ('window.JZ_ART = ' + JSON.stringify(ART) + ';\n'
  + 'window.JZ_DAILY_ICON = ' + JSON.stringify(DAILY_ICON) + ';\n'
  + 'window.JZ_DAILY_ART = ' + JSON.stringify(DAILY_ART) + ';\n'
  + js
  + (GUIDE.length ? `\n;window.JZ_GUIDE_CFG = ${JSON.stringify({ page: 'ai', variants: GUIDE })};\n` + guideSrc('guide.js') : '')).replace(/<\/script/gi, '<\\/script'));
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, html);
const end = new Date(Date.parse(bank.start + 'T00:00:00Z') + (levels.length - 1) * 864e5).toISOString().slice(0, 10);
console.log(`每日一题${PREVIEW ? '（预览版，每天的题都放出来）' : ''}：${OUT}（${(html.length / 1024).toFixed(0)} KB，${levels.length} 天，${bank.start} 到 ${end}，共 ${levels.reduce((n, L) => n + L.theorems, 0)} 条定理${GUIDE.length ? `，带新手指引 ${GUIDE.join('、')}` : ''}）`);
