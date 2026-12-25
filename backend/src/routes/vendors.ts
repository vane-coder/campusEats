import { Router } from "express";
import { getStore } from "../data/store";
import type { MenuCategory, MenuItem } from "../types";

const router = Router();

function isMenuCategory(value: string): value is MenuCategory {
  return value === "rice" || value === "snacks" || value === "drinks";
}

const wrap = (fn: (req: any, res: any) => Promise<unknown>) => (req: any, res: any, next: any) =>
  Promise.resolve(fn(req, res)).catch(next);

// GET /api/vendors?q=&category=
router.get(
  "/",
  wrap(async (req, res) => {
    const store = await getStore();
    const result = await store.listVendors({
      q: String(req.query.q ?? ""),
      category: String(req.query.category ?? "").toLowerCase(),
    });
    res.json(result);
  })
);

// GET /api/vendors/:id  → vendor plus its (visible) menu
router.get(
  "/:id",
  wrap(async (req, res) => {
    const store = await getStore();
    const vendor = await store.getVendor(req.params.id);
    if (!vendor) return res.status(404).json({ error: "Vendor not found" });
    const menu = await store.listMenu(vendor.id, false);
    res.json({ ...vendor, menu });
  })
);

// GET /api/vendors/:id/menu       → public menu (hidden items excluded)
// GET /api/vendors/:id/menu?all=1 → menu manager view, includes hidden items
router.get(
  "/:id/menu",
  wrap(async (req, res) => {
    const store = await getStore();
    const wantsAll = req.query.all === "1";
    if (wantsAll && !(await store.getVendor(req.params.id))) {
      return res.status(404).json({ error: "Vendor not found" });
    }
    res.json(await store.listMenu(req.params.id, wantsAll));
  })
);

// POST /api/vendors/:id/menu  → add a menu item
router.post(
  "/:id/menu",
  wrap(async (req, res) => {
    const store = await getStore();
    const vendor = await store.getVendor(req.params.id);
    if (!vendor) return res.status(404).json({ error: "Vendor not found" });

    const { name, priceGhs, category, imageUrl, hidden } = req.body as {
      name?: string;
      priceGhs?: number;
      category?: string;
      imageUrl?: string;
      hidden?: boolean;
    };

    if (!name || name.trim() === "") {
      return res.status(400).json({ error: "name is required" });
    }
    if (typeof priceGhs !== "number" || !Number.isFinite(priceGhs) || priceGhs < 0) {
      return res.status(400).json({ error: "priceGhs must be a number >= 0" });
    }
    if (typeof category !== "string" || !isMenuCategory(category)) {
      return res.status(400).json({ error: "category must be rice, snacks or drinks" });
    }

    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const baseId = slug || "item";

    // ids are unique across the whole menu_items table
    let id = baseId;
    let n = 2;
    const existing = await store.listMenu(vendor.id, true);
    const used = new Set(existing.map((m) => m.id));
    while (used.has(id)) {
      id = `${baseId}-${n++}`;
    }

    const item: MenuItem = {
      id,
      vendorId: vendor.id,
      name: name.trim(),
      priceGhs,
      category,
      imageUrl,
      hidden: hidden === true,
    };

    await store.createMenuItem(item);
    res.status(201).json(item);
  })
);

// PATCH /api/vendors/:id/menu/:itemId  → edit a menu item (or hide/show it)
router.patch(
  "/:id/menu/:itemId",
  wrap(async (req, res) => {
    const store = await getStore();
    const vendor = await store.getVendor(req.params.id);
    if (!vendor) return res.status(404).json({ error: "Vendor not found" });

    const item = await store.getMenuItem(vendor.id, req.params.itemId);
    if (!item) return res.status(404).json({ error: "Menu item not found" });

    const { name, priceGhs, category, imageUrl, hidden } = req.body as {
      name?: string;
      priceGhs?: number;
      category?: string;
      imageUrl?: string;
      hidden?: boolean;
    };

    const patch: Parameters<typeof store.updateMenuItem>[2] = {};

    if (name !== undefined) {
      if (typeof name !== "string" || name.trim() === "") {
        return res.status(400).json({ error: "name must be a non-empty string" });
      }
      patch.name = name.trim();
    }
    if (priceGhs !== undefined) {
      if (typeof priceGhs !== "number" || !Number.isFinite(priceGhs) || priceGhs < 0) {
        return res.status(400).json({ error: "priceGhs must be a number >= 0" });
      }
      patch.priceGhs = priceGhs;
    }
    if (category !== undefined) {
      if (typeof category !== "string" || !isMenuCategory(category)) {
        return res.status(400).json({ error: "category must be rice, snacks or drinks" });
      }
      patch.category = category;
    }
    if (imageUrl !== undefined) patch.imageUrl = imageUrl;
    if (hidden !== undefined) patch.hidden = hidden === true;

    const updated = await store.updateMenuItem(vendor.id, req.params.itemId, patch);
    if (!updated) return res.status(404).json({ error: "Menu item not found" });
    res.json(updated);
  })
);

export default router;
