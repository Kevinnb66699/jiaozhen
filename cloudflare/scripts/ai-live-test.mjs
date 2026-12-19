// 用真的 Claude 试 AI 关：把一组写好的话交给线上的 play.s2i2.si/jiaozhen/api/ai/persuade（Worker → Vercel → Claude + Lean），
// 看每句判成什么、用了多久、花了多少，结果存成 JSON。在 cloudflare/ 文件夹里跑，要先 wrangler login（最后删 D1 里的测试记录用）：
//   node scripts/ai-live-test.mjs                     # 全部例句（加新关以后先部署 Vercel，网页可以晚点再部署）
//   node scripts/ai-live-test.mjs A2,A3 --out 文件.json
//   node scripts/ai-live-test.mjs A4 --extra 例句.json   # 再加几句不想写进代码的话（比如玩家交过的原话），
//                                                          # 文件里是 [[关卡, 编号, [判成哪种算对], 玩家的话], ……]
// 每个地址每分钟只能交 6 次（AI_LIMIT），所以一句一句慢慢交，三十来句要六七分钟；每句真调 Claude，一句约 2–4 美分，
// 算进每天的上限（AI_DAILY），开始前先看今天还剩多少次，不够就不跑。
// 作答记录的编号是 livecheck-ai- 开头，跑完把这些行从 D1 删掉（顺带删掉 30 天的缓存，免得测试的结果被玩家碰上）。
// 本机试这个脚本：JZ_SITE=http://127.0.0.1:端口 JZ_D1="--local --persist-to 目录" node scripts/ai-live-test.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = (process.env.JZ_SITE || 'https://play.s2i2.si').replace(/\/+$/, '');
const J = '/jiaozhen';
const CF = fileURLToPath(new URL('../', import.meta.url));
const WRANGLER = join(CF, 'node_modules/wrangler/bin/wrangler.js');
const D1 = (process.env.JZ_D1 || '--remote').split(' ').filter(Boolean);
const STAMP = new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');
const SID = `livecheck-ai-${STAMP}-${Math.random().toString(36).slice(2, 8)}`;
const args = process.argv.slice(2);
const outAt = args.indexOf('--out');
const OUT = outAt > -1 ? args[outAt + 1] : join(CF, `../../AI关真测-${STAMP}.json`);
const extraAt = args.indexOf('--extra');
const EXTRA = extraAt > -1 ? JSON.parse(readFileSync(args[extraAt + 1], 'utf8')) : [];
const flagValue = new Set([outAt, extraAt].filter((i) => i > -1).map((i) => i + 1)); // --out、--extra 后面跟的文件名
const only = (args.find((a, i) => !a.startsWith('--') && !flagValue.has(i)) || '').split(',').filter(Boolean);
const GAP = Number(process.env.JZ_AI_GAP_MS || 10500); // 两次交之间至少隔多久（每分钟 6 次）

