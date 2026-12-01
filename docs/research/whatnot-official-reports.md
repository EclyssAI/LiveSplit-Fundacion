# Whatnot official report formats: data contract for LiveSplit

Read in full on 2026-11-30 from official Whatnot sources. This supersedes the snippet-based column notes in
`whatnot-platform-facts.md` (section "Exports & known columns").
**VERIFIED_FACT** means it was read on the official page. **UNVERIFIED** means it was inferred, comes from our fixture or third parties, or the page is ambiguous.
Quotes are verbatim where they appear in quotation marks; everything else is a close paraphrase.

## Sources
| # | URL | Fetched how | Status | Date |
|---|---|---|---|---|
| 1 | https://developers.whatnot.com/reports | WebFetch (summary) + curl of raw HTML | 200, read in full | 2026-11-30 |
| 1a | https://developers.whatnot.com/api-reference/tag/reports-and-statements | curl | 200 (JS shell; content taken from 1b) | 2026-11-30 |
| 1b | https://developers.whatnot.com/api-reference/openapi.json ("Whatnot Seller API" 2.0.0) | curl | 200, schemas `FinancialReportParameters`, `Report`, `ReportType`, `ReportStatus` read | 2026-11-30 |
| 2 | https://help.whatnot.com/hc/en-us/articles/36772664621837-Seller-Weekly-Orders-Report | HTML: curl and WebFetch | **403** | 2026-11-30 |
| 2a | https://help.whatnot.com/api/v2/help_center/en-us/articles/36772664621837.json | curl (Zendesk API) | 200, full body (article updated 2026-11-26) | 2026-11-30 |
| 3 | https://help.whatnot.com/hc/en-us/articles/44413003987981-Understand-your-Ledger-or-Transactions-page | HTML: curl | **403** | 2026-11-30 |
| 3a | https://help.whatnot.com/api/v2/help_center/en-us/articles/44413003987981.json | curl (Zendesk API) | 200, full body (updated 2026-11-27) | 2026-11-30 |
| 4 | https://help.whatnot.com/hc/en-us/articles/36107067835533-Export-a-Show-Report-CSV | HTML: curl and WebFetch | **403** | 2026-11-30 |
| 4a | https://help.whatnot.com/api/v2/help_center/en-us/articles/36107067835533.json | curl (Zendesk API) | 200, full body (updated 2026-11-23); **the page has no column list** | 2026-11-30 |

No cache or mirror was used. All four sources were read in full through the routes above.

## 1. Seller API financial report (`seller_financial_report`)
- **How to get it.** Call `POST /reports` with `report_parameters.report_type = "seller_financial_report"`. The call needs the scope `write:reports`, and reading needs `read:reports`. The run starts `pending`, then moves through `in_progress`, `completed`, `failed` or `cancelled`. Once the run is completed, `report_url` is "a presigned CSV download link". If an identical request is already in flight or recently completed, the API returns that run. VERIFIED_FACT (1, 1b)
- **Period.** `start_date` means "Include only transactions completed at or after this time". `end_date` means "completed before this time". If omitted, the window is one week, or ends at the current hour. "Financial data can lag by up to 24 hours". VERIFIED_FACT (1b)
- **Grain.** One row per ledger transaction. Many columns are "Set only for ORDER_EARNINGS". VERIFIED_FACT (1)
- **Other report types.** `ReportType` also covers `analytics_overview_report` and `analytics_livestreams_report`. The docs page additionally describes `analytics_show_details_report`, but that value is missing from the OpenAPI `ReportType` enum. All of these are analytics (estimated sales, counts, viewers) and cannot be used for statements. VERIFIED_FACT (1, 1b)
- **Access.** The report requires a Seller API token. The official FR blog (W-33 in the platform-facts doc) says not to share personal tokens with developers.

