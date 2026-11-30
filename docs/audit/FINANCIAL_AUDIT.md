# LiveSplit financial engine — independent audit

Date: 2026-11-30 · Scope: `src/core/*` against `docs/architecture/FINANCIAL_RULES.md`, tests in `tests/unit/` · Commit `0d0a2d0`.
Auditor did not write the code. No file under `src/` or `tests/unit/` was changed.

## Method
1. **Independent recomputation.** A stdlib-only Python script (`python3 -I`, `decimal`, integer cents, ROUND_HALF_UP = half away from zero) read both weekly fixtures directly and recomputed every figure from the raw columns: `POST_COUPON_PRICE` (gross), `COMMISSION_FEE + PAYMENT_PROCESSING_FEE + TAX_ON_*` (fees), `SHIPPING_FEE` (seller shipping), `TIPS` and `ORDER_REFUND` rows, ownership by `[MR]`/`[TK]` tag or SKU prefix, Marcus 70% after fees, Tasha 60% of gross, a payout to Marcus equal to his week-46 amount owed, an $18.40 expense, and Σ `TRANSACTION_AMOUNT`.
2. **Engine figures.** A vitest file kept in a scratch folder (own config, `node_modules` symlinked; nothing installed) ran `buildDemoWorkspace` → `computeLedger`, then imported w47 through `previewImport`/`commitImport`.
3. **Edge-case probes.** Two more scratch vitest files (about 60 probes) called `parseMoney`, `parseDate`, `parseStatus`, `parseRowKind`, `splitAmount`, `applyBps`, `computeLedger`, the CSV import pipeline, `csvCell`, `pdfSafe` and `statementToPdf`. Code review covered the rest.
4. `npm test`: **4 files, 59 tests, all passing.**

## Recomputation (demo: week 46 alone, then after the week-47 import)
| Figure | Independent W46 | Engine W46 | Independent W46+47 | Engine W46+47 | Match |
|---|---|---|---|---|---|
| Sale lines / orders | 40 / 40 | 40 / 40 | 74 / 74 | 74 / 74 | yes |
| Gross (post-coupon) | 2,425.00 | 2,425.00 | 5,388.00 | 5,388.00 | yes |
| Refunds (refund rows) | 10.00 | 10.00 | 68.57 | 68.57 | yes |
| Commission | 194.00 | 194.00 | 431.04 | 431.04 | yes |
| Processing | 92.30 | 92.30 | 197.98 | 197.98 | yes |
| Tax on fees | 1.73 | 1.73 | 2.72 | 2.72 | yes |
| **Total fees** | 288.03 | 288.03 | 631.74 | 631.74 | yes |
| Seller-paid shipping | 23.96 | 23.96 | 53.91 | 53.91 | yes |
| Tips | 22.50 | 22.50 | 45.00 | 45.00 | yes |
| Net (lines + tips − refunds) | 2,125.51 | 2,125.51 | 4,678.78 | 4,678.78 | yes |
| Σ TRANSACTION_AMOUNT (file) | 2,125.51 | 2,125.51 (recon) | 4,678.78 | 4,678.78 (recon, diff 0) | yes |
| Marcus owed | 842.73 | 842.73 | 2,052.54 | 2,052.54 | yes |
| Marcus paid | 842.73 | 842.73 | 842.73 | 842.73 | yes |
| Marcus clawback (SYN-41013) | 0.00 | 0.00 | 39.28 | 39.28 | yes |
| Marcus balance | 0.00 | 0.00 | 1,209.81 | 1,209.81 | yes |
| Tasha owed = balance | 34.20 | 34.20 | 287.40 | 287.40 | yes |
| Total consignor share | 876.93 | 876.93 | 2,339.94 | 2,339.94 | yes |
| Item costs (file COGS) | 95.50 | 95.50 | 189.00 | 189.00 | yes |
| Own lines missing cost | 16 | 16 (incomplete) | 25 | 25 (incomplete) | yes |
| Estimated profit (incl. −18.40 expense) | 1,134.68 | 1,134.68 | 2,131.44 | 2,131.44 | yes |

