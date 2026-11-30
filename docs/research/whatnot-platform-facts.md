# Whatnot (US) platform facts for LiveSplit

Consulted: 2026-11-30 (all URLs below, unless stated). Public sources only; no logins.
Classifications: VERIFIED_FACT (official Whatnot source), USER_REPORT (forum, GitHub, seller content),
VENDOR_CLAIM (third-party tool or blog), ESTIMATE, HYPOTHESIS. Evidence IDs (W-xx) point to the table at the end.

**Access caveat (important):** every help.whatnot.com and whatnot.com page returned HTTP 403 to our fetcher.
Claims marked "VERIFIED_FACT (snippet)" come from the search index's excerpt of the official page and were
not read in full. Re-check them in a browser before relying on exact wording (see Gaps). developers.whatnot.com
and the Terms PDF on whatnot.pactsafe.io could be read directly.

## Summary
1. US fees have two parts: commission on the item price (excluding shipping and tax) plus payment processing of 2.9% + $0.30 on the full amount the buyer paid, including shipping and tax (W-01, W-02, W-03).
2. Since 2026-09-21, commission depends on the seller's sales in the previous four weeks. The Standard tier (under $15k) is 8% for most categories and 4% for Coins. The lowest public tiers reach 3.5% for coins and 4–6.5% for other categories. "As low as 3%" is a custom rate (W-04, W-05, W-06).
3. Promotions cut the commission only; processing still applies. For example, Black Friday 2026 (Nov 27) was 0%, and Nov 29–30 were 50% off commission (W-07, W-08).
4. The **Seller Weekly Orders Report** (CSV, under Financials) is the richest export. Each row is a transaction, with commission, processing, tax on fees, seller-paid shipping, coupons and COGS in separate columns. Refunds appear as extra rows with the same Order ID (W-10, W-11, W-12).
5. **We found a real column list:** a public GitHub PR (2026-10-08) lists 34 UPPER_SNAKE_CASE headers taken from real downloads. The help article uses Title Case names instead. This is USER_REPORT, not official (W-13).
6. Other exports: Ledger CSV (31 days or less per export, every balance movement including payouts and ads), Show/Livestream Report CSV (per show), Monthly/Annual Statements, 1099-K via Stripe, and Purchase History (buyer side). None of their column lists are officially documented (W-14 to W-19).
7. Seller cancellation fee: the greater of $3 or 3% of the order total; the first one is waived. A full refund with no return takes back the payout, the buyer-paid shipping **and the processing fee**. A partial refund deducts only the partial amount (W-20, W-21, W-22).
8. Earnings unlock after carrier-confirmed delivery (usually within hours). Early Payout (lifetime sales of $100k or 1,000 orders) unlocks earnings at label creation and costs no extra fee. A bank payout takes 1–2 business days in the US (W-25, W-26, W-27).
9. An **official Seller API** exists: REST at `/seller-api/rest/v2/`, 10 requests per second, personal tokens plus OAuth app tokens. It covers products, orders, shipments, shows and analytics, but **no payouts or ledger data are documented**. The terms of service ban automated use and scraping (W-29 to W-34).
10. Brand: the guidelines (Seller Academy, at brand.whatnot.com) cover marketing materials. We found no explicit policy on "for Whatnot sellers" wording. Comparable tools use an "independent, not affiliated with Whatnot, Inc." disclaimer (W-35 to W-38).

