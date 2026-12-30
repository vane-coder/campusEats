import { useState } from "react";
import type { Order, OrderStatus } from "../types";

// VendorOrderCard: one incoming order on the vendor dashboard, with a one-tap
// button to advance its status (from the design doc).

const NEXT: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  received: { status: "preparing", label: "Start preparing" },
  preparing: { status: "ready", label: "Mark ready" },
  ready: { status: "collected", label: "Collected" },
};

interface Props {
  order: Order;
  onAdvance: (id: string, next: OrderStatus) => Promise<void>;
}

export default function VendorOrderCard({ order, onAdvance }: Props) {
  const [busy, setBusy] = useState(false);
  const next = NEXT[order.status];

  async function advance(status: OrderStatus) {
    setBusy(true); // a double tap must not send the same change twice
    await onAdvance(order.id, status);
    setBusy(false);
  }

  return (
    <article className="card vendor-order">
      <div className="row">
        <strong>#{order.id}</strong>
        <span className="caption">
          {new Date(order.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </span>
      </div>
      <ul>
        {order.items.map((i) => (
          <li key={i.menuItemId}>
            {i.quantity}× {i.name}
          </li>
        ))}
      </ul>
      {order.note && <p className="vendor-order-note">“{order.note}”</p>}
      <span className="caption">Pickup: {order.pickupTime}</span>
      {order.status === "ready" && (
        <div className="pickup-code">
          <span className="caption">Pickup code</span>
          <strong>{order.pickupCode}</strong>
        </div>
      )}
      {next && (
        <button
          className={order.status === "preparing" ? "btn-success" : "btn-primary"}
          disabled={busy}
          onClick={() => advance(next.status)}
        >
          {next.label}
        </button>
      )}
    </article>
  );
}
