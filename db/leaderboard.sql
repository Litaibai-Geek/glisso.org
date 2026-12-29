-- Glisso Global Leaderboard Schema (Cloudflare D1 / SQLite)
-- Run locally:  npm run db:init:local
-- Run remotely: npm run db:init:remote

CREATE TABLE IF NOT EXISTS leaderboard_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  board TEXT NOT NULL CHECK (board IN ('daily', 'song', 'endless', 'tempo')),
  board_key TEXT NOT NULL,
  player_token TEXT NOT NULL,
  player_name TEXT NOT NULL,
  score INTEGER NOT NULL,
  accuracy INTEGER NOT NULL,
  grade TEXT NOT NULL CHECK (grade IN ('S', 'A', 'B', 'C', 'D')),
  mae_ms INTEGER NOT NULL,
  strict_timing INTEGER NOT NULL DEFAULT 0 CHECK (strict_timing IN (0, 1)),
  meta_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE(board, board_key, player_token, strict_timing)
);

CREATE INDEX IF NOT EXISTS idx_lb_rank
  ON leaderboard_entries (board, board_key, strict_timing, score DESC, mae_ms ASC, updated_at ASC);

CREATE INDEX IF NOT EXISTS idx_lb_all_rank
  ON leaderboard_entries (board, board_key, score DESC, mae_ms ASC, updated_at ASC);

CREATE INDEX IF NOT EXISTS idx_lb_token_recent
  ON leaderboard_entries (player_token, updated_at DESC);

CREATE TABLE IF NOT EXISTS shared_cards (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('card', 'duel')),
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