## Fees (US)
**Formula. This is our synthesis (ESTIMATE) of W-01 to W-03 and W-11:**
```
commission      = rate(category, tier) x post_coupon_item_price          # excludes shipping & tax
processing_fee  = 0.029 x total_buyer_paid (item + buyer shipping + sales tax) + $0.30
tax_on_fees     = TAX_ON_COMMISSION_FEE + TAX_ON_PAYMENT_PROCESSING_FEE   # "in some geographies"
order_earnings  = sale_price - commission - processing_fee - seller_paid_shipping (- tax on fees)
```
- Commission is a % of the final sale price, excluding shipping and taxes. Processing is calculated on the total order value, which includes buyer-paid shipping and tax. VERIFIED_FACT (snippet) (W-02, W-03).
- Commission is charged on the "Post Coupon Price". The "Coupon Cost" field covers only coupons the seller created. VERIFIED_FACT (snippet) (W-11).
- US tier card from 2026-09-21. Each sale pays its own category's rate, and total sales across all categories pick the tier. VENDOR_CLAIM that cites the official help page; VAR and Tubefilter corroborate parts of it (W-05, W-06):

| Tier (4-wk sales) | Sports/TCG | Fashion | Other Collectibles | Coins | Other |
|---|---|---|---|---|---|
| Std $0–14,999 | 8.00 | 8.00 | 8.00 | 4.00 | 8.00 |
| T1 $15k–34,999 | 7.75 | 7.00 | 7.25 | 3.90 | 7.00 |
| T2 $35k–49,999 | 7.50 | 6.50 | 6.50 | 3.80 | 6.50 |
| T3 $50k–99,999 | 7.25 | 5.50 | 6.00 | 3.70 | 5.50 |
| T4 $100k–249,999 | 7.00 | 5.00 | 5.00 | 3.60 | 4.00 |
| T5 $250k–499,999 | 6.75 | 4.50 | 5.00 | 3.55 | 4.00 |
| T6 $500k+ | 6.50 | 4.50 | 5.00 | 3.50 | 4.00 |

- Timeline: existing sellers moved to tiers on 2026-09-21 and new sellers in the week of 2026-09-28. The Premier Shop extra 10% discount ended on 2026-11-01. The tiers replaced a limited-time promotion that charged 0% commission on the portion of a sale above $1,500 (start date unclear; one vendor says 2026-01-14). Before that, the rate was a flat 8%, with reduced-rate programs for Coins & Money and Electronics (5%). Mix of VENDOR_CLAIM and VERIFIED_FACT (snippet) (W-04, W-06, W-09).
- Bullion: whether it falls under "Coins & Money" is unclear. HYPOTHESIS; this is a gap.
- Giveaways: no commission or processing fee; the seller pays the shipping. VERIFIED_FACT (snippet) (W-01).
- Tips: the tipper pays the processing fee. Tips are non-refundable and appear as a TIPS row in the weekly report. VERIFIED_FACT (snippet) plus USER_REPORT (W-23, W-13).
- Promote/Show Boost: seller-paid ad spend. It appears in Seller Statements ("Show boost and promote") and in the Ledger as ADS entries, not in the weekly orders report. We found no public rate card. VERIFIED_FACT (snippet) plus VENDOR_CLAIM (W-16, W-17).
- Other seller-paid costs: USPS Signature Confirmation at $4.36 per shipment, applied automatically to orders of $500 or more in eligible categories. Carrier weight adjustments are debited from the Ledger (since about 2026-11-04 per one vendor) and can be appealed within 45 days. VERIFIED_FACT (snippet) and VENDOR_CLAIM (W-24, W-15).
- Seller Hub: a web dashboard covering Shipments, Financials/Finances (Statements, Ledger, Payouts, Tax Documents), Analytics, CSV listing upload and Carrier Adjustments. Analytics figures are shown before fees, refunds and cancellations, and are "not for tax use". VERIFIED_FACT (snippet) and VENDOR_CLAIM (W-14, W-18).

