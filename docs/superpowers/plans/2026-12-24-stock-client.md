# Stock Client Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Changed 2026-12-24:** built without automated tests at the user's request. Ignore the Vitest steps; their cases still describe the intended rules.

**Goal:** A simple inventory frontend covering the full Notion model, running on browser-stored mock data.

**Architecture:** Pages call a typed `api` object. Today it is a mock enforcing the business rules over localStorage; later an HTTP version implements the same `Api` interface. Stock arithmetic lives in pure functions.

**Tech Stack:** React 19, TypeScript, Vite, plain CSS, react-router, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-24-stock-client-design.md`

## Global Constraints

- Only new packages: `react-router` (runtime), `vitest` (dev).
- Do not modify `stock-server`.
- UI in English. Works at phone width, by keyboard, in light and dark mode.
- Pages import from `src/api`, never from `src/api/mock`.
- `stock-client` is not a git repository, so tasks end with a check, not a commit.
- Every task ends with `npm run build && npm run lint` passing.

## Review Focus

1. Reversing an IN whose units already left: rejected, stock never goes negative (Task 1).
2. Same CNPJ typed with/without punctuation, or same email in other case: duplicate (Task 2).
3. Quantity of 0, negative, or fractional: rejected (Task 1).
4. Corrupt or outdated localStorage: app loads the seed data, no blank page (Task 2).
5. Admin changing their own role: rejected, so nobody locks themselves out (Task 2).

## File Structure

| File | Responsibility |
| --- | --- |
| `src/api/types.ts` | Entities, inputs, `Api` interface, `ApiError` |
| `src/api/index.ts` | Exports `api`; the one place to swap mock for HTTP |
| `src/api/mock/{stock,seed,store,mockApi}.ts` | Stock rules, demo data, persistence, API rules |
| `src/auth/{context.ts,AuthProvider.tsx}` | Current user, sign in/out |
| `src/components/{Layout,Modal,ui}.tsx` | Navigation shell, dialog, small shared pieces |
| `src/hooks/useLoad.ts` | Load/reload with loading and error state |
| `src/pages/*.tsx` | One file per screen |

---

### Task 1: Types and stock rules

**Files:** Create `src/api/types.ts`, `src/api/mock/stock.ts`, `src/api/mock/stock.test.ts`; modify `package.json` (add packages, `"test": "vitest run"`).

**Interfaces, produces:**

```ts
type Role = 'ADMIN' | 'OPERATOR'
type MovementType = 'IN' | 'OUT'
interface Category { id: number; name: string; description: string }
interface Supplier { id: number; name: string; cnpj: string; phone: string; email: string }
interface User { id: number; name: string; email: string; role: Role }
interface Product { id: number; code: string; name: string; price: number; minimumStock: number;
  active: boolean; categoryId: number; supplierId: number; currentStock: number; hasMovements: boolean }
interface StockMovement { id: number; productId: number; userId: number; type: MovementType;
  quantity: number; occurredAt: string; note: string; reversalOfId: number | null }
type CategoryInput = Omit<Category, 'id'>
type SupplierInput = Omit<Supplier, 'id'>
type ProductInput = Omit<Product, 'id' | 'currentStock' | 'hasMovements'>
type UserInput = Omit<User, 'id'> & { password: string }   // blank on edit = unchanged
interface MovementInput { productId: number; type: MovementType; quantity: number; note: string }
class ApiError extends Error { status: number }            // 400, 401, 403, 404, 409
interface Crud<T, I> { list(): Promise<T[]>; create(i: I): Promise<T>;
  update(id: number, i: I): Promise<T>; remove(id: number): Promise<void> }
interface Api {
  categories: Crud<Category, CategoryInput>; suppliers: Crud<Supplier, SupplierInput>
  products: Crud<Product, ProductInput>; users: Crud<User, UserInput>
  movements: { list(): Promise<StockMovement[]>; create(i: MovementInput): Promise<StockMovement>;
    reverse(id: number): Promise<StockMovement> }
  session: { demoUsers(): Promise<User[]>; current(): Promise<User | null>;
    signIn(userId: number): Promise<User>; signOut(): Promise<void> }
  resetDemoData(): Promise<void> }
// stock.ts
currentStock(movements: StockMovement[], productId: number): number
isLowStock(p: Pick<Product, 'currentStock' | 'minimumStock'>): boolean
assertCanMove(movements: StockMovement[], input: Pick<MovementInput, 'productId' | 'type' | 'quantity'>): void
```

- [ ] **Step 1:** Install the packages; write failing tests:
  - `IN 10, OUT 4` gives `6`; another product's movements are ignored; no movements gives `0`.
  - `isLowStock` at minimum 5: stock 5 and 4 true, 6 false.
  - `assertCanMove` with stock 6: OUT 6 passes; OUT 7 throws `ApiError` 400; quantities `0`, `-1`, `1.5`, `NaN` throw 400 for IN and OUT.
- [ ] **Step 2:** Run `npm test`; expect failure (missing module).
- [ ] **Step 3:** Implement both files. `ApiError` declares fields explicitly (`erasableSyntaxOnly` forbids parameter properties).
- [ ] **Step 4:** Run `npm test`; expect pass.

### Task 2: Mock API

**Files:** Create `src/api/mock/{seed,store,mockApi}.ts`, `src/api/index.ts`, `src/api/mock/mockApi.test.ts`.

**Interfaces:** Consumes Task 1. Produces `createMockApi(storage: Pick<Storage, 'getItem' | 'setItem'>, delayMs?: number): Api` and `api: Api`.

Seed: 2 users (`Ana Admin`, `Otto Operator`), 4 categories, 3 suppliers, 8 products (one inactive, one without movements, at least two low on stock), about 20 movements over the past 14 days that never go negative. Storage key `stock-client:v1`. No password is ever stored.

- [ ] **Step 1:** Write failing tests using an in-memory storage and `delayMs = 0`:
  - Signed out: `products.list()` rejects 401.
  - Operator: `products.create` rejects 403. Admin: `movements.create` rejects 403.
  - Operator can list products, categories, suppliers, users and movements (needed for names).
  - OUT above stock rejects 400 and adds nothing; a valid IN raises `currentStock` and records the signed-in user.
  - `reverse` of OUT 3 creates IN 3 with `reversalOfId`; second reverse rejects 409; reversing a reversal rejects 409; reversing an IN whose stock is gone rejects 400.
  - New movement on an inactive product rejects 400; reversal there works.
  - Duplicate product code (trimmed, any case), CNPJ (digits only compared), supplier email and user email (any case) reject 409; updating a record with its own values passes.
  - Updating a supplier's CNPJ rejects 400, matching the backend's update contract.
  - Deleting a product with movements, a category/supplier with products, or a user with movements rejects 409; unreferenced ones delete.
  - Deleting yourself or changing your own role rejects 409.
  - New user with a 5-character password rejects 400; stored JSON never contains the password.
  - Blank names, negative price and fractional or negative `minimumStock` reject 400.
  - Data survives a second `createMockApi` on the same storage; storage holding `'{broken'` or `'{}'` loads the seed; `resetDemoData` restores it and signs out.
- [ ] **Step 2:** Run `npm test`; expect failure.
- [ ] **Step 3:** Implement. Return copies, never stored objects. `index.ts` exports `createMockApi(localStorage, 200)` with a comment listing the routes: `/products`, `/category`, `/supplier`, `/users`, `/stock-movements`.
- [ ] **Step 4:** Run `npm test`; expect pass.

### Task 3: Shell, sign-in and dashboard

**Files:** Create `src/auth/*`, `src/hooks/useLoad.ts`, `src/components/*`, `src/pages/{SignInPage,DashboardPage}.tsx`; rewrite `src/App.tsx`, `src/index.css`; modify `index.html` (title `Stock control`); delete `src/App.css` and the starter images in `src/assets`.

**Interfaces, produces:**

```ts
useAuth(): { user: User | null; signIn(id: number): Promise<void>; signOut(): Promise<void> }
useLoad<T>(load: () => Promise<T>): { data: T | null; error: string | null; loading: boolean; reload(): void }
Modal(props: { title: string; onClose(): void; children: ReactNode })   // native <dialog>
// ui.tsx: PageHeader, Field, ErrorMessage, EmptyState, StockBadge, ConfirmDialog
```

Routes: `/`, `/products`, `/movements`, `/categories`, `/suppliers`, `/users`. The last three are admin only: hidden from Operator navigation and redirected to `/`. Signed out, every route shows sign-in.

- [ ] **Step 1:** Build the shell and sign-in (one button per demo user, plus a note that no password is checked). "Reset demo data" sits in the shell and asks for confirmation.
- [ ] **Step 2:** Build the dashboard: active products, low-stock count, units in stock, movements in the last 7 days; low-stock list of active products; 5 latest movements.
- [ ] **Step 3:** Run the app; confirm both roles sign in, survive a refresh, and an Operator opening `/users` lands on `/`.

### Task 4: Products and movements

**Files:** Create `src/pages/{ProductsPage,MovementsPage}.tsx`; modify `src/App.tsx`.

- [ ] **Step 1:** Products: search by name or code, status filter, table with code, name, category, supplier, price (BRL), stock, status. Admin gets create, edit, activate/deactivate, and Delete only when `hasMovements` is false.
- [ ] **Step 2:** Movements: newest first, filter by product and type; columns date, product, type, quantity, user, note. Operator gets a form showing available stock, and Reverse (with confirmation) on rows not reversed and not reversals. Reversed rows are labelled.
- [ ] **Step 3:** Submit buttons disable while saving; API errors show inside the form and keep typed values.
- [ ] **Step 4:** In the browser: record an OUT above stock (error shown, nothing saved), a valid OUT (stock drops), then reverse it (stock returns).

### Task 5: Categories, suppliers, users and README

**Files:** Create `src/pages/{CategoriesPage,SuppliersPage,UsersPage}.tsx`; modify `src/App.tsx`, `README.md`.

- [ ] **Step 1:** Build the three pages: table, create/edit dialog, delete with confirmation. CNPJ is read-only on edit; password is optional on edit; blocked deletes show the API's reason.
- [ ] **Step 2:** Replace the README: how to run and test, structure, demo roles, and how to swap in the backend, including what differs today: missing sign-in and movements; missing product, role and email fields; `POST /users` wraps the user in `{ message, user }`; `PUT /category/:id` returns a database result.
- [ ] **Step 3:** Run `npm test && npm run build && npm run lint`, then walk through every page in both roles, at phone width and in dark mode, with no console errors.
