# 较真试玩服务器

放游戏网页，自动收试玩记录，出汇总报告。只用 Node.js 自带的模块，不用装别的包。

AI 关（`/ai`，第 26–29 关）另外要装 Claude 的 SDK 和 Lean，还要 Claude 的 key，见下文“AI 关”。不开 AI 关时什么都不用装。

## 要准备什么

- 一台能从外面访问的机器（比如中央服务器），装好 Node.js 18 或更新的版本（`node -v` 能看版本）。
- 把整个 `源码` 文件夹拷过去。至少要有 `server/` 和 `dist/jiaozhen-full.html`。

## 跑起来

```
node server/server.mjs --port 8080
```

浏览器打开 `http://服务器地址:8080/` 就是游戏（三章 25 关的完整版）。玩家每次作答，网页都会把整份试玩记录发回服务器，存在 `data/sessions/` 里，一位玩家一个文件。同一位玩家后发的记录覆盖先发的，所以文件里总是最新的进度。

| 参数 | 默认 | 说明 |
| --- | --- | --- |
| `--port` | 8080 | 端口 |
| `--host` | 0.0.0.0 | 监听哪个地址。放在 nginx 后面时写 127.0.0.1 |
| `--game` | `dist/jiaozhen-full.html` | 放哪个游戏文件。要放二十关的试玩版，写 `dist/jiaozhen-v2-d.html` |
| `--data` | `源码/data` | 记录存在哪 |

换了新版的游戏文件，不用重启服务器，下一次打开网页就是新版。

## 看汇总

两种办法，结果一样：

1. 在服务器上跑：`node server/summarize.mjs data/sessions --out 汇总.md`
2. 启动时设一个口令：`JZ_ADMIN_TOKEN=只有你知道的一串字 node server/server.mjs`，然后用浏览器打开 `http://服务器地址:8080/api/summary?token=那串字`。没设口令时这个地址不开。

汇总脚本也认试玩者点“复制结果”发来的文字：存成 `.txt` 放进同一个文件夹，或者直接 `node server/summarize.mjs 结果.txt`。一个文件里可以贴好几份，第 1 版、第 2 版和完整版的格式都认，同一份贴了两次只算一次。

报告里有：

- 前 3 关、每一章都通过的人数（对照路线图的闸门 1、闸门 2）；
- 每一关玩到、通过、跳过、一次就过的人数，平均提交几次，过关用时的中位数，用过提示、看过 Lean 写法的人数；
- 一次就过的人最少的几关，没玩完的人停在哪一关；
- 每一关最常见的错法（同一个人交了好几次同样的错句只算一次）；
- 问卷（更喜欢哪种关、还想不想玩）和留言，以及每位试玩者一行的总表。

## 一直开着

用 systemd 的例子（路径和口令换成你的）：

```
[Unit]
Description=jiaozhen
After=network.target

[Service]
WorkingDirectory=/srv/jiaozhen/源码
ExecStart=/usr/bin/node server/server.mjs --port 8080 --host 127.0.0.1
Environment=JZ_ADMIN_TOKEN=换成你的口令
Restart=always

[Install]
WantedBy=multi-user.target
```

用 pm2、screen 之类也可以。

## 用 https

手机上打开最好用 https。放在 nginx 后面，证书用 Let's Encrypt，服务器用 `--host 127.0.0.1` 只让 nginx 连：

```
location / {
    proxy_pass http://127.0.0.1:8080;
}
```

## 发文件给人玩，也想收记录

双击打开的文件默认不发记录（开始页也不会写那句提示）。要让文件也发，就打包时写上服务器的完整地址：

```
JZ_LOG_URL=https://服务器地址/api/log JZ_OUT=dist/jiaozhen-full-online.html node build/build-full.mjs
```

这样打出来的文件里写死了这个地址；服务器要能从玩家那里访问到。

## 收了什么

每次作答（进关、提交、看提示、看 Lean 写法、跳过、填问卷）以后，网页把整份试玩记录发回来：每关的提交记录、用时、提示次数，问卷，玩家在结束页填的名字或代号（可不填），再加一个随机编号，用来分开不同的玩家。

- 不用 cookie，不记 IP（IP 只在内存里用来限速，每个地址每分钟最多 240 次）。
- 开始页原来写着“你的作答会自动发给主持人，用来改进游戏。”，2026-12-21 起不写了，照样发。
- 用 `?s=` 打开的预览画面不发。
- 删掉 `data/sessions/` 里的文件，就删掉了那位玩家的记录。
- 发不出去时（没联网、服务器没开）照常玩，结束页的“复制结果”照旧能用。

## AI 关（第 26–29 关）

