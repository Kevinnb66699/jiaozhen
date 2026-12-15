// Vercel 部署时自动跑（vercel.json 的 installCommand）：下载官方发布的 Lean，只留 AI 关用得到的部分，放进 vercel/lean/，
// 再在这台机器上试跑一次，确认能用。官方的包解开有 3 GB，留下的是：
//   bin/lean、lib/lean 里的四个 .so（Lean 本身）、核心库 Init 的 .olean（连同 .olean.server、.olean.private，缺了 Lean 打不开）
//   和许可证文件。一共约 600 MB（这台机器有 strip 的话把 libleanshared.so 的调试信息去掉，约 530 MB），
// 超过 Vercel 函数的标准上限 250 MB，要用 Vercel 的“大函数”（新项目默认开着，见 README.md）。
// 本地也能跑：node vercel/build.mjs。vercel/lean/ 里已经是这个版本就不再下载；
//   JZ_LEAN_TARBALL=/某处/lean-4.35.0-linux.tar.zst node vercel/build.mjs   用已经下载好的包，不联网。
import { createHash } from 'node:crypto';
import { createReadStream, mkdirSync, rmSync, renameSync, openSync, writeSync, closeSync, chmodSync, symlinkSync, existsSync, readFileSync, writeFileSync, statSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Duplex, Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

export const VERSION = '4.35.0';
const TARBALL = `https://github.com/leanprover/lean4/releases/download/v${VERSION}/lean-${VERSION}-linux.tar.zst`;
// 官方包的 SHA-256（2026-12-15 下载核对过）。包被换过就不用，免得把来路不明的程序放上服务器
const SHA256 = '7289597a44543246c9227b8cae501767e095ce17f6d448b95fc4a8dc97268f6d';

const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, 'lean');
const TMP = join(here, 'lean.part');
const PUBLIC = join(here, 'public');

// 包里的路径去掉第一层（lean-4.35.0-linux/）以后，留哪些
export const keep = (p) => p === 'bin/lean'
  || /^lib\/lean\/lib(Init_shared|leanshared(_\d)?)\.so$/.test(p)
  || /^lib\/lean\/Init(\/[^]+)?\.olean(\.server|\.private)?$/.test(p)
  || /^LICENSES?(\/|$)/.test(p);

const MB = (n) => `${Math.round(n / 1048576)} MB`;
const say = (...a) => console.log('[lean]', ...a);

// ---------- 边收边拆 tar ----------
// 认 ustar（name + prefix）、GNU 长名字（L）和 pax 头（x）。onEntry({ path, type, size, mode, link }) 返回 { write, end } 或 null（跳过）
const str = (b, off, len) => { const s = b.subarray(off, off + len); const z = s.indexOf(0); return s.subarray(0, z < 0 ? len : z).toString('utf8'); };
const octal = (b, off, len) => { const s = str(b, off, len).trim(); return s ? parseInt(s, 8) : 0; };
function parsePax(buf) {
  const out = {};
  let i = 0;
  while (i < buf.length) {
    const sp = buf.indexOf(0x20, i);
    if (sp < 0) break;
    const len = parseInt(buf.subarray(i, sp).toString(), 10);
    if (!len) break;
    const rec = buf.subarray(sp + 1, i + len - 1).toString('utf8');
    const eq = rec.indexOf('=');
    if (eq > 0) out[rec.slice(0, eq)] = rec.slice(eq + 1);
    i += len;
  }
  return out;
}
export async function untar(source, onEntry) {
  let pending = Buffer.alloc(0);
  let mode = 'header', remaining = 0, padding = 0, sink = null, meta = null, longName = null, longLink = null, pax = null, count = 0;
  for await (const chunk of source) {
    pending = pending.length ? Buffer.concat([pending, chunk]) : chunk;
    let off = 0;
    for (;;) {
      if (mode === 'header') {
        if (pending.length - off < 512) break;
        const h = pending.subarray(off, off + 512);
        off += 512;
        if (h.every((x) => x === 0)) continue; // 结尾的空块
        const type = h[156] ? String.fromCharCode(h[156]) : '0';
        const size = octal(h, 124, 12);
        remaining = size;
        padding = (512 - (size % 512)) % 512;
        if (type === 'L' || type === 'K' || type === 'x' || type === 'g') {
          meta = { type, bufs: [] };
          sink = null;
        } else {
          const prefix = str(h, 345, 155), name = str(h, 0, 100);
          const path = (pax && pax.path) || longName || (prefix ? `${prefix}/${name}` : name);
          const link = (pax && pax.linkpath) || longLink || str(h, 157, 100);
          longName = longLink = pax = null;
          meta = null;
          count += 1;
          sink = onEntry({ path, type, size, mode: octal(h, 100, 8), link }) || null;
        }
        mode = 'data';
      }
      if (mode === 'data') {
        const take = Math.min(remaining, pending.length - off);
        if (take > 0) {
          const part = pending.subarray(off, off + take);
          if (meta) meta.bufs.push(Buffer.from(part));
          else if (sink) sink.write(part);
          off += take;
          remaining -= take;
        }
        if (remaining > 0) break;
        if (meta) {
          const data = Buffer.concat(meta.bufs);
          if (meta.type === 'L') longName = data.toString('utf8').replace(/\0[^]*$/, '');
          else if (meta.type === 'K') longLink = data.toString('utf8').replace(/\0[^]*$/, '');
          else if (meta.type === 'x') pax = parsePax(data);
          meta = null;
        } else if (sink) {
          sink.end();
          sink = null;
        }
        mode = 'pad';
      }
      if (mode === 'pad') {
        const take = Math.min(padding, pending.length - off);
        off += take;
        padding -= take;
        if (padding > 0) break;
        mode = 'header';
      }
    }
    pending = pending.subarray(off);
  }
  if (mode !== 'header' || remaining > 0) throw new Error('tar 包不完整');
  return count;
}

