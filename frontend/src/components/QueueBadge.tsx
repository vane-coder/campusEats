import type { QueueLevel } from "../types";

// QueueBadge: queue level as a colour AND a text label (never colour alone).

export default function QueueBadge({ level }: { level: QueueLevel }) {
  return (
    <span className={`badge queue-${level}`}>
      <span className="dot" aria-hidden="true" />
      Queue: {level.charAt(0).toUpperCase() + level.slice(1)}
    </span>
  );
}
