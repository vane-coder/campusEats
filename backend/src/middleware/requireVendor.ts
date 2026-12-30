import type { Request, Response, NextFunction } from "express";
import { readToken } from "../auth";

// Only lets logged-in vendors through. Handlers then read res.locals.vendorId,
// which comes from the signed token and never from the request body or URL.
export function requireVendor(req: Request, res: Response, next: NextFunction) {
  const [scheme, token] = (req.headers.authorization ?? "").split(" ");
  const vendorId = scheme === "Bearer" && token ? readToken(token) : undefined;
  if (!vendorId) return res.status(401).json({ error: "Please log in as a vendor" });
  res.locals.vendorId = vendorId;
  next();
}

// For /vendors/:id/... routes: the logged-in vendor must be the one in the URL.
export function requireOwnVendor(req: Request, res: Response, next: NextFunction) {
  requireVendor(req, res, () => {
    if (res.locals.vendorId !== req.params.id) {
      return res.status(403).json({ error: "You can only manage your own menu" });
    }
    next();
  });
}
