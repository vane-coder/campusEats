# CampusEats — Backend

Node.js + Express (TypeScript). A **mock REST API** that serves in-memory data
matching the design document's mock-ups. No real database is wired up yet — see
[`../database/`](../database) for the schema when the team is ready.

## Run

```bash
npm install
cp .env.example .env
npm run dev          # http://localhost:4000
```

Health check: `GET http://localhost:4000/api/health`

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
├── data/mock.ts         In-memory vendors, menu items, orders (seed data)
├── scripts/smoke.cjs    End-to-end smoke test (npm run smoke)
├── middleware/
│   └── errorHandler.ts  Central error + 404 handling
└── types.ts             Shared types (kept in sync with frontend/src/types)
```

## Swapping in a real database

Replace the arrays in `data/mock.ts` with queries against your database of
choice. The route handlers only touch `data/mock.ts`, so nothing else has to
change. See `database/schema.sql` for a ready-made SQL schema.
