# Re-audit (cycle 2): functional, technical & security

Auditor: independent; I did not build or previously audit this code. Date: 2026-11-30. Target: the production build serving
`http://localhost:3000` (`.next/BUILD_ID` 21:04, which includes HEAD `ba6c20b`; working tree clean).
Method: my own Playwright scripts (Chromium at 1440×900 and 390×844, reduced motion), covering the demo journey, an import matrix,
edits with waterfall, statement and export checks, two tabs, the own-data dialogs, a crawl of 131 controls on 7 routes, and XSS and CSV
injection. I used curl for headers and API abuse. Engine probes ran from a scratch vitest file against `src/core` (original failing
inputs). I ran `tsc`, `eslint`, `npm test`, `npm audit`, `playwright --list`, and a secret grep over `git ls-files`.
Cleanup: I removed my 2 `@reaudit.test` interest rows and 1 marked event. `interest.jsonl` is byte-identical to its state before
testing (12 rows). My browser runs also logged about 170 anonymous funnel events with random session ids and no marker. I left them.

## Previous findings: status
| Finding | Status | Evidence (this audit) |
|---|---|---|
| FIN-M1 "Ties out" can be false | **Fixed** | TBD row: file 26.70 vs 17.80 → diff −8.90; cancelled row with net −1.10 → diff +1.10; reversal → `otherAdjustments` +5.00, ties. Demo: 4,678.78 = 4,678.78 |
| FIN-M2 Gross base paid on fully refunded items | **Fixed** | Original input (64.00, refund row −58.57, `[TK]` 60% gross): base 0, share 0. Residual heuristic: see n4 |
| FIN-M3 Comma money misread | **Fixed** | `1,2,3`, `12,50`, `1.234,56`, `--5`, `-$-5`, `1e5`, `€5`, `1 000`, 11-digit amounts → rejected; `1,234.56` → 123456 |
| FIN-M4 Unknown cost under "after fees & costs" | **Partly fixed** | Engine: `missing_cost` warning, profit `null`, overview "Incomplete". The statement, PDF and CSV are still silent (new **N1**) |
| FIN minors (statuses, tip regex, refund on cancelled, partial fees, oversized refund row, PDF overpaid label) | Fixed | regression tests pass; PDF shows the late-refund line and the clawback label |
| T-M1 Re-import with changed mapping double counts | **Fixed** | Own W46, then re-import with Sale price → `ORIGINAL_ITEM_PRICE`: dry run "Everything in this file is already imported", 0 new, 43 dup, Sold $2,425 unchanged. Title+date remap and odd-headers file re-imported with fewer columns: 0 new |
| T-M2 Two tabs overwrite each other | **Fixed** | Expense in A, then in B (no reload): both stored. B's balance updated live after A's payout. Payouts from both tabs kept. Reset in B emptied A |
| T-M3 Demo banner upload mixes real data | **Fixed** | Banner "Use your own CSV" → dialog; "Keep sample data" leaves 74 lines. A file picked in demo → same dialog; confirm → clean workspace (24 lines, no sample consignors, no banner) |
| m1 Honeypot broken | Fixed | filled `website` → 200 `{ok:true, position:0}`, nothing stored. The `position:0` tells a bot it was caught (trivial) |
| m3 Body buffered before size check | Fixed | declared 20 MB → 413; three chunked 200 MB streams → 413 after ≤2.8 MB read; server RSS 130.2 → 130.4 MB |
| m4 Cross-site text/plain accepted | Fixed | text/plain or form + `Origin: https://evil.example` → 415; JSON with evil origin or `Origin: null` → 403 (both APIs) |
| m5 pdf-lib on landing | Fixed | `await import("pdf-lib")`. Landing loads 708 KB of JS in 11 files (was 1.15 MB); the PDF code is only a lazy stub |
| m7 Reset leaves shop name | Fixed | `livesplit.shopName` "Audit Shop" → null after "Clear workspace" |
| m9 Exports don't add up | **Mostly fixed** | Ledger CSV now ends with SUM OF LINES / TIPS / EXPENSES / YOU KEPT; YOU KEPT = overview in 2 states (2131.44; 2020.24 after edits). Gaps remain: n2 |
| m10 PDF "?" glyphs | Fixed (Latin-1) | period "Nov 9 - 19, 2026", 0 "?" in `pdftotext`. Non-Latin-1 names still become "?" (`pdfSafe`) |
| m2 Spoofable X-Forwarded-For, unbounded buckets | Open | 8 rotated XFF values, all past the limiter; `buckets` is never pruned |
| m6 PII accepted in event props | Open | `props.email="victim@…"` → 200, stored |
| m8 No HSTS; m11 mapping not remembered; array body → "check the  field." | Open | headers on `/`, `/app`, 404, static; odd-headers re-import shows empty selects |
| m12 Totals can exceed safe-integer precision | Partly fixed | per-amount cap $9,999,999,999. 20,000 rows × cap can still exceed `MAX_SAFE_INTEGER` (absurd input only) |
| m13 Thin e2e coverage | Improved | 10 tests (5 × 2 projects): own file, tags, empty state, form errors. No two-tab or API-abuse e2e |
| PD-C1 PDF drops Order IDs and clawback; PD-C2 demo has no clawback | Fixed | PDF has an Order ID column, "Late refund on order SYN-41013: -$39.28", and the non-affiliation line. Demo statement balance $1,209.81 with −$39.28 |
| PD-M2 Statement summary doesn't add up | Fixed | 2,091.82 − 39.28 = 2,052.54; 2,052.54 − 842.73 = 1,209.81 (on screen and in PDF). Σ line shares = 2,052.54 |
| PD-M4 "Several weeks at once" / PD-M5 "Founding price" / PD-M6 preview hides problems / PD-M7 own file finds no consignors / PD-M8 duplicate mobile chrome | Fixed | copy gone; dry run lists rejects before confirm (broken: "reject 3 rows" plus row reasons); "Found [MR] on 9 items. Add consignor"; one upload CTA on mobile, no overflow on 7 routes |
| PD-M1 Statements all-time, not weekly; PD-M3 Split change rewrites paid history | Open (M3 mitigated by a notice) | the period comes from all lines; "Applies to every imported sale, including weeks you've already paid." |

