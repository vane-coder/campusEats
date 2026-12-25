# CampusEats 🍲

A responsive campus food **pre-ordering** web app for KNUST students. Find food,
check prices and queue levels, and pre-order from your phone between lectures —
goal: from opening the app to a placed order in under a minute.

> CSM 399 Capstone Project · Group 45 · KNUST, College of Science

---

## Repository layout

```
campuseats/
├── frontend/     React web app (student + vendor screens)
├── backend/      Node + Express mock REST API
├── database/     SQL schema, seed data and ER notes
├── docs/         Design document and design tokens
└── .github/      CI workflow + PR template
```

Each folder has its own `README.md` with setup steps for that part.

## Tech stack

| Layer      | Choice | Source |
|------------|--------|--------|
| Frontend   | React + Vite + TypeScript, React Router, Context API (cart), plain CSS (Grid/Flexbox) | **Specified in the design document** |
| Fonts      | Poppins (headings) + Inter (body), from Google Fonts | Specified in the design document |
| Backend    | Node.js + Express (TypeScript) — REST API | *Default — see note below* |
| Database   | SQL — PostgreSQL (`pg`), SQLite (`node:sqlite`), or in-memory mock, picked by `DATABASE_URL` | *Default — see note below* |

> **Note on the backend/database choice.** The design document specifies the
> **frontend** stack and design system in full, and describes the backend only as a
> *"mock-API capstone"* with pickup codes instead of online payment. It does **not**
> name a backend framework or a database engine. We scaffolded Node + Express and a
> plain SQL schema because they pair cleanly with a React frontend and are easy for
> the whole team to run. **If the team prefers something else (e.g. Spring Boot +
> MySQL, or Flask + PostgreSQL), only the `backend/` and `database/` folders change —
> the frontend and the API contract below stay the same.**

## Core features (from the design)

- **Student:** vendor directory with search + category filters, live queue level,
  vendor menus, cart, checkout with pickup time, order tracking with pickup code.
- **Vendor:** dashboard with incoming-order queue, one-tap status buttons, menu
  manager, daily summary.
- Order status: `received → preparing → ready → collected` (never shown by colour
  alone — always a label + icon too).

## API contract (routes the frontend expects)

| Method | Endpoint                | Purpose                         |
|--------|-------------------------|---------------------------------|
| GET    | `/api/vendors`          | List vendors (search, category) |
| GET    | `/api/vendors/:id`      | One vendor + its menu           |
| GET    | `/api/vendors/:id/menu` | Menu items for a vendor (`?all=1` includes hidden) |
| POST   | `/api/vendors/:id/menu` | Vendor adds a menu item         |
| PATCH  | `/api/vendors/:id/menu/:itemId` | Vendor edits/hides a menu item |
| POST   | `/api/orders`           | Place an order                  |
| GET    | `/api/orders`           | A student's orders              |
| GET    | `/api/orders/:id`       | Track one order                 |
| PATCH  | `/api/orders/:id/status`| Vendor updates order status     |

See `backend/README.md` for request/response shapes.

## Getting started

```bash
# 1. Backend (terminal 1)
cd backend && npm install && npm run dev      # http://localhost:4000

# 2. Frontend (terminal 2)
cd frontend && npm install && npm run dev     # http://localhost:5173
```

The frontend reads the API base URL from `frontend/.env` (`VITE_API_URL`).

**Database.** With no `DATABASE_URL` the API serves the in-memory mock data.
To run against a real database, set `DATABASE_URL` in `backend/.env`:

```bash
# SQLite (Node 22.5+, no server install) — file created + seeded on first run
DATABASE_URL=sqlite:./campuseats.sqlite

# PostgreSQL — load database/schema.sql then database/seed.sql first
DATABASE_URL=postgres://user:pass@localhost:5432/campuseats
```

See `backend/README.md` → "The store layer" and `database/README.md`.

## Team · Group 45

| Role                | Members                     |
|---------------------|-----------------------------|
| Project Manager     | Kwaku Bempong               |
| Front-End Developer | Nicholas, Yorke, Benedict   |
| Back-End Developer  | Yoofi, Elikem, Ronny        |
| UI/UX Developer     | Vanessa, Ciel               |
| QA Engineer         | Elikem, Kwaku Bempong       |

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for the branch and pull-request workflow.
