// 《较真》在 Cloudflare 上的后端（Worker）。地址都在 /jiaozhen 下（路由 play.s2i2.si/jiaozhen*，前缀见 paths.mjs），
// 游戏网页是 public/jiaozhen/ 里的静态文件，下面这些地址由这里处理（都省掉了前缀 /jiaozhen）：
//   POST /api/log            收一份试玩记录（网页每次作答后自动发，见 ../build/build-d.mjs 的 JZSTORE），写进 D1
//   GET  /health             回 ok
//   GET  /admin              看结果的网页（要密码）：每人每关一张表、每关汇总、停在哪、问卷和留言、每人的提交记录
//   GET  /admin/results.csv  每人每关一行，Excel 能直接打开
//   GET  /admin/report.md    和 ../server/summarize.mjs 一样的汇总报告
//   GET  /admin/sessions.json 全部原始记录（备份用）
//   /ai、/api/ai/…          AI 关（第 26 关）：网页在这里，作答转给 Vercel 上的函数（AI_ORIGIN），见 ai.mjs；没接上时 /ai 是演示版
//   GET  /admin/ai           AI 关的作答：大家写了什么、较真怎么判的、花了多少钱（/admin/ai.csv 下载）
// /admin 开头的地址都用浏览器自带的登录框（Basic Auth），密码是 Cloudflare 里的 secret ADMIN_PASSWORD；没设就不开。
// /admin 默认只看前 20 关，加 ?levels=all 看全部。不用 cookie，不存 IP（IP 只在限速时用一下）。
// 不在 /jiaozhen 下的地址（根路径、搬家前的旧地址）平时归根路径的 Worker play-home（../root/）；进到这里时也照 paths.mjs 跳。
import { fromSession, summarize } from '../../server/summarize.mjs';
import { LEVELS, GAME_TITLE } from './levels.gen.mjs';
import { isAiPath, handleAI, aiAdmin } from './ai.mjs';
import { BASE, legacy } from './paths.mjs';

const MAX_BODY = 512 * 1024; // 一份记录一般十几 KB
const SID = /^[A-Za-z0-9_-]{8,80}$/;
const FOCUS = 20; // /admin 默认看前几关

// ---------- 收记录 ----------
// 检查一份记录的样子，和 server/server.mjs 的 check 一样，不对就不存
export function check(p) {
  if (!p || typeof p !== 'object' || p.v !== 1) return '不是试玩记录';
  if (typeof p.sid !== 'string' || !SID.test(p.sid)) return 'sid 不对';
  const R = p.record;
  if (!R || typeof R !== 'object' || !R.levels || typeof R.levels !== 'object' || Array.isArray(R.levels)) return '缺 record.levels';
  if (R.sid !== p.sid) return 'sid 和记录里的不一致';
  if (!Array.isArray(p.levels) || p.levels.length > 200) return '缺 levels';
  return null;
}

const int = (x, lo = 0, hi = Number.MAX_SAFE_INTEGER) => {
  if (x === null || x === undefined || x === '' || typeof x === 'boolean') return null;
  const v = Math.trunc(Number(x));
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null;
};
const str = (x, max) => String(x ?? '').slice(0, max);

