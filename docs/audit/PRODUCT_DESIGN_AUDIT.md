# Product, Design & Marketing Audit: LiveSplit prototype

Independent auditor (did not build it). Date: 2026-11-30. Build: production server at `localhost:3000`, not modified.
Frameworks: `design:design-critique`, `design:accessibility-review` (WCAG 2.1/2.2 AA), `marketing:brand-review` against
POSITIONING.md §5–7 (the claim rule) and CREATIVE_BRIEF.md §4–7. Evidence: `docs/audit/screenshots/audit-design-*.png`
(deviceScaleFactor 1, viewport-sized).

## Method
- Playwright (Chromium), 1440x900 and 390x844 (touch). Journey: `/` → "Try the live demo" → `/app` → Marcus statement →
  `/app/import` (week 47 sample + confirm; broken-rows sample + confirm; a real `setInputFiles` upload in a clean profile)
  → `/app/sales` (cost on SYN-41003, owner of SYN-41014 → Tasha) → `/app/consignors` (70/30 → 80/20, custom 72.5 %, 120 %)
  → statement Export CSV + Export PDF (opened with `pdftotext`/`pdftoppm`) → "Export all statements" → `/app/settings` →
  landing interest form (POST intercepted, so nothing was written to `.data/interest.jsonl`).
- Keyboard-only (40 landing Tab stops, import flow, two dialogs), reduced-motion via `document.getAnimations()`, token
  contrast from live CSS variables, copy checked against code (`grep` in `src/`).

## Product answers
- **Main pain solved?** Mostly, in the app. One file gives every consignor a statement with Order IDs and the split rule
  in words. The week-47 refund on SYN-41013 comes off Marcus (−$39.28). The tie-out passes ($4,678.78 = $4,678.78).
  Profit is marked "Incomplete — 25 items missing cost", and cost and owner edits flow through (kept $2,131.44 →
  $2,011.84, which checks by hand). Three gaps stop it being a weekly settle-up tool: the PDF that goes to the consignor
  (C1), all-time statements with no week (M1), and splits that change past weeks (M3).
- **Value in about 10 s?** Yes on desktop and mobile. The H1 "One Whatnot report in. Every consignor statement out." plus
  the subhead name the input, the output and the ICP. The hero runs CSV → Split Rail in about 2.4 s
  (`audit-design-hero-sequence.png`). One weakness: the hero demo leads with the profit rail (the second message), and
  the statement visual is two screens down.
- **Differentiation vs whatROI / BreakCount / Backstage:** coherent, and the app matches it. Batch statements, clawback,
  Order IDs, tie-out and no account are all real. "No extension / works after the show" is a credible contrast with
  Backstage. The "running balance" is only a cumulative owed − paid figure (M1). Fast-follow risk stays (PRODUCT_BRIEF §8).
- **$9.99/mo:** plausible as a reservation price. It is below every Whatnot consignment option ($19–$49). It is earned
  only once statements can be sent weekly (C1, M1). Today a seller with one consignor still has whatROI's free tool, and
  the paywall ("second week onward") depends on the multi-week view that M1 shows is thin. It is unvalidated, and the page
  says so.
- **Unnecessary features:** none significant. UI noise only: a "From file" pill on every sales row, Print beside Export PDF.
- **Time to first value (measured):** landing → statement = **2 clicks**, 0.49–0.88 s total load (warm local build). But
  that first statement shows **Balance owed $0.00** and no clawback (C2). Seeing the landing's $1,209.81 clawback
  statement takes 7 interactions and about 1,850 px of scrolling: Import → Week 47 card → scroll → Confirm → Consignors
  → Marcus.

## Findings

