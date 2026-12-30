import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { MenuItem, OrderItem } from "../types";

// Cart state shared across pages (the "CartProvider (Context)" component in the
// design document). A cart holds items from a single vendor at a time.

const SERVICE_FEE_GHS = 2;

interface CartState {
  vendorId: string | null;
  items: OrderItem[];
  note: string;
  pickupTime: string;
  setPickupTime: (pickupTime: string) => void;
  add: (item: MenuItem) => void;
  setQuantity: (menuItemId: string, quantity: number) => void;
  setNote: (note: string) => void;
  clear: () => void;
  subtotalGhs: number;
  serviceFeeGhs: number;
  totalGhs: number;
  count: number;
}

const CartContext = createContext<CartState | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [vendorId, setVendorId] = useState<string | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [note, setNote] = useState("");
  const [pickupTime, setPickupTime] = useState("ASAP (about 15 min)");


  function add(item: MenuItem) {
    // Switching vendor resets the cart (one vendor per order).
    if (vendorId && vendorId !== item.vendorId) {
      setItems([]);
    }
    setVendorId(item.vendorId);
    setItems((prev) => {
      const existing = prev.find((i) => i.menuItemId === item.id);
      if (existing) {
        return prev.map((i) =>
          i.menuItemId === item.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        { menuItemId: item.id, name: item.name, priceGhs: item.priceGhs, quantity: 1 },
      ];
    });
  }

  function setQuantity(menuItemId: string, quantity: number) {
    setItems((prev) =>
      prev
        .map((i) => (i.menuItemId === menuItemId ? { ...i, quantity } : i))
        .filter((i) => i.quantity > 0)
    );
  }

  function clear() {
    setItems([]);
    setNote("");
    setVendorId(null);
    setPickupTime("ASAP (about 15 min)");

  }

  const subtotalGhs = useMemo(
    () => items.reduce((sum, i) => sum + i.priceGhs * i.quantity, 0),
    [items]
  );
  const serviceFeeGhs = items.length ? SERVICE_FEE_GHS : 0;
  const totalGhs = subtotalGhs + serviceFeeGhs;
  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  const value: CartState = {
    vendorId,
    items,
    note,
    pickupTime,
    setPickupTime,
    add,
    setQuantity,
    setNote,
    clear,
    subtotalGhs,
    serviceFeeGhs,
    totalGhs,
    count,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// Hook used by pages/components to read and update the cart.
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