| Column (exact, lowercase) | Meaning (paraphrase / quote) | Type / sign |
|---|---|---|
| transaction_completed_at_utc | "When this ledger transaction completed, in UTC." | datetime |
| order_placed_at_utc | When the order was placed, UTC. Null for shipping charge, carrier adjustment or tip | datetime, nullable |
| seller_id | Seller the report is for | string |
| transaction_type | Kind of ledger transaction (enum below) | string |
| transaction_message | "A human-readable note recorded on the ledger transaction." | string |
| order_id | The order. Null for transactions not tied to an order, "such as a carrier adjustment or tip" | string, nullable |
| listing_title, listing_description, product_category | Listing information. ORDER_EARNINGS only | string |
| buy_format | "such as auction or buy it now". ORDER_EARNINGS only | string (exact values not listed) |
| sale_type | "FLASH" for a flash sale, otherwise null. ORDER_EARNINGS only | string |
| quantity_sold | Quantity. ORDER_EARNINGS only | integer |
| sku | SKU. ORDER_EARNINGS only | string |
| cost_of_goods | Seller's "per-item cost". ORDER_EARNINGS only | number |
| livestream_id, livestream_title | Show. Null if the transaction is not tied to a show | string |
| buyer_name | Buyer username. ORDER_EARNINGS and TIP only | string (PII) |
| buyer_state, buyer_country | Shipping state and country code. ORDER_EARNINGS only | string (PII) |
| shipment_id | Shipment. Null when not tied to one, e.g. a tip | string |
| transaction_currency | "The currency transaction_amount and the fee columns are in." | string |
| transaction_amount | "The signed amount ... Negative for charges and refunds." | number, **signed, net** |
| buyer_paid | "The order's total amount charged to the buyer" | number |
| original_item_price | Price before any seller coupon | number |
| coupon_cost | Seller coupon; "negative when a coupon was applied" | number, **negative** |
| post_coupon_price | "original_item_price plus coupon_cost" | number |
| seller_shipping_charge | "Shipping costs paid by the seller on this order" | number, sign not stated |
| commission_fee | Whatnot's commission | number, sign not stated |
| commission_tax | Tax on commission_fee | number, sign not stated |
| processing_fee | Payment processing fee | number, sign not stated |
| processing_fee_tax | Tax on processing_fee | number, sign not stated |
| ledger_transaction_id | "The ID of the underlying ledger transaction." | string |

All of the above is VERIFIED_FACT (1). That makes 33 columns. There is no `report_start_date` or `week_number`, and four fee columns are named differently from the Weekly report (see the matrix).

## 2. Seller Weekly Orders Report (CSV, Seller Hub)
- **How to get it.** On the web, go to Seller Hub → "Financials" → "Statements" tab → "download". It is a CSV. The recent week is available "every Monday at 6am UTC". VERIFIED_FACT (2a)
- **Period.** It covers transactions "completed* from Monday 12:00:00 am UTC to the following Sunday at 11:59:59 pm UTC". Rows are sorted by Transaction Completed at UTC. VERIFIED_FACT. One FAQ example says "Sunday April 6 through Saturday April 12", which contradicts that window. Treat the window as UNVERIFIED and test it on a real file.
- **Completed only.** "This report contains only completed orders". With Early Payout, an order is complete at label generation. Without it, an order is typically complete "within 4 hours after the order is confirmed as delivered". So a sale can show up in a later week than when it was sold. VERIFIED_FACT
- **Included.** (A) completed order earnings, (B) tips "from shows or from your profile", (C) "all complete refunds - whether they're partial or full, and initiated by Whatnot or the seller", and (D) additional shipping costs such as label adjustments, including BYOL. "Each of the above transaction types will appear as a separate row". VERIFIED_FACT
- **Excluded.** Payouts, seller referral bonuses, affiliate referral bonuses and promotional spend. Also excluded: pending orders, orders with failed payments and cancelled orders ("adjusted earnings of $0 ... not included"). Pending or rejected refund requests are excluded, as are "any refunds where Whatnot covered the full cost of the refund". Buyer activity is excluded. VERIFIED_FACT
- **Several rows per sale.** "To understand the net financial impact of this order, you should sum up the 'transaction amount' of all rows with the same order ID." A refund can land in a later week's file. VERIFIED_FACT
- **Not official.** "This report is not an official document to be used for regulatory reporting purposes." VERIFIED_FACT
- **Column names.** The article lists "Metric Definitions" in Title Case only. **The literal CSV header strings are not given.** The UPPER_SNAKE headers in our fixture come from a USER_REPORT (GitHub PR) and remain UNVERIFIED.

