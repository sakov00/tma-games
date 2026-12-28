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
