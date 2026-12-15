# 较真试玩服务器

放游戏网页，自动收试玩记录，出汇总报告。只用 Node.js 自带的模块，不用装别的包。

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
- 开始页会告诉玩家：“你的作答会自动发给主持人，用来改进游戏。”
- 用 `?s=` 打开的预览画面不发。
- 删掉 `data/sessions/` 里的文件，就删掉了那位玩家的记录。
- 发不出去时（没联网、服务器没开）照常玩，结束页的“复制结果”照旧能用。

## 检查

```
node test/summarize-check.mjs                                  # 汇总脚本，19 项
CHROME=/path/to/chrome node test/server-check.mjs              # 服务器和网页的自动收集，25 项（要先 node build/build-full.mjs）
```
