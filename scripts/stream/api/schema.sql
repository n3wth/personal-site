CREATE TABLE IF NOT EXISTS watch_videos (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  poster_time REAL NOT NULL DEFAULT 0,
  chapters TEXT NOT NULL DEFAULT '[]',
  transcript_url TEXT,
  original_json TEXT,
  status TEXT NOT NULL CHECK (status IN ('awaiting_upload', 'processing', 'ready', 'published', 'failed')),
  mux_upload_id TEXT UNIQUE,
  mux_asset_id TEXT UNIQUE,
  playback_id TEXT,
  duration REAL,
  width INTEGER,
  height INTEGER,
  publish_claimed_at INTEGER NOT NULL DEFAULT 0,
  published_at TEXT
);