| Metric (as named in help) | Documented meaning | Type / sign |
|---|---|---|
| Report Start Date | First day of the week, UTC | date |
| Week Number | "Weekly report sequence within the calendar year" | int |
| Order Placed At UTC | When the buyer purchased. "may be blank" for non-Order-Earnings rows | datetime UTC |
| Transaction Completed at UTC | When funds "impacted your account balance" | datetime UTC |
| Transaction Type | Order Earnings / Order Refund / Tips / Shipping Charge (table below) | enum |
| Transaction Message | Ledger message text | text |
| Order ID | "unique identifier Whatnot assigns to an order (the sale of an item or completion of a giveaway)" | id |
| Listing Title, Listing Description | Listing text "at the time of this order" | text |
| Product Category | Most detailed category | text |
| Buy Format | "Auction, Buy-it-Now, or Giveaway" (literal CSV values UNVERIFIED) | enum |
| Sale Type | "FLASH" for a BIN flash sale, "otherwise, this column will be blank" | enum/blank |
| Quantity Sold | Only Buy-it-Now orders can be greater than 1 | int |
| SKU | Optional, entered at listing | text |
| Cost of Goods | Optional COGS entered at listing | money |
| Livestream ID, Livestream Title | Show. Blank if the sale happened outside a show | id/text |
| Buyer Name, Buyer State, Buyer Country | Username and shipping address (PII) | text |
| Shipment ID | Package ID, "different from a shipment tracking number" | id |
| Transaction Currency | "The currency in which the order was paid" | ISO code |
| Transaction Amount | "paid (if transaction is positive) or charged (if transaction is negative)". For Order Earnings, it is what you earned | money, **signed, net** |
| Buyer Paid | Final sale price (after seller coupons) + buyer-paid taxes + buyer-paid shipping | money |
| Original Item Price | Price before seller coupons; excludes shipping and taxes | money |
| Coupon Cost | Seller-generated coupons only | money, sign not stated |
| Post Coupon Price | Final price after coupons. "the amount on which you are charged commission" | money |
| Shipping Fee | "seller-paid shipping costs, including giveaway shipping". 0 if the buyer paid all of it | money, sign not stated |
| Commission Fee | Commission deducted | money, sign not stated |
| Payment Processing Fee | US/CA: "2.9% + $0.30 of the total order value (i.e., the 'Buyer Paid' amount)" | money, sign not stated |
| Tax on Commission | Sales tax on commission "in some geographies" | money |
| Tax on Payment Processing Fee | Same, on processing | money |
| Ledger Transaction ID | Unique ID shown in the Ledger | id |
| Order Refund Shipping Costs | "Negative charge for cost of shipping related to an order refund" | see note |
| Appealed Order Refund | Cost of a successfully appealed refund "reimbursed to your account" | see note |
| Appealed Shipping Refund | Refund shipping reimbursed after an appeal | see note |

All rows are VERIFIED_FACT (2a) as names and meanings. The help page does not list SELLER_ID, which the API and our fixture both have. **Note:** the last three entries appear in "Metric Definitions", after Ledger Transaction ID. They match API *transaction types*, but the article does not say whether they are columns or Transaction Type values (UNVERIFIED). 33 + 3 = 36, which matches a vendor's "36 columns" claim (UNVERIFIED).
The help page never states whether ORDER_EARNINGS Transaction Amount also deducts Tax on Commission and Tax on Payment Processing Fee. The formula given is "sale price ... subtracting the commission fee, payment processing fee, and any seller-paid shipping fees". UNVERIFIED; check against a real file.

