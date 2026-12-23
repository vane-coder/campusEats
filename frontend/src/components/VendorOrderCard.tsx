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
  onAdvance: (id: string, next: OrderStatus) => void;
}

export default function VendorOrderCard({ order, onAdvance }: Props) {
  const next = NEXT[order.status];
  const summary = order.items.map((i) => `${i.quantity}x ${i.name}`).join(", ");

  return (
    <article
      className="card"
      style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "var(--space-2)" }}
    >
      <div>
        <strong>#{order.id}</strong> · {summary}
        <div style={{ fontSize: "var(--fs-caption)", color: "var(--slate)" }}>{cap(order.status)}</div>
      </div>
      {next && (
        <button className="btn-primary" onClick={() => onAdvance(order.id, next.status)}>
          {next.label}
        </button>
      )}
    </article>
  );
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
