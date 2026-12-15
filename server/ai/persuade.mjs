// AI 关的整条路：玩家的话 → 较真（Claude）翻成 Lean → Lean 算出每句话在每种情况下成不成立，照规则判定 →
// Lean 用 decide 复查判定用到的每一条定理 → 没说服时较真讲那种情况，说服时较真照玩家的思路写证明（Lean 再查一遍）。
//
// persuade() 一边做一边吐出事件，服务器把它们一行一个 JSON 发给网页（NDJSON），网页边收边画：
//   { stage: 'read' }                                         较真在读
//   { stage: 'formal', statements, reply }                    较真怎么理解玩家的每句话
//   { stage: 'verdict', kind, at, statements, board, ... }    Lean 判完、复查完
//   { stage: 'words', sit }                                   较真对这个结果说的话（没说服时）
//   { stage: 'proof', by, lean, proofText, quip }             说服时：较真写的证明（by：ai 照玩家的步骤写的；decide 一种种情况查的）
//   { stage: 'done', ms, usage }
//   { stage: 'error', code, message }                         出错，code 见 ERRORS
// ai：server/ai/claude.mjs（真的较真）或 server/ai/mock.mjs（模拟的），接口一样。
import * as J from './judge.mjs';
import { runLean, unsafeLean, vocabOf } from './lean.mjs';
import { AI_TEXT, worldFacts, worldWords, worldOf, worldCount, fallbackStory } from '../../src/levels-ai.mjs';

// 每次问较真最多等多久（毫秒）
const LIMIT = { formalize: 75e3, fix: 45e3, explain: 30e3, prove: 60e3 };

// 出错时网页上说的话
export const ERRORS = {
  NOKEY: '服务器上的较真还没接好（主持人还没设置 Claude 的 key）。',
  AUTH: '服务器上的较真还没接好（Claude 的 key 不对或者过期了）。',
  NOSDK: '服务器上的较真还没接好（还没装 Claude 的 SDK）。',
  BUSY: '较真现在有点忙，过一会儿再试试。',
  NET: '较真现在有点忙，过一会儿再试试。',
  API: '较真现在有点忙，过一会儿再试试。',
  SLOW: '较真想得太久了，过一会儿再试试。',
  REFUSAL: '较真不想回答这个。换个说法试试？',
  NOLEAN: '服务器上没找到 Lean，较真没法检查。',
  LEAN: 'Lean 复查的时候出了岔子。这是较真的毛病，不怪你。',
  BUG: '服务器出了点问题，过一会儿再试试。',
};
const fail = (code, message) => Object.assign(new Error(message || ERRORS[code] || code), { code });

async function timed(fn, ms) {
  const ac = new AbortController();
  let timer;
  const slow = new Promise((_, rej) => { timer = setTimeout(() => { ac.abort(); rej(fail('SLOW')); }, ms); });
  try { return await Promise.race([fn(ac.signal), slow]); } finally { clearTimeout(timer); }
}

// 第一遍：让 Lean 算每句话的表；Lean 不认的句子记下来
async function pass1(L, stmts) {
  const { src, map } = J.pass1Source(L, stmts);
  const run = await runLean(src);
  if (run.timedOut) throw fail('SLOW', 'Lean 算得太久了');
  try {
    return { ...J.parsePass1(L, stmts, run, map), ms: run.ms };
  } catch (e) {
    throw fail('LEAN', e.message);
  }
}

const clean = (s, max) => J.commentSafe(s, max);

// 情况图里标红谁：改一改这个人的哪一件事，出问题的那句话（或结论）就会变的人
function highlight(L, v, T) {
  if (v.world == null) return [];
  const table = v.kind === 'short' && v.at == null ? T.C : T.S[v.at];
  const n = L.people.length, bits = n * L.attrs.length;
  const hl = L.people.filter((_, pi) => L.attrs.some((_, ai) => {
    const flip = v.world ^ (1 << (bits - 1 - (ai * n + pi)));
    return table[flip] !== table[v.world];
  })).map((p) => p.id);
  if (hl.length && hl.length <= 2) return hl;
  // 不止两个（或者没有）时，标出和真实情况不一样的人
  const known = [...Array(worldCount(L)).keys()].filter((i) => L.facts.every((f) => T.F[f.id][i] === '1'));
  if (known.length !== 1) return hl.slice(0, 2);
  const w = worldOf(L, v.world), r = worldOf(L, known[0]);
  const diff = L.people.filter((_, k) => L.attrs.some((a) => w[a.id][k] !== r[a.id][k])).map((p) => p.id);
  return (diff.length ? diff : hl).slice(0, 2);
}

