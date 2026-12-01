# Re-audit V2 (cycle 2, final): Product, Design & Marketing

Fresh, independent auditor · 2026-12-01 · production server at `localhost:3000`, HEAD `6515b12`. I didn't restart or rebuild it.
Method: Playwright Chromium at 1440x900 and 390x844 (touch), deviceScaleFactor 1. I followed one workspace through the whole run, carrying `storageState` between steps.
Downloads were read with `pdftotext` and rendered with `pdftoppm`. `/api/interest` and `/api/events` were intercepted with `page.route`, so nothing was stored.
Evidence: `docs/audit/screenshots/reaudit-v2c-*.png` (31 files). No console or page errors on any route, and no horizontal overflow at 390 px.
Persona: a US card seller with two consignors. Run: landing, demo, This week, batch close, then Tasha's loop:
partial payment, a rule change, NOT FINAL, closing #2, carry-forward, paying in full, and a week-48 import.

## 1. Previous findings → status
| # | Status | Evidence |
|---|---|---|
| M1 stepper hides the step that's due | **Fixed** for the case that was reported. A second track, "Statement #1: $14.20 still to pay (part paid) · Share #1 · Record payment", sits next to the draft steps. The overview, list and This week show a "#1 awaiting payment" chip. A new variant appears after full payment (N1). | `due-chip`, `partial-paid`, `mobile-partial-paid` |
| M2 export prints the wrong rule / NOT FINAL counts disagree | **Fixed**. With 3 versions (60 % gross → 65 % after costs from Nov 16 → 60 % gross from Nov 19), the closed #2 CSV prints the rule of each sale, and the PDF lists both dated versions. NOT FINAL reads "2 need cost" in the header, draft, close bar, list, overview and ledger CSV. This also covers m9, the move *from* after-costs. | `closed2-two-rules`, `pdf-statement2-two-rules`, `notfinal-*` |
| M3 two parallel models | **Fixed**. The header has only "Statement #N PDF/CSV" ("the file to send"). The all-time view is a collapsed "Ledger (all weeks) · Not a statement" with a CSV labelled as not a statement. There is one payment form. "Export latest statements" downloads the latest closed PDF for each consignor plus one combined CSV. The mobile consignor page went from 10.8k px to 4.1k px. | `consignors-export-latest`, `rule-versions` |
| M4 two split editors | **Fixed**. The list is read-only ("Split 60/40 on sale price · 3 versions · Change →"). Only the dated form with a note creates versions. | `notfinal-list` |
| M5 recurring value not shown | **Fixed**. The This week panel is above the fold on desktop (y=179) and mobile (y=287). It shows readiness per consignor, a batch close with a confirmation that lists amounts and what is excluded, and Awaiting payment. On the landing, statement #2 replaces the old teaser (opening #1, the late refund, the payment for #1, closing; checked to the cent), and there is a 5-step loop. | `overview-this-week`, `batch-dialog`, `landing-statement2` |
| M6 intent attribution | **Fixed**. `/?src=validation_test` puts `src:"validation_test"` on every event (landing_view → cta_demo_click → demo_started → statement_closed → payment_recorded → export_* → interest_submitted), and it survives navigation. The form posts `source:"landing:validation_test"`. The §6 wording matches the page. | `form-success` |
| m1 sentinel "Rule from 2000-01-01" | Fixed ("Rule from the first sale" / `RULE VERSION,from the first sale`) | `pdf-statement1-partial` |
| m2 PDF lacks still-to-pay / off-brand | **Partial**. It now has "Paid against this statement / Still to pay" and "Unpaid balance carried into statement #2". It still uses ISO dates, Helvetica, a grey wordmark and no "Graded" label strip, and the "Generated Dec 1, 2026" line uses a different date format from the body. | `pdf-statement1-partial` |
| m3 amber overload | Fixed. "Partially paid" is consignor-blue; amber is kept for Needs review and Not final. | `history-carried` |
| m4 Owed slides left | Fixed | `notfinal-list` |
| m5 toasts cover form | Fixed on desktop (top-right). On mobile the toast covers the top 60 px of content for a few seconds. | `toast-payment-form`, `mobile-partial-paid` |
| m6 mobile duplicate close CTAs | **Partial**. "Go to close" is gone. Persistent chrome is still 56 + 102 + 57 px = 25 % of 844 px, because the sticky close bar now wraps to 2 lines. | `mobile-statement-chrome` |
| m7 rejected imports | Fixed. There's no greyed Confirm, the sticky bar offers "Choose another file", and "Where do I find the Weekly Orders Report?" is open. The copy reads "1 row in CAD was set aside" and "skip 1 duplicate". | `import-*-rejected`, `import-w48-preview` |
| m8 doc drift | **Partial**. BRAND_SHORTLIST §4 and REAL_DATA §6 are updated. POSITIONING.md:101 still says "reserving the founding price" and :105 still says "Founding plan". | — |
| m9 after-costs → other base | Fixed (tested; see M2) | `notfinal-statement` |

