import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { MenuItem, Vendor } from "../types";
import { api } from "../api/client";
import MenuItemCard from "../components/MenuItemCard";
import FilterChips from "../components/FilterChips";
import QueueBadge from "../components/QueueBadge";
import Icon from "../components/Icon";
import { VendorCover } from "../components/FoodArt";

// Screen 2: Vendor menu. Banner + category tabs + one-tap Add on every item.

const CATEGORIES = ["All", "Rice", "Snacks", "Drinks"];

export default function VendorMenu() {
  const { id } = useParams<{ id: string }>();
  const [vendor, setVendor] = useState<(Vendor & { menu: MenuItem[] }) | null>(null);
  const [failed, setFailed] = useState(false);
  const [category, setCategory] = useState("All");

  useEffect(() => {
    if (!id) return;
    setFailed(false);
    api
      .getVendor(id)
      .then(setVendor)
      .catch((e) => {
        console.error(e);
        setFailed(true);
      });
  }, [id]);

  const back = (
    <Link to="/#vendors" className="btn-secondary btn-small">
      <Icon name="back" size={16} /> All vendors
    </Link>
  );

  if (!vendor) {
    return (
      <section className="wrap page">
        {back}
        {failed ? <p role="alert">Couldn’t load this menu. Please try again.</p> : <p role="status">Loading menu…</p>}
      </section>
    );
  }

  const items =
    category === "All"
      ? vendor.menu
      : vendor.menu.filter((m) => m.category === category.toLowerCase());

  return (
    <section className="wrap page">
      {back}
      <header className="menu-head">
        <div className="cover-box">
          <VendorCover vendor={vendor} />
          <QueueBadge level={vendor.queueLevel} />
        </div>
        <div>
          <h1>{vendor.name}</h1>
          <p className="menu-facts">
            <span>
              <Icon name="star" size={16} /> {vendor.rating.toFixed(1)} rating
            </span>
            <span>
              <Icon name="clock" size={16} /> {vendor.isOpen ? `Open · ${vendor.hours}` : "Closed"}
            </span>
            <span>
              <Icon name="zap" size={16} /> About {vendor.etaMinutes} min
            </span>
          </p>
          {!vendor.isOpen && <p className="note">This vendor is closed right now, so it can’t take orders.</p>}
        </div>
      </header>
      <FilterChips options={CATEGORIES} selected={category} onSelect={setCategory} />
      {items.length === 0 && <p role="status">Nothing in this category yet.</p>}
      <div className="grid-2">
        {items.map((item) => (
          <MenuItemCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
