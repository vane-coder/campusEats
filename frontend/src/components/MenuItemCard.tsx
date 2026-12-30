import type { MenuItem } from "../types";
import { formatGhs } from "../format";
import { useAddToCart } from "../useAddToCart";
import { ItemPicture } from "./FoodArt";
import Icon from "./Icon";

// MenuItemCard: photo, price and a one-tap Add button (from the design doc).

export default function MenuItemCard({ item }: { item: MenuItem }) {
  const add = useAddToCart();

  return (
    <article className="card menu-item">
      <div>
        <h3>{item.name}</h3>
        {item.unconfirmed && <p className="caption">Sample item, not yet confirmed by the vendor</p>}
        <span className="price">{formatGhs(item.priceGhs)}</span>
      </div>
      <div className="tile">
        <ItemPicture item={item} size={76} />
        <button className="round-btn" onClick={() => add(item)} aria-label={`Add ${item.name} to cart`}>
          <Icon name="plus" />
        </button>
      </div>
    </article>
  );
}