### Critical
**C1 – The consignor-facing PDF drops the core claims.** `pdftotext` of the exported statement shows no Order ID column,
no late-refund/clawback line (SYN-41013 is just "Owed $0.00"), the period printed as "Nov 9?-?19, 2026" (thin spaces and
en dash missing from the font), "from your seller" placeholder text, Helvetica, a green all-caps "LIVESPLIT" (green is
reserved for "kept"), and no non-affiliation line. Evidence: `audit-design-pdf-statement.png`. Differentiators 2 and 3
fail on the one artifact a consignor sees.
*Fix:* `src/core/export.ts` `statementToPdf` (cols at ~L145): add an "Order ID" first column and a "Late refund
−$39.28 (SYN-41013, week 47)" row. Map U+2009/U+2013 to ASCII in `periodLabel`, or embed Archivo. Ink wordmark. Add the
`DISCLAIMER` line. Have the Statement screen ask for the shop name before the first PDF export.

**C2 – The demo does not show what the landing promises.** The landing statement mock shows Marcus "Balance owed $1,209.81"
with a "Clawback −$39.28" (`audit-design-landing-statement-mock.png`, built from weeks 46+47 in
`landing/sample-data.ts`). "Try the live demo" and "Open this statement in the demo" both go to `/app?demo=1` (week 46
only), where Marcus shows **$0.00** and has no clawback (`audit-design-demo-marcus-zero.png`, statement
`audit-design-statement-desktop.png` shows the post-week-47 state for comparison). No hint suggests loading week 47.
PRODUCT_BRIEF §7 requires the sample to show "a late-refund clawback" visibly. The validation funnel (`statement_viewed`)
would measure a $0 statement.
*Fix:* `src/core/demo.ts` `buildDemoWorkspace`: also commit week 47 (same as `sample-data.ts`). Point "Open this statement"
at `/app/consignors/<marcus>?demo=1`.

### Major
**M1 – Statements are all-time, not weekly.** "Statement for Nov 9 – 19" lists every imported line. There is no period
picker, opening balance, this-week section or closing balance (`StatementScreen.tsx` L122–123 derives the period from
all lines). The job is "settle up every Monday", and the landing says "carries the balance into next week". After
10 weeks the statement is unusable. *Fix:* select a period per import batch, then show Opening balance → this week's
lines → late refunds → payouts → Closing balance. Do the same in PDF and CSV.

**M2 – The statement summary does not add up on screen.** "Sold $3,312.43" is sales *net of refunds* (the lines total
$3,371). "Late refunds −$39.28" sits beside Owed $2,052.54 and Paid −$842.73, but it is already inside Owed: 2,052.54 −
39.28 − 842.73 ≠ 1,209.81. A paragraph explains this, but consignors will check the arithmetic.
*Fix:* `StatementScreen.tsx` ~L215–240: label "Sold (after refunds)" or show gross. Lay out Owed − Paid = Balance, with
late refunds as "incl. −$39.28".

**M3 – Split changes rewrite settled history.** Moving Marcus from 70/30 to 80/20 re-prices the already-paid week 46 and
changes the clawback from −$39.28 to −$44.89 (`audit-design-split-change.png`). A payout ledger should not move paid
lines silently. *Fix:* add an effective-from date on the rule (`SplitEditor.tsx` + engine), or at least confirm first:
"Applies to 16 past sales, including weeks you already paid."

**M4 – Unbacked claim: "Several weeks at once is fine."** (`landing/HowItWorks.tsx:7`). The drop handler reads only
`files[0]` (`ImportScreen.tsx:265–266`), and the input has no `multiple` attribute. *Fix:* change the copy to "Add each
week's file; duplicates are skipped", or loop over the files.

**M5 – "Founding price" language is used before the owner decision it needs.** PRICING.md §7 Q1 says the lock-in terms
"must be decided before the page says 'founding'". The landing uses "Founding price for early sellers", "Reserve founding
price" (×4) and the app sidebar "Founding price". *Fix:* use "Reserve the planned price" in `PricingSection.tsx`,
`Hero.tsx`, `FinalCta.tsx` and `AppShell.tsx` until the owner answers.

