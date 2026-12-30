// Shared types used across the app. Mirrors the database schema.

export type QueueLevel = "low" | "medium" | "high";

export type OrderStatus = "received" | "preparing" | "ready" | "collected" | "cancelled";

export interface Vendor {
  id: string;
  name: string;
  rating: number; // e.g. 4.5
  isOpen: boolean;
  hours: string; // e.g. "7am–8pm"
  queueLevel: QueueLevel;
  etaMinutes: number; // e.g. 5
  imageUrl?: string;
}

export type MenuCategory = "rice" | "snacks" | "drinks";

export interface MenuItem {
  id: string;
  vendorId: string;
  name: string;
  priceGhs: number; // in Ghana Cedis
  category: MenuCategory;
  imageUrl?: string;
  hidden?: boolean;
  unconfirmed?: boolean; // sample item, not yet checked with the real vendor
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  priceGhs: number;
  quantity: number;
}

export interface Order {
  id: string; // e.g. "CE-1042"
  vendorId: string;
  vendorName: string;
  items: OrderItem[];
  subtotalGhs: number;
  serviceFeeGhs: number;
  totalGhs: number;
  status: OrderStatus;
  pickupCode: string; // e.g. "472"
  pickupTime: string; // e.g. "ASAP (about 15 min)"
  note?: string;
  createdAt: string; // ISO timestamp
  preparingAt?: string; // when the vendor pressed "Start preparing"
  readyAt?: string; // when the vendor pressed "Mark ready"
}

/** Today's figures on the vendor dashboard. */
export interface DailySummary {
  date: string; // YYYY-MM-DD
  orderCount: number;
  salesGhs: number;
  avgPrepMinutes: number | null; // null until an order has been made ready
}

/** What GET /orders/:id returns. The pickup code is only sent to the student who ordered. */
export interface OrderDetails extends Omit<Order, "pickupCode"> {
  pickupCode?: string;
  canCancel: boolean;
}
