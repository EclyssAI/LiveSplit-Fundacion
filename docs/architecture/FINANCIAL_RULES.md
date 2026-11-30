# Financial rules (engine contract)

Implemented in `src/core/engine.ts`, `normalize.ts`, `money.ts`. Covered by `tests/unit/*.test.ts`.
These rules are product logic, not accounting or tax advice. The frontend must not change them.

## Units & rounding
- All money is **integer cents**; rates are **basis points** (60% = 6000 bps).
- Parsing never goes through floats (string digits → cents; third decimal rounds half away from zero).
- `applyBps` rounds half away from zero. In a split, the **consignor share is rounded and the seller gets the remainder**, so `consignor + seller === base` always.

## Input rows
| Row kind | Detected by | Becomes |
|---|---|---|
| Sale | no type column, or type like `ORDER_EARNINGS` | `SaleLine` |
| Refund | type contains "refund" (`ORDER_REFUND`) | `Adjustment(kind=refund, amount<0)` |
| Tip | type contains "tip" (`TIPS`) | `Adjustment(kind=tip)` — seller income, never split |
| Other | any other type (`SHIPPING_CHARGE`, ...) | `Adjustment(kind=other)` signed |

Columns kept: only those mapped to canonical fields. Buyer name/state and all other unmapped columns are dropped at import.

## Per sale line
```
gross            = item price after seller coupons (Whatnot POST_COUPON_PRICE)
refund           = same-row refund + refund rows matched by Order ID (first item of the order)
fees             = commission + processing + tax on fees + other   (see "Fees")
shipping_cost    = shipping the seller paid (Whatnot SHIPPING_FEE, e.g. giveaways)
net_after_fees   = gross − refund − fees − shipping_cost
cost             = manual cost  ?? file COST_OF_GOODS ?? unknown
```
- **Cancelled** (status contains cancel/void/declined/failed): excluded from every total; counted in `cancelledLines`. If the file still shows fees on it → warning `cancelled_with_fees`.
- **Refunded with no amount**: refund = gross.
- Refund larger than what the buyer paid → warning.

## Fees — never double counted
1. If the row has any fee component column (commission, processing, tax on commission/processing, other) → use exactly those (`feeSource=file`). If a total-fee column also exists and differs by > 1¢ → warning, components win.
2. Else if a total-fee column exists → use it (`file`).
3. Else if item price is $0 (giveaway) → $0 fees (Whatnot charges none on giveaways, W-01).
4. Else if estimates are on → **estimate** (`feeSource=estimated`, always labelled in UI):
   `commission = price × 8%`; `processing = (price + buyer shipping + sales tax) × 2.9% + $0.30 once per order`.
   Defaults = Whatnot US "Standard" tier, most categories, after 2026-09-21 (W-01..W-06). Editable.
   Known gaps: tiered rates (T1–T6), coins 4%, tax on fees, promotions (e.g. Black Friday 0%) → estimates can be off; file fees are always preferred.
5. Else → $0 with warning `fees_missing`.

## Consignment split
Owner resolution: manual override → consignor tag (`[TAG]` in title, or SKU starting `TAG-`) → self.

| Base (`SplitRule.base`) | Formula |
|---|---|
| `gross` | gross − refund |
| `after_fees` | net_after_fees (gross − refund − fees − seller-paid shipping) |
| `after_fees_and_costs` | net_after_fees − item cost the seller paid |

```
consignor_share = round(base × consignor%)      (base < 0 → 0, warning negative_split_base)
seller_profit   = net_after_fees − consignor_share − cost
```
Briefing example (tested): sale 100.00, refund 10.00, fees 9.00, cost 5.00, base after fees & costs = 76.00, 60% → **consignor 45.60, seller 30.40**.

## Balances, payouts, clawbacks
- `owed = Σ consignor_share` of non-cancelled lines; `paid = Σ recorded payouts`; `balance = owed − paid`.
- `clawback` (per line) = share before refund rows − share after; `clawbacks` = Σ per consignor. Tested: demo order SYN-41013 → $39.28.
- A refund that arrives later (next weekly file) is attached to the original sale → that line's share drops → if it was already paid, **balance goes negative** = amount to deduct from the next payout (clawback). Shown, never auto-collected.
- LiveSplit records payouts; it never moves money.

## Profit
```
estimated_profit = Σ seller_profit (own lines: net − cost; consigned: net − share − cost)
                 + tips + other adjustments − unmatched refunds − expenses
```
- Own line with unknown cost → profit for that line counted **without** cost and the total is flagged `profitComplete=false` with `ownLinesMissingCost`. UI must say "incomplete" — never present it as final.
- $0 giveaways don't block completeness (their cost is the shipping already deducted, plus optional COGS).
- Unmatched refund rows (sale not imported) are still deducted from totals with a warning.
- Expenses with a show are attributed to that show; period-wide expenses appear only in totals.

## Duplicate protection
- Line id = hash(order id, SKU, title, price, date, quantity, occurrence#). Re-importing the same rows → skipped (`duplicate_in_workspace`), counted in batch stats.
- Identical rows inside one file are kept (an order can contain identical items) with a warning.
- Adjustment id = hash(kind, raw type, order id, date, amount, show, occurrence#).

## Reconciliation ("ties out")
When every counted sale row has the file's own net (`TRANSACTION_AMOUNT`) and file fees:
per line compare file net with `net_after_fees + refunds from refund rows`; total compares Σ file amounts (sales + refund/tip/other rows) with LiveSplit's total. `difference` is shown; mismatched lines are flagged with the reason hint.

## Validation (row-level, readable)
Errors reject the row: missing Order ID / sale price, unparseable money, negative price, refund/tip row without amount.
Warnings keep the row: bad date, bad quantity, unknown status, identical row, fee mismatch, refund > paid, cancelled with fees, net mismatch, unmatched refund.
Limits: 5 MB, 20,000 rows, headers required.
