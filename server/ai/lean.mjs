// 在服务器上跑 Lean，以及检查 AI 写的 Lean 片段安不安全。
//
// AI 写的东西（玩家的话翻成的命题、证明里的每一步）会拼进一个 Lean 文件里编译。玩家能在框里写任何话，
// 可能有人想借 AI 之手让服务器执行别的代码（Lean 的 #eval、run_cmd 之类能执行程序）。所以：
//   1. 片段只许用很少的字符和词（白名单）：命题和证明用得到的逻辑符号、几十个证明用的词、这一关的人名和谓词、
//      短的局部名字（h1、hp 之类）。#、引号、反引号、@[、注释块、IO、Lean、theorem、def、open、set_option …… 一律不行。
//   2. Lean 进程只拿到最少的环境变量（拿不到 ANTHROPIC_API_KEY 和管理口令），在临时目录里跑，
//      限内存、限时间，同时最多跑几个（JZ_LEAN_JOBS，默认 3）。
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';

export const leanBin = () => process.env.LEAN || 'lean';

// ---------- 同时最多跑几个 Lean ----------
let running = 0;
const queue = [];
const maxJobs = () => Math.max(1, Number(process.env.JZ_LEAN_JOBS) || 3);
function acquire() {
  if (running < maxJobs()) { running++; return Promise.resolve(); }
  return new Promise((ok) => queue.push(ok));
}
function release() {
  const next = queue.shift();
  if (next) next(); else running--;
}

// Lean 进程的环境变量：只给找得到 Lean 需要的几个
function leanEnv() {
  const keep = ['PATH', 'HOME', 'ELAN_HOME', 'ELAN_TOOLCHAIN', 'LEAN_PATH', 'LEAN_SYSROOT', 'LD_LIBRARY_PATH', 'LANG', 'LC_ALL', 'TMPDIR', 'SystemRoot', 'USERPROFILE'];
  const env = {};
  for (const k of keep) if (process.env[k] != null) env[k] = process.env[k];
  return env;
}

// Lean 的这条消息算不算失败：错误算；警告里只有用了 sorry 的算
export const isBad = (m) => m.severity === 'error' || (m.severity === 'warning' && /sorry/i.test(m.text));

// 编译一段 Lean 代码（从标准输入送进去），返回 { ok, messages: [{ severity, line, col, text }], ms, timedOut }。ok：没有错误、没用 sorry、没超时
export async function runLean(src, { timeoutMs = Number(process.env.JZ_LEAN_TIMEOUT_MS) || 30000, memMb = 3072 } = {}) {
  await acquire();
  const t0 = Date.now();
  try {
    return await new Promise((ok, fail) => {
      let out = '', err = '', timedOut = false;
      const p = spawn(leanBin(), ['--json', '--stdin', `--memory=${memMb}`, '-DmaxHeartbeats=400000'], {
        cwd: tmpdir(), env: leanEnv(), stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true,
      });
      const timer = setTimeout(() => { timedOut = true; p.kill('SIGKILL'); }, timeoutMs);
      p.stdout.on('data', (c) => { out += c; if (out.length > 4e6) p.kill('SIGKILL'); });
      p.stderr.on('data', (c) => { err += c; if (err.length > 1e6) p.kill('SIGKILL'); });
      p.on('error', (e) => { clearTimeout(timer); fail(Object.assign(new Error(`找不到 Lean（${leanBin()}）：${e.message}`), { code: 'NOLEAN' })); });
      p.on('close', (code) => {
        clearTimeout(timer);
        const messages = [];
        for (const line of out.split('\n')) {
          if (!line.trim()) continue;
          try {
            const m = JSON.parse(line);
            messages.push({ severity: m.severity, line: m.pos ? m.pos.line : 0, col: m.pos ? m.pos.column : 0, text: String(m.data || '') });
          } catch (e) {
            messages.push({ severity: 'error', line: 0, col: 0, text: line });
          }
        }
        if (err.trim()) messages.push({ severity: 'error', line: 0, col: 0, text: err.trim().slice(0, 2000) });
        // 警告（比如“这个名字没用上”）不算失败；用了 sorry 的警告算
        const bad = messages.some(isBad);
        ok({ ok: code === 0 && !bad && !timedOut, code, messages, ms: Date.now() - t0, timedOut });
      });
      p.stdin.on('error', () => {}); // 进程先退出时写不进去，不算错
      p.stdin.end(src);
    });
  } finally {
    release();
  }
}

