import { Router } from "express";
import vendors from "./vendors";
import orders from "./orders";
import vendor from "./vendor";

// Combines all routers under /api.
const router = Router();

router.get("/health", (_req, res) => res.json({ ok: true }));
router.use("/vendors", vendors);
router.use("/orders", orders);
router.use("/vendor", vendor);

export default router;