**No mismatches.** The 39.28 clawback is 70% × 56.11 (the line's earlier net). After week 47 it is netted against Marcus's new week-47 shares, so his balance stays positive.

Briefing example: sale 100.00, refund 10.00, fees 9.00, cost 5.00, 60% of base after fees & costs. Via a same-row refund: net 81.00, base 76.00, consignor **45.60**, seller **30.40**. Via a refund row instead: same result, and the clawback is shown as 6.00. **Pass.**

## Edge-case results
| Case | Expected | Actual | Verdict |
|---|---|---|---|
| Split parts sum to base (bases −500…5000 × 7 rates) | 0 violations | 0 | Pass |
| Half-cent: 0.01@50%, 0.15@70% | 0.01/0.00; 0.11/0.04 (half away from zero) | same | Pass |
| Negative base in the engine | share 0 + warning | 0 + `negative_split_base` | Pass |
| Full refund, no amount | refund = gross | 100.00 (fees still charged, net −11.20) | Pass |
| "Partially refunded", no amount | warning | refund 0, **no warning** | Minor |
| Refund row 500.00 on a 10.00 sale | `refund_exceeds_sale` | **no warning** (check skipped when refund rows exist) | Minor |
| Refund row, order not imported | deducted + warning | deducted, `refund_unmatched` | Pass |
| Refund row on a **cancelled** order | not deducted twice | sale excluded **and** 50.00 deducted as unmatched | Minor |
| Multi-item order refund | goes to the right item | goes to the 1st item, info note only (documented) | Minor (documented) |
| Gross-base consignor, full refund via Whatnot net refund row (−58.57 on 64.00) | base 0 | **base 5.43, share 3.26** | **Major** |
| Cancelled row with fees | excluded + warning | excluded + `cancelled_with_fees` | Pass |
| Giveaway $0 + 5.99 label | fees 0, net −5.99, cost doesn't block completeness | same | Pass |
| File fees + estimate | never both | never both | Pass |
| Component vs total fee off by 1¢ / 2¢ | tolerate / warn | tolerate / warn | Pass |
| Only a Commission column (broken fixture) | processing flagged | processing silently 0, `feeSource=file` | Minor |
| Same file twice | 0 new rows | 5 duplicates skipped | Pass |
| Overlapping file; reformatted "10" vs "$10.00" | overlap skipped | skipped | Pass |
| Identical rows in one file | kept + warning | kept + `identical_row_in_file` | Pass (as specified) |
| Unknown status "Pending" | counted + warning | same | Pass |
| Status "Refund denied" / "Unpaid" / "Not shipped" | review | full refund / completed / completed, **no warning** | Minor |
| `"1,2,3"` | reject | **123.00** | Major (see M3) |
| `"12,50"` / `"1.234,56"` (EU format) | reject | **1,250.00** / **1.23** | Major (see M3) |
| `"$-"`, `"1e5"`, `"€5"`, `"1 000"` | reject | rejected | Pass |
| `" $ 5 "` | 5.00 | 5.00 | Pass |
| `"--5"`, `"-$-5"` | reject | +5.00 | Minor |
| 90,071,992,547,409.91 (MAX_SAFE in cents) | reject or cap | accepted; `applyBps` off by 1¢; Σ of two exceeds MAX_SAFE unchecked | Minor |
| `02/30/2026`, `13/01/2026` | warn | warn, kept without date | Pass |
| `11/09/99` | 1999 or warn | **2099-11-09** | Minor |
| CSV cells `= + - @ \t \r` | prefixed with `'` | prefixed | Pass |
| CSV cells `" =1+1"`, `"\n=1+1"`, `"＝1+1"` | prefixed | quoted, not prefixed | Minor (low risk) |
| PDF with emoji, NUL, RTL override, CJK, U+2028 | no throw | renders, unsupported chars → `?` | Pass |
| Profit incomplete when own costs are missing | `profitComplete=false` | false (16 / 25 lines) | Pass |
| Consigned line, rule `after_fees_and_costs`, cost unknown | flagged | **cost treated as 0, share 54.60, complete=true, no issue** | **Major** |
| Recon when a line lacks the file's net | `available=false` | false; UI shows "Not checked" | Pass |
| Recon with a rejected row (COGS "TBD") | differs | **ties out 17.80 = 17.80; file Σ = 26.70** | **Major** |
| Recon, cancelled row with net −1.10 | differs | **ties out; file Σ off by 1.10** | **Major** |
| Recon, `ORDER_REFUND_REVERSAL` +5.00 | differs | **sign flipped to −5.00; ties out at 7.80; file Σ = 17.80** | **Major** |

## Findings
### Critical
None. On the Whatnot fixtures every figure matches the independent recomputation to the cent.

### Major
- **M1 — "Ties out" can be false.** `engine.ts:427-453` compares only lines that were kept and not cancelled, and adds adjustment amounts **after** normalisation (`normalize.ts:163` makes every refund-type amount negative). Rows that were rejected, cancelled rows with a non-zero net, and refund-type rows with a positive amount therefore drop out of both sides. Failing input: `ORDER_EARNINGS,B1,Card,10.00,0.80,0.30,8.90,TBD` + `ORDER_EARNINGS,B2,Card,20.00,1.60,0.60,17.80,` → badge "Ties out" at 17.80, while the file's Σ TRANSACTION_AMOUNT = 26.70. Likewise refund −5.00 + `ORDER_REFUND_REVERSAL` +5.00 → LiveSplit 7.80 vs file 17.80, still "ties out". Fix: compute `fileTotal` from the raw net of **every** parsed row, including rejected and cancelled ones, and keep the sign as written in the file.
- **M2 — Gross-base consignors are paid on fully refunded items.** `engine.ts:197` (`gross − refund`) uses the refund row's `TRANSACTION_AMOUNT`, which is the seller's net debit after Whatnot hands back commission (the fixture's own SYN-41013: −58.57 on a 64.00 sale). Failing input: a `[TK]` 60%-of-gross line of 64.00 with fees 5.12/2.46/0.31 and refund row −58.57 → base 5.43, Tasha owed **3.26** on an item the buyer got fully refunded. Totals also show refunds 58.57 while fees stay at 7.89. Net and after-fees bases are still correct. Fix: for the gross base, use the buyer refund (`POST_COUPON_PRICE`/BUYER_PAID on the refund row) or reverse fees explicitly.
- **M3 — Comma handling turns invalid or EU-format money into large wrong amounts with no warning.** `money.ts:44` strips every comma. `"12,50"` → 1,250.00 (100×), `"1.234,56"` → 1.23, `"1,2,3"` → 123.00. The comma test is caught only if the file has its own net column (the recon then shows a difference); otherwise totals and consignor shares are silently wrong. Fix: accept only `^\d{1,3}(,\d{3})*(\.\d+)?$` and reject everything else.
- **M4 — Unknown cost counts as $0 in an `after_fees_and_costs` split, and the result is presented as complete.** `engine.ts:195` (`const c = cost ?? 0`). Failing input: a consigned 100.00 line, fees 9.00, rule 60% after fees & costs, no cost → share **54.60** (it is 51.60 once a 5.00 cost is entered). `profitComplete=true`, no issue raised. This is the briefing's own rule. Fix: raise `missing_cost` and mark the result incomplete when `rule.base === "after_fees_and_costs"` and the cost is null.

### Minor
- `normalize.ts:20-25` status matching ignores negation: "Refund denied"/"Refund declined" → full refund (and the spec says "declined" means cancelled); "Unpaid"/"Not shipped" → completed. None of these raise a warning. `normalize.ts:37`: `/tip/` matches "MULTIPLE", "STRIPE_TIP_FEE" → seller tip income.
- `engine.ts:174` skips the `refund_exceeds_sale` warning whenever refund rows are attached (input: 10.00 sale, −500.00 refund row → no warning), which contradicts the spec. "Partially refunded" with no amount → refund 0, no warning.
- `engine.ts:300,319`: a refund row for a cancelled order is unmatched, so the 50.00 is deducted even though the sale was already excluded, and the message tells the user to "import the earlier week".
- `engine.ts:56-65`: a file with some fee columns (e.g. only `Commission`, as in `fixtures/synthetic-broken-rows.csv`) gets processing = 0 labelled `file`, with no warning. Profit is overstated by about 2.9% + 0.30 per order.
- `money.ts:28-60`: no plausibility cap (up to $90 trillion is accepted); `applyBps` is off by 1¢ near MAX_SAFE (e.g. 9007199254740991 × 60%); sums in `accumulate` are not overflow-checked. `"--5"` → +5.00.
- `normalize.ts:50`: two-digit years always map to 20xx (`11/09/99` → 2099). US M/D order is assumed without a warning (`09/11/2026` → Sep 11).
- `export.ts:248`: cells with leading whitespace or LF before `=` are quoted but not apostrophe-prefixed. Low risk (Excel treats them as text), but OWASP suggests also stripping or prefixing them.
- `export.ts:136`: a negative balance (clawback owed by the consignor) prints as "Balance due −$X" on the PDF, and clawbacks are not itemised on the statement.
- `workspace.ts:179`: `removeConsignor` silently deletes that consignor's payout history.
- `engine.ts:366`: per-show results are keyed by livestream title, so W46 and W47 "Sunday Night Slab Breaks" (LS-7781 / LS-7852) merge into one show.
- `normalize.ts:184-191`: quantity never multiplies money. This is correct for Whatnot (the price is the line total) but wrong for spreadsheets that hold a unit price.

## Overall verdict
The engine's arithmetic is **correct on the reference data**: integer cents throughout, half-away rounding, splits that always sum to the base, no double-counted fees, working duplicate protection, the briefing example and the 39.28 clawback all reproduce exactly, and the 59 tests pass. It is **not yet safe for real payouts**:
- the "ties out" badge can be shown when it is false (M1);
- consignors paid on gross are overpaid on refunds that come as refund rows (M2);
- comma-formatted money can be misread silently (M3);
- an unknown cost inflates `after_fees_and_costs` shares and is still presented as complete (M4).

All four are local fixes and should be covered by tests before any real money is reconciled.

## Remediation (Product Lead, cycle 1 — 2026-11-30)
| Finding | Status | Change | Regression test |
|---|---|---|---|
| M1 ties-out can be false | Fixed | per-import `fileNet` over all non-duplicate rows; positive refund rows → income; availability requires every import's net | `tests/unit/audit-regressions.test.ts` (M1 ×3) |
| M2 gross base pays on refunded items | Fixed | buyer refund derived from refund-row debit vs sale net (full vs partial) | M2 ×2 |
| M3 comma money misread | Fixed | strict thousands-separator regex, ambiguous signs rejected, plausibility cap | M3 ×7 |
| M4 unknown cost under after-costs | Fixed | `missing_cost` warning, profit `null` → incomplete | M4 |
| Minor: negated statuses, tip regex | Fixed | `parseStatus`, `parseRowKind` | minor ×2 |
| Minor: refund_exceeds_sale skipped with refund rows | Fixed | compared against buyer total + fees + shipping | minor |
| Minor: refund on cancelled order deducted | Fixed | ignored with `refund_on_cancelled` info | minor |
| Minor: partial fee columns silent | Fixed | `fees_partial` warning | minor |
| Minor: PDF negative balance / clawbacks not itemised | Fixed | "Overpaid – deduct from next payout", late-refund lines in PDF + CSV | covered by export test |
| Minor: 2-digit years, M/D assumption, quantity × price, show merge by title, removeConsignor deletes payouts, leading-whitespace formula cells | Open (documented) | — | — |
Unit tests: 59 → 78, all passing.
