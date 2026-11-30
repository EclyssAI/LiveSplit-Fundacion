# Market intelligence: LiveSplit (working name)

Synthesis of `whatnot-platform-facts.md`, `competitor-matrix.md`, `customer-pain-points.md` and `name-check.md` (2026-11-30).
It contains no new research. Tags: VERIFIED_FACT, USER_REPORT, VENDOR_CLAIM, ESTIMATE, HYPOTHESIS. Each source row, with its URL, is in `evidence-register.md`.
"(snippet)" means official Whatnot text seen only through the search index (the page itself returned 403).

## 1. Executive summary
1. **"Whatnot CSV → profit" is table stakes.** At least 7 indie tools import the Weekly Orders Report and compute show P&L. Paid
   tiers cluster at $19–$39/mo (SellDeck lower at $8.99–$24.99), and free tiers are universal (VERIFIED_FACT prices: C-01, C-06, C-13, C-15; VENDOR_CLAIM: C-10).
   A $9.99 price sits at the bottom of that range, and price alone will not win (ESTIMATE).
2. **Consignment is the least-served job.** Whatnot has no consignor field, and co-host splits happen off-platform after payout
   (VERIFIED_FACT (snippet): P-17; VENDOR_CLAIM: P-22, C-09). The incumbents each leave a gap:
   - Backstage gates consignment behind Pro ($34 founding / $49 regular), needs live capture and a card for the trial (VERIFIED_FACT: C-07; VENDOR_CLAIM: C-08).
   - whatROI's free statement tool covers one consignor per statement and saves to that browser only (VERIFIED_FACT: C-03).
   - ConsignR starts at $99/mo (VERIFIED_FACT: C-26).
3. **Fee math is the strongest-evidenced pain, but it is not sellable on its own.** Rules changed 4+ times in 2026, and more than 10 free calculators exist (VERIFIED_FACT (press): P-02, P-03; USER_REPORT: P-14; ESTIMATE in customer file §1.1).
4. **Demand evidence is thin for everyone, including us.** Extension installs run from 4 to 861 users, and all testimonials are vendor claims (VERIFIED_FACT: C-02, C-11, C-20, C-22). Willingness to pay for multi-consignor ledgers is untested (HYPOTHESIS: C-44).
5. **Data access:** CSV upload by the seller is the safe path. The ToS ban scraping and automated use (VERIFIED_FACT: W-34). Whatnot tells sellers not to share personal API tokens (VERIFIED_FACT: W-33). The official Seller API documents no payout or ledger data (VERIFIED_FACT: W-29).

## 2. How sellers compute profit today
- **Native numbers are not profit.** Seller Analytics are "estimates" and not for tax use (VERIFIED_FACT (snippet): P-06, C-35). Seller Hub earnings subtract commission, processing and seller-paid shipping, but not COGS, supplies, giveaway labels or grading (VERIFIED_FACT (snippet): P-08). COST_OF_GOODS is filled only if it was entered at listing (VERIFIED_FACT (snippet): W-11, C-36).
- **Workarounds:**
  - free fee calculators and the per-order receipt;
  - the Weekly Orders CSV pasted into Google Sheets or a paid Etsy template (~$1.50–$47) (ESTIMATE: C-41; VERIFIED_FACT listings exist: P-36);
  - CPA year-end clean-up (VENDOR_CLAIM: P-29, P-31);
  - paid tools (whatROI, BreakCount, Aftershows, SellDeck).
- **Seller reports:**
  - 49 coin lots grossed $383 and netted $335 (USER_REPORT: P-13).
  - Counting giveaways and shipping, eBay came out ahead (USER_REPORT: P-10).
  - About $20/h for a year-one Pokémon seller (USER_REPORT: P-41).
  - Net is "modest or even below minimum wage" (VENDOR_CLAIM, Whatnot report via press: P-15).
- **Common errors:**
  - using a flat "8% + 2.9% + $0.30" after tiering began (VERIFIED_FACT (snippet/press): P-01, P-02);
  - deducting fees twice, reporting net deposits instead of the gross 1099-K, refunds that cross tax years (VENDOR_CLAIM: P-29, P-31).
- **Giveaway cost per show is not tracked.** It is not in Whatnot's reports (ESTIMATE from P-08; rule VERIFIED_FACT (snippet): P-09).

