-- CampusEats database schema
-- Target: PostgreSQL 15+ (default). SQLite (local dev) works too:
-- see the notes marked SQLITE near the bottom of the file.
-- See database/README.md.

-- Drop in reverse dependency order so the script is re-runnable.
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS menu_items;
DROP TABLE IF EXISTS vendors;

-- Vendors (canteens, food courts, joints) -----------------------------------
CREATE TABLE vendors (
    id           VARCHAR(64)  PRIMARY KEY,         -- e.g. 'tech-junction'
    name         VARCHAR(120) NOT NULL,
    rating       NUMERIC(2,1) NOT NULL DEFAULT 0,  -- 0.0 .. 5.0
    is_open      BOOLEAN      NOT NULL DEFAULT TRUE,
    hours        VARCHAR(60)  NOT NULL,            -- e.g. '7am-8pm'
    queue_level  VARCHAR(10)  NOT NULL DEFAULT 'low',  -- low | medium | high
    eta_minutes  INTEGER      NOT NULL DEFAULT 10,
    image_url    VARCHAR(300),
    CONSTRAINT chk_queue CHECK (queue_level IN ('low', 'medium', 'high')),
    CONSTRAINT chk_rating CHECK (rating >= 0 AND rating <= 5)
);

-- Menu items ----------------------------------------------------------------
CREATE TABLE menu_items (
    id         VARCHAR(64)  PRIMARY KEY,           -- e.g. 'jollof-chicken'
    vendor_id  VARCHAR(64)  NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
    name       VARCHAR(120) NOT NULL,
    price_ghs  NUMERIC(8,2) NOT NULL,              -- price in Ghana Cedis
    category   VARCHAR(10)  NOT NULL,              -- rice | snacks | drinks
    image_url  VARCHAR(300),
    hidden     BOOLEAN      NOT NULL DEFAULT FALSE,
    CONSTRAINT chk_category CHECK (category IN ('rice', 'snacks', 'drinks')),
    CONSTRAINT chk_price CHECK (price_ghs >= 0)
);

CREATE INDEX idx_menu_items_vendor ON menu_items(vendor_id);

-- Orders --------------------------------------------------------------------
CREATE TABLE orders (
    id              VARCHAR(16)  PRIMARY KEY,      -- e.g. 'CE-1042'
    vendor_id       VARCHAR(64)  NOT NULL REFERENCES vendors(id),
    status          VARCHAR(12)  NOT NULL DEFAULT 'received',
    pickup_code     VARCHAR(6)   NOT NULL,         -- e.g. '472'
    pickup_time     VARCHAR(60)  NOT NULL,         -- e.g. 'ASAP (about 15 min)'
    note            TEXT,
    subtotal_ghs    NUMERIC(10,2) NOT NULL,
    service_fee_ghs NUMERIC(10,2) NOT NULL,
    total_ghs       NUMERIC(10,2) NOT NULL,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_status
        CHECK (status IN ('received', 'preparing', 'ready', 'collected', 'cancelled'))
);

CREATE INDEX idx_orders_vendor ON orders(vendor_id);
CREATE INDEX idx_orders_status ON orders(status);

-- Order line items ----------------------------------------------------------

-- PostgreSQL: SERIAL gives an auto-increment integer primary key.
-- SQLITE: replace the whole column with "id INTEGER PRIMARY KEY AUTOINCREMENT"
-- and drop the "SERIAL" variant below.
CREATE TABLE order_items (
    id            SERIAL PRIMARY KEY,
    order_id      VARCHAR(16) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id  VARCHAR(64) NOT NULL REFERENCES menu_items(id),
    name          VARCHAR(120) NOT NULL,           -- snapshot of item name at order time
    price_ghs     NUMERIC(8,2) NOT NULL,           -- snapshot of price at order time
    quantity      INTEGER      NOT NULL,
    CONSTRAINT chk_quantity CHECK (quantity > 0)
);

CREATE INDEX idx_order_items_order ON order_items(order_id);

-- Note: name and price are stored on order_items so a later menu change does
-- not rewrite the history of past orders.
