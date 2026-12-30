import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { OrderDetails } from "../types";
import { api, ApiError } from "../api/client";
import { readyEstimate } from "../pickup";
import { formatGhs } from "../format";
import EmptyState from "../components/EmptyState";
import Icon from "../components/Icon";
import OrderStatusStepper from "../components/OrderStatusStepper";
import { ProgressBar, StatusPill } from "../components/OrderProgress";

// Screen 4: Order tracking. Status stepper + pickup code + cancel.
// Asks the backend for the order every few seconds until it is finished.

const POLL_MS = 4000;

export default function OrderTracking() {
  const { id = "" } = useParams<{ id: string }>();
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [offline, setOffline] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setOrder(await api.getOrder(id));
      setOffline(false);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) setNotFound(true);
      else setOffline(true); // keep showing the last known status
    }
  }, [id]);

  const finished = notFound || order?.status === "collected" || order?.status === "cancelled";

  useEffect(() => {
    if (finished) return;
    refresh();
    const timer = setInterval(refresh, POLL_MS);
    return () => clearInterval(timer);
  }, [refresh, finished]);

  if (notFound) {
    return (
      <section className="wrap page">
        <EmptyState title={`We couldn’t find order #${id}`} text="Check the order number, or start a new order." />
      </section>
    );
  }
  if (!order) {
    return (
      <section className="wrap page">
        <p role="status">{offline ? "Couldn’t load your order. Trying again…" : "Loading order…"}</p>
      </section>
    );
  }

  const waiting = order.status === "received" || order.status === "preparing";
  const cancelled = order.status === "cancelled";

  return (
    <section className="wrap page">
      <Link to="/orders" className="btn-secondary btn-small">
        <Icon name="back" size={16} /> My orders
      </Link>

      <div className="tracking">
        <div className="card stack">
          <header className="row">
            <div>
              <h1>Order #{order.id}</h1>
              <span className="muted">{order.vendorName}</span>
            </div>
            <StatusPill status={order.status} />
          </header>

          <ProgressBar status={order.status} />

          <p role="status" className="tracking-message">
            {waiting && readyEstimate(order, new Date())}
            {order.status === "ready" && "Ready now. Show your pickup code at the counter."}
            {order.status === "collected" && "Collected. Enjoy your meal!"}
            {cancelled && "✕ This order was cancelled."}
          </p>

          {order.pickupCode && !cancelled && (
            <div className={`pickup-code ${order.status === "ready" ? "is-ready" : ""}`}>
              <span className="caption">Pickup code</span>
              <strong>{order.pickupCode}</strong>
            </div>
          )}

          {offline && !finished && (
            <p role="alert" className="error">
              Connection lost. Showing the last known status.
            </p>
          )}
          {!offline && waiting && (
            <p className="live">
              <span className="live-dot" aria-hidden="true" /> Status updates automatically
            </p>
          )}

          {order.canCancel && <CancelOrder id={order.id} onDone={refresh} />}
        </div>

        <div className="stack">
          {!cancelled && (
            <div className="card">
              <h2>Progress</h2>
              <OrderStatusStepper
                status={order.status}
                times={{ received: order.createdAt, preparing: order.preparingAt, ready: order.readyAt }}
              />
            </div>
          )}
          <div className="card">
            <h2>Your items</h2>
            <div className="totals">
              {order.items.map((i) => (
                <div key={i.menuItemId} className="row">
                  <span>
                    {i.quantity}× {i.name}
                  </span>
                  <span>{formatGhs(i.priceGhs * i.quantity)}</span>
                </div>
              ))}
              <div className="row">
                <span>Service fee</span>
                <span>{formatGhs(order.serviceFeeGhs)}</span>
              </div>
              <div className="row total">
                <span>Total</span>
                <span className="price">{formatGhs(order.totalGhs)}</span>
              </div>
            </div>
            {order.note && <p className="caption">Note: {order.note}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}

function CancelOrder({ id, onDone }: { id: string; onDone: () => Promise<void> }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    setBusy(true);
    setError(null);
    try {
      await api.cancelOrder(id);
    } catch (e) {
      // A 409 means the vendor has just started: the refresh below shows that.
      if (!(e instanceof ApiError && e.status === 409)) setError("Couldn’t cancel the order. Please try again.");
    }
    await onDone();
    setBusy(false);
  }

  if (!asking) {
    return (
      <div>
        <button className="btn-secondary btn-small" onClick={() => setAsking(true)}>
          Cancel order
        </button>
        <p className="caption">
          You can cancel until the vendor starts preparing.
        </p>
      </div>
    );
  }

  return (
    <div className="confirm">
      <p>Cancel this order? This can’t be undone.</p>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="actions">
        <button className="btn-primary btn-small" onClick={cancel} disabled={busy}>
          {busy ? "Cancelling…" : "Yes, cancel"}
        </button>
        <button
          className="btn-secondary btn-small"
          onClick={() => setAsking(false)}
          disabled={busy}
        >
          Keep order
        </button>
      </div>
    </div>
  );
}
