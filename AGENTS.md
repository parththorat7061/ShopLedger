# Repository Guidelines

## Project Structure & Module Organization

ShopLedger is a Node.js/Express POS and Khata ledger. `server.js` wires the app and routes; `routes/` contains API handlers; `lib/` contains pricing, GST, coupons, inventory, orders, ledger, invoice, storage, dates, and reporting logic. The browser interface is in `public/` (`index.html`, `js/app.js`, `css/style.css`). `config.js` holds shop and tax settings. `data/db.json` is the local application database. There is no test directory or separate build output. `docs/architecture.svg` diagrams the main flows.

## Build, Test, and Development Commands

- `npm start` — run the Express app at the configured port (3000 by default).
- `npm test` — currently a placeholder that exits with “no test specified”; no test suite is configured.
- No build, lint, or formatter command is defined. For UI changes, serve the app and inspect the browser interface; for API changes, exercise the relevant route when a test setup is added.

## Coding Style & Naming Conventions

Follow the existing JavaScript style: two-space indentation, CommonJS `require`/`module.exports`, `var`, and callback-based handlers. Use lower camel case for functions and variables, descriptive filenames such as `pricing.js`, and route paths that match the existing REST-style `/api` endpoints. Keep business rules in `lib/` and HTTP request/response handling in `routes/`. Reuse the pricing and tax modules when changing totals so checkout, preview, reports, and invoices remain consistent.

## Testing Guidelines

There is no configured framework, test naming convention, or coverage threshold. When adding tests, first establish the project’s test setup and document its command. Cover order totals and GST slabs, coupon limits, stock checks, Khata limits, cancellation, and invoice calculations when changing those behaviors.

## Commit & Pull Request Guidelines

Recent commits use short, descriptive, mostly lowercase summaries (for example, `support hsn gst slabs and coupon maxDiscount caps`). Continue that style and describe the behavior changed. PRs should explain the user-visible or data-impacting change, list manual checks or tests performed, link related work when applicable, and include screenshots for UI changes.

## Data & Configuration Safety

`data/db.json` is mutable local business data, not a fixture to casually reset or replace. Avoid committing real customer or transaction information. Keep configuration changes explicit, and do not add credentials or live secrets to the repository.
