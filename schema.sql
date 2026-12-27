CREATE TABLE IF NOT EXISTS subscriptions (telegram_id INTEGER PRIMARY KEY, expires_at INTEGER NOT NULL, charge_id TEXT, is_canceled INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS payments (charge_id TEXT PRIMARY KEY, telegram_id INTEGER NOT NULL, expires_at INTEGER NOT NULL);
CREATE TRIGGER IF NOT EXISTS apply_payment AFTER INSERT ON payments BEGIN
 INSERT INTO subscriptions VALUES (NEW.telegram_id, NEW.expires_at, NEW.charge_id, 0)
 ON CONFLICT(telegram_id) DO UPDATE SET expires_at = MAX(subscriptions.expires_at, NEW.expires_at), charge_id = CASE WHEN NEW.expires_at >= subscriptions.expires_at THEN NEW.charge_id ELSE subscriptions.charge_id END, is_canceled = CASE WHEN NEW.expires_at >= subscriptions.expires_at THEN 0 ELSE subscriptions.is_canceled END;
END;