## 3. Ledger / Transactions export (CSV, Seller Hub web)
- **How to get it.** Finances → Ledger → "Edit dates" (up to 31 days) → optional filters → "Export data". The date filter applies to the **Created** date, not the Completed date. VERIFIED_FACT (3a)
- **Coverage.** Every transaction that affects the balance: earnings (orders, tips, "eligible seller rewards"), costs (label adjustments, refunded-order adjustments, "ads spend"), and payouts. It includes **Processing** (not yet available) entries. It excludes buyer activity, cancelled orders and failed payments. It also excludes "Order-level fee breakdowns": "Your Ledger shows the net amount affecting your balance". VERIFIED_FACT
- **Fields** (described for the UI; **literal CSV headers not documented**, so header spellings are UNVERIFIED):

| Field (UI name) | Meaning | Note |
|---|---|---|
| Created date | When the transaction was created | Basis of the export filter |
| Amount | "The net amount added to or deducted from your account balance" | **net**, signed (negatives = deductions) |
| Listing ID | Listing ID for order-related transactions. "-" otherwise | dash for null |
| Order ID | Order ID when applicable. "-" otherwise | dash for null |
| Message | "A description of what happened." | |
| Status | Processing / Completed | |
| Transaction type | Common types: Sales, Tip, Adjustment, Payout | Coarser than the Weekly or API types |
| Completed date | When it affected the available balance. Blank while Processing | Statements use this date |

- The page also names the types **REWARD, REWARD_DEBIT** (credit issuance and spend) and **ADS** (ads credit). It says to exclude them when calculating the balance, because they "can't be paid out". VERIFIED_FACT
- There is no Ledger Transaction ID field in the list above. Whether the CSV has one is UNVERIFIED.

## 4. Show Report CSV (Seller Hub web)
- **How to get it.** Shipments → pick the show in "All Shows & Marketplace" → "Open Sidebar" → "Show Actions" → "Export Show Report (CSV)". VERIFIED_FACT (4a)
- **Content.** The page says only "item details, sale prices, fees, and totals from a live show. Use it to review sales, reconcile payouts". **No columns, sign conventions, timing or refund handling are documented.** The Weekly page adds that this report "does not contain detailed earnings information" and is meant for fulfillment. That page calls it the "livestream report from the Shipments page"; that it is the same file is UNVERIFIED.

## Transaction types
| Type (API value) | Weekly help label | Meaning (official) | Sign | Tied to | Status |
|---|---|---|---|---|---|
| ORDER_EARNINGS | Order Earnings | Sale price − commission − processing − seller-paid shipping (incl. giveaway shipping). Giveaways are negative | +/− | order, shipment, show | VERIFIED_FACT |
| ORDER_REFUND | Order Refund | Funds returned to the buyer after completion. Accepted or Whatnot-issued refunds only | − | order | VERIFIED_FACT |
| ORDER_REFUND_SHIPPING_COSTS | Order Refund Shipping Costs | "Negative charge for cost of shipping related to an order refund" | − | order (presumed) | VERIFIED_FACT (API enum + help definition) |
| APPEALED_ORDER_REFUND | Appealed Order Refund | Refund cost reimbursed after a successful appeal | + (reimbursed) | order (presumed) | VERIFIED_FACT; sign inferred from "reimbursed" |
| APPEALED_ORDER_REFUND_SHIPPING_COSTS | Appealed Shipping Refund | Refund shipping reimbursed after an appeal | + | order (presumed) | VERIFIED_FACT; sign inferred |
| SHIPPING_CHARGE | Shipping Charge | Additional costs owed: label adjustments outside the weekly allowance and BYOL. Excludes shipping charged at order time | − | **shipment** (one Shipment ID, possibly many orders) | VERIFIED_FACT |
| CARRIER_ADJUSTMENT | (not named in Weekly help) | Carrier adjustment. order_id null | − (presumed) | none | VERIFIED_FACT (API only); sign UNVERIFIED |
| CARRIER_ADJUSTMENT_REFUND | (not named) | Not defined beyond the name | + (presumed) | none | VERIFIED_FACT name only |
| TIP | Tips | Tips from a show or profile | + | show; buyer_name set | VERIFIED_FACT. The literal Weekly CSV value (`TIPS` in our fixture) is UNVERIFIED |
| Sales / Tip / Adjustment / Payout / REWARD / REWARD_DEBIT / ADS | — | Ledger-only vocabulary | +/− | — | VERIFIED_FACT (Ledger page) |

