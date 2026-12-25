import { Router } from "express";
import { orders, vendors, menuItems } from "../data/mock";
import type { Order, OrderItem, OrderStatus } from "../types";

const router = Router();

const SERVICE_FEE_GHS = 2;
const STATUS_FLOW: OrderStatus[] = ["received", "preparing", "ready", "collected"];

let orderCounterSeed = 1043; // next order number after the seed order

function generatePickupCode(): string {
  return String(Math.floor(100 + Math.random() * 900)); // 3 digits
}

// GET /api/orders
router.get("/", (_req, res) => {
  res.json(orders);
});

// GET /api/orders/:id
router.get("/:id", (req, res) => {
  const order = orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found" });
  res.json(order);
});

// POST /api/orders
router.post("/", (req, res) => {
  const { vendorId, items, note, pickupTime } = req.body as {
    vendorId: string;
    items: OrderItem[];
    note?: string;
    pickupTime?: string;
  };

  if (!vendorId || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "vendorId and at least one item are required" });
  }

  const vendor = vendors.find((v) => v.id === vendorId);
  if (!vendor) return res.status(400).json({ error: "Unknown vendor" });

  // Resolve each line against the vendor's live, visible menu. The client's
  // priceGhs is ignored — it is only a display hint from the cart.
  const resolved: OrderItem[] = [];
  for (const line of items) {
    const { menuItemId, quantity } = line ?? {};
    const menuItem = menuItems.find((m) => m.id === menuItemId);

    if (!menuItem || menuItem.vendorId !== vendorId || menuItem.hidden) {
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
    id: `CE-${orderCounterSeed++}`,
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

  orders.push(order);
  res.status(201).json(order);
});

// PATCH /api/orders/:id/status  (vendor advances the order)
router.patch("/:id/status", (req, res) => {
  const order = orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found" });

  const { status } = req.body as { status: OrderStatus };
  if (!STATUS_FLOW.includes(status) && status !== "cancelled") {
    return res.status(400).json({ error: "Invalid status" });
  }
  order.status = status;
  res.json(order);
});

export default router;