// 一份记录 → players 的一行 + level_results 的几行（只要玩到的关）
export function digest(p) {
  const R = p.record;
  const sentAt = int(p.sentAt) ?? Date.now();
  const metas = p.levels
    .filter((L) => L && typeof L.id === 'string' && int(L.n) != null)
    .map((L) => ({ id: str(L.id, 40), n: int(L.n, 0, 999), name: str(L.name, 80), tag: str(L.tag, 40) }))
    .sort((a, b) => a.n - b.n);
  let passed = 0, skipped = 0, stopAt = null;
  const rows = [];
  for (const L of metas) {
    const r = R.levels[L.id] && typeof R.levels[L.id] === 'object' ? R.levels[L.id] : {};
    const isPassed = r.passed === true;
    const isSkipped = !isPassed && r.skipped === true;
    if (isPassed) passed += 1;
    else if (isSkipped) skipped += 1;
    else if (stopAt == null) stopAt = L.n;
    const t0 = int(r.t0) || null;
    const tEnd = int(r.tEnd) || null;
    const attempts = int(r.attempts, 0, 1e6) ?? 0;
    if (!t0 && !attempts) continue; // 没玩到
    const log = Array.isArray(r.log) ? r.log.slice(0, 300).map((s) => str(s, 500)) : [];
    const done = isPassed || isSkipped;
    const end = done ? tEnd : sentAt;
    rows.push({
      id: L.id, n: L.n, name: L.name, tag: L.tag,
      status: isPassed ? '通过' : isSkipped ? '跳过' : '未完成',
      passed: isPassed ? 1 : 0,
      time_sec: t0 && end && end >= t0 ? Math.round((end - t0) / 1000) : null,
      attempts,
      retries: Math.max(0, attempts - (isPassed ? 1 : 0)),
      hints: int(r.hints, 0, 1e6) ?? 0,
      lean_seen: r.leanSeen === true ? 1 : 0,
      last_wrong: [...log].reverse().find((s) => s.includes('✗')) || '',
      log: JSON.stringify(log),
      entered_at: t0,
      ended_at: done ? tEnd : null,
    });
  }
  const S = R.survey && typeof R.survey === 'object' ? R.survey : {};
  return {
    player: {
      sid: p.sid, tester: str(R.tester, 80).trim(), game: str(p.game, 120), sent_at: sentAt, started_at: int(R.startedAt) || null,
      levels_total: metas.length, passed, skipped, stop_at: stopAt,
      survey_prefer: str(S.prefer, 40), survey_more: str(S.more, 40), survey_note: str(S.note, 4000).trim(),
    },
    rows,
  };
}

// 同一位玩家后发的覆盖先发的；浏览器发出时间更早的（晚到的旧记录）不覆盖。没变的关不重写，省写入次数。
const SQL_PLAYER = `INSERT INTO players (sid, tester, game, first_seen, last_seen, sent_at, reports, started_at, levels_total, passed, skipped, stop_at,
    survey_prefer, survey_more, survey_note, payload)
  VALUES (?1, ?2, ?3, ?4, ?4, ?5, 1, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)
  ON CONFLICT (sid) DO UPDATE SET tester = excluded.tester, game = excluded.game, last_seen = excluded.last_seen,
    sent_at = excluded.sent_at, reports = players.reports + 1, started_at = excluded.started_at, levels_total = excluded.levels_total,
    passed = excluded.passed, skipped = excluded.skipped, stop_at = excluded.stop_at, survey_prefer = excluded.survey_prefer,
    survey_more = excluded.survey_more, survey_note = excluded.survey_note, payload = excluded.payload
  WHERE excluded.sent_at >= players.sent_at`;
const COLS = ['n', 'name', 'tag', 'status', 'passed', 'time_sec', 'attempts', 'retries', 'hints', 'lean_seen', 'last_wrong', 'log', 'entered_at', 'ended_at'];
const SQL_LEVELS = `INSERT INTO level_results (sid, level_id, ${COLS.join(', ')}, sent_at, updated_at)
  SELECT ?1, json_extract(value, '$.id'), ${COLS.map((c) => `json_extract(value, '$.${c}')`).join(', ')}, ?2, ?3
  FROM json_each(?4) WHERE true
  ON CONFLICT (sid, level_id) DO UPDATE SET ${COLS.map((c) => `${c} = excluded.${c}`).join(', ')}, sent_at = excluded.sent_at, updated_at = excluded.updated_at
  WHERE excluded.sent_at >= level_results.sent_at AND (${COLS.map((c) => `level_results.${c} IS NOT excluded.${c}`).join(' OR ')})`;

export async function saveLog(db, p, now = new Date()) {
  const { player: P, rows } = digest(p);
  const iso = now.toISOString();
  const res = await db.batch([
    db.prepare(SQL_PLAYER).bind(P.sid, P.tester, P.game, iso, P.sent_at, P.started_at, P.levels_total, P.passed, P.skipped, P.stop_at,
      P.survey_prefer, P.survey_more, P.survey_note, JSON.stringify(p)),
    db.prepare(SQL_LEVELS).bind(P.sid, P.sent_at, iso, JSON.stringify(rows)),
  ]);
  return res.reduce((s, r) => s + ((r.meta && r.meta.rows_written) || 0), 0);
}

