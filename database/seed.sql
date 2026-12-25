-- CampusEats seed data — matches the mock-ups in the design document.
-- Run after schema.sql.

-- Vendors -------------------------------------------------------------------
-- 1/0 instead of TRUE/FALSE: SQLite has no boolean literals; PostgreSQL
-- accepts integers for BOOLEAN columns too.
INSERT INTO vendors (id, name, rating, is_open, hours, queue_level, eta_minutes) VALUES
    ('tech-junction',     'Tech Junction Canteen', 4.5, 1, '7am-8pm',    'low', 5),
    ('brunei-food-court', 'Brunei Food Court',     4.2, 1, '8am-7pm',    'low', 12),
    ('unity-hall-joint',  'Unity Hall Joint',      4.0, 0, 'closes 6pm', 'low', 10);

-- Menu items (Tech Junction) ------------------------------------------------
INSERT INTO menu_items (id, vendor_id, name, price_ghs, category) VALUES
    ('jollof-chicken', 'tech-junction', 'Jollof & Chicken', 35, 'rice'),
    ('waakye-special', 'tech-junction', 'Waakye Special',   30, 'rice'),
    ('fried-rice-egg', 'tech-junction', 'Fried Rice & Egg', 28, 'rice'),
    ('sobolo-500',     'tech-junction', 'Sobolo (500ml)',   10, 'drinks');

-- A sample order (the #CE-1042 from the tracking screen) --------------------
INSERT INTO orders
    (id, vendor_id, status, pickup_code, pickup_time, subtotal_ghs, service_fee_ghs, total_ghs)
VALUES
    ('CE-1042', 'tech-junction', 'received', '472', 'ASAP (about 15 min)', 98, 2, 100);

INSERT INTO order_items (order_id, menu_item_id, name, price_ghs, quantity) VALUES
    ('CE-1042', 'jollof-chicken', 'Jollof & Chicken', 35, 2),
    ('CE-1042', 'fried-rice-egg', 'Fried Rice & Egg', 28, 1);
