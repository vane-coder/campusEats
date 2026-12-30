import { useState } from "react";
import type { MenuItem, MenuCategory } from "../types";
import type { MenuItemInput } from "../api/vendor";

// MenuForm: add or edit a menu item on the vendor dashboard.

interface Props {
  initial?: MenuItem;
  /** Saves the item. If it throws, the form stays open and shows the message. */
  onSubmit: (item: MenuItemInput) => Promise<void>;
  onCancel: () => void;
}

export default function MenuForm({ initial, onSubmit, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [price, setPrice] = useState(initial ? String(initial.priceGhs) : "");
  const [category, setCategory] = useState<MenuCategory>(initial?.category ?? "rice");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSubmit({ name, priceGhs: Number(price), category });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  return (
    <form
      className="vendor-form"
      aria-label={initial ? `Edit ${initial.name}` : "Add menu item"}
      onSubmit={handleSubmit}
    >
      <label>
        Item name
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoFocus required />
      </label>
      <label>
        Price (GHS)
        <input
          type="number"
          inputMode="decimal"
          min={0}
          max={999999.99}
          step={0.01}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          required
        />
      </label>
      <label>
        Category
        <select value={category} onChange={(e) => setCategory(e.target.value as MenuCategory)}>
          <option value="rice">Rice</option>
          <option value="snacks">Snacks</option>
          <option value="drinks">Drinks</option>
        </select>
      </label>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="actions">
        <button className="btn-success" type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save item"}
        </button>
        <button className="btn-secondary" type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
