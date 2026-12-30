import { Link } from "react-router-dom";
import Icon from "./Icon";

const DISHES = [
  "Jollof & Chicken",
  "Waakye Special",
  "Banku & Tilapia",
  "Kenkey & Fish",
  "Chicken Kebab",
  "Fried Rice & Egg",
  "Sobolo",
  "Bofrot",
];

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-dishes" aria-hidden="true">
        <div className="marquee-track">
          {[...DISHES, ...DISHES].map((dish, i) => (
            <span key={i}>{dish}</span>
          ))}
        </div>
      </div>
      <div className="wrap footer-grid">
        <div>
          <span className="logo">
            <span className="logo-mark">
              <Icon name="fork" />
            </span>
            CampusEats
          </span>
          <p>
            The easiest way to order from campus canteens and food joints. Browse menus, pre-order and collect when
            it’s ready.
          </p>
        </div>
        <nav aria-label="Students">
          <h2>Students</h2>
          <Link to="/#vendors">Browse vendors</Link>
          <Link to="/orders">Track an order</Link>
          <Link to="/cart">Your cart</Link>
        </nav>
        <nav aria-label="Vendors">
          <h2>For vendors</h2>
          <Link to="/vendor">Vendor dashboard</Link>
        </nav>
      </div>
      <div className="wrap footer-base">
        <span>© 2026 CampusEats. CSM 399 Capstone Project, Group 45, KNUST.</span>
        <span>Prototype with sample data</span>
      </div>
    </footer>
  );
}