## 2. New findings
### Critical
None. Every figure I checked reconciles to the cent. Tasha #2: $34.20 + $169.70 − $20.00 = $183.90. 65 % × ($197 − $22.35 fees − $120 cost) = $35.52.
Closed snapshots stay unchanged after the rule edits, payments and the week-48 import.

### Major
**N1: A payment on its own makes a statement "ready to close", so the app pushes the seller to close weeks that have no imported data.**
After Tasha #2 is paid in full (Dec 1), the stepper changes to "Import ✓ 1 payment since the last close · Close: Statement #3 (current)".
The draft's Through field says "Tue, Dec 1, 2026 (**latest sale**)", but there are 0 entries; Dec 1 is the payment date (`stepper-after-full-pay`).
The This week panel then makes "Close all ready statements through **Sun, Nov 29**" its primary action: "Tasha: Ready: #3", "$0.00", with no Whatnot data after Nov 19.
Marcus is excluded: "Statement #2 can't end on Nov 29" (`payment-only-ready`). Confirming creates **#3 "Nov 20 – 29, Paid, $0.00"**, which holds only a payment dated Dec 1, outside its own period (`payment-only-closed`).
I then imported the Week 48 sample. Its preview gives no warning that 3 of Tasha's rows fall inside a closed statement (`w48-preview-no-warning`).
Those sales arrive on #4 as one lump: "Correction to statement #3 … $48.00". There is no Order ID line, no rule and no split base (`lump-correction`).
That breaks the "every line is a Whatnot Order ID" promise for a normal sequence of actions: close, pay, then import next week.
In a real cadence (close Sunday, pay Tuesday) the panel would nag every week to close a payment-only statement "through Tue (latest sale)".
Cause: `readiness()` in `ThisWeek.tsx:27` and `loopSteps()` treat `d.payouts.length` as closeable content, and `suggestedEnds` (`settlement.ts:351-354`) runs up to the latest payment date.
*Fix:* a draft with no entries is "Nothing to close". Payments ride along on the next statement that has entries. Stop end dates at the latest *imported data* date and label payments correctly.
Have the import preview warn "N rows fall in closed statement #3 and will post as a correction", and itemise those corrections by Order ID.

### Minor
- n1: The This week result banner is stale and contradicts the rows. It says "Marcus: skipped (Statement #2 starts Nov 16)" directly above "Marcus ✓ Ready: #2 through Thu, Nov 19".
  On first load, the Sunday-only filter hides Marcus's only valid end, and the reason given ("starts Nov 16") doesn't explain that his week isn't complete in the data (`batch-done`, `mobile-batch-done`).
- n2: The closed PDF has no per-line rule column, and on after-cost splits it shows no base breakdown. A consignor sees "Base $54.65" but not $197 − $22.35 fees − $120 cost.
  With two versions, they have to map lines to rules by date. The CSV has the rule per line but not the fees or cost either (`pdf-statement2-two-rules`).
