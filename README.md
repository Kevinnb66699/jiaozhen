# 较真

一个网页解谜小游戏：把一句日常的话说得一字不差。

“每个人都给别人送过礼物”“有一把钥匙能打开所有的门”，这些话听着简单，真要说准却不容易。玩家用积木拼出自己的说法，说得不准时，较真会摆出一个小场景：在那里原话和你的说法一个成立、一个不成立。所有对错都事先由 [Lean 4](https://lean-lang.org) 证明过，网页只负责画图和解释。

## 怎么玩

用浏览器打开 `dist/jiaozhen-full.html` 就行，离线也能玩，手机和电脑都可以。一共三章 25 关：

- **说准它**：用积木拼出和原话意思完全一样的句子。
- **挑错**：较真给了一句说错的话，你来搭一个场景抓住它。
- **说服较真**（第三章）：挑出够用的理由，让较真认下一个结论。

第四章是 AI 关（第 26–29 关：花瓶、公园、上学路上、蛋糕）：玩家用自己的话写理由，Claude 把每句话翻成 Lean 命题，对错仍由 Lean 算。它要连服务器才能真作答，和完整版放在一起时接在第 25 关后面；直接打开 `dist/jiaozhen-ai.html` 是每关只能试几句话的演示。

AI 关后面是找反例（第 30–32 关：感冒了、游乐园、跳绳比赛）：这回较真下结论，玩家在小场景里摆出一种情况证明他说错了，或者认出“这句没毛病”。每句话有没有漏洞，打包时都由 Lean 在全部情况上算好、写成定理查过，网页只查表，不用联网。`dist/jiaozhen-refute.html` 是只有这三关的单独一页。

还有每日一题（`dist/jiaozhen-daily.html`，网站上开始页有按钮）：每天一道找反例的生活小题，往期可以补做，记连续做了几天。题由程序挑一个没用过的逻辑套路、AI 照着写场景，再由 Lean 核对场景确实是这个套路、每句话有没有漏洞，见 `daily/说明.md`。

每种玩法第一次出现时（第 1、9、21、26、30 关）有新手指引：一只手在真界面上带着做一遍，旁边一句话说明，可以跳过，看过的不再出。代码在 `src/guide/`。

开始页、关卡页右上角的进度点和结束页都能打开选关页：每关一行，看得到哪些过了、哪些跳过了、下一关是哪关，每一关都能点进去重玩。

同一关错到第二次，结果面板里会问一句要不要看提示，点了提示就出在面板里；第 15、20 关点错后还多一句引导，按摆出来的情况说该往哪边想。

## 判定从哪来

每关的场景都很小（比如 3 个人、3 把钥匙），可能的情况能全部列出来。`build/gen.mjs` 和 `build/gen-ch3.mjs` 会把关卡写成 Lean 文件（`lean/Jiaozhen.lean`、`lean/Ch3.lean`），让 Lean 算出每句话在每种情况下成不成立，为每种错误说法证明一个反例，为每种正确说法证明它和原话等价，再把网页里的求值器和 Lean 的结果逐个核对。证明里不用 `sorry`，也不用 `native_decide`。只依赖 Lean 4.35 核心库，不需要 Mathlib。AI 关里 Claude 只管翻译和解释，判定由 Lean 在场景的全部情况（最多 64 种）上算出来，再写成定理用 `decide` 复查。

## 目录

| 目录 | 内容 |
| --- | --- |
| `dist/` | 打包好的单文件游戏，`jiaozhen-full.html` 是完整版 |
| `src/` | 关卡定义（`levels.mjs`、`levels-ch3.mjs`、AI 关的 `levels-ai.mjs`、找反例的 `levels-refute.mjs`）、判定接口（`engine.mjs`）和界面 |
| `lean/` | Lean 生成的关卡、定理和判定结果 |
| `build/` | 生成 Lean 文件、调用 Lean 检查、打包 |
| `test/` | 判定接口检查和无头 Chrome 的通关测试 |
| `daily/` | 每日一题的出题流程（挑套路、Lean 把关）和题库 `bank.json`，见 `daily/说明.md` |
| `server/` | 收集试玩记录的小服务器、汇总脚本和 AI 关的后端（调 Claude、跑 Lean），见 `server/README.md` |
| `cloudflare/` | 部署到 Cloudflare：Worker 放网页、把试玩记录存进 D1、带密码的后台，AI 关的请求转给 Vercel，见 `cloudflare/README.md` |
| `vercel/`、`api/` | AI 关放在 Vercel 上的函数和部署脚本，见 `vercel/README.md` |
| `design/` | 界面设计提示词和全部关卡文字 |
| `archive/` | 早期版本 |

## 构建

需要 Node 22；改关卡时还需要 Lean 4.35。

```sh
LEAN=/path/to/lean node build/gen.mjs       # 第 1–20 关：生成 Lean 文件并检查
LEAN=/path/to/lean node build/gen-ch3.mjs   # 第 21–25 关
node build/build-d.mjs                      # 二十关版 dist/jiaozhen-v2-d.html
node build/build-full.mjs                   # 完整版 dist/jiaozhen-full.html
node build/build-ai.mjs                     # AI 关和找反例 dist/jiaozhen-ai.html（离线打开是演示版）
LEAN=/path/to/lean node build/build-refute.mjs --demo   # 找反例：用 Lean 重算表和定理，打包单独一页
node build/build-daily.mjs                  # 每日一题 dist/jiaozhen-daily.html（题库 daily/bank.json）
node test/engine-check.mjs                  # 判定接口全量检查
CHROME=/path/to/chrome node test/play-full.mjs dist/jiaozhen-full.html   # 需要 puppeteer-core
CHROME=/path/to/chrome node test/guide-check.mjs   # 新手指引
CHROME=/path/to/chrome node test/play-daily.mjs    # 每日一题（先 node build/build-daily.mjs，再 JZ_DAILY_PREVIEW=1 打预览版）
CHROME=/path/to/chrome node test/select-check.mjs  # 选关页（先打包，再 cd cloudflare && node scripts/build-site.mjs）
CHROME=/path/to/chrome node test/stuck-check.mjs   # 卡住时的提示和引导（同上，先打包）
```

## 部署

试玩网站用 Cloudflare Workers 加 D1（`cloudflare/`），AI 关的后端放在 Vercel（`vercel/`、`api/`），步骤见两处的 README。Claude 的 key、后台密码和两边约好的暗号都填在平台的环境变量里，不进仓库。

## 许可

代码以 [MIT 许可](LICENSE) 发布。`src/d/vendor/` 里的 Preact 和 htm 用的是它们自己的许可，见 `src/d/vendor/LICENSES.md`。
