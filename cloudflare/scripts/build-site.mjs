// 准备要部署的静态文件，游戏源码不动。网址都在 /jiaozhen 下（前缀见 src/paths.mjs），所以文件放在 public/jiaozhen/：
//   public/jiaozhen/index.html  打好的游戏（地址 /jiaozhen/，默认 ../dist/jiaozhen-full.html，三章 25 关），<head> 里加上收记录的地址
//                               <meta name="jz-log" content="/jiaozhen/api/log">（../server/server.mjs 放游戏时也是这样加的，地址是它自己的），
//                               和 AI 关的地址 <meta name="jz-ai-page" content="/jiaozhen/ai">：第 25 关过了接着玩 AI 关（2026-12-19 起）；
//   public/jiaozhen/ai.html     AI 关（第四章，第 26 关起，地址 /jiaozhen/ai，默认 ../dist/jiaozhen-ai.html），<head> 里加上
//                               <meta name="jz-home" content="/jiaozhen/">：左上角回游戏，最后一关过了回游戏的结束页。Worker 发它的时候，
//                               接上了 AI 才加 <meta name="jz-ai">（见 src/ai.mjs），没接上就是演示版；
//   public/jiaozhen/daily.html  每日一题（地址 /jiaozhen/daily，默认 ../dist/jiaozhen-daily.html，2026-12-23 起），<head> 里加上
//                               <meta name="jz-home" content="/jiaozhen/">：左上角回游戏的开始页；游戏的 index.html 里加上
//                               <meta name="jz-daily-page" content="/jiaozhen/daily">：开始页有“每日一题”按钮。不联网，Worker 不管它；
//   src/levels.gen.mjs          这一版的关卡清单（第几关、id、关名、类型），/admin 和 CSV 用它把没人玩到的关也列出来。
// public/ 每次整个重新生成。robots.txt 由根路径的 Worker（root/）发。
// 用法：node scripts/build-site.mjs（改了游戏、重新打包以后再跑一次，然后部署）
// 换成二十关的试玩版：JZ_GAME=../dist/jiaozhen-v2-d.html JZ_ENGINE=../dist/jiaozhen-engine.js node scripts/build-site.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { BASE } from '../src/paths.mjs';

const here = fileURLToPath(new URL('../', import.meta.url));
const GAME = resolve(here, process.env.JZ_GAME || '../dist/jiaozhen-full.html');
const ENGINE = resolve(here, process.env.JZ_ENGINE || '../dist/jiaozhen-engine-full.js');
const META = `<meta name="jz-log" content="${BASE}/api/log">`;
const AI_LINK = `<meta name="jz-ai-page" content="${BASE}/ai">`;
const HOME = `<meta name="jz-home" content="${BASE}/">`;
const DAILY_LINK = `<meta name="jz-daily-page" content="${BASE}/daily">`;
const OUT = resolve(here, 'public' + BASE);

