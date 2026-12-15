// Vercel 上的 AI 关接口：只有这一个函数。vercel.json 把 /api/ai/status 和 /api/ai/persuade 都转到这里，
// 具体做什么在 ../server/ai/web.mjs。玩家不直接来这里：游戏网站（Cloudflare Worker）带着暗号转过来。
// Lean 是部署时由 ../vercel/build.mjs 下载官方版本、精简好放进 ../vercel/lean/ 的，vercel.json 的 includeFiles 把它打进这个函数。
// 要在 Vercel 的项目设置里填的环境变量（不写进代码）：
//   ANTHROPIC_API_KEY   Claude 的 key
//   JZ_PROXY_SECRET     和 Cloudflare Worker 约好的暗号（Worker 那边叫 AI_PROXY_SECRET），两边填一样的一长串随机字符
import { accessSync, constants, copyFileSync, chmodSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { createHandler } from '../server/ai/web.mjs';

const root = fileURLToPath(new URL('../vercel/lean/', import.meta.url));
if (!process.env.LEAN && existsSync(join(root, 'bin/lean'))) {
  let bin = join(root, 'bin/lean');
  try {
    accessSync(bin, constants.X_OK);
  } catch (e) {
    // 万一打包时丢了“可执行”标记：拷一份到 /tmp 再加上，库和 .olean 文件照旧从原地读
    const tmp = '/tmp/jz-lean/bin/lean';
    mkdirSync('/tmp/jz-lean/bin', { recursive: true });
    copyFileSync(bin, tmp);
    chmodSync(tmp, 0o755);
    bin = tmp;
    const lib = join(root, 'lib/lean');
    process.env.LD_LIBRARY_PATH = process.env.LD_LIBRARY_PATH ? `${lib}:${process.env.LD_LIBRARY_PATH}` : lib;
    process.env.LEAN_PATH = lib;
  }
  process.env.LEAN = bin;
}
// 免费版一个实例 2 GB 内存：同时最多跑两个 Lean
if (process.env.VERCEL && !process.env.JZ_LEAN_JOBS) process.env.JZ_LEAN_JOBS = '2';

export default { fetch: createHandler() };
