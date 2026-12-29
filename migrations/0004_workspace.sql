CREATE TABLE IF NOT EXISTS pupils (
 owner_id INTEGER NOT NULL REFERENCES users(telegram_id), pupil_id TEXT NOT NULL,
 alias TEXT NOT NULL, age_band TEXT NOT NULL, goal TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL,
 PRIMARY KEY(owner_id,pupil_id)
);
CREATE TABLE IF NOT EXISTS lesson_results (
 owner_id INTEGER NOT NULL REFERENCES users(telegram_id), run_id TEXT NOT NULL,
 game_id TEXT NOT NULL, pupil_id TEXT, settings TEXT NOT NULL DEFAULT '{}',
 started_at INTEGER NOT NULL, finished_at INTEGER, total INTEGER NOT NULL DEFAULT 0,
 mistakes INTEGER NOT NULL DEFAULT 0, manual_status TEXT NOT NULL DEFAULT '',
 PRIMARY KEY(owner_id,run_id)
);
CREATE INDEX IF NOT EXISTS lesson_results_owner_time ON lesson_results(owner_id,started_at DESC);
CREATE TABLE IF NOT EXISTS game_favorites (
 owner_id INTEGER NOT NULL REFERENCES users(telegram_id), game_id TEXT NOT NULL, created_at INTEGER NOT NULL,
 PRIMARY KEY(owner_id,game_id)
);
CREATE TABLE IF NOT EXISTS lesson_collections (
 owner_id INTEGER NOT NULL REFERENCES users(telegram_id), collection_id TEXT NOT NULL,
 title TEXT NOT NULL, game_ids TEXT NOT NULL, settings TEXT NOT NULL DEFAULT '{}', created_at INTEGER NOT NULL,
 PRIMARY KEY(owner_id,collection_id)
);
