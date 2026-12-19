# 《较真》AI 关放在 Vercel 上

AI 关（第 26–29 关）要做两件 Cloudflare Worker 做不了的事：调 Claude（key 不能放进网页），和跑 Lean 检查。
所以拆成两半：

- **Cloudflare**（`../cloudflare/`，https://play.s2i2.si/jiaozhen/ ）：发 `/jiaozhen/ai` 网页，收玩家的作答，限速、每天上限、同一句话用存下的结果、记进 D1，再转给 Vercel。
- **Vercel**（这里）：一个函数 `../api/ai.mjs`，收到 Worker 转来的作答后，让 Claude 把玩家的话翻成 Lean，Lean 判定、复查，结果一行一行流回去。
  具体做什么在 `../server/ai/web.mjs`（和 `../server/server.mjs` 用的是同一套 `../server/ai/`）。

玩家不直接找 Vercel：Worker 转过来时带着暗号（`X-JZ-Proxy-Secret`），没有暗号的请求一律 403；Vercel 上没设暗号就什么都不收。

## 文件

| 文件 | 做什么 |
| --- | --- |
| `../vercel.json` | Vercel 项目的设置：装 `server/` 的依赖、部署时跑 `vercel/build.mjs`、函数放在新加坡（`sin1`）、最长 120 秒、`/api/ai/*` 都转到同一个函数 |
| `../api/ai.mjs` | 函数入口：找到 `vercel/lean/` 里的 Lean，交给 `server/ai/web.mjs` |
| `build.mjs` | 部署时自动跑：从 GitHub 下载官方 Lean 4.35.0（约 570 MB），核对 SHA-256，只留跑判定要的部分（约 500 MB），在部署机器上试跑一次 |
| `../.vercelignore` | 用命令行部署时只上传 `api/`、`server/`、`src/`、`vercel/`；放 key 的文件一律不传 |
| `lean/`、`public/` | `build.mjs` 生成的，不进 git |

函数里装着 Lean，约 500 MB，超过 Vercel 函数的标准上限（250 MB），用的是 Vercel 的“大函数”（测试版，新项目默认开着，最大 5 GB）。
函数放在新加坡：Anthropic 的 API 不对香港和中国大陆开放，所以不放 `hkg1`。

## 第一次部署

要先有 Vercel 账号（免费的 Hobby 就够，用 GitHub 或邮箱注册）。在 `较真第2版/源码` 里（先 `nvm use 22`）：

```
npx vercel login                                   # 浏览器里点授权（自己跑）
npx vercel project create jiaozhen-ai              # 建项目
npx vercel link --yes --project jiaozhen-ai        # 这个文件夹对应这个项目
# Claude 的 key：从 key 文件里读出来直接交给 Vercel，存成看不见的 Secret，不显示在屏幕上
sed -n 's/^ANTHROPIC_API_KEY=//p' 放key的文件 | tr -d '\r\n' | npx vercel env add ANTHROPIC_API_KEY --environment production --sensitive --force --yes
# 和 Cloudflare 约好的暗号：在同一行里随机生成一串，两边各存一份，不显示在屏幕上
# （不用记住它；要换就再跑一遍这一行，然后重新部署 Vercel）
S=$(openssl rand -hex 32) && printf %s "$S" | npx vercel env add JZ_PROXY_SECRET --environment production --sensitive --force --yes && (cd cloudflare && printf %s "$S" | npx wrangler secret put AI_PROXY_SECRET); unset S
npx vercel deploy --prod --yes                     # 上传、在 Vercel 上下载 Lean、打包，约 2 分钟
```

部署完会显示正式地址（`Aliased` 那一行的短地址，一般是 `https://项目名.vercel.app`；带随机后缀的那个部署地址有 Vercel 的登录保护，别拿来用）。不带暗号打开 `https://那个地址/api/ai/status` 应该是 403“请从游戏网站打开 AI 关”，
说明函数起来了、也挡住了外人。然后按 `../cloudflare/README.md` 的“接上 AI 关”把 Cloudflare 那边接上（`AI_ORIGIN` 填这个地址）。
最后打开 https://play.s2i2.si/jiaozhen/api/ai/status ：`"ai":"on"`、`"lean":"4.35.0"` 就全通了，再去 https://play.s2i2.si/jiaozhen/ai 写一句试试。

`vercel link` 会在这个文件夹里自动建 `.vercel/`、`.gitignore` 和 `.env.local`。`.env.local` 里是 Vercel 给本机开发用的临时 token，部署用不到，删掉就行（`.gitignore` 已经排除它，`.vercelignore` 也不会上传它）。
刚设完 `AI_ORIGIN` 的头一分钟，`/jiaozhen/api/ai/status` 可能偶尔回 404，等一会儿再看。

