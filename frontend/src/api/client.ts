// Thin wrapper around fetch. All network calls go through here so the base URL
// and error handling live in one place.

import type { Order, OrderDetails, Vendor, MenuItem } from "../types";
import { getStudentId } from "./student";

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api";

/** A response the server refused, with its HTTP status and its own message. */
export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

export async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  if (!res.ok) {
    // The backend explains errors as { error: "..." }.
    const body = await res.json().catch(() => null);
    throw new ApiError(res.status, body?.error ?? `API ${res.status}: ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

// Tells the backend which student is asking (see student.ts).
const asStudent = () => ({ "X-Student-Id": getStudentId() });

export const api = {
  // Vendors
  listVendors: (params?: { q?: string; category?: string }) => {
    const qs = new URLSearchParams(params as Record<string, string>).toString();
    return request<Vendor[]>(`/vendors${qs ? `?${qs}` : ""}`);
  },
  getVendor: (id: string) => request<Vendor & { menu: MenuItem[] }>(`/vendors/${id}`),
  getMenu: (id: string) => request<MenuItem[]>(`/vendors/${id}/menu`),

  // Orders
  placeOrder: (body: unknown) =>
    request<Order>(`/orders`, { method: "POST", headers: asStudent(), body: JSON.stringify(body) }),
  listMyOrders: () => request<Order[]>(`/orders/mine`, { headers: asStudent() }),
  getOrder: (id: string) =>
    request<OrderDetails>(`/orders/${encodeURIComponent(id)}`, { headers: asStudent() }),
  cancelOrder: (id: string) =>
    request<Order>(`/orders/${encodeURIComponent(id)}/cancel`, { method: "POST", headers: asStudent() }),
};
