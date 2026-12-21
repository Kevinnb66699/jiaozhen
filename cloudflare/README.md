# 《较真》部署到 Cloudflare

一个 Worker（名字 `jiaozhen`）同时放游戏网页和接口，试玩记录存进 D1（亚太），地址 https://play.s2i2.si/jiaozhen/ 。
游戏本身不用改：网页每次作答后本来就会把整份试玩记录发到 `<meta name="jz-log">` 写的地址（见 `../build/build-d.mjs` 的 JZSTORE），
这里打包时把这个地址设成 `/jiaozhen/api/log`，再由 Worker 存进 D1。

《较真》的地址都在 `/jiaozhen` 下（2026-12-15 从根路径搬过来，前缀写在 `src/paths.mjs`）。根路径 play.s2i2.si 留给目录页：
搬家时先归一个很小的 Worker（名字 `play-home`，在 `root/`）：`/` 302 到 `/jiaozhen/`，搬家前的旧地址也跳到 `/jiaozhen` 下（见下面“地址搬到 /jiaozhen”）；
2026-12-16 起根路径是另一个项目的目录页（不在这里），`/admin`、`/ai`、`/health`、`POST /api/log` 这些旧地址还跳到 `/jiaozhen` 下，`/?s=L23` 这种停在目录页。

| 地址 | 做什么 |
| --- | --- |
| `/jiaozhen/` | 游戏（静态文件 `public/jiaozhen/index.html`，默认是三章 25 关的完整版） |
| `POST /jiaozhen/api/log` | 收试玩记录，检查后写进 D1 |
| `/jiaozhen/admin` | 看结果（要密码）：每人每关一张表、每关汇总、停在哪一关、问卷和留言、每人的提交记录。默认只看前 20 关，`/jiaozhen/admin?levels=all` 看全部 |
| `/jiaozhen/admin/results.csv` | 每人每关一行，Excel 直接打开。`?levels=all` 给全部关 |
| `/jiaozhen/admin/report.md` | 和 `../server/summarize.mjs` 一样的汇总报告 |
| `/jiaozhen/admin/sessions.json` | 全部原始记录，备份用 |
| `/jiaozhen/health` | 回 ok |
| `/jiaozhen/ai` | 第四章：AI 关（第 26–29 关）和后面的找反例（第 30–32 关），静态文件 `public/jiaozhen/ai.html`；完整版第 25 关之后接到这里，最后一关玩完回 `/jiaozhen/#end` 的结束页。接上了 AI 就让网页把 AI 关的作答发到 `/jiaozhen/api/ai`，没接上是演示版；找反例不发请求。`?l=A3`、`?l=C1` 直接打开某一关 |
| `/jiaozhen/api/ai/status`、`POST /jiaozhen/api/ai/persuade` | AI 关的接口：限速、每天上限、同一句话用存下的结果，再转给 Vercel 上的函数（见下面“接上 AI 关”） |
| `/jiaozhen/admin/ai`、`/jiaozhen/admin/ai.csv` | AI 关的作答（要密码）：每次写了什么、较真怎么判的、调了几次 Claude、估算花了多少钱 |
| `/`（`play-home`，2026-12-16 起换成了另一个项目的目录页） | 302 到 `/jiaozhen/`；`/robots.txt` 不让搜索引擎收录；旧地址跳到 `/jiaozhen` 下，别的地址 404 |

`/jiaozhen/admin` 开头的地址打开时浏览器会弹登录框：用户名随便填，密码是你用 `wrangler secret put` 设的那个。

## 文件