// 较真讲不出来时的备用说法
function fallbackSit(L, v, stmts, known) {
  const s = v.at != null ? stmts[v.at] : null;
  switch (v.kind) {
    case 'gap': case 'short': return fallbackStory(L, v.world, v.missing);
    case 'false': case 'stepfalse': return known != null ? `场景里可不是这样。按场景说的，${worldWords(L, known)}。` : '这和场景说的对不上。';
    case 'unsure': return '场景里没说过这件事，说不定不是这样。';
    case 'derived': return `场景里可没直接说“${s.reading}”。你是怎么知道的？`;
    case 'circular': return `“${s.reading}”，这不就是你要我信的话吗？`;
    case 'outside': return s.outsideReply || '这件事场景里没说，我不认。';
    case 'confused': return `“${s.said}”这句我没看懂。`;
    case 'noreason': return '光说“所以”可不行。你的“因为”呢？';
    default: return '你在说什么？我只听理由。';
  }
}

export async function* persuade(L, text, { ai }) {
  const t0 = Date.now();
  const usage = { calls: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0, usd: 0, fast: 0 };
  const add = (r) => {
    const u = r && r.usage;
    if (!u) return r;
    usage.calls += 1;
    usage.input += u.input_tokens || 0;
    usage.output += u.output_tokens || 0;
    usage.cacheRead += u.cache_read_input_tokens || 0;
    usage.cacheWrite += u.cache_creation_input_tokens || 0;
    usage.usd += u.usd || 0; // claude.mjs 按模型和快慢算好的花费（美元）
    if (u.speed === 'fast') usage.fast += 1;
    return r;
  };
  let leanMs = 0;
  try {
    yield { stage: 'read' };

    // 1. 翻译
    const f = add(await timed((signal) => ai.formalize(L, text, { signal }), LIMIT.formalize));
    const { stmts } = J.cleanStatements(L, text, f.statements);
    let p1 = await pass1(L, stmts);
    leanMs += p1.ms;

    // 2. Lean 不认的句子，让较真重翻一次；还不行就算“没看懂这句”
    const bad = stmts.map((s, k) => (s.broken || p1.broken[k] ? k : -1)).filter((k) => k > -1);
    if (bad.length) {
      let fx = null;
      try {
        const problems = bad.map((k) => ({ index: k, said: stmts[k].said, reading: stmts[k].reading, lean: stmts[k].lean, error: String(stmts[k].broken || p1.broken[k]).slice(0, 600) }));
        fx = add(await timed((signal) => ai.fixStatements(L, text, stmts, problems, { signal }), LIMIT.fix));
      } catch (e) { /* 重翻失败就当没看懂 */ }
      const vocab = vocabOf(L);
      for (const k of bad) { stmts[k].broken = stmts[k].broken || p1.broken[k]; }
      for (const fix of (fx && Array.isArray(fx.fixes) ? fx.fixes : [])) {
        const k = fix && fix.index;
        if (!bad.includes(k)) continue;
        const s = stmts[k];
        if (fix.outside || !fix.lean) continue;
        s.lean = String(fix.lean).trim();
        delete s.broken;
        const why = unsafeLean(s.lean, 'prop', vocab);
        if (why) s.broken = `Lean 写法不能用：${why}`;
      }
      p1 = await pass1(L, stmts);
      leanMs += p1.ms;
    }
    stmts.forEach((s, k) => { if (p1.broken[k]) s.broken = s.broken || p1.broken[k]; });
    yield {
      stage: 'formal',
      statements: stmts.map((s) => ({ said: s.said, role: s.role, reading: s.reading, outside: s.outside, lean: s.outside || s.broken ? '' : s.lean, confused: !!s.broken })),
      reply: stmts.length ? '' : clean(f.reply, 60),
    };

    // 3. 判定，Lean 复查
    const v = J.judge(L, stmts, p1.T);
    const known = (() => {
      const k = [...Array(worldCount(L)).keys()].filter((i) => L.facts.every((f2) => p1.T.F[f2.id][i] === '1'));
      return k.length === 1 ? k[0] : null;
    })();
    const fact = (id) => L.facts.find((x) => x.id === id);
    const hl = highlight(L, v, p1.T);
    const needWords = ['false', 'unsure', 'derived', 'circular', 'stepfalse', 'gap', 'short'].includes(v.kind);
    // 较真想怎么说（问 Claude）和 Lean 复查同时做
    const wordsP = needWords ? timed((signal) => ai.explain(L, {
      kind: v.kind, at: v.at, world: v.world, knownWorld: known, missing: v.missing,
      missingText: v.missing ? fact(v.missing).missing : '',
      text, stmts,
      statusText: stmts.map((s, k) => (v.holds && v.holds.stmts[k] != null ? (v.holds.stmts[k] ? '这种情况下成立' : '这种情况下不成立')
        : v.status[k] === 'ok' ? '没问题' : v.status[k] ? AI_TEXT.kinds[v.status[k]].title : '')),
      worldText: v.world != null ? worldWords(L, v.world) + (v.holds ? `。结论“${L.conclusion}”${v.holds.concl ? '成立' : '不成立'}` : '') : '',
    }, { signal }), LIMIT.explain).then((r) => add(r) && r.sit, () => null) : null;
    if (v.certs.length) {
      const cert = await runLean(J.certSource(L, stmts, v));
      leanMs += cert.ms;
      if (!cert.ok) throw fail('LEAN', `Lean 复查没通过：${cert.messages.filter((m) => m.severity === 'error').map((m) => m.text).join(' / ').slice(0, 300)}`);
    }
    yield {
      stage: 'verdict',
      kind: v.kind,
      at: v.at ?? null,
      title: AI_TEXT.kinds[v.kind].title,
      statements: stmts.map((s, k) => ({ status: v.status[k], fact: v.fromFact[k] ? fact(v.fromFact[k]).text : null, holds: v.holds ? v.holds.stmts[k] : null })),
      board: v.world != null ? worldFacts(L, v.world, hl) : null,
      conclHolds: v.holds ? v.holds.concl : null,
      missing: v.missing ? fact(v.missing).missing : null,
      theorems: v.certs.length,
      leanMs,
    };

    if (v.kind !== 'pass') {
      // 较真的话：要讲情况的问 Claude（explain）；没听懂、场景外的，用翻译时较真顺口说的那句；都没有就用备用说法
      const own = v.kind === 'nothing' ? clean(f.reply, 60)
        : v.kind === 'outside' && v.at != null ? clean(stmts[v.at].outsideReply, 60) : '';
      const said = (wordsP ? clean(await wordsP, 120) : '') || own;
      yield { stage: 'words', sit: said || fallbackSit(L, v, stmts, known), by: said ? 'ai' : 'fallback' };
    } else {
      // 4. 说服了：较真照玩家的步骤写证明，Lean 查；不行就改一次；还不行就一种种情况查（decide）
      const plan = J.proofPlan(L, stmts);
      const skeleton = J.proofText(L, stmts, { steps: plan.steps.map(() => '???'), final: '???' });
      let tactics = null, lastError = '', proofText = '', quip = '', lean = null, by = 'decide', rounds = 0;
      for (; rounds < 2 && !lean; rounds++) {
        let r;
        try {
          r = add(await timed((signal) => ai.prove(L, { text, skeleton, stmts, plan, lastTactics: tactics, lastError }, { signal }), LIMIT.prove));
        } catch (e) { break; }
        proofText = r.proofText || proofText;
        quip = r.quip || quip;
        tactics = r.proof;
        const why = J.unsafeTactics(L, stmts, tactics);
        if (why) { lastError = `不能这么写：${why}`; continue; }
        const t = J.proofText(L, stmts, tactics);
        const run = await runLean(J.proofSource(L, t));
        leanMs += run.ms;
        if (J.proofOk(run)) { lean = t; by = 'ai'; } else lastError = J.proofErrors(run, t, L) || 'Lean 没通过';
      }
      if (!lean) {
        const t = J.proofText(L, stmts, null);
        const run = await runLean(J.proofSource(L, t));
        leanMs += run.ms;
        if (!J.proofOk(run)) throw fail('LEAN', 'Lean 没通过一种种情况查的证明');
        lean = t;
      }
      yield {
        stage: 'proof', by, lean, rounds,
        proofText: clean(proofText, 160) || `较真照你的话想了一遍：${stmts.map((s) => s.reading).join('；')}。所以，${L.conclusion}。`,
        quip: clean(quip, 60) || L.quipDefault,
      };
    }
    yield { stage: 'done', ms: Date.now() - t0, leanMs, usage };
  } catch (e) {
    const code = e && ERRORS[e.code] ? e.code : 'BUG';
    if (code === 'BUG' || code === 'LEAN') console.error(new Date().toISOString(), 'AI 关出错', e);
    yield { stage: 'error', code, message: ERRORS[code], detail: String((e && e.message) || e).slice(0, 300), ms: Date.now() - t0, usage };
  }
}

// 跑完整条路，收齐事件（测试和打包演示版用）
export async function persuadeAll(L, text, opts) {
  const events = [];
  for await (const ev of persuade(L, text, opts)) events.push(ev);
  return events;
}