## Format comparison
| Aspect | API financial report | Weekly Orders CSV | Ledger CSV | Show Report CSV |
|---|---|---|---|---|
| Access | Seller API token, asynchronous run | Manual download, weekly | Manual export, ≤31 days | Manual, per show |
| Grain | Ledger transaction | Ledger transaction (order + tip related) | Ledger entry (everything) | Unknown (item level, presumably) |
| Window | Custom, on completed time, [start, end) | Mon–Sun UTC on completed time | Created date | One show |
| Pending entries | No (completed only) | No | **Yes** (Processing) | Unknown |
| Fee breakdown | Yes | Yes | **No (net only)** | "fees" (columns unknown) |
| Payouts, ads, rewards | No | No | **Yes** | Unknown |
| Header names | lowercase, documented | Title Case metrics; literal headers undocumented | UI names only | Undocumented |
| Seller-shipping column | `seller_shipping_charge` | "Shipping Fee" | — | ? |
| Fee-tax columns | `commission_tax`, `processing_fee_tax` | "Tax on Commission", "Tax on Payment Processing Fee" | — | ? |
| Processing column | `processing_fee` | "Payment Processing Fee" | — | ? |
| Week columns | none | Report Start Date, Week Number | — | ? |
| Seller ID | `seller_id` | not listed | — | ? |
| Dedup key | `ledger_transaction_id` | Ledger Transaction ID | not listed | ? |
| Timezone | UTC | UTC | not stated | not stated |

## Current parser vs official
Code reviewed: `src/core/mapping.ts` (FIELD_ALIASES), `src/core/normalize.ts` and `src/core/engine.ts`, plus the fixture `fixtures/synthetic-whatnot-weekly-orders-2026-w46.csv` (34 UPPER_SNAKE headers). The fixture is synthetic, so its headers are UNVERIFIED.

**Mapped correctly (Weekly / fixture headers):** ORDER_ID→orderId, TRANSACTION_TYPE→type, TRANSACTION_COMPLETED_AT_UTC→date, LIVESTREAM_TITLE→show, LISTING_TITLE→title, SKU, QUANTITY_SOLD, POST_COUPON_PRICE→itemPrice (correct, since commission is charged on it), SHIPPING_FEE→sellerShipping, COMMISSION_FEE, PAYMENT_PROCESSING_FEE, TAX_ON_COMMISSION_FEE / TAX_ON_PAYMENT_PROCESSING_FEE, COST_OF_GOODS→cost, TRANSACTION_AMOUNT→sourceNet. The engine computes net from components and uses `sourceNet` only to reconcile, so the Weekly format has no fee double count. A SHIPPING_CHARGE row and the Shipping Fee column are disjoint per the help page, so there is no double count there either.