- `wrangler.jsonc`：Worker `jiaozhen` 的配置（路由、D1、Worker 放在哪、限速）。里面没有任何密码或 token。
- `src/worker.mjs`：接口和 /admin。汇总报告直接用 `../server/summarize.mjs`。
- `src/ai.mjs`：AI 关的网页、转发、限速、每天上限、记账和 /admin/ai。
- `src/paths.mjs`：前缀 `/jiaozhen`，和旧地址怎么跳（`jiaozhen` 和 `play-home` 共用）。
- `root/`：根路径的 Worker `play-home`（`root/wrangler.jsonc`、`root/src/index.mjs`）。
- `src/levels.gen.mjs`、`public/`：由 `scripts/build-site.mjs` 生成，别手改。
- `migrations/0001_init.sql`：试玩记录的两张表；`migrations/0002_ai.sql`：AI 关的作答（下面有说明）。
- `.gitignore`：`node_modules/`、`.wrangler/`、`.dev.vars`、`.env` 不进 git。

## 第一次部署

要 Node.js 22.19 以上（`node -v` 看版本，不够就 `nvm install 22`）。在这个文件夹里：

```
npm install
npx wrangler login                                  # 浏览器里点授权
npx wrangler d1 create jiaozhen --location=apac     # 建库，放亚太
```

把上一步给的 `database_id` 填进 `wrangler.jsonc`（替换那串 0），然后：

```
npx wrangler d1 migrations apply jiaozhen --remote  # 建表
npm run deploy:home                                 # 部署根路径的 play-home，并把 play.s2i2.si 绑上去（自动建 DNS 记录和证书）
npm run build && npx wrangler deploy                # 部署 jiaozhen，接上 play.s2i2.si/jiaozhen* 这条路由
npx wrangler secret put ADMIN_PASSWORD              # 设 /jiaozhen/admin 的密码，自己输入，不会写进任何文件
```

- play.s2i2.si 不能已经有别的 DNS 记录（比如 CNAME），有的话 Cloudflare 不让绑，要先在 DNS 页面删掉。
- 没设 `ADMIN_PASSWORD` 时，/jiaozhen/admin 回“还没设管理密码”，不会对外开放。
- 只开 play.s2i2.si 一个地址，不开 workers.dev。

## 以后更新

- 改了游戏、重新打包以后：`npm run build`（从 `../dist/jiaozhen-full.html` 重新生成 `public/`），再 `npx wrangler deploy`。只动 `jiaozhen`，根路径不受影响。
- 加了 AI 关以后：先部署 Vercel（`../vercel/README.md`，不然函数不认新关），用 `node scripts/ai-live-test.mjs 新关` 交给线上接口试（见下面），再 `npm run build && npx wrangler deploy` 换上新网页。
- 改了较真（`../server/ai/`、`../src/levels-ai.mjs` 里的提示词或判定）以后：先部署 Vercel，再把 `wrangler.jsonc` 的 `AI_CACHE_SINCE` 改成部署完的时间（UTC，比如 `2026-12-19T06:30:00Z`），`npx wrangler deploy`。
  不改的话，同一句话 30 天内再交，拿到的还是以前存下的判定。
- 换成二十关的试玩版：`JZ_GAME=../dist/jiaozhen-v2-d.html JZ_ENGINE=../dist/jiaozhen-engine.js npm run build`，再部署。两版在浏览器里存记录用同一个键，玩到一半的人接着玩
  （要 2026-12-15 以后打的包，键名才是 `jiaozhen_` 开头；`npm run build` 会查）。
- 根路径换成目录页：用 `play-home` 这个名字部署目录页（换掉 `root/src/index.mjs`，保留 `root/wrangler.jsonc` 里的自定义域名），`/jiaozhen*` 照旧归《较真》。
  `wrangler.jsonc` 里别加自定义域名：加了的话，部署 `jiaozhen` 会把整个 play.s2i2.si 从 `play-home` 那里抢回来。
- 改密码：再跑一次 `npx wrangler secret put ADMIN_PASSWORD`。
- 看线上的报错：`npx wrangler tail`。

## 部署以后查一遍线上

