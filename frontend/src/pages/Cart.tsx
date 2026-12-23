import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartProvider";
import { api } from "../api/client";

// Screen 3: Cart and checkout. Quantity steppers, note, pickup time, total.

export default function Cart() {
  const cart = useCart();
  const navigate = useNavigate();

  async function placeOrder() {
    const order = await api.placeOrder({
      vendorId: cart.vendorId,
      items: cart.items,
      note: cart.note,
      pickupTime: "ASAP (about 15 min)",
    });
    cart.clear();
    navigate(`/orders/${order.id}`);
  }

  if (!cart.items.length) return <p>Your cart is empty.</p>;

  return (
    <section style={{ display: "grid", gap: "var(--space-2)" }}>
      <h1>Cart</h1>

      {cart.items.map((item) => (
        <div
          key={item.menuItemId}
          className="card"
          style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}
        >
          <div>
            <h3>{item.name}</h3>
            <span className="price">GHS {item.priceGhs}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--space-1)" }}>
            <button className="btn-secondary" onClick={() => cart.setQuantity(item.menuItemId, item.quantity - 1)} aria-label="Decrease quantity">
              −
            </button>
            <span aria-live="polite">{item.quantity}</span>
            <button className="btn-secondary" onClick={() => cart.setQuantity(item.menuItemId, item.quantity + 1)} aria-label="Increase quantity">
              +
            </button>
          </div>
        </div>
      ))}

      <label>
        Add a note for the vendor
        <textarea value={cart.note} onChange={(e) => cart.setNote(e.target.value)} />
      </label>

      <div className="card">
        <Row label="Subtotal" value={cart.subtotalGhs} />
        <Row label="Service fee" value={cart.serviceFeeGhs} />
        <Row label="Total" value={cart.totalGhs} bold />
      </div>

      <button className="btn-primary" onClick={placeOrder}>
        Place order
      </button>
    </section>
  );
}

function Row({ label, value, bold }: { label: string; value: number; bold?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", fontWeight: bold ? 700 : 400 }}>
      <span>{label}</span>
      <span className={bold ? "price" : undefined}>GHS {value}</span>
    </div>
  );
}
