import { Router } from "express";
import { getStore, nextOrderId } from "../data/store";
import type { Order, OrderItem, OrderStatus } from "../types";

const router = Router();

const SERVICE_FEE_GHS = 2;
const STATUS_FLOW: OrderStatus[] = ["received", "preparing", "ready", "collected"];

function generatePickupCode(): string {
  return String(Math.floor(100 + Math.random() * 900)); // 3 digits
}

const wrap = (fn: (req: any, res: any) => Promise<unknown>) => (req: any, res: any, next: any) =>
  Promise.resolve(fn(req, res)).catch(next);

// GET /api/orders
router.get(
  "/",
  wrap(async (_req, res) => {
    const store = await getStore();
    res.json(await store.listOrders());
  })
);

// GET /api/orders/:id
router.get(
  "/:id",
  wrap(async (req, res) => {
    const store = await getStore();
    const order = await store.getOrder(req.params.id);
    if (!order) return res.status(404).json({ error: "Order not found" });
    res.json(order);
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

    const order: Order = {
      id: nextOrderId(),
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

    await store.createOrder(order);
    res.status(201).json(order);
  })
);

// PATCH /api/orders/:id/status  (vendor advances the order)
router.patch(
  "/:id/status",
  wrap(async (req, res) => {
    const store = await getStore();
    const { status } = req.body as { status: OrderStatus };
    if (!STATUS_FLOW.includes(status) && status !== "cancelled") {
      return res.status(400).json({ error: "Invalid status" });
    }

    const updated = await store.updateOrderStatus(req.params.id, status);
    if (!updated) return res.status(404).json({ error: "Order not found" });
    res.json(updated);
  })
);

export default router;