**M6 – The import preview hides problems and buries the action.** The broken file preview says "Columns look right" and
shows only its first 5 rows. Rejects and warnings (3 + 3) appear only *after* commit (`audit-design-broken-preview.png`
vs `audit-design-broken-result.png`). "Confirm import" sits 1,845 px down on desktop and 2,377 px down on mobile, after
15 selects (19 Tab stops) (`audit-design-import-preview.png`, `audit-design-mobile-import-preview.png`). The week-47
result says "Nothing to review" while the overview then flags SYN-41013 as needing review.
*Fix:* `ImportScreen.tsx`: run validation in preview and show "34 sales · 1 late refund for Marcus R. · 0 issues" with
Confirm at the top. Collapse the mapping table when every field auto-matched.

**M7 – Your own file does not find its consignors.** After uploading week 46 (titles contain [MR]/[TK]) into a clean
profile, Consignors says "No consignors yet… tag listings with [TAG] and we'll find them". No tags are suggested
(`audit-design-own-file-no-consignors.png`). This is the step between a real user and a first statement.
*Fix:* `ConsignorsScreen.tsx`: detect `[A–Z]{2,4}` tags in titles and offer "Add consignor for [MR] (9 items)".

**M8 – Mobile chrome is duplicated.** The header has "Upload CSV" (y=5, 44 px) and the sample banner has "Upload your CSV"
(y=66, 44 px), both pointing to `/app/import`. Together they take about 185 of 844 px on every screen, including
`/app/import` itself, which also has "Choose file" (`audit-design-mobile-duplicate-upload.png`). The DS top bar was meant
to carry the workspace period instead. *Fix:* in `AppShell.tsx`, drop the header button while the demo banner shows and
on `/app/import`, and make the banner one line.

### Minor
- m1 Focus drops to `<body>` after a sample preview loads and after Confirm import (WCAG 2.4.3). The dialog focus trap
  lets one Tab reach `<body>` before it wraps. Esc and focus return work (`audit-design-dialog-keyboard.png`).
- m2 Interest form (`InterestForm.tsx:55–58`): it reveals one error per submit, the email is checked only on the server,
  and focus stays on the submit button (`audit-design-form-one-error.png`). Validate all fields and focus the first
  invalid one.
- m3 Bottom tab labels are 12 px (`AppShell.tsx:184`; the DS minimum is 14 px). Footer links are 15 px tall, and the
  mobile row checkboxes are 20x20.
- m4 Wording drifts: the landing says "Clawback" while the app says "Late refund(s)". The same-week refund SYN-41002 is
  labelled "Late refund" (`SalesScreen.tsx:96`). Rejected rows use the ↩ refund icon.
- m5 Mobile Sales: 74 sales make an 11,978 px page, and cost and owner sit behind a "Details" toggle on each row
  (`audit-design-mobile-sales.png`). Desktop rows are about 100 px tall, so 5 fit on screen
  (`audit-design-sales-desktop.png`).
- m6 No Split Rail slice on the statement (CREATIVE_BRIEF §6); an owner change gives no toast (live region: "Cost saved").
- m7 The statement CSV has no header (consignor, period, rule), no disclaimer and no clawback row. "Export all statements"
  starts N separate CSV downloads and offers no PDF batch.
- m8 `line-strong` borders on canvas measure 2.63:1 (secondary buttons on the landing). Labels carry meaning, so this is
  not a hard failure, but it is below the DS's own 3:1 target.

## Design checks
| Anti-pattern (CREATIVE_BRIEF §4–5) | Result |
|---|---|
| Brand colour on every button | Pass. Actions are Ink; colour is used only for money meaning (fails only in the PDF, C1) |
| SaaS KPI-card kit | Mostly pass. The overview uses the Split Rail. The statement summary (6-up) and import result (5-up) are KPI strips |
| Mono font / accent-word headline / 01-02-03 markers | Pass (no `font-mono`, `tnum` used; only "How it works" numbered) |
| All-caps eyebrows / fade-up on every section | Pass in UI (one hero sequence, rest static); PDF wordmark is all-caps |
| Purple / gradients / glass | Pass. The only gradient is the "estimated" hatch. The mobile header has a light `backdrop-blur` at 95 % |
| Min text 14 px | Fail on the mobile tab bar (12 px) |