// 看看 Lean 能不能用（服务器启动时和 /api/ai/status 用）
let leanInfo = null;
export async function leanVersion() {
  if (leanInfo) return leanInfo;
  const r = await runLean('#eval Lean.versionString', { timeoutMs: 120000 }).catch((e) => ({ ok: false, messages: [{ text: e.message }] }));
  const m = r.messages && r.messages.find((x) => x.severity === 'information');
  leanInfo = r.ok && m ? { ok: true, version: m.text.replace(/"/g, '') } : { ok: false, error: (r.messages || []).map((x) => x.text).join('\n').slice(0, 500) };
  return leanInfo;
}

// ---------------------------------------------------------------------
// AI 写的 Lean 片段：白名单检查
// ---------------------------------------------------------------------
// 证明和命题里用得到的词（关键字、策略、核心库里的几个定理名）
const LEAN_OK = new Set(`
fun by have show from exact intro intros rintro apply refine refine' constructor cases rcases obtain with at
simp simp_all only omega decide rfl trivial contradiction assumption absurd left right exists exfalso by_cases
rename_i next match nomatch nofun if then else let this suffices calc case all_goals any_goals first repeat try
focus revert specialize subst rw rewrite unfold injection induction generalize using simpa change exacts
True False Or And Not Iff Exists Eq Ne Bool true false not and or id Decidable Classical
inl inr intro elim left right mp mpr symm trans imp mt byContradiction em choice not_not resolve_left resolve_right
of_not_not absurd elim congrArg congrFun propext funext of_decide_eq_true decide_eq_true
`.split(/\s+/).filter(Boolean));
// 局部名字（h1、hp、hxm 之类）可以随便起，但不能是下面这些词：它们能开始一条新命令，或者能借来做坏事
const DENY = new Set(`
theorem lemma def abbrev instance example axiom axioms opaque structure inductive class attribute open export
namespace section end variable universe macro syntax elab notation infix infixl infixr prefix postfix mutual
deriving initialize private partial unsafe local scoped import omit include sorry admit native eval reduce
print check exit panic trace grind aesop extern where in do for unless return mut set run declare register
implemented extern builtin termination decreasing noncomputable protected
simproc dsimproc seal unseal public meta module prelude nonrec binop unop
`.split(/\s+/).filter(Boolean));
// 不许带下划线：run_cmd、set_option 这类带下划线的词能开始一条新命令
const LOCAL = /^[a-z][a-z0-9']{0,7}[₀-₉]*$/;
// 能出现的字符：ASCII 字母数字、空白、少量标点，加上逻辑符号
const CHARSET = /^[A-Za-z0-9_\s.,:;()[\]{}<>=+\-*/|?'·⟨⟩¬∧∨→↔∀∃≠≤≥∈∉↦λ←₀-₉∘]*$/u;

// 检查一段 AI 写的 Lean。kind：'prop'（一句命题，一行）或 'tactic'（证明里的一段策略，可以多行）。
// vocab：这一关能用的名字（人名、谓词、Person、W、w、S1…、h1…、s1… 等）。不安全就返回原因（字符串），安全返回 null。
export function unsafeLean(code, kind, vocab) {
  if (typeof code !== 'string') return '不是字符串';
  const max = kind === 'prop' ? 320 : 900;
  if (!code.trim()) return '是空的';
  if (code.length > max) return `太长了（${code.length} 个字符，最多 ${max}）`;
  if (kind === 'prop' && /[\r\n]/.test(code)) return '命题要写在一行里';
  if (!CHARSET.test(code)) {
    const bad = [...code].find((ch) => !CHARSET.test(ch));
    return `有不许用的字符：${JSON.stringify(bad)}`;
  }
  if (/--|\/-|-\//.test(code)) return '不许写注释';
  if (/\^/.test(code)) return '不许用 ^';
  if (/\d{4,}/.test(code)) return '数太大';
  // 一句命题里 ∀、∃ 太多，Lean 要查的情况会多得算不完
  if (kind === 'prop' && (code.match(/[∀∃]/g) || []).length > 4) return '太复杂了（∀、∃ 最多 4 个）';
  if (/[A-Za-z0-9_'₀-₉]\?/.test(code)) return '不许用 exact? 这类会去库里乱找的写法';
  const words = code.match(/[A-Za-z_][A-Za-z0-9_'₀-₉]*(?:\.[A-Za-z0-9_'₀-₉]+)*/g) || [];
  if (words.length > 400) return '太长了';
  for (const word of words) {
    for (const part of word.split('.')) {
      if (!part || /^\d+$/.test(part) || /^_+$/.test(part)) continue;
      if (vocab.has(part) || LEAN_OK.has(part)) continue;
      if (LOCAL.test(part) && !DENY.has(part.replace(/[₀-₉']+$/, ''))) continue;
      return `有不认识的名字：${part}`;
    }
  }
  // 括号要配对（不许借右括号把后面的东西挤出去）
  const pairs = { ')': '(', ']': '[', '}': '{', '⟩': '⟨' };
  const stack = [];
  for (const ch of code) {
    if ('([{⟨'.includes(ch)) stack.push(ch);
    else if (pairs[ch]) { if (stack.pop() !== pairs[ch]) return '括号没配对'; }
  }
  if (stack.length) return '括号没配对';
  return null;
}

// 一关能用的名字
export function vocabOf(L, extra = []) {
  return new Set(['Person', 'W', 'w', 'Known', 'Concl', 'allW', ...L.people.map((p) => p.id), ...L.attrs.map((a) => a.lean),
    ...L.facts.map((f) => f.id), ...extra]);
}
