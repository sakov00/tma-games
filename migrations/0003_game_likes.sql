CREATE TABLE IF NOT EXISTS game_likes (
 game_id TEXT NOT NULL,
 telegram_id INTEGER NOT NULL REFERENCES users(telegram_id),
 created_at INTEGER NOT NULL,
 PRIMARY KEY(game_id, telegram_id)
);
CREATE INDEX IF NOT EXISTS game_likes_user ON game_likes(telegram_id);
