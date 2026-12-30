import type { OrderStatus } from "../types";
import Icon from "./Icon";

// OrderStatusStepper: received → preparing → ready for pickup.
// Each step shows an icon + label + colour (never colour alone).

const STEPS: { key: OrderStatus; label: string }[] = [
  { key: "received", label: "Order received" },
  { key: "preparing", label: "Preparing" },
  { key: "ready", label: "Ready for pickup" },
];

const ORDER: OrderStatus[] = ["received", "preparing", "ready", "collected"];

interface Props {
  status: OrderStatus;
  /** When each step happened (ISO timestamps), if known. */
  times?: Partial<Record<OrderStatus, string>>;
}

export default function OrderStatusStepper({ status, times = {} }: Props) {
  const currentIndex = ORDER.indexOf(status);

  return (
    <ol className="stepper">
      {STEPS.map((step, i) => {
        const done = i <= currentIndex;
        const time = times[step.key];
        return (
          <li
            key={step.key}
            className={`${done ? "done" : ""} ${i < currentIndex ? "passed" : ""}`}
            aria-current={i === currentIndex ? "step" : undefined}
          >
            <span className="stepper-dot" aria-hidden="true">
              {done ? <Icon name="check" size={15} /> : i + 1}
            </span>
            <span>
              <strong>{step.label}</strong>
              <span className="caption">
                {!done
                  ? "Pending"
                  : time
                    ? new Date(time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                    : "Done"}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
