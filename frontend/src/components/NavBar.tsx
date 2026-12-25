import { Link } from "react-router-dom";

// Top navigation (shown on tablet/desktop). On mobile, BottomNav is used instead.
// TODO (frontend team): hide on mobile via CSS media query, add cart count badge.

export default function NavBar() {
  return (
    <header
      style={{
        background: "var(--jollof)",
        color: "var(--white)",
        padding: "var(--space-2)",
      }}
    >
      <nav
        className="page"
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: 0 }}
      >
        <Link to="/" style={{ color: "var(--white)", fontFamily: "var(--font-head)", fontWeight: 700, textDecoration: "none", fontSize: "var(--fs-h2)" }}>
          CampusEats
        </Link>
        {/* TODO: nav links (Search, Cart, Orders) for tablet/desktop */}
      </nav>
    </header>
  );
}
