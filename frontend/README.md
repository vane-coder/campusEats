# CampusEats — Frontend

React + Vite + TypeScript. Student and vendor screens from the design document.

## Run

```bash
npm install
cp .env.example .env     # set VITE_API_URL if your backend isn't on :4000
npm run dev              # http://localhost:5173
```

## Structure

```
src/
├── main.tsx            App entry
├── App.tsx             Router + layout shell
├── styles/
│   ├── tokens.css      Colour, type, spacing tokens (from design doc)
│   └── global.css      Base element + layout styles
├── types/index.ts      Shared TypeScript types (Vendor, MenuItem, Order...)
├── api/client.ts       Thin fetch wrapper around the backend
├── context/
│   └── CartProvider.tsx  Cart state shared across pages (React Context)
├── components/         Reusable UI (from the "Reusable React components" table)
│   ├── NavBar.tsx / BottomNav.tsx
│   ├── SearchBar.tsx / FilterChips.tsx
│   ├── VendorCard.tsx
│   ├── MenuItemCard.tsx
│   ├── OrderStatusStepper.tsx
│   ├── VendorOrderCard.tsx
│   └── MenuForm.tsx
└── pages/              One file per route
    ├── Home.tsx            /          vendor directory
    ├── VendorMenu.tsx      /vendors/:id
    ├── Cart.tsx            /cart
    ├── Orders.tsx          /orders
    ├── OrderTracking.tsx   /orders/:id
    └── VendorDashboard.tsx /vendor
```

## Notes for the team

- Most components are **stubs with the right props and structure** — fill in the
  JSX/markup against the mock-ups in `docs/`. `VendorCard`, `MenuItemCard` and
  `OrderStatusStepper` have fuller examples to copy the pattern from.
- Use the CSS tokens (`var(--jollof)`, etc.) — don't hard-code hex values.
- Mobile first: design at 360px, then enhance at the tablet/desktop breakpoints.
