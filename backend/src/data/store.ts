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
import type { MenuCategory, MenuItem, Order, OrderItem, OrderStatus, QueueLevel, Vendor } from "../types";

export interface Store {
  /** Vendor directory, optional name search and category filter. */
  listVendors(filters: { q?: string; category?: string }): Promise<Vendor[]>;
  getVendor(id: string): Promise<Vendor | undefined>;
  getVendorPasswordHash(vendorId: string): Promise<string | undefined>;
  setVendorPasswordHash(vendorId: string, passwordHash: string): Promise<void>;


  /** Full menu for a vendor; `includeHidden` is the vendor-manager view. */
  listMenu(vendorId: string, includeHidden?: boolean): Promise<MenuItem[]>;
  /** A single menu item belonging to a vendor (regardless of hidden). */
  getMenuItem(vendorId: string, itemId: string): Promise<MenuItem | undefined>;
  createMenuItem(item: MenuItem): Promise<MenuItem>;
  updateMenuItem(vendorId: string, itemId: string, patch: MenuItemPatch): Promise<MenuItem | undefined>;

  listOrders(): Promise<Order[]>;
  getOrder(id: string): Promise<Order | undefined>;
  createOrder(order: Order): Promise<Order>;
  updateOrderStatus(id: string, status: OrderStatus): Promise<Order | undefined>;
}

export type MenuItemPatch = Partial<Pick<MenuItem, "name" | "priceGhs" | "category" | "imageUrl" | "hidden">>;

// src/data/store.ts → repo root → database/   (also works from dist/data/store.js)
const DB_PATH = resolve(__dirname, "..", "..", "..", "database");

const mode = (process.env.DATABASE_URL ?? "").trim();
const idCounter = { next: 1043 }; // next order number after the seed order

