// Database access. Routes call these functions instead of touching arrays.
//
// DATABASE_URL=postgres://...     → PostgreSQL (pg pool)
// DATABASE_URL=sqlite:///path.db  → SQLite via node:sqlite (Node 22.5+, no deps)
// DATABASE_URL unset              → in-memory mock (data/mock.ts) — same API as the
//                                   two real backends, so routes don't change.

import { readFileSync } from "node:fs";
import { join, isAbsolute as pathIsAbsolute, resolve } from "node:path";

import {
  vendors as mockVendors,
  menuItems as mockMenuItems,
  orders as mockOrders,
} from "./mock";
import { demoPassword, hashPassword } from "../auth";
import type { MenuCategory, MenuItem, NewOrder, Order, OrderItem, OrderStatus, QueueLevel, Vendor } from "../types";

export interface Store {
  /**
   * Vendor directory. `q` matches the vendor name or a visible menu item's name;
   * `category` keeps vendors with a visible item in it. Together, a food match
   * must be in that category.
   */
  listVendors(filters: { q?: string; category?: string }): Promise<Vendor[]>;
  getVendor(id: string): Promise<Vendor | undefined>;
  /** Full menu for a vendor; `includeHidden` is the vendor-manager view. */
  listMenu(vendorId: string, includeHidden?: boolean): Promise<MenuItem[]>;
  /** A single menu item belonging to a vendor (regardless of hidden). */
  getMenuItem(vendorId: string, itemId: string): Promise<MenuItem | undefined>;
  /** Item ids are unique across all vendors, so check this before creating one. */
  menuItemIdExists(itemId: string): Promise<boolean>;
  createMenuItem(item: MenuItem): Promise<MenuItem>;
  updateMenuItem(vendorId: string, itemId: string, patch: MenuItemPatch): Promise<MenuItem | undefined>;

  /** Every order, or only one vendor's when `vendorId` is given. */
  listOrders(vendorId?: string): Promise<Order[]>;
  getOrder(id: string): Promise<Order | undefined>;
  /** Orders placed with this student id, newest first. */
  listStudentOrders(studentId: string): Promise<Order[]>;
  ownsOrder(id: string, studentId: string): Promise<boolean>;
  /**
   * Saves the order and gives it the next free CE-#### id.
   * `studentId` is stored but never returned on an Order: it works like a password.
   */
  createOrder(order: NewOrder, studentId?: string): Promise<Order>;
  /** Cancels only if the student owns the order and it is still "received". */
  cancelOrder(id: string, studentId: string): Promise<Order | undefined>;
  /**
   * Sets the status and records when preparing started / the order became ready.
   * With `expected`, only updates if the order still has that status, so two
   * people acting at once can't overwrite each other; undefined if it didn't.
   */
  updateOrderStatus(id: string, status: OrderStatus, expected?: OrderStatus): Promise<Order | undefined>;

  /** Vendor login. The hash is made by hashPassword() in auth.ts. */
  getVendorPasswordHash(vendorId: string): Promise<string | undefined>;
  setVendorPasswordHash(vendorId: string, hash: string): Promise<void>;
}

export type MenuItemPatch = Partial<Pick<MenuItem, "name" | "priceGhs" | "category" | "imageUrl" | "hidden">>;

// src/data/store.ts → repo root → database/   (also works from dist/data/store.js)
const DB_PATH = resolve(__dirname, "..", "..", "..", "database");

const mode = (process.env.DATABASE_URL ?? "").trim();

// Order numbers continue from the highest one already stored, so they survive a
// restart. With no orders at all, the first one is CE-1043.
const LAST_ORDER_NUMBER = 1042;
const orderId = (n: number) => `CE-${n}`;

// The order column that records when an order reached a status, if there is one.
const STATUS_TIME_COLUMN: Partial<Record<OrderStatus, "preparing_at" | "ready_at">> = {
  preparing: "preparing_at",
  ready: "ready_at",
};

