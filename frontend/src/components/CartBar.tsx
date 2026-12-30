import { Link, useLocation } from "react-router-dom";
import { useCart } from "../context/CartProvider";
import { formatGhs } from "../format";
import Icon from "./Icon";

// CartBar: floating shortcut to the cart while browsing vendors and menus.

export default function CartBar() {
  const { count, subtotalGhs } = useCart();
  const { pathname } = useLocation();
  const browsing = pathname === "/" || pathname === "/search" || pathname.startsWith("/vendors/");

  if (!count || !browsing) return null;

  return (
    <Link to="/cart" className="btn-primary cart-bar">
      <span>
        <Icon name="cart" size={18} /> {count} {count === 1 ? "item" : "items"}
      </span>
      <span>View cart · {formatGhs(subtotalGhs)}</span>
    </Link>
  );
}