// ---------- 小工具 ----------
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
function send(code, body = '', type = 'text/plain; charset=utf-8', extra = {}) {
  return new Response(code === 204 ? null : body, {
    status: code,
    headers: { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store', ...extra },
  });
}
const ipOf = (req) => req.headers.get('CF-Connecting-IP') || 'local';
async function limited(limiter, key) {
  if (!limiter) return false;
  try { return !(await limiter.limit({ key })).success; } catch (e) { return false; }
}
async function readBody(req) {
  const len = Number(req.headers.get('Content-Length') || 0);
  if (len > MAX_BODY) return { tooBig: true };
  const buf = await req.arrayBuffer();
  if (buf.byteLength > MAX_BODY) return { tooBig: true };
  return { text: new TextDecoder().decode(buf) };
}

// 密码比较：不因为前几个字对了就早早返回
function sameSecret(a, b) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < y.length; i++) diff |= (x[i % (x.length || 1)] || 0) ^ y[i];
  return diff === 0 && x.length === y.length;
}
function authorized(req, password) {
  const m = /^Basic\s+([A-Za-z0-9+/=]+)\s*$/i.exec(req.headers.get('Authorization') || '');
  if (!m) return false;
  let pair;
  try { pair = new TextDecoder().decode(Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0))); } catch (e) { return false; }
  const i = pair.indexOf(':');
  return i > -1 && sameSecret(pair.slice(i + 1), password);
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (s) => (s == null ? '—' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`);
const median = (xs) => { if (!xs.length) return null; const a = [...xs].sort((x, y) => x - y), k = a.length >> 1; return a.length % 2 ? a[k] : (a[k - 1] + a[k]) / 2; };
const who = (P) => P.tester || `匿名 ${P.sid.slice(0, 6)}`;
const parseEntry = (s) => { const m = /^(.*?)\s*(✓|✗(.*))$/.exec(String(s).trim()); return m ? { text: m[1], ok: m[2] === '✓', mark: (m[3] || '').trim() } : { text: String(s), ok: false, mark: '' }; };
const logOf = (row) => { try { const a = JSON.parse(row.log || '[]'); return Array.isArray(a) ? a.map(String) : []; } catch (e) { return []; } };

// ---------- 读出 ----------
async function loadAll(db) {
  const players = (await db.prepare(`SELECT sid, tester, game, first_seen, last_seen, sent_at, reports, started_at, levels_total, passed, skipped, stop_at,
    survey_prefer, survey_more, survey_note FROM players ORDER BY first_seen`).all()).results;
  const rows = (await db.prepare('SELECT * FROM level_results ORDER BY sid, n').all()).results;
  const byPlayer = new Map(players.map((P) => [P.sid, new Map()]));
  for (const r of rows) if (byPlayer.has(r.sid)) byPlayer.get(r.sid).set(r.n, r);
  // 关卡清单：这一版的，加上记录里出现过、清单里没有的（比如以前放过别的版本）
  const levels = new Map(LEVELS.map((L) => [L.n, L]));
  for (const r of rows) if (!levels.has(r.n)) levels.set(r.n, { n: r.n, id: r.level_id, name: r.name, tag: r.tag });
  return { players, byPlayer, levels: [...levels.values()].sort((a, b) => a.n - b.n) };
}
const pickLevels = (levels, url) => (url.searchParams.get('levels') === 'all' ? levels : levels.filter((L) => L.n <= FOCUS));

// ---------- CSV ----------
const csvCell = (v) => {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // 免得 Excel 把玩家写的字当公式
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
function csv({ players, byPlayer }, levels) {
  const head = ['匿名id', '代号', '第几关', '关卡id', '关名', '类型', '状态', '是否通关', '用时（秒）', '提交次数', '重试次数', '提示次数', '看过Lean写法',
    '卡在哪一步（最后一次错的提交）', '全部提交记录', '进关时间', '最后上报时间'];
  const lines = [head.map(csvCell).join(',')];
  for (const P of players) {
    for (const L of levels) {
      const r = byPlayer.get(P.sid).get(L.n);
      lines.push([P.sid, P.tester, L.n, L.id, L.name, L.tag, r ? r.status : '没玩到', r ? r.passed : 0, r ? r.time_sec : '', r ? r.attempts : 0,
        r ? r.retries : 0, r ? r.hints : 0, r ? r.lean_seen : 0, r ? r.last_wrong : '', r ? logOf(r).join('；') : '',
        r && r.entered_at ? new Date(r.entered_at).toISOString() : '', P.last_seen].map(csvCell).join(','));
    }
  }
  return '﻿' + lines.join('\r\n') + '\r\n'; // 开头的 BOM 让 Excel 认出是 UTF-8
}

// ---------- /admin 网页 ----------
function cellOf(r) {
  if (!r) return { cls: 'none', text: '' };
  const extra = [r.retries ? `错${r.retries}` : '', r.hints ? `提${r.hints}` : ''].filter(Boolean).join(' ');
  if (r.status === '通过') return { cls: r.retries ? 'ok' : 'ok first', text: `✓ ${fmt(r.time_sec)}`, extra };
  if (r.status === '跳过') return { cls: 'skip', text: `跳 ${fmt(r.time_sec)}`, extra };
  return { cls: 'stuck', text: `卡 ${fmt(r.time_sec)}`, extra };
}
function adminPage(data, url, nonce) {
  const { players, byPlayer } = data;
  const levels = pickLevels(data.levels, url);
  const all = url.searchParams.get('levels') === 'all';
  const q = all ? '?levels=all' : '';
  const N = players.length;
  const rowsOf = (L) => players.map((P) => byPlayer.get(P.sid).get(L.n)).filter(Boolean);
  const timeTag = (iso) => (iso ? `<time datetime="${esc(iso)}">${esc(iso.slice(0, 16).replace('T', ' '))} UTC</time>` : '—');
  const out = [];
  out.push(`<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>较真 · 试玩结果</title><style>
body{font:14px/1.5 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;margin:24px;color:#1a1a1a;background:#fff}
h1{font-size:22px;margin:0 0 4px}h2{font-size:17px;margin:28px 0 8px}.sub{color:#666;margin:0 0 12px}a{color:#b3261e}
table{border-collapse:collapse;font-size:13px}th,td{border:1px solid #ddd;padding:4px 6px;text-align:left;vertical-align:top}
th{background:#f6f6f6;font-weight:600}.wrap{overflow-x:auto}.mat th,.mat td{white-space:nowrap;padding:3px 5px}.mat td{min-width:44px}.mat td small{display:block;color:#666;font-size:11px}
.mat th:first-child,.mat td:first-child{position:sticky;left:0;background:#fff;z-index:1;max-width:9em;overflow:hidden;text-overflow:ellipsis}
.ok{background:#eef7ee}.first{background:#dff0df}.skip{background:#f3f3f3;color:#666}.stuck{background:#fdecea}.none{background:#fff}
.legend span{display:inline-block;padding:0 6px;margin-right:6px;border:1px solid #ddd}.mono{font-family:ui-monospace,Menlo,monospace;color:#666}
details{margin:4px 0}summary{cursor:pointer}ul{margin:4px 0 8px;padding-left:20px}.bad{color:#b3261e}.good{color:#2e7d32}
</style></head><body>`);
  out.push(`<h1>《较真》试玩结果</h1><p class="sub">${esc(GAME_TITLE)} · ${N} 位试玩者 · 最后收到：${timeTag(players.reduce((m, P) => (P.last_seen > m ? P.last_seen : m), ''))}</p>`);
  out.push(`<p>${all ? `看的是全部 ${levels.length} 关 · <a href="${BASE}/admin">只看前 ${FOCUS} 关</a>` : `看的是前 ${FOCUS} 关 · <a href="${BASE}/admin?levels=all">看全部 ${data.levels.length} 关</a>`}
 · 下载：<a href="${BASE}/admin/results.csv${q}">每人每关（CSV）</a> · <a href="${BASE}/admin/report.md${q}" data-tz>汇总报告（Markdown）</a> · <a href="${BASE}/admin/sessions.json">原始记录（JSON）</a>
 · <a href="${BASE}/admin/ai">AI 关的作答</a></p>`);
  if (!N) { out.push('<p>还没有人玩过。</p></body></html>'); return out.join('\n'); }

  // 一览
  const done = (r) => r && (r.status === '通过' || r.status === '跳过');
  const first3 = players.filter((P) => [1, 2, 3].every((n) => (byPlayer.get(P.sid).get(n) || {}).status === '通过')).length;
  const finished = players.filter((P) => levels.every((L) => done(byPlayer.get(P.sid).get(L.n)))).length;
  const tally = (key, opts) => { const c = new Map(); for (const P of players) { const v = P[key] || '没答'; c.set(v, (c.get(v) || 0) + 1); } return [...c].sort((a, b) => opts.indexOf(a[0]) - opts.indexOf(b[0])).map(([o, k]) => `${esc(o)} ${k}`).join('，'); };
  out.push(`<h2>一览</h2><ul><li>前 3 关都过了：${first3} / ${N}</li><li>${all ? '全部' : `前 ${FOCUS} 关`}都玩完了（通过或跳过）：${finished} / ${N}</li>
<li>更喜欢哪种关：${tally('survey_prefer', ['把话说准', '挑较真的错', '说服较真', '差不多', '没答'])}</li><li>再出 10 关还想玩吗：${tally('survey_more', ['想', '看情况', '不想', '没答'])}</li></ul>
<p class="sub">问卷在最后一关之后，没玩完的人还没答。</p>`);

  // 每人每关
  out.push(`<h2>每人每关</h2><p class="legend sub"><span class="first">✓ 一次就过</span><span class="ok">✓ 错过几次才过</span><span class="stuck">卡：进了关还没过</span><span class="skip">跳：跳过</span>
时间是这一关的用时（卡住的关算到最后一次操作）；错 n = 错的提交次数，提 n = 看提示次数。鼠标停在格子上能看到他交过的每一句，手机上看最下面的“每人的提交记录”。</p>`);
  out.push('<div class="wrap"><table class="mat"><thead><tr><th>试玩者</th><th>通过</th><th>停在</th>'
    + levels.map((L) => `<th title="${esc(`${L.name}（${L.tag}）`)}">${L.n}</th>`).join('') + '</tr></thead><tbody>');
  for (const P of players) {
    const mine = byPlayer.get(P.sid);
    out.push(`<tr><td title="${esc(P.sid)}">${esc(who(P))}</td><td>${levels.filter((L) => (mine.get(L.n) || {}).status === '通过').length}</td><td>${P.stop_at ? `第 ${P.stop_at} 关` : '玩完了'}</td>`
      + levels.map((L) => {
        const r = mine.get(L.n), c = cellOf(r);
        const tip = r ? [`第 ${L.n} 关 ${L.name}：${r.status}，提交 ${r.attempts} 次`, ...logOf(r)].join('\n') : '';
        return `<td class="${c.cls}" title="${esc(tip)}">${esc(c.text)}${c.extra ? `<small>${esc(c.extra)}</small>` : ''}</td>`;
      }).join('') + '</tr>');
  }
  out.push('</tbody></table></div>');

  // 每关
  out.push('<h2>每关</h2><div class="wrap"><table><thead><tr><th>关</th><th>类型</th><th>玩到</th><th>通过</th><th>跳过</th><th>一次就过</th><th>平均重试</th><th>过关用时（中位数）</th><th>看过提示</th><th>看过 Lean</th><th>最常见的错（几个人）</th></tr></thead><tbody>');
  for (const L of levels) {
    const rs = rowsOf(L);
    const passed = rs.filter((r) => r.status === '通过');
    const wrong = new Map();
    for (const r of rs) for (const e of new Set(logOf(r).filter((s) => s.includes('✗')))) wrong.set(e, (wrong.get(e) || 0) + 1);
    const top = [...wrong].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([e, k]) => { const x = parseEntry(e); return `${esc(x.text)} <span class="bad">✗${esc(x.mark)}</span>（${k}）`; });
    out.push(`<tr><td>第 ${L.n} 关 ${esc(L.name)}</td><td>${esc(L.tag)}</td><td>${rs.length}</td><td>${passed.length}</td><td>${rs.filter((r) => r.status === '跳过').length}</td>
<td>${passed.filter((r) => r.attempts === 1).length}</td><td>${rs.length ? (rs.reduce((s, r) => s + r.retries, 0) / rs.length).toFixed(1) : '—'}</td>
<td>${fmt(median(passed.map((r) => r.time_sec).filter((s) => s != null)))}</td><td>${rs.filter((r) => r.hints > 0).length}</td><td>${rs.filter((r) => r.lean_seen).length}</td><td>${top.join('<br>') || '—'}</td></tr>`);
  }
  out.push('</tbody></table></div>');

  // 停在哪
  const stops = new Map();
  for (const P of players) { const L = levels.find((x) => !done(byPlayer.get(P.sid).get(x.n))); if (L) stops.set(L.n, (stops.get(L.n) || 0) + 1); }
  out.push('<h2>没玩完的人停在哪一关</h2>');
  if (stops.size) {
    out.push('<ul>' + [...stops].sort((a, b) => a[0] - b[0]).map(([n, k]) => {
      const L = levels.find((x) => x.n === n);
      const here = players.filter((P) => { const S = levels.find((x) => !done(byPlayer.get(P.sid).get(x.n))); return S && S.n === n; });
      const notes = here.map((P) => byPlayer.get(P.sid).get(n)).filter((r) => r && r.last_wrong).map((r) => { const x = parseEntry(r.last_wrong); return `${esc(x.text)} <span class="bad">✗${esc(x.mark)}</span>`; });
      return `<li>第 ${n} 关 ${esc(L.name)}：${k} 人${notes.length ? `。最后一次错的提交：${notes.join('；')}` : ''}</li>`;
    }).join('') + '</ul>');
  } else out.push('<p>都玩完了。</p>');

  // 问卷和留言
  out.push('<h2>问卷和留言</h2><div class="wrap"><table><thead><tr><th>试玩者</th><th>更喜欢哪种关</th><th>再出 10 关还想玩吗</th><th>卡住或有意思的地方</th></tr></thead><tbody>');
  for (const P of players) out.push(`<tr><td>${esc(who(P))}</td><td>${esc(P.survey_prefer || '—')}</td><td>${esc(P.survey_more || '—')}</td><td>${esc(P.survey_note || '—')}</td></tr>`);
  out.push('</tbody></table></div>');

  // 每人的提交记录
  out.push('<h2>每人的提交记录</h2>');
  for (const P of players) {
    const mine = byPlayer.get(P.sid);
    const items = levels.map((L) => mine.get(L.n)).filter(Boolean).map((r) => {
      const log = logOf(r).map((e) => { const x = parseEntry(e); return `${esc(x.text)}${x.ok ? ' <span class="good">✓</span>' : ` <span class="bad">✗${esc(x.mark)}</span>`}`; });
      return `<li>第 ${r.n} 关 ${esc(r.name)}：${esc(r.status)}，用时 ${fmt(r.time_sec)}，提交 ${r.attempts} 次，提示 ${r.hints} 次${r.lean_seen ? '，看过 Lean 写法' : ''}${log.length ? `<br>${log.join('；')}` : ''}</li>`;
    });
    out.push(`<details><summary>${esc(who(P))} <span class="mono">${esc(P.sid)}</span> · 开始 ${timeTag(P.first_seen)} · 最后 ${timeTag(P.last_seen)} · 收到 ${P.reports} 次</summary><ul>${items.join('')}</ul></details>`);
  }
  // 时间换成看的人所在的时区；汇总报告的链接带上时区
  out.push(`<script nonce="${nonce}">
for (const t of document.querySelectorAll('time')) { const d = new Date(t.getAttribute('datetime')); if (!isNaN(d)) t.textContent = d.toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
for (const a of document.querySelectorAll('a[data-tz]')) { const u = new URL(a.href); u.searchParams.set('tz', String(-new Date().getTimezoneOffset())); a.href = u.toString(); }
</script></body></html>`);
  return out.join('\n');
}

async function admin(req, env, url) {
  if (await limited(env.ADMIN_LIMIT, 'admin:' + ipOf(req))) return send(429, '太频繁了，等一分钟再试');
  if (!env.ADMIN_PASSWORD) return send(503, '还没设管理密码：在 cloudflare 文件夹里运行 npx wrangler secret put ADMIN_PASSWORD');
  if (!authorized(req, env.ADMIN_PASSWORD)) {
    return send(401, '要密码', 'text/plain; charset=utf-8', { 'WWW-Authenticate': 'Basic realm="jiaozhen admin", charset="UTF-8"' });
  }
  const page = url.pathname.replace(/\/+$/, '') || '/admin';
  const H = { 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' };
  if (page === '/admin') {
    const nonce = crypto.randomUUID().replace(/-/g, '');
    return send(200, adminPage(await loadAll(env.DB), url, nonce), 'text/html; charset=utf-8', {
      ...H, 'Content-Security-Policy': `default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
    });
  }
  if (page === '/admin/ai' || page === '/admin/ai.csv') return aiAdmin(env, url, H);
  if (page === '/admin/results.csv') {
    const data = await loadAll(env.DB);
    return send(200, csv(data, pickLevels(data.levels, url)), 'text/csv; charset=utf-8', { ...H, 'Content-Disposition': 'attachment; filename="jiaozhen-results.csv"' });
  }
  if (page === '/admin/report.md' || page === '/admin/sessions.json') {
    const all = (await env.DB.prepare('SELECT payload, last_seen FROM players ORDER BY first_seen').all()).results
      .map((r) => { try { return { ...JSON.parse(r.payload), receivedAt: r.last_seen }; } catch (e) { return null; } }).filter(Boolean);
    if (page === '/admin/sessions.json') return send(200, JSON.stringify(all, null, 1), 'application/json; charset=utf-8', { ...H, 'Content-Disposition': 'attachment; filename="jiaozhen-sessions.json"' });
    const max = url.searchParams.get('levels') === 'all' ? Infinity : FOCUS;
    const players = all.map((p) => fromSession(p)).map((P) => ({ ...P, levels: P.levels.filter((L) => L.n <= max) }));
    const tz = int(url.searchParams.get('tz'), -840, 840) ?? 0; // 分钟；报告里的“生成时间”按看的人所在的时区写
    return send(200, summarize(players, { now: new Date(Date.now() + tz * 60e3) }), 'text/plain; charset=utf-8', H);
  }
  return send(404, '没有这个地址');
}

export default {
  async fetch(req, env, ctx) {
    const full = new URL(req.url);
    if (full.pathname !== BASE && !full.pathname.startsWith(BASE + '/')) return legacy(req, full);
    // 下面按去掉前缀以后的地址分派（/jiaozhen/admin → /admin）；发静态文件时用原来的请求
    const url = new URL(full);
    url.pathname = full.pathname.slice(BASE.length) || '/';
    try {
      if (url.pathname === '/api/log') {
        if (req.method === 'OPTIONS') return send(204, '', 'text/plain', CORS);
        if (req.method !== 'POST') return send(405, '只收 POST', undefined, CORS);
        if (await limited(env.LOG_LIMIT, 'log:' + ipOf(req))) return send(429, '太频繁了', undefined, CORS);
        const body = await readBody(req);
        if (body.tooBig) return send(413, '太大', undefined, CORS);
        let p;
        try { p = JSON.parse(body.text); } catch (e) { return send(400, '不是 JSON', undefined, CORS); }
        const bad = check(p);
        if (bad) return send(400, bad, undefined, CORS);
        const written = await saveLog(env.DB, p);
        return send(204, '', 'text/plain', { ...CORS, 'X-Rows-Written': String(written) });
      }
      if (url.pathname === '/health' && req.method === 'GET') return send(200, 'ok');
      if (url.pathname === '/favicon.ico') return send(204); // 网页没有图标，免得浏览器报 404
      if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) {
        if (req.method !== 'GET') return send(405, '只能看');
        return await admin(req, env, url);
      }
      if (isAiPath(url.pathname)) return await handleAI(req, env, ctx, url);
      return env.ASSETS.fetch(req);
    } catch (e) {
      console.error(req.method, full.pathname, e && e.stack || e);
      return send(500, '服务器出错了');
    }
  },
};
