import type { CSSProperties } from "react";
import type { MenuCategory, MenuItem, Vendor } from "../types";

// Drawings that stand in for photos. A vendor or item with an imageUrl shows its photo instead.

const COVERS = [
  ["#C2410C", "#7C2D12"],
  ["#15803D", "#14532D"],
  ["#B45309", "#78350F"],
  ["#9F1239", "#4C0519"],
  ["#0F766E", "#134E4A"],
];

const FOOD_COLOURS: Record<MenuCategory, string[][]> = {
  rice: [
    ["#E8590C", "#FBBF24", "#15803D"],
    ["#92400E", "#FDE68A", "#DC2626"],
    ["#F59E0B", "#FFF7ED", "#16A34A"],
  ],
  snacks: [
    ["#D97706", "#FDE68A", "#92400E"],
    ["#B45309", "#F59E0B", "#65A30D"],
    ["#EA580C", "#FACC15", "#BE123C"],
  ],
  drinks: [
    ["#BE123C", "#FB7185"],
    ["#0284C7", "#7DD3FC"],
    ["#78350F", "#C08457"],
  ],
};

/** The same name always gets the same colours. */
function pick<T>(options: T[], name: string): T {
  let hash = 1639;
  for (const letter of name) hash = (hash * 33 + letter.charCodeAt(0)) % 100_003;
  return options[hash % options.length];
}

export function FoodArt({ name, category, size }: { name: string; category: MenuCategory; size: number }) {
  const [a, b, c] = pick(FOOD_COLOURS[category], name);

  return (
    <svg className="food-art" width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <ellipse cx="60" cy="108" rx="40" ry="6" fill="rgba(0,0,0,.2)" />
      {category === "drinks" ? (
        <>
          <path d="M70 34 80 6" stroke="#F5B301" strokeWidth="5" strokeLinecap="round" />
          <path d="M34 26h52l-7 78a6 6 0 0 1-6 5H47a6 6 0 0 1-6-5z" fill="#fff" opacity=".92" />
          <path d="M38 42h44l-5.5 59a4 4 0 0 1-4 3.500H47.500a4 4 0 0 1-4-3.500z" fill={a} />
          <path d="M38 42h44l-1.2 13H39.200z" fill={b} />
          <rect x="48" y="50" width="13" height="13" rx="3" fill="#fff" opacity=".45" transform="rotate(12 54 56)" />
          <rect x="62" y="64" width="11" height="11" rx="3" fill="#fff" opacity=".3" transform="rotate(-14 67 69)" />
        </>
      ) : (
        <>
          <circle cx="60" cy="58" r="47" fill="#fff" />
          <circle cx="60" cy="58" r="38" fill="#F6EEE6" />
          <circle cx="50" cy="57" r="22" fill={a} />
          <circle cx="76" cy="67" r="13" fill={b} />
          <circle cx="69" cy="40" r="10" fill={c} />
          <g fill="#fff" opacity=".4">
            <circle cx="42" cy="50" r="3" />
            <circle cx="53" cy="46" r="2" />
            <circle cx="57" cy="60" r="2.5" />
            <circle cx="45" cy="65" r="2" />
            <circle cx="80" cy="63" r="3" />
          </g>
          <path d="M60 24c4 4 4 8 0 12" stroke={c} strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

// Dishes with a photo in frontend/public/food, named after the dish's id.
const PHOTOS = [
  "jollof-chicken",
  "waakye-special",
  "fried-rice-egg",
  "sobolo-500",
  "banku-tilapia",
  "kenkey-fish",
  "chicken-kebab",
  "bofrot-5",
  "bottled-water",
  "egg-sandwich",
  "rice-stew",
  "chocolate-milk",
  "fruit-salad",
  "plantain-chips",
];

/** Where a menu item's photo is, if it has one. */
export function photoOf(item: MenuItem): string | undefined {
  return item.imageUrl || (PHOTOS.includes(item.id) ? `/food/${item.id}.jpg` : undefined);
}

/** A menu item's photo, or its drawing. */
export function ItemPicture({ item, size }: { item: MenuItem; size: number }) {
  const photo = photoOf(item);
  if (photo) return <img src={photo} alt="" loading="lazy" />;
  return <FoodArt name={item.name} category={item.category} size={size} />;
}

// Canteens with a logo in frontend/public/canteens, named after the canteen's id.
const LOGOS = ["tech-junction", "brunei-food-court", "unity-hall-joint"];

/** The coloured banner on a vendor's card and menu page. */
export function VendorCover({ vendor }: { vendor: Vendor }) {
  const [from, to] = pick(COVERS, vendor.id);
  const initials = vendor.name
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("");

  return (
    <div className="cover" style={{ "--from": from, "--to": to } as CSSProperties} aria-hidden="true">
      {vendor.imageUrl ? (
        <img src={vendor.imageUrl} alt="" loading="lazy" />
      ) : LOGOS.includes(vendor.id) ? (
        <img src={`/canteens/${vendor.id}.svg`} alt="" style={{ objectFit: "contain" }} />
      ) : (
        <>
          <span className="cover-initials">{initials}</span>
          <FoodArt name={vendor.name} category="rice" size={140} />
        </>
      )}
    </div>
  );
}
