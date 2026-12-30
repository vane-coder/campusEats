import { Router } from "express";
import { getStore } from "../data/store";
import { requireVendor } from "../middleware/requireVendor";
import type { NewOrder, OrderItem, OrderStatus } from "../types";

const router = Router();

const SERVICE_FEE_GHS = 2;

// What a vendor may change each status to: one step forward, or cancel.
const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  received: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["collected", "cancelled"],
  collected: [],
  cancelled: [],
};

function generatePickupCode(): string {
  return String(Math.floor(100 + Math.random() * 900)); // 3 digits
}

// Students have no login: the browser keeps a random id and sends it in this
// header, so "my orders" and cancel work for the device that placed the order.
function studentIdOf(req: any): string | undefined {
  const id = req.get("X-Student-Id");
  return typeof id === "string" && /^[\w-]{16,64}$/.test(id) ? id : undefined;
}

const wrap = (fn: (req: any, res: any) => Promise<unknown>) => (req: any, res: any, next: any) =>
  Promise.resolve(fn(req, res)).catch(next);

// GET /api/orders  (vendor login) → only the logged-in vendor's orders
router.get(
  "/",
  requireVendor,
  wrap(async (_req, res) => {
    const store = await getStore();
    res.json(await store.listOrders(res.locals.vendorId));
  })
);

// GET /api/orders/mine  → the calling student's orders, newest first
router.get(
  "/mine",
  wrap(async (req, res) => {
    const studentId = studentIdOf(req);
    if (!studentId) return res.status(400).json({ error: "X-Student-Id header is required" });
    const store = await getStore();
    res.json(await store.listStudentOrders(studentId));
  })
);

// GET /api/orders/:id  → the order, plus canCancel for the calling student
router.get(
  "/:id",
  wrap(async (req, res) => {
    const store = await getStore();
    const order = await store.getOrder(req.params.id);
    if (!order) return res.status(404).json({ error: "Order not found" });
    const studentId = studentIdOf(req);
    if (studentId && (await store.ownsOrder(order.id, studentId))) {
      return res.json({ ...order, canCancel: order.status === "received" });
    }
    // Order numbers are easy to guess, so keep the private parts for the owner.
    const { pickupCode, note, ...publicOrder } = order;
    res.json({ ...publicOrder, canCancel: false });
  })
);

// POST /api/orders
router.post(
  "/",
  wrap(async (req, res) => {
    const { vendorId, items, note, pickupTime } = req.body as {
      vendorId: string;
      items: OrderItem[];
      note?: string;
      pickupTime?: string;
    };

    if (!vendorId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "vendorId and at least one item are required" });
    }

    const store = await getStore();
    const vendor = await store.getVendor(vendorId);
    if (!vendor) return res.status(400).json({ error: "Unknown vendor" });

    // Resolve each line against the vendor's live, visible menu. The client's
    // priceGhs is ignored — it is only a display hint from the cart.
    const resolved: OrderItem[] = [];
    for (const line of items) {
      const { menuItemId, quantity } = line ?? {};
      const menuItem = await store.getMenuItem(vendorId, menuItemId);

      if (!menuItem || menuItem.hidden) {
        return res.status(400).json({ error: `Unknown menu item: ${menuItemId}` });
      }
      if (!Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({ error: `Invalid quantity for ${menuItemId}` });
      }

      resolved.push({
        menuItemId,
        name: menuItem.name,
        priceGhs: menuItem.priceGhs,
        quantity,
      });
    }

    const subtotalGhs = resolved.reduce((sum, i) => sum + i.priceGhs * i.quantity, 0);
    const serviceFeeGhs = SERVICE_FEE_GHS;

    const newOrder: NewOrder = {
      vendorId,
      vendorName: vendor.name,
      items: resolved,
      subtotalGhs,
      serviceFeeGhs,
      totalGhs: subtotalGhs + serviceFeeGhs,
      status: "received",
      pickupCode: generatePickupCode(),
      pickupTime: pickupTime ?? "ASAP (about 15 min)",
      note,
      createdAt: new Date().toISOString(),
    };

    const order = await store.createOrder(newOrder, studentIdOf(req));
    res.status(201).json(order);
  })
);

// POST /api/orders/:id/cancel  (student cancels, only before preparing starts)
router.post(
  "/:id/cancel",
  wrap(async (req, res) => {
    const store = await getStore();
    const studentId = studentIdOf(req);
    if (!studentId || !(await store.ownsOrder(req.params.id, studentId))) {
      return res.status(404).json({ error: "Order not found" });
    }
    const cancelled = await store.cancelOrder(req.params.id, studentId);
    if (!cancelled) {
      return res.status(409).json({ error: "This order can no longer be cancelled" });
    }
    res.json({ ...cancelled, canCancel: false });
  })
);

// PATCH /api/orders/:id/status  (vendor login) → move one of your own orders on
router.patch(
  "/:id/status",
  requireVendor,
  wrap(async (req, res) => {
    const store = await getStore();
    const { status } = req.body as { status: OrderStatus };
    if (typeof status !== "string" || !Object.keys(NEXT_STATUSES).includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    // Another vendor's order looks the same as one that doesn't exist.
    const order = await store.getOrder(req.params.id);
    if (!order || order.vendorId !== res.locals.vendorId) {
      return res.status(404).json({ error: "Order not found" });
    }
    if (!NEXT_STATUSES[order.status].includes(status)) {
      return res.status(409).json({ error: `Order is already ${order.status}` });
    }

    const updated = await store.updateOrderStatus(order.id, status, order.status);
    if (!updated) return res.status(409).json({ error: "Order was just changed by someone else" });
    res.json(updated);
  })
);

export default router;
