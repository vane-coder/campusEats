import { NavLink } from "react-router-dom";

// Bottom navigation for mobile (thumb reach). Four tabs: Home, Search, Cart, Orders.
// TODO (frontend team): show only below the tablet breakpoint via CSS; add icons.

const tabs = [
  { to: "/", label: "Home", end: true },
  { to: "/search", label: "Search" },
  { to: "/cart", label: "Cart" },
  { to: "/orders", label: "Orders" },
];

export default function BottomNav() {
  return (
    <nav
      aria-label="Primary"
      style={{
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        background: "var(--white)",
        borderTop: "1px solid #eee",
        display: "flex",
        justifyContent: "space-around",
      }}
    >
      {tabs.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          end={t.end}
          style={({ isActive }) => ({
            padding: "12px",
            minHeight: "var(--tap)",
            textDecoration: "none",
            fontSize: "var(--fs-caption)",
            color: isActive ? "var(--jollof)" : "var(--slate)",
            fontWeight: isActive ? 600 : 400,
          })}
        >
          {t.label}
        </NavLink>
      ))}
    </nav>
  );
}
