# Stock client

Frontend for the inventory control system: React, TypeScript, Vite and React Router.
It runs on mock data, so `stock-server` is not needed yet.

```bash
npm install
npm run dev      # start the app
npm run build    # type-check and build
npm run lint
```

## Demo users

| User | Can |
| --- | --- |
| Ana Admin | Manage products, categories, suppliers and users |
| Otto Operator | Record and reverse stock movements |

No password is checked. Data is kept in the browser's `localStorage`; "Reset demo data"
in the menu restores the original.

## Structure

- `src/api/types.ts`: entities and the `Api` interface that pages depend on
- `src/api/stock.ts`: stock calculation and movement rules
- `src/api/mock/`: demo data and a mock that enforces the business rules
- `src/pages/`, `src/components/`: screens and shared pieces

## Connecting the real backend

Write an `Api` implementation that uses `fetch` and export it from `src/api/index.ts`.
Before that works, `stock-server` needs:

- sign-in, and a `/stock-movements` route
- `code`, `categoryId`, `supplierId`, `active`, `currentStock` and `hasMovements` on products
- `role` in user responses and `email` in supplier responses

Two existing responses also need unwrapping or changing: `POST /users` answers
`{ message, user }`, and `PUT /category/:id` answers a database result, not the category.