在这个文件夹里 `node scripts/live-check.mjs`（要 Chrome；先 `npm i --no-save puppeteer-core`）：用 curl 查各个地址怎么跳、后台要不要密码、Worker 在哪跑；
用无头 Chrome 打开 `/jiaozhen/`，放一份旧键名的存档看它搬家，进第 21 关让网页发一份记录；再用 wrangler 在 D1 里查到这份记录、删掉（编号 `livecheck-` 开头）。
AI 关只看状态、旧键名搬家、前 25 关都过了的人“继续第 26 关”能进 AI 关、AI 关右上角的进度点能回游戏的选关页，不交作答，不花钱。根路径归目录页，只看它不归 `jiaozhen` 管。

**用真的 Claude 试 AI 关**：`node scripts/ai-live-test.mjs`（或 `node scripts/ai-live-test.mjs A2,A3` 只试这几关；`--extra 例句.json` 再加几句不写进代码的话，比如玩家交过的原话）把写好的三十来句话一句句交给线上的
`/jiaozhen/api/ai/persuade`，看每句判成什么（每句写好了判成哪种算对），结果和较真的原话存成 JSON（默认放在 `较真第2版/AI关真测-时间.json`）。
每个地址每分钟只能交 6 次，所以要六七分钟；每句真调 Claude，一句约 2–4 美分，算进每天的上限，开始前先看今天还剩多少次。
作答记录的编号是 `livecheck-ai-` 开头，跑完连同存下的结果一起从 D1 删掉（花费先从那几行读出来写进 JSON）。

## D1 里存什么

- `players`：每位试玩者一行。`sid` 是浏览器随机生成的匿名 id；`tester` 是结束页自己填的代号；`passed`、`skipped`、`stop_at` 是通过几关、跳过几关、停在第几关；`survey_*` 是问卷三题；`payload` 是整份记录原样。
- `level_results`：每人每关一行，只记玩到的关。`status`（通过 / 跳过 / 未完成）、`passed`、`time_sec`（用时，未完成的关算到最后一次操作）、`attempts`（提交次数）、`retries`（错的提交次数）、`hints`、`lean_seen`、`last_wrong`（卡在哪一步：最后一次错的提交和错在哪）、`log`（全部提交记录）。

同一个人后发的记录覆盖先发的；浏览器发出时间更早的旧记录不会盖掉新的。没变的关不重写。

- `ai_attempts`：AI 关每次作答一行。`text` 是玩家写的理由，`kind` 是较真怎么判的（pass 说服了、short 理由还不够、gap 推不出来、outside 场景里没这回事……），
  `state`（done / error / cut / running）、`billed`（真调了 Claude）、`cached`（用的是存下的结果）、`calls` 和几种 token 数、`cost_usd`（估算的美元）、`detail`（出错原文）、
  `events`（发给网页的结果，同一句话再交时直接用）。

在 Cloudflare 后台的 D1 页面，或者命令行，都能直接用 SQL 查，比如前二十关每关卡住几个人：

```
npx wrangler d1 execute jiaozhen --remote --command "SELECT n, name, count(*) AS stuck FROM level_results WHERE status = '未完成' AND n <= 20 GROUP BY n ORDER BY n"
```

删掉某位玩家的记录（比如自己测试时留下的）：

```
npx wrangler d1 execute jiaozhen --remote --command "DELETE FROM level_results WHERE sid = '那个 id'; DELETE FROM players WHERE sid = '那个 id'"
```

## 隐私

不用 cookie，不存 IP（IP 只在限速时用一下：每个地址每分钟最多上报 240 次，/admin 每分钟 30 次，AI 关每分钟交 6 次）。开始页原来写着“你的作答会自动发给主持人，用来改进游戏。”，2026-12-21 起不写了，照样上报。用 `?s=` 打开的预览画面不发记录。
AI 关会存玩家写的理由（`ai_attempts.text`），同样不存 IP；理由会发给 Claude（Anthropic）去读。
浏览器里只用 localStorage，键名都以 `jiaozhen_` 开头：主游戏 `jiaozhen_d_v2`（整份试玩记录，里面有匿名编号），AI 关 `jiaozhen_ai_rec`（每关的成绩）、`jiaozhen_ai_draft_<关>`（没交的草稿），
还有 `jiaozhen_ai_sid`（没玩过主游戏时 AI 关自己的匿名编号；玩过的用主游戏那个）。2026-12-19 以前的 `jiaozhen_ai_passed_<关>` 打开时搬进 `jiaozhen_ai_rec`。

