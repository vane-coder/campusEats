import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { Vendor } from "../types";
import { api } from "../api/client";
import SearchBar from "../components/SearchBar";
import FilterChips from "../components/FilterChips";
import VendorCard from "../components/VendorCard";
import Reveal from "../components/Reveal";
import { Hero, PopularDishes, HowItWorks, WhyCampusEats, VendorInvite } from "../components/HomeSections";

// Screen 1: Home / Vendor directory.
// Search bar + category chips + vendor cards (status, rating, queue level).
// The Search tab (/search) is the same directory with the search box focused.

const CATEGORIES = ["All", "Rice", "Snacks", "Drinks"];

export default function Home({ searching = false }: { searching?: boolean }) {
  // Kept in the URL so the search is still there after "back" from a menu.
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const category = CATEGORIES.find((c) => c === params.get("category")) ?? "All";

  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const directory = useRef<HTMLElement>(null);

  // The backend does the matching: it knows every vendor's menu.
  useEffect(() => {
    let stale = false; // ignore a slow answer to an earlier search
    const timer = setTimeout(
      () =>
        api
          .listVendors({ q: query, category })
          .then((result) => {
            if (stale) return;
            setVendors(result);
            setError(false);
          })
          .catch(() => !stale && setError(true))
          .finally(() => !stale && setLoading(false)),
      query ? 200 : 0 // wait for a pause in typing
    );
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [query, category]);

  function update(key: "q" | "category", value: string) {
    setParams(
      (prev) => {
        if (value && value !== "All") prev.set(key, value);
        else prev.delete(key);
        return prev;
      },
      { replace: true }
    );
  }

  const chips = <FilterChips options={CATEGORIES} selected={category} onSelect={(c) => update("category", c)} />;

  const results = (
    <>
      {loading && <p role="status">Loading vendors…</p>}
      {error && (
        <p role="alert" className="error">
          Couldn’t load vendors. Is the backend running?
        </p>
      )}
      {!loading && !error && vendors.length === 0 && (
        <p role="status">No vendors match. Try another food, vendor or category.</p>
      )}
      {!error && (
        <div className="grid-3">
          {vendors.map((v) => (
            <VendorCard key={v.id} vendor={v} />
          ))}
        </div>
      )}
    </>
  );

  if (searching) {
    return (
      <section className="wrap page">
        <h1>Search</h1>
        <div className="search-page-controls">
          <SearchBar value={query} onChange={(q) => update("q", q)} autoFocus />
          {chips}
        </div>
        {results}
      </section>
    );
  }

  // While searching from the hero, the sections in between step aside so results sit right below it.
  return (
    <>
      <Hero>
        <SearchBar
          value={query}
          onChange={(q) => update("q", q)}
          onSubmit={() => directory.current?.scrollIntoView()}
        />
      </Hero>
      {!query && (
        <>
          <PopularDishes />
          <HowItWorks />
          <WhyCampusEats />
        </>
      )}
      <section ref={directory} id="vendors" className="section section-alt">
        <Reveal className="wrap">
          <div className="section-head">
            <div>
              <h2>{query ? `Results for “${query}”` : "Find food on campus"}</h2>
              <p>Check the queue level before you leave your lecture hall.</p>
            </div>
            {chips}
          </div>
          {results}
        </Reveal>
      </section>
      <VendorInvite />
    </>
  );
}
