// Smoke test for the CampusEats mock API. Run with: node scripts/smoke.cjs
// Assumes the server is running on http://localhost:4000 (or API_BASE).
// Uses only Node 18+ globals (fetch) — no dependencies.

const BASE = process.env.API_BASE ?? "http://localhost:4000/api";

let passed = 0;
let failed = 0;

async function call(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { status: res.status, body: json };
}

function check(name, cond, detail) {
  if (cond) {
    passed++;
    console.log(`  ok   ${name}`);
  } else {
    failed++;
    console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

(async () => {
  console.log(`Smoke testing ${BASE}\n`);

  // health
  const health = await call("GET", "/health");
  check("health 200", health.status === 200 && health.body.ok === true);

  // vendors
  const vendors = await call("GET", "/vendors");
  check("vendors 200 + array", vendors.status === 200 && Array.isArray(vendors.body) && vendors.body.length === 3);

  const bySearch = await call("GET", "/vendors?q=brunei");
  check("vendors search q=brunei", bySearch.body.length === 1 && bySearch.body[0].id === "brunei-food-court");

  const byCat = await call("GET", "/vendors?category=rice");
  check("vendors category=rice includes tech-junction", byCat.body.some((v) => v.id === "tech-junction"));

  const vendor = await call("GET", "/vendors/tech-junction");
  check("vendor detail 200 + menu", vendor.status === 200 && Array.isArray(vendor.body.menu) && vendor.body.menu.length === 4);

  const vendor404 = await call("GET", "/vendors/nope");
  check("vendor unknown 404", vendor404.status === 404);

  const menu = await call("GET", "/vendors/tech-junction/menu");
  check("menu 200 + 4 items", menu.status === 200 && menu.body.length === 4);

  // orders: seed
  const orders = await call("GET", "/orders");
  check("orders 200 + seed CE-1042", orders.status === 200 && orders.body.some((o) => o.id === "CE-1042"));

  const order = await call("GET", "/orders/CE-1042");
  check("order CE-1042 200", order.status === 200 && order.body.vendorId === "tech-junction");
  check("order CE-1042 totals", order.body.subtotalGhs === 98 && order.body.totalGhs === 100 && order.body.pickupCode === "472");

  const order404 = await call("GET", "/orders/CE-0000");
  check("order unknown 404", order404.status === 404);

  // orders: create — client tries to underpay
  const created = await call("POST", "/orders", {
    vendorId: "tech-junction",
    items: [{ menuItemId: "jollof-chicken", name: "HACKED", priceGhs: 1, quantity: 2 }],
    pickupTime: "ASAP (about 15 min)",
  });
  check("POST order 201", created.status === 201, `got ${created.status}`);
  check("server ignores client price (35 x 2 = 70, not 2)", created.body.subtotalGhs === 70, `got ${created.body.subtotalGhs}`);
  check("server uses menu name", created.body.items[0].name === "Jollof & Chicken", created.body.items[0].name);
  check("service fee 2 + total 72", created.body.serviceFeeGhs === 2 && created.body.totalGhs === 72);
  check("pickup code is 3 digits", /^\d{3}$/.test(created.body.pickupCode));
  check("new order id CE-1043", created.body.id === "CE-1043", created.body.id);

  const badVendor = await call("POST", "/orders", { vendorId: "nope", items: [{ menuItemId: "x", quantity: 1 }] });
  check("POST order unknown vendor 400", badVendor.status === 400);

  const badItem = await call("POST", "/orders", {
    vendorId: "tech-junction",
    items: [{ menuItemId: "does-not-exist", quantity: 1 }],
  });
  check("POST order unknown item 400", badItem.status === 400);

  const badQty = await call("POST", "/orders", {
    vendorId: "tech-junction",
    items: [{ menuItemId: "jollof-chicken", quantity: 0 }],
  });
  check("POST order quantity 0 → 400", badQty.status === 400);

  const floatQty = await call("POST", "/orders", {
    vendorId: "tech-junction",
    items: [{ menuItemId: "jollof-chicken", quantity: 1.5 }],
  });
  check("POST order fractional quantity → 400", floatQty.status === 400);

  const noItems = await call("POST", "/orders", { vendorId: "tech-junction", items: [] });
  check("POST order empty items → 400", noItems.status === 400);

  const wrongVendorItem = await call("POST", "/orders", {
    vendorId: "brunei-food-court",
    items: [{ menuItemId: "jollof-chicken", quantity: 1 }],
  });
  check("POST order item from another vendor → 400", wrongVendorItem.status === 400);

  // status flow (use the freshly created order so the seed CE-1042 stays untouched)
  const advanced = await call("PATCH", `/orders/${created.body.id}/status`, { status: "preparing" });
  check("PATCH status preparing 200", advanced.status === 200 && advanced.body.status === "preparing");

  const badStatus = await call("PATCH", `/orders/${created.body.id}/status`, { status: "bogus" });
  check("PATCH bogus status → 400", badStatus.status === 400);

  const cancelled = await call("PATCH", `/orders/${created.body.id}/status`, { status: "cancelled" });
  check("PATCH cancelled allowed", cancelled.status === 200 && cancelled.body.status === "cancelled");

  const status404 = await call("PATCH", "/orders/CE-0000/status", { status: "ready" });
  check("PATCH unknown order 404", status404.status === 404);

  // menu manager: public view hides hidden items, all=1 includes them
  const publicMenuBefore = await call("GET", "/vendors/tech-junction/menu");
  check("public menu hides hidden by default", publicMenuBefore.body.every((m) => !m.hidden));

  // POST menu item
  const added = await call("POST", "/vendors/tech-junction/menu", {
    name: "Kelewele",
    priceGhs: 15,
    category: "snacks",
  });
  check("POST menu 201", added.status === 201, `got ${added.status}`);
  check("new menu item id slug", added.body.id === "kelewele" && added.body.priceGhs === 15 && added.body.category === "snacks");

  const dup = await call("POST", "/vendors/tech-junction/menu", { name: "Kelewele", priceGhs: 16, category: "snacks" });
  check("duplicate name gets unique id", dup.status === 201 && dup.body.id === "kelewele-2" && dup.body.priceGhs === 16);

  const badMenu = await call("POST", "/vendors/tech-junction/menu", { name: "", priceGhs: 1, category: "rice" });
  check("empty name → 400", badMenu.status === 400);

  const badCat = await call("POST", "/vendors/tech-junction/menu", { name: "X", priceGhs: 1, category: "dessert" });
  check("bad category → 400", badCat.status === 400);

  const negPrice = await call("POST", "/vendors/tech-junction/menu", { name: "Y", priceGhs: -1, category: "rice" });
  check("negative price → 400", negPrice.status === 400);

  const strPrice = await call("POST", "/vendors/tech-junction/menu", { name: "Z", priceGhs: "5", category: "rice" });
  check("string price → 400", strPrice.status === 400);

  const menu404 = await call("POST", "/vendors/nope/menu", { name: "X", priceGhs: 5, category: "rice" });
  check("POST menu unknown vendor 404", menu404.status === 404);

  // PATCH menu item
  const patched = await call("PATCH", "/vendors/tech-junction/menu/kelewele", { priceGhs: 18, hidden: true });
  check("PATCH menu item", patched.status === 200 && patched.body.priceGhs === 18 && patched.body.hidden === true);

  const allMenu = await call("GET", "/vendors/tech-junction/menu?all=1");
  check("menu?all=1 includes hidden", allMenu.body.length === 6 && allMenu.body.some((m) => m.id === "kelewele" && m.hidden));

  const publicMenu = await call("GET", "/vendors/tech-junction/menu");
  check("public menu excludes hidden item", !publicMenu.body.some((m) => m.id === "kelewele") && publicMenu.body.length === 5);

  const menuItem404 = await call("PATCH", "/vendors/tech-junction/menu/nope", { priceGhs: 1 });
  check("PATCH unknown menu item 404", menuItem404.status === 404);

  const wrongVendorItem404 = await call("PATCH", "/vendors/brunei-food-court/menu/jollof-chicken", { priceGhs: 1 });
  check("PATCH menu item under wrong vendor 404", wrongVendorItem404.status === 404);

  const badPatch = await call("PATCH", "/vendors/tech-junction/menu/kelewele", { priceGhs: -5 });
  check("PATCH negative price 400", badPatch.status === 400);

  // hidden item can't be ordered, even though it's on the vendor's menu
  const hiddenOrder = await call("POST", "/orders", {
    vendorId: "tech-junction",
    items: [{ menuItemId: "kelewele", quantity: 1 }],
  });
  check("hidden item cannot be ordered", hiddenOrder.status === 400);

  // listing reflects created order
  const after = await call("GET", "/orders");
  check("orders list includes CE-1043", after.body.some((o) => o.id === "CE-1043"));

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error("smoke runner crashed:", e);
  process.exit(2);
});
