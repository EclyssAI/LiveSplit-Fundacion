# Evidence register: LiveSplit research (consolidated)

Built 2026-11-30 by the Research Synthesis agent from the three research files' evidence tables. There is no new research in it.
Sources: `whatnot-platform-facts.md` (W-01..W-38), `competitor-matrix.md` (C-01..C-44), `customer-pain-points.md` (P-01..P-46).
`name-check.md` has no evidence IDs, so its findings are not rows here (see note at the end).

## Classification scheme
| Tag | Meaning | How much weight it can bear |
|---|---|---|
| VERIFIED_FACT | Seen on an official or primary source (Whatnot docs/ToS, IRS, vendor's own pricing page, store listing) | Strong for *what the source says*. It does not prove demand |
| VERIFIED_FACT (snippet) | Official page text seen only through the search-engine index, because the page returned HTTP 403 (help.whatnot.com, whatnot.com) | Medium. Wording and dates must be re-checked in a browser |
| VERIFIED_FACT (press / secondary / other qualifier) | Reported by trade press or a secondary site, or a fact about absence or existence | Medium |
| USER_REPORT | A seller's own public account (forum, Trustpilot, seller blog, GitHub) | Anecdotal. One voice each |
| VENDOR_CLAIM | Competitor, tool vendor, CPA or affiliate content with an interest | Weak. Never demand proof |
| ESTIMATE | Our inference from several sources | Weak to medium |
| HYPOTHESIS | Needs validation (interviews or real data) | None until tested |

Notes on this table:
- The competitor file used abbreviations (VF, VF†, UR, VC, EST, HYP). They are expanded here, with VF† written as "VERIFIED_FACT (snippet)". Qualifiers are kept verbatim.
- Mixed rows (e.g. "VERIFIED_FACT (price) / VENDOR_CLAIM (features)") keep both tags. They are counted under the first tag.
- "Consulted" is the access date. "Source date" is the publication date given in the pain-points file ("n.d." = undated). W and C rows recorded only access dates.
- "same as W-01" / "same thread as P-10" are kept as written in the source files.

## Confidence summary
**Counts (128 rows, by first tag):**

| Classification | Rows | of which |
|---|---|---|
| VERIFIED_FACT | 85 | 34 read directly; 36 snippet-only (403 pages); 15 press, secondary, registry-mirror, existence or absence |
| VENDOR_CLAIM | 27 | 6 are Backstage's own pages or guides, i.e. the strongest consignment competitor (C-08, C-09, P-20, P-22, P-24, P-25). P-23's feature list is Backstage's claim too |
| USER_REPORT | 11 | 5 come from one Collectors Universe thread or one GitHub PR (P-10..P-13, W-13). C-40 is press |
| ESTIMATE | 4 | C-41, C-42, P-42, P-43 |
| HYPOTHESIS | 1 | C-44 (willingness to pay for multi-consignor ledgers) |
| Mixed tags | 13 | W-03, W-12, W-16, W-20, C-05, C-14, C-15, C-16, C-20, C-27, C-39, C-40, P-23 |

**What the 34 direct VERIFIED_FACT rows actually cover:** Whatnot ToS and API docs (W-28..W-34, W-36), the IRS 1099-K rule (P-27),
and competitor prices or install counts (most C rows). The latter are facts about vendors, not about sellers' demand.
**Every Whatnot fee, report-column and refund rule is snippet-level or weaker.**

**Key decisions that rest on weak evidence:**
| Decision (PROJECT_STATE "Strategic frame") | Evidence it rests on | Weakness |
|---|---|---|
| Consignment is the wedge sellers will pay for | C-44 (HYPOTHESIS); P-23 (top-tier pricing); P-19..P-25 | Mostly VENDOR_CLAIM, largely from Backstage itself. No first-hand consignor dispute stories. No interviews |
| Primary ICP = card/TCG sellers with 1–10 consignors | Customer file §3 ranking | Explicitly HYPOTHESIS from desk signals. Reddit not read |
| Late-refund clawback is valued | W-12 (refund as a separate row, sometimes in a later week); P-25 (no documented practice) | Seller value is HYPOTHESIS (C-44). The mechanics are snippet-level |
| Statements tie out to TRANSACTION_AMOUNT / parsing by column name | W-13 (one GitHub PR, USER_REPORT); W-11 (snippet, Title Case) | No real seller CSV. 34 (PR) vs 36 (vendor) columns unresolved. Ledger and Show Report headers undocumented |
| Fee estimation when the file lacks fees (D3) | W-05 tier table (VENDOR_CLAIM); W-01..W-03 (snippet) | Tier table not read on whatnot.com. Unknown: $0.30 per transaction vs per order; fee return on cancellation (W-21, VENDOR_CLAIM) |
| Cancelled = excluded, refunds deducted (D4) | W-20, W-22 (snippet); P-07 (snippet) | Whether commission and processing come back on cancellation or partial refund is unverified |
| No-extension / browser-only privacy as a selling point | Competitor §6 item 4 | HYPOTHESIS on seller preference |
| Price US$9.99 | Competitor price anchors (C-01, C-06, C-07, C-13: VERIFIED_FACT prices); P-15 price sensitivity (VENDOR_CLAIM) | No willingness-to-pay data at any price |
| CSV upload rather than scraping or API tokens | W-34 ToS (direct VERIFIED_FACT); W-33 (direct) | **Strong.** This decision is well supported |
| Non-affiliation disclaimer, no logo | W-35..W-37; W-38 (VENDOR_CLAIM) | brand.whatnot.com not readable. Needs legal review |

**Contradictions between files (resolve before citing externally):**
- *Seller API:* the customer file (§5 objection 5) says "No public Whatnot seller API was found". W-29..W-33 (direct VERIFIED_FACT) document an official Seller API. **W rows prevail.** Payout and ledger data are still not in the API.
- *Chargebacks:* P-45 (snippet) says "Sellers are not responsible for chargebacks". W-28 (ToS) says Whatnot need not settle when a chargeback occurs and may charge the seller for chargebacks caused by breaches. Treat this as conditional, not "never".
- *Backstage Pro price:* P-23 gives $34. C-07 gives $34 founding and $49 regular, with the founding offer ending Dec 1, 2026.
- *ConsignCloud price:* the customer file §5 says "~$119–139/mo". C-28 gives $139 Basic and $189 Pro.
- *Press classification differs by agent:* the same VAR/Tubefilter tier and Black Friday facts appear as VENDOR_CLAIM (W-05, W-06, W-07), VERIFIED_FACT (press) (P-02, P-03) and USER_REPORT (press) (C-40). Treat all of them as secondary.
- *Black Friday date:* the help snippet says "Friday, November 28th", which matches 2025. The 2026 dates come from VAR (W gap 9).

## Register
| ID | Claim | Classification | URL | Consulted | Source date |
|---|---|---|---|---|---|
| W-01 | US: commission + 2.9% + $0.30 processing; giveaways have no fees | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/4847069165965-Whatnot-s-Selling-and-Processing-Fees | 2026-11-30 |  |
| W-02 | Commission excludes shipping and taxes | VERIFIED_FACT (snippet) | same as W-01 | 2026-11-30 |  |
| W-03 | Processing is charged on total order value including buyer shipping and tax | VERIFIED_FACT (snippet) / VENDOR_CLAIM | same as W-01; https://www.valueaddedresource.net/whatnot-cuts-fees-high-volume-sellers/ | 2026-11-30 |  |
| W-04 | Tiers from 2026-09-21 based on 4-week sales; "as low as 3%" custom rate | VERIFIED_FACT (snippet) + press | https://www.whatnot.com/seller/fees ; https://www.tubefilter.com/2026/09/17/whatnot-new-commission-rates-lower-three-percent/ | 2026-11-30 |  |
| W-05 | Full US tier table (above) | VENDOR_CLAIM | https://www.builtbyfoundry.io/blog/whatnot-review-2026-7-tiers-28-day-reset-15000-line | 2026-11-30 |  |
| W-06 | Effective dates, Premier Shop end 2026-11-01, replaced the $1,500 promo, $500k tier rates | VENDOR_CLAIM (press) | https://www.valueaddedresource.net/whatnot-cuts-fees-high-volume-sellers/ | 2026-11-30 |  |
| W-07 | 2026 BF: 0% Nov 27; 0% Nov 28 for standard tier; 50% off Nov 29–30; processing still applies | VENDOR_CLAIM (press) | https://www.valueaddedresource.net/ebay-whatnot-black-friday-2026/ | 2026-11-30 |  |
| W-08 | Promotions apply only to commission; standard processing fee still charged | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/46191558457101-Summer-Kickoff-Live-June-12th-FAQs | 2026-11-30 |  |
| W-09 | Reduced commission programs: Electronics 5%; Coins & Money | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/25550923919757-Reduced-Commission-on-Electronics ; https://help.whatnot.com/hc/en-us/articles/14477076380941-Reduced-Commission-on-Coins-Money | 2026-11-30 |  |
| W-10 | Weekly Orders Report: CSV in Financials; completed orders and tips only; use Ledger for the full picture | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/36772664621837-Seller-Weekly-Orders-Report | 2026-11-30 |  |
| W-11 | Column definitions: Coupon Cost, Post Coupon Price, Commission Fee, Payment Processing Fee, Tax on Commission, Shipping Fee, Order ID, Ledger Transaction ID, Cost of Goods | VERIFIED_FACT (snippet) | same as W-10 | 2026-11-30 |  |
| W-12 | Refund appears as a second row with the same Order ID; posted Mondays 06:00 UTC | VERIFIED_FACT (snippet) / VENDOR_CLAIM | same as W-10; https://backstagelive.app/lite/guide/whatnot-earnings-after-fees/ | 2026-11-30 |  |
| W-13 | 34 UPPER_SNAKE headers plus type values from real downloads | USER_REPORT | https://github.com/Justinzsr/Data-Collection/pull/22/files | 2026-11-30 |  |
| W-14 | Ledger CSV export, 31 days or less; columns Created date, Amount | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/44413003987981-Ledger-Transactions-Page-in-Seller-Hub | 2026-11-30 |  |
| W-15 | Ledger is the authoritative cash ledger; carrier adjustments 2–3 weeks later; appeal within 45 days | VENDOR_CLAIM | https://dev.to/loc_nguyenthe_f778cf1dee/reconciling-whatnot-seller-payouts-into-quickbooks-online-xero-without-grossfee-variance-2026-1k90 | 2026-11-30 |  |
| W-16 | Statements list "Show boost and promote"; ADS ledger type | VERIFIED_FACT (snippet) / VENDOR_CLAIM | https://help.whatnot.com/hc/en-us/articles/25660406868109-Seller-Statements ; https://breakcount.com/blog/whatnot-seller-reports-explained | 2026-11-30 |  |
| W-17 | Overview of the report surfaces (8 surfaces, formats) | VENDOR_CLAIM | https://breakcount.com/blog/whatnot-seller-reports-explained | 2026-11-30 |  |
| W-18 | Show Report CSV path (Shipments → Show Actions) | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/36107067835533-Export-livestream-report | 2026-11-30 |  |
| W-19 | Listing CSV template fields | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/7440530071821-Bulk-import-products-from-a-CSV-file | 2026-11-30 |  |
| W-20 | Cancellation fee: greater of $3 or 3%, first waived | VERIFIED_FACT (snippet) / VENDOR_CLAIM | https://help.whatnot.com/hc/en-us/articles/360061603971-Cancel-an-order-as-a-seller ; https://www.valueaddedresource.net/whatnot-gems-rewards-cancellation-fees/ | 2026-11-30 |  |
| W-21 | Cancellation money effects; "Order Refund Shipping Costs"; the fee schedule is silent on refunded fees | VENDOR_CLAIM | https://breakcount.com/blog/whatnot-refunds-and-cancellations | 2026-11-30 |  |
| W-22 | Refund deductions (full, partial, return, escalated case including commission) | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/26528358542349-Seller-Provided-Support-for-Sellers ; https://help.whatnot.com/hc/en-us/articles/49981299185549-Selling-as-a-business-on-Whatnot | 2026-11-30 |  |
| W-23 | Tips: tipper pays processing; non-refundable | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/15100673573005-Tip-a-seller | 2026-11-30 |  |
| W-24 | Prepaid label; buyer pays by default; seller-pays options; $4.36 signature confirmation | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/46768886074765-Shipping-for-sellers-in-the-US | 2026-11-30 |  |
| W-25 | Earnings available after confirmed delivery, usually within hours | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/360061604191-Understand-the-earnings-payout-timeline | 2026-11-30 |  |
| W-26 | Manual payout request; US 1–2 business days; negative balances | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/360061604151-Set-up-and-request-payouts ; https://help.whatnot.com/hc/en-us/articles/38942741384333-Track-and-troubleshoot-payouts | 2026-11-30 |  |
| W-27 | Early Payout eligibility; no extra fee | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/4417983584141-Early-Payout-Program | 2026-11-30 |  |
| W-28 | ToS: fees per Fee Schedule; pay within 10 days; chargebacks; seller pays label overage; breach penalty 15% or $12 | VERIFIED_FACT | https://whatnot.pactsafe.io/versions/67d2070dbc6bd1b56ce71969.pdf | 2026-11-30 |  |
| W-29 | Seller API: REST v2, resources listed, no payouts mentioned | VERIFIED_FACT | https://developers.whatnot.com/docs ; https://developers.whatnot.com/getting-started/introduction | 2026-11-30 |  |
| W-30 | Webhooks and MCP server; under 1 s webhook delivery for 95% of events | VERIFIED_FACT | https://blog.teamwhatnot.com/france-blog/whatnot-seller-api | 2026-11-30 |  |
| W-31 | Token types, prefixes, expiry options | VERIFIED_FACT | https://developers.whatnot.com/getting-started/authentication | 2026-11-30 |  |
| W-32 | 10 requests per second per seller per app | VERIFIED_FACT | https://developers.whatnot.com/docs/getting-started/rate-limits | 2026-11-30 |  |
| W-33 | "For your own business"; do not share token with contractors or developers | VERIFIED_FACT | https://blog.teamwhatnot.com/france-blog/whatnot-seller-api | 2026-11-30 |  |
| W-34 | ToS bans automated use, scraping, crawling, monitoring and copying | VERIFIED_FACT | https://whatnot.pactsafe.io/versions/67d2070dbc6bd1b56ce71969.pdf | 2026-11-30 |  |
| W-35 | WHATNOT is a registered trademark, Reg. 6310003 | VERIFIED_FACT (registry mirror) | https://trademarks.justia.com/886/59/whatnot-88659271.html | 2026-11-30 |  |
| W-36 | Brand guidelines apply to marketing materials; do not deviate | VERIFIED_FACT | https://selleracademy.whatnot.com/resources | 2026-11-30 |  |
| W-37 | Program license for name and logo is limited and revocable | VERIFIED_FACT (snippet) | https://whatnot.pactsafe.io/legal.html | 2026-11-30 |  |
| W-38 | Competitor uses "not affiliated with Whatnot, Inc." disclaimer | VENDOR_CLAIM | https://www.g2.com/sellers/aftershows | 2026-11-30 |  |
| C-01 | whatROI: Free $0 (4 shows/mo, 2 lots); Pro $39/mo or $390/yr; 14-day Pro trial from first import, no card; Weekly Orders Report upload, no account connection | VERIFIED_FACT | https://www.whatroi.com/ | 2026-11-30 |  |
| C-02 | whatROI Live extension: 4 users, 5.0 from 1 rating, v1.0.6, updated 2026-10-08; needs Pro | VERIFIED_FACT | https://chromewebstore.google.com/detail/whatroi-live-profit-on-ev/dhbjbomegejdadpkcjipcdjafjnofaib | 2026-11-30 |  |
| C-03 | whatROI free Consignor Payout Statement: no sign-up, one consignor field per statement, after/before-fee split, adjustments, image/text/PDF export, saved in browser only | VERIFIED_FACT | https://www.whatroi.com/tools/whatnot-consignment-payout | 2026-11-30 |  |
| C-04 | whatROI Report Analyzer reads Weekly Orders and Show Reports locally, nets refunds to original show, recomputes fees; Nov 1 2026: Premier discount and Flat Rate Box subsidy end | VERIFIED_FACT | https://www.whatroi.com/tools/whatnot-report-analyzer ; https://www.whatroi.com/tools/whatnot-november-2026-changes | 2026-11-30 |  |
| C-05 | BreakCount imports Weekly Order Report (duplicate-safe), spreads lot cost, buyout allocation, tax pack CSVs; no consignment mentioned; no users/testimonials shown | VERIFIED_FACT (features as VENDOR_CLAIM) | https://breakcount.com/ ; https://breakcount.com/demo | 2026-11-30 |  |
| C-06 | BreakCount Hobby $0 (last 30 days, no exports); Breaker $19.99/mo or $199/yr; 14-day trial | VERIFIED_FACT | https://breakcount.com/pricing | 2026-11-30 |  |
| C-07 | Backstage: Lite $14→$19, Plus $24→$29, Pro $34→$49, Prep $12; founding price until Dec 1; 7-day trial, card required; "no refunds" | VERIFIED_FACT | https://backstagelive.app/pricing/ | 2026-11-30 |  |
| C-08 | Backstage Pro consignment: "(Name)" tagging, split contracts, per-consignor manifest/payout sheet, free consignor portal hiding seller's cut | VENDOR_CLAIM | https://backstagelive.app/consignment/ | 2026-11-30 |  |
| C-09 | Backstage guide: Whatnot reports don't record consignor ownership; weekly report can split one show across two reports | VENDOR_CLAIM | https://backstagelive.app/consignor/guide/best-whatnot-consignment-tracking-tool/ | 2026-11-30 |  |
| C-10 | Aftershows: Free 2 uploads; $19/mo or $180/yr; Weekly Orders CSV; Schedule C export; official site unreachable (404) | VENDOR_CLAIM | https://www.g2.com/sellers/aftershows (snippet); https://www.huratips.com/tech-tips/whatnot-tools-whatnot-apps-directory-for-whatnot-sellers.html | 2026-11-30 |  |
| C-11 | Backstage extension: 92 users, 5.0 from 1 rating, v1.7.8, updated 2026-11-29 | VERIFIED_FACT | https://chromewebstore.google.com/detail/backstage-for-whatnot-lab/bkpbanaacohiagobalhipenhghbilico | 2026-11-30 |  |
| C-12 | FlipOS: Free; Starter $49, Pro $149, Growth $349 /mo; 5-day trial, card required; extension 19 users | VERIFIED_FACT | https://flipos.live/ ; https://chromewebstore.google.com/detail/flipos-whatnot-connector/dcimnfheemeedbaimochfhibpdjejljj | 2026-11-30 |  |
| C-13 | SellDeck: Free / $8.99 / $14.99 / $24.99 per mo; Whatnot report import on Starter+; 14-day trials; no consignment | VERIFIED_FACT | https://selldeck.io/ | 2026-11-30 |  |
| C-14 | LiveSellerOS: Pro $29, Business $59, Enterprise $99 /mo; waitlist for early access; CSV auto-detect | VERIFIED_FACT (features VENDOR_CLAIM) | https://liveseller-os.pages.dev/ | 2026-11-30 |  |
| C-15 | Breaker Tools Pro: $39/mo, Founder $29/mo (25 spots), $390/yr; 7-day no-card trial; Whatnot sales CSV import | VERIFIED_FACT (features VENDOR_CLAIM) | https://breakertools.pro/ | 2026-11-30 |  |
| C-16 | BreakTemplate: Free / Pro $19/mo ($9 first month to Nov 30); no Whatnot import, no fee tracking; "101 breakers, 6,182+ spots" | VERIFIED_FACT; counts VENDOR_CLAIM | https://breaktemplate.com/ | 2026-11-30 |  |
| C-17 | Break Board: mostly free, Pro for CSV export/randomization; 2 upvotes, 0 reviews on Product Hunt | VERIFIED_FACT | https://www.producthunt.com/products/break-board | 2026-11-30 |  |
| C-18 | BreakerStudio: $799 one-time + $99/yr updates; custom OBS boards; no profit tracking mentioned | VERIFIED_FACT | https://breaker.studio/ | 2026-11-30 |  |
| C-19 | Seller Ledger: $10/$20/$50/$100 per mo by transaction tier; 30-day trial no card; Whatnot via browser extension | VERIFIED_FACT | https://sellerledger.com/pricing ; https://sellerledger.com/whatnot-accounting-software | 2026-11-30 |  |
| C-20 | Seller Ledger extension 861 users, 0 ratings; Shopify app 5.0 from 8 reviews, reviewers praise support | VERIFIED_FACT; praise USER_REPORT | https://chromewebstore.google.com/detail/seller-ledger-browser-ext/mnadpdhmojeanmckmbhdeilklmoikbhj ; https://apps.shopify.com/seller-ledger | 2026-11-30 |  |
| C-21 | AY Seller Dashboard+: 5 users; free core, $12.99 lifetime Pro; reads Weekly Orders, Ledger, Livestream CSVs | VERIFIED_FACT | https://chromewebstore.google.com/detail/ay-seller-dashboard+-for/caccknncifmlghdhbbpjnkclffechkpc | 2026-11-30 |  |
| C-22 | Whatnot Seller Analytics extension 71 users; Whatnot Seller Tools 10 users; both 0 ratings | VERIFIED_FACT | https://chromewebstore.google.com/detail/nadffhcodnanhmkhmeiknmjhnfdhjdhe ; https://chromewebstore.google.com/detail/enfpmambloafokmgcamlckldoajcojbn | 2026-11-30 |  |
| C-23 | Rook: card-seller tool (eBay/TCGplayer/Whatnot), free tier, 0 reviews, 2 upvotes | VERIFIED_FACT | https://www.producthunt.com/products/rook-3/reviews | 2026-11-30 |  |
| C-24 | ConsignNest site returned HTTP 503 twice; no third-party mention found | VERIFIED_FACT (absence) | https://consignnest.com/ | 2026-11-30 |  |
| C-25 | Reddit inaccessible to our crawler; no Reddit user reports collected | VERIFIED_FACT (limitation) | https://www.reddit.com/ | 2026-11-30 |  |
| C-26 | ConsignR: Lite $99/mo, Pro $299/mo, Enterprise custom; consignor portal, ACH payouts | VERIFIED_FACT | https://consignr.com/pricing | 2026-11-30 |  |
| C-27 | ConsignR imports Whatnot via shipment-report upload and calculates consignor payout; Shopify 4.5 from 8 reviews; one 1-star about a hostile intro call | VENDOR_CLAIM; rating VERIFIED_FACT; complaint USER_REPORT | https://consignr.com/integrations/whatnot ; https://apps.shopify.com/consignr | 2026-11-30 |  |
| C-28 | ConsignCloud: Basic $139/mo, Pro $189/mo/location; integrations Shopify and Square only | VERIFIED_FACT | https://consigncloud.com/pricing | 2026-11-30 |  |
| C-29 | SimpleConsign: $159 / $259 / $359 (intro $99) / $379 per mo; no Whatnot mentioned | VERIFIED_FACT | https://www.simpleconsign.com/pricing | 2026-11-30 |  |
| C-30 | Flipwise: Free ≤24 listings; $19.99/mo for 100–499 listings; Whatnot not mentioned | VERIFIED_FACT | https://flipwise.app/pricing | 2026-11-30 |  |
| C-31 | My Reseller Genie: plan prices not retrievable; 14-day refund policy; US-only | VERIFIED_FACT (partial) | https://myresellergenie.com/pricing/ | 2026-11-30 |  |
| C-32 | Vendoo: Starter $14.99, Growth $29.99, Pro $59.99; 14-day trial, card required; Whatnot sale detection/delist | VERIFIED_FACT | https://vendoo.co/pricing | 2026-11-30 |  |
| C-33 | List Perfectly: Simple $29, Business $49, Pro $69, Pro Plus $99+; Whatnot not listed on pricing page | VERIFIED_FACT | https://listperfectly.com/pricing | 2026-11-30 |  |
| C-34 | Wave Starter $0; Pro $19/mo or $190/yr | VERIFIED_FACT | https://www.waveapps.com/pricing | 2026-11-30 |  |
| C-35 | Whatnot Seller Analytics earnings are estimates, not for tax filing; web only | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/12231027226637 | 2026-11-30 |  |
| C-36 | Weekly Orders Report: CSV under Financials > Statements; columns incl. Buy Format, SKU, Cost of Goods (only if entered), Livestream ID, buyer state | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/36772664621837-Seller-Weekly-Orders-Report | 2026-11-30 |  |
| C-37 | Seller Statements: monthly for active sellers, annual each January | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/25660406868109-Seller-Statements | 2026-11-30 |  |
| C-38 | Ledger export limited to ≤31-day range, filtered by created date | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/44413003987981 | 2026-11-30 |  |
| C-39 | Show Report CSV exportable per livestream (no fee columns per whatROI's description) | VERIFIED_FACT (snippet) / VENDOR_CLAIM | https://help.whatnot.com/hc/en-us/articles/36107067835533 ; https://www.whatroi.com/tools/whatnot-report-analyzer | 2026-11-30 |  |
| C-40 | Whatnot tiered commission from Sept 21 2026 based on prior 4-week sales; 8% standard under $15k | USER_REPORT (press) / VERIFIED_FACT (snippet) | https://www.tubefilter.com/2026/09/17/whatnot-new-commission-rates-lower-three-percent/ ; https://www.whatnot.com/seller/fees | 2026-11-30 |  |
| C-41 | Etsy Whatnot profit-tracker templates priced roughly $1.50–$47 | ESTIMATE (search snippets; Etsy 403) | https://www.etsy.com/market/whatnot_spreadsheet | 2026-11-30 |  |
| C-42 | Etsy consignment payout trackers exist (~$1–$23) but none seen is Whatnot-fee-aware | ESTIMATE | https://www.etsy.com/listing/4596987631/consignment-inventory-tracker | 2026-11-30 |  |
| C-43 | Whatnot consignment guide: agree in writing on gross vs net split, postage, unsold returns | VENDOR_CLAIM (third-party blog) | https://closo.co/blogs/platform-specific-guides/whatnot-consignments | 2026-11-30 |  |
| C-44 | Sellers would pay for multi-consignor ledgers with clawbacks and traceable statements | HYPOTHESIS (needs interviews) | n/a | 2026-11-30 |  |
| P-01 | US commission 8% (standard); processing 2.9% of total order value (incl. buyer shipping and taxes) + $0.30 | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/4847069165965-Whatnot-s-Selling-and-Processing-Fees | 2026-11-30 | n.d. |
| P-02 | Tiered commission by 4-week sales from 21 Sep 2026; 8% under $15k; top public tier 6.5% sports/TCG, 5% other collectibles, 4.5% fashion, 4% other; coins 4%→3.5%; custom as low as 3% | VERIFIED_FACT (press) | https://www.valueaddedresource.net/whatnot-cuts-fees-high-volume-sellers/ | 2026-11-30 | 2026-09-17 |
| P-03 | Black Friday 2026: 0% commission 27 Nov (all), 28 Nov (eligible smaller sellers), 50% off 29–30 Nov | VERIFIED_FACT (press) | https://www.valueaddedresource.net/ebay-whatnot-black-friday-2026/ | 2026-11-30 | 2026-11-18 |
| P-04 | $1,500 per-order commission waiver: sources conflict on whether sports cards/breaks are included | VENDOR_CLAIM (conflict) | https://breakdesk.org/blog/whatnot-fees | 2026-11-30 | n.d. |
| P-05 | Sales tax on Whatnot fees in some states from 2 Dec 2024 (commission: DC, HI, NM, WV) | VERIFIED_FACT (press and help snippet) | https://valueaddedresource.net/whatnot-tax-commission-payment-fees | 2026-11-30 | 2024 |
| P-06 | Seller Analytics are estimates; Statements, Ledger and 1099 are the source of truth | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/25660406868109-Seller-Statements | 2026-11-30 | n.d. |
| P-07 | Ledger: adjustments include "refund billbacks", shipping adjustments, boost charges; cancelled orders not in Ledger; CSV export | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/44413003987981-Ledger-Transactions-Page-in-Seller-Hub | 2026-11-30 | n.d. |
| P-08 | Weekly Orders Report: completed orders; commission, processing, seller-paid shipping; excludes referral bonuses and promo spend | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/36772664621837-Seller-Weekly-Orders-Report | 2026-11-30 | n.d. |
| P-09 | Giveaways: $0 order value so no commission or processing; seller pays shipping | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/articles/4847069165965 | 2026-11-30 | n.d. |
| P-10 | Seller pays shipping on giveaways; with giveaways and shipping, eBay came out ahead "so far" | USER_REPORT | https://forums.collectors.com/discussion/1099799/buying-selling-on-whatnot-helpful-hints | 2026-11-30 | 2024-01-21 |
| P-11 | Cheap giveaways bring about 100 followers per show but few buyers; entrants leave after entering | USER_REPORT | same thread as P-10 | 2026-11-30 | 2024-02-05/07 |
| P-12 | Each lot billed separately with its own transaction fee; seller asks for combined billing | USER_REPORT | same thread as P-10 | 2026-11-30 | 2025-02-09 |
| P-13 | 49 coin lots grossed $383, netted $335 after fees; Whatnot tends toward wholesale pricing | USER_REPORT | same thread as P-10 | 2026-11-30 | 2024-02-07 |
| P-14 | About 8 seller reviews Jul–Nov 2026 calling fees too high or unclear (one snapshot, unverified reviews) | USER_REPORT | https://www.trustpilot.com/review/whatnot.com | 2026-11-30 | 2026-07 to 2026-11 |
| P-15 | Sellers describe net earnings as "modest or even below minimum wage"; 1 in 8 sellers full-time; 23 h/week | VENDOR_CLAIM (Whatnot report via press) | https://www.valueaddedresource.net/whatnot-2026-live-selling-report/ | 2026-11-30 | 2026-01-30 |
| P-16 | About $8B live GMV in 2025; Series G $545M at $20B valuation | VENDOR_CLAIM (company-reported) | https://www.valueaddedresource.net/whatnot-20-billion-valuation/ | 2026-11-30 | 2026-08 |
| P-17 | Co-hosted show: host receives all earnings; split distributed by host after payout | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/15895925382413 | 2026-11-30 | n.d. |
| P-18 | US earnings process after carrier-confirmed delivery (about 4 h); Early Payout at label for eligible sellers | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/en-us/articles/360061604191-Receiving-Payments-as-a-Seller | 2026-11-30 | n.d. |
| P-19 | Splits: 80/20 modern slabs, 70/30 vintage or first-timers, 50/50 bulk; range 60/40–80/20 | VENDOR_CLAIM | https://www.sportscardnetwork.ai/guides/consignment-for-card-dealers | 2026-11-30 | 2026 |
| P-20 | Fees-before-split called "industry standard" vs "both are valid, write it down" | VENDOR_CLAIM (conflict) | https://backstagelive.app/consignor/guide/consignment-splits-explained/ | 2026-11-30 | n.d. |
| P-21 | One seller's consignment intake form: consignor gets 86% of proceeds after Whatnot fees | USER_REPORT (snippet) | https://tally.so/r/RGZbOv | 2026-11-30 | n.d. |
| P-22 | Whatnot Show Report and weekly report don't identify consignors; spreadsheets re-keyed after each show | VENDOR_CLAIM | https://backstagelive.app/consignor/guide/best-whatnot-consignment-tracking-tool/ | 2026-11-30 | n.d. |
| P-23 | Backstage pricing: Lite $14, Plus $24, Pro $34/mo (Pro = consignment contracts, splits, payouts, consignor portal); founding price to 1 Dec; 7-day trial | VERIFIED_FACT (price) / VENDOR_CLAIM (features) | https://backstagelive.app/pricing | 2026-11-30 | accessed 2026-11-30 |
| P-24 | Pains named: manual entry, consignor status messages, fee-rule disputes ($2.90 on a $40 item) | VENDOR_CLAIM | https://backstagelive.app/consignor/guide/best-whatnot-consignment-tracking-tool/ | 2026-11-30 | n.d. |
| P-25 | Consignor payout methods (Venmo, Zelle, Cash App, PayPal, cash); schedules; Venmo-only records invite disputes | VENDOR_CLAIM | https://backstagelive.app/consignor/guide/how-consignors-get-paid-on-whatnot/ | 2026-11-30 | n.d. |
| P-26 | Possible 1099-NEC for consignor payouts "above $600" (outdated threshold) | VENDOR_CLAIM | https://www.sportscardnetwork.ai/guides/consignment-for-card-dealers | 2026-11-30 | 2026 |
| P-27 | 1099-K federal threshold reverted to $20,000 and more than 200 transactions (OBBBA); states may be lower | VERIFIED_FACT | https://irs.gov/newsroom/irs-issues-faqs-on-form-1099-k-threshold-under-the-one-big-beautiful-bill-dollar-limit-reverts-to-20000 | 2026-11-30 | 2025-10-23 |
| P-28 | 1099-NEC/MISC threshold $2,000 for payments on or after 1 Jan 2026 | VERIFIED_FACT (secondary) | https://www.cpapracticeadvisor.com/2026/02/18/2026-tax-filing-and-form-1099-k-know-the-new-rules-this-tax-season/178331/ | 2026-11-30 | 2026-02-18 |
| P-29 | Whatnot 1099-K = gross incl. shipping, excl. facilitator sales tax; reporting net deposits risks IRS notices | VENDOR_CLAIM (CPA) | https://www.monacocpa.cpa/post/whatnot-seller-taxes-collectibles-1099k | 2026-11-30 | n.d. |
| P-30 | Breaks: box cost as COGS against total spot revenue; no IRS guidance mentions breaks | VENDOR_CLAIM (CPA) | https://www.monacocpa.cpa/post/sports-card-box-breaks-tax-guide | 2026-11-30 | n.d. |
| P-31 | Mistakes: fees deducted twice from net, grading fees missing from basis, refunds across tax years | VENDOR_CLAIM | https://beancount.io/blog/2026/11/10/whatnot-live-auction-seller-bookkeeping-1099k-gross-grading-fee-basis-guide | 2026-11-30 | 2026-11-10 |
| P-32 | BreakDesk: per-break P&L for breakers (waitlist); about 11% fees on a typical break | VENDOR_CLAIM | https://breakdesk.org/blog/whatnot-fees | 2026-11-30 | n.d. |
| P-33 | BreakLedger live: "Know exactly where you stand on every break" | VERIFIED_FACT (site exists) | https://breakledger.com/ | 2026-11-30 | accessed 2026-11-30 |
| P-34 | "Whatnot Seller Tools" Chrome extension (break cost vs revenue): 10 users, v1.0.0, 18 Jun 2026 | VERIFIED_FACT | https://chromewebstore.google.com/detail/enfpmambloafokmgcamlckldoajcojbn | 2026-11-30 | 2026-06-18 |
| P-35 | AfterShows: upload weekly Whatnot CSVs and costs to get profit per show/item/buyer and a Schedule C export | VENDOR_CLAIM | https://huntscreens.com/zh/products/aftershows | 2026-11-30 | n.d. |
| P-36 | Etsy sells a Whatnot trading-card sales tracker and many consignment tracker sheets | VERIFIED_FACT (listings exist) | https://www.etsy.com/listing/4409635961/whatnot-trading-card-sales-tracker-for | 2026-11-30 | accessed 2026-11-30 |
| P-37 | 15 arbitration claims (Mar 2026) allege breaks are illegal lotteries; Whatnot denies | VERIFIED_FACT (press) | https://sportscollectorsdigest.com/whatnot-lawsuit-could-mean-big-trouble-for-breakers-help-protect-collectors | 2026-11-30 | 2026-03-18 |
| P-38 | Native Breaks feature (beta): PYT or random, spot lists, must run on a computer | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/articles/26596362677389 | 2026-11-30 | n.d. |
| P-39 | YouTube titles: "Whatnot Fees Explained! How Much Do You Actually Make?", "The Truth About Whatnot Giveaways No One Tells You....", "Whatnot Giveaways for Sellers: Who Pays…", "$1 Starts Are Killing Your Whatnot Sales", "Understanding Your Whatnot 1099" | VERIFIED_FACT (titles) | https://www.youtube.com/watch?v=je7oKFDQwYU ; https://www.youtube.com/watch?v=f9RKvenVuCs ; https://www.youtube.com/watch?v=DzWar_bCq0M ; https://www.youtube.com/watch?v=L9YjmwoVnNQ ; https://www.youtube.com/watch?v=3hKuQpn0O5g | 2026-11-30 | n.d. |
| P-40 | Pallet seller targets 2x; about $500–600 profit on a $1,000 pallet after fees and time | USER_REPORT (quoted in vendor blog; weak) | https://bstock.com/blog/guide-to-live-selling-on-whatnot | 2026-11-30 | n.d. |
| P-41 | Pokémon seller, year one: more than 1,500 cards, more than $4,500 after fees, about $20/h (affiliate links disclosed) | USER_REPORT | https://palletpickscards.com/post/is-whatnot-worth-it-selling-pokemon-cards | 2026-11-30 | 2026-07-07 |
| P-42 | $25 item on a 60% gross split goes negative after postage (illustrative) | ESTIMATE (vendor math) | https://closo.co/blogs/platform-specific-guides/whatnot-consignments | 2026-11-30 | n.d. (now 410) |
| P-43 | r/whatnotapp about 79K members (directory figure) | ESTIMATE | https://thehiveindex.com/communities/r-whatnotapp/ | 2026-11-30 | n.d. |
| P-44 | Past cost-of-shipping giveaways "required a ton of logistics" | USER_REPORT | https://blog.lon.tv/2022/07/20/my-cost-of-shipping-giveaways-to-return-on-whatnot/ | 2026-11-30 | 2022-07-20 |
| P-45 | "Sellers are not responsible for chargebacks" | VERIFIED_FACT (snippet) | https://help.whatnot.com/hc/articles/360061195412 | 2026-11-30 | n.d. |
| P-46 | Coin and bullion sellers "averaging over $1,000 per hour live" | VENDOR_CLAIM (Whatnot report via press) | https://www.valueaddedresource.net/whatnot-2026-live-selling-report/ | 2026-11-30 | 2026-01-30 |

## Note: name-check.md (no evidence IDs)
Its key findings are VERIFIED_FACT: LiveSplit is an established MIT-licensed speedrun timer (livesplit.org; GitHub about 1.9k stars,
825 forks), used as an OBS/Streamlabs overlay, and it dominates search results. Confusion with it is an ESTIMATE, common-law rights
are a HYPOTHESIS, and no USPTO search was run (GAP). "ShowSplit" has the lowest visible conflict, but showsplit.com is registered.
The file is preliminary and is not legal clearance.