// ---------------------------------------------------------------------------
// In-memory mock store (no DATABASE_URL)
// ---------------------------------------------------------------------------
function mockStore(): Store {
  const vendors = mockVendors;
  const menuItems = mockMenuItems;
  const orders = mockOrders;

  const toVendor = (v: Vendor): Vendor => ({ ...v });
  const toItem = (m: MenuItem): MenuItem => ({ ...m });

  return {
    async listVendors({ q, category }) {
      let result = vendors.map(toVendor);
      if (q) result = result.filter((v) => v.name.toLowerCase().includes(q.toLowerCase()));
      if (category && category !== "all") {
        result = result.filter((v) => menuItems.some((m) => m.vendorId === v.id && m.category === category));
      }
      return result;
    },
    async getVendor(id) {
      const v = vendors.find((x) => x.id === id);
      return v ? toVendor(v) : undefined;
    },
        async getVendorPasswordHash(vendorId) {
      const v = vendors.find((x) => x.id === vendorId) as
        | { passwordHash?: string; password_hash?: string }
        | undefined;
      return v?.passwordHash ?? v?.password_hash;
    },
        async setVendorPasswordHash(vendorId, passwordHash) {
      const v = vendors.find((x) => x.id === vendorId) as
        | { passwordHash?: string; password_hash?: string }
        | undefined;
      if (v) {
        v.passwordHash = passwordHash;
      }
    },


    async listMenu(vendorId, includeHidden = false) {
      return menuItems.filter((m) => m.vendorId === vendorId && (includeHidden || !m.hidden)).map(toItem);
    },
    async getMenuItem(vendorId, itemId) {
      const m = menuItems.find((x) => x.vendorId === vendorId && x.id === itemId);
      return m ? toItem(m) : undefined;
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

    async listOrders() {
      return orders.map((o) => ({ ...o, items: o.items.map((i) => ({ ...i })) }));
    },
    async getOrder(id) {
      const o = orders.find((x) => x.id === id);
      return o ? { ...o, items: o.items.map((i) => ({ ...i })) } : undefined;
    },
    async createOrder(order) {
      orders.push(order);
      return order;
    },
    async updateOrderStatus(id, status) {
      const o = orders.find((x) => x.id === id);
      if (!o) return undefined;
      o.status = status;
      return { ...o };
    },
  };
}

// ---------------------------------------------------------------------------
// PostgreSQL store (pg)
// ---------------------------------------------------------------------------
async function postgresStore(): Promise<Store> {
  const { Pool } = await import("pg");
  const pool = new Pool({ connectionString: mode });

  // pg returns NUMERIC as strings and BOOLEANs as booleans; normalize in SQL.
  const vendorSql = `
    SELECT v.id, v.name, v.rating::float8 AS rating, v.is_open, v.hours, v.queue_level,
           v.eta_minutes, v.image_url
      FROM vendors v`;
  const itemSql = `
    SELECT id, vendor_id, name, price_ghs::float8 AS price_ghs, category, image_url, hidden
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
           o.total_ghs::float8 AS total_ghs, o.created_at
      FROM orders o JOIN vendors v ON v.id = o.vendor_id`;

  const store: Store = {
    async listVendors({ q, category }) {
      const where: string[] = [];
      const args: unknown[] = [];
      if (q) {
        args.push(`%${q.toLowerCase()}%`);
        where.push(`LOWER(v.name) LIKE $${args.length}`);
      }
      if (category && category !== "all") {
        args.push(category);
        where.push(`EXISTS (SELECT 1 FROM menu_items m WHERE m.vendor_id = v.id AND m.category = $${args.length})`);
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
        async getVendorPasswordHash(vendorId) {
      const res = await pool.query(
        "SELECT password_hash FROM vendors WHERE id = $1",
        [vendorId]
      );
      return res.rows[0]?.password_hash ?? undefined;
    },
        async setVendorPasswordHash(vendorId, passwordHash) {
      await pool.query(
        "UPDATE vendors SET password_hash = $1 WHERE id = $2",
        [passwordHash, vendorId]
      );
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
          RETURNING id, vendor_id, name, price_ghs::float8 AS price_ghs, category, image_url, hidden`,
        args
      );
      return res.rows[0] ? rowItem(res.rows[0]) : undefined;
    },

    async listOrders() {
      const res = await pool.query(`${ORDER_SELECT} ORDER BY o.created_at DESC, o.id DESC`);
      return rowOrders(res.rows);
    },
    async getOrder(id) {
      const res = await pool.query(`${ORDER_SELECT} WHERE o.id = $1`, [id]);
      return (await rowOrders(res.rows))[0];
    },
    async createOrder(order) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(
          `INSERT INTO orders (id, vendor_id, status, pickup_code, pickup_time, note,
                               subtotal_ghs, service_fee_ghs, total_ghs, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [order.id, order.vendorId, order.status, order.pickupCode, order.pickupTime,
           order.note ?? null, order.subtotalGhs, order.serviceFeeGhs, order.totalGhs, order.createdAt]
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
    async updateOrderStatus(id, status) {
      const res = await pool.query(`UPDATE orders SET status = $2 WHERE id = $1 RETURNING id`, [id, status]);
      if (!res.rows[0]) return undefined;
      return store.getOrder(id);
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
        where.push("LOWER(v.name) LIKE ?");
        args.push(`%${q.toLowerCase()}%`);
      }
      if (category && category !== "all") {
        where.push("EXISTS (SELECT 1 FROM menu_items m WHERE m.vendor_id = v.id AND m.category = ?)");
        args.push(category);
      }
      const sql = `SELECT v.* FROM vendors v${where.length ? ` WHERE ${where.join(" AND ")}` : ""} ORDER BY v.name`;
      return (db.prepare(sql).all(...args) as Record<string, any>[]).map(rowVendor);
    },
    async getVendor(id) {
      const r = db.prepare("SELECT * FROM vendors WHERE id = ?").get(id) as Record<string, any> | undefined;
      return r ? rowVendor(r) : undefined;
    },
        async getVendorPasswordHash(vendorId) {
      const r = db
        .prepare("SELECT password_hash FROM vendors WHERE id = ?")
        .get(vendorId) as { password_hash?: string | null } | undefined;
      return r?.password_hash ?? undefined;
    },
        async setVendorPasswordHash(vendorId, passwordHash) {
      db.prepare("UPDATE vendors SET password_hash = ? WHERE id = ?").run(
        passwordHash,
        vendorId
      );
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

    async listOrders() {
      const rows = db.prepare(`${ORDER_SELECT} ORDER BY o.created_at DESC, o.id DESC`).all() as Record<string, any>[];
      return rows.map(rowOrder);
    },
    async getOrder(id) {
      const r = db.prepare(`${ORDER_SELECT} WHERE o.id = ?`).get(id) as Record<string, any> | undefined;
      return r ? rowOrder(r) : undefined;
    },
    async createOrder(order) {
      db.exec("BEGIN");
      try {
        db.prepare(
          `INSERT INTO orders (id, vendor_id, status, pickup_code, pickup_time, note,
                               subtotal_ghs, service_fee_ghs, total_ghs, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(order.id, order.vendorId, order.status, order.pickupCode, order.pickupTime,
              order.note ?? null, order.subtotalGhs, order.serviceFeeGhs, order.totalGhs, order.createdAt);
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
    async updateOrderStatus(id, status) {
      const res = db.prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, id);
      if (res.changes === 0) return undefined;
      return store.getOrder(id);
    },
  };
  return store;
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

// The next CE-#### order id. Starts after the seed order CE-1042.
export function nextOrderId(): string {
  return `CE-${idCounter.next++}`;
}