- n3: Carried-forward wording. #1's detail header says "Balance carried to #2: **$34.20**" with "Paid against this statement −$20.00", and the PDF says "Unpaid balance carried…".
  Only $14.20 was unpaid. #2 then lists the same $20 again as "Payment Dec 1" without "for #1" (the landing teaser does say "for #1"). The pill stays "Partially paid" after #2 is paid in full (`history-carried`).
- n4: The mobile landing statement #2 teaser has misaligned money columns: entry amounts sit at x≈245 and the opening/closing amounts at x≈360.
  The table is 360 px inside a 348 px clip, with a hidden 12 px scroll and an empty header cell (`landing-teaser-mobile`). This is the main marketing artifact on mobile.
- n5: The desktop This week "Through" select clips its value ("Sun, Nov 29, 202…") (`payment-only-ready`).
- n6: The CSV `RULE VERSION` rows put the internal id (`rv_mx4x…`) in the "Ledger transaction ID" column.
  "Export latest statements" fires 3 separate downloads, and real Chrome will show a "download multiple files" prompt.

## 3. Claims audit
| Claim | Status |
|---|---|
| One upload → a statement per consignor; Order ID per line; split printed in words | Backed for imported rows. Not backed for rows posted as a correction after N1 (lump line). |
| Late refunds on the next statement; closed weeks don't change | Backed (Marcus SYN-41013 on #2; snapshots unchanged after rule edits, payments and the w48 import) |
| "Close each consignor's week, or all ready ones at once" | Backed (batch close with confirmation). Over-eager with payment-only drafts (N1). |
| Share as PDF, CSV or text; "Record what you paid and how"; "We don't move money" | Backed (Share block, note field, disclaimer) |
| Ties out to the cent when the net column exists | Backed ($4,683.38 = $4,683.38 across 74 lines) |
| No account or extension, file read in the browser, buyer columns dropped | Backed ("Not stored: … Buyer Name …") |
| Social proof | None invented. Every figure is "(sample)" or "Sample data", and the files are named "synthetic-…". The list position after the form is a real count. |
| Disclaimer | Landing footer, FAQ, app footer, PDF/CSV footers, ledger panel |
| Pricing | Honest: "Planned price: $9.99/mo", "/month, planned", "Nothing is for sale yet", "No card needed" |
| Rebrand | Not applied (`LiveSplit`, "working name" in the footer; ShowSplit only in the docs) |

## 4. Scores (0–100)
- **Product: 85 (was 79).** All six Majors are genuinely resolved. There is one weekly statement model, the rule history is evidence, per-sale rules and NOT FINAL agree everywhere,
  and there's a due-payment track, a batch close, carry-forward and attribution. The rejections of the Ledger and Seller API files explain themselves.
  Held back by N1: it is reachable by doing exactly what the app suggests, and it degrades traceability, the core promise. Also by the unexplained after-cost base in the consignor PDF (n2).
- **UI/UX: 83 (was 78).** The consignor page is less than half its old length and has one of everything. The due chip, a status palette that separates money from data quality,
  well-placed toasts and actionable rejected imports are good. The This week panel is clear and one-handed on mobile.
  Points off for the misdirecting stepper and "latest sale" label after full payment (N1), the contradictory batch banner (n1), the misaligned mobile teaser (n4),
  25 % persistent chrome on mobile (m6) and the clipped select (n5).
- **Marketing & positioning: 85 (was 79).** The landing now sells the weekly loop that justifies a monthly price: a closed statement #2 with opening, late refund, payment and closing,
  plus a 5-step loop. Every claim I tested is backed. There is no invented proof, the disclaimer is in place, pricing is honest, there's no rebrand, and per-community attribution works end to end.
  Points off: the consignor-facing PDF still isn't on-brand (m2), the mobile teaser glitch (n4), and the "founding" drift left in POSITIONING.md (m8).