## Exports & known columns
| Export | Where | Format | Columns documented? |
|---|---|---|---|
| Seller Weekly Orders Report | Web: Financials → Statements. Posted Mondays 06:00 UTC | CSV, one per week | Partly in the help article (Title Case). The real headers appear in a GitHub PR (UPPER_SNAKE). One vendor says there are 36 columns (May 2026) |
| Ledger / Transactions | Web: Seller Hub → Finances → Ledger → Export data. In the app it is "Transactions" | CSV, 31 days or less per export | Only "Created date" and "Amount" are described. **No official header list** |
| Show (Livestream) Report | Web: Shipments → pick show → Open Sidebar → Show Actions → Export Show Report (CSV) | CSV, one per show | **No.** Described as "item details, sale prices, fees and totals" |
| Monthly / Annual Statements | Financials → Statements | Summary statement (format unverified) | Line items only, e.g. "Gross sales net of coupons", "Show boost and promote" |
| Form 1099-K | Emailed by Stripe; Seller Hub → Finances → Tax Documents (vendor claim) | Tax form | Not applicable. Not issued for payouts made only through PayPal |
| VAT order download | EU/UK only | CSV | Not applicable to the US |

Weekly Orders Report columns. "Help" means the official help article via search snippet (VERIFIED_FACT (snippet)). "PR" means GitHub PR #22 in Justinzsr/Data-Collection, a fixture modeled on 4 real downloads (USER_REPORT) (W-13).

| Column (as downloaded, per PR) | Meaning | Source | Classification |
|---|---|---|---|
| REPORT_START_DATE / WEEK_NUMBER | Week of the report | Help + PR | VERIFIED_FACT (snippet) + USER_REPORT |
| ORDER_PLACED_AT_UTC / TRANSACTION_COMPLETED_AT_UTC | Timestamps | PR | USER_REPORT |
| SELLER_ID | Seller identifier | PR | USER_REPORT |
| TRANSACTION_TYPE | ORDER_EARNINGS, ORDER_REFUND, TIPS, SHIPPING_CHARGE | Help ("Transaction Type") + PR | VERIFIED_FACT (snippet) + USER_REPORT |
| TRANSACTION_MESSAGE | Free-text note | PR | USER_REPORT |
| ORDER_ID | Whatnot order ID. Shared by sale and refund rows | Help + PR | VERIFIED_FACT (snippet) |
| LISTING_TITLE / LISTING_DESCRIPTION / PRODUCT_CATEGORY | Item info | PR | USER_REPORT |
| BUY_FORMAT | AUCTION, GIVEAWAY, Buy-it-Now | PR | USER_REPORT |
| SALE_TYPE / QUANTITY_SOLD / SKU | Sale info | PR | USER_REPORT |
| COST_OF_GOODS | Optional. Only filled if entered at listing | Help ("Cost of Goods") + PR | VERIFIED_FACT (snippet) |
| LIVESTREAM_ID / LIVESTREAM_TITLE | Show the sale belongs to | PR (+ vendor: "show name on each row") | USER_REPORT |
| BUYER_NAME / BUYER_STATE / BUYER_COUNTRY | Buyer info (PII) | PR | USER_REPORT |
| SHIPMENT_ID | Shipment link | PR | USER_REPORT |
| TRANSACTION_CURRENCY / TRANSACTION_AMOUNT | Net amount of the row. Sum by Order ID to get the net effect | Help + PR | VERIFIED_FACT (snippet) + USER_REPORT |
| BUYER_PAID | Total the buyer paid | PR | USER_REPORT |
| ORIGINAL_ITEM_PRICE | Price before coupons | PR | USER_REPORT |
| COUPON_COST | Seller-generated coupons only | Help + PR | VERIFIED_FACT (snippet) |
| POST_COUPON_PRICE | Price that commission is charged on | Help + PR | VERIFIED_FACT (snippet) |
| SHIPPING_FEE | Seller-paid shipping, including giveaway shipping | Help + PR | VERIFIED_FACT (snippet) |
| COMMISSION_FEE | Commission deducted | Help + PR | VERIFIED_FACT (snippet) |
| PAYMENT_PROCESSING_FEE | Processor fee | Help + PR | VERIFIED_FACT (snippet) |
| TAX_ON_COMMISSION_FEE | Sales tax on commission, in some geographies | Help ("Tax on Commission") + PR | VERIFIED_FACT (snippet) |
| TAX_ON_PAYMENT_PROCESSING_FEE | Tax on the processing fee | PR | USER_REPORT |
| LEDGER_TRANSACTION_ID | Links the row to a Ledger entry | Help + PR | VERIFIED_FACT (snippet) |

