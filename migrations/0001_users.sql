-- Additive, repeatable migration; does not modify payment or subscription data.
CREATE TABLE IF NOT EXISTS users (
 telegram_id INTEGER PRIMARY KEY,
 created_at INTEGER NOT NULL,
 last_seen_at INTEGER NOT NULL
);
