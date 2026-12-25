# CampusEats — Backend

Node.js + Express (TypeScript). REST API for CampusEats. It runs against one of
three data stores, picked by `DATABASE_URL`:

| `DATABASE_URL` | Store | Notes |
|---|---|---|
| unset | `data/mock.ts` in-memory arrays | default — the design's mock-ups, no setup |
| `postgres://…` | PostgreSQL via `pg` | load `database/schema.sql` + `seed.sql` first |
| `sqlite:./file.db` / `sqlite::memory:` | SQLite via `node:sqlite` | Node 22.5+, no deps; creates + seeds on first run |

All three implement the same `Store` interface (`src/data/store.ts`), so routes
and the JSON contract are identical whichever you pick.

## Run

```bash
npm install
cp .env.example .env
npm run dev          # http://localhost:4000
```

Health check: `GET http://localhost:4000/api/health`

### Against SQLite (campus machine, no Postgres)

```bash
# backend/ — no server install needed, Node 22.5+ only
DATABASE_URL=sqlite:./campuseats.sqlite npm run dev
```
The file is created, schema'd (`database/schema.sqlite.sql`) and seeded from
`database/seed.sql` if it doesn't exist yet.

### Against PostgreSQL

```bash
createdb campuseats
psql campuseats -f ../database/schema.sql
psql campuseats -f ../database/seed.sql
DATABASE_URL=postgres://user:pass@localhost:5432/campuseats npm run dev
```

## Endpoints

| Method | Path                      | Body / query                     | Returns             |
|--------|---------------------------|----------------------------------|---------------------|
| GET    | `/api/vendors`            | `?q=&category=`                  | `Vendor[]`          |
| GET    | `/api/vendors/:id`        | —                                | `Vendor & { menu }` |
| GET    | `/api/vendors/:id/menu`   | `?all=1` for the vendor's hidden items too | `MenuItem[]` |
| POST   | `/api/vendors/:id/menu`   | `{ name, priceGhs, category, imageUrl?, hidden? }` | `MenuItem` |
| PATCH  | `/api/vendors/:id/menu/:itemId` | any of the POST fields     | `MenuItem`          |
| POST   | `/api/orders`             | `{ vendorId, items, note, pickupTime }` | `Order`      |
| GET    | `/api/orders`             | —                                | `Order[]`           |
| GET    | `/api/orders/:id`         | —                                | `Order`             |
| PATCH  | `/api/orders/:id/status`  | `{ status }`                     | `Order`             |

`POST /api/orders` ignores the client's `priceGhs`/`name`: each line is resolved
against the vendor's live, visible menu (unknown items, hidden items, items from
another vendor and bad quantities get a `400`), and the serverside price is used
for the subtotal. `serviceFeeGhs` is always GHS 2.

### Smoke test

With the server running: `npm run smoke` (uses Node 18+ `fetch`, no deps).

### Example: place an order

```bash
curl -X POST http://localhost:4000/api/orders \
  -H "Content-Type: application/json" \
  -d '{"vendorId":"tech-junction","items":[{"menuItemId":"jollof-chicken","name":"Jollof & Chicken","priceGhs":35,"quantity":2}],"pickupTime":"ASAP (about 15 min)"}'
```

The server generates the order id (`CE-####`) and a 3-digit pickup code.

## Structure

```
src/
├── server.ts            Starts the HTTP server
├── app.ts               Express app, middleware, route mounting
├── routes/
│   ├── index.ts         Combines all routers under /api
│   ├── vendors.ts       Vendor directory + menus (+ menu manager POST/PATCH)
│   └── orders.ts        Place, list, track, update status
├── data/
│   ├── mock.ts          In-memory seed data (DATABASE_URL unset)
│   └── store.ts         Store interface + Postgres / SQLite / mock backends
├── scripts/smoke.cjs    End-to-end smoke test (npm run smoke)
├── middleware/
│   └── errorHandler.ts  Central error + 404 handling
└── types.ts             Shared types (kept in sync with frontend/src/types)
```

## The store layer

`src/data/store.ts` exposes `getStore()` returning a `Store` with
`listVendors / getVendor / listMenu / getMenuItem / createMenuItem /
updateMenuItem / listOrders / getOrder / createOrder / updateOrderStatus`.
Routes only call those methods — no route touches arrays or SQL directly.

- **mock** — wraps the arrays in `data/mock.ts` (same behaviour as before).
- **PostgreSQL** — `pg` Pool, parameterised queries, `orders` + `order_items`
  written in one transaction.
- **SQLite** — `node:sqlite` (`DatabaseSync`), same schema shape via
  `database/schema.sqlite.sql` (`SERIAL` → `INTEGER PRIMARY KEY AUTOINCREMENT`,
  booleans as 0/1).

New tables/columns go in both `database/schema.sql` and
`database/schema.sqlite.sql`, then in the matching backend in `store.ts`.
