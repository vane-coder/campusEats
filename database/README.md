# CampusEats — Database

The backend serves **in-memory** data by default, and can run against a real
database by setting `DATABASE_URL` (see `backend/README.md`). This folder holds
the SQL schema, seed data and ER notes for both engines.

| Engine | Files | Use |
|---|---|---|
| **PostgreSQL** (default) | `schema.sql`, `seed.sql` | `DATABASE_URL=postgres://…` |
| **SQLite** (local dev / tests) | `schema.sqlite.sql`, `seed.sql` | `DATABASE_URL=sqlite:…` |
| both | `er-diagram.md` | Entity-relationship overview |

`schema.sql` is the source of truth; `schema.sqlite.sql` is the same shape with
the two SQLite differences applied (`SERIAL` → `INTEGER PRIMARY KEY
AUTOINCREMENT`, no boolean literal type). `seed.sql` is shared — it uses 1/0
for booleans, which both engines accept.

## Load it (PostgreSQL)

```bash
createdb campuseats
psql campuseats -f schema.sql
psql campuseats -f seed.sql
```

## Load it (SQLite, for a quick look)

The backend does this automatically on first run when
`DATABASE_URL=sqlite:./file.db` — the file is created, schema'd and seeded if it
doesn't exist yet.

By hand, with the `sqlite3` CLI (if installed):

```bash
sqlite3 campuseats.sqlite ".read schema.sqlite.sql" ".read seed.sql"
```

## Tables

- **vendors** — one row per canteen/joint (status, rating, queue level, hours)
- **menu_items** — items for sale, linked to a vendor
- **orders** — a placed order (status, pickup code, totals)
- **order_items** — the line items of an order (join between orders and menu_items)

## Connecting the backend

Already done — `backend/src/data/store.ts` picks the store from `DATABASE_URL`
(pg / node:sqlite / in-memory mock). Routes call `getStore()`; nothing in a
route handler knows which engine is behind it.
