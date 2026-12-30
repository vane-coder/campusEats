import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Vendor } from "../types";
import { useCart } from "../context/CartProvider";
import { api, ApiError } from "../api/client";
import { ASAP, pickupSlots } from "../pickup";
import { formatGhs } from "../format";
import { toast } from "../components/Toast";
import EmptyState from "../components/EmptyState";

// Screen 3: Cart and checkout. Quantity steppers, note, pickup time, total.

export default function Cart() {
  const cart = useCart();
  const navigate = useNavigate();

  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cart.vendorId) api.getVendor(cart.vendorId).then(setVendor).catch(console.error);
  }, [cart.vendorId]);

  // Drop pickup times as they pass while the cart is open.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const slots = vendor ? pickupSlots(vendor.hours, now) : [];
  const closed = vendor !== null && !vendor.isOpen;
  const slotPassed = vendor !== null && cart.pickupTime !== ASAP && !slots.includes(cart.pickupTime);

  async function placeOrder() {
    setPlacing(true);
    setError(null);
    try {
      const order = await api.placeOrder({
        vendorId: cart.vendorId,
        items: cart.items,
        note: cart.note,
        pickupTime: cart.pickupTime,
      });
      cart.clear();
      toast("Order placed");
      navigate(`/orders/${order.id}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn’t reach CampusEats. Check your connection and try again.");
      setPlacing(false);
    }
  }

  if (!cart.items.length) {
    return (
      <section className="wrap page">
        <h1>Your order</h1>
        <EmptyState title="Your cart is empty" text="Browse a vendor and add something tasty." />
      </section>
    );
  }

  return (
    <section className="wrap page">
      <h1>
        Your order{vendor && <span className="muted"> · {vendor.name}</span>}
      </h1>

      <div className="cart-layout">
        <div className="stack">
          {cart.items.map((item) => (
            <div key={item.menuItemId} className="card cart-item">
              <div>
                <h3>{item.name}</h3>
                <span className="price">{formatGhs(item.priceGhs)}</span>
              </div>
              <div className="quantity">
                <button
                  onClick={() => cart.setQuantity(item.menuItemId, item.quantity - 1)}
                  aria-label={`Decrease quantity of ${item.name}`}
                >
                  −
                </button>
                <span aria-live="polite">{item.quantity}</span>
                <button
                  onClick={() => cart.setQuantity(item.menuItemId, item.quantity + 1)}
                  aria-label={`Increase quantity of ${item.name}`}
                >
                  +
                </button>
              </div>
            </div>
          ))}

          <label className="field">
            Add a note for the vendor
            <textarea
              rows={3}
              value={cart.note}
              onChange={(e) => cart.setNote(e.target.value)}
              placeholder="e.g. no pepper, please"
            />
          </label>
        </div>

        <aside className="card summary">
          <h2>Order summary</h2>

          <label className="field">
            Pickup time
            <select
              value={slotPassed ? "" : cart.pickupTime}
              onChange={(e) => cart.setPickupTime(e.target.value)}
              disabled={closed}
            >
              {slotPassed && (
                <option value="" disabled>
                  Choose a pickup time
                </option>
              )}
              <option>{ASAP}</option>
              {slots.map((slot) => (
                <option key={slot}>{slot}</option>
              ))}
            </select>
          </label>
          {slotPassed && (
            <p role="alert" className="error">
              {cart.pickupTime} is no longer available. Choose another pickup time.
            </p>
          )}
          {closed && (
            <p role="alert" className="error">
              {vendor.name} is closed right now, so it can’t take this order.
            </p>
          )}

          <div className="totals">
            <Row label="Subtotal" value={cart.subtotalGhs} />
            <Row label="Service fee" value={cart.serviceFeeGhs} />
            <Row label="Total" value={cart.totalGhs} bold />
          </div>

          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <button className="btn-primary btn-wide" onClick={placeOrder} disabled={placing || closed || slotPassed}>
            {placing ? "Placing order…" : "Place order"}
          </button>
          <p className="caption">You’ll get a code to show at the counter.</p>
        </aside>
      </div>
    </section>
  );
}

function Row({ label, value, bold }: { label: string; value: number; bold?: boolean }) {
  return (
    <div className={bold ? "row total" : "row"}>
      <span>{label}</span>
      <span className={bold ? "price" : undefined}>{formatGhs(value)}</span>
    </div>
  );
}
