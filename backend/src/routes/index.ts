import { Router } from "express";
import vendors from "./vendors";
import orders from "./orders";

// Combines all routers under /api.
const router = Router();

router.get("/health", (_req, res) => res.json({ ok: true }));
router.use("/vendors", vendors);
router.use("/orders", orders);

export default router;
