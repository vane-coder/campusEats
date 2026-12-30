import { Link } from "react-router-dom";
import { FoodArt } from "./FoodArt";

/** Shown when a page has nothing to list yet. */
export default function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="card empty">
      <FoodArt name="Jollof" category="rice" size={110} />
      <h2>{title}</h2>
      <p>{text}</p>
      <Link to="/#vendors" className="btn-primary">
        Browse vendors
      </Link>
    </div>
  );
}
