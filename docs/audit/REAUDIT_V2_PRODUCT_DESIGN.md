# Re-audit V2 (cycle 1): Product, Design & Marketing, weekly settlement loop

Fresh, independent auditor · 2026-12-01 · build: production server at `localhost:3000`, HEAD `1811ef0` (left running, not
rebuilt). Method: Playwright Chromium at 1440x900 and 390x844 (touch), deviceScaleFactor 1. Downloads were read with `pdftotext`
and rendered with `pdftoppm`. `/api/interest` and `/api/events` were intercepted with `page.route`, so nothing was stored. Evidence is in
`docs/audit/screenshots/reaudit-v2-*.png` (29 files). I acted as a US card seller with two consignors (demo: Marcus 70/30 after fees, Tasha 60/40 on sale price).

## 1. What I did, and what happened
| Step | Result | Evidence |
|---|---|---|
| Landing → "Try the live demo" | 1 click to `/app`. The sample banner is shown. The overview leads with profit; the consignor loop starts at y≈885 (desktop) and y≈1,523 (mobile) | `overview-desktop`, `overview-loop-mobile` |
| Marcus #1 | **CLOSED + PAID**: Nov 9–15, 9 entries, $842.73, "Paid in full", "never recalculated". The CSV and PDF both carry opening, entries, closing and paid | `marcus-statement1-paid`, `export-closed-pdf` |
| Marcus draft #2 | Opening $842.73 + period $1,209.81 − payment $842.73 = **$1,209.81**. The SYN-41013 late refund is a separate −$39.28 entry dated Nov 18, "using the rule of the original sale"; #1 is untouched. Arithmetic checked by hand | `marcus-draft2` |
| Tasha new split | 65 %, from Nov 16, with a note → a new version. Nov 9 lines stay at 60 % and Nov 16+ use 65 %. The version list shows both | `tasha-rule-version` |
| Close Tasha #1 | Through "Sun, Nov 15 (end of week)" → the dialog shows period, entries and closing → closed. The page scrolls to #1, where Share and Record payment are | `tasha-close-dialog`, `mobile-close-dialog` |
| Partial payment | $20 of $34.20 → **Partially paid**, "$14.20 still to pay". The payment then appears as a deduction on draft #2 | `tasha-partial-payment` |
| After fees and costs (Tasha, from Nov 16) | NOT FINAL shows on the overview, the consignor list, the statement header, the draft (pill + "Before this week can close" with inline Save cost / Set $0), the close bar (disabled, with the reason) and the account CSV/PDF. **The counts disagree, and the export prints the wrong rule (M2)** | `notfinal-*`, `export-account-pdf-wrong-rule` |
| Ledger sample | Rejected: "only has net amounts … Download the Weekly Orders Report … instead" | `import-ledger-rejected` |
| Seller API sample | Rejected: "fee columns are named differently and it isn't supported yet" (desktop and mobile) | `import-api-rejected`, `mobile-api-rejected` |
| Edge-case sample (on top of the demo) | 6 sales, 1 duplicate (LTX-700081) skipped, 1 CAD row set aside, appeal → "Refund reversed +$39.28" on Marcus #2 | `import-edge-preview` |
| Sample → own file (clean profile) | The "Start with your own data?" dialog now appears (V1 N1 **fixed**). Mobile Import note (V1 N2) **fixed** | `mobile-demo-import` |
| Early-access form | Posts `{…, source:"landing"}`; success says "You're number 1 on the early-access list" | — |

No console or page errors on any route. No horizontal overflow at 390 px.

## 2. Findings
### Critical
None. All money figures I checked reconcile to the cent, and the closed weekly statements and their exports are correct.

### Major
**M1: The stepper hides the step that is actually due.** After Tasha #1 was closed and part-paid ($14.20 still owed), the stepper
shows "3 Close · Statement #2" as current, and Share and Record payment as "After closing · not yet" (desktop and mobile "Step 3 of 5: Close").
Nothing above the fold says #1 still has money due (`stepper-hides-unpaid`, `mobile-stepper-after-close`). Cause: `loopSteps()` in
`src/components/app/LoopStepper.tsx:29-33` moves to Share or Pay only when the draft has no entries, and with Whatnot weekly files the draft almost
always has some. *Fix:* model two tracks: an "unpaid #N: Share / Record payment" chip that links to #N, next to the draft's
Import → Review → Close. Or treat Share and Pay as done or due per latest closed statement, independent of the draft.

**M2: The "Account to date" export prints the latest rule over older versions, and NOT FINAL counts disagree.** After
Tasha 60 %-gross → 65 %-after-costs (from Nov 16), `statement-tasha-k-sample.pdf` says "Split rule: **65 % of: Sale price minus refunds,
platform fees and item costs**". Its Nov 9 lines show base $24.00 and $14.40 (60 % of gross), and the CSV's "Share %" column says **65 %** on those lines.
It also says "NOT FINAL: 7 items have no cost". The draft and close bar say **5** ("5 items need a cost before this week can close"), and the
header, list and overview say "7 need cost". The 2 extra items sit on closed #1 under a rule that ignores cost (`export-account-pdf-wrong-rule`,
`notfinal-statement`, `notfinal-consignors`). This is the export a seller is most likely to send a consignor (header-level "Export PDF", and
"Export all statements"). Causes: `statementToCsv`/`statementToPdf` in `src/core/export.ts:64-80,150-151` use `cr.consignor.rule`, and
`linesMissingCost` in `src/core/engine.ts:521` checks the *current* base for every line. *Fix:* compute the per-line % and base from the line's rule
version, list every version used, and derive linesMissingCost from the draft blockers. Or drop the all-time export in favour of M3.

