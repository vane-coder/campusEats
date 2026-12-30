import { useCallback, useEffect, useRef, useState } from "react";
import type { DailySummary, Order, OrderStatus, Vendor } from "../types";
import { ApiError } from "../api/client";
import { vendorApi } from "../api/vendor";
import { formatGhs } from "../format";
import MenuManager from "../components/MenuManager";
import VendorLogin from "../components/VendorLogin";
import VendorOrderCard from "../components/VendorOrderCard";
import "../styles/vendor.css";

// Screen 5: Vendor dashboard (tablet / desktop).
// Login, then the daily summary, incoming orders with one-tap status buttons
// and the menu manager. The server decides which vendor's data comes back.

const REFRESH_MS = 10_000;

const COLUMNS: { status: OrderStatus; title: string; empty: string }[] = [
  { status: "received", title: "New", empty: "No new orders. They appear here on their own." },
  { status: "preparing", title: "Preparing", empty: "Nothing being prepared." },
  { status: "ready", title: "Ready", empty: "Nothing waiting for pickup." },
];

export default function VendorDashboard() {
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [checking, setChecking] = useState(vendorApi.hasSession());
  const [notice, setNotice] = useState("");

  // Stay logged in after a page reload.
  useEffect(() => {
    if (!vendorApi.hasSession()) return;
    vendorApi
      .me()
      .then(setVendor)
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) vendorApi.logOut();
        else setNotice("Couldn’t reach the server. Please log in again.");
      })
      .finally(() => setChecking(false));
  }, []);

  const leave = useCallback((reason: string) => {
    vendorApi.logOut();
    setNotice(reason);
    setVendor(null);
  }, []);

  if (checking) return <p className="wrap page">Loading dashboard…</p>;
  if (!vendor) return <VendorLogin notice={notice} onLogin={setVendor} />;
  return <Dashboard key={vendor.id} vendor={vendor} onLeave={leave} />;
}

function Dashboard({ vendor, onLeave }: { vendor: Vendor; onLeave: (reason: string) => void }) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [summary, setSummary] = useState<DailySummary | null>(null);
  const [error, setError] = useState("");
  const latest = useRef(0);

  const handleError = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 401) onLeave("Your login has ended. Please log in again.");
      else if (e instanceof ApiError) setError(e.message);
      else setError("Couldn’t reach the server. Trying again shortly.");
    },
    [onLeave]
  );

  const refresh = useCallback(async () => {
    const mine = ++latest.current;
    const [nextOrders, nextSummary] = await Promise.all([vendorApi.listOrders(), vendorApi.summary()]);
    // A slower, older answer must not replace a newer one.
    if (mine !== latest.current) return;
    setOrders(nextOrders);
    setSummary(nextSummary);
  }, []);

  // New orders appear without reloading the page.
  useEffect(() => {
    const load = () => refresh().then(() => setError(""), handleError);
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [refresh, handleError]);

  async function advance(id: string, next: OrderStatus) {
    setError("");
    try {
      await vendorApi.updateOrderStatus(id, next);
    } catch (e) {
      handleError(e); // e.g. the student cancelled first; the refresh below shows it
    }
    await refresh().catch(handleError);
  }

  const count = (status: OrderStatus) => (orders ?? []).filter((o) => o.status === status).length;

  return (
    <section className="wrap page vendor-dashboard">
      <header className="vendor-header">
        <div>
          <h1>{vendor.name}</h1>
          <span className="muted">Vendor dashboard</span>
        </div>
        <button className="btn-secondary btn-small" onClick={() => onLeave("")}>
          Log out
        </button>
      </header>

      {error && (
        <p role="alert" className="card error">
          {error}
        </p>
      )}

      <section aria-label="Today">
        <dl className="stats">
          <Stat label="Orders today" value={summary ? String(summary.orderCount) : "–"} />
          <Stat label="Sales today" value={summary ? formatGhs(summary.salesGhs) : "–"} />
          <Stat
            label="Average prep time"
            value={summary && summary.avgPrepMinutes !== null ? `${summary.avgPrepMinutes} min` : "None yet"}
          />
          <Stat label="Waiting now" value={orders ? String(count("received") + count("preparing")) : "–"} />
        </dl>
      </section>

      <section aria-labelledby="orders-heading">
        <h2 id="orders-heading">Incoming orders</h2>
        <div className="board">
          {COLUMNS.map((column) => (
            <section key={column.status} className="board-column" aria-label={column.title}>
              <h3>
                {column.title} <span className="board-count">{count(column.status)}</span>
              </h3>
              {!orders && !error && <p className="caption">Loading orders…</p>}
              {orders && !count(column.status) && <p className="caption">{column.empty}</p>}
              {orders
                ?.filter((o) => o.status === column.status)
                .map((o) => (
                  <VendorOrderCard key={o.id} order={o} onAdvance={advance} />
                ))}
            </section>
          ))}
        </div>
      </section>

      <MenuManager vendorId={vendor.id} onError={handleError} />
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