Scope of the weekly report: completed orders and tips only. It excludes payouts, referral bonuses, promotional spend, and pending or cancelled orders. Pending or rejected refund requests are not shown (W-10, W-12). One vendor names an "Order Refund Shipping Costs" field or type (W-21, VENDOR_CLAIM).
Listing upload CSV (input, not export): Category, Sub Category, Title, Description, Quantity, Type, Price, Shipping Profile, Condition, and Image URLs. VERIFIED_FACT (snippet) (W-19).

## Refunds, cancellations, chargebacks, shipping
- Cancellation before shipping: the seller can cancel until the order is in transit. The fee is the greater of $3 or 3% of the order total (item, shipping and tax); the first is waived. No fee applies when the seller accepts a buyer's request. The fee is deducted from the balance. VERIFIED_FACT (snippet) and VENDOR_CLAIM (ToS mirror) (W-20).
- Money effects of a cancellation: pending earnings are voided, and shipping goes back to whoever paid it. Whether commission and processing are returned is **not officially stated**. VENDOR_CLAIM (W-21).
- Refunds handled by the seller (Seller Provided Support). Full refund with no return: total payout + buyer-paid shipping + processing fee are deducted. Full refund with a return: the same, plus return shipping. Partial refund: only the partial amount, once the buyer accepts (the buyer has 48 hours to accept). Replacement: the seller buys a second label. VERIFIED_FACT (snippet) via vendor reading (W-22).
- If Whatnot decides an escalated case for the buyer, it deducts the item price, original shipping **and commission** from the Ledger. VERIFIED_FACT (snippet) (W-22).
- Refunds show up as a separate row, sometimes in a later week (W-12).
- Chargebacks: Whatnot is not required to settle to the seller if a chargeback occurs, and may charge the seller for chargebacks caused by breaches. Seller Protection covers some chargebacks, with exclusions. Breach penalty: the greater of 15% of the transaction or $12 (for transactions under $45). VERIFIED_FACT (Terms PDF) (W-28). We found no published chargeback fee (gap).
- Shipping: Whatnot generates a prepaid, tracked label, and by default the buyer pays shipping at checkout. The seller can choose to pay all domestic shipping or to cap the buyer's share and pay the rest. Costs above the label price fall on the seller. VERIFIED_FACT (snippet + ToS) (W-24, W-28).

## Payouts
- Earnings move from "Processing" to "Completed" (available) after carrier-confirmed delivery, usually within a few hours. Some shipping methods and untracked shipping follow fixed schedules. VERIFIED_FACT (snippet) (W-25).
- The seller requests a payout manually. US arrival takes 1–2 business days. The balance can go negative, and later earnings offset it. VERIFIED_FACT (snippet) (W-26).
- Early Payout: available at label creation. Eligibility is lifetime sales of $100k (before fees) or 1,000 orders, and it is not retroactive. No extra fee. Holds can revert earnings to the standard timeline. VERIFIED_FACT (snippet) (W-27).
- ToS: Whatnot will make "commercially reasonable efforts" to pay within 10 days of evidence of buyer receipt. VERIFIED_FACT (W-28; Terms PDF created 2025-03-12, so the current version is unverified).

