# Repository Guidelines

## Project Structure & Module Organization

This is a small Node.js/Express app. `server.js` wires middleware, static files, and routes; `config.js` holds shop, tax, inventory, and coupon settings. API handlers live in `routes/`. Reusable business logic is in `lib/` (pricing, tax, inventory, orders, Khata ledger, reports, storage, dates, coupons, and invoices). The browser UI and assets are in `public/`; persistent application data is in `data/db.json`; architecture documentation is in `docs/`. There is currently no test directory.

## Build, Test, and Development Commands

- `npm install` installs dependencies from `package.json` and `package-lock.json`.
- `npm start` runs `node server.js`; open `http://localhost:3000` locally.
- `npm test` is a placeholder that exits with an error because no test suite is configured. Do not treat it as a passing validation command.

## Coding Style & Naming Conventions

Match the existing CommonJS style: `require()` imports, `module.exports`/`exports`, two-space indentation, semicolons, and single-quoted strings. Use `camelCase` for functions and variables, descriptive filenames such as `pricing.js`, and Express route handlers grouped by resource. Keep business rules in `lib/` rather than duplicating calculations in route handlers or invoice rendering. No formatter or linter is configured.

## Testing Guidelines

No testing framework or coverage requirement is configured. For behavior changes, add focused tests when a framework is introduced; cover checkout totals, coupon limits, GST slab selection, stock boundaries, and Khata balance changes. Until then, verify changes with a deliberate manual review and avoid creating orders against shared `data/db.json` unless that data is disposable.

## Commit & Pull Request Guidelines

Git history is unavailable in this workspace, so existing commit conventions could not be verified. Use a short imperative subject, optionally scoped (for example, `pricing: preserve GST slab totals`). Pull requests should explain user-visible behavior, summarize affected routes/modules, describe validation performed, link related work, and include screenshots for UI changes.

## Security & Data Handling

Treat `data/db.json` as persistent business data: back it up before manual edits and never commit real customer or transaction details. Keep credentials out of source control; review the hardcoded admin key in `config.js` before deploying. Validate request values on the server and keep invoice and checkout calculations consistent.