**M3: Two parallel models on one page: weekly statements and the all-time "Account to date".** The consignor page (4,376 px desktop,
10,815 px mobile with #1 open) stacks: stepper → draft #N → closed statements → split rule → "Account to date" ("How the balance adds up",
"All sales", "All payments", a second Export PDF/CSV/Print, and "Record a payment not tied to a statement") (`marcus-account-to-date`).
That gives two balance explanations, two export sets with different designs (`export-account-pdf-wrong-rule` vs `export-closed-pdf`), two payment forms
("Record payout" vs "Record payment"), and "Export all statements" on Consignors exports the all-time CSVs, not the week's closed statements.
A seller can't tell which file is "the statement". *Fix (`StatementScreen.tsx`, `ConsignorsScreen.tsx`):* collapse Account to date into a
"Ledger (all weeks)" disclosure with no export, or export it as a ledger clearly labelled not-a-statement. Point "Export all statements" at the
latest closed statement per consignor (a ZIP or one combined PDF). Keep one payment form.

**M4: Two split editors with different semantics.** The Consignors list still has one-tap presets that immediately append a rule version
(start date implied = day after last close, no note, no confirm). Undo appends *another* version: 70 → 80 → 70 leaves 3 versions in the history
(`inline-split-oneclick`). The statement page has the deliberate form (date, note, "Save new version"). On a rule history meant to
be evidence for a consignor, a misclick becomes permanent noise. *Fix:* make the list editor read-only ("70/30 after fees · Change →
links to `#split`"), or require Save with an explicit start date (`SplitEditor.tsx`, `ConsignorsScreen.tsx:223`).

**M5: The recurring value is built but not shown.** The loop exists only per consignor. There is no week-level view ("Week of Nov 9–15: 2
consignors · 1 closed · $14.20 to pay") and no "close all statements through Sun Nov 15". With 10 consignors that is ~7 clicks × 10 every week.
The overview leads with "You kept" and puts the loop below the fold. The landing never shows a closed statement, an opening balance or a
payment record: its statement teaser is the all-time view (Nov 9–19, SYN-41013 share $0.00), which is the *old* model
(`landing-statement-teaser-mobile`). "Why pay monthly" is answered only by one pricing bullet ("Weekly statement close and payment records").
*Fix:* add a "This week" panel at the top of `OverviewScreen.tsx` (statements to close and to pay, batch close and share). On the landing, replace the
`StatementTeaser` with statement #2 (opening #1 → entries incl. the late refund → payment → closing) and add the 5-step loop to `HowItWorks.tsx`.

**M6: The no-call intent demo can't be read as written** (`docs/REAL_DATA_ACQUISITION.md` §6). Nothing reads `?src=validation_<community>`:
`/?src=validation_test` → the form posts `source:"landing"` (`InterestForm.tsx:72`), and events carry no source (`src/lib/analytics.ts`).
Per-community attribution, the stated way to read the funnel, doesn't exist. The CTA it names ("Try the demo with sample data") isn't on the page
(it says "Try the live demo" / "Try it with sample data"). The funnel also omits `statement_closed`/`payment_recorded`, the only signals of the
recurring job. *Fix:* persist `src` from the landing URL in sessionStorage and send it as an event prop and as the form `source`; update the §6 wording
and add the two loop events.

### Minor
- m1: Closed CSV/PDF print the sentinel "**Rule from 2000-01-01**" / `RULE VERSION,2000-01-01` (the UI says "effective from the first sale").
  The consignor sees a fake date (`export.ts` closed-view writer).
- m2: The closed PDF for a part-paid statement has no "Still to pay $14.20" line (the text summary does). PDFs use ISO dates and Helvetica,
  and two different headers ("LIVESPLIT" green caps vs grey "LiveSplit"). Neither follows "Graded" (Archivo, label strip) (`export-closed-pdf`).
- m3: "Partially paid" uses the same amber as "Needs review" and "Not final". SETTLEMENT_RULES §3 separates money state from data
  completeness, but the colour doesn't (`Pill.tsx`, `StatusPill`).
- m4: Consignor list: when the NOT FINAL pill shows, Tasha's "Owed $276.50" slides left of its own label (`notfinal-consignors`).
- m5: Toasts (bottom-left, desktop) cover the payment Amount field and the sidebar (`tasha-partial-payment`). This is the V1 n1 pattern, still open.
- m6: Mobile statement page: "Go to close" (stepper) and the sticky "Close statement #1…" bar are on screen together. Persistent chrome is
  56 + 82 + 57 px = 23 % of 844 px (`mobile-statement-top`).
- m7: Rejected imports still render a greyed "Confirm import" and repeat the error in the sticky bar. Offer "Where do I find the Weekly Orders
  Report?" instead (`ImportScreen.tsx`). Copy: "1 row in CAD **were** set aside", "1 duplicates skipped".
- m8: Doc drift: POSITIONING.md §8–10 still says "Reserve founding price", and BRAND_SHORTLIST §3 says "$9.99 founding hypothesis". V1 removed
  "founding" from the product. BRAND_SHORTLIST §4 "don't publish loop copy until it ships" is now outdated.
- m9 (untested risk): if a consignor moves *from* after-costs to another base, the same `linesMissingCost` logic would drop NOT FINAL from
  the header and exports while draft blockers remain.

## 3. Claims audit
| Claim (landing/app) | Status |
|---|---|
| One upload → statement per consignor; Order ID per line; split in words | Backed (closed CSV/PDF show the versioned rule correctly) |
| "Late refunds on the next statement" / "Closed weeks don't change" | Backed (Marcus #2 entry; #1 snapshot unchanged; appeal reverses on #2) |
| "A change starts on the date you pick and never rewrites a closed week" | Backed on the statement page. The list editor picks the date implicitly (M4) |
| "Close each consignor's week, share as PDF or CSV, record what you paid" | Backed, per consignor |
| "Carries the balance into next week" | Backed (opening = previous closing) |
| Ties out to the cent when the net column exists | Backed ($4,683.38 = $4,683.38, 74 lines) |
| No account / extension, file read in browser, buyer columns dropped | Backed ("Not stored: … Buyer Name …") |
| Social proof | None invented. All figures are "(sample)" / "Sample data". The list position on form success is a real count (keep it, but it reveals early numbers) |
| Disclaimer | Landing footer, FAQ, app footer, statement page, both PDF footers |
| Pricing | Honest: "Planned price: $9.99/mo", "/month, planned", "Nothing is for sale yet", no card |
| Rebrand | Not applied: `BRAND_NAME = "LiveSplit"`, "working name" in the footer |

## 4. Identity, mobile, docs
- **"Graded" identity:** consistent in the app. Archivo wide display for balances and titles, the ink-bordered label strip on statements, consignor-blue
  money, red-ruled refund rows, numbered stepper marks, hairline tables. Off-brand only in the PDFs (m2) and the shared amber (m3).
- **Mobile:** good. Close dialog, partial payment, blockers and the rejected import are all usable one-handed. Tables become cards with
  Details disclosures, there is no overflow, and tabs are 14 px. Weak points: page length (10.8k px), the duplicate close CTAs (m6), and the stepper (M1).
- **REAL_DATA_ACQUISITION.md:** the export steps (sourced from Whatnot Help), the anonymisation formulas (they keep `[TAG]` and `TAG-` SKU prefixes,
  so consignor detection survives), consent, 14-day deletion, the check list 1–8 and the no-cold-DM rules are usable as written and conservative.
  §6 is not usable as written (M6). It also needs a public URL, which the doc correctly flags as an owner decision.
- **BRAND_SHORTLIST.md:** sound. Real knockout checks (USPTO with a positive control, DNS, handles), honest about what can't be verified,
  rejects the two names that collide in the same audience (ShowLedger, ShowSlip), and gives a fallback. ShowSplit is a reasonable pick (keeps the "Split"
  equity, uses seller vocabulary). Its risks (.com taken, X handle taken, "split" SEO noise) are stated. The §3 subscription rationale is the best
  "why monthly" text in the repo, but it is not yet on the landing (M5).

## 5. Scores (0–100)
- **Product: 79 (V1 74).** V1 M1 (all-time statements) and M3 (split re-prices paid weeks) are genuinely solved: numbered weekly
  statements, opening and closing, immutable snapshots, dated rule versions, partial payments, carry-forward, blockers, and correct rejection of the Ledger and
  Seller API files with reasons. Held back by: a stepper that misdirects after a close (M1), a consignor-facing export that misstates the rule
  once versions exist (M2), duplicated models and controls (M3, M4), and no week-level or batch loop (M5).
- **UI/UX: 78 (V1 79).** The new loop screens are well crafted: the draft ledger, inline cost fixes, a close button that explains why it is disabled,
  a clear close dialog, and the post-close jump to Share and Pay. Mobile is solid and both V1 regressions are fixed. Net slightly down because the consignor page doubled in
  length and now carries two of everything (M3, M4), the stepper misleads (M1), and toast overlap and status-colour overload remain.
- **Marketing & positioning: 79 (V1 80).** Every landing claim I tested is backed. There is no invented proof, the disclaimer and honest pricing are in place, and there is no rebrand.
  The brand shortlist and data-acquisition plan are rigorous. Points off: the landing doesn't show the weekly loop that justifies a monthly price
  and still demos the all-time view (M5), the intent-demo attribution isn't implemented (M6), and the positioning docs have drifted (m8).
