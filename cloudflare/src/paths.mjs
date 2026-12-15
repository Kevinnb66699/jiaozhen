// 《较真》的地址都在 /jiaozhen 下：2026-12-15 从 play.s2i2.si 的根路径搬过来，根路径留给以后的目录页。
// 这里写前缀，和不在 /jiaozhen 下的旧地址怎么跳。根路径的 Worker play-home（../root/）就是用它；
// jiaozhen 自己也用：本机 wrangler dev 时根路径的请求会进来，上线交接的那一两分钟里也会。
export const BASE = '/jiaozhen';

const HEAD = { 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' };
const text = (code, body) => new Response(body, { status: code, headers: { ...HEAD, 'Content-Type': 'text/plain; charset=utf-8' } });

// 旧地址 → /jiaozhen 下的新地址，问号后面的照带（比如 /?s=L23）。网页、后台用 302；
// 接口用 307：浏览器会带着原来的方法和内容再发一次，还开着旧网页的人发的试玩记录、交的作答照样到。别的地址回 404。
export function legacy(req, url = new URL(req.url)) {
  const p = url.pathname;
  const go = (path, code, extra = {}) => new Response(null, { status: code, headers: { ...HEAD, ...extra, Location: new URL(BASE + path + url.search, url).href } });
  if (p === '/robots.txt') return text(200, 'User-agent: *\nDisallow: /\n'); // 试玩用的网站，不让搜索引擎收录
  if (p === '/favicon.ico') return new Response(null, { status: 204, headers: HEAD }); // 网页没有图标，免得浏览器报 404
  if (p === '/' || p === '/index.html') return go('/', 302);
  if (p === '/ai' || p === '/ai/' || p === '/ai.html') return go('/ai', 302);
  if (p === '/health' || p === '/admin' || p.startsWith('/admin/')) return go(p, 302);
  if (p === '/api/log') return go(p, 307, { 'Access-Control-Allow-Origin': '*' }); // 和原来的 /api/log 一样允许别的网页发
  if (p.startsWith('/api/ai/')) return go(p, 307);
  return text(404, '没有这个地址');
}
