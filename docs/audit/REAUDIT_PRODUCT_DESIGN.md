# Re-audit (cycle 2): Product, Design & Marketing, LiveSplit prototype

Fresh, independent auditor. Date: 2026-11-30. Build: the production server at `localhost:3000` (HEAD `ba6c20b`), left
unchanged. Method: Playwright Chromium at 1440x900 and 390x844 (touch), deviceScaleFactor 1. The exported PDF was read with
`pdftotext` and checked again by inflating its FlateDecode streams with Node `zlib`. `/api/interest` was intercepted
with `page.route`, so nothing was written. Evidence is in `docs/audit/screenshots/reaudit-*.png`.

## 1. Previous findings → status
| ID | Status | Evidence |
|---|---|---|
| C1 PDF lacks Order IDs/clawback | **Fixed** (cosmetic leftovers) | The PDF has an "Order ID" column for all 16 lines and "Late refund on order SYN-41013: -$39.28 taken off this item's share". The summary reads Total owed $2,052.54 → Late refunds -$39.28 (already taken off) → Already paid $842.73 → Balance due $1,209.81. The period prints as ASCII "Nov 9 - 19, 2026", and the non-affiliation and not-advice footer is present (`reaudit-pdf-statement.png`). Leftovers: the wordmark is still green all-caps "LIVESPLIT" in Helvetica, the payout row is green, and the shop name is never asked for |
| C2 Demo didn't show the clawback | **Fixed** | The demo now includes week 47. The overview shows Marcus at $1,209.81, and the statement shows SYN-41013 "Late refund −$39.28" (`reaudit-demo-overview.png`, `reaudit-statement-desktop.png`). "Open this statement in the demo" goes to `/app?demo=1&open=marcus` → Marcus's statement |
| M1 Statements all-time, not weekly | **Open** | It still says "Statement for Nov 9 – 19, 2026" and lists all lines. There is no period picker and no opening or closing balance (`StatementScreen.tsx:121-122` is unchanged in logic) |
| M2 Summary doesn't add up | **Fixed** (1¢ nit, n4) | "How the balance adds up": 70 % share before late refunds $2,091.82 − $39.28 = Owed $2,052.54 − Paid $842.73 = **$1,209.81**. "Sales after refunds" is labelled |
| M3 Split change rewrites paid history | **Partial** | 70→80/20 still re-prices paid week 46, and the clawback moves from −$39.28 to −$44.89 (`reaudit-split-change.png`). There is now a note ("Applies to every imported sale, including weeks you've already paid"), a live-region balance and a toast with Undo. There is no effective-from date |
| M4 "Several weeks at once" | **Fixed** | Copy now reads "Import one weekly file at a time; rows you already imported are skipped" |
| M5 "Founding price" before owner decision | **Fixed** | `grep -ri founding src/` returns 0 hits. The copy says "Join the early-access list" and "Planned price: $9.99/mo" |
| M6 Import preview hides problems | **Fixed** | The broken file shows "Will import 4 sales, reject 3 rows" with 3 rejected + 3 review rows *before* confirm. The mapping is collapsed ("All required columns matched"). A sticky bar keeps Confirm in view (desktop y≈831, mobile y≈723) (`reaudit-broken-preview.png`, `reaudit-mobile-broken-preview.png`) |
| M7 Own file doesn't find consignors | **Fixed** | Both the import result and Consignors offer "Found [MR] on 4 items. Add consignor" (`reaudit-sheet-result-toast.png`, `reaudit-tag-suggestions-mobile.png`) |
| M8 Duplicate mobile chrome | **Fixed** | The header "Upload CSV" is hidden while the sample banner shows and on Import. Chrome is now 56 + ~65 px. One new issue on Import in sample mode (N1) |
| m1 Focus loss | Fixed | After preview and after confirm, focus goes to the result `H2` |
| m2 Form one-error-at-a-time | Fixed | An empty submit shows all 4 errors and focuses the email field. A bad email is not posted (`reaudit-form-errors.png`) |
| m3 12 px tab labels | Fixed | Bottom tabs are 14 px and 56 px tall |
| m4 Clawback/late-refund wording | Fixed | The same-week refund now reads "Refunded"; "Late refund" is used only for real clawbacks |
| m5 Long mobile sales | Open | Sales page is 11,930 px on mobile and 8,914 px on desktop |
| m6 No Split Rail on statement / owner toast | Partly open | There is no rail slice on the statement. Split changes now toast |
| m7 CSV header / batch PDF | Partial | The CSV gains LATE REFUNDS and BALANCE rows. It still has no consignor, period or rule header and no disclaimer. "Export all statements" still fires N separate CSV downloads and offers no PDF |
| m8 line-strong 2.63:1 | Open | `--color-line-strong: #8a95a5` is unchanged |

## 2. Fresh journey: new Whatnot card seller with consignors
- **Landing (10-second test): passes.** The H1, subhead and "No account. No extension." are above the fold on both sizes
  (`reaudit-landing-desktop.png`, `reaudit-landing-mobile.png`). There is no horizontal overflow (page heights: 6,447 px desktop, 8,859 px mobile).
- **Time to the clawback statement:** "Try the live demo" → overview, then scroll (Marcus sits at y = 898 on desktop and
  1,471 on mobile) → tap Marcus → statement showing the late refund. That is **2 clicks**: 0.21 s on desktop and 0.35 s on mobile (warm local build).
  Alternatively it takes **1 click** on "Open this statement in the demo", which sits 2,436 px down the landing. Cycle 1 needed 7 interactions and still showed a $0 first statement.
- **Statement:** Order IDs, the rule in words, "How the balance adds up" and a red-ruled late-refund line. It is legible on
  mobile (`reaudit-mobile-statement.png`). Export PDF and Export CSV both download on desktop and mobile, with a toast.