## 3. Consignment practices
| Topic | Finding | Tag / IDs |
|---|---|---|
| Split notation and range | Consignor's share comes first. 80/20 for modern slabs, 70/30 for vintage or first-timers, 50/50 for bulk; overall 60/40–80/20 | VENDOR_CLAIM: P-19 |
| Gross vs net | No standard. "Fees before split" is called industry standard by one vendor; another says either is fine if written down. This is the main dispute source | VENDOR_CLAIM: P-20; ESTIMATE (customer file §2) |
| Public seller term | 86% to the consignor "after Whatnot fees" | USER_REPORT (snippet): P-21 |
| Written terms | Agree in writing on fee basis, postage, unsold returns | VENDOR_CLAIM: C-43 |
| Ownership tracking | No consignor field in any export. Sellers tag at intake or in sheets, or use "(Name)" in titles (Backstage) | VENDOR_CLAIM: P-22, C-08 |
| Payout timing | Per show, weekly, monthly, or "after Whatnot releases funds". Paying per show can mean paying out before funds arrive | VENDOR_CLAIM: P-25; seller funds after delivery: VERIFIED_FACT (snippet): P-18, W-25 |
| Payout method | Venmo, Zelle, Cash App, PayPal, cash. A Venmo-only record invites disputes | VENDOR_CLAIM: P-25 |
| Disputes | Unwritten fee basis, shipping and supplies, returns after payout, unsold items. The fee rule moves a $40 payout by $2.90 | VENDOR_CLAIM: P-24 |
| Low-price risk | A $25 item on a 60% gross split goes negative after postage | ESTIMATE: P-42 |
| Refund after payout | No documented practice anywhere | Gap noted at P-25; HYPOTHESIS: C-44 |
| Tax | Whether consignor payouts trigger 1099-NEC at $2,000 (2026+) is unclear; a vendor still cites $600 | VERIFIED_FACT (secondary): P-28; VENDOR_CLAIM: P-26; ask a CPA |

## 4. Fees, refunds and cancellations: accounting facts
- **Formula** (ESTIMATE synthesis of W-01..W-03, W-11):
  - commission = rate × post-coupon price, excluding shipping and tax;
  - processing = 2.9% × total buyer-paid (including shipping and tax) + $0.30;
  - tax on fees applies in some geographies (VERIFIED_FACT (snippet): W-11, P-05).
- **Tiers** depend on 4-week sales from 2026-09-21: Standard 8% (Coins 4%) down to 6.5% Sports/TCG at $500k+ (tier table VENDOR_CLAIM: W-05; dates VERIFIED_FACT (snippet) + press: W-04).
- **Promotions** cut commission only; processing still applies (VERIFIED_FACT (snippet): W-08). Black Friday 2026 was 0% / 50% off (VENDOR_CLAIM (press): W-07).
- **Weekly Orders Report:**
  - covers completed orders and tips only; payouts, promo or boost spend, and pending or cancelled orders are excluded (VERIFIED_FACT (snippet): W-10, P-08);
  - a refund is a second row with the same ORDER_ID, sometimes in a later week (VERIFIED_FACT (snippet) / VENDOR_CLAIM: W-12);
  - summing TRANSACTION_AMOUNT by Order ID gives the net effect (VERIFIED_FACT (snippet) + USER_REPORT: W-13).
- **Refunds:**
  - a full refund without return claws back the payout, buyer shipping **and the processing fee**;
  - a partial refund deducts only the partial amount;
  - an escalated case lost by the seller also deducts commission (VERIFIED_FACT (snippet): W-22).
- **Cancellation:** the fee is the greater of $3 or 3% of the order total, and the first one is waived (VERIFIED_FACT (snippet): W-20). Cancelled orders are not in the Ledger (VERIFIED_FACT (snippet): P-07). Whether commission or processing is returned is **not stated** (VENDOR_CLAIM: W-21).
- **Chargebacks:** the ToS lets Whatnot withhold settlement or charge for breach-caused chargebacks (VERIFIED_FACT: W-28). A help snippet says sellers are "not responsible" (VERIFIED_FACT (snippet): P-45). These conflict; treat the rule as conditional.
- **Outside the weekly CSV:**
  - Boost/Promote spend is in the Ledger and Statements (W-16);
  - carrier adjustments land 2–3 weeks later (VENDOR_CLAIM: W-15);
  - $4.36 signature confirmation applies to orders of $500+ (VERIFIED_FACT (snippet): W-24);
  - Ledger exports are capped at 31 days (W-14, C-38).
- **Timing:** weeks run Monday–Sunday UTC and one show can split across two reports (VENDOR_CLAIM: C-09). Payouts are manual, and balances can go negative (VERIFIED_FACT (snippet): W-26).