// [编号, 判成哪种算对（可以写几种）, 玩家的话]
const CASES = {
  A1: [
    ['pass', ['pass'], '小明手上没口子，小红手上也没口子。谁打碎花瓶谁的手就会被划破，所以小明和小红都没打碎花瓶。花瓶是三个人里的一个打碎的，所以是小刚。'],
    ['short', ['short'], '谁打碎花瓶谁手上就会有口子，小明小红手上都没口子，所以他俩没打碎，那花瓶就是小刚打碎的。'],
    ['outside', ['outside'], '小刚平时最调皮了，所以花瓶是他打碎的。'],
  ],
  A2: [
    ['pass', ['pass'], '小明去了公园。小红说小明去她就去，所以小红也去了。小刚说小红去他就去，所以小刚也去了。'],
    ['pass2', ['pass'], '小明去了，小红说过小明去她就去，所以小红去了；小刚说过小红去他就去，所以小刚也去了。'],
    ['pass3', ['pass'], '小明去了公园，小明去小红就去，小红去小刚就去，所以小刚去了。'],
    ['gap', ['gap'], '小明去了公园，所以小红也去了，那么小刚也去了。'],
    ['short', ['short', 'gap'], '小明去了公园。小红说小明去她就去，所以小红也去了。所以小刚也去了。'],
    ['derived', ['derived'], '小红去了公园，所以小刚也去了。'],
    ['reverse', ['derived', 'unsure', 'false'], '小明去了公园。小刚去，小红就去。小红去，小明就去。所以小刚去了。'],
    ['outside', ['outside'], '小刚最喜欢去公园了，他肯定去了。'],
    ['false', ['false'], '小明没去公园。'],
    ['circular', ['circular'], '小刚去了公园，所以小刚去了公园。'],
  ],
  A3: [
    ['pass', ['pass'], '小刚不是坐公交就是骑车来的。坐公交的都迟到了，骑车的也都迟到了，所以小刚肯定迟到了。'],
    ['pass2', ['pass'], '不管小刚是坐公交还是骑车，都会迟到：坐公交的都迟到了，骑车的也都迟到了。所以小刚迟到了。'],
    ['pass3', ['pass'], '如果小刚坐公交，他就迟到了；如果小刚骑车，他也迟到了。小刚不是坐公交就是骑车，所以他迟到了。'],
    ['pass4', ['pass'], '坐公交的都迟到了，骑车的也都迟到了，每个人不是坐公交就是骑车，所以大家都迟到了，小刚也迟到了。'],
    ['unsure', ['unsure'], '小刚是坐公交来的，坐公交的都迟到了，所以小刚迟到了。'],
    ['unsure2', ['unsure'], '小刚是骑车来的，骑车的人都迟到了，所以小刚迟到了。'],
    ['short', ['short'], '坐公交的人都迟到了，所以小刚迟到了。'],
    ['circular', ['circular'], '大家都迟到了，所以小刚也迟到了。'],
    ['outside', ['outside'], '小刚家离学校最远，他肯定迟到了。'],
    ['false', ['false'], '小刚没有迟到。'],
  ],
  A4: [
    ['pass', ['pass'], '小明说是小红吃的，小红说不是她吃的，这两句话正好相反，所以他俩里正好有一个人说了真话。只有一个人说了真话，所以小刚说的是假话。小刚说不是他吃的，所以就是小刚吃的。'],
    ['pass2', ['pass', 'derived'], '小明说是小红吃的，小红说不是她吃的，小刚说不是他吃的。只有一个人说了真话。小明和小红的话一真一假，所以小刚说的是假话，所以是小刚吃的。'],
    ['natural', ['pass', 'derived'], '小明和小红的话正好相反，肯定一真一假。只有一个人说真话，所以小刚说的是假话，那就是小刚吃的。'],
    // 分情况、可一句理由都没明说的：较真可能全翻成推出来的话，判 noreason（问理由呢），也对
    ['cases', ['pass', 'derived', 'gap', 'short', 'noreason'], '如果是小明吃的，小红和小刚说的都是真话，有两个人说真话，不对。如果是小红吃的，小明和小刚说的都是真话，也不对。所以是小刚吃的。'],
    ['stepfalse', ['stepfalse'], '小刚说不是他吃的，所以不是小刚。'],
    ['derived', ['derived'], '小刚说的是假话，所以是他吃的。'],
    ['gap', ['gap'], '小刚说不是他吃的。只有一个人说了真话，所以小刚说的是假话，所以是小刚吃的。'],
    // 只说了结论：较真可能判 noreason，或照提示词第 8 条当成没有理由、直接回一句话（nothing），都对
    ['circular', ['circular', 'noreason', 'nothing'], '就是小刚偷吃的。'],
    ['outside', ['outside'], '小刚嘴上有奶油，肯定是他吃的。'],
    ['false', ['false'], '小明说的是真话。'],
    // 2026-12-19 起：分两种情况，用“也就是……”说清假话等于什么（一次最多翻 16 句、“也就是”算理由以后要能过）
    ['cases2', ['pass'], '蛋糕是三个人里的一个人偷吃的，只有一个人说了真话。要是小刚说的是真话，那小明和小红都说了假话，也就是“不是小红吃的”和“是小红吃的”，矛盾。要是小明说的是真话，那小红和小刚都说了假话，也就是小红和小刚都吃了，也矛盾。所以说真话的是小红，小刚说的是假话，那就是小刚吃的。'],
    ['cases3', ['pass'], '只有一个人说了真话。如果小刚说了真话，小明和小红就都说了假话。小明说的假话意思是不是小红吃的，小红说的假话意思是小红吃的，这不可能。所以小刚说的是假话，他说“不是我吃的”是假的，也就是说就是他吃的。'],
    // 只说“矛盾”，没说小明、小红的话为什么对不上：不能过
    ['cases-bare', ['gap', 'noreason', 'short', 'derived'], '假设小刚说了真话，那小明和小红说的都是假话，显然矛盾。所以小刚说的是假话，就是小刚吃的。'],
  ],
};
for (const [level, id, want, text] of EXTRA) (CASES[level] = CASES[level] || []).push([id, want, text]);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// curl 走本机的代理设置（Node 自带的 fetch 不走）。代理偶尔报 SSL 错（35），多试两次
function curl(path, args = [], input) {
  for (let i = 0; ; i++) {
    try {
      const out = execFileSync('curl', ['-sS', '--max-time', '150', '-w', '\n%{http_code}', ...args, SITE + path], { encoding: 'utf8', input, maxBuffer: 64 << 20 });
      const k = out.lastIndexOf('\n');
      return { code: Number(out.slice(k + 1)), body: out.slice(0, k) };
    } catch (e) {
      if (i >= 2) throw e;
      execFileSync('sleep', ['3']);
    }
  }
}
function d1(sql) {
  return JSON.parse(execFileSync(process.execPath, [WRANGLER, 'd1', 'execute', 'jiaozhen', ...D1, '--json', '--command', sql], { cwd: CF, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }))[0].results;
}