// ---------- zstd 解压：Node 22.15 起自带；没有就用系统的 zstd ----------
function zstdStream() {
  if (typeof zlib.createZstdDecompress === 'function') return { stream: zlib.createZstdDecompress(), done: Promise.resolve() };
  const have = spawnSync('zstd', ['--version']);
  if (have.error) throw new Error(`解不开 .tar.zst：Node ${process.version} 没有 zstd，这台机器上也没有 zstd 命令。在 Vercel 的项目设置里把 Node.js 版本改成 22.x 或更新的再部署`);
  const p = spawn('zstd', ['-dc'], { stdio: ['pipe', 'pipe', 'inherit'] });
  const done = new Promise((ok, no) => p.on('close', (c) => (c === 0 ? ok() : no(new Error(`zstd 出错（${c}）`)))));
  // 拼成一个双工流：写进 stdin，从 stdout 读
  const stream = Duplex.from({ writable: p.stdin, readable: p.stdout });
  return { stream, done };
}

async function source() {
  if (process.env.JZ_LEAN_TARBALL) {
    say('用本地的包', process.env.JZ_LEAN_TARBALL);
    return createReadStream(process.env.JZ_LEAN_TARBALL);
  }
  say('下载', TARBALL);
  const res = await fetch(TARBALL, { redirect: 'follow' });
  if (!res.ok || !res.body) throw new Error(`下载 Lean 失败：HTTP ${res.status}`);
  return Readable.fromWeb(res.body);
}

