import { useEffect, useState } from "react";
import type { Order, OrderStatus } from "../types";
import { api } from "../api/client";
import VendorOrderCard from "../components/VendorOrderCard";

// Screen 5: Vendor dashboard (tablet / desktop).
// Incoming orders with one-tap status buttons + (TODO) menu manager + daily summary.

export default function VendorDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    api.listOrders().then(setOrders).catch(console.error);
  }, []);

  async function advance(id: string, next: OrderStatus) {
    const updated = await api.updateOrderStatus(id, next);
    setOrders((prev) => prev.map((o) => (o.id === id ? updated : o)));
  }

  const incoming = orders.filter((o) => o.status !== "collected" && o.status !== "cancelled");

  return (
    <section style={{ display: "grid", gap: "var(--space-3)" }}>
      <h1>Vendor dashboard</h1>

      <div>
        <h2>Incoming orders ({incoming.length})</h2>
        <div style={{ display: "grid", gap: "var(--space-2)" }}>
          {incoming.map((o) => (
            <VendorOrderCard key={o.id} order={o} onAdvance={advance} />
          ))}
        </div>
      </div>

      {/* TODO (frontend team): Menu manager (MenuForm) + daily summary
          (orders, sales, avg prep time) from Screen 5 of the design doc. */}
    </section>
  );
}
