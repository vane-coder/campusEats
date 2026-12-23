import { Router } from "express";
import { vendors, menuItems } from "../data/mock";

const router = Router();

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

// GET /api/vendors/:id/menu
router.get("/:id/menu", (req, res) => {
  const menu = menuItems.filter((m) => m.vendorId === req.params.id && !m.hidden);
  res.json(menu);
});

export default router;
