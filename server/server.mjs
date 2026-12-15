#!/usr/bin/env node
// 《较真》试玩服务器：放游戏网页，收试玩记录。只用 Node 自带的模块（Node 18 以上），不用装别的。
//
// 用法：node server/server.mjs [--port 8080] [--host 0.0.0.0] [--game dist/jiaozhen-full.html] [--data data]
//   GET  /               游戏网页。服务器在网页里加上 <meta name="jz-log" content="/api/log">，
//                        玩家每次作答，网页就把整份试玩记录发回来（见 build/build-d.mjs 的 JZSTORE）。
//   POST /api/log        收一份试玩记录。同一位玩家（同一个 sid）后发的覆盖先发的，存成 <data>/sessions/<sid>.json。
//   GET  /api/summary    汇总报告（Markdown，见 server/summarize.mjs）。要先设环境变量 JZ_ADMIN_TOKEN，
//                        访问时带上 ?token=同样的值；没设就不开这个地址。
//   GET  /health         回 ok，给监控用。
// 不用 cookie，不记 IP（IP 只在内存里用来限速）。玩家在结束页填的名字或代号会跟着记录发过来（可不填）。
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, renameSync, mkdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadDir, summarize } from './summarize.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const arg = (name, dflt) => {
  const i = process.argv.indexOf('--' + name);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : dflt;
};
const PORT = Number(arg('port', process.env.PORT || 8080));
const HOST = arg('host', '0.0.0.0');
const GAME = resolve(root, arg('game', 'dist/jiaozhen-full.html'));
const DATA = resolve(arg('data', join(root, 'data')));
const SESSIONS = join(DATA, 'sessions');
const TOKEN = process.env.JZ_ADMIN_TOKEN || '';
const MAX_BODY = 512 * 1024; // 一份记录一般十几 KB
const SID = /^[A-Za-z0-9_-]{8,80}$/;
mkdirSync(SESSIONS, { recursive: true });

// 游戏网页：文件更新了就重新读（换了新版不用重启服务器）
let page = { mtime: 0, html: '' };
function gameHtml() {
  const m = statSync(GAME).mtimeMs;
  if (m !== page.mtime) {
    const html = readFileSync(GAME, 'utf8');
    if (!/<head>/i.test(html)) throw new Error(`${GAME} 里没有 <head>`);
    page = { mtime: m, html: html.replace(/<head>/i, '<head>\n<meta name="jz-log" content="/api/log">') };
  }
  return page.html;
}

// 限速：每个地址每分钟最多 240 次（正常玩一关只发几次）
const hits = new Map();
function tooMany(ip) {
  const now = Date.now();
  const h = hits.get(ip) || { t: now, n: 0 };
  if (now - h.t > 60e3) { h.t = now; h.n = 0; }
  h.n += 1;
  hits.set(ip, h);
  if (hits.size > 10000) for (const [k, v] of hits) if (now - v.t > 60e3) hits.delete(k);
  return h.n > 240;
}

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
function send(res, code, body = '', type = 'text/plain; charset=utf-8', extra = {}) {
  res.writeHead(code, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store', ...extra });
  res.end(body);
}

// 检查一份记录的样子，不对就不存
function check(p) {
  if (!p || typeof p !== 'object' || p.v !== 1) return '不是试玩记录';
  if (typeof p.sid !== 'string' || !SID.test(p.sid)) return 'sid 不对';
  const R = p.record;
  if (!R || typeof R !== 'object' || !R.levels || typeof R.levels !== 'object' || Array.isArray(R.levels)) return '缺 record.levels';
  if (R.sid !== p.sid) return 'sid 和记录里的不一致';
  if (!Array.isArray(p.levels) || p.levels.length > 200) return '缺 levels';
  return null;
}

function saveSession(p) {
  const file = join(SESSIONS, p.sid + '.json');
  const tmp = file + '.tmp';
  writeFileSync(tmp, JSON.stringify({ receivedAt: new Date().toISOString(), ...p }));
  renameSync(tmp, file); // 先写临时文件再换名，读的人不会读到写了一半的文件
}

// 读请求体。太大的不存，但把剩下的读完再回 413（读到一半就断开，发的人只看到连接被重置）；大得离谱就直接断开
function readBody(req) {
  return new Promise((ok, fail) => {
    let size = 0;
    const parts = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > 16 * MAX_BODY) { req.destroy(); fail(Object.assign(new Error('太大'), { code: 413 })); return; }
      if (size <= MAX_BODY) parts.push(c);
    });
    req.on('end', () => (size > MAX_BODY ? fail(Object.assign(new Error('太大'), { code: 413 })) : ok(Buffer.concat(parts).toString('utf8'))));
    req.on('error', fail);
  });
}

const sameToken = (t) => {
  if (!TOKEN || typeof t !== 'string') return false;
  const a = Buffer.from(t), b = Buffer.from(TOKEN);
  return a.length === b.length && timingSafeEqual(a, b);
};

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      return send(res, 200, gameHtml(), 'text/html; charset=utf-8', { 'Cache-Control': 'no-cache' });
    }
    if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, 'ok');
    if (req.method === 'GET' && url.pathname === '/favicon.ico') return send(res, 204); // 网页没有图标，免得浏览器报 404
    if (url.pathname === '/api/log') {
      if (req.method === 'OPTIONS') return send(res, 204, '', 'text/plain', CORS);
      if (req.method !== 'POST') return send(res, 405, '只收 POST', undefined, CORS);
      if (tooMany(req.socket.remoteAddress || '')) return send(res, 429, '太频繁了', undefined, CORS);
      let p;
      try { p = JSON.parse(await readBody(req)); } catch (e) { return send(res, e.code === 413 ? 413 : 400, e.code === 413 ? '太大' : '不是 JSON', undefined, CORS); }
      const bad = check(p);
      if (bad) return send(res, 400, bad, undefined, CORS);
      saveSession(p);
      return send(res, 204, '', 'text/plain', CORS);
    }
    if (req.method === 'GET' && url.pathname === '/api/summary' && TOKEN) {
      if (!sameToken(url.searchParams.get('token'))) return send(res, 403, '口令不对');
      return send(res, 200, summarize(loadDir(SESSIONS)), 'text/markdown; charset=utf-8');
    }
    return send(res, 404, '没有这个地址');
  } catch (e) {
    console.error(new Date().toISOString(), req.method, url.pathname, e);
    return send(res, 500, '服务器出错了');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`较真试玩服务器：http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}/`);
  console.log(`  游戏：${GAME}`);
  console.log(`  记录：${SESSIONS}`);
  console.log(`  汇总：${TOKEN ? '/api/summary?token=…' : '没开（要开就设 JZ_ADMIN_TOKEN）'}`);
});
