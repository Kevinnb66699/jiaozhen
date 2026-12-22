// 《较真》第 2 版的判定接口。
// 任何界面（包括 Claude Design 做的设计稿）都只通过这里拿关卡内容、拼句子、查判定、记录试玩结果。
// 对错全部来自 Lean 事先算好的 VERDICTS；这里只负责查表、拼句子和组织解释文字。
// 解释文字和 Lean 的对错在构建时已经逐个情况核对过（见 build/gen.mjs）；这里再查一次，不一致就报错。
import {
  LEVELS, GROUP_NAMES, PEOPLE, KEYS, DOORS, DAYS, R3, has, bitOf,
  choiceOf, keyOf, isFull, isValid, sentenceText, leanPretty,
} from './levels.mjs';

// LEVEL_LIST：这一份接口里有哪些关，默认是前两章的二十关。第三章样品（build/build-ch3.mjs）在后面接上 src/levels-ch3.mjs 的关。
export function makeEngine(VERDICTS, LEVEL_LIST = LEVELS) {
  const byId = Object.fromEntries(LEVEL_LIST.map((L) => [L.id, L]));
  const get = (id) => {
    const L = byId[id];
    if (!L) throw new Error(`没有这一关：${id}`);
    return L;
  };
  const verdictOf = (id) => VERDICTS.levels[id];

  const TEXT = {
    buildTask: '用下面的积木拼一句话，意思要和原话一模一样，让较真挑不出毛病。',
    // 用词约定：一句话在某种情况下是不是真的，一律说“成立 / 不成立”；“对 / 错”只用来说玩家的答案。
    yes: '成立', no: '不成立',
    loose: { title: '这句太松了！', summary: '这种情况下，原话不成立，你的句子却成立。意思一样的两句话不会这样，所以你的句子还得再收紧一点。' },
    strict: { title: '这句太严了！', summary: '这种情况下，原话成立，你的句子却不成立。意思一样的两句话不会这样，所以你的句子还得再放宽一点。' },
    pass: { title: '说准了！', quip: '好吧，这句我挑不出毛病。', explain: 'Lean 把所有可能的情况都检查了一遍（{情况数}）：每一种情况下，你的句子和原话要么都成立，要么都不成立，意思完全一样。较真找不到空子。' },
    huntMissSummary: '这种情况下，两句话都{成立或不成立}，看不出区别。换一种情况试试。',
    huntMiss: '还没抓到我。',
    huntWin: '抓到了！',
    huntWinQuip: '哼，这次算你厉害。',
    leanLegend: '∀ 读作“每一个”，∃ 读作“有一个”，∧ 读作“并且”，→ 读作“如果……就……”，¬ 读作“不”，≠ 读作“不是同一个”。',
  };

  // ---------- 关卡内容（给界面用的公开信息） ----------
  function publicLevel(L, i) {
    const groups = [...new Set((L.blocks || []).map((b) => b.group))];
    const base = {
      id: L.id, n: i + 1, mode: L.mode, tag: L.mode === 'build' ? '说准它' : '挑错',
      name: L.name.replace(/^挑错：/, ''), scene: L.scene, original: L.original,
      countNote: L.countNote, worlds: L.worlds, view: L.view, hints: [...(L.hints || [])], leanNote: L.leanNote,
    };
    if (L.cmd) {
      // 第三章“说服它”：积木是理由卡，句子是“因为……，所以……”；卡片都是一组，画成白色（g1）
      return {
        ...base,
        tag: L.text.tag, cmd: true, origLabel: L.text.origLabel, checkLabel: L.text.checkLabel, task: L.task, aiIntro: '', aiSays: L.aiSays, worlds: null,
        groups: groups.map((g, gi) => ({ id: g, name: L.groupNames[g], index: gi + 1 })),
        blocks: L.blocks.map((b) => ({ id: b.id, group: b.group, groupName: L.groupNames[b.group], groupIndex: groups.indexOf(b.group) + 1, text: b.text, ...(b.wrap ? { wrap: b.wrap } : {}) })),
        slots: L.slots.map((s) => ({ id: s.id, hint: s.hint, accepts: [...s.accepts] })),
        invalidMsg: null,
      };
    }
    if (L.mode === 'build') {
      return {
        ...base,
        task: TEXT.buildTask,
        groups: groups.map((g, gi) => ({ id: g, name: GROUP_NAMES[g], index: gi })),
        blocks: L.blocks.map((b) => ({ id: b.id, group: b.group, groupName: GROUP_NAMES[b.group], groupIndex: groups.indexOf(b.group), text: b.text })),
        slots: L.slots.map((s) => ({ id: s.id, hint: s.hint, accepts: [...s.accepts] })),
        invalidMsg: L.invalidMsg || null,
      };
    }
    return { ...base, task: L.goal, aiIntro: L.aiIntro, aiSays: L.aiSays, fixSays: L.fixSays };
  }
  const levels = LEVEL_LIST.map(publicLevel);
  const level = (id) => levels.find((l) => l.id === id) || get(id);

  // ---------- 情况：整数编号 ↔ 界面好画的样子 ----------
  function factsOf(id, w) {
    const L = get(id);
    const b = (p, ...a) => has(w, L.atoms, p, ...a);
    switch (L.view) {
      case 'trash': return { trash: R3.map((i) => b('Trash', i)) };
      case 'keys': return { opens: R3.map((k) => R3.map((d) => b('Opens', k, d))) };
      case 'gifts': return { gift: R3.map((x) => R3.map((y) => b('Gift', x, y))) };
      case 'late': return { late: R3.map((i) => b('Late', i)), paid: R3.map((i) => b('Paid', i)) };
      case 'rain': return { rain: R3.map((t) => b('Rain', t)), wet: R3.map((t) => b('Wet', t)) };
      default: throw new Error(`不认识的情况类型：${L.view}`);
    }
  }
  function situationOf(id, f) {
    const L = get(id);
    let w = 0;
    const set = (on, p, ...a) => { if (on) w |= 1 << bitOf(L.atoms, p, a); };
    switch (L.view) {
      case 'trash': R3.forEach((i) => set(f.trash[i], 'Trash', i)); break;
      case 'keys': R3.forEach((k) => R3.forEach((d) => set(f.opens[k][d], 'Opens', k, d))); break;
      case 'gifts': R3.forEach((x) => R3.forEach((y) => set(f.gift[x][y], 'Gift', x, y))); break;
      case 'late': R3.forEach((i) => { set(f.late[i], 'Late', i); set(f.paid[i], 'Paid', i); }); break;
      case 'rain': R3.forEach((t) => { set(f.rain[t], 'Rain', t); set(f.wet[t], 'Wet', t); }); break;
      default: throw new Error(`不认识的情况类型：${L.view}`);
    }
    return w;
  }
  const blankFacts = (id) => factsOf(id, 0);

  // 高亮：原因里点名的人、钥匙、门、日子（“三个人”“三天”算全部），
  // 再加上原因函数给的格子 cells（{key, door, open}）和送礼箭头 arrows（{from, to, gave}）。
  // 下标都从 0 开始；open / gave 是原因声称的状态，和这种情况的事实一致（构建时逐个核对过）。
  function highlightOf(texts, marks = []) {
    const s = texts.join(' ');
    const cells = [];
    const arrows = [];
    for (const m of marks) {
      if (!m) continue;
      for (const c of m.cells || []) if (!cells.some((x) => x.key === c.key && x.door === c.door)) cells.push({ ...c });
      for (const a of m.arrows || []) if (!arrows.some((x) => x.from === a.from && x.to === a.to)) arrows.push({ ...a });
    }
    return {
      people: R3.filter((i) => s.includes(PEOPLE[i]) || s.includes('三个人')),
      keys: R3.filter((k) => s.includes(`钥匙 ${KEYS[k]}`)),
      doors: R3.filter((d) => s.includes(`${DOORS[d]} 号门`)),
      days: R3.filter((t) => s.includes(DAYS[t]) || s.includes('三天')),
      cells,
      arrows,
    };
  }
  // 一行对比（原话 / 你的句子 / 较真的说法）：每行带自己的高亮，界面点哪一行就亮哪一行的
  const rowOf = (label, ok, text, mark) => ({ label, ok, text, highlight: highlightOf([text], [mark]) });
  function situation(id, w, blameTexts, blameMarks) {
    const L = get(id);
    return { id: w, text: L.describe(w), facts: factsOf(id, w), highlight: highlightOf(blameTexts, blameMarks) };
  }

  // ---------- 说准它：拼句子和检查 ----------
  // placement：按空格顺序排的积木 id 数组，空着的格子用 null。
  function sentence(id, placement) {
    const L = get(id);
    if (L.cmd) return cmdSentence(L, placement);
    const c = choiceOf(L, placement);
    const parts = [];
    for (const p of L.segments(c)) {
      if (typeof p === 'string') { if (p) parts.push({ kind: 'text', text: p }); continue; }
      const s = L.slots.find((x) => x.id === p.slot);
      const b = c[p.slot];
      parts.push({ kind: 'slot', slot: s.id, hint: s.hint, accepts: [...s.accepts], block: b ? { id: b.id, text: b.text, group: b.group } : null });
    }
    const full = isFull(placement);
    const valid = isValid(L, placement);
    return { parts, text: sentenceText(L, c), full, ready: full && valid, message: full && !valid ? L.invalidMsg || '这样拼不成一句话。' : null };
  }
  const accepts = (id, slotId, blockId) => {
    const L = get(id);
    const s = L.slots.find((x) => x.id === slotId);
    const b = L.blocks.find((x) => x.id === blockId);
    return !!(s && b && s.accepts.includes(b.group));
  };
  function check(id, placement) {
    const L = get(id);
    if (L.cmd) return cmdCheck(L, placement);
    if (L.mode !== 'build') throw new Error(`${id} 不是“说准它”关`);
    if (!isValid(L, placement)) throw new Error('句子还没拼好，不能检查');
    const c = choiceOf(L, placement);
    const text = sentenceText(L, c);
    const r = verdictOf(id).combos[keyOf(placement)];
    if (!r) throw new Error(`Lean 的判定里没有这句：${text}`);
    if (r.eq) {
      return {
        pass: true, sentence: text, title: TEXT.pass.title, quip: TEXT.pass.quip,
        explain: TEXT.pass.explain.replace('{情况数}', L.countNote),
        lean: { code: leanPretty(L.build(c)), note: L.leanNote, legend: TEXT.leanLegend, theorem: r.thm },
      };
    }
    const [iv, it, im] = L.intentReason(r.w);
    const [sv, st, sm] = L.reason(c, r.w);
    if (iv !== r.i || sv !== r.s || iv === sv) throw new Error(`${id} 的解释和 Lean 的判定对不上：${text}`);
    return {
      pass: false, kind: r.kind, sentence: text, title: TEXT[r.kind].title, summary: TEXT[r.kind].summary,
      situation: situation(id, r.w, [iv ? st : it], [iv ? sm : im]),
      original: rowOf('原话', iv, it, im),
      yours: rowOf('你的句子', sv, st, sm),
      lean: { theorem: r.thm },
    };
  }

  // ---------- 说服它（第三章）：理由卡放进“因为……，所以……” ----------
  // placement：三个理由格里的卡片 id，空着的格子用 null；不用填满，至少放一张才能检查。
  const chosenOf = (L, placement) => placement.filter(Boolean);
  const cmdText = (L, chosen) => `因为${chosen.map((id) => L.blocks.find((b) => b.id === id).text).join('，')}，所以${L.conclusion}。`;
  function cmdSentence(L, placement) {
    const chosen = chosenOf(L, placement);
    const parts = [{ kind: 'text', text: '因为' }];
    L.slots.forEach((s, k) => {
      const b = L.blocks.find((x) => x.id === placement[k]);
      parts.push({ kind: 'slot', slot: s.id, hint: s.hint, accepts: [...s.accepts], block: b ? { id: b.id, text: b.text, group: b.group } : null });
    });
    parts.push({ kind: 'text', text: `所以${L.conclusionShort || L.conclusion}。` });
    const ready = chosen.length > 0;
    return { parts, text: ready ? cmdText(L, chosen) : '', full: ready, ready, message: null };
  }
  // 网页这边的大白话模型（src/levels-ch3.mjs）和 Lean 的判定逐条核对，对不上就报错
  const cmdCard = (L, id) => L.cards.find((c) => c.id === id);
  const cmdKnownIn = (L, name) => (L.known.world ? name === L.known.world : L.known.cards.every((id) => cmdCard(L, id).holds(L.W[name])));
  function cmdStatus(L, v, id) {
    const st = v.cards[id] && v.cards[id].status;
    const c = cmdCard(L, id);
    const ok = st === 'true' ? (L.known.world ? c.holds(L.W[L.known.world]) : L.known.cards.includes(id))
      : st === 'false' ? !!L.refute[id] && cmdKnownIn(L, L.known.world || L.refute[id].world) && !c.holds(L.W[L.known.world || L.refute[id].world])
        : st === 'unsure' ? !!L.unsure[id] && v.cards[id].world === L.unsure[id].fail && cmdKnownIn(L, L.unsure[id].fail) && !c.holds(L.W[L.unsure[id].fail])
          : false;
    if (!ok) throw new Error(`${L.id} 的“${c.text}”：解释和 Lean 的判定对不上`);
    return st;
  }
  function cmdCheck(L, placement) {
    const chosen = chosenOf(L, placement);
    if (!chosen.length) throw new Error('还没放理由，不能检查');
    const T = L.text;
    const v = verdictOf(L.id);
    const text = cmdText(L, chosen);
    const card = (id) => cmdCard(L, id);
    // 1. 框里有不对或者不一定的理由：指出第一条（按框里的顺序）
    const bad = chosen.find((id) => cmdStatus(L, v, id) !== 'true');
    if (bad) {
      const isFalse = v.cards[bad].status === 'false';
      const f = isFalse ? L.refute[bad] : L.unsure[bad];
      const t = isFalse ? T.falseCard : T.unsure;
      return {
        pass: false, kind: isFalse ? 'false' : 'unsure', sentence: text, title: t.title, summary: t.summary,
        lead: f.lead || t.lead, mineLabel: T.mineLabel, card: bad,
        situation: { id: `${isFalse ? 'real' : 'maybe'}-${bad}`, text: f.sit, facts: f.facts(), highlight: {} },
        rows: [{ label: card(bad).text, ok: false, text: f.why }],
        lean: { theorem: v.cards[bad].thm },
      };
    }
    // 2. 理由都成立：查 Lean 的判定，够了就是证明，不够就有一种反例情况
    const r = v.sets[[...chosen].sort().join(',')];
    if (!r) throw new Error(`Lean 的判定里没有这种挑法：${text}`);
    const covered = L.needs.every((id) => chosen.includes(id));
    if (r.proved) {
      if (!covered) throw new Error(`${L.id}：Lean 说理由够了，网页的解释却不这么认为：${text}`);
      return {
        pass: true, sentence: text, title: T.pass.title, quip: L.quip, explain: L.proofText(chosen),
        lean: { code: L.leanShow, note: L.leanNote, legend: L.leanLegend || T.leanLegend, theorem: r.thm },
      };
    }
    const w = L.counters[r.world], world = L.W[r.world];
    const first = L.counter.find((x) => chosen.every((id) => card(id).holds(L.W[x])));
    if (covered || !w || !world || first !== r.world || L.concl(world) || !chosen.every((id) => card(id).holds(world) && w.why[id])
      || (w.miss && (chosen.includes(w.miss) || card(w.miss).holds(world)))) {
      throw new Error(`${L.id}：反例情况 ${r.world} 和网页的解释对不上：${text}`);
    }
    return {
      pass: false, kind: 'short', sentence: text, title: T.short.title, summary: T.short.summary,
      // 先说玩家没说的是哪件事，再给情况（直接甩出“有人记错了”的情况会让人摸不着头脑）
      lead: w.missing ? `${w.missing}，${T.short.then}` : T.short.lead, missing: w.miss || null, mineLabel: T.mineLabel,
      situation: { id: r.world, text: w.sit, facts: w.facts(), highlight: {} },
      rows: [...chosen.map((id) => ({ label: card(id).text, ok: true, text: w.why[id] })), { label: `结论：${L.conclusion}`, ok: false, text: w.whyNot }],
      lean: { theorem: r.thm },
    };
  }

  // ---------- 挑错：判断玩家摆的情况 ----------
  function judge(id, factsOrId) {
    const L = get(id);
    if (L.mode !== 'hunt') throw new Error(`${id} 不是“挑错”关`);
    const w = typeof factsOrId === 'number' ? factsOrId : situationOf(id, factsOrId);
    const v = verdictOf(id);
    const it = v.intentTbl[w] === '1';
    const at = v.aiTbl[w] === '1';
    const [iv, itext, imark] = L.intentReason(w);
    const [av, atext, amark] = L.aiReason(w);
    if (iv !== it || av !== at) throw new Error(`${id} 的解释和 Lean 的判定对不上：情况 ${w}`);
    const caught = it !== at;
    const blame = caught ? [it ? atext : itext] : it ? [] : [itext, atext];
    const blameMarks = caught ? [it ? amark : imark] : it ? [] : [imark, amark];
    return {
      caught, w,
      title: caught ? TEXT.huntWin : TEXT.huntMiss,
      quip: caught ? TEXT.huntWinQuip : null,
      summary: caught ? null : TEXT.huntMissSummary.replace('{成立或不成立}', it ? TEXT.yes : TEXT.no),
      // 没抓到时多说的一句引导（只有几关有，比如第 15、20 关，见 levels.mjs 的 nudge）
      nudge: !caught && L.nudge ? L.nudge(w, it, at) : null,
      explain: caught ? L.winText(w, it) : null,
      fixSays: caught ? L.fixSays : null,
      situation: situation(id, w, blame, blameMarks),
      original: rowOf('原话', it, itext, imark),
      ai: rowOf('较真的说法', at, atext, amark),
      lean: { original: leanPretty(L.intent), ai: leanPretty(L.ai), note: L.leanNote, legend: TEXT.leanLegend },
    };
  }

  // ---------- 试玩记录 ----------
  const pad = (n) => String(n).padStart(2, '0');
  const fmtDur = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
  function freshRecord() {
    return {
      v: 2, tester: '', startedAt: null,
      levels: Object.fromEntries(LEVEL_LIST.map((L) => [L.id, { t0: null, tEnd: null, attempts: 0, hints: 0, leanSeen: false, passed: false, skipped: false, log: [] }])),
      survey: { prefer: '', more: '', note: '' },
    };
  }
  // 存下的记录里少了新加的关（比如加关之前存的），就给新关补上空白记录，已经玩过的关照旧保留
  function upgrade(saved) {
    if (!saved || saved.v !== 2 || !saved.levels || typeof saved.levels !== 'object') return null;
    const fresh = freshRecord();
    const known = LEVEL_LIST.filter((L) => saved.levels[L.id]);
    if (!known.length) return null;
    for (const L of LEVEL_LIST) if (!saved.levels[L.id]) saved.levels[L.id] = fresh.levels[L.id];
    for (const id of Object.keys(saved.levels)) if (!byId[id]) delete saved.levels[id];
    if (!saved.survey) saved.survey = fresh.survey;
    return saved;
  }
  function recorder(saved) {
    const R = upgrade(saved) || freshRecord();
    const lv = (id) => { get(id); return R.levels[id]; };
    const open = (S) => !S.passed && !S.skipped;
    const status = (id) => { const S = lv(id); return S.passed ? '通过' : S.skipped ? '跳过' : '未完成'; };
    const time = (id) => { const S = lv(id); return S.t0 && S.tEnd ? fmtDur(S.tEnd - S.t0) : '—'; };
    // 有了选关页（2026-12-21 起），玩过的关还能再进去：过了的关再玩一遍不记（提交、提示都不算，还是通过）；
    // 跳过的关回来做对了，算通过（AI 页的 jiaozhen_ai_rec 也是这样）
    return {
      data: R,
      enter(id) { const S = lv(id); if (!R.startedAt) R.startedAt = Date.now(); if (!S.t0) S.t0 = Date.now(); },
      // via 是 'ask'：玩家同一关错了两次，结果面板主动问要不要看提示，玩家点了“看提示”（2026-12-22 起，另记在 hintsFromAsk）
      hint(id, via) { const S = lv(id); if (!S.passed) { S.hints += 1; if (via === 'ask') S.hintsFromAsk = (S.hintsFromAsk || 0) + 1; } },
      sawLean(id) { lv(id).leanSeen = true; },
      submitBuild(id, result) {
        const S = lv(id);
        if (S.passed) return;
        S.attempts += 1;
        const mark = { loose: '✗太松', strict: '✗太严', false: '✗有一条不对', unsure: '✗有一条不一定', short: '✗理由不够' };
        S.log.push(`${result.sentence}${result.pass ? '✓' : mark[result.kind]}`);
        if (result.pass) { S.passed = true; S.skipped = false; S.tEnd = Date.now(); }
      },
      submitHunt(id, result) {
        const S = lv(id);
        if (S.passed) return;
        S.attempts += 1;
        S.log.push(`情况 ${result.w} ${result.caught ? '✓' : '✗'}`);
        if (result.caught) { S.passed = true; S.skipped = false; S.tEnd = Date.now(); }
      },
      skip(id) { const S = lv(id); if (open(S)) { S.skipped = true; S.tEnd = Date.now(); } },
      setTester(name) { R.tester = String(name || ''); },
      setSurvey(key, value) { if (key in R.survey) R.survey[key] = String(value || ''); },
      status, time,
      text(now = new Date()) {
        const d = now;
        const lines = [
          // 有第三章的关（完整版、第三章样品）时标题写明关数，汇总脚本（server/summarize.mjs）两种都认
          levels.some((P) => P.cmd) ? `《较真》完整版试玩结果（${levels.length} 关）` : '《较真》试玩原型 v2 结果',
          `试玩者：${R.tester.trim() || '未填'}　时间：${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`,
        ];
        levels.forEach((P) => {
          const S = R.levels[P.id];
          let line = `第${P.n}关 ${P.name}（${P.tag}）：${status(P.id)}｜提交 ${S.attempts} 次｜用时 ${time(P.id)}｜提示 ${S.hints} 次`;
          line += `｜看过 Lean 写法：${S.leanSeen ? '是' : '否'}`;
          lines.push(line);
          if (S.log.length) lines.push(`　提交记录：${S.log.join('；')}`);
        });
        const first3 = levels.slice(0, 3).every((P) => R.levels[P.id].passed);
        lines.push(`前 3 关：${first3 ? '全部通过' : '没有全部通过'}（有没有靠讲解，由主持人另记）`);
        lines.push(`更喜欢哪种关：${R.survey.prefer || '未答'}`);
        lines.push(`再出 10 关还想玩吗：${R.survey.more || '未答'}`);
        lines.push(`卡住或有意思的地方：${R.survey.note.trim() || '未填'}`);
        return lines.join('\n');
      },
    };
  }

  return {
    meta: {
      lean: VERDICTS.lean, theorems: VERDICTS.theorems, sentences: VERDICTS.sentences,
      comparisons: VERDICTS.comparisons, axioms: VERDICTS.axioms, generatedAt: VERDICTS.generatedAt,
    },
    labels: { people: [...PEOPLE], keys: KEYS.map((k) => `钥匙 ${k}`), doors: DOORS.map((d) => `${d} 号门`), days: [...DAYS] },
    text: TEXT,
    levels, level,
    sentence, accepts, check,
    blankFacts, factsOf, situationOf, judge,
    recorder,
  };
}
