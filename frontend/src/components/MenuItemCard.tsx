import type { MenuItem } from "../types";
import { useCart } from "../context/CartProvider";

// MenuItemCard: photo, price and a one-tap Add button (from the design doc).

export default function MenuItemCard({ item }: { item: MenuItem }) {
  const { add } = useCart();

  return (
    <article
      className="card"
      style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}
    >
      {/* Image placeholder — swap for <img> with alt text */}
      <div
        aria-hidden
        style={{
          width: 56,
          height: 56,
          borderRadius: "var(--radius-btn)",
          background: "#f1e9e0",
          flexShrink: 0,
        }}
      />
      <div style={{ flex: 1 }}>
        <h3>{item.name}</h3>
        <span className="price">GHS {item.priceGhs}</span>
      </div>
      <button
        className="btn-primary"
        onClick={() => add(item)}
        aria-label={`Add ${item.name} to cart`}
      >
        + Add
      </button>
    </article>
  );
}
