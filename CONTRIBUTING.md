# Contributing — Group 45 workflow

We are 8 people working in parallel, so a little discipline keeps `main` always
working. Please read this once before your first push.

## Branches

- **`main`** — always runnable. No one pushes directly to it.
- **`dev`** — integration branch. Feature branches merge here first.
- **feature branches** — branch off `dev`, named by area and task:

  ```
  frontend/vendor-card
  frontend/cart-page
  backend/orders-endpoint
  backend/vendor-routes
  database/schema
  docs/design-tokens
  ```

## Day-to-day

```bash
git checkout dev
git pull
git checkout -b frontend/vendor-card    # your branch
# ...work, commit in small steps...
git push -u origin frontend/vendor-card
```

Then open a Pull Request into `dev` on GitHub. At least **one teammate reviews**
before merge. QA (Elikem, Kwaku) checks the `dev` build before we merge `dev` → `main`.

## Commit messages

Keep them short and in the present tense, prefixed with the area:

```
frontend: add VendorCard with queue badge
backend: add POST /api/orders
database: add orders + order_items tables
```

## Who owns what (starting point — not a hard wall)

| Folder      | Primary owners             |
|-------------|----------------------------|
| `frontend/` | Nicholas, Yorke, Benedict  |
| `backend/`  | Yoofi, Elikem, Ronny       |
| `database/` | Back-end team + Vanessa (schema review) |
| design, `docs/` | Vanessa, Ciel          |
| CI, QA, releases | Elikem, Kwaku Bempong |

## Before you open a PR

1. `npm run lint` passes in the folder you changed.
2. The app still runs (`npm run dev`).
3. You did **not** commit `node_modules/` or a real `.env`.