## New findings
### Critical
None.

### Major
**N1. Under "after fees and item costs", every payout surface shows an overstated balance as final.** Repro: demo → Consignors →
Marcus "Split on: After fees and item costs" (his 16 items have no cost). Consignor row, statement, PDF and statement CSV show
Owed $2,052.54 / Balance $1,209.81 with no caveat. The statement CSV prints `Item cost 0.00`, and the PDF only restates the rule.
The engine's warning ("Their share is shown as if the cost were $0 — add the cost before paying") appears only in Overview →
Rows to check ("17 rows need review"). The payout path (Consignors → statement → Record payout / Export PDF) never passes through
that panel, so a seller can pay or send an overstated statement. Fix: in `StatementScreen.tsx` and `export.ts`, when any line has
`missing_cost` under an after-costs rule, show "Incomplete: N items have no cost" next to the balance (and in PDF and CSV), and write blank, not 0.00.

### Minor
- **n1. Sample buttons add sample sales to a seller's own workspace (the reverse of the old T-M3).** Repro: clean profile → import your
  W46 → Import → "Week 47 (sample)" → Confirm. The result is "74 sales across 3 shows" with no banner and no warning in the preview. It can be undone with "Remove" on the import.
- **n2. Export leftovers.** The ledger row says "SUM OF LINES (your profit column) 2104.84", but the numeric column sums to 1,027.11.
  The 25 "cost missing" rows are counted at their net (cost $0) and the label doesn't say so. There is no UTF-8 BOM, while the statement CSV contains "−" (U+2212).
  The statement CSV writes unknown cost as `0.00` and has no consignor, period or rule header.
