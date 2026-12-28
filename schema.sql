CREATE TABLE IF NOT EXISTS users (
 telegram_id INTEGER PRIMARY KEY,
 created_at INTEGER NOT NULL,
 last_seen_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS subscriptions (telegram_id INTEGER PRIMARY KEY, expires_at INTEGER NOT NULL, charge_id TEXT, is_canceled INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS payments (charge_id TEXT PRIMARY KEY, telegram_id INTEGER NOT NULL, expires_at INTEGER NOT NULL);
CREATE TRIGGER IF NOT EXISTS apply_payment AFTER INSERT ON payments BEGIN
 INSERT INTO subscriptions VALUES (NEW.telegram_id, NEW.expires_at, NEW.charge_id, 0)
 ON CONFLICT(telegram_id) DO UPDATE SET expires_at = MAX(subscriptions.expires_at, NEW.expires_at), charge_id = CASE WHEN NEW.expires_at >= subscriptions.expires_at THEN NEW.charge_id ELSE subscriptions.charge_id END, is_canceled = CASE WHEN NEW.expires_at >= subscriptions.expires_at THEN 0 ELSE subscriptions.is_canceled END;
END;

CREATE TABLE IF NOT EXISTS subscription_orders (
 order_id TEXT PRIMARY KEY,
 telegram_id INTEGER NOT NULL,
 tier INTEGER NOT NULL CHECK(tier BETWEEN 1 AND 3),
 expires_at INTEGER NOT NULL,
 checkout_id TEXT,
 paid INTEGER NOT NULL DEFAULT 0 CHECK(paid IN (0,1))
);
CREATE INDEX IF NOT EXISTS subscription_orders_user ON subscription_orders(telegram_id, paid, expires_at);
CREATE TABLE IF NOT EXISTS tier_payments (
 charge_id TEXT PRIMARY KEY,
 order_id TEXT NOT NULL REFERENCES subscription_orders(order_id),
 telegram_id INTEGER NOT NULL,
 tier INTEGER NOT NULL CHECK(tier BETWEEN 1 AND 3),
 expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS tier_payments_user ON tier_payments(telegram_id, tier, expires_at);

CREATE TABLE IF NOT EXISTS game_likes (
 game_id TEXT NOT NULL,
 telegram_id INTEGER NOT NULL REFERENCES users(telegram_id),
 created_at INTEGER NOT NULL,
 PRIMARY KEY(game_id, telegram_id)
);
CREATE INDEX IF NOT EXISTS game_likes_user ON game_likes(telegram_id);