| # | Gap | Format | Impact | Basis |
|---|---|---|---|---|
| G1 | Ledger "Amount" (net) matches the itemPrice alias `amount`. With no fee columns and `estimateMissingFees: true` (default in `workspace.ts`), the engine estimates fees and subtracts them from an already-net amount: **double-counted fees** | Ledger | High | VERIFIED_FACT (Amount is net) |
| G2 | Ledger "Payout" and "ADS"/"REWARD*" rows become `other` adjustments and count as income or expense; "Processing" status is parsed as unknown and the row counted as completed | Ledger | High | VERIFIED_FACT |
| G3 | API headers `seller_shipping_charge`, `commission_tax` and `processing_fee_tax` match no alias. Seller shipping and fee tax become 0, which overstates net. Reconciliation flags it | API | High (if API used) | VERIFIED_FACT |
| G4 | ORDER_REFUND_SHIPPING_COSTS matches `/refund/`, so it is treated as an order refund and added to `refundFromAdjustments`. That inflates the buyer refund and the consignor clawback with shipping cost | Weekly/API | Med-High | VERIFIED_FACT (type) |
| G5 | APPEALED_ORDER_REFUND(+_SHIPPING_COSTS) is positive, so it becomes an unmatched `other` adjustment. The consignor is never credited back for a clawback that was later reimbursed | Weekly/API | Medium | VERIFIED_FACT |
| G6 | LEDGER_TRANSACTION_ID, the documented unique ID, is not mapped. Deduplication relies on fingerprints and raw rows, which fails across Weekly + API overlap (different headers, TIPS vs TIP) | all | Medium | VERIFIED_FACT |
| G7 | SHIPMENT_ID is not mapped. SHIPPING_CHARGE and CARRIER_ADJUSTMENT rows link to a shipment, not an order, so they cannot be attributed to a consignor | Weekly/API | Medium | VERIFIED_FACT |
| G8 | CARRIER_ADJUSTMENT_REFUND matches `/refund/`. It is only reclassified to `other` because its amount is positive, which is fragile | API | Low | VERIFIED_FACT (name) |
| G9 | TRANSACTION_CURRENCY is not mapped. Mixed-currency files would be summed together | all | Low (US MVP) | VERIFIED_FACT |
| G10 | The date is the completion date's UTC day (`parseDate` takes the first 10 characters). ORDER_PLACED_AT_UTC is ignored, so a sale's statement week is its completion week, not its sale week, and late-evening US sales shift a day | Weekly/API | Medium (UX) | VERIFIED_FACT |
| G11 | Fixture drift: SALE_TYPE=`LIVESTREAM` (official: "FLASH" or blank); the ORDER_REFUND row has listing and price fields filled (API: ORDER_EARNINGS only); fee sign conventions are assumed positive (not stated officially; the parser uses `Math.abs`, so it is safe) | fixture | Low | VERIFIED_FACT vs fixture |
| G12 | COUPON_COST and BUYER_PAID are not mapped. That is fine for net, but statements cannot show the seller-coupon cost or reconcile the processing fee (charged on Buyer Paid) | Weekly/API | Low | VERIFIED_FACT |
| G13 | Whether the ORDER_EARNINGS amount also nets out fee taxes, and how much an ORDER_REFUND debit contains (item vs fees vs shipping), is undocumented. The engine's W-22 heuristic (debit ≥ net ⇒ full refund) is unverified. The fixture's "Partial refund" of −10.00 against 7.53 net trips it | Weekly/API | Medium | UNVERIFIED |

## Recommendation
- **MVP primary source: Weekly Orders Report CSV.** It is the only user-downloadable format with an officially documented per-order fee breakdown (commission, processing, fee taxes, seller shipping, coupon, COGS, SKU, show). It is limited to completed order-related transactions, which is exactly what consignment splits need, and it carries the Ledger Transaction ID for deduplication. Requirements: (a) make the header aliases case- and format-tolerant, and confirm the literal headers on a real file; (b) handle the 3 refund-shipping and appeal types (G4, G5); (c) treat SHIPPING_CHARGE as a shipment-level cost needing a rule (G7); (d) tell users that sales appear in the week they *complete*, and refunds possibly weeks later.
- **Future: API `seller_financial_report`.** It has the same content with documented headers and custom windows, but needs OAuth or partner access (personal tokens must not be shared). Add the API aliases now (G3) so a CSV fetched from `report_url` and uploaded by the seller still parses.
- **Rejected as primary: Ledger CSV.** It is net only, mixes in payouts, ads, rewards and pending entries, and its headers are undocumented. Use it only for reconciliation, and block it from the sales path (G1, G2).
- **Rejected: Show Report CSV.** No documented columns, and "does not contain detailed earnings information". It might at most serve as a fulfillment or owner-tagging aid later. **Analytics reports** are rejected because they are estimates, not ledger data.
