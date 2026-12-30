import { useState } from "react";
import type { MenuItem, MenuCategory } from "../types";

// MenuForm: add or edit a menu item on the vendor dashboard.
// TODO (frontend team): wire up to PATCH/POST endpoints once the backend adds them.

interface Props {
  vendorId: string;
  initial?: Partial<MenuItem>;
  onSubmit: (item: Omit<MenuItem, "id">) => void;
  onCancel?: () => void;
}

export default function MenuForm({ vendorId, initial, onSubmit, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [priceGhs, setPriceGhs] = useState(initial?.priceGhs ?? 0);
  const [category, setCategory] = useState<MenuCategory>(initial?.category ?? "rice");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({ vendorId, name, priceGhs: Number(priceGhs), category });
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "grid", gap: "var(--space-2)" }}>
      <label>
        Item name
        <input value={name} onChange={(e) => setName(e.target.value)} required />
      </label>
      <label>
        Price (GHS)
        <input
          type="number"
          min={0}
          value={priceGhs}
          onChange={(e) => setPriceGhs(Number(e.target.value))}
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
      <button className="btn-success" type="submit">
        Save item
      </button>
      {onCancel && (
  <button type="button" onClick={onCancel}>
    Cancel
  </button>
)}

    </form>
  );
}
