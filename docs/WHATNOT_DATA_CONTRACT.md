# Whatnot data contract — LiveSplit MVP

Status: **documentation-compatible, NOT validated with real files.** Every rule below is derived from official
Whatnot documentation read on 2026-11-30 (`docs/research/whatnot-official-reports.md`) and exercised only with
**synthetic** fixtures. Compatibility with the documentation does not prove compatibility with real exports:
literal header spellings, fee-column signs and refund contents are still unverified (see "Open questions").

## Sources (official)
| Source | Read via | Date |
|---|---|---|
| developers.whatnot.com/reports + OpenAPI `seller_financial_report` | direct (200) | 2026-11-30 |
| Help: Seller Weekly Orders Report (art. 36772664621837, updated 2026-11-26) | Zendesk API JSON (HTML returned 403) | 2026-11-30 |
| Help: Understand your Ledger or Transactions page (art. 44413003987981) | Zendesk API JSON | 2026-11-30 |
| Help: Export a Show Report CSV (art. 36107067835533) — no columns documented | Zendesk API JSON | 2026-11-30 |

## Format decision
| Format | Decision | Why | Code |
|---|---|---|---|
| **Seller Weekly Orders Report (CSV, Seller Hub → Financials → Statements)** | **PRIMARY — supported** | Only downloadable format with documented per-order fees, signed net `Transaction Amount`, `Order Placed At UTC`, `Ledger Transaction ID`; completed transactions only, Mon–Sun UTC by completion time | `detectFormat → whatnot_weekly_orders` |
| Seller API `seller_financial_report` (CSV via presigned URL) | **Rejected for now (future)** | Same content, different lowercase fee columns; needs a Seller API token, which sellers must not share (official advice) | `whatnot_seller_api_financial`, `supported:false` |
| Ledger / Transactions export | **Rejected** | `Amount` is already **net** with no fee breakdown; mixes payouts, ads, rewards and *Processing* entries → would invite double-counting fees | `whatnot_ledger`, `supported:false` |
| Show Report CSV | **Rejected** (not detected specifically) | No documented columns; "does not contain detailed earnings information" | falls to spreadsheet path, user warned |
| Seller's own spreadsheet | Secondary — supported | Columns matched by name; missing fees are **estimated and labelled**; consignor statements that depend on estimates are NOT FINAL until acknowledged | `spreadsheet` |

## Weekly Orders Report → canonical fields
Header matching is case/space/underscore-insensitive, so the documented Title Case names and the publicly reported
UPPER_SNAKE spelling both map (both covered by fixtures/tests).

| Official metric | Canonical field | Use |
|---|---|---|
| Order ID | `orderId` | groups all transactions of a sale; refunds attach by it |
| Ledger Transaction ID | `transactionId` | **identity of each row**: dedupe across files; repeated id in one file → skipped + warning |
| Transaction Type | `type` | row kind (below) |
| Transaction Currency | `currency` | only USD summed; others **segregated** (counted per currency, never added) |
| Transaction Completed at UTC | `date` | statement period (UTC day) |
| Order Placed At UTC | `placedDate` | selects the split-rule version (fallback: completed date) |
| Transaction Amount | `sourceNet` | signed **net**; used for reconciliation and as the amount of non-sale rows; never has fees subtracted |
| Post Coupon Price | `itemPrice` | gross of the sale (commission base) |
| Commission Fee / Payment Processing Fee / Tax on Commission / Tax on Payment Processing Fee | fee fields | magnitudes (sign not documented → `abs`) |
| Shipping Fee | `sellerShipping` | seller-paid shipping incl. giveaway shipping, deducted |
| Cost of Goods | `cost` | file COGS (empty = **unknown**, `0.00` = known zero) |
| SKU, Listing Title, Livestream Title, Quantity Sold | sku, title, show, quantity | display, consignor tags (`[TAG]`, `TAG-`) |
| Buyer Name / State / Country, Listing Description, Seller ID, Shipment ID, Buyer Paid, Coupon Cost, Original Item Price | not stored | PII or not needed; dropped at import |

No bare `amount` alias exists for the sale price (prevents reading a net Ledger `Amount` as gross).

## Transaction types
| Type (Weekly label / API value) | Kind | Effect |
|---|---|---|
| Order Earnings / ORDER_EARNINGS | sale | sale line; net = price − fees − seller shipping (giveaways negative) |
| Order Refund / ORDER_REFUND | refund (negative) | attaches to the order's first item; reduces the line; consignor share recomputed **with the sale's rule**; posted on the statement of the refund's date |
| Appealed Order Refund / APPEALED_ORDER_REFUND | refund (positive = reversal) | cancels the refund on that order; consignor share restored (`refund_reversal` entry) |
| Order Refund Shipping Costs, Appealed Shipping Refund, Shipping Charge, CARRIER_ADJUSTMENT(_REFUND) | other | **seller-level shipping cost/credit; never split with a consignor** (Shipping Charge is per shipment, often without Order ID) |
| Tips / TIP | tip | seller income, never split |
| anything else | other | seller-level, shown in totals |

## Integrity rules
- **No double-counting of fees:** fees are subtracted only from gross sale prices; amounts of non-sale rows are taken
  as written (already net). Reconciliation compares Σ file `Transaction Amount` over every non-duplicate row read
  (rejected and cancelled included) with LiveSplit's total — anything dropped shows as a difference.
- **Dedupe:** ledger transaction id first; without it, a content fingerprint + a mapping-independent raw-row hash.
  Several transactions of one order (sale, refund, appeal) stay distinct because their transaction ids differ.
- **Currencies are never mixed:** non-USD rows are excluded from lines, totals and reconciliation, reported in
  `ImportBatch.segregated` and a warning.
- **Transactions without Order ID** (tips, shipping charges, carrier adjustments) are seller-level.
- Refund rows whose order isn't imported: deducted from seller totals with a warning ("import the earlier week");
  reversals without a match: seller income with a warning.

## Open questions (need ONE real anonymised file — see docs/REAL_DATA_ACQUISITION.md)
1. Literal CSV header strings (Title Case? UPPER_SNAKE? other).
2. Sign of fee columns and of Coupon Cost / Shipping Fee.
3. Whether Order Earnings `Transaction Amount` nets fee taxes (the engine flags any per-line mismatch).
4. Contents of an Order Refund debit (item vs fees vs shipping): the full/partial heuristic (debit ≥ sale net ⇒ full)
   is unverified.
5. Literal Transaction Type values (e.g. "Tips" vs "TIP") and whether the 3 appeal/shipping-refund metrics are
   columns or types.
6. Week window (help text contains one contradictory example).
