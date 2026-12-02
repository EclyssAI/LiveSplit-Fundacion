# ShowSplit: Trending audience segments (which consignment sellers to aim the next 2 videos at)

- **Agent / role:** Marketing Intelligence (ShowSplit mode)
- **Date of research:** 2026-12-02. "Read" dates below are 2026-12-02 unless stated.
- **Question:** Which segments of US Whatnot sellers who sell other people's items on consignment are growing now (late 2025 to Dec 2026)? Which 2 should the next 2 videos target?
- **Builds on (not redone):** `COMMUNITY_MAP.md` (C..), `PAIN_DISCUSSIONS_AND_KEYWORDS.md` (D.., K.., S..), `CREATORS.md` (CR..), `CONTENT_INTELLIGENCE.md` (R..).
- **Labels:**
  - **VF** = verified by reading the page.
  - **SNIPPET** = seen only in a search-result summary.
  - **EST** = my estimate.
  - **HY** = hypothesis.

## Method and counts

- **WebSearch:** 15 queries, all standard mode. Extended mode was not needed.
- **WebFetch:** 12 page reads.
  - 8 returned content.
  - 1 returned 403 (Sports Collectors Daily).
  - 1 was a redirect, which I followed.
  - The other 2 were Elite Fourum thread pages, both read in full.
- **YouTube search pages:** 1 Bash batch fetched 10 public result pages (titles, channels, view counts, relative ages).
- **Product repo:** 2 local greps to check feature fit: `src/core/schema.ts` (split rule), `docs/product/PRODUCT_BRIEF.md` and `docs/marketing/ICP.md`.
- **Public pages only.** No logins, no contact with anyone, no private groups.

### Limits

1. **No Google Trends data.** Trends needs an interactive session and was not attempted, so there are no search-volume numbers.
2. **Reddit and Facebook are still unreadable.** Same as `COMMUNITY_MAP.md`.
3. **Most growth figures are self-reported by Whatnot**, relayed by press. They are not audited.
4. **No source measures how common consignment is in any segment.** "Consignment prevalence" is my estimate (EST), based on how often consignment shows up in public pages.
5. **YouTube counts are snapshots.** View counts and relative ages ("8mo ago") come from search pages on 2026-12-02. They show creator activity, not segment size.

---

## 1. Platform-level signals (apply to every segment)

| # | Signal | Source (URL, date) | Label |
|---|---|---|---|
| P1 | "more than $8 billion in live GMV in 2025". Whatnot "surpassed $3 billion in livestream sales in 2024". | https://valueaddedresource.net/whatnot-20-billion-valuation/ (pub. 2026-08-12, upd. 2026-08-23) | VF |
| P2 | Sellers "generated more sales in the first half of 2026 than they did during all of 2025". Sellers past $1M lifetime sales "more than doubled over the last year". | same | VF |
| P3 | "fashion becoming its largest category by order volume". Added 35+ categories in 2025 and 45 in H1 2026. | same | VF |
| P4 | Sports cards and TCG were the top two best-selling US categories in 2025. | https://www.cllct.com/sports-collectibles/memorabilia/whatnot-doubled-sales-to-more-than-8-billion-in-2025 ; https://www.sportscollectorsdaily.com/whatnot-report-shows-sports-cards-remain-a-core-driver-as-live-commerce-expands-globally/ (403 on fetch) | SNIPPET |
| P5 | Fastest 2025 growth was in lifestyle categories: beauty +791%, electronics +444%, jewelry +259%, women's fashion +223%. | https://www.valueaddedresource.net/whatnot-2026-live-selling-report/ (pub. 2026-01-30, upd. 2026-03-07) | VF |
| P6 | 53% of surveyed sellers make most of their annual sales through live commerce (up from 41%). "1 in 8" sell full time. Sellers average 23 h/week. | same | VF |
| P7 | Volume-based commission since Sept 2026, "as low as 3%". Fee rates now vary by seller and period. | S06, https://www.tubefilter.com/2026/09/17/whatnot-new-commission-rates-lower-three-percent/ | VF (prior research) |
| P8 | Co-hosts: if host and co-host "plan to split earnings, the host can distribute funds once payout is complete". Co-host items must be listed in the host's Shop. | https://help.whatnot.com/hc/en-us/articles/15895925382413 | SNIPPET (Help Center blocks fetch) |
| P9 | "A refund can reverse your payout, and Whatnot may still charge you some or all of the original commission and payment processing fees." | Whatnot Help fee pages, e.g. https://help.whatnot.com/hc/en-us/articles/4847069165965-Whatnot-s-Selling-and-Processing-Fees | SNIPPET |
| P10 | Seller Provided Support (SPS) since 2026-09-01. Refunds can be billed back from the seller balance: "No warning, no permission asked." | D23, https://www.buzzsprout.com/2568480/episodes/19345436-more-bad-changes-coming-sps-episode-92 (2026-06-14) | VF (prior research) |

