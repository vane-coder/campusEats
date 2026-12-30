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
  preparingAt?: string;
  readyAt?: string;
}

export interface DailySummary {
  date: string;
  orderCount: number;
  salesGhs: number;
  avgPrepMinutes: number | null;
}
