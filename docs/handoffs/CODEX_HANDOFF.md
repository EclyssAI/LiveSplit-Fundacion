# Frontend handoff v2 — weekly settlement loop (Codex or stand-in)

## Codex status (2026-12-01) — BLOCKED, owner action required
Verified in this cloud container: `npx @openai/codex` v0.172.0 installs; `codex login status` → "Not logged in";
`codex exec` → `401 Unauthorized: Missing bearer` (previous session). No OpenAI credential exists here and none was
requested. The CLI supports **account login (ChatGPT plan) without an API key**: `codex login` (browser callback on
localhost) and a device-code flow (`codex login --device-auth`). Both need the owner to approve on their own account
in real time, and this container is ephemeral, so the practical, authorised route is to run Codex **on the owner's
own computer**:
```bash
git clone <this repo> && cd LiveSplit-Fundacion && git checkout claude/amazing-davinci-nz5rg6 && npm install
```
```bash
npx -y @openai/codex login
```
```bash
npx -y @openai/codex exec --cd . "Implement docs/handoffs/CODEX_HANDOFF.md. Follow its hard rules. Run npm run verify and npx playwright test --trace off before finishing."
```
Never paste tokens into chat or commit `~/.codex/auth.json`. If Codex is used, record its commits as Codex work in
PROJECT_STATE.md. Until then, this handoff is executed by a Claude frontend subagent acting as stand-in, and **no
Codex participation is claimed**.

## Read first
`PROJECT_STATE.md` (Strategic frame), `docs/SETTLEMENT_RULES.md`, `docs/WHATNOT_DATA_CONTRACT.md`,
`docs/design/DESIGN_SYSTEM.md` ("Graded"), `docs/handoffs/FOUNDATION_READY.md` (UI primitives),
`docs/BRAND_SHORTLIST.md` §4 (loop microcopy; keep the name `BRAND_NAME` — no rebrand).

## Hard rules (unchanged + new)
- Never compute money in components. Use `useWorkspace()`, `actions`, `statementsOf()` from `@/lib/workspace-store`
  and views/exports from `@/core` (`draftView`, `closedView`, `statementViewToCsv`, `statementViewToPdf`,
  `weekEnd`, `formatMoney`, `parseMoney`).
- Don't edit `src/core/**`, `src/lib/{workspace-store,storage,analytics}.ts`, `src/contracts/**`, `src/server/**`,
  `src/app/api/**`. Request engine changes in your report.
- Every control does something real. Every blocked action explains why (show `Result.error` verbatim).
- **NOT FINAL must be visible** wherever a number depends on missing data: overview (`totals.profitComplete`,
  `ownLinesMissingCost`), consignor list (`ConsignorResult.linesMissingCost`, draft `status === "NEEDS_REVIEW"`),
  statement draft (`blockers`), exports (already in core), close flow.
- Distinguish **unknown cost** (empty) from **$0** in the cost input: empty = "Unknown", and offer an explicit
  "Set $0" action; never coerce empty to 0.
- Keep all existing routes, test ids and features working (landing, demo, import, sales, consignors, settings).

## Build
1. **Weekly loop on the consignor page** (`/app/consignors/[id]`): a stepper **Import → Review → Close → Share →
   Record payment**.
   - Draft card: period (start → end with a select of `draft.suggestedEnds`), opening balance, entries table
     (date, Order ID, item, type badge sale/refund/reversal/correction, rule %, base, amount; correction rows show
     their note and link to the corrected statement), payments since last close, closing balance, status pill
     DRAFT / NEEDS REVIEW.
   - Blockers list with a fix action each (missing cost → inline cost input + "Set $0"; estimated fees → checkbox
     "I accept estimated fees for N items" passed as `acknowledgeEstimatedFees`).
   - "Close statement #N through <date>" → `actions.closeStatement`; disabled with reasons while hard blockers exist;
     confirm dialog stating "Closed statements never change; later changes appear as corrections".
2. **Statement history**: list of closed statements (#, period, closing balance, status CLOSED / PARTIALLY PAID /
   PAID, paid, remaining) → detail view of the immutable snapshot (`closedView`) with CSV/PDF export and
   "Record payment" (`actions.recordPayout({..., settlementId})`, amount defaults to `remaining`; track
   `payment_recorded`). Share = download PDF/CSV (+ copyable plain-text summary). No email sending.
3. **Rule history** in the split editor: current rule + versions (effective from, %, base, note, created). Editing
   creates a version via `actions.changeRule(consignorId, { rule, effectiveFrom, note })`, effective date defaulting
   to the day after the last closed period (the store refuses earlier dates — show its message). Replace the old
   "applies to every imported sale" note with "Applies to sales ordered on or after <date>. Closed statements don't
   change."
4. **Import journey**: show the detected format (`preview.detected.format.label`); for unsupported formats
   (Ledger, Seller API) show `format.note` and disable Confirm; show segregated currencies and duplicate counts
   from the dry run (`previewCommit`). Add sample buttons for `w48-edge-cases`, the Ledger export and the API report
   (`/samples/...`) only on the Import page under "Edge-case samples".
5. **Overview / consignor list**: per consignor show draft status, open balance and "Not final: N need cost";
   show statements awaiting payment.
6. Empty states and error messages for: no consignors, nothing to close, blocked close, rejected format.
7. Mobile (390px): stepper collapses to a compact progress line; tables stack; sticky primary action.
8. Landing: only update copy that is now true (weekly close, versioned splits, late refunds on the next
   statement); no new claims, no rebrand, keep "Planned price $9.99/mo" and the early-access list.

## Tests & evidence
Extend `tests/e2e/journey.spec.ts` (keep existing tests green): demo → Marcus → statement #1 is CLOSED and PAID;
draft #2 shows the late refund (−$39.28) as a refund entry; change Tasha's split effective from the draft start →
new version listed; close Tasha's statement → appears in history as CLOSED → record a partial payment →
PARTIALLY PAID; set a consignor to "after fees and costs" → NOT FINAL + close disabled → "Set $0" on each blocker →
close enabled; import the Ledger sample → rejected with reason. Desktop + mobile. Screenshots into
`docs/audit/screenshots/v2-*.png` (deviceScaleFactor 2 for people, viewport-sized). Run `npm run verify` and
`npx playwright test --trace off`; report results honestly.
