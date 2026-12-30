import { useEffect } from "react";
import { Routes, Route, useLocation, useNavigationType } from "react-router-dom";
import NavBar from "./components/NavBar";
import BottomNav from "./components/BottomNav";
import CartBar from "./components/CartBar";
import Footer from "./components/Footer";
import { Toaster } from "./components/Toast";
import Home from "./pages/Home";
import VendorMenu from "./pages/VendorMenu";
import Cart from "./pages/Cart";
import Orders from "./pages/Orders";
import OrderTracking from "./pages/OrderTracking";
import VendorDashboard from "./pages/VendorDashboard";

/**
 * App shell: top nav, routed page, footer, bottom nav (mobile).
 * Routes match the site map in the design document.
 */
export default function App() {
  useScrollOnNavigate();

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <NavBar />
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home key="home" />} />
          <Route path="/search" element={<Home key="search" searching />} />
          <Route path="/vendors/:id" element={<VendorMenu />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/:id" element={<OrderTracking />} />
          <Route path="/vendor" element={<VendorDashboard />} />
        </Routes>
      </main>
      <Footer />
      <CartBar />
      <BottomNav />
      <Toaster />
    </>
  );
}

/** A link opens its page at the top, or at its #section. Back and filters keep the scroll position. */
function useScrollOnNavigate() {
  const { key, hash } = useLocation();
  const type = useNavigationType();

  useEffect(() => {
    if (type !== "PUSH") return;
    const target = hash && document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [key, hash, type]);
}
