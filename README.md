<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=wave&amp;color=0:0F9D58,100:FFD84D&amp;height=190&amp;text=ShopLedger&amp;fontColor=102A22&amp;fontSize=64&amp;animation=fadeIn" alt="ShopLedger" width="100%">
  <p><strong>Legacy POS · Khata · GST — fixed safely with Codex</strong></p>
  <p><img src="https://readme-typing-svg.demolab.com?font=Fira+Code&amp;size=19&amp;color=0F9D58&amp;center=true&amp;vCenter=true&amp;width=440&amp;lines=Understand+what+is+there.;Build+a+safety+net.;Then+fix+it%2C+safely." alt="Understand what is there. Build a safety net. Then fix it, safely."></p>
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&amp;logo=nodedotjs&amp;logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Express-222222?style=for-the-badge&amp;logo=express&amp;logoColor=white" alt="Express">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&amp;logo=javascript&amp;logoColor=black" alt="JavaScript">
  <img src="https://img.shields.io/badge/JSON_DB-475569?style=for-the-badge&amp;logo=json&amp;logoColor=white" alt="JSON DB">
  <br>
  <img src="https://img.shields.io/badge/OpenAI_Codex-111827?style=for-the-badge" alt="OpenAI Codex">
  <img src="https://img.shields.io/badge/GeeksforGeeks-2F8D46?style=for-the-badge&amp;logo=geeksforgeeks&amp;logoColor=white" alt="GeeksforGeeks">
  <img src="https://img.shields.io/badge/Tests-19_passing-0F9D58?style=for-the-badge" alt="19 tests passing">
</div>

## About

ShopLedger is a wholesale and retail billing app for a neighborhood kirana shop. I inherited a five-year-old codebase with no documentation, automated tests, or README at the start of the workshop. I used Codex to trace the existing workflows, build a regression safety net, and fix three bugs that affected the shop's daily work.

| 🛒 Point of sale | 📒 Khata credit ledger | 🧾 GST invoices | 📦 Inventory |
| --- | --- | --- | --- |
| Preview cart totals and coupons, then place and review orders. | Bill registered customers on credit, record settlements, and track balances. | Print itemized tax invoices and reconcile invoice figures against the order ledger. | Track physical, reserved, and sellable stock and return units on cancellation. |

## Tickets Solved

### 1. Reconcile GST invoices with checkout

**Problem.** Printable invoices disagreed with recorded checkout totals and GST.

**Root cause.** Invoice calculation used a separate pricing path. It now calls `pricing.computeTotals(items, order.coupon)` for the same coupon and line-level GST calculations as checkout.

| Check | Before (workshop baseline) | After (local workshop data) |
| --- | --- | --- |
| GST Audit | 7 of 8 mismatched | 0 of 8 mismatched |
| Invoice #1002 | ₹1,083.24 | ₹963.90 |

The current audit also matches the ledger for orders #1003 (₹399.35), #1004 (₹2,194.50), and #1005 (₹1,041.96). The automated invoice tests use their own item fixtures.

**Files.** [`lib/invoice.js`](lib/invoice.js), [`test/invoice.test.js`](test/invoice.test.js).