// ---------------------------------------------------------------------------
// In-memory mock store (no DATABASE_URL)
// ---------------------------------------------------------------------------
function mockStore(): Store {
  const vendors = mockVendors;
  const menuItems = mockMenuItems;
  const orders = mockOrders;
  const orderOwners = new Map<string, string>(); // order id → student id
  const passwordHashes = new Map<string, string>();
  const demo = demoPassword();
  if (demo) for (const v of vendors) passwordHashes.set(v.id, hashPassword(demo));

  const toVendor = (v: Vendor): Vendor => ({ ...v });
  const toItem = (m: MenuItem): MenuItem => ({ ...m });

  return {
    async listVendors({ q, category }) {
      const text = (q ?? "").toLowerCase();
      const anyCategory = !category || category === "all";
      return vendors
        .filter((v) => {
          const items = menuItems.filter(
            (m) => m.vendorId === v.id && !m.hidden && (anyCategory || m.category === category)
          );
          if (!anyCategory && items.length === 0) return false;
          return v.name.toLowerCase().includes(text) || items.some((m) => m.name.toLowerCase().includes(text));
        })
        .map(toVendor);
    },
    async getVendor(id) {
      const v = vendors.find((x) => x.id === id);
      return v ? toVendor(v) : undefined;
    },
    async listMenu(vendorId, includeHidden = false) {
      return menuItems.filter((m) => m.vendorId === vendorId && (includeHidden || !m.hidden)).map(toItem);
    },
    async getMenuItem(vendorId, itemId) {
      const m = menuItems.find((x) => x.vendorId === vendorId && x.id === itemId);
      return m ? toItem(m) : undefined;
    },
    async menuItemIdExists(itemId) {
      return menuItems.some((m) => m.id === itemId);
    },
    async createMenuItem(item) {
      menuItems.push({ ...item });
      return toItem(item);
    },
    async updateMenuItem(vendorId, itemId, patch) {
      const m = menuItems.find((x) => x.vendorId === vendorId && x.id === itemId);
      if (!m) return undefined;
      Object.assign(m, patch);
      return toItem(m);
    },

    async listOrders(vendorId) {
      return orders.filter((o) => !vendorId || o.vendorId === vendorId).map((o) => ({ ...o, items: o.items.map((i) => ({ ...i })) }));
    },
    async getOrder(id) {
      const o = orders.find((x) => x.id === id);
      return o ? { ...o, items: o.items.map((i) => ({ ...i })) } : undefined;
    },
    async listStudentOrders(studentId) {
      return orders
        .filter((o) => orderOwners.get(o.id) === studentId)
        .map((o) => ({ ...o, items: o.items.map((i) => ({ ...i })) }))
        .reverse();
    },
    async ownsOrder(id, studentId) {
      return orderOwners.get(id) === studentId;
    },
    async createOrder(newOrder, studentId) {
      const last = Math.max(LAST_ORDER_NUMBER, ...orders.map((o) => Number(o.id.replace("CE-", ""))));
      const order: Order = { id: orderId(last + 1), ...newOrder };
      orders.push(order);
      if (studentId) orderOwners.set(order.id, studentId);
      return order;
    },
    async cancelOrder(id, studentId) {
      const o = orders.find((x) => x.id === id);
      if (!o || orderOwners.get(id) !== studentId || o.status !== "received") return undefined;
      o.status = "cancelled";
      return { ...o };
    },
    async updateOrderStatus(id, status, expected) {
      const o = orders.find((x) => x.id === id);
      if (!o || (expected && o.status !== expected)) return undefined;
      o.status = status;
      if (status === "preparing") o.preparingAt = new Date().toISOString();
      if (status === "ready") o.readyAt = new Date().toISOString();
      return { ...o };
    },

    async getVendorPasswordHash(vendorId) {
      return passwordHashes.get(vendorId);
    },
    async setVendorPasswordHash(vendorId, hash) {
      passwordHashes.set(vendorId, hash);
    },
  };
}

