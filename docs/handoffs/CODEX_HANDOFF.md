# Frontend handoff — LiveSplit prototype

**Intended owner:** Codex (OpenAI). **Status of Codex:** BLOCKED in this environment —
`npx @openai/codex@0.172.0 exec` → `401 Unauthorized: Missing bearer` (no OpenAI credential; a paid key
needs owner approval). This handoff is complete and self-contained so Codex can execute it later
(`codex exec --cd <repo> "Implement docs/handoffs/CODEX_HANDOFF.md"`). For this session the task is
executed by a Claude frontend subagent acting as stand-in, which must follow it exactly.

## Read first (only these)
1. `PROJECT_STATE.md` → "Strategic frame" (claims you may make; disclaimer).
2. `docs/design/CREATIVE_BRIEF.md`, `DESIGN_SYSTEM.md`, `USER_JOURNEY.md`, `LANDING_STORYBOARD.md` (binding visual + copy direction).
3. `docs/marketing/POSITIONING.md` (hero headline/subhead, tone) and `docs/marketing/PRICING.md`.
4. `docs/architecture/API_CONTRACT.md` (how to call the engine) and `FINANCIAL_RULES.md` (what numbers mean).
5. Skill: `/mnt/skills/public/frontend-design/SKILL.md`. Run `npx skills find <query>` (find-skills) only if you need a specific UI/testing skill; do not install anything without a reason written in your report.

## Hard rules
- **Do not compute money in UI.** Use `useWorkspace()` / `actions` / helpers from `@/lib/workspace-store` and `@/core`. Do not edit `src/core/**`, `src/contracts/**`, `src/server/**`, `src/app/api/**`, `src/lib/{workspace-store,storage,analytics}.ts`. If you need an engine change, write it in your final report instead.
- Every visible button/control performs a real action. No decorative fake UI. Synthetic data is labelled "Sample data" wherever shown.
- Late refunds: `LineResult.clawback` (per line) and `ConsignorResult.clawbacks` (total) give the share removed by refund rows from a later report — show them on statements, e.g. "Late refund · −$39.28".
- Always show: `feeSource=estimated` → "Estimated" pill; `profitComplete=false` → "Incomplete — N items missing cost" (never present profit as final); negative consignor balance → "Clawback: deduct from next payout".
- Copy: en-US, no invented testimonials/stats/logos/user counts, no Whatnot partnership implication; use `DISCLAIMER`, `NOT_ADVICE`, `BRAND_NAME`, `PROPOSED_PRICE` from `src/lib/brand.ts`.
- Stack in place: Next 16 App Router, React 19 (React Compiler lint rules active), Tailwind v4 CSS-first (`@theme` in `src/app/globals.css`), TypeScript strict + `noUncheckedIndexedAccess`. Allowed new deps: only the `@fontsource*` packages named in DESIGN_SYSTEM.md. No UI kits, no chart libs, no icon packs.
- Accessibility: semantic landmarks, labels for every input, visible focus, keyboard-operable drop zone/tabs/dialogs, `prefers-reduced-motion`, AA contrast. Responsive from 360px.
- Track funnel events with `track()` from `@/lib/analytics` at: landing_view, cta_demo_click, pricing_view (on pricing section visible), pricing_cta_click, statement_viewed, export_csv, export_pdf, interest_submitted. (demo_started, sample_loaded, csv_uploaded, mapping_confirmed, split_rule_changed are already fired by the store.)

## Routes to build
| Route | Purpose |
|---|---|
| `/` | Landing page per LANDING_STORYBOARD (hero with a working mini-demo, problem, reveal, benefits, how it works, pricing + interest form posting to `/api/interest`, FAQ, final CTA, footer with disclaimer). |
| `/app` | Overview: KPI strip (Sold, Fees, Refunds, Consignors' share, You kept — with completeness state), signature waterfall, per-show table, reconciliation badge ("Ties out to your report ✓ / differs by $X"), issues summary, empty state with "Load sample data" + "Upload CSV". |
| `/app/import` | Drop zone + file picker + sample buttons (week 46, week 47 "next week's report", spreadsheet, broken file). Preview: detected columns, ignored columns ("not stored: BUYER_NAME…"), mapping editor (select per canonical field, `validateMapping`), first rows preview, Confirm → result summary (accepted / refund-tip rows / duplicates skipped / rejected) + issue list with row numbers. Import history with remove. |
| `/app/sales` | Lines table: date, show, item, owner (select: You / consignors / Auto), sale, fees (pill file/estimated), refund, net, cost (inline money input → `actions.setCost`), your profit. Filters: show, owner, "needs cost", "needs review". Bulk set owner/cost for selected rows. Mobile: stacked rows. |
| `/app/consignors` | List with owed / paid / balance; add consignor form (name, tag, %, base); split editor per consignor (slider/number for %, base segmented control) → live recalculation with animated number change; link to statement. |
| `/app/consignors/[id]` | Statement: header (rule printed in words via `BASE_LABELS`), lines with Order IDs, payouts, balance; record payout form; Export CSV (`statementToCsv`) and PDF (`statementToPdf`) downloads; `statement_viewed` event. "Export all statements" (batch) on the list page = one CSV per consignor zipped is NOT required — do sequential downloads or one combined CSV. |
| `/app/settings` | Fee estimate model (only used when file has no fees) with source note; expenses list/add/remove; reset workspace (confirm dialog); data/privacy note. |
Also: Overview/ledger CSV export (`ledgerToCsv`).

## Demo journey that must work end-to-end (Playwright will test it)
1. Open `/` → 2. click "Try the live demo" → `/app` populated via `startDemo()` →
3. `/app/import` → load sample "week 47" → see detected columns + rows → confirm → see "1 refund matched", duplicates 0 →
4. Overview shows fees (from file), refunds, reconciliation → 5. `/app/consignors` → change Tasha's % (e.g. 60→75) → owed recalculates on screen →
6. open Marcus's statement → late-refund clawback visible: order SYN-41013 line shows `clawback` (−$39.28) and the summary shows `clawbacks` total (his balance stays positive because week-47 sales outweigh it; a negative balance is still possible in other data and must render as "deduct from next payout") → 7. export CSV + PDF (files download) →
8. upload `fixtures/synthetic-broken-rows.csv` → readable row errors → 9. re-import week 47 → "already imported, skipped" →
10. landing pricing form → submit email → success message. Works at 1440×900 and 390×844.

## Testing deliverables
- `tests/e2e/journey.spec.ts` (Playwright, `@playwright/test` 1.63 installed; config `playwright.config.ts` with `webServer: npm run build && npm run start` or dev server on port 3000, projects desktop + mobile (iPhone 13), `trace: "off"`).
- Use stable `data-testid` on: demo CTA, kpi-sold/fees/refunds/consignors/kept, reconciliation badge, drop zone input, sample buttons, mapping confirm, import result, consignor row, split % input, owed value, statement balance, export buttons, interest form + success.
- `npm run verify` (typecheck, lint, unit tests, build) must pass.

## Definition of done
All routes implemented; journey passes in Playwright desktop + mobile; screenshots saved to `docs/audit/screenshots/` (desktop + mobile for `/`, `/app`, `/app/import` preview, `/app/consignors`, statement); final report lists files created, deps added, deviations, known issues.