- **Change split:** the figures re-tally instantly. Custom 120 % gives "Enter a percent from 0 to 100".
- **Spreadsheet sample:** 24 rows, 8 columns auto-matched, then tag suggestions. The overview marks "≈ Fees estimated" and "Not checked" for tie-out.
- **Broken sample:** issues are listed in the preview, wording is plain, and nothing is hidden behind the commit.
- **Use your own CSV** (from demo): a dialog says "This clears the sample data…", with Keep or Clear. The demo path is protected.
- **Early-access form:** all errors appear at once. A valid POST carries `{email, sellerType, consigns, plan, website:"", source}` and
  the success state reads "You're on the list." No card and no price commitment are implied.

## 3. Claims → evidence (landing)
| Claim | Status |
|---|---|
| Statement per consignor from one upload; Order ID on every line; split in words | Backed (app, PDF, CSV) |
| Late refunds come off the next balance / "clawed back automatically" | Backed (demo, PDF, CSV) |
| "Carries the balance into next week" / "Running balance, carried forward" | **Partial.** Only a cumulative owed − paid; no weekly period (M1) |
| Ties out to the cent "or show you the lines that don't" | Backed ($2,125.51 = $2,125.51 for week 46; a "Differs by … Show lines" state exists in code) |
| No account, no extension, read in browser, buyer columns dropped | Backed ("Not stored: … BUYER_NAME …") |
| "Export every consignor statement as PDF or CSV" | Weak. PDF is per consignor only; batch export is CSV only (m7) |
| FAQ "Other spreadsheets… you match their columns once" | **Not backed.** The mapping is re-detected on every file (`ImportScreen.tsx:291`) and no saved mapping exists (n5) |
| Social proof / stats / logos | None. All figures are labelled "(sample)" / "Sample data" |
| Disclaimer | Present on the landing footer, FAQ, app footer, PDF footer, and as "We never move money" |
| Pricing | Honest: "Planned price", "/month, planned", "Pre-launch prototype. Nothing is for sale yet." No fake anchor |

## 4. New findings
### Major
**N1: Sample-card imports in a clean profile mix silently with the seller's own file.** On `/app/import` in a new profile, take a
"Seller spreadsheet" sample, confirm it, then upload your own week-46 file. That gives **64 sales across 4 shows** with no
"Sample data" banner and no warning dialog. The tie-out reads "Not checked: Your file has no net amount column", even
though the seller's own file has one, and [MR]/[TK] counts merge synthetic and own items (`reaudit-sample-own-mixed.png`).
The protection only covers the `?demo=1` workspace. A seller who tries a sample first gets wrong consignor
statements. *Fix:* treat any sample-card import as a sample workspace (banner + `StartOwnDataDialog` before the first own file).

**N2: The sample note on Import is broken on mobile (regression).** At 390 px the "The sample files below add to the sample
workspace…" paragraph collapses to a one-word column under the "Start with your own data" button. The text is clipped
("sa / wo") and the card is about 420 px tall (`reaudit-mobile-import-sample-note.png`). This is the first thing a
demo user sees on the Import tab. Cause: `min-w-0 flex-1` (basis 0) inside `flex-wrap` (`ImportScreen.tsx:361-363`).
*Fix:* use `basis-full sm:basis-0` or a stacked layout below `sm`.

### Minor
- n1: The import toast (bottom-left, 6 s, pointer events on) covers the primary "See results" button at 1440x900
  (`reaudit-sheet-result-toast.png`).
- n2: The demo overview's "Rows to check" flags the showcase clawback: "SYN-41013 … Their share is $0 — check your
  agreement" (`reaudit-overview-review-flag.png`). It reads as if the agreement were wrong, when this is the feature working as intended.
- n3: The Spreadsheet preview says "Nothing to review" but does not warn that fees will be estimated. That only appears on
  the overview after commit.
- n4: The statement label "Owed (70% of split base)" shows $2,052.54, but 70 % × $2,932.18 is $2,052.53 because shares are
  rounded per line. Consignors who check will find the 1¢ difference. *Fix:* say "sum of line shares".
- n5: The FAQ claim "you match their columns once" (see §3).
- n6: On the desktop demo, "Try the live demo" lands on an overview where Marcus and the clawback start at y = 898 (just below
  the fold). Nothing above the fold mentions the late refund except "2 refunds matched (SYN-41002, SYN-41013)".
- n7: Left over from C1: the PDF uses a green all-caps wordmark and Helvetica, and the generic "seller's Whatnot sales report" stands in for a shop name.

## 5. Scores (0–100)
- **Product: 74 (was 66).** The demo now proves all five differentiators in 2 clicks. The PDF a consignor receives
  is trustworthy, the import catches problems before commit, and your own file finds its consignors. It still is not a
  "settle up every Monday" tool: there is no weekly statement or opening/closing balance (M1), and split edits still
  re-price paid weeks (M3, warned only). N1 can put synthetic sales on a real seller's statements.
- **UI/UX: 79 (was 74).** The statement arithmetic is now laid out as a ledger, the import flow is clear with a sticky
  confirm, the form validates properly, mobile chrome is lighter, focus management is fixed, and tab text is 14 px. Points come off
  for the mobile Import regression (N2), the toast over the primary action (n1), very long Sales pages (m5) and the
  line-strong contrast (m8).
- **Marketing & positioning: 80 (was 72).** The landing and the demo now tell the same story. The false multi-file claim and the
  premature "founding" wording are gone, pricing is labelled honestly, there is no invented social proof, and the disclaimer appears everywhere.
  Remaining gaps: "carries the balance into next week" outpaces the all-time statement (M1), "PDF or CSV" for every
  statement is only half true for batch export, and the FAQ claims column mapping is remembered when it is not.
