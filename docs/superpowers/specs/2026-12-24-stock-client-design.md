# Stock client: design

Status: approved 2026-12-24. Source: Notion page "Inventory Control: Conceptual Model".

## Intent
A simple web frontend for the inventory system, usable before the backend is finished.
It is a full-stack practice project (our reading); the real API replaces the mocks later.

## Goals
- Cover all 5 entities and all 8 business rules of the Notion model.
- Pages never know they are talking to a mock.

## Non-goals
Changing stock-server, real authentication, multiple warehouses, batches, i18n.

## Approaches
1. **API layer with a mock behind it (picked).** Few parts, pages survive the switch.
2. MSW intercepting real requests. More realistic, more setup.
3. Hardcoded data in pages. Quickest, but thrown away later.

Contract: Notion model (picked by the user) over today's backend, which lacks movements,
sign-in, roles in responses, and product code/category/supplier.

## Behaviour
- **Sign-in:** choose a demo Admin or Operator; no password check.
- **Dashboard:** totals, low-stock alerts (stock <= minimumStock), recent movements.
- **Products:** search, calculated stock, low-stock badge. With movements: deactivate only.
- **Movements:** history, IN/OUT form, no negative stock, no edit/delete, "Reverse" action.
- **Categories, Suppliers, Users:** list/create/edit/delete; delete blocked while referenced.
- **Roles:** ADMIN manages records; OPERATOR records movements; both view dashboard,
  products and history.
- **Uniqueness:** product code, supplier CNPJ, user email.
- English UI. Data persists in localStorage, with "Reset demo data".

## How
React 19 + TypeScript + plain CSS, React Router, no automated tests (user decision, 2026-12-24).
Routes: `/products`, `/category`, `/supplier`, `/users` (existing), `/stock-movements` (new).

## Builder's calls
- Inactive products reject new movements, except reversals.
- A movement can be reversed once; a reversal cannot itself be reversed.
- Current stock is returned by the API as `currentStock` on products, never stored.
- Passwords are never stored by the mock or returned.
- You cannot delete the user you are signed in as.