const jobs = [];
for (const [level, list] of Object.entries(CASES)) for (const [id, want, text] of list) if (!only.length || only.includes(level) || only.includes(`${level}.${id}`)) jobs.push({ level, id, want, text });

const st = curl(J + '/api/ai/status');
let status = {};
try { status = JSON.parse(st.body); } catch (e) { /* 下面报 */ }
const used = status.today ? status.today.used : 0, cap = status.today ? status.today.limit : 0;
console.log(`AI 关：${status.ai || st.code}，Lean ${status.lean || '?'}；最近 24 小时真调了 ${used}/${cap || '?'} 次；这次要交 ${jobs.length} 句（编号 ${SID}）`);
if (status.ai !== 'on') { console.log('AI 关没开，不跑。'); process.exit(1); }
if (cap && used + jobs.length > cap - 20) { console.log('今天剩的次数不够（要给玩家留 20 次），不跑。'); process.exit(1); }

const results = [];
let last = 0;
try {
  for (const j of jobs) {
    let r;
    for (let tries = 0; tries < 4; tries++) {
      await wait(Math.max(0, last + GAP - Date.now()));
      last = Date.now();
      const t0 = Date.now();
      r = curl(J + '/api/ai/persuade', ['-N', '-H', 'Content-Type: application/json', '--data-binary', '@-'], JSON.stringify({ level: j.level, text: j.text, sid: SID }));
      r.ms = Date.now() - t0;
      if (r.code !== 429) break;
      console.log('  （太快了，等一会儿再交）');
      await wait(20000);
    }
    const evs = r.body.split('\n').filter((l) => l.trim()).map((l) => { try { return JSON.parse(l); } catch (e) { return { stage: 'bad', line: l.slice(0, 200) }; } });
    const g = (s) => evs.find((e) => e.stage === s) || null;
    const v = g('verdict') || {}, f = g('formal') || {}, w = g('words') || {}, p = g('proof') || {}, d = g('done') || {}, err = g('error');
    const row = {
      level: j.level, id: j.id, want: j.want, kind: v.kind || (err ? 'ERROR:' + err.code : '?'), ok: j.want.includes(v.kind), http: r.code, ms: r.ms,
      usd: null, calls: null, model: null, cached: !!d.cached, leanMs: d.leanMs, // 花费最后从 D1 读
      at: v.at, missing: v.missing || null, sit: w.sit || null, reply: f.reply || null,
      proofBy: p.by || null, quip: p.quip || null, proofText: p.proofText || null,
      statements: (f.statements || []).map((s) => ({ said: s.said, role: s.role, reading: s.reading, lean: s.lean, outside: s.outside, reply: s.outsideReply })),
      error: err ? err.message : null, text: j.text,
    };
    results.push(row);
    console.log(`${row.ok ? '✓' : '✗'} ${j.level}.${j.id} → ${row.kind}（想要 ${j.want.join('/')}）${(row.ms / 1000).toFixed(1)} 秒${row.cached ? '（用的是存下的结果）' : ''}`);
  }
} finally {
  // 网页收到的事件里没有用量，花费从 D1 那几行里读（Worker 记下的），再删掉。只删这次交的（编号是这次的），别的不碰
  try {
    const rows = d1(`SELECT level, text, calls, cost_usd, model, lean_ms FROM ai_attempts WHERE sid = '${SID}'`);
    for (const r of results) {
      const m = rows.find((x) => x.level === r.level && x.text === r.text);
      if (m) Object.assign(r, { usd: m.cost_usd, calls: m.calls, model: m.model, leanMs: m.lean_ms });
    }
  } catch (e) { console.log(`D1 里查不到这次的花费：${String(e.message || e).slice(0, 200)}`); }
  writeFileSync(OUT, JSON.stringify({ site: SITE, sid: SID, at: new Date().toISOString(), results }, null, 1));
  try {
    const before = d1(`SELECT COUNT(*) AS n FROM ai_attempts WHERE sid = '${SID}'`)[0].n;
    d1(`DELETE FROM ai_attempts WHERE sid = '${SID}'`);
    const after = d1(`SELECT COUNT(*) AS n FROM ai_attempts WHERE sid = '${SID}'`)[0].n;
    const left = d1(`SELECT COUNT(*) AS n FROM ai_attempts`)[0].n;
    console.log(`D1：删掉这次的 ${before} 行测试记录（剩 ${after} 行没删掉），ai_attempts 现在 ${left} 行`);
  } catch (e) { console.log(`D1 里的测试记录没删掉（编号 ${SID}），要手动删：${String(e.message || e).slice(0, 200)}`); }
}
const bad = results.filter((r) => !r.ok);
const usd = results.reduce((s, r) => s + (r.usd || 0), 0);
console.log(`\n${results.length - bad.length}/${results.length} 句判得和预想的一样；一共约 $${usd.toFixed(3)}；结果存在 ${OUT}`);
process.exit(bad.length ? 1 : 0);