// ---------------------------------------------------------------------------
// PostgreSQL store (pg)
// ---------------------------------------------------------------------------
async function postgresStore(): Promise<Store> {
  const { Pool } = await import("pg");
  const pool = new Pool({ connectionString: mode });
  // Databases created before these columns existed.
  await pool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS student_id VARCHAR(64)");
  await pool.query("ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS unconfirmed BOOLEAN NOT NULL DEFAULT FALSE");

  // pg returns NUMERIC as strings and BOOLEANs as booleans; normalize in SQL.
  const vendorSql = `
    SELECT v.id, v.name, v.rating::float8 AS rating, v.is_open, v.hours, v.queue_level,
           v.eta_minutes, v.image_url
      FROM vendors v`;
  const itemSql = `
    SELECT id, vendor_id, name, price_ghs::float8 AS price_ghs, category, image_url, hidden, unconfirmed
      FROM menu_items`;

  const rowVendor = (r: Record<string, any>): Vendor => ({
    id: r.id,
    name: r.name,
    rating: Number(r.rating),
    isOpen: Boolean(r.is_open),
    hours: r.hours,
    queueLevel: r.queue_level as QueueLevel,
    etaMinutes: Number(r.eta_minutes),
    imageUrl: r.image_url ?? undefined,
  });
  const rowItem = (r: Record<string, any>): MenuItem => ({
    id: r.id,
    vendorId: r.vendor_id,
    name: r.name,
    priceGhs: Number(r.price_ghs),
    category: r.category as MenuCategory,
    imageUrl: r.image_url ?? undefined,
    hidden: Boolean(r.hidden),
    unconfirmed: Boolean(r.unconfirmed),
  });

  function rowOrder(r: Record<string, any>, items: OrderItem[]): Order {
    return {
      id: r.id,
      vendorId: r.vendor_id,
      vendorName: r.vendor_name,
      items,
      subtotalGhs: Number(r.subtotal_ghs),
      serviceFeeGhs: Number(r.service_fee_ghs),
      totalGhs: Number(r.total_ghs),
      status: r.status as OrderStatus,
      pickupCode: r.pickup_code,
      pickupTime: r.pickup_time,
      note: r.note ?? undefined,
      createdAt: new Date(r.created_at).toISOString(),
      preparingAt: r.preparing_at ? new Date(r.preparing_at).toISOString() : undefined,
      readyAt: r.ready_at ? new Date(r.ready_at).toISOString() : undefined,
    };
  }

  async function rowOrders(rows: Record<string, any>[]): Promise<Order[]> {
    if (rows.length === 0) return [];
    const ids = rows.map((r) => r.id);
    const itemsRes = await pool.query(
      `SELECT order_id, menu_item_id, name, price_ghs::float8 AS price_ghs, quantity
         FROM order_items WHERE order_id = ANY($1::text[]) ORDER BY id`,
      [ids]
    );
    const byOrder = new Map<string, OrderItem[]>();
    for (const it of itemsRes.rows) {
      const list = byOrder.get(it.order_id) ?? [];
      list.push({
        menuItemId: it.menu_item_id,
        name: it.name,
        priceGhs: Number(it.price_ghs),
        quantity: Number(it.quantity),
      });
      byOrder.set(it.order_id, list);
    }
    return rows.map((r) => rowOrder(r, byOrder.get(r.id) ?? []));
  }

  const ORDER_SELECT = `
    SELECT o.id, o.vendor_id, v.name AS vendor_name, o.status, o.pickup_code, o.pickup_time,
           o.note, o.subtotal_ghs::float8 AS subtotal_ghs, o.service_fee_ghs::float8 AS service_fee_ghs,
           o.total_ghs::float8 AS total_ghs, o.created_at, o.preparing_at, o.ready_at
      FROM orders o JOIN vendors v ON v.id = o.vendor_id`;

  const store: Store = {
    async listVendors({ q, category }) {
      const where: string[] = [];
      const args: unknown[] = [];
      if (q) {
        args.push(`%${q.toLowerCase()}%`);
        const text = `$${args.length}`;
        let itemMatch = `m.vendor_id = v.id AND m.hidden = FALSE AND LOWER(m.name) LIKE ${text}`;
        if (category && category !== "all") {
          args.push(category);
          itemMatch += ` AND m.category = $${args.length}`;
        }
        where.push(`(LOWER(v.name) LIKE ${text} OR EXISTS (SELECT 1 FROM menu_items m WHERE ${itemMatch}))`);
      }
      if (category && category !== "all") {
        args.push(category);
        where.push(
          `EXISTS (SELECT 1 FROM menu_items m WHERE m.vendor_id = v.id AND m.hidden = FALSE AND m.category = $${args.length})`
        );
      }
      const res = await pool.query(
        `${vendorSql}${where.length ? ` WHERE ${where.join(" AND ")}` : ""} ORDER BY v.name`,
        args
      );
      return res.rows.map(rowVendor);
    },
    async getVendor(id) {
      const res = await pool.query(`${vendorSql} WHERE v.id = $1`, [id]);
      return res.rows[0] ? rowVendor(res.rows[0]) : undefined;
    },
    async listMenu(vendorId, includeHidden = false) {
      const res = await pool.query(
        `${itemSql} WHERE vendor_id = $1${includeHidden ? "" : " AND hidden = FALSE"} ORDER BY id`,
        [vendorId]
      );
      return res.rows.map(rowItem);
    },
    async getMenuItem(vendorId, itemId) {
      const res = await pool.query(`${itemSql} WHERE vendor_id = $1 AND id = $2`, [vendorId, itemId]);
      return res.rows[0] ? rowItem(res.rows[0]) : undefined;
    },
    async menuItemIdExists(itemId) {
      const res = await pool.query("SELECT 1 FROM menu_items WHERE id = $1", [itemId]);
      return res.rows.length > 0;
    },
    async createMenuItem(item) {
      await pool.query(
        `INSERT INTO menu_items (id, vendor_id, name, price_ghs, category, image_url, hidden)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [item.id, item.vendorId, item.name, item.priceGhs, item.category, item.imageUrl ?? null, item.hidden ?? false]
      );
      return item;
    },
    async updateMenuItem(vendorId, itemId, patch) {
      const fields: string[] = [];
      const args: unknown[] = [];
      const set = (col: string, val: unknown) => {
        args.push(val);
        fields.push(`${col} = $${args.length}`);
      };
      if (patch.name !== undefined) set("name", patch.name);
      if (patch.priceGhs !== undefined) set("price_ghs", patch.priceGhs);
      if (patch.category !== undefined) set("category", patch.category);
      if (patch.imageUrl !== undefined) set("image_url", patch.imageUrl);
      if (patch.hidden !== undefined) set("hidden", patch.hidden);
      if (fields.length === 0) return store.getMenuItem(vendorId, itemId);

      args.push(vendorId, itemId);
      const res = await pool.query(
        `UPDATE menu_items SET ${fields.join(", ")}
          WHERE vendor_id = $${args.length - 1} AND id = $${args.length}
          RETURNING id, vendor_id, name, price_ghs::float8 AS price_ghs, category, image_url, hidden, unconfirmed`,
        args
      );
      return res.rows[0] ? rowItem(res.rows[0]) : undefined;
    },

    async listOrders(vendorId) {
      const res = await pool.query(
        `${ORDER_SELECT}${vendorId ? " WHERE o.vendor_id = $1" : ""} ORDER BY o.created_at DESC, o.id DESC`,
        vendorId ? [vendorId] : []
      );
      return rowOrders(res.rows);
    },
    async getOrder(id) {
      const res = await pool.query(`${ORDER_SELECT} WHERE o.id = $1`, [id]);
      return (await rowOrders(res.rows))[0];
    },
    async listStudentOrders(studentId) {
      const res = await pool.query(`${ORDER_SELECT} WHERE o.student_id = $1 ORDER BY o.created_at DESC, o.id DESC`, [
        studentId,
      ]);
      return rowOrders(res.rows);
    },
    async ownsOrder(id, studentId) {
      const res = await pool.query("SELECT 1 FROM orders WHERE id = $1 AND student_id = $2", [id, studentId]);
      return res.rows.length > 0;
    },
    async createOrder(newOrder, studentId) {
      const client = await pool.connect();
      let order: Order;
      try {
        await client.query("BEGIN");
        // Held until COMMIT, so two orders at once can't pick the same number.
        await client.query("SELECT pg_advisory_xact_lock(hashtext('campuseats.order_id'))");
        const last = await client.query(
          `SELECT COALESCE(MAX(SUBSTRING(id FROM '^CE-([0-9]+)$')::int), $1::int) AS n FROM orders`,
          [LAST_ORDER_NUMBER]
        );
        order = { id: orderId(Number(last.rows[0].n) + 1), ...newOrder };
        await client.query(
          `INSERT INTO orders (id, vendor_id, status, pickup_code, pickup_time, note,
                               subtotal_ghs, service_fee_ghs, total_ghs, created_at, student_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
          [order.id, order.vendorId, order.status, order.pickupCode, order.pickupTime,
           order.note ?? null, order.subtotalGhs, order.serviceFeeGhs, order.totalGhs, order.createdAt,
           studentId ?? null]
        );
        for (const it of order.items) {
          await client.query(
            `INSERT INTO order_items (order_id, menu_item_id, name, price_ghs, quantity)
             VALUES ($1, $2, $3, $4, $5)`,
            [order.id, it.menuItemId, it.name, it.priceGhs, it.quantity]
          );
        }
        await client.query("COMMIT");
      } catch (e) {
        await client.query("ROLLBACK");
        throw e;
      } finally {
        client.release();
      }
      return order;
    },
    async cancelOrder(id, studentId) {
      const res = await pool.query(
        `UPDATE orders SET status = 'cancelled'
          WHERE id = $1 AND student_id = $2 AND status = 'received' RETURNING id`,
        [id, studentId]
      );
      return res.rows[0] ? store.getOrder(id) : undefined;
    },
    async updateOrderStatus(id, status, expected) {
      const args: unknown[] = [id, status];
      const timeColumn = STATUS_TIME_COLUMN[status];
      if (timeColumn) args.push(new Date().toISOString());
      const setTime = timeColumn ? `, ${timeColumn} = $${args.length}` : "";
      if (expected) args.push(expected);
      const onlyIf = expected ? ` AND status = $${args.length}` : "";
      const res = await pool.query(
        `UPDATE orders SET status = $2${setTime} WHERE id = $1${onlyIf} RETURNING id`,
        args
      );
      if (!res.rows[0]) return undefined;
      return store.getOrder(id);
    },

    async getVendorPasswordHash(vendorId) {
      const res = await pool.query("SELECT password_hash FROM vendor_accounts WHERE vendor_id = $1", [vendorId]);
      return res.rows[0]?.password_hash;
    },
    async setVendorPasswordHash(vendorId, hash) {
      await pool.query(
        `INSERT INTO vendor_accounts (vendor_id, password_hash) VALUES ($1, $2)
         ON CONFLICT (vendor_id) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
        [vendorId, hash]
      );
    },
  };
  return store;
}

// ---------------------------------------------------------------------------
// SQLite store (node:sqlite — Node 22.5+, zero dependencies)
// ---------------------------------------------------------------------------
type SqliteDb = {
  exec(sql: string): void;
  prepare(sql: string): {
    get(...args: unknown[]): unknown;
    all(...args: unknown[]): unknown[];
    run(...args: unknown[]): { changes: number };
  };
};

function sqliteStore(): Store {
  // Node built-in sqlite (Node 22.5+). Loaded dynamically so older Node only
  // fails when SQLite is actually selected.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const sqlite = require("node:sqlite") as { DatabaseSync: new (path: string) => SqliteDb };
  const db = new sqlite.DatabaseSync(resolveSqlitePath());
  db.exec("PRAGMA foreign_keys = ON");

  const exists = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='vendors'").get();
  if (!exists) {
    db.exec(readFileSync(join(DB_PATH, "schema.sqlite.sql"), "utf8"));
    db.exec(readFileSync(join(DB_PATH, "seed.sql"), "utf8"));
  }
  // Databases created before these columns existed.
  const orderColumns = db.prepare("PRAGMA table_info(orders)").all() as { name: string }[];
  if (!orderColumns.some((c) => c.name === "student_id")) {
    db.exec("ALTER TABLE orders ADD COLUMN student_id TEXT");
  }
  const itemColumns = db.prepare("PRAGMA table_info(menu_items)").all() as { name: string }[];
  if (!itemColumns.some((c) => c.name === "unconfirmed")) {
    db.exec("ALTER TABLE menu_items ADD COLUMN unconfirmed INTEGER NOT NULL DEFAULT 0");
  }
  addVendorDashboardTables(db);

  const rowVendor = (r: Record<string, any>): Vendor => ({
    id: r.id,
    name: r.name,
    rating: Number(r.rating),
    isOpen: Boolean(r.is_open),
    hours: r.hours,
    queueLevel: r.queue_level as QueueLevel,
    etaMinutes: Number(r.eta_minutes),
    imageUrl: r.image_url ?? undefined,
  });
  const rowItem = (r: Record<string, any>): MenuItem => ({
    id: r.id,
    vendorId: r.vendor_id,
    name: r.name,
    priceGhs: Number(r.price_ghs),
    category: r.category as MenuCategory,
    imageUrl: r.image_url ?? undefined,
    hidden: Boolean(r.hidden),
    unconfirmed: Boolean(r.unconfirmed),
  });

  function rowOrder(r: Record<string, any>): Order {
    const items = db
      .prepare("SELECT menu_item_id, name, price_ghs, quantity FROM order_items WHERE order_id = ? ORDER BY id")
      .all(r.id) as Record<string, any>[];
    return {
      id: r.id,
      vendorId: r.vendor_id,
      vendorName: r.vendor_name,
      items: items.map((it) => ({
        menuItemId: it.menu_item_id,
        name: it.name,
        priceGhs: Number(it.price_ghs),
        quantity: Number(it.quantity),
      })),
      subtotalGhs: Number(r.subtotal_ghs),
      serviceFeeGhs: Number(r.service_fee_ghs),
      totalGhs: Number(r.total_ghs),
      status: r.status as OrderStatus,
      pickupCode: r.pickup_code,
      pickupTime: r.pickup_time,
      note: r.note ?? undefined,
      createdAt: String(r.created_at),
      preparingAt: r.preparing_at ?? undefined,
      readyAt: r.ready_at ?? undefined,
    };
  }

  const ORDER_SELECT = `
    SELECT o.*, v.name AS vendor_name
      FROM orders o JOIN vendors v ON v.id = o.vendor_id`;

  const store: Store = {
    async listVendors({ q, category }) {
      const where: string[] = [];
      const args: unknown[] = [];
      if (q) {
        const text = `%${q.toLowerCase()}%`;
        let itemMatch = "m.vendor_id = v.id AND m.hidden = 0 AND LOWER(m.name) LIKE ?";
        args.push(text, text);
        if (category && category !== "all") {
          itemMatch += " AND m.category = ?";
          args.push(category);
        }
        where.push(`(LOWER(v.name) LIKE ? OR EXISTS (SELECT 1 FROM menu_items m WHERE ${itemMatch}))`);
      }
      if (category && category !== "all") {
        where.push("EXISTS (SELECT 1 FROM menu_items m WHERE m.vendor_id = v.id AND m.hidden = 0 AND m.category = ?)");
        args.push(category);
      }
      const sql = `SELECT v.* FROM vendors v${where.length ? ` WHERE ${where.join(" AND ")}` : ""} ORDER BY v.name`;
      return (db.prepare(sql).all(...args) as Record<string, any>[]).map(rowVendor);
    },
    async getVendor(id) {
      const r = db.prepare("SELECT * FROM vendors WHERE id = ?").get(id) as Record<string, any> | undefined;
      return r ? rowVendor(r) : undefined;
    },
    async listMenu(vendorId, includeHidden = false) {
      const sql = `SELECT * FROM menu_items WHERE vendor_id = ?${includeHidden ? "" : " AND hidden = 0"} ORDER BY id`;
      return (db.prepare(sql).all(vendorId) as Record<string, any>[]).map(rowItem);
    },
    async getMenuItem(vendorId, itemId) {
      const r = db.prepare("SELECT * FROM menu_items WHERE vendor_id = ? AND id = ?").get(vendorId, itemId) as
        | Record<string, any>
        | undefined;
      return r ? rowItem(r) : undefined;
    },
    async menuItemIdExists(itemId) {
      return db.prepare("SELECT 1 FROM menu_items WHERE id = ?").get(itemId) !== undefined;
    },
    async createMenuItem(item) {
      db.prepare(
        `INSERT INTO menu_items (id, vendor_id, name, price_ghs, category, image_url, hidden)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(item.id, item.vendorId, item.name, item.priceGhs, item.category, item.imageUrl ?? null, item.hidden ? 1 : 0);
      return item;
    },
    async updateMenuItem(vendorId, itemId, patch) {
      const fields: string[] = [];
      const args: unknown[] = [];
      const set = (col: string, val: unknown) => {
        fields.push(`${col} = ?`);
        args.push(val);
      };
      if (patch.name !== undefined) set("name", patch.name);
      if (patch.priceGhs !== undefined) set("price_ghs", patch.priceGhs);
      if (patch.category !== undefined) set("category", patch.category);
      if (patch.imageUrl !== undefined) set("image_url", patch.imageUrl);
      if (patch.hidden !== undefined) set("hidden", patch.hidden ? 1 : 0);
      if (fields.length === 0) return store.getMenuItem(vendorId, itemId);

      args.push(vendorId, itemId);
      db.prepare(`UPDATE menu_items SET ${fields.join(", ")} WHERE vendor_id = ? AND id = ?`).run(...args);
      return store.getMenuItem(vendorId, itemId);
    },

    async listOrders(vendorId) {
      const sql = `${ORDER_SELECT}${vendorId ? " WHERE o.vendor_id = ?" : ""} ORDER BY o.created_at DESC, o.id DESC`;
      const rows = db.prepare(sql).all(...(vendorId ? [vendorId] : [])) as Record<string, any>[];
      return rows.map(rowOrder);
    },
    async getOrder(id) {
      const r = db.prepare(`${ORDER_SELECT} WHERE o.id = ?`).get(id) as Record<string, any> | undefined;
      return r ? rowOrder(r) : undefined;
    },
    async listStudentOrders(studentId) {
      const rows = db
        .prepare(`${ORDER_SELECT} WHERE o.student_id = ? ORDER BY o.created_at DESC, o.id DESC`)
        .all(studentId) as Record<string, any>[];
      return rows.map(rowOrder);
    },
    async ownsOrder(id, studentId) {
      return db.prepare("SELECT 1 FROM orders WHERE id = ? AND student_id = ?").get(id, studentId) !== undefined;
    },
    async createOrder(newOrder, studentId) {
      let order: Order;
      // IMMEDIATE takes the write lock before the number is read.
      db.exec("BEGIN IMMEDIATE");
      try {
        const last = db
          .prepare("SELECT COALESCE(MAX(CAST(SUBSTR(id, 4) AS INTEGER)), ?) AS n FROM orders WHERE id LIKE 'CE-%'")
          .get(LAST_ORDER_NUMBER) as { n: number };
        order = { id: orderId(last.n + 1), ...newOrder };
        db.prepare(
          `INSERT INTO orders (id, vendor_id, status, pickup_code, pickup_time, note,
                               subtotal_ghs, service_fee_ghs, total_ghs, created_at, student_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(order.id, order.vendorId, order.status, order.pickupCode, order.pickupTime,
              order.note ?? null, order.subtotalGhs, order.serviceFeeGhs, order.totalGhs, order.createdAt,
              studentId ?? null);
        for (const it of order.items) {
          db.prepare(
            `INSERT INTO order_items (order_id, menu_item_id, name, price_ghs, quantity)
             VALUES (?, ?, ?, ?, ?)`
          ).run(order.id, it.menuItemId, it.name, it.priceGhs, it.quantity);
        }
        db.exec("COMMIT");
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
      return order;
    },
    async cancelOrder(id, studentId) {
      const res = db
        .prepare("UPDATE orders SET status = 'cancelled' WHERE id = ? AND student_id = ? AND status = 'received'")
        .run(id, studentId);
      return res.changes === 0 ? undefined : store.getOrder(id);
    },
    async updateOrderStatus(id, status, expected) {
      const timeColumn = STATUS_TIME_COLUMN[status];
      const res = db
        .prepare(
          `UPDATE orders SET status = ?${timeColumn ? `, ${timeColumn} = ?` : ""}
            WHERE id = ?${expected ? " AND status = ?" : ""}`
        )
        .run(status, ...(timeColumn ? [new Date().toISOString()] : []), id, ...(expected ? [expected] : []));
      if (res.changes === 0) return undefined;
      return store.getOrder(id);
    },

    async getVendorPasswordHash(vendorId) {
      const r = db.prepare("SELECT password_hash FROM vendor_accounts WHERE vendor_id = ?").get(vendorId) as
        | Record<string, any>
        | undefined;
      return r?.password_hash;
    },
    async setVendorPasswordHash(vendorId, hash) {
      db.prepare(
        `INSERT INTO vendor_accounts (vendor_id, password_hash) VALUES (?, ?)
         ON CONFLICT (vendor_id) DO UPDATE SET password_hash = excluded.password_hash`
      ).run(vendorId, hash);
    },
  };
  return store;
}

// Brings a SQLite file made before vendor login up to date, and gives vendors
// without an account the demo password (never in production unless configured).
function addVendorDashboardTables(db: SqliteDb): void {
  const columns = (db.prepare("PRAGMA table_info(orders)").all() as { name: string }[]).map((c) => c.name);
  for (const column of ["preparing_at", "ready_at"]) {
    if (!columns.includes(column)) db.exec(`ALTER TABLE orders ADD COLUMN ${column} TEXT`);
  }
  db.exec(`CREATE TABLE IF NOT EXISTS vendor_accounts (
    vendor_id     TEXT PRIMARY KEY REFERENCES vendors(id) ON DELETE CASCADE,
    password_hash TEXT NOT NULL
  )`);

  const demo = demoPassword();
  if (!demo) return;
  const missing = db
    .prepare("SELECT id FROM vendors WHERE id NOT IN (SELECT vendor_id FROM vendor_accounts)")
    .all() as { id: string }[];
  for (const { id } of missing) {
    db.prepare("INSERT INTO vendor_accounts (vendor_id, password_hash) VALUES (?, ?)").run(id, hashPassword(demo));
  }
}

// sqlite:./file.db, sqlite:/abs/file.db, sqlite://:memory:, sqlite::memory:
// The old sqlite:/// triple-slash form is NOT used: on Windows it would read as
// an absolute path "C:/..." only by accident, and on POSIX as "/file.db".
function resolveSqlitePath(): string {
  let raw = mode.replace(/^sqlite:/i, "");
  // sqlite://:memory: → strip the leading slashes in front of ':memory:'
  if (/^\/+:memory:$/.test(raw)) raw = ":memory:";
  else raw = raw.replace(/^\/\//, "");
  if (raw === "" || raw === ":memory:") return ":memory:";
  if (pathIsAbsolute(raw)) return raw;
  return resolve(process.cwd(), raw);
}

// ---------------------------------------------------------------------------
// Picks the store from DATABASE_URL.
// ---------------------------------------------------------------------------
export function hasDatabase(): boolean {
  return mode.length > 0;
}

let storePromise: Promise<Store> | null = null;

export function getStore(): Promise<Store> {
  if (!storePromise) {
    storePromise = mode
      ? mode.toLowerCase().startsWith("sqlite:")
        ? Promise.resolve(sqliteStore())
        : postgresStore()
      : Promise.resolve(mockStore());
  }
  return storePromise;
}

export function isMockStore(): boolean {
  return !mode;
}
