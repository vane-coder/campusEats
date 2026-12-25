import { Link } from "react-router-dom";
import type { Vendor, QueueLevel } from "../types";

// VendorCard: name, status, rating and queue level (from the design doc).
// Queue level uses a colour AND a text label (never colour alone).

const queueColour: Record<QueueLevel, string> = {
  low: "var(--green)",
  medium: "var(--amber)",
  high: "var(--jollof)",
};

export default function VendorCard({ vendor }: { vendor: Vendor }) {
  const status = vendor.isOpen ? `Open · ${vendor.hours}` : `Closed`;

  return (
    <article className="card" style={{ display: "grid", gap: "var(--space-1)" }}>
      <h2>{vendor.name}</h2>
      <p style={{ color: "var(--slate)", margin: 0, fontSize: "var(--fs-caption)" }}>
        {status} · {vendor.rating.toFixed(1)}★ · {vendor.etaMinutes} min
      </p>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--space-1)" }}>
        <Link to={`/vendors/${vendor.id}`} className="btn-secondary" style={linkBtn}>
          View menu
        </Link>
        <span
          style={{
            color: queueColour[vendor.queueLevel],
            fontSize: "var(--fs-caption)",
            fontWeight: 600,
          }}
        >
          Queue: {cap(vendor.queueLevel)}
        </span>
      </div>
    </article>
  );
}

const linkBtn: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "8px 16px",
  textDecoration: "none",
  borderRadius: "var(--radius-btn)",
};

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
