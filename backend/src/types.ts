// Shared backend types. Keep in sync with frontend/src/types/index.ts.

export type QueueLevel = "low" | "medium" | "high";
export type OrderStatus = "received" | "preparing" | "ready" | "collected" | "cancelled";
export type MenuCategory = "rice" | "snacks" | "drinks";

export interface Vendor {
  id: string;
  name: string;
  rating: number;
  isOpen: boolean;
  hours: string;
  queueLevel: QueueLevel;
  etaMinutes: number;
  imageUrl?: string;
}

export interface MenuItem {
  id: string;
  vendorId: string;
  name: string;
  priceGhs: number;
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
  id: string;
  vendorId: string;
  vendorName: string;
  items: OrderItem[];
  subtotalGhs: number;
  serviceFeeGhs: number;
  totalGhs: number;
  status: OrderStatus;
  pickupCode: string;
  pickupTime: string;
  note?: string;
  createdAt: string;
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

// An order before the store has given it an id.
export type NewOrder = Omit<Order, "id">;
