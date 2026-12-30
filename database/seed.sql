-- CampusEats seed data — matches the mock-ups in the design document.
-- Run after schema.sql.

-- Vendors -------------------------------------------------------------------
-- TRUE/FALSE, not 1/0: PostgreSQL rejects integers for BOOLEAN columns, and
-- SQLite (3.23+) reads TRUE/FALSE as 1/0.
INSERT INTO vendors (id, name, rating, is_open, hours, queue_level, eta_minutes) VALUES
    ('tech-junction',     'Tech Junction Canteen', 4.5, TRUE,  '7am-8pm',    'low', 5),
    ('brunei-food-court', 'Brunei Food Court',     4.2, TRUE,  '8am-7pm',    'low', 12),
    ('unity-hall-joint',  'Unity Hall Joint',      4.0, FALSE, 'closes 6pm', 'low', 10);

-- Menu items (Tech Junction) ------------------------------------------------
INSERT INTO menu_items (id, vendor_id, name, price_ghs, category) VALUES
    ('jollof-chicken', 'tech-junction', 'Jollof & Chicken', 35, 'rice'),
    ('waakye-special', 'tech-junction', 'Waakye Special',   30, 'rice'),
    ('fried-rice-egg', 'tech-junction', 'Fried Rice & Egg', 28, 'rice'),
    ('sobolo-500',     'tech-junction', 'Sobolo (500ml)',   10, 'drinks');

-- Menu items (Brunei Food Court, Unity Hall Joint) --------------------------
-- UNCONFIRMED: sample menus from the demo page, not checked with the real
-- vendors. Set unconfirmed to FALSE once an item's name and price are confirmed.
INSERT INTO menu_items (id, vendor_id, name, price_ghs, category, unconfirmed) VALUES
    ('banku-tilapia',  'brunei-food-court', 'Banku & Tilapia',   45, 'rice',   TRUE),
    ('kenkey-fish',    'brunei-food-court', 'Kenkey & Fish',     30, 'rice',   TRUE),
    ('chicken-kebab',  'brunei-food-court', 'Chicken Kebab',     15, 'snacks', TRUE),
    ('bofrot-5',       'brunei-food-court', 'Bofrot (5 pieces)', 10, 'snacks', TRUE),
    ('bottled-water',  'brunei-food-court', 'Bottled Water',      3, 'drinks', TRUE),
    ('egg-sandwich',   'unity-hall-joint',  'Egg Sandwich',      15, 'snacks', TRUE),
    ('rice-stew',      'unity-hall-joint',  'Rice & Stew',       25, 'rice',   TRUE),
    ('chocolate-milk', 'unity-hall-joint',  'Chocolate Milk',    12, 'drinks', TRUE),
    ('fruit-salad',    'unity-hall-joint',  'Fruit Salad',       14, 'snacks', TRUE);

-- A sample order (the #CE-1042 from the tracking screen) --------------------
INSERT INTO orders
    (id, vendor_id, status, pickup_code, pickup_time, subtotal_ghs, service_fee_ghs, total_ghs)
VALUES
    ('CE-1042', 'tech-junction', 'received', '472', 'ASAP (about 15 min)', 98, 2, 100);

INSERT INTO order_items (order_id, menu_item_id, name, price_ghs, quantity) VALUES
    ('CE-1042', 'jollof-chicken', 'Jollof & Chicken', 35, 2),
    ('CE-1042', 'fried-rice-egg', 'Fried Rice & Egg', 28, 1);