## 5. Manual tasks that remain (customer file §1.8; mostly VENDOR_CLAIM: P-22, P-24, P-25; USER_REPORT on cataloging)
1. Download the weekly CSV and the Ledger in 31-day windows (W-14). Stitch shows split across UTC weeks (C-09).
2. Re-key sales into a sheet, then match each item to its consignor after the show (P-22).
3. Compute each consignor's split under unwritten fee rules (P-24), then pay out by Venmo or Zelle with no statement (P-25).
4. Answer consignors' "did my card sell?" messages (P-24).
5. Handle a refund that arrives after the consignor was paid. No tool documents this (gap at P-25).
6. Track giveaway shipping, boosts and carrier adjustments that the weekly CSV omits (W-10, W-15, W-16).
7. Work out the current commission tier and check that the fees charged match it (C-40; paid at whatROI: C-01).
8. Prepare year-end gross vs net figures for the 1099-K (P-29, P-31).

## 6. What is free vs what justifies paying
- **Free today (VERIFIED_FACT unless noted):**
  - Whatnot's own exports and analytics (C-35..C-39);
  - whatROI Free: 4 shows/mo, plus a free single-consignor statement and a local report analyzer (C-01, C-03, C-04);
  - BreakCount Hobby: 30 days, no exports (C-06); SellDeck Free (C-13); Aftershows: 2 uploads (VENDOR_CLAIM: C-10);
  - Wave Starter (C-34);
  - dozens of fee calculators, so **a calculator has zero standalone value** (ESTIMATE, competitor file §4).
- **Observed paywalls:**
  - history beyond 30 days or a few shows, exports, tax packs, trends and weekly digests (ESTIMATE pattern from C-01, C-06, C-10, C-13);
  - fee verification at the seller's real tier (C-01);
  - refunds and billbacks (whatROI Pro, C-01);
  - consignment, sold at the top tier or at store-software prices of $99–$379/mo (C-07, C-26, C-28, C-29).
- **Inference:** the recurring Monday import is the habit that sustains subscriptions (ESTIMATE). Consignor statements are recurring, external-facing and trust-sensitive, which is the best-justified paid use (HYPOTHESIS, competitor file §5).

## 7. Competitors: most criticised / most praised
No G2, Capterra, Etsy or Reddit reviews could be read. Almost all of the "criticism" below is limitations we observed, not user complaints.
| | Item | Tag / IDs |
|---|---|---|
| Criticised (user voice) | Whatnot fees "too high or unclear": about 8 Trustpilot reviews, Jul–Nov 2026 | USER_REPORT: P-14 |
| | Each lot billed with its own transaction fee; seller asks for combined billing | USER_REPORT: P-12 |
| | ConsignR: one 1-star review about a hostile intro call | USER_REPORT: C-27 |
| Limitations (observed) | Backstage: consignment only at Pro ($49 regular), card required for the trial, "no refunds", must run during the show | VERIFIED_FACT: C-07; VENDOR_CLAIM: C-08 |
| | whatROI: Pro $39/mo, the top of the $19–$39 P&L-tool cluster; statements are one consignor at a time, stored in the browser | VERIFIED_FACT: C-01, C-03 |
| | BreakCount, Aftershows, SellDeck: no consignment mentioned | VERIFIED_FACT/VENDOR_CLAIM: C-05, C-10, C-13 |
| | Store consignment POS (ConsignCloud, SimpleConsign): no Whatnot integration | VERIFIED_FACT: C-28, C-29 |
| Praised | Seller Ledger Shopify app 5.0 from 8 reviews; reviewers praise support | VERIFIED_FACT rating; USER_REPORT praise: C-20 |
| | ConsignR Shopify 4.5 from 8 reviews; whatROI and Backstage extensions 5.0 from 1 rating each | VERIFIED_FACT: C-27, C-02, C-11 |
| | Features marketed as strengths: Backstage's consignor portal hiding the seller's cut; whatROI netting refunds to the original show | VENDOR_CLAIM: C-08; VERIFIED_FACT (tool page): C-04 |
Sample sizes are 1–8 reviews. Nothing here is a reliable praise or criticism signal (ESTIMATE).

