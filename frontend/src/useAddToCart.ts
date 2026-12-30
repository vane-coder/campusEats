import type { MenuItem } from "./types";
import { useCart } from "./context/CartProvider";
import { toast } from "./components/Toast";

/** Adds an item to the cart and tells the student what happened. */
export function useAddToCart() {
  const cart = useCart();

  return (item: MenuItem) => {
    const switching = cart.count > 0 && cart.vendorId !== item.vendorId;
    cart.add(item);
    toast(switching ? `New cart started with ${item.name}: one vendor per order` : `${item.name} added`);
  };
}
