// Calls that need a vendor login. The session token is kept in localStorage so
// a tablet at the counter stays logged in; the server ends it after 12 hours.

import type { DailySummary, MenuItem, Order, OrderStatus, Vendor } from "../types";
import { request } from "./client";

const TOKEN_KEY = "campuseats.vendorToken";

export type MenuItemInput = Pick<MenuItem, "name" | "priceGhs" | "category">;

function send<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  return request<T>(path, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem(TOKEN_KEY) ?? ""}`,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export const vendorApi = {
  hasSession: () => localStorage.getItem(TOKEN_KEY) !== null,
  logOut: () => localStorage.removeItem(TOKEN_KEY),
  logIn: async (vendorId: string, password: string): Promise<Vendor> => {
    const session = await send<{ token: string; vendor: Vendor }>("/vendor/login", "POST", { vendorId, password });
    localStorage.setItem(TOKEN_KEY, session.token);
    return session.vendor;
  },
  me: () => send<Vendor>("/vendor/me"),

  listOrders: () => send<Order[]>("/orders"),
  updateOrderStatus: (id: string, status: OrderStatus) =>
    send<Order>(`/orders/${id}/status`, "PATCH", { status }),
  summary: () => send<DailySummary>("/vendor/summary"),

  listMenu: (vendorId: string) => send<MenuItem[]>(`/vendors/${vendorId}/menu?all=1`),
  addMenuItem: (vendorId: string, item: MenuItemInput) =>
    send<MenuItem>(`/vendors/${vendorId}/menu`, "POST", item),
  updateMenuItem: (vendorId: string, itemId: string, patch: Partial<MenuItemInput & { hidden: boolean }>) =>
    send<MenuItem>(`/vendors/${vendorId}/menu/${itemId}`, "PATCH", patch),
};
