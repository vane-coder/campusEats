// In-memory mock data matching the design document's mock-ups.
// Swap these arrays for real database queries later (see database/).

import type { Vendor, MenuItem, Order } from "../types";

export const vendors: Vendor[] = [
  {
    id: "tech-junction",
    name: "Tech Junction Canteen",
    rating: 4.5,
    isOpen: true,
    hours: "7am–8pm",
    queueLevel: "low",
    etaMinutes: 5,
  },
  {
    id: "brunei-food-court",
    name: "Brunei Food Court",
    rating: 4.2,
    isOpen: true,
    hours: "8am–7pm",
    queueLevel: "low",
    etaMinutes: 12,
  },
  {
    id: "unity-hall-joint",
    name: "Unity Hall Joint",
    rating: 4.0,
    isOpen: false,
    hours: "closes 6pm",
    queueLevel: "low",
    etaMinutes: 10,
  },
];

export const menuItems: MenuItem[] = [
  { id: "jollof-chicken", vendorId: "tech-junction", name: "Jollof & Chicken", priceGhs: 35, category: "rice" },
  { id: "waakye-special", vendorId: "tech-junction", name: "Waakye Special", priceGhs: 30, category: "rice" },
  { id: "fried-rice-egg", vendorId: "tech-junction", name: "Fried Rice & Egg", priceGhs: 28, category: "rice" },
  { id: "sobolo-500", vendorId: "tech-junction", name: "Sobolo (500ml)", priceGhs: 10, category: "drinks" },
];

// A couple of seed orders so the dashboard and tracking screens have data.
export const orders: Order[] = [
  {
    id: "CE-1042",
    vendorId: "tech-junction",
    vendorName: "Tech Junction Canteen",
    items: [
      { menuItemId: "jollof-chicken", name: "Jollof & Chicken", priceGhs: 35, quantity: 2 },
      { menuItemId: "fried-rice-egg", name: "Fried Rice & Egg", priceGhs: 28, quantity: 1 },
    ],
    subtotalGhs: 98,
    serviceFeeGhs: 2,
    totalGhs: 100,
    status: "received",
    pickupCode: "472",
    pickupTime: "ASAP (about 15 min)",
    createdAt: new Date().toISOString(),
  },
];
