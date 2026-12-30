import { useEffect, useState } from "react";
import type { Vendor } from "../types";
import { api } from "../api/client";
import { vendorApi } from "../api/vendor";
import Icon from "./Icon";

// VendorLogin: pick your canteen and enter its password.

interface Props {
  notice?: string;
  onLogin: (vendor: Vendor) => void;
}

export default function VendorLogin({ notice, onLogin }: Props) {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [vendorId, setVendorId] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(notice ?? "");

  useEffect(() => {
    api
      .listVendors()
      .then(setVendors)
      .catch(() => setError("Couldn’t load the canteens. Is the backend running?"));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      onLogin(await vendorApi.logIn(vendorId, password));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  return (
    <section className="wrap page">
      <div className="card vendor-login">
        <span className="step-icon">
          <Icon name="store" size={24} />
        </span>
        <h1>Vendor login</h1>
        <p className="muted">See your orders, update your menu and check today’s sales.</p>
        <form className="vendor-form" onSubmit={handleSubmit}>
          <label>
            Canteen
            <select value={vendorId} onChange={(e) => setVendorId(e.target.value)} required>
              <option value="">Choose your canteen</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <button className="btn-primary btn-wide" type="submit" disabled={busy}>
            {busy ? "Logging in…" : "Log in"}
          </button>
        </form>
      </div>
    </section>
  );
}
