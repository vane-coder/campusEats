// Thin wrapper around fetch. All network calls go through here so the base URL
// and error handling live in one place.

import type { Order, Vendor, MenuItem, OrderStatus } from "../types";

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
    if (!res.ok) {
    throw new ApiError(res.status, `API ${res.status}: ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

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
    request<Order>(`/orders`, { method: "POST", body: JSON.stringify(body) }),
  listOrders: () => request<Order[]>(`/orders`),
  getOrder: (id: string) => request<Order>(`/orders/${id}`),
  updateOrderStatus: (id: string, status: OrderStatus) =>
    request<Order>(`/orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

    cancelOrder: (id: string) =>
    request<Order>(`/orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: "cancelled" as OrderStatus }),
    }),


};
