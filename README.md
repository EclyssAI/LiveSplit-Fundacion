# LiveSplit (working name) — prototype

Turn a Whatnot seller's weekly orders report (CSV) into real profit, a fee breakdown, and a payout
statement for every consignor — in the browser, no account.

> **Status: pre-launch prototype.** Not production, not commercially validated. All bundled data is
> **synthetic**. Independent tool — not affiliated with Whatnot, Inc. Not accounting or tax advice.
> "LiveSplit" is a working name and collides with the open-source speedrun timer (see `docs/research/name-check.md`).

## Run locally
```bash
npm install
```
```bash
npm run dev
```
Open http://localhost:3000 → "Try the live demo". Production-like: `npm run build && npm run start`.

## Verify
```bash
npm run verify
```
(typecheck + lint + unit tests + build) and the browser journey:
```bash
npm run e2e
```

## Sample files (synthetic)
`fixtures/` (also served from `/samples/`):
- `synthetic-whatnot-weekly-orders-2026-w46.csv` / `-w47.csv` — modeled on the **publicly reported** column
  names of Whatnot's Seller Weekly Orders Report (not an official spec; see `docs/research/whatnot-platform-facts.md`). Week 47 contains a late refund for a consigned week-46 sale.
- `synthetic-seller-spreadsheet.csv` — spreadsheet-style file without fee columns (fees get estimated, labelled).
- `synthetic-broken-rows.csv` — exercises validation messages.
Regenerate: `node scripts/make-fixtures.mjs`.

## Where things are
| Path | What |
|---|---|
| `src/core/` | Financial engine (pure TS, integer cents). Rules: `docs/architecture/FINANCIAL_RULES.md` |
| `src/lib/workspace-store.ts` | The UI's only door to data (`useWorkspace`, `actions`) |
| `src/app/` | Landing page, app routes, API routes (`/api/interest`, `/api/events`, `/api/metrics`) |
| `docs/` | research, product, marketing, design, architecture, handoffs, audit |
| `PROJECT_STATE.md` | Shared memory: decisions, agents, blockers |

Local-only data: the workspace lives in your browser's localStorage; waitlist/events go to `./.data/*.jsonl` (git-ignored). View funnel counts at `/api/metrics` in dev.
