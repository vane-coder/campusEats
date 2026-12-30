-- CampusEats database schema — SQLite variant (local dev / tests)
-- Same tables and constraints as schema.sql; only the differences are:
--   * order_items.id is INTEGER PRIMARY KEY AUTOINCREMENT (no SERIAL)
--   * foreign keys need PRAGMA foreign_keys = ON per connection
-- Run: sqlite3 campuseats.sqlite ".read schema.sqlite.sql" ".read seed.sql"

PRAGMA foreign_keys = ON;

DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS menu_items;
DROP TABLE IF EXISTS vendor_accounts;
DROP TABLE IF EXISTS vendors;

-- Vendors (canteens, food courts, joints) -----------------------------------
CREATE TABLE vendors (
    id           TEXT PRIMARY KEY,         -- e.g. 'tech-junction'
    name         TEXT NOT NULL,
    rating       REAL NOT NULL DEFAULT 0,  -- 0.0 .. 5.0
    is_open      INTEGER NOT NULL DEFAULT 1, -- SQLite has no TRUE/FALSE
    hours        TEXT NOT NULL,            -- e.g. '7am-8pm'
    queue_level  TEXT NOT NULL DEFAULT 'low',  -- low | medium | high
    eta_minutes  INTEGER NOT NULL DEFAULT 10,
    image_url    TEXT,
    CHECK (queue_level IN ('low', 'medium', 'high')),
    CHECK (rating >= 0 AND rating <= 5)
);

-- Vendor logins ---------------------------------------------------------------
-- One password per vendor, stored as a salted scrypt hash (backend/src/auth.ts).
-- Set one with: npm run vendor:password -- <vendor-id>
CREATE TABLE vendor_accounts (
    vendor_id     TEXT PRIMARY KEY REFERENCES vendors(id) ON DELETE CASCADE,
    password_hash TEXT NOT NULL
);

-- Menu items ----------------------------------------------------------------
CREATE TABLE menu_items (
    id         TEXT PRIMARY KEY,           -- e.g. 'jollof-chicken'
    vendor_id  TEXT NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
    name       TEXT NOT NULL,
    price_ghs  REAL NOT NULL,              -- price in Ghana Cedis
    category   TEXT NOT NULL,              -- rice | snacks | drinks
    image_url  TEXT,
    hidden     INTEGER NOT NULL DEFAULT 0,
    unconfirmed INTEGER NOT NULL DEFAULT 0, -- sample item, not yet checked with the vendor
    CHECK (category IN ('rice', 'snacks', 'drinks')),
    CHECK (price_ghs >= 0)
);

CREATE INDEX idx_menu_items_vendor ON menu_items(vendor_id);

-- Orders --------------------------------------------------------------------
CREATE TABLE orders (
    id              TEXT PRIMARY KEY,      -- e.g. 'CE-1042'
    vendor_id       TEXT NOT NULL REFERENCES vendors(id),
    status          TEXT NOT NULL DEFAULT 'received',
    pickup_code     TEXT NOT NULL,         -- e.g. '472'
    pickup_time     TEXT NOT NULL,         -- e.g. 'ASAP (about 15 min)'
    note            TEXT,
    subtotal_ghs    REAL NOT NULL,
    service_fee_ghs REAL NOT NULL,
    total_ghs       REAL NOT NULL,
    created_at      TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    student_id      TEXT,                  -- random id kept in the student's browser
    preparing_at    TEXT,                  -- set by "Start preparing"
    ready_at        TEXT,                  -- set by "Mark ready"
    CHECK (status IN ('received', 'preparing', 'ready', 'collected', 'cancelled'))
);

CREATE INDEX idx_orders_vendor ON orders(vendor_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_student ON orders(student_id);

-- Order line items ----------------------------------------------------------
CREATE TABLE order_items (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id      TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id  TEXT NOT NULL REFERENCES menu_items(id),
    name          TEXT NOT NULL,           -- snapshot of item name at order time
    price_ghs     REAL NOT NULL,           -- snapshot of price at order time
    quantity      INTEGER NOT NULL,
    CHECK (quantity > 0)
);

CREATE INDEX idx_order_items_order ON order_items(order_id);

-- Note: name and price are stored on order_items so a later menu change does
-- not rewrite the history of past orders.