**Commit.** The fix and tests are present in the initial import, [`7d88c9b`](https://github.com/loksai-codes/shopledger-codex-gfg/commit/7d88c9b).

### 2. Fix order history and Khata settlements

**Problem.** Order History sorted dates as text, date filters could miss valid orders, and entering a settlement as text could inflate the settled total.

**Root cause.** Order History compared incompatible date strings and the ledger added payment strings directly. The fix uses a shared date key and adds payments numerically after rounding to paise.

| Check | Before | After |
| --- | --- | --- |
| Order History | Calendar dates sorted as text | Newest first, with #1008 → #1004 → #1001 in the regression fixture |
| Date filters | Stored dates and filter dates could sort differently | Inclusive bounds across months and years, with support for `DD/MM/YYYY` and `YYYY-MM-DD` |
| Meera Joshi · Settled after a ₹500 payment | `1200500` | ₹1,700.00 |
| Meera Joshi · Balance after that payment | −₹1,198,067.99 | ₹732.01 |

**Files changed.** `lib/dates.js`, `lib/ledger.js`, `lib/orders.js`, `routes/customers.js`, `test/ticket-2.test.js`.

**Commit.** [`16c3385`](https://github.com/loksai-codes/shopledger-codex-gfg/commit/16c3385).

### 3. Sell the last unit and restore stock on cancellation

**Problem.** Checkout rejected orders for the last sellable unit, and cancelling an order could leave physically deducted stock missing.

**Root cause.** Stock validation rejected quantity equal to sellable stock, and cancellation only looked for `productId` reservations. The fix rejects quantities above sellable stock and restores physical stock for checkout lines keyed by `id`.

| Check | Before | After |
| --- | --- | --- |
| Last sellable unit of `DRY-001` and `SPC-001` | Checkout rejected a quantity of one | Checkout accepts one when one is sellable and rejects quantities above availability |
| Cancel pending order #1007 | Physically deducted items stayed out of stock | The local order restores two units each of `DRY-001` and `OIL-001` |
| Cancel an order again | The order was already marked cancelled | The regression test verifies that a repeated cancellation leaves stock unchanged |

**Files changed.** `lib/inventory.js`, `test/ticket-3.test.js`.

**Commit.** [`daa7fc9`](https://github.com/loksai-codes/shopledger-codex-gfg/commit/daa7fc9).

## Architecture

```mermaid
flowchart LR
    UI["Browser UI · public/"] --> Routes["Express · server.js and routes/"]
    Routes --> Logic["Business logic · lib/"]
    Routes --> Store["Storage · lib/store.js"]
    Store --> Data["data/db.json"]
```

### Cart → order → invoice

```mermaid
sequenceDiagram
    participant UI as Browser POS
    participant API as Express handlers
    participant APP as Business logic
    participant DB as JSON store

    UI->>API: POST /api/pricing/preview
    API->>DB: Read product catalog
    API->>APP: Calculate cart totals and validate coupon
    API-->>UI: Totals and coupon status
    UI->>API: POST /api/orders
    API->>DB: Read current state
    API->>APP: Check inventory and coupon, then calculate totals
    API->>APP: Apply Khata charge if selected, deduct stock, and add order
    API->>DB: Save updated state
    API-->>UI: 201 with saved order
    UI->>API: GET /orders/:id/invoice
    API->>DB: Read saved order data
    API->>APP: Reuse checkout pricing and render HTML
    API-->>UI: Printable GST invoice
```

## Project layout

```text
.
├── data/          Local JSON database
├── docs/          Architecture diagram
├── lib/           Pricing, GST, orders, inventory, Khata, invoices, and storage
├── public/        Browser UI
│   ├── css/
│   └── js/
├── routes/        Express API handlers
└── test/          Node.js regression tests
```

[`server.js`](server.js) starts Express and serves the UI. [`config.js`](config.js) defines the port, shop details, GST slabs, inventory settings, and coupon defaults.

## Run locally

Use Node.js and npm. The server expects a local ShopLedger database at `data/db.json`. This checkout has a local copy and Git does not track it, so a fresh clone needs a copy of the workshop database before using the app.

```bash
npm install
npm start
```

Open [localhost:3000](http://localhost:3000). The default port is `3000`, and `PORT` overrides it.

## Run tests

```bash
node --test
```

**19 passed, 0 failed.** Verified with Node.js `v24.11.1`. The tests use in-memory fixtures and run without the local JSON database. The `npm test` script in `package.json` is a placeholder.

## How I worked with Codex

```mermaid
flowchart LR
    Explain --> Diagram --> Test --> Fix --> Verify --> Commit
```

1. **Scope each change.** Keep the fix tied to the ticket and the code that owns the behavior.
2. **Write tests first.** Capture expected behavior and the failing case before changing the implementation.
3. **Keep diffs small.** Reuse existing logic and make each change easy to review.
4. **Keep workshop data untouched.** Exercise writes against in-memory fixtures.

## Challenge checklist

- [x] Ticket 1 · Reconcile GST invoices and checkout totals
- [x] Ticket 2 · Fix order sorting, date filters, and Khata settlements
- [x] Ticket 3 · Allow the last sellable unit and restore stock on cancellation

<div align="center">
  <p>Built during the GeeksforGeeks × OpenAI Build with Codex workshop</p>
  <p>Made by <a href="https://github.com/loksai-codes">loksai-codes</a></p>
  <img src="https://capsule-render.vercel.app/api?type=wave&amp;color=0:0F9D58,100:FFD84D&amp;height=100&amp;section=footer" alt="" width="100%">
</div>