## 地址搬到 /jiaozhen（2026-12-15）

原来《较真》占着整个 play.s2i2.si（`jiaozhen` 挂着自定义域名）。为了把根路径留给目录页，改成了：

- `jiaozhen` 只接路由 `play.s2i2.si/jiaozhen*`。网页放在 `public/jiaozhen/`，上报地址 `/jiaozhen/api/log`，AI 关 `/jiaozhen/ai`，后台 `/jiaozhen/admin`。
  Worker 收到请求先去掉 `/jiaozhen`，再照原来的地址分派，所以收记录、AI 关、后台的逻辑都没变；转给 Vercel 的地址也不变。
- 自定义域名 play.s2i2.si 交给 `play-home`。Cloudflare 先看路由，`/jiaozhen*` 进 `jiaozhen`，别的才进 `play-home`。
- 旧地址：`/`、`/index.html` 302 到 `/jiaozhen/`（问号后面的照带，比如 `/?s=L23`）；`/admin…`、`/ai`、`/health` 302 到 `/jiaozhen` 下；
  `POST /api/log`、`/api/ai/…` 307 过去（浏览器带着内容再发一次，还开着旧网页的人发的记录照样存）。
- 浏览器里的存档：键名从横杠换成下划线（`jiaozhen-d-v2` → `jiaozhen_d_v2`，`jiaozhen-ai-sid` → `jiaozhen_ai_sid`，`jiaozhen-ai-passed-A1` → `jiaozhen_ai_passed_A1`……）。
  localStorage 按域名分、不按路径分，所以 `/jiaozhen/` 读得到原来在根路径存的档：网页打开时先搬到新键名（新键名已经有了就不覆盖），再删掉旧的。
  匿名编号在存档里跟着搬，D1 里还是同一个人。
- D1 没动：没建表、没改表、没删数据。

上线顺序（不停机）：先 `npm run build && npx wrangler deploy`（`jiaozhen` 加上路由；原来的自定义域名 wrangler 不会自动摘，根路径的请求这时还进 `jiaozhen`，由 `src/paths.mjs` 照样跳），
再 `npm run deploy:home`（wrangler 把 play.s2i2.si 这个自定义域名从 `jiaozhen` 移到 `play-home`，DNS 和证书不用动）。

退回原样：`npx wrangler rollback <版本号>`（`jiaozhen` 回到搬家前的代码；版本号用 `npx wrangler versions list` 里搬家前最后那个，开头是 45bf0de5），再用搬家前的 `wrangler.jsonc`（`"routes": [{ "pattern": "play.s2i2.si", "custom_domain": true }]`）跑 `npx wrangler triggers deploy`，
把自定义域名接回 `jiaozhen`，最后 `npx wrangler delete play-home`。D1 没动，退回不丢数据；只是在新版上打开过的玩家，存档已经换了键名，旧版读不到，会从第 1 关开始（D1 里的记录还在）。

## Worker 放在哪

`wrangler.jsonc` 的 `placement.region` 把 Worker 的代码（上报和 /admin）固定在香港的机房跑；D1 建库时选了亚太，实际在新加坡。
游戏网页是静态文件，Cloudflare 总是从离玩家最近的节点发，不受这一条影响。响应头 `cf-placement` 写着 Worker 实际在哪个机房跑。

## 接上 AI 关

AI 关要跑 Lean，Worker 里跑不了；Claude 的 key 也不放进 Cloudflare。所以判定由 Vercel 上的一个函数来做（代码在 `../api/ai.mjs`、`../server/ai/`，
怎么部署见 `../vercel/README.md`），Worker 这边（`src/ai.mjs`）负责：