let html = readFileSync(GAME, 'utf8');
if (!/<head>/i.test(html)) throw new Error(`${GAME} 里没有 <head>`);
if (!html.includes('meta[name="jz-log"]')) throw new Error(`${GAME} 里没有自动上报的代码（JZSTORE），要用 build/build-d.mjs 新打的包`);
// play.s2i2.si 上以后还有别的游戏，大家共用浏览器的 localStorage，所以《较真》的键名都以 jiaozhen_ 开头（2026-12-15 起）
if (!/var KEY = "jiaozhen_/.test(html)) throw new Error(`${GAME} 存记录的键名不是 jiaozhen_ 开头：用 2026-12-15 以后的 build/build-d.mjs 重新打包`);
if (!html.includes(META)) html = html.replace(/<head>/i, `<head>\n${META}`);
if (!html.includes(AI_LINK)) html = html.replace(/<head>/i, `<head>\n${AI_LINK}`);
if (!html.includes('meta[name="jz-daily-page"]')) throw new Error(`${GAME} 里没有“每日一题”按钮：用 2026-12-23 以后的 build/build-full.mjs 重新打包`);
if (!html.includes(DAILY_LINK)) html = html.replace(/<head>/i, `<head>\n${DAILY_LINK}`);
const title = (/<title>([^<]*)<\/title>/i.exec(html) || [])[1] || '';

// 关卡清单从同一次打包的判定接口里读（网页里内联的就是它）
const ctx = vm.createContext({});
vm.runInContext(readFileSync(ENGINE, 'utf8'), ctx, { filename: ENGINE });
const levels = ctx.Jiaozhen.levels.map((L) => ({ n: L.n, id: L.id, name: L.name, tag: L.tag }));
for (const L of levels) if (!html.includes(JSON.stringify(L.name).slice(1, -1))) throw new Error(`网页里找不到第 ${L.n} 关“${L.name}”：${ENGINE} 和 ${GAME} 不是同一次打包的`);

// AI 关的网页
const AI_PAGE = resolve(here, process.env.JZ_AI_GAME || '../dist/jiaozhen-ai.html');
const ai = readFileSync(AI_PAGE, 'utf8');
if (!ai.includes('meta[name="jz-ai"]')) throw new Error(`${AI_PAGE} 不是 AI 关的网页（要用 build/build-ai.mjs 打的包）`);
if (/<meta name="jz-ai"/i.test(ai.slice(0, ai.search(/<\/head>/i)))) throw new Error(`${AI_PAGE} 里已经写死了接口地址：Worker 会自己加，用 build/build-ai.mjs 默认打的包`);
if (!ai.includes("'jiaozhen_ai_sid'")) throw new Error(`${AI_PAGE} 存记录的键名不是 jiaozhen_ 开头：用 2026-12-15 以后的 build/build-ai.mjs 重新打包`);
let aiHtml = ai.includes(HOME) ? ai : ai.replace(/<head>/i, `<head>\n${HOME}`);
// 游戏里记的 AI 关（build-d.mjs 的 JZNEXT）要和 AI 关的网页是同一套：关卡 id 和关名都对得上
const listIn = (src, re) => { const m = re.exec(src); return m ? JSON.parse(m[1]) : null; };
const gameAi = listIn(html, /window\.JZNEXT = \(function \(\) \{\s*var LEVELS = (\[.*?\]);\n/);
const pageAi = (listIn(ai, /window\.JZ_AI = (\{.*?\});<\/script>/) || {}).levels;
if (!gameAi) console.warn(`注意：${GAME} 里没有接 AI 关的代码（JZNEXT），玩完第 25 关不会接着去 AI 关：用 2026-12-19 以后的 build/build-full.mjs 重新打包`);
else if (!pageAi || JSON.stringify(gameAi.map((L) => [L.id, L.n, L.name])) !== JSON.stringify(pageAi.map((L) => [L.id, L.no, L.name]))) {
  throw new Error(`游戏里记的 AI 关和 ${AI_PAGE} 对不上：两个都重新打包（build/build-full.mjs、build/build-ai.mjs）`);
}

// 每日一题的网页
const DAILY_PAGE = resolve(here, process.env.JZ_DAILY_GAME || '../dist/jiaozhen-daily.html');
const dailySrc = readFileSync(DAILY_PAGE, 'utf8');
const dailyData = listIn(dailySrc, /window\.JZ_AI = (\{.*?\});<\/script>/s);
if (!dailyData || !dailyData.daily) throw new Error(`${DAILY_PAGE} 不是每日一题的网页（要用 build/build-daily.mjs 打的包）`);
if (dailyData.daily.preview) throw new Error(`${DAILY_PAGE} 是预览版（每天的题都放出来了）：不带 JZ_DAILY_PREVIEW 重新打包`);
const dailyHtml = dailySrc.includes(HOME) ? dailySrc : dailySrc.replace(/<head>/i, `<head>\n${HOME}`);

rmSync(resolve(here, 'public'), { recursive: true, force: true }); // 搬到 /jiaozhen 以前的 public/index.html 等不能留着
mkdirSync(OUT, { recursive: true });
writeFileSync(resolve(OUT, 'index.html'), html);
writeFileSync(resolve(OUT, 'ai.html'), aiHtml);
writeFileSync(resolve(OUT, 'daily.html'), dailyHtml);
writeFileSync(resolve(here, 'src/levels.gen.mjs'), `// 由 scripts/build-site.mjs 生成，请勿手改。和 public${BASE}/index.html 是同一版游戏。
export const GAME_TITLE = ${JSON.stringify(title)};
export const LEVELS = ${JSON.stringify(levels, null, 1).replace(/\n\s*/g, ' ')};
`);
console.log(`public${BASE}/index.html ← ${GAME}（${title}，${levels.length} 关，${Math.round(Buffer.byteLength(html) / 1024)} KB）`);
console.log(`public${BASE}/ai.html ← ${AI_PAGE}（${Math.round(Buffer.byteLength(aiHtml) / 1024)} KB，${pageAi ? pageAi.length : '?'} 关${gameAi ? '，第 25 关后面接着玩' : ''}）`);
console.log(`public${BASE}/daily.html ← ${DAILY_PAGE}（${Math.round(Buffer.byteLength(dailyHtml) / 1024)} KB，${dailyData.levels.length} 天，第 1 天是 ${dailyData.daily.start}）`);
