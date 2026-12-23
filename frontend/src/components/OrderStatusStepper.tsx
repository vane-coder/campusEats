import type { OrderStatus } from "../types";

// OrderStatusStepper: received → preparing → ready for pickup.
// Each step shows an icon + label + colour (never colour alone).

const STEPS: { key: OrderStatus; label: string; colour: string; icon: string }[] = [
  { key: "received", label: "Order received", colour: "var(--info-blue)", icon: "✓" },
  { key: "preparing", label: "Preparing", colour: "var(--amber)", icon: "…" },
  { key: "ready", label: "Ready for pickup", colour: "var(--green)", icon: "●" },
];

const ORDER: OrderStatus[] = ["received", "preparing", "ready", "collected"];

export default function OrderStatusStepper({ status }: { status: OrderStatus }) {
  const currentIndex = ORDER.indexOf(status);

  return (
    <ol style={{ listStyle: "none", padding: 0, display: "grid", gap: "var(--space-2)" }}>
      {STEPS.map((step, i) => {
        const done = ORDER.indexOf(step.key) <= currentIndex;
        return (
          <li key={step.key} style={{ display: "flex", gap: "var(--space-2)", alignItems: "center" }}>
            <span
              aria-hidden
              style={{
                width: 28,
                height: 28,
                borderRadius: "50%",
                display: "grid",
                placeItems: "center",
                color: "var(--white)",
                background: done ? step.colour : "var(--slate)",
                fontFamily: "var(--font-head)",
              }}
            >
              {done ? step.icon : i + 1}
            </span>
            <span style={{ fontWeight: done ? 600 : 400, color: done ? "var(--cocoa)" : "var(--slate)" }}>
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