**Read-across:** The platform is growing fast (VF, but self-reported). By volume, cards and TCG are still the core. By growth rate, fashion, beauty and jewelry are the fastest. Refund and fee rules changed in 2026 (P7, P9, P10). Those changes hit anyone who has already paid a consignor.

---

## 2. Segment evidence

### S-A. Sports card shops and mid-volume singles sellers who take consignment

- **Growth:**
  - "6.4 million sports cards are purchased per month" in the US (VF, https://www.valueaddedresource.net/whatnot-2026-live-selling-report/, 2026-01-30).
  - Sports cards were the #1 US category in 2025 (SNIPPET, P4).
  - "more than 100 million sports cards so far in 2026" (SNIPPET, search summary of Value Added Resource coverage. Not found on the page I fetched.)
  - Seller Academy profiles card shops moving to Whatnot. One Chicago-area shop opened in 2010 and joined in July 2025. Wheelhousecards went from a local card shop to live breaking. (SNIPPET: https://selleracademy.whatnot.com/baselinecards-seller-spotlight ; https://selleracademy.whatnot.com/wheelhousecards-seller-spotlight)
- **Creator activity:** steady on YouTube (VF search page, 2026-12-02).
  - "I Spent $500 on Sports Cards to Flip on Whatnot... Did I Make My Money Back?" (Hyde): 9,753 views, 2 weeks ago.
  - "I Bought 141 Sports Cards on eBay… Can I Flip Them…" (Hyde): 10,814 views, 2 months ago.
  - "Which Sports Cards to Send Where (COMC vs DCSportsCards87 vs WhatNot…)": 1,071 views, 11 months ago.
  - Sports card tax and seller creators CR01 to CR04 are already mapped in `CREATORS.md`.
- **How consignment works:**
  - Sellers "either run their own inventory (most common) or do consignment — selling other collectors' cards on stream for a cut, typically 15–25%" (VF, https://www.cardpulse.club/blog/how-whatnot-works-trading-cards-2026, upd. 2026-07-15).
  - One tiered agreement pays the consignor 85% of net at $1,000–$2,499.99 and 90% at $2,500+ (SNIPPET, S02).
  - A "Whatnot Singles Consignment" service advertises "tiered commission" (SNIPPET, S10).
  - Collectors report Whatnot offers with a "payout between 30% - 70%" (SNIPPET, D11).
  - Splits vary widely, but the structure is the same: the commission is taken from what is left after Whatnot fees, often in tiers.
- **Pain:**
  - Refunds after the consignor was paid (D15, D16, D17, plus SPS, P10).
  - Gross vs net confusion (D05, D22).
  - Labor (D03, D06).
  - Shops mix their own stock with consigned stock (HY).
- **Feature fit (checked in repo):**
  - The split rule has a base of `gross`, `after_fees` or `after_fees_and_costs`, with dated rule versions (`src/core/schema.ts`). That answers the gross-vs-net question directly.
  - Late refunds carry forward to the next statement, using the original sale's split rule (`src/core/export.ts`).
  - Order ID on every line.
  - NOT FINAL while an item's cost is unknown. This fits shops that mix their own and consigned stock.
  - Weekly statements.
- **Vocabulary:** consignor, consignment, "after Whatnot fees", net proceeds, tiered commission, payout, singles, comps, $1 starts, slabs/raw, LCS (K02, K05, K07, K10, K28).

### S-B. TCG singles sellers who consign (Pokémon first, then One Piece, Riftbound, Lorcana, MTG)

- **Growth (mixed):**
  - Pokémon order volume and buyer counts on Whatnot "more than doubled year over year" (SNIPPET, search summary attributing Value Added Resource. Not confirmed on the page I fetched.)
  - TCGplayer Q3 2026, by marketplace GMV rank (VF, https://seller.tcgplayer.com/blog/best-selling-trading-card-games-q3-2026, 2026-10-14):
    - MTG #1, Pokémon #2.
    - One Piece #3, "for the fourth quarter in a row".
    - Riftbound up to #5 ("especially strong quarter").
    - Lorcana down to #6.
  - **Counter-signal:** "the general market around Modern Pokémon has cooled since June" (VF, same page).
  - PSA grading hit its biggest month ever in June 2026 at 2.5M cards, and Pokémon is the most-graded card type (SNIPPET, GemRate via search summary).
- **Creator activity:** the largest of any segment (VF YouTube search, 2026-12-02).
  - "I Tested Whatnot's Pokémon Cards" (Mystic Rips): 119,611 views, 8 months ago.
  - "I Spent 7 Days On WhatNot..." (LuckyJ): 380,111 views, 4 months ago.
  - "The Pokemon Card Grading 'Scam' On Whatnot..." (LuckyJ): 112,441 views, 1 month ago.
  - "The Grim Reality of Selling Pokemon Cards on Whatnot" (Hustler's Math): 27,295 views, 2 months ago.
  - One Piece is active too. "The One Piece TCG Market Is Sending Mixed Signals... (Dec.1st, 2026)" (Treasure Theory): 6,802 views, 19 hours old. Live "One Piece singles" streams 3 days old.
  - Most of these channels speak to buyers and sellers. Consignment-specific TCG content is rare: one result in 12, "Viewer Collection, Consignment Sales…", 414 views, 1 year ago.
- **How consignment works (one documented operator, CatsPawTV, VF, https://catspawtv.com/pages/consign, read 2026-12-02):**
  - Accepts raw modern Pokémon singles "EX rarity or better", raw vintage and graded slabs.
  - **Tiered fee:** 20% ($0.01–$9.99), 14% ($10–$50), 10% ($50.01+), "plus $0.25 per auction". The fee applies after Whatnot fees are deducted.
  - Payout "one week after it is sold on stream". The consignor receives a "payout statement".
  - Intake form: "prices are determined by live auction demand on Whatnot, thus no price is guaranteed" (VF, https://tally.so/r/RGZbOv).
  - **Caveat:** payout is by e-transfer and the store shows CAD, so this operator is likely Canadian (HY). It shows the model, not the US market.
- **Pain:**
  - Consignor trust: buyers can't tell owned stock from consigned stock (D09). Consignors doubt the outcome (D10).
  - Many low-value lots, each with fee math (D12, D13, HY).
- **Feature fit:** good for per-line statements with Order IDs and a printed split rule.
  - **Limit:** one rule = one % on one base. There are **no price-tiered splits and no per-auction flat fee** (`src/core/schema.ts`: `consignorBps` + `base` only). A shop using CatsPawTV-style tiers could not reproduce its terms today.
- **Vocabulary:** singles, raw, slabs, "EX or better", "sold on stream", $1 starts, rip and ship, "after Whatnot fees", payout statement, consign.

### S-C. Whatnot co-host / partner splits

- **Growth:** weak evidence. There are fresh how-to videos, but they have tiny audiences (VF YouTube, 2026-12-02):
  - "How To Co Host Someone Else's Live Show On Whatnot": 9 views, 2 days old.
  - "How To Add A Co Host On Whatnot": 6 views, 2 days old.
  - No adoption data was found.
- **Mechanics:** the host receives the money and splits it after payout. The co-host's items sit in the host's Shop (SNIPPET, P8). One help snippet says co-hosts can "receive earnings and payouts directly", which conflicts with the rest. Check before claiming anything.
- **Fit:** the same engine works (co-host = consignor). `docs/marketing/ICP.md` §1.5 already lists this as a secondary audience, with an "often occasional" renewal risk.
- **Vocabulary:** co-host, split, payout, "off the top", "after fees" (ICP.md).

### S-D. Coins and bullion

- **Growth:**
  - "quiet giant", sellers averaging "over $1,000 per hour live" (VF, https://www.valueaddedresource.net/whatnot-2026-live-selling-report/).
  - Gold, silver and platinum search traffic each "more than double[d] this year", and "Ancient coins also enjoyed a glow-up in 2025" (VF, https://www.tubefilter.com/2025/12/09/whatnot-2026-live-shopping-trends-predictions/, 2025-12-09).
  - "The 'What Not' craze" thread on the CU coin forum, June 2026 (VF, D06).
- **Consignment:**
  - "My Biggest WN Collection Consignment Yet" (Treasure Town): 1,711 views, 3 years ago (VF YouTube).
  - Little current Whatnot-specific evidence.
  - Bullion has its own tax rules per the Whatnot Help Center (SNIPPET, https://help.whatnot.com/hc/en-us/articles/21765342102029-Coins-and-Money-Best-Practices).
- **Fit:** medium. Splits work, but coins are outside the current ICP. Buyer-side skepticism is also visible: "Is Whatnot Gambling Auctions Bad For Coin Collectors?", 19,286 views, 2 months ago (VF).

### S-E. Breakers using others' product / partner breaks

- **Growth:** breaks are core to sports cards on Whatnot. But there are legal headwinds:
  - "15 arbitration claims" targeting randomized breaks, March 2026 (SNIPPET, https://www.si.com/collectibles/whatnot-faces-legal-challenges-over-breaking-practices).
  - "Whatnot LAWSUIT for Unlawful Gambling via Breaks & Repacks", 4,991 views, 8 months ago (VF YouTube).
- **Consignment:** rare. Breakers usually own the boxes (HY). One podcast episode is titled "Whatnot Consignment, 1,400 Topps Gold Listings…" (Wiffle Breakers), 58 views, 3 months ago (VF).
- **Fit:** partial. Break spot revenue doesn't map to one item owner. "Unknown cost" fits box cost. `PRODUCT_BRIEF.md` lists breakers as "later".

### S-F. Vintage clothing / thrift consignors

- **Growth:** strongest of any segment. Fashion is the largest category by order volume, and women's fashion grew 223% (VF, P3, P5).
- **Consignment on Whatnot:** little evidence. YouTube results are mostly self-sourced thrifting (VF): "Thrifting Vintage To Resell On Whatnot" (Brady Wentz), 7,781 views, 3 weeks ago. The only "consignment" hit was a Toronto store vlog.
- **Fit and reach:** the engine works, but voice, ICP and creators are all card-based. `PRODUCT_BRIEF.md` lists "vintage/clothing consigners later".

### S-G. Comics

- **Activity:** "Making $6,500 in 24 Hours Selling Comic Books on Whatnot" (The Comics Den): 19,644 views, 1 month ago (VF view count; the $ figure is self-reported). Black Friday 2026 retailer stream, 12 hours old (VF).
- **Consignment:** no Whatnot-specific evidence found.

### S-H. Estate / "selling for family"

- **Demand:** steady. Mainstream guides cover selling inherited card collections and recommend consignment for the top cards (SNIPPET):
  - https://www.si.com/collectibles/news/whats-the-best-way-to-sell-your-sports-card-collection
  - https://www.aarp.org/money/personal-finance/get-cash-for-your-collectibles.html
- **Role:** these people are mostly **consignors** or one-off sellers, not recurring operators. Weak fit for a monthly tool. Better used as a story inside S-A ("a customer's dad's collection").

### S-I. Funko / toys

- Whatnot predicts a return to "classic toys like Furbies and Beanie Babies" in 2026, with no numbers (VF, Tubefilter 2025-12-09).
- No consignment evidence found.

### S-J. Sneakers / streetwear

- Sneakers were an early Whatnot category. There is a UK sneaker push from 2024 (SNIPPET, https://hypebeast.com/2024/8/whatnot-uk-preloved-sneaker-kish-kash-livestream-sale-info). StockX Live launched as a competitor (SNIPPET).
- The YouTube search "whatnot consignment sneakers" returned **zero** video results (VF).
- No 2026 US growth data found.

---

## 3. Ranked table

**Scoring:**
- Each factor is scored 1–5 (EST). Score = Growth × Consignment prevalence × Feature fit × Reachability (max 625).
- **Growth:** Whatnot or market data plus creator activity, 2025–2026.
- **Prevalence:** how often consignment on Whatnot appears for this segment.
- **Fit:** how well ShowSplit's current features work for them, as checked in the repo.
- **Reach:** whether we already have mapped communities and creators, and whether the voice matches.

| Rank | Segment | Growth | Prevalence | Fit | Reach | Score | Reasoning (evidence IDs above) |
|---|---|---|---|---|---|---|---|
| 1 | **S-A Sports card shops / singles sellers taking consignment** | 4 | 5 | 5 | 4 | **400** | #1 US category; 6.4M cards/month (VF). Most documented consignment on Whatnot (cardpulse VF, D11, S02, S10). Gross/net base selector, late refunds and NOT FINAL all fit. Blowout, Net54, CU and creators CR01–CR04 already mapped. Growth is 4, not 5, because the fastest growth is elsewhere (P5). |
| 2 | **S-B TCG singles consignment (Pokémon → One Piece / Riftbound)** | 4 | 4 | 4 | 4 | **256** | Pokémon doubled on Whatnot (SNIPPET). One Piece is steady at #3 and Riftbound is rising (VF). But modern Pokémon "cooled since June" (VF). Biggest creator audience (VF). Consignment model documented (CatsPawTV VF, likely Canadian). Fit is 4 because tiered fees and per-auction fees aren't supported. |
| 3 | S-D Coins & bullion | 4 | 3 | 3 | 3 | 108 | Strong growth signals (VF), but current Whatnot consignment evidence is thin, it's outside the ICP, and bullion tax adds nuance. |
| 4 | S-C Co-host / partner splits | 2 | 4 | 4 | 3 | 96 | Split is built into co-hosting (SNIPPET), but there's no adoption data, renewal is occasional (ICP.md), and the help-page rules conflict. Better as an angle than as a segment. |
| 5 | S-E Breakers with others' product | 3 | 2 | 3 | 4 | 72 | Big activity, but breakers mostly own the boxes. Legal headwinds (SNIPPET). Spot revenue ≠ item owner. |
| 6 | S-F Vintage / thrift consignors | 5 | 2 | 3 | 2 | 60 | Fastest-growing area (VF), but little Whatnot consignment evidence, and our voice and creators are card-based. |
| 7 | S-G Comics | 3 | 2 | 4 | 2 | 48 | Active creators (VF), no consignment evidence. |
| 8 | S-H Estate / selling for family | 2 | 4 | 2 | 2 | 32 | Mostly consignors and one-off sellers. Use as a story inside S-A. |
| 9 | S-I Funko / toys | 2 | 1 | 3 | 2 | 12 | Nostalgia prediction only. |
| 9 | S-J Sneakers / streetwear | 2 | 1 | 3 | 2 | 12 | Zero consignment results. No US 2026 data. |

**Sensitivity:** if the 0–5 scores move by ±1 on any single factor, S-A and S-B still stay above S-D and S-C. The gap between #2 (256) and #3 (108) is large.

---

## 4. Recommendation: next 2 videos

### Video 1: S-A, sports card shops and singles sellers who take consignment

- **Who exactly:** a US card shop or mid-volume seller who runs weekly Whatnot singles shows. Some of the stock belongs to 2–10 consignors. They pay consignors weekly or per show, after Whatnot fees.
- **Their top 2 pains, in their own words:**
  1. **A refund lands after the consignor was paid.**
     - "No warning, no permission asked." (SPS refund bill-backs, VF, https://www.buzzsprout.com/2568480/episodes/19345436-more-bad-changes-coming-sps-episode-92, 2026-06-14)
     - Consignor side: "was deducted from my next consignment proceeds." (SNIPPET, https://www.net54baseball.com/showthread.php?t=303746, date not shown)
  2. **Split on what number? Before or after Whatnot fees?**
     - "Keep in mind the fee schedule is on net proceeds." (VF, https://forums.collectors.com/discussion/comment/9987950/, 2012; old but still matches the K05 "after Whatnot fees" usage)
     - Labor: "it's a LOT of work" (VF, https://community.ebay.com/forum/selling-57920/topic/selling-for-others-on-commission-help-445553/?focus_post=720582)
- **Hook angle:** the late refund. Example line: "You paid your consignor Friday. The buyer's refund hit Tuesday. Whose money is that?" This builds on I03 and I04 in `PAIN_DISCUSSIONS_AND_KEYWORDS.md`. Concrete seller moments outperform category nouns (R13 vs R12 note, `CONTENT_INTELLIGENCE.md`).
- **ShowSplit feature to show:**
  - Main: the refund carried to the next statement, linked to the original Order ID and using the original sale's split rule.
  - Supporting: the closed statement stays unchanged, and the rule shows "after fees".
  - Record with `marketing/videos/src/build.cjs` on the live demo, labelled "Sample data".
- **Words to use:** consignor, payout, "after Whatnot fees", Order ID, refund, "next statement", "kept so far", singles, $1 starts, slabs.
- **Words to avoid:** profit, "pays your consignors", automatic, tax-ready, audit-proof, real time, any Whatnot affiliation, "verified fees", user counts, time or money saved.
- **Honest limits:**
  - ShowSplit does not move money, doesn't verify Whatnot's fee tiers, and doesn't support tiered commission (one % per consignor per rule version).
  - Real file upload is off on the demo.
  - Nothing is for sale and the list is closed, so there is no CTA to a checkout or signup.
  - Show "Independent tool, not affiliated with Whatnot, Inc."

### Video 2: S-B, TCG singles sellers who consign (Pokémon-led, One Piece / Riftbound as secondary)

- **Who exactly:** a US seller running Pokémon (or One Piece / Riftbound) singles shows on Whatnot. They take raw singles and slabs from several collectors and issue each one a payout statement after the show.
- **Their top 2 pains, in their own words:**
  1. **Consignors and buyers can't see whose card sold for what.**
     - "Are those live sellers owners of all the cards or consignments?" (VF, https://www.elitefourum.com/t/opinion-of-whatnot-for-pokemon/34153, 2022-01-18)
  2. **The consignor's doubt about the outcome.**
     - "there were better ways to sell those cards that probably would have made us more money in the long run." (VF, 20 words, https://www.elitefourum.com/t/how-do-you-guys-feel-about-whatnot/39322, 2023-01-24)
  - Operator framing (VF): payouts "one week after it is sold on stream", "no price is guaranteed" (https://catspawtv.com/pages/consign ; https://tally.so/r/RGZbOv).
- **Hook angle:** "One stream. Three consignors. Forty singles. Who gets what?" Show one Whatnot report splitting into one statement per consignor. Every line has an Order ID, so the consignor can check each card.
- **ShowSplit feature to show:**
  - Main: one statement per consignor, with the split rule printed and an Order ID on every line, exported as PDF.
  - Supporting: the NOT FINAL badge while an item's cost is unknown.
  - Use sample data, with synthetic card names that don't use real card art or marks.
- **Words to use:** singles, raw, slabs, "sold on stream", consign, payout statement, "after Whatnot fees", Order ID, "kept so far / not final".
- **Words to avoid:**
  - Same "Never claim" list as Video 1.
  - Also avoid "investment", "flip for profit", and market or price predictions. Modern Pokémon "cooled since June" (VF), so don't ride hype.
  - No real Pokémon or One Piece card images or logos without written rights.
- **Honest limits:**
  - Many TCG consignment shops charge **tiered fees by price band plus a per-auction fee** (CatsPawTV, VF). ShowSplit doesn't support that today. **Show a flat split only, and don't imply tiers.** Flag this to the owner as a product gap.
  - The documented operator is likely Canadian. US TCG consignment terms were not verified.
  - The Pokémon "doubled" stat is SNIPPET only, so don't use it on screen.

### Kept in reserve

- **Co-host splits (S-C):** use as a 15-second variant hook inside Video 1 or 2 ("Co-hosted the show? Same problem"). It doesn't get its own video until adoption evidence exists.
- **Coins (S-D):** watch. Revisit if a VF Whatnot coin-consignment operator page is found.

## 5. Gaps to close next (needs a human or a later session)

- Read r/whatnotapp and Facebook "Whatnot consignment" groups while logged in to confirm US TCG consignment terms and vocabulary.
- Re-fetch Sports Collectors Daily (403) to confirm the "100 million sports cards" and Pokémon "doubled" figures before any on-screen use.
- Confirm the co-host payout rules from the Help Center in a normal browser.
- **Product question for the owner:** do tiered consignment fees and per-auction fees belong on the roadmap? They appear in S-A (S02, S10) and S-B (CatsPawTV).
