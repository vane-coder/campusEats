-- Adds vendor logins and prep times to a PostgreSQL database that was created
-- before the vendor dashboard. Safe to run more than once. New databases don't
-- need it (schema.sql already has these), and SQLite files update themselves.

CREATE TABLE IF NOT EXISTS vendor_accounts (
    vendor_id     VARCHAR(64) PRIMARY KEY REFERENCES vendors(id) ON DELETE CASCADE,
    password_hash VARCHAR(200) NOT NULL
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS preparing_at TIMESTAMP;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS ready_at TIMESTAMP;
