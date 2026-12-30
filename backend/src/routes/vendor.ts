import { Router } from "express";
import { createToken, verifyPassword } from "../auth";
import { getStore } from "../data/store";
import { requireVendor } from "../middleware/requireVendor";
import type { DailySummary } from "../types";

// The logged-in vendor's own area: /api/vendor/...
const router = Router();

const wrap = (fn: (req: any, res: any) => Promise<unknown>) => (req: any, res: any, next: any) =>
  Promise.resolve(fn(req, res)).catch(next);

// Slows down password guessing: after 10 wrong passwords for a vendor from one
// address, that address waits up to 15 minutes. Kept in memory.
const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60 * 1000;
const failures = new Map<string, { count: number; resetAt: number }>();

// POST /api/vendor/login  { vendorId, password } → { token, vendor }
router.post(
  "/login",
  wrap(async (req, res) => {
    const { vendorId, password } = req.body ?? {};
    if (typeof vendorId !== "string" || typeof password !== "string" || !vendorId || !password) {
      return res.status(400).json({ error: "vendorId and password are required" });
    }

    const store = await getStore();
    const vendor = await store.getVendor(vendorId);
    const hash = vendor && (await store.getVendorPasswordHash(vendorId));
    if (!vendor || !hash) return res.status(401).json({ error: "Wrong canteen or password" });

    const key = `${req.ip}|${vendorId}`;
    const previous = failures.get(key);
    const recent = previous && previous.resetAt > Date.now() ? previous : undefined;
    if (recent && recent.count >= MAX_FAILURES) {
      return res.status(429).json({ error: "Too many attempts. Try again in 15 minutes." });
    }
    if (!verifyPassword(password, hash)) {
      failures.set(key, {
        count: (recent?.count ?? 0) + 1,
        resetAt: recent?.resetAt ?? Date.now() + WINDOW_MS,
      });
      return res.status(401).json({ error: "Wrong canteen or password" });
    }

    failures.delete(key);
    res.json({ token: createToken(vendor.id), vendor });
  })
);

// GET /api/vendor/me
router.get(
  "/me",
  requireVendor,
  wrap(async (_req, res) => {
    const vendor = await (await getStore()).getVendor(res.locals.vendorId);
    if (!vendor) return res.status(401).json({ error: "Please log in as a vendor" });
    res.json(vendor);
  })
);

// GET /api/vendor/summary → today's orders, sales and average prep time.
// Cancelled orders don't count. Sales leave out the CampusEats service fee.
// Prep time runs from "Start preparing" to "Mark ready".
router.get(
  "/summary",
  requireVendor,
  wrap(async (_req, res) => {
    const store = await getStore();
    // Ghana is on UTC all year, so the UTC date is also the local date.
    const date = new Date().toISOString().slice(0, 10);
    const orders = (await store.listOrders()).filter(
  (o) =>
    o.vendorId === res.locals.vendorId &&
    o.createdAt.slice(0, 10) === date &&
    o.status !== "cancelled"
);


    const prepMs = orders.flatMap((o) =>
      o.preparingAt && o.readyAt ? [Date.parse(o.readyAt) - Date.parse(o.preparingAt)] : []
    );
    const summary: DailySummary = {
      date,
      orderCount: orders.length,
      salesGhs: Math.round(orders.reduce((sum, o) => sum + o.subtotalGhs, 0) * 100) / 100,
      avgPrepMinutes: prepMs.length
        ? Math.round(prepMs.reduce((sum, ms) => sum + ms, 0) / prepMs.length / 60000)
        : null,
    };
    res.json(summary);
  })
);

export default router;
