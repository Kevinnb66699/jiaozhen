-- 《较真》试玩记录。网页每次作答后把整份记录发到 POST /api/log（见 src/worker.mjs），这里存两张表：
--   players        每位试玩者一行（sid 是浏览器随机生成的匿名 id），含整份记录原样
--   level_results  每人每关一行，只记玩到的关（进过关或交过答案）
-- 时间：*_at 是玩家浏览器的时间（毫秒）；first_seen、last_seen、updated_at 是服务器收到的时间（UTC，ISO 格式）。

CREATE TABLE players (
  sid TEXT PRIMARY KEY,                    -- 匿名 id
  tester TEXT NOT NULL DEFAULT '',         -- 结束页自己填的名字或代号，可不填
  game TEXT NOT NULL DEFAULT '',           -- 玩的是哪一版（网页标题）
  first_seen TEXT NOT NULL,                -- 第一次收到记录
  last_seen TEXT NOT NULL,                 -- 最后一次收到记录
  sent_at INTEGER NOT NULL,                -- 浏览器发出最新这份的时间；晚到的旧记录不会盖掉新的
  reports INTEGER NOT NULL DEFAULT 1,      -- 收到几次
  started_at INTEGER,                      -- 第一次进关
  levels_total INTEGER NOT NULL DEFAULT 0, -- 这一版一共几关
  passed INTEGER NOT NULL DEFAULT 0,       -- 通过几关
  skipped INTEGER NOT NULL DEFAULT 0,      -- 跳过几关
  stop_at INTEGER,                         -- 停在第几关（第一个没过也没跳过的关；全玩完是 NULL）
  survey_prefer TEXT NOT NULL DEFAULT '',  -- 问卷：更喜欢哪种关
  survey_more TEXT NOT NULL DEFAULT '',    -- 问卷：再出 10 关还想玩吗
  survey_note TEXT NOT NULL DEFAULT '',    -- 问卷：卡住或有意思的地方
  payload TEXT NOT NULL                    -- 整份记录（JSON），汇总报告和以后补算用
);

CREATE TABLE level_results (
  sid TEXT NOT NULL,                       -- 匿名 id
  level_id TEXT NOT NULL,                  -- L1 到 L25
  n INTEGER NOT NULL,                      -- 第几关
  name TEXT NOT NULL DEFAULT '',           -- 关名
  tag TEXT NOT NULL DEFAULT '',            -- 类型：说准它、挑错、说服它
  status TEXT NOT NULL,                    -- 通过 / 跳过 / 未完成（进了关还没过）
  passed INTEGER NOT NULL,                 -- 是否通关：1 或 0
  time_sec INTEGER,                        -- 用时（秒）：进关到过关或跳过；未完成的关算到最后一次操作
  attempts INTEGER NOT NULL,               -- 提交次数
  retries INTEGER NOT NULL,                -- 重试次数：错的提交次数
  hints INTEGER NOT NULL,                  -- 看了几次提示
  lean_seen INTEGER NOT NULL,              -- 看没看过 Lean 写法：1 或 0
  last_wrong TEXT NOT NULL DEFAULT '',     -- 卡在哪一步：最后一次错的提交和错在哪（比如“……✗太松”“情况 3 ✗”）
  log TEXT NOT NULL DEFAULT '[]',          -- 这一关的全部提交记录（JSON 数组）
  entered_at INTEGER,                      -- 进关
  ended_at INTEGER,                        -- 过关或跳过
  sent_at INTEGER NOT NULL,                -- 浏览器发出这份记录的时间
  updated_at TEXT NOT NULL,                -- 这一行最后改动时服务器的时间
  PRIMARY KEY (sid, level_id)
);
