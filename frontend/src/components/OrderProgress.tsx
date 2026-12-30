import type { OrderStatus } from "../types";

// The coloured status label and the progress bar on order pages.

const LABELS: Record<OrderStatus, string> = {
  received: "Order received",
  preparing: "Preparing",
  ready: "Ready for pickup",
  collected: "Collected",
  cancelled: "Cancelled",
};

const PROGRESS: Partial<Record<OrderStatus, string>> = { received: "33%", preparing: "67%", ready: "100%" };

export function StatusPill({ status }: { status: OrderStatus }) {
  return <span className={`pill pill-${status}`}>{LABELS[status]}</span>;
}

/** Shown while the order is active. */
export function ProgressBar({ status }: { status: OrderStatus }) {
  const width = PROGRESS[status];
  if (!width) return null;
  return (
    <div className="progress" aria-hidden="true">
      <span style={{ width }} />
    </div>
  );
}
