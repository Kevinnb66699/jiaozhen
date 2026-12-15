# 较真

一个网页解谜小游戏：把一句日常的话说得一字不差。

“每个人都给别人送过礼物”“有一把钥匙能打开所有的门”，这些话听着简单，真要说准却不容易。玩家用积木拼出自己的说法，说得不准时，较真会摆出一个小场景：在那里原话和你的说法一个成立、一个不成立。所有对错都事先由 [Lean 4](https://lean-lang.org) 证明过，网页只负责画图和解释。

## 怎么玩

用浏览器打开 `dist/jiaozhen-full.html` 就行，离线也能玩，手机和电脑都可以。一共三章 25 关：

- **说准它**：用积木拼出和原话意思完全一样的句子。
- **挑错**：较真给了一句说错的话，你来搭一个场景抓住它。
- **说服较真**（第三章）：挑出够用的理由，让较真认下一个结论。

## 判定从哪来

每关的场景都很小（比如 3 个人、3 把钥匙），可能的情况能全部列出来。`build/gen.mjs` 和 `build/gen-ch3.mjs` 会把关卡写成 Lean 文件（`lean/Jiaozhen.lean`、`lean/Ch3.lean`），让 Lean 算出每句话在每种情况下成不成立，为每种错误说法证明一个反例，为每种正确说法证明它和原话等价，再把网页里的求值器和 Lean 的结果逐个核对。证明里不用 `sorry`，也不用 `native_decide`。只依赖 Lean 4.35 核心库，不需要 Mathlib。

## 目录

| 目录 | 内容 |
| --- | --- |
| `dist/` | 打包好的单文件游戏，`jiaozhen-full.html` 是完整版 |
| `src/` | 关卡定义（`levels.mjs`、`levels-ch3.mjs`）、判定接口（`engine.mjs`）和界面 |
| `lean/` | Lean 生成的关卡、定理和判定结果 |
| `build/` | 生成 Lean 文件、调用 Lean 检查、打包 |
| `test/` | 判定接口检查和无头 Chrome 的通关测试 |
| `server/` | 收集试玩记录的小服务器和汇总脚本，见 `server/README.md` |
| `design/` | 界面设计提示词和全部关卡文字 |
| `archive/` | 早期版本 |

## 构建

需要 Node 22；改关卡时还需要 Lean 4.35。

```sh
LEAN=/path/to/lean node build/gen.mjs       # 第 1–20 关：生成 Lean 文件并检查
LEAN=/path/to/lean node build/gen-ch3.mjs   # 第 21–25 关
node build/build-d.mjs                      # 二十关版 dist/jiaozhen-v2-d.html
node build/build-full.mjs                   # 完整版 dist/jiaozhen-full.html
node test/engine-check.mjs                  # 判定接口全量检查
CHROME=/path/to/chrome node test/play-full.mjs dist/jiaozhen-full.html   # 需要 puppeteer-core
```

## 许可

代码以 [MIT 许可](LICENSE) 发布。`src/d/vendor/` 里的 Preact 和 htm 用的是它们自己的许可，见 `src/d/vendor/LICENSES.md`。