- **n3. Statement under a gross base can't be reconciled by reading it.** With Marcus on "Sale price", SYN-41013 shows Sale $64.00, Refund
  −$58.57 (the seller's debit), Split base $0.00. "Sales after refunds" is $3,312.43, but the "sale price minus refunds" base is $3,307.00.
  The numbers are right (the buyer refund was $64.00); the Refund column is not the refund the rule uses.
- **n4. Full- vs partial-refund heuristic (FIN-M2 fix).** A refund row whose debit is ≥ the line's net counts as a full refund.
  Probe: $10.00 sale (net 8.61), refund row −9.00 → gross-base share 0.00 instead of about $0.60. This underpays consignors on cheap items with partial refunds.
- **n5. A seller with own data who clicks "Open this statement in the demo"** lands on their own overview with no message (the demo only loads into an empty workspace, which is correct).
- **n6. The `X-Forwarded-Host` header is trusted by the Origin check.** A non-browser client can spoof it. Browsers can't add it cross-site without a preflight, so this is informational only.

## Technical checks
| Check | Result |
|---|---|
| `npx tsc --noEmit` / `npx eslint .` | exit 0 / exit 0, no warnings |
| `npm test` | **82/82 pass**, 5 files. Vite warns that `__dirname` in `vitest.config.mts` is unsupported by the native loader (harmless) |
| `npx playwright test --list` | **10 tests**, 1 file (5 tests × desktop/mobile). Not run: it writes screenshots into the repo |
| `npm audit` | 0 vulnerabilities |
| Secret scan (`git ls-files`) | clean. Only the `LIVESPLIT_METRICS_TOKEN` env read; `.env*`, `.data/` and `.next/` are ignored and untracked |
| Headers | CSP, XFO DENY, nosniff, Referrer-Policy and Permissions-Policy on page, 404 and static responses; no `X-Powered-By`. `script-src 'unsafe-inline'`; no HSTS |
| `/api/metrics` | 404 with no token and with `Bearer undefined` |
| XSS | `<img onerror>` item, `<script>` show and `<b>Evil</b><img…>` consignor all render as text: 0 `img[src=x]`, 0 dialogs. File names are slugified |
| CSV injection | ledger cells `'=HYPERLINK`, `'=cmd|…`, `'+SUM`, `'-2+3`, `'@evil`, tab+`=1+1` → `'=1+1` |
| localStorage | keys `livesplit.workspace.v1` and `livesplit.demo` only; no buyer names or `BUYER_*` values (43 KB) |
| Crawl | 131 controls on 7 routes. The only "no effect" items are the current nav tab, presets already selected, the skip link (focus-only) and the native "Choose file" picker. 0 page errors |
| Import matrix | samples 40/34/24/4. Odd headers: Confirm disabled, "Order ID is required.", `"Ref" is mapped to both…`. Empty → "This file is empty."; .png → ".csv only". W47 alone: unmatched refund, waterfall sums, ties out |
| Edits → overview | cost $10 on SYN-42032 → kept −$10.00; −3/"abc" → `aria-invalid`, nothing saved; owner SYN-41003 → Tasha −$76.20; bulk cost 2.00 on 2 rows → +$0.50 (4.50→2.00, missing→2.00); expense $25.50 → −$25.50; split 60→50 → $239.50, 150 rejected; payout $12.34 → balance −$12.34, deleting it restores the balance; abc/0/−5 rejected. **The waterfall sums to You kept in all 9 states checked** |

## Scores
**Functionality: 86/100 (was 78).** All three previous Majors are fixed and verified with the original repro inputs. The
demo now shows the clawback end to end: statement summary, PDF, CSV and overview agree to the cent. Every edit gives the exact expected
delta. Imports are dry-run before confirm. Two tabs stay in sync, and demo and own data are kept apart in the direction that mattered.
Points off: N1 (an overstated payout presented as final on the screens where you pay); the reverse sample-into-own mixing
(n1); exports that still need explaining (n2, n3); all-time statements (PD-M1); mapping not remembered.

**Architecture & security: 87/100 (was 80).** The engine stays framework-free, with Zod at every boundary, no
`dangerouslySetInnerHTML`, formula-safe CSV and a strict CSP. The API layer is now real: streamed body cap (memory flat under
200 MB streams), JSON plus same-origin enforcement (415/403), a working honeypot, and pdf-lib loaded lazily. tsc, eslint, 82 unit tests, 0 vulns
and no secrets. Points off: the rate limiter trusts client `X-Forwarded-For` and never prunes its map; event props accept
personal data; no HSTS and `unsafe-inline` (documented); e2e still skips multi-tab and API abuse; one gap in fix completeness (N1).

## Financial correctness in the demo journey
On the default demo path (landing → demo → overview → consignors → Marcus/Tasha statements → payouts → exports), I found no
wrong number. Sold $5,388.00, fees $631.74, refunds $68.57, consignors $2,339.94 and kept $2,131.44 tie out to the file's
$4,678.78. The waterfall, the statement (owed − paid = balance, Σ line shares = owed), the PDF, the statement CSV and the ledger CSV's YOU KEPT row all
agree, and so do cost, owner, split, expense and payout edits. Wrong numbers are still possible inside the demo with one setting change: switching a consignor
to "After fees and item costs" makes the statement and PDF state an owed and balance that assume $0 cost, with no caveat on
those screens (N1). The overview flags it. Outside the demo, the partial-refund heuristic (n4) can underpay gross-base consignors
by cents on cheap items, and sample files can be merged into a seller's own books (n1).