## API & ToS constraints
- Seller API: REST base `/seller-api/rest/v2/`, using a Bearer token. Covers Products, Inventory, Merchandising, Orders, Shipments, Shipping, Shows, Analytics, Users, plus webhooks and an MCP server. **Payouts, ledger and fee fields are not mentioned.** VERIFIED_FACT (W-29, W-30).
- Tokens: personal access tokens (`wn_pat_tk_`) are created only by the account owner. OAuth app tokens use the prefix `wn_access_tk_`. Expiry can be 7, 30, 60 or 90 days, custom, or none. The OAuth/partner onboarding process for third-party apps is not documented publicly. VERIFIED_FACT (W-31).
- Rate limit: 10 requests per second per seller per connected app, "subject to change without notice". VERIFIED_FACT (W-32).
- Access: the Whatnot FR blog (Oct 29) says all live-approved sellers can use the API from the Seller Portal "for your own business". It also says **not to share the personal token with a contractor or developer, or paste it into an AI chat**. VERIFIED_FACT (W-33). Implication: LiveSplit should not collect sellers' personal tokens. It needs an OAuth app or partner status, or should stick to CSV upload (HYPOTHESIS).
- US ToS (pactsafe PDF) prohibits "any automated use of the App", "Use any software, technology, or device to scrape, spider, or crawl the App or harvest or manipulate data", using "any manual process to monitor or copy" without written consent, and bypassing access restrictions. VERIFIED_FACT (W-34). Conclusion: scraping or browser automation of Seller Hub is prohibited, while a user uploading their own CSV is the safe path (ESTIMATE).

## Brand usage
- WHATNOT is a registered trademark of Whatnot Inc. (Reg. 6310003). VERIFIED_FACT (USPTO record via Justia) (W-35).
- Seller Academy: "Use these brand guidelines if placing the Whatnot brand on your marketing materials… Please do not deviate". The guidelines live at brand.whatnot.com, which renders with JavaScript and could not be read. Name style: only the "W" is capitalized. VERIFIED_FACT (W-36).
- Partner/program license: a limited, revocable license to use the name and logo only for the specific program, following the brand guidelines. VERIFIED_FACT (snippet, Legal Center) (W-37). The ToS forbid removing trademark notices and misrepresenting affiliation.
- No explicit rule was found on phrases like "for Whatnot sellers". Comparable tools (e.g. Aftershows) state that they are "independent… not affiliated with Whatnot, Inc." VENDOR_CLAIM (W-38). Recommendation (HYPOTHESIS): use plain-text, descriptive wording ("for Whatnot sellers"), no logo, a prominent non-affiliation disclaimer, and legal review.

## Gaps & open questions
1. The help.whatnot.com and whatnot.com pages (fee schedule, weekly report, ledger, cancellation) could not be fetched (403). Open them manually and confirm wording, the current US tier table and update dates.
2. The real header row of the Weekly Orders Report needs confirmation from a seller's actual file. Neither 34 (PR) nor 36 (vendor) columns is verified. The Ledger and Show Report columns are completely undocumented.
3. Whether commission and processing are refunded on cancellation, and on partial refunds, is not officially documented.
4. Is the $0.30 charged per transaction or per order when items are bundled into one shipment?
5. Commission category for bullion, and any high-value rules after 2026-09-21.
6. Promote/Show Boost pricing; chargeback fees; whether tax on fees applies in specific US states.
7. The process for third-party OAuth apps or partner approval, and the API terms of use (no terms link found).
8. Contents of brand.whatnot.com; whether Whatnot permits nominative "for Whatnot sellers" use in product names or domains.
9. Black Friday 2026 article: the help snippet says "Friday, November 28th", which matches 2025. The 2026 dates (Nov 27–30) come from VAR.