// 下载、核对、解出要留的文件，放到 TMP；全对了再换成 OUT
async function fetchLean() {
  rmSync(TMP, { recursive: true, force: true });
  mkdirSync(TMP, { recursive: true });
  const hash = createHash('sha256');
  let bytes = 0, nextLog = 100 * 1048576, kept = 0, keptBytes = 0;
  const tap = new Transform({
    transform(c, _e, cb) {
      hash.update(c);
      bytes += c.length;
      if (bytes >= nextLog) { say(`已收到 ${MB(bytes)}`); nextLog += 100 * 1048576; }
      cb(null, c);
    },
  });
  const links = [];
  const onEntry = ({ path, type, mode, link }) => {
    const rel = path.replace(/^\.?\/?[^/]+\//, ''); // 去掉 lean-4.35.0-linux/
    if (!keep(rel)) return null;
    const dest = join(TMP, rel);
    if (type === '5') { mkdirSync(dest, { recursive: true }); return null; }
    if (type === '2') { links.push({ dest, link }); return null; }
    if (type !== '0' && type !== '7') return null;
    mkdirSync(dirname(dest), { recursive: true });
    const fd = openSync(dest, 'w');
    kept += 1;
    return {
      write: (b) => { writeSync(fd, b); keptBytes += b.length; },
      end: () => { closeSync(fd); chmodSync(dest, mode & 0o111 ? 0o755 : 0o644); },
    };
  };
  const z = zstdStream();
  let entries = 0;
  await Promise.all([
    pipeline(await source(), tap, z.stream, async (tarStream) => { entries = await untar(tarStream, onEntry); }),
    z.done,
  ]);
  for (const { dest, link } of links) { mkdirSync(dirname(dest), { recursive: true }); symlinkSync(link, dest); }
  const sum = hash.digest('hex');
  if (sum !== SHA256) {
    rmSync(TMP, { recursive: true, force: true });
    throw new Error(`下载到的 Lean 和官方的对不上（SHA-256 ${sum}，应为 ${SHA256}），没有用它`);
  }
  if (!existsSync(join(TMP, 'bin/lean')) || !existsSync(join(TMP, 'lib/lean/Init.olean.private'))) throw new Error('包里缺 bin/lean 或 Init 的 .olean');
  writeFileSync(join(TMP, 'VERSION'), `${VERSION}\n`);
  say(`收到 ${MB(bytes)}（SHA-256 对得上），包里 ${entries} 个文件，留下 ${kept} 个，共 ${MB(keptBytes)}`);
  rmSync(OUT, { recursive: true, force: true });
  renameSync(TMP, OUT);
}

// 有 strip 就把 libleanshared.so 的调试信息去掉（省 70 MB 左右，不影响运行）
function strip() {
  const so = join(OUT, 'lib/lean/libleanshared.so');
  const before = statSync(so).size;
  const r = spawnSync('strip', ['--strip-unneeded', so]);
  if (r.error || r.status !== 0) { say('这台机器上没有 strip，跳过（不影响运行）'); return; }
  say(`strip：libleanshared.so ${MB(before)} → ${MB(statSync(so).size)}`);
}

const du = (dir) => readdirSync(dir, { withFileTypes: true }).reduce((s, e) => s + (e.isDirectory() ? du(join(dir, e.name)) : e.isFile() ? statSync(join(dir, e.name)).size : 0), 0);

// 在这台机器上试跑：读进这一关的定义，让 Lean 算一张表
async function smokeTest() {
  const { leanPrelude, leanEnd, AI_LEVELS } = await import('../src/levels-ai.mjs');
  const L = AI_LEVELS[0];
  const src = `${leanPrelude(L)}\n#eval table (fun w => decide (Known w))\n#eval Lean.versionString\n${leanEnd(L)}`;
  const t0 = Date.now();
  const r = spawnSync(join(OUT, 'bin/lean'), ['--stdin', '-DmaxHeartbeats=400000'], { input: src, encoding: 'utf8', timeout: 120000, env: { PATH: process.env.PATH || '' } });
  const out = `${r.stdout || ''}${r.stderr || ''}`.trim();
  if (r.status !== 0 || !out.includes(`"${VERSION}"`)) throw new Error(`Lean 在这台机器上跑不起来：${r.error ? r.error.message : out.slice(0, 800)}`);
  const known = (out.match(/"([01]{64})"/) || [])[1];
  if (!known || known.split('').filter((c) => c === '1').length !== 1) throw new Error(`Lean 算出来的表不对：${out.slice(0, 300)}`);
  say(`试跑通过：Lean ${VERSION}，${Date.now() - t0} ms`);
}

export async function main() {
  const t0 = Date.now();
  say(`Node ${process.version}`);
  const ready = existsSync(join(OUT, 'VERSION')) && readFileSync(join(OUT, 'VERSION'), 'utf8').trim() === VERSION && existsSync(join(OUT, 'bin/lean'));
  if (ready) say(`vercel/lean/ 里已经是 Lean ${VERSION}，不再下载`);
  else {
    await fetchLean();
    strip();
  }
  say(`vercel/lean/ 一共 ${MB(du(OUT))}`);
  await smokeTest();
  // 这个项目在 Vercel 上只有接口，没有网页；根地址放一句说明
  mkdirSync(PUBLIC, { recursive: true });
  writeFileSync(join(PUBLIC, 'index.html'), `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>较真 AI 关</title>
<p style="font:16px/1.6 system-ui,sans-serif;margin:2em">这里是《较真》AI 关的后台接口，玩家从游戏网站打开 AI 关，不直接来这里。</p>
`);
  say(`完成，用了 ${Math.round((Date.now() - t0) / 1000)} 秒`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((e) => { console.error('[lean] 失败：', e.message); process.exit(1); });
}