`/ai` 是 AI 关（2026-12-15 先做了第 26 关“花瓶”，2026-12-19 加了第 27–29 关“公园”“上学路上”“蛋糕”）。有 AI 页时，服务器给主游戏加 `<meta name="jz-ai-page" content="/ai">`、给 AI 页加 `<meta name="jz-home" content="/">`：第 25 关之后接 AI 关，AI 关玩完回主游戏的结束页。玩家不再挑积木或理由卡，而是用自己的话写理由；较真（Claude）把每句话翻成 Lean，Lean 当裁判：哪句和场景不符、哪句场景里没说过、理由够不够、哪一步推不出来，都由 Lean 算。说服了较真，Claude 照玩家的思路写出 Lean 证明，也要 Lean 检查通过。Claude 只管翻译和讲话，不判对错。

### 要准备什么

1. **装 Claude 的 SDK**：在 `源码/server` 里运行 `npm install`（只装 Anthropic 官方的 `@anthropic-ai/sdk`）。
2. **装 Lean 4.35.0**：

   ```
   curl https://raw.githubusercontent.com/leanprover/elan/master/elan-init.sh -sSf | sh -s -- -y --default-toolchain leanprover/lean4:v4.35.0
   ```

   装好后新开一个终端，`lean --version` 能看到 4.35.0。服务器找不到 `lean` 时，用环境变量 `LEAN=/完整路径/lean` 指过去（用 systemd 启动时 PATH 里常常没有 `~/.elan/bin`）。
3. **放 key**：key 只从环境变量 `ANTHROPIC_API_KEY` 读，不写进代码和网页，也不要发到聊天里。key 在 Claude Console 的 API Keys 页面建，花的钱算在那个账号上。
   - 在自己电脑上：用文本编辑打开 `server/claude-key.txt`，把 key 贴在最后一行 `ANTHROPIC_API_KEY=` 的等号后面，保存。这个文件只留在本机，`.gitignore` 里已经排除，不会提交。启动时加 `--env-file`（要 Node 20 以上）：

     ```
     node --env-file=server/claude-key.txt server/server.mjs
     ```

   - 在服务器上用 systemd：把同样内容的文件放在只有 root 能读的地方（比如 `/etc/jiaozhen/claude-key.txt`，`chmod 600`），在 `[Service]` 里加两行：

     ```
     EnvironmentFile=/etc/jiaozhen/claude-key.txt
     Environment=LEAN=/home/你的用户名/.elan/bin/lean
     ```

   - 不用 key 也行：在这台电脑上用 `ant auth login` 登录 Claude Console 的账号，SDK 会自己用这个登录。（同一台电脑上用 Claude Code 的话：它提示自己的 `/login` 快过期或过期了，先在 Claude Code 里重新 `/login`，不然它可能不问你就改用这个 Console 登录，把对话发到 Console 那边并按 API 计费。）

### 试一下

```
node --env-file=server/claude-key.txt server/ai/selftest.mjs
```

依次检查 Lean、SDK、key（只说有没有、像不像，不显示内容），再真的让较真读一段话（花几美分），打印较真怎么理解每句话、Lean 的判定、较真的话、用时和 token。想换一段话试，就把它加在最后：`node --env-file=server/claude-key.txt server/ai/selftest.mjs "你写的理由……"`。

都通过以后启动服务器，打开 `http://localhost:8080/ai`。启动时屏幕上会写 AI 关用的模型、key 设好没有、Lean 的版本。

没有 key 时可以加 `--ai-mock` 启动：较真换成只认几种固定说法的模拟版，判定照样用 Lean，用来看界面。双击打开 `dist/jiaozhen-ai.html` 是不联网的演示：七段写好的理由，结果是事先用 Lean 算好的。

### 参数

| 环境变量 / 参数 | 默认 | 说明 |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | 无 | Claude 的 key（也认 `ANTHROPIC_AUTH_TOKEN`，或这台电脑上 `ant auth login` 的登录） |
| `JZ_AI_MODEL` | `claude-opus-5-5` | 较真用哪个模型 |
| `JZ_AI_SPEED` | 不开 | 设成 `fast`：Opus 5.5 的快速模式，快一倍多，价钱两倍；太忙或被拒时自动改回平常速度 |
| `JZ_AI_EFFORT` | `medium` | 翻译和写证明想多深；`low` 更快也更省（讲反例本来就是 `low`） |
| `JZ_AI_PER_MIN` | 6 | 同一个地址每分钟最多交几次 |
| `JZ_AI_DAILY` | 200 | 全服务器每天最多真调几次 Claude（一模一样的话再交一次，用上次的结果，不算） |
| `JZ_AI_JOBS` | 4 | 同时最多几个人在等较真，再多就请他过一会儿再试 |
| `LEAN` | PATH 里的 `lean` | Lean 程序的路径 |
| `JZ_LEAN_JOBS`、`JZ_LEAN_TIMEOUT_MS` | 3、30000 | 同时最多跑几个 Lean，每次最多跑多久（毫秒） |
| `--ai-mock`（或 `JZ_AI_MOCK=1`） | 关 | 不调 Claude，用模拟的较真 |
| `--ai-game` | `dist/jiaozhen-ai.html` | AI 关的网页 |
| `JZ_PROXY_SECRET` | 无 | 放在 Cloudflare Worker 后面时和 Worker 约好的暗号（见下文“放在 Cloudflare 后面”） |