2026-12-15 第一次部署：没用到下面说的大函数开关，构建 56 秒（Vercel 用的是 Node 26），Lean 下载、精简、试跑一共 22 秒。

也可以不用命令行：在 Vercel 网站上用 GitHub 登录，导入 jiaozhen 仓库（要先把这些文件推上去），在项目设置的 Environment Variables 里填
`ANTHROPIC_API_KEY` 和 `JZ_PROXY_SECRET`，再部署。以后每次推代码都会自动重新部署。

## 环境变量

| 名字 | 做什么 |
| --- | --- |
| `ANTHROPIC_API_KEY` | Claude 的 key（必填） |
| `JZ_PROXY_SECRET` | 和 Cloudflare 的 `AI_PROXY_SECRET` 一样的暗号（必填；没设就一律不收） |
| `JZ_AI_MODEL` | 换模型，默认 `claude-opus-5-5` |
| `JZ_AI_SPEED` | 设成 `fast`：Opus 5.5 的快速模式，写字更快，价钱是平常的两倍；太忙或被拒时自动改回平常速度。线上 2026-12-15 起开着 |
| `JZ_AI_EFFORT` | 翻译和写证明想多深，默认 `medium`；`low` 更快也更省（讲反例本来就是 `low`）。线上 2026-12-15 起是 `low` |
| `JZ_AI_MOCK` | 设成 `1`：不调 Claude，用几种固定说法（判定照样是真 Lean），试部署用 |
| `JZ_AI_PER_MIN`、`JZ_AI_DAILY`、`JZ_AI_JOBS` | 每个玩家每分钟几次（6）、每天几次（200）、同时几个人（4）。只记在这个函数的内存里，真正的上限在 Cloudflare |
| `JZ_LEAN_JOBS` | 同时跑几个 Lean，Vercel 上默认 2（免费版一个实例 2 GB 内存） |

改了环境变量要重新部署（`npx vercel deploy --prod --yes`）才生效。加了 AI 关、改了 `src/levels-ai.mjs` 或 `server/ai/` 也要重新部署：函数只认打包时有的关。
加关时先部署这边（网页还没有新关，玩家碰不到），用 `../cloudflare/scripts/ai-live-test.mjs` 试过再部署 Cloudflare 的网页。

## 出问题时

- Vercel 网站上这个项目的 Deployments → 最新一次 → Build Logs：`[lean]` 开头的几行是下载和试跑 Lean 的情况。
  如果是“超过 250 MB”，在项目设置里加环境变量 `VERCEL_SUPPORT_LARGE_FUNCTIONS=1` 再部署。
- Logs 页面能看到每次作答一行（关卡、怎么判的、用了几毫秒、调了几次 Claude），不记玩家写的字；写的字在 `https://play.s2i2.si/jiaozhen/admin/ai`。
- 本机检查：`node vercel/build.mjs`（下载并试跑 Lean），再 `node test/vercel-check.mjs`（照 Vercel 的样子调用这个函数，32 项）。

## 花费和额度

- Claude：一次作答约 0.1 到 5 美分（上线后第一次“说服了”问了 Claude 2 次，约 4.2 美分），Cloudflare 默认每天最多真调 200 次。
  2026-12-15 用同样 15 段话比过 6 种设置（判定出来 / 说服了全部出完 / 每次平均）：平常 5.4 秒 / 11–18 秒 / 1.5 美分；少想 4.2 秒 / 约 9 秒 / 1 美分；
  快速 3.0 秒 / 6–7 秒 / 3.4 美分；快速加少想 2.3 秒 / 4–5 秒 / 2.5–3 美分；Sonnet 5.5 3.4 秒 / 6–7.5 秒 / 0.7 美分。Opus 几种判得一样准，
  现在用的是快速加少想（`JZ_AI_SPEED=fast`、`JZ_AI_EFFORT=low`）。花费由 `server/ai/claude.mjs` 按实际回答的模型和快慢算好（`usage.usd`），Worker 记进 D1。`/jiaozhen/admin/ai` 有每次的估算，以 Anthropic 账单为准。
- Vercel 免费版：每月 4 小时 CPU、360 GB·小时内存、100 万次调用；等 Claude 回答的时间不算 CPU（内存照算）。一次作答 Lean 用一两秒 CPU，
  大约够每月一万次；Cloudflare 每天最多放 200 次过来，一个月最多 6000 次。超了额度 Vercel 会把项目停掉 30 天，用量在 Vercel 网站的 Usage 页面看。
  免费版只能非商业用。