## Evidence table
| ID | Claim | Class | Source URL | Date |
|---|---|---|---|---|
| W-01 | US: commission + 2.9% + $0.30 processing; giveaways have no fees | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/4847069165965-Whatnot-s-Selling-and-Processing-Fees | 2026-11-30 |
| W-02 | Commission excludes shipping and taxes | VERIFIED_FACT (snippet) | same as W-01 | 2026-11-30 |
| W-03 | Processing is charged on total order value including buyer shipping and tax | VERIFIED_FACT (snippet) / VENDOR_CLAIM | same as W-01; https://www.valueaddedresource.net/whatnot-cuts-fees-high-volume-sellers/ | 2026-11-30 |
| W-04 | Tiers from 2026-09-21 based on 4-week sales; "as low as 3%" custom rate | VERIFIED_FACT (snippet) + press | https://www.whatnot.com/seller/fees ; https://www.tubefilter.com/2026/09/17/whatnot-new-commission-rates-lower-three-percent/ | 2026-11-30 |
| W-05 | Full US tier table (above) | VENDOR_CLAIM | https://www.builtbyfoundry.io/blog/whatnot-review-2026-7-tiers-28-day-reset-15000-line | 2026-11-30 |
| W-06 | Effective dates, Premier Shop end 2026-11-01, replaced the $1,500 promo, $500k tier rates | VENDOR_CLAIM (press) | https://www.valueaddedresource.net/whatnot-cuts-fees-high-volume-sellers/ | 2026-11-30 |
| W-07 | 2026 BF: 0% Nov 27; 0% Nov 28 for standard tier; 50% off Nov 29–30; processing still applies | VENDOR_CLAIM (press) | https://www.valueaddedresource.net/ebay-whatnot-black-friday-2026/ | 2026-11-30 |
| W-08 | Promotions apply only to commission; standard processing fee still charged | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/46191558457101-Summer-Kickoff-Live-June-12th-FAQs | 2026-11-30 |
| W-09 | Reduced commission programs: Electronics 5%; Coins & Money | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/25550923919757-Reduced-Commission-on-Electronics ; https://help.whatnot.com/hc/en-us/articles/14477076380941-Reduced-Commission-on-Coins-Money | 2026-11-30 |
| W-10 | Weekly Orders Report: CSV in Financials; completed orders and tips only; use Ledger for the full picture | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/36772664621837-Seller-Weekly-Orders-Report | 2026-11-30 |
| W-11 | Column definitions: Coupon Cost, Post Coupon Price, Commission Fee, Payment Processing Fee, Tax on Commission, Shipping Fee, Order ID, Ledger Transaction ID, Cost of Goods | VERIFIED_FACT (snippet) | same as W-10 | 2026-11-30 |
| W-12 | Refund appears as a second row with the same Order ID; posted Mondays 06:00 UTC | VERIFIED_FACT (snippet) / VENDOR_CLAIM | same as W-10; https://backstagelive.app/lite/guide/whatnot-earnings-after-fees/ | 2026-11-30 |
| W-13 | 34 UPPER_SNAKE headers plus type values from real downloads | USER_REPORT | https://github.com/Justinzsr/Data-Collection/pull/22/files | 2026-11-30 |
| W-14 | Ledger CSV export, 31 days or less; columns Created date, Amount | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/44413003987981-Ledger-Transactions-Page-in-Seller-Hub | 2026-11-30 |
| W-15 | Ledger is the authoritative cash ledger; carrier adjustments 2–3 weeks later; appeal within 45 days | VENDOR_CLAIM | https://dev.to/loc_nguyenthe_f778cf1dee/reconciling-whatnot-seller-payouts-into-quickbooks-online-xero-without-grossfee-variance-2026-1k90 | 2026-11-30 |
| W-16 | Statements list "Show boost and promote"; ADS ledger type | VERIFIED_FACT (snippet) / VENDOR_CLAIM | https://help.whatnot.com/hc/en-us/articles/25660406868109-Seller-Statements ; https://breakcount.com/blog/whatnot-seller-reports-explained | 2026-11-30 |
| W-17 | Overview of the report surfaces (8 surfaces, formats) | VENDOR_CLAIM | https://breakcount.com/blog/whatnot-seller-reports-explained | 2026-11-30 |
| W-18 | Show Report CSV path (Shipments → Show Actions) | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/36107067835533-Export-livestream-report | 2026-11-30 |
| W-19 | Listing CSV template fields | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/7440530071821-Bulk-import-products-from-a-CSV-file | 2026-11-30 |
| W-20 | Cancellation fee: greater of $3 or 3%, first waived | VERIFIED_FACT (snippet) / VENDOR_CLAIM | https://help.whatnot.com/hc/en-us/articles/360061603971-Cancel-an-order-as-a-seller ; https://www.valueaddedresource.net/whatnot-gems-rewards-cancellation-fees/ | 2026-11-30 |
| W-21 | Cancellation money effects; "Order Refund Shipping Costs"; the fee schedule is silent on refunded fees | VENDOR_CLAIM | https://breakcount.com/blog/whatnot-refunds-and-cancellations | 2026-11-30 |
| W-22 | Refund deductions (full, partial, return, escalated case including commission) | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/26528358542349-Seller-Provided-Support-for-Sellers ; https://help.whatnot.com/hc/en-us/articles/49981299185549-Selling-as-a-business-on-Whatnot | 2026-11-30 |
| W-23 | Tips: tipper pays processing; non-refundable | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/15100673573005-Tip-a-seller | 2026-11-30 |
| W-24 | Prepaid label; buyer pays by default; seller-pays options; $4.36 signature confirmation | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/46768886074765-Shipping-for-sellers-in-the-US | 2026-11-30 |
| W-25 | Earnings available after confirmed delivery, usually within hours | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/360061604191-Understand-the-earnings-payout-timeline | 2026-11-30 |
| W-26 | Manual payout request; US 1–2 business days; negative balances | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/360061604151-Set-up-and-request-payouts ; https://help.whatnot.com/hc/en-us/articles/38942741384333-Track-and-troubleshoot-payouts | 2026-11-30 |
| W-27 | Early Payout eligibility; no extra fee | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/4417983584141-Early-Payout-Program | 2026-11-30 |
| W-28 | ToS: fees per Fee Schedule; pay within 10 days; chargebacks; seller pays label overage; breach penalty 15% or $12 | VERIFIED_FACT | https://whatnot.pactsafe.io/versions/67d2070dbc6bd1b56ce71969.pdf | 2026-11-30 |
| W-29 | Seller API: REST v2, resources listed, no payouts mentioned | VERIFIED_FACT | https://developers.whatnot.com/docs ; https://developers.whatnot.com/getting-started/introduction | 2026-11-30 |
| W-30 | Webhooks and MCP server; under 1 s webhook delivery for 95% of events | VERIFIED_FACT | https://blog.teamwhatnot.com/france-blog/whatnot-seller-api | 2026-11-30 |
| W-31 | Token types, prefixes, expiry options | VERIFIED_FACT | https://developers.whatnot.com/getting-started/authentication | 2026-11-30 |
| W-32 | 10 requests per second per seller per app | VERIFIED_FACT | https://developers.whatnot.com/docs/getting-started/rate-limits | 2026-11-30 |
| W-33 | "For your own business"; do not share token with contractors or developers | VERIFIED_FACT | https://blog.teamwhatnot.com/france-blog/whatnot-seller-api | 2026-11-30 |
| W-34 | ToS bans automated use, scraping, crawling, monitoring and copying | VERIFIED_FACT | https://whatnot.pactsafe.io/versions/67d2070dbc6bd1b56ce71969.pdf | 2026-11-30 |
| W-35 | WHATNOT is a registered trademark, Reg. 6310003 | VERIFIED_FACT (registry mirror) | https://trademarks.justia.com/886/59/whatnot-88659271.html | 2026-11-30 |
| W-36 | Brand guidelines apply to marketing materials; do not deviate | VERIFIED_FACT | https://selleracademy.whatnot.com/resources | 2026-11-30 |
| W-37 | Program license for name and logo is limited and revocable | VERIFIED_FACT (snippet) | https://whatnot.pactsafe.io/legal.html | 2026-11-30 |
| W-38 | Competitor uses "not affiliated with Whatnot, Inc." disclaimer | VENDOR_CLAIM | https://www.g2.com/sellers/aftershows | 2026-11-30 |
