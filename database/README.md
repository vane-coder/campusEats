# CampusEats — Database

The design document describes a *mock-API capstone*, so the backend currently
serves **in-memory** data. This folder holds a ready-to-use **SQL schema** and
**seed data** for when the team connects a real database.

The SQL is written to work on **PostgreSQL** (recommended) and **MySQL** with
only tiny changes, and can be loaded into **SQLite** for quick local testing.

## Files

| File             | Purpose                                             |
|------------------|-----------------------------------------------------|
| `schema.sql`     | Tables, keys and indexes                            |
| `seed.sql`       | Starter data matching the mock-ups (Tech Junction…) |
| `er-diagram.md`  | Entity-relationship overview                        |

## Load it (PostgreSQL)

```bash
createdb campuseats
psql campuseats -f schema.sql
psql campuseats -f seed.sql
```

## Load it (SQLite, for a quick look)

```bash
sqlite3 campuseats.sqlite ".read schema.sql" ".read seed.sql"
```

## Tables

- **vendors** — one row per canteen/joint (status, rating, queue level, hours)
- **menu_items** — items for sale, linked to a vendor
- **orders** — a placed order (status, pickup code, totals)
- **order_items** — the line items of an order (join between orders and menu_items)

## Connecting the backend

1. Add a driver to `backend/` (e.g. `pg` for PostgreSQL).
2. Read `DATABASE_URL` from `backend/.env`.
3. Replace the arrays in `backend/src/data/mock.ts` with queries — the route
   handlers don't need to change.
