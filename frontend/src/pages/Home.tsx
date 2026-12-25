import { useEffect, useMemo, useState } from "react";
import type { Vendor } from "../types";
import { api } from "../api/client";
import SearchBar from "../components/SearchBar";
import FilterChips from "../components/FilterChips";
import VendorCard from "../components/VendorCard";

// Screen 1: Home / Vendor directory.
// Search bar + category chips + vendor cards (status, rating, queue level).

const CATEGORIES = ["All", "Rice", "Snacks", "Drinks"];

export default function Home() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .listVendors()
      .then(setVendors)
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () => vendors.filter((v) => v.name.toLowerCase().includes(query.toLowerCase())),
    [vendors, query]
  );

  return (
    <section style={{ display: "grid", gap: "var(--space-2)" }}>
      <h1>Find food on campus</h1>
      <SearchBar value={query} onChange={setQuery} />
      <FilterChips options={CATEGORIES} selected={category} onSelect={setCategory} />

      {loading && <p>Loading vendors…</p>}
      {error && <p style={{ color: "var(--jollof)" }}>Couldn’t load vendors. Is the backend running?</p>}

      <div
        style={{
          display: "grid",
          gap: "var(--space-2)",
          gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
        }}
      >
        {filtered.map((v) => (
          <VendorCard key={v.id} vendor={v} />
        ))}
      </div>
    </section>
  );
}
