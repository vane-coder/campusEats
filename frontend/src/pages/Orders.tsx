import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { Order } from "../types";
import { api } from "../api/client";

// My orders list. Each links to its tracking page (/orders/:id).

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    api.listOrders().then(setOrders).catch(console.error);
  }, []);

  if (!orders.length) return <p>No orders yet.</p>;

  return (
    <section style={{ display: "grid", gap: "var(--space-2)" }}>
      <h1>My orders</h1>
      {orders.map((o) => (
        <Link key={o.id} to={`/orders/${o.id}`} className="card" style={{ textDecoration: "none", color: "inherit" }}>
          <strong>#{o.id}</strong> · {o.vendorName}
          <div style={{ color: "var(--slate)", fontSize: "var(--fs-caption)" }}>
            {o.status} · GHS {o.totalGhs}
          </div>
        </Link>
      ))}
    </section>
  );
}
