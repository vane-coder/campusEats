import type { Request, Response, NextFunction } from "express";

// 404 for unknown routes.
export function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: "Not found" });
}

// Central error handler. Keeps route handlers free of try/catch boilerplate.
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  console.error(err);
  const message = err instanceof Error ? err.message : "Internal server error";
  res.status(500).json({ error: message });
}
