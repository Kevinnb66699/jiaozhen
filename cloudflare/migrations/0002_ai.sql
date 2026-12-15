-- AI 关（第 26 关“花瓶”）的作答，一次一行（见 src/ai.mjs）。不存 IP。
-- 开始转给 Vercel 时先记一行（state = running，算进今天的次数），做完再补上结果。
-- 同一句话 30 天内再交，直接用 events 里存的结果（cached = 1，不算钱）。

CREATE TABLE ai_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,                        -- 收到的时间（UTC，ISO 格式）
  sid TEXT,                                -- 网页随机生成的匿名 id（同一个浏览器一样）
  level TEXT NOT NULL,                     -- 关卡 id（A1 = 第 26 关花瓶）
  text TEXT NOT NULL,                      -- 玩家写的理由
  text_key TEXT NOT NULL,                  -- 去掉多余空白以后的理由，查以前的结果用
  state TEXT NOT NULL,                     -- running 还在跑 / done 判完了 / error 出错了 / cut 转到一半断了
  billed INTEGER NOT NULL DEFAULT 0,       -- 1：真调了 Claude（算进每天的上限）
  cached INTEGER NOT NULL DEFAULT 0,       -- 1：用的是以前存下的结果
  kind TEXT,                               -- 较真怎么判：pass 说服了、short 理由还不够、gap 推不出来、outside 场景里没这回事……
  code TEXT,                               -- 出错时的代码（NET、LIMIT、DAILY、LEAN……）
  ms INTEGER,                              -- 一共用了多久（毫秒）
  lean_ms INTEGER,                         -- 其中 Lean 用了多久
  calls INTEGER,                           -- 调了几次 Claude
  input_tokens INTEGER,
  output_tokens INTEGER,
  cache_read INTEGER,                      -- 读提示缓存的 token
  cache_write INTEGER,                     -- 写提示缓存的 token
  cost_usd REAL,                           -- 估算花了多少美元（按 Claude Opus 5.5 的价格）
  model TEXT,                              -- 用的哪个模型
  detail TEXT,                             -- 出错的原文（只在后台看，不发给玩家）
  events TEXT                              -- 发给网页的全部事件（JSON），只存判完了的，同一句话再交时直接用
);
CREATE INDEX ai_attempts_at ON ai_attempts (at);
CREATE INDEX ai_attempts_text ON ai_attempts (level, text_key);