## 8. Segments ranked by organic-acquisition potential (HYPOTHESIS, customer file §3, desk signals only)
| # | Segment | Why / organic channel | IDs |
|---|---|---|---|
| 1 | Card/TCG sellers who consign (small card shops, mid-volume sports and Pokémon) | Multi-party money; card YouTube, Discords, card-show circuit, shop owners. Competitors already target them | P-17, P-19, P-02, C-08 |
| 2 | Breakers (sports, Pokémon) | Dense creator community; per-break P&L; 3+ break tools exist; legal risk | P-30, P-32..P-34, P-37 |
| 3 | Coin/bullion | Collectors Universe forum is public and active; lower commission rates | P-10..P-13, P-46 |
| 4 | Liquidation pallet / mystery box | "Can it double?" math; low sophistication | P-40 |
| 5 | Beginners | High reach through fee explainers, but low ability to pay; free top-of-funnel only | P-39 |
| 6 | Vintage/fashion | Weak direct evidence | none |
| 7 | Sneakers | No evidence (gap) | none |
Community size reference: r/whatnotapp has about 79K members (ESTIMATE: P-43). The subreddit itself was not read.

## 9. Why would a seller leave the spreadsheet, or pay for LiveSplit?
**Honest answer.** A seller **without consignors** has little reason to: free calculators, whatROI Free, BreakCount Hobby and a $10 Etsy sheet already cover "what did I keep" (VERIFIED_FACT: C-01, C-06; ESTIMATE: C-41).
A seller **with several consignors** might (HYPOTHESIS: C-44), because:
1. the spreadsheet must be re-keyed and re-matched to consignors after every show (VENDOR_CLAIM: P-22);
2. a split error damages a third-party relationship, and Venmo-only payouts invite disputes (VENDOR_CLAIM: P-24, P-25);
3. refunds arrive as separate rows, sometimes weeks later (VERIFIED_FACT (snippet): W-12). Nobody documents clawing back an already-paid split (gap at P-25);
4. the incumbent solution costs $49/mo and needs a live extension plus a card (VERIFIED_FACT: C-07).

The pitch: **one weekly upload → every consignor's statement, balance and clawback, each traceable to Whatnot Order IDs.**
It has to show the difference on the seller's own CSV (customer file §5). That stays unproven until 8–10 interviews and a real export (customer file §6).

## 10. Differentiators that are NOT "cheaper" (aligned with PROJECT_STATE strategic frame)
1. **Batch multi-consignor statements with running balances.** whatROI does one consignor per statement in the browser (C-03); Backstage needs live tagging (C-08). Seller value: HYPOTHESIS (C-44).
2. **Late-refund clawback.** A refund row in a later file attaches to the original sale and carries a negative balance forward. Mechanics: W-12; no competitor describes it (competitor file §5, HYPOTHESIS).
3. **Traceable, contract-explicit statements.** Every line shows a Whatnot Order ID, and the split basis (gross / after fees / after fees and costs) is printed on the statement. This targets the main dispute source (P-20, P-24, C-43; HYPOTHESIS that consignors value it).
4. **Ties out to the cent.** Totals reconcile to the report's own TRANSACTION_AMOUNT. File fees win over estimates (W-13 USER_REPORT column names; W-11). This differentiates against analytics shown as "estimates" (P-06).
5. **No extension, no account to try, processed in the browser, buyer PII columns dropped.** Most consignment rivals rely on extensions (C-07, C-19, C-12). That sellers prefer this is a HYPOTHESIS.

## 11. Research limitations
- **Reddit blocked** (C-25). There is no direct evidence from r/whatnotapp, r/sportscards, r/pokemontcg or r/coins. YouTube gave titles only (P-39).
- **help.whatnot.com and whatnot.com returned 403.** Every fee, export and refund rule is snippet-level. Wording, tier tables and dates need a browser re-check (whatnot-platform-facts "Access caveat").
- **No real seller CSV.** Headers come from one GitHub PR fixture (USER_REPORT: W-13), and the column count is disputed (34 vs 36). Ledger and Show Report headers are undocumented. The prototype's fixtures are SYNTHETIC (PROJECT_STATE).
- **Vendor claims are not demand proof.** Most consignment-pain detail comes from Backstage's own guides (P-20, P-22, P-24, P-25; C-08, C-09). Many vendors building the same thing shows builder interest, not buyer demand (customer file §0).
- **No interviews, no sizing, no WTP data.** G2, Capterra, Etsy and Indie Hackers returned 403; ConsignNest returned 503 (C-24).
- **Unverified mechanics:** fee return on cancellation or partial refund (W-21); $0.30 per transaction vs per order; bullion category; chargeback fees.
- **Contradictions between files:** the Seller API exists (W-29) despite the customer file saying none was found; chargebacks (W-28 vs P-45); Backstage and ConsignCloud prices. Details are in `evidence-register.md`.
- **Name:** "LiveSplit" is an established speedrun timer that dominates search (VERIFIED_FACT, name-check.md). Keep it as a codename. ShowSplit is the lowest visible conflict; there is no USPTO search and this is not legal clearance.