- `/jiaozhen/ai`：发 `public/jiaozhen/ai.html`。接上了 AI 才在网页里加 `<meta name="jz-ai" content="/jiaozhen/api/ai">`，没接上就是演示版（只能试几句事先跑好的话）。
- `POST /jiaozhen/api/ai/persuade`：每个地址每分钟最多 6 次（`AI_LIMIT`）→ 同一句话 30 天内（而且在 `AI_CACHE_SINCE` 以后）判过，直接用 D1 里存的结果，不问 Vercel、不花钱 →
  最近 24 小时真调 Claude 满 `AI_DAILY` 次（`wrangler.jsonc` 里，默认 200）就回“今天较真累了” → 转给 Vercel，带上暗号 `X-JZ-Proxy-Secret` 和玩家地址 `X-JZ-Client-IP`
  （玩家的 cookie 和 /admin 的密码不带过去），回来的结果一行一行流回网页（去掉用量和出错原文），做完记进 D1 的 `ai_attempts`。
- `/jiaozhen/api/ai/status`：问 Vercel 那边能不能用，换上这里记的“最近 24 小时用了几次”。

转给 Vercel 的地址是 `AI_ORIGIN` 加上 `/api/ai/status`、`/api/ai/persuade`，不带 `/jiaozhen`。

Vercel 那边部署好以后，在这个文件夹里（先 `nvm use 22`）：

```
npx wrangler d1 migrations apply jiaozhen --remote   # 建 ai_attempts 表
npm run build                                        # 重新生成 public/（多了 ai.html）
npx wrangler deploy
npx wrangler secret put AI_ORIGIN        # Vercel 项目的正式地址，比如 https://项目名.vercel.app（不带路径）
npx wrangler secret put AI_PROXY_SECRET  # 和 Vercel 那边 JZ_PROXY_SECRET 一样的暗号
```

`secret put` 当场生效，不用再部署。两个都设了才算接上；没接上时 `/jiaozhen/ai` 是演示版，`/jiaozhen/api/ai/status` 回 `{"ai":"off"}`，交作答回一行“AI 关还没开”。
打开 https://play.s2i2.si/jiaozhen/api/ai/status 看到 `"ai":"on"` 和 `"lean":"4.35.0"` 就通了。想先关掉：`npx wrangler secret delete AI_ORIGIN`。
地址也用 secret 存、不写进 `wrangler.jsonc`：代码公开，别人不知道 Vercel 那边的地址；就算知道，没有暗号也用不了。

花费：一次作答约 0.1 到 5 美分（2026-12-15 用真 key 测的；上线后第一次“说服了”约 4.2 美分）。`/jiaozhen/admin/ai` 有每次的估算和合计，以 Anthropic 的账单为准；
想再保险一点，在 Anthropic 后台给 key 设每月花费上限。改每天上限：改 `wrangler.jsonc` 的 `AI_DAILY` 再部署。

## 在本机测试

`npm install` 以后回到上一层：`CHROME=/path/to/chrome node test/cloudflare-check.mjs`（要先 `npm i puppeteer-core`；AI 关要 Lean，先 `node vercel/build.mjs`）。
它用 `wrangler dev` 和本地模拟的 D1 跑一遍：坏请求、/admin 的密码、在网页上玩、记录怎么写进两张表、晚到的旧记录、预览不发、CSV 和汇总报告；
AI 关接的是本机起的 `../server/ai/web.mjs`（和 Vercel 上的一样，较真是模拟的、Lean 是真的）：网页、转发、一行行流回、记账、存下的结果、每天上限、限速、/admin/ai、
Vercel 连不上或断了；还有 `/jiaozhen` 前缀、旧地址的 302 和 307、旧键名的存档搬家（主游戏和 AI 关）、第 25 关接 AI 关、较真改过以后（`AI_CACHE_SINCE` 以前判的）同一句话重新判、`root/` 的 Worker 和两份配置。共 113 项。
