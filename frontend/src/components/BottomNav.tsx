import { NavLink } from "react-router-dom";
import { useCart } from "../context/CartProvider";
import Icon, { type IconName } from "./Icon";

// Bottom navigation for mobile (thumb reach). Four tabs: Home, Search, Cart, Orders.
// Hidden from the tablet breakpoint up, where NavBar shows the links.

const TABS: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: "/", label: "Home", icon: "home", end: true },
  { to: "/search", label: "Search", icon: "search" },
  { to: "/cart", label: "Cart", icon: "cart" },
  { to: "/orders", label: "Orders", icon: "bag" },
];

export default function BottomNav() {
  const { count } = useCart();

  return (
    <nav className="tabs" aria-label="Primary">
      {TABS.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.end}>
          <Icon name={t.icon} size={22} />
          {t.label}
          {t.to === "/cart" && count > 0 && (
            <span key={count} className="count-badge">
              {count}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
