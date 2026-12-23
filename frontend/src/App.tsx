import { Routes, Route } from "react-router-dom";
import NavBar from "./components/NavBar";
import BottomNav from "./components/BottomNav";
import Home from "./pages/Home";
import VendorMenu from "./pages/VendorMenu";
import Cart from "./pages/Cart";
import Orders from "./pages/Orders";
import OrderTracking from "./pages/OrderTracking";
import VendorDashboard from "./pages/VendorDashboard";

/**
 * App shell: top nav (tablet/desktop), routed page, bottom nav (mobile).
 * Routes match the site map in the design document.
 */
export default function App() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <NavBar />
      <main id="main" className="page">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/vendors/:id" element={<VendorMenu />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/:id" element={<OrderTracking />} />
          <Route path="/vendor" element={<VendorDashboard />} />
        </Routes>
      </main>
      <BottomNav />
    </>
  );
}
