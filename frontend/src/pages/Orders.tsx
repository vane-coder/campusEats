import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { Order } from "../types";
import { api } from "../api/client";
import { formatGhs } from "../format";
import { readyEstimate } from "../pickup";
import EmptyState from "../components/EmptyState";
import Icon from "../components/Icon";
import { ProgressBar, StatusPill } from "../components/OrderProgress";

// My orders list: only orders placed from this browser. Each links to its tracking page (/orders/:id).

const isPast = (o: Order) => o.status === "collected" || o.status === "cancelled";

export default function Orders() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState(false);
  const [showPast, setShowPast] = useState(false);

  useEffect(() => {
    api.listMyOrders().then(setOrders).catch(() => setError(true));
  }, []);

  const active = (orders ?? []).filter((o) => !isPast(o));
  const past = (orders ?? []).filter(isPast);
  const shown = showPast ? past : active;

  return (
    <section className="wrap page">
      <h1>My orders</h1>

      {error && (
        <p role="alert" className="error">
          Couldn’t load your orders. Check your connection and refresh.
        </p>
      )}
      {!orders && !error && <p role="status">Loading your orders…</p>}

      {orders && (
        <>
          <div className="segments" role="group" aria-label="Show orders">
            <button aria-pressed={!showPast} onClick={() => setShowPast(false)}>
              Active ({active.length})
            </button>
            <button aria-pressed={showPast} onClick={() => setShowPast(true)}>
              Past ({past.length})
            </button>
          </div>

          {!shown.length && (
            <EmptyState
              title={showPast ? "No past orders" : "No active orders"}
              text={
                showPast
                  ? "Collected and cancelled orders will show up here."
                  : "Pre-order from a campus vendor and skip the queue."
              }
            />
          )}

          <div className="grid-2">
            {shown.map((o) => (
              <Link key={o.id} to={`/orders/${o.id}`} className="card order-card">
                <div className="row">
                  <div>
                    <h2>Order #{o.id}</h2>
                    <span className="muted">{o.vendorName}</span>
                  </div>
                  <StatusPill status={o.status} />
                </div>
                <ProgressBar status={o.status} />
                {!isPast(o) && (
                  <strong>
                    {o.status === "ready"
                      ? "Ready now. Show your pickup code at the counter."
                      : readyEstimate(o, new Date())}
                  </strong>
                )}
                <span className="muted">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</span>
                <div className="row">
                  <span className="price">{formatGhs(o.totalGhs)}</span>
                  <span className="go">
                    {isPast(o) ? "View order" : "Track order"} <Icon name="arrow" size={16} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
