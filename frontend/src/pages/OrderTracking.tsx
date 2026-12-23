import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import type { Order } from "../types";
import { api } from "../api/client";
import OrderStatusStepper from "../components/OrderStatusStepper";

// Screen 4: Order tracking. Status stepper + pickup code.
// TODO (frontend team): poll getOrder every few seconds for live status.

export default function OrderTracking() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (id) api.getOrder(id).then(setOrder).catch(console.error);
  }, [id]);

  if (!order) return <p>Loading order…</p>;

  return (
    <section style={{ display: "grid", gap: "var(--space-3)" }}>
      <header className="card">
        <h1>Order #{order.id}</h1>
        <p style={{ color: "var(--slate)" }}>
          {order.vendorName} · GHS {order.totalGhs}
        </p>
        <p className="price" style={{ fontSize: "var(--fs-h2)", letterSpacing: "0.2em" }}>
          Pickup code: {order.pickupCode}
        </p>
      </header>

      <OrderStatusStepper status={order.status} />

      <p style={{ color: "var(--green)", fontWeight: 600 }}>
        Status updates automatically · cancel allowed before preparing
      </p>
    </section>
  );
}