到了每天的上限，玩家会看到“今天较真累了，明天再来吧。”。

花多少钱：2026-12-15 用真 key 试了 15 段话，每次作答 2 到 19 秒（说服了最慢，要写证明），问 Claude 1 到 2 次，大约 0.1 到 3 美分（`claude-opus-5-5`，提示词有缓存）。上线后（Vercel）第一次“说服了”问了 2 次，约 4.2 美分。按默认每天最多真调 200 次算，一天大约几美元，最多十来美元。

请求里开了 Anthropic 服务端的拒答备用（`fallbacks: "default"`）：Claude 拒绝回答时，由 Anthropic 自动换一个模型再答一次。

### 安全

- key 只在服务器的环境变量里。网页里没有，`/api/ai/status` 也只说 AI 关开没开。
- Claude 写的 Lean 先过白名单（只许用关卡里定义好的名字和少数几种证明写法，不许 `#eval`、`import`、`set_option`、`macro` 这类命令），才交给 Lean。Lean 在临时目录里跑，只拿到最少的环境变量（拿不到 key 和管理口令），限内存、限时间。
- 玩家写的话只当成要翻译的材料，Claude 不照着里面的指令做；翻不出来的句子显示“较真没看懂这句”。
- 每次作答记在 `data/ai/attempts-日期.jsonl`：时间、随机编号、玩家写的话、较真的理解、判定、用时和 token。不记 IP（IP 只在内存里用来限速）。删掉这些文件就删掉了记录。
- 网页上写着：“你写的理由会发给 Claude（Anthropic 的 AI）来读，也会记下来用来改进游戏。对错由 Lean 检查。”

### 放在 nginx 后面

AI 关的回答是一段一段流回来的，nginx 要关掉缓冲、放宽超时：

```
location /api/ai/ {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_buffering off;
    proxy_read_timeout 180s;
}
```

服务器只在连接来自本机时才认 `X-Real-IP`，用它按玩家限速。

### 放在 Cloudflare 后面

游戏放在 Cloudflare（`cloudflare/`）时，Worker 里跑不了 Lean，AI 关的判定要放在别处。现在的做法是放在 Vercel 上（不用自己的服务器，见 `../vercel/README.md`）：
`../api/ai.mjs` 用的是和这个服务器同一套 `ai/`（`ai/web.mjs` 把它写成网页标准的接口）。以后有了能跑 Node 和 Lean 的机器（比如中央服务器），也可以照上面装好、
开着这个服务器，让 Worker 转到这里来，Worker 那边的代码不用改（`../cloudflare/src/ai.mjs`，地址填 `AI_ORIGIN`）。

不管转给谁，两边都约一个暗号（一长串随机字，比如 `openssl rand -hex 32` 生成的）：

- 这台机器上：启动时设环境变量 `JZ_PROXY_SECRET=暗号`（systemd 里写进 `EnvironmentFile` 那个只有 root 能读的文件）。设了以后 `/api/ai/` 只收带对暗号的请求，别人绕过 Worker 直接来刷会被拒；玩家地址用 Worker 给的 `X-JZ-Client-IP`，限速照样按人算。
- Worker 里：`npx wrangler secret put AI_PROXY_SECRET` 填同一个暗号，`npx wrangler secret put AI_ORIGIN` 填这台机器的地址（最好是 https）。

Worker 转发时自己限速、管每天上限、把同一句话的结果存在 D1 里重复用，再把每次作答记进 D1（play.s2i2.si 上是 `/jiaozhen/admin/ai`）。
Claude 的 key 只放在跑判定的那台机器（或 Vercel）上，不放进 Cloudflare：调 Claude 和跑 Lean 在同一个地方，key 也只有一份。

## 检查

```
node test/summarize-check.mjs                                  # 汇总脚本，19 项
CHROME=/path/to/chrome node test/server-check.mjs              # 服务器和网页的自动收集，26 项（要先 node build/build-full.mjs）
LEAN=/path/to/lean node test/ai-check.mjs                      # AI 关：白名单、各种判定、出错时怎么办、发给 Claude 的请求格式、服务器（含放在 Cloudflare Worker 后面）、每关的几种写法，147 项（用假的 Claude，不花钱）
LEAN=/path/to/lean CHROME=/path/to/chrome node test/play-ai.mjs   # AI 关的网页：每关的演示、成绩、跳过、下一关、模拟模式下真跑一遍、手机屏幕，90 项
node vercel/build.mjs && node test/vercel-check.mjs             # Vercel 上的接口（ai/web.mjs）：暗号、限速、缓存、流式回传、精简过的 Lean、每关都认，35 项
```