Identity: distinctive and coherent. Expanded Archivo display type, a label-strip statement header and a semantic money
palette do not read as generic AI SaaS. Consistency across screens is high. **Contrast (live tokens):** ink/surface
16.17, ink-2/canvas 6.52, ink-3/canvas 4.69, ink-3/consignor-soft 4.66, warning/warning-soft 5.36, negative/negative-soft
5.70, consignor/consignor-soft 5.56, fee fill/surface 3.69: all pass. line-strong/canvas 2.63 (m8). **Keyboard:** the skip
link works, the order is logical, focus is visible on every control (2 px ink/white ring), FAQ `<summary>` is reachable,
segmented radios use roving focus. **Reduced motion:** 0 running animations versus 14 at no-preference, and figures
update instantly. **Mobile:** no horizontal overflow on any screen, and the stacked statement is legible
(`audit-design-mobile-statement.png`).

## Marketing: claim → evidence
| Claim (landing/app) | Evidence | Status |
|---|---|---|
| Statement per consignor from one report | Consignors + Export all (2 CSVs) | Backed |
| Every line tied to a Whatnot Order ID | App and CSV yes; **PDF no** | Partial (C1) |
| Split printed on it / "in words" | Statement header, PDF "Split rule" line | Backed |
| Late refunds off the next balance / "clawed back automatically" | SYN-41013 −$39.28 after week 47 | Backed (app only) |
| "Running balance, carried forward" | Cumulative owed − paid only | Partial (M1) |
| Ties out to the cent when the column exists | "$4,678.78 in the file = $4,678.78 here" | Backed |
| No account / no extension / read in browser / buyer columns dropped | Real upload: only `/api/events` POSTs; "Not stored: … BUYER_NAME" | Backed |
| "Several weeks at once is fine" | `files[0]` only | **Not backed** (M4) |
| Export every statement as PDF or CSV | Per consignor; batch is CSV only | Backed (weakly) |
| Estimated fees labelled; profit incomplete | Settings default 8 % + 2.9 % + $0.30; "Incomplete" pill | Backed |
| Rows flagged one by one | Broken sample: 3 rejected + 3 review, with reasons | Backed (post-commit only, M6) |

Compliance: **no testimonials, user counts, logos or invented stats** (all numbers labelled sample). Non-affiliation
disclaimer in landing footer, FAQ, app footer, statement footer; missing in PDF/CSV (C1, m7). Pricing reads "/month,
planned" + "Pre-launch prototype. Nothing is for sale yet." **No Whatnot logo or partnership implied.** Voice follows
POSITIONING §7 (no "streamline", "powerful" or superlatives).

## Scores (0–100)
- **Product: 66.** The wedge is real and implemented: batch statements, clawback, tie-out and traceability all work in
  the browser. It falls short of "settle up every Monday" because there is no weekly statement (M1), splits change paid
  history (M3), the PDF undermines trust (C1), the own-file path needs manual consignor setup (M7), and the demo's first
  statement is $0.00 (C2). $9.99 is credible but unproven.
- **UI/UX: 74.** The identity is strong and the brief is followed. Accessibility basics are solid: contrast, skip link,
  reduced motion, dialogs. Points come off for the import flow (M6), statement arithmetic (M2), mobile chrome and density
  (M8, m5), focus loss (m1) and the off-brand PDF.
- **Marketing & positioning: 72.** The positioning is clear and differentiated, the hero passes the 10-second test, and
  disclosures are exemplary. Points come off for one false claim (M4), "founding" wording ahead of the owner decision
  (M5), Order-ID/running-balance claims that the deliverable does not fully meet (C1, M1), and the landing→demo mismatch
  (C2).
