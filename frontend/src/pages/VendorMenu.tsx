import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import type { MenuItem, Vendor } from "../types";
import { api } from "../api/client";
import MenuItemCard from "../components/MenuItemCard";
import FilterChips from "../components/FilterChips";

// Screen 2: Vendor menu. Banner + category tabs + one-tap Add on every item.

const CATEGORIES = ["All", "Rice", "Snacks", "Drinks"];

export default function VendorMenu() {
  const { id } = useParams<{ id: string }>();
  const [vendor, setVendor] = useState<(Vendor & { menu: MenuItem[] }) | null>(null);
  const [category, setCategory] = useState("All");

  useEffect(() => {
    if (id) api.getVendor(id).then(setVendor).catch(console.error);
  }, [id]);

  if (!vendor) return <p>Loading menu…</p>;

  const items =
    category === "All"
      ? vendor.menu
      : vendor.menu.filter((m) => m.category === category.toLowerCase());

  return (
    <section style={{ display: "grid", gap: "var(--space-2)" }}>
      <header>
        <h1>{vendor.name}</h1>
        <p style={{ color: "var(--slate)" }}>
          {vendor.isOpen ? `Open · ${vendor.hours}` : "Closed"} · {vendor.rating.toFixed(1)}★
        </p>
      </header>
      <FilterChips options={CATEGORIES} selected={category} onSelect={setCategory} />
      <div style={{ display: "grid", gap: "var(--space-2)" }}>
        {items.map((item) => (
          <MenuItemCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
