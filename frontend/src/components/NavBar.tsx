import { useEffect, useRef } from "react";
import { Link, NavLink } from "react-router-dom";
import { useCart } from "../context/CartProvider";
import Icon from "./Icon";

// Top of every page: scrolling announcements, then the sticky navigation.
// On mobile the links are hidden and BottomNav is used instead.

const NEWS = [
  "Order ahead, skip the queue",
  "Pickup in about 15 minutes",
  "See queue levels before you go",
  "Track your order in real time",
  "No delivery fees, ever",
];

export default function NavBar() {
  const { count } = useCart();

  return (
    <>
      <ScrollProgress />
      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[...NEWS, ...NEWS].map((text, i) => (
            <span key={i}>{text}</span>
          ))}
        </div>
      </div>
      <header className="nav">
        <div className="wrap">
          <Link to="/" className="logo" aria-label="CampusEats home">
            <span className="logo-mark">
              <Icon name="fork" />
            </span>
            CampusEats
          </Link>
          <nav className="nav-links" aria-label="Main">
            <NavLink to="/" end>
              Home
            </NavLink>
            <Link to="/#vendors">Vendors</Link>
            <NavLink to="/cart">
              Cart
              {count > 0 && (
                <span key={count} className="count-badge">
                  {count}
                </span>
              )}
            </NavLink>
            <NavLink to="/orders">My orders</NavLink>
            <NavLink to="/vendor">For vendors</NavLink>
          </nav>
          <span className="campus">
            <Icon name="pin" size={16} />
            KNUST Campus
          </span>
        </div>
      </header>
    </>
  );
}

/** The thin line across the top that fills as you scroll. */
function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      const { scrollHeight } = document.documentElement;
      const progress = window.scrollY / Math.max(1, scrollHeight - window.innerHeight);
      if (ref.current) ref.current.style.transform = `scaleX(${progress})`;
    };
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return <div ref={ref} className="scroll-progress" aria-hidden="true" />;
}
