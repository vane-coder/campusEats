import { Router } from "express";
import { vendors, menuItems } from "../data/mock";
import type { MenuCategory, MenuItem } from "../types";

const router = Router();

function isMenuCategory(value: string): value is MenuCategory {
  return value === "rice" || value === "snacks" || value === "drinks";
}

// GET /api/vendors?q=&category=
router.get("/", (req, res) => {
  const q = String(req.query.q ?? "").toLowerCase();
  const category = String(req.query.category ?? "").toLowerCase();

  let result = vendors;
  if (q) {
    result = result.filter((v) => v.name.toLowerCase().includes(q));
  }
  if (category && category !== "all") {
    // Keep vendors that have at least one item in the category.
    result = result.filter((v) =>
      menuItems.some((m) => m.vendorId === v.id && m.category === category)
    );
  }
  res.json(result);
});

// GET /api/vendors/:id  → vendor plus its (visible) menu
router.get("/:id", (req, res) => {
  const vendor = vendors.find((v) => v.id === req.params.id);
  if (!vendor) return res.status(404).json({ error: "Vendor not found" });
  const menu = menuItems.filter((m) => m.vendorId === vendor.id && !m.hidden);
  res.json({ ...vendor, menu });
});

// GET /api/vendors/:id/menu       → public menu (hidden items excluded)
// GET /api/vendors/:id/menu?all=1 → menu manager view, includes hidden items
router.get("/:id/menu", (req, res) => {
  const wantsAll = req.query.all === "1";
  if (wantsAll && !vendors.some((v) => v.id === req.params.id)) {
    return res.status(404).json({ error: "Vendor not found" });
  }
  const menu = menuItems.filter(
    (m) => m.vendorId === req.params.id && (wantsAll || !m.hidden)
  );
  res.json(menu);
});

// POST /api/vendors/:id/menu  → add a menu item
router.post("/:id/menu", (req, res) => {
  const vendor = vendors.find((v) => v.id === req.params.id);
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
  let id = baseId;
  let n = 2;
  while (menuItems.some((m) => m.id === id)) {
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

  menuItems.push(item);
  res.status(201).json(item);
});

// PATCH /api/vendors/:id/menu/:itemId  → edit a menu item (or hide/show it)
router.patch("/:id/menu/:itemId", (req, res) => {
  const vendor = vendors.find((v) => v.id === req.params.id);
  if (!vendor) return res.status(404).json({ error: "Vendor not found" });

  const item = menuItems.find((m) => m.id === req.params.itemId && m.vendorId === vendor.id);
  if (!item) return res.status(404).json({ error: "Menu item not found" });

  const { name, priceGhs, category, imageUrl, hidden } = req.body as {
    name?: string;
    priceGhs?: number;
    category?: string;
    imageUrl?: string;
    hidden?: boolean;
  };

  if (name !== undefined) {
    if (typeof name !== "string" || name.trim() === "") {
      return res.status(400).json({ error: "name must be a non-empty string" });
    }
    item.name = name.trim();
  }
  if (priceGhs !== undefined) {
    if (typeof priceGhs !== "number" || !Number.isFinite(priceGhs) || priceGhs < 0) {
      return res.status(400).json({ error: "priceGhs must be a number >= 0" });
    }
    item.priceGhs = priceGhs;
  }
  if (category !== undefined) {
    if (typeof category !== "string" || !isMenuCategory(category)) {
      return res.status(400).json({ error: "category must be rice, snacks or drinks" });
    }
    item.category = category;
  }
  if (imageUrl !== undefined) item.imageUrl = imageUrl;
  if (hidden !== undefined) item.hidden = hidden === true;

  res.json(item);
});

export default router;
