# Real-data acquisition: getting a few real Weekly Orders Reports, with permission

Real-Data Acquisition agent · 2026-12-01 · Status: plan only. **Nothing has been posted, no one has been contacted, no
account was created.** Copy drafted with `marketing:draft-content`, checked with `marketing:brand-review`.
Inputs: `docs/research/whatnot-official-reports.md`, `docs/research/customer-pain-points.md`,
`docs/marketing/MARKETING_PLAYBOOK.md`, PROJECT_STATE.md "Strategic frame". Public copy uses `BRAND_NAME`.

**Why this matters.** The parser has only seen SYNTHETIC files. Whatnot documents the Weekly report's metrics in Title Case
but **not the literal CSV headers, the literal Transaction Type values or the sign of the fee columns**
(whatnot-official-reports.md §2, G11, G13). Matching the documentation is not the same as working on a real file.
Target: 3–5 files from different sellers, ideally from card/TCG sellers who pay consignors.

## 1. Where to ask
Rule zero: **do not post where self-promotion, surveys or research requests are banned.** If the rules are unclear,
message the moderators first and post only with a yes. One post per community, by the maker, from their own account.

| Community | Fit | Rules as publicly visible (URL, date read) | Verdict |
|---|---|---|---|
| Reddit, sitewide | — | Rule 2: "Abide by community rules. Participate authentically in communities where you have a personal interest" and no spam. https://redditinc.com/policies/reddit-rules (read 2026-12-01) | Applies to every subreddit below |
| r/whatnotapp (~79K, P-43) | High | Not readable: reddit.com returned 403 to this agent (2026-12-01). **Verify current rules before posting** | Modmail first: ask if a research request (no link) is allowed. Post only with a yes |
| r/sportscards | High | Not readable (403, 2026-12-01). **Verify current rules before posting** | Same: modmail first, no link unless allowed |
| r/PokemonTCG, r/pkmntcgcollections | Medium | Not readable (403). **Verify current rules before posting** | Low priority; only if mods say yes |
| r/Flipping, r/Reselling | Medium (few consignors) | Not readable (403). **Verify current rules before posting** | Low priority; only if mods say yes |
| r/SideProject, r/microsaas, r/indiehackers | Not ICP | Not read. **Verify current rules before posting** | Don't ask for files here (builders, not Whatnot sellers) |
| Collectors Universe, Trading Cards & Memorabilia Forum | High | Rule 9: "Advertising of any sort is not allowed on this forum". https://forums.collectors.com/discussion/898536/forum-rules (thread dated 2013-09-16, read 2026-12-01) | **Do not post.** A request tied to a product counts as advertising. Admin contact on that page if you want to ask |
| Collectors Universe, U.S. Coin Forum (home of the "Buying/selling on Whatnot helpful hints" thread, P-10) | Medium (coin sellers) | "Posts spamming personal advertisements are not allowed". https://forums.collectors.com/discussion/1124269/pcgs-forum-rules-and-guidelines (dated 2026-07-14, read 2026-12-01) | Don't post a request. Ask a moderator first, or skip |
| Blowout Cards forum | High | Rules page returned 403 (2026-12-01). **Verify current rules before posting** | Ask an admin first or skip |
| Whatnot seller Facebook groups, card-shop Discords | High | None named in the research; not readable without joining. **Verify current rules before posting** | Only groups the maker already belongs to. Read the rules, ask an admin, then post once |

**1:1 asks.** Only to (a) sellers the maker already knows and deals with, or (b) people who publicly opted in, for example
by replying "happy to help" to an allowed post or publicly asking for testers. **No cold DMs**, no DMing commenters, no
messages to sellers found through their shows, listings or forms (e.g. the public consignment form in P-21 is not an
opt-in). One follow-up at most.

## 2. Outreach message (86 words; US spelling for US sellers)
> Hi, I'm a solo maker building BRAND_NAME, a pre-launch tool (not affiliated with Whatnot) that turns a Weekly Orders
> Report into consignor statements. I've only tested it on sample files. Could you share one week's report, anonymized
> with my short guide? In return: free early access, plus statements for your consignors from that file. I never ask for
> passwords, API tokens or bank info. I open the file only on my own computer to test the tool, delete it within 14 days
> and never share it.

**Follow-up (once, after 5+ days, only to people who replied or opted in):**
> Checking once, no pressure: if you'd rather not share a file, a quick "no" is fine and I won't follow up again.

Brand-review notes applied: "independent of Whatnot" → "not affiliated with Whatnot" (playbook §2 wording); "the parser"
→ "the tool" (jargon); statements depend on knowing which items are consigned, so the guide (§4) keeps the consignor
markers. Link the guide only where links are allowed; otherwise paste §3–§4 on request. Define "free early access"
before posting (owner decision; suggestion: free use until paid plans open, no card).

## 3. How the seller exports the Weekly Orders Report (official steps)
Source: Whatnot Help, "Seller Weekly Orders Report",
https://help.whatnot.com/hc/en-us/articles/36772664621837-Seller-Weekly-Orders-Report (HTML returns 403; body read via
https://help.whatnot.com/api/v2/help_center/en-us/articles/36772664621837.json, article updated 2026-11-26, read 2026-12-01).
1. Log in to whatnot.com **on a desktop browser**.
2. Open the seller menu by clicking your icon in the top right corner.
3. Select "Financials", then the "Statements" tab.
4. Find the week you want and click "download". The file is a CSV.

Good to know (same article): a week's report appears every Monday at 6am UTC and covers transactions *completed*
Monday 00:00 to Sunday 23:59:59 UTC. Only completed orders are included, so a sale can land in a later week than it was
sold. **Best week to pick:** one that includes at least one refund and at least one consigned item.

## 4. Anonymise before sending (Google Sheets or Excel, about 15 minutes)
**Never change amounts, dates, column headers or row order.** Don't sort, don't add totals, don't retype headers.

**Open the file without changing it.**
- Google Sheets: File → Import → Upload → "Insert new sheet(s)", separator Comma, and **untick "Convert text to
  numbers, dates, and formulas"**. Rename the tab `Report`.
- Excel: Data → From Text/CSV → Transform Data → select all columns → Data Type: Text → Close & Load. (Opening the
  CSV by double-click can turn long IDs into 1.23E+15 and reformat dates.)

**DELETE these columns** (right-click the column letter → Delete column):
Buyer Name, Buyer State, Buyer Country, Listing Description, Transaction Message (free text that can contain names),
Seller ID (if present). Shipment ID: delete, or better pseudonymise it like Order ID (it links shipping charges).

**KEEP these columns as they are** (the fields LiveSplit reads or checks): Order ID*, Ledger Transaction ID*,
Transaction Type, Transaction Amount, Transaction Currency, Transaction Completed at UTC, Order Placed At UTC,
Post Coupon Price, Original Item Price, Coupon Cost, Commission Fee, Payment Processing Fee, Tax on Commission,
Tax on Payment Processing Fee, Shipping Fee, Buyer Paid, Quantity Sold, SKU*, Cost of Goods, Livestream ID*,
Livestream Title*, Listing Title*. Also keep any other column not listed above to delete (Report Start Date, Week Number,
Product Category, Buy Format, Sale Type, refund-shipping/appeal columns): their exact names are what we need to learn.
(*) = replace the values with codes as below; keep the header.

**Pseudonymise consistently** (same original value → same code everywhere, so a refund row still matches its sale).
Example for Order ID in column C; adjust the letter to your file.
1. Add a sheet `map_order`. In A1: `=UNIQUE(FILTER(Report!C2:C, Report!C2:C<>""))` (Excel 365: use `C2:C5000`).
   In B1: `="ORD-"&TEXT(ROW(),"0000")` and fill down as far as column A goes.
2. In `Report`, insert an empty column right after Order ID. In row 2: `=IF(C2="","",XLOOKUP(C2,map_order!A:A,map_order!B:B))`
   (older Excel: `=IF(C2="","",VLOOKUP(C2,map_order!$A:$B,2,FALSE))`) and fill down to the last row.
3. Copy that helper column, select the original Order ID cells from row 2 down, Paste special → **Values only**.
   Delete the helper column. Blank IDs (tips, shipping charges) stay blank.
4. Repeat with its own map sheet for: Ledger Transaction ID (`LTX-`), Shipment ID if kept (`SHP-`), Livestream ID
   (`SHOW-`). Set Livestream Title to the same code as its Livestream ID (or "Show 1", "Show 2"… consistently).
5. **SKU keeps its consignor prefix.** LiveSplit assigns an item to a consignor when the SKU starts with `TAG-`. In the
   SKU map, B1: `=IFERROR(LEFT(A1,FIND("-",A1)),"")&"SKU"&TEXT(ROW(),"0000")`, so `MR-psa10-jordan` → `MR-SKU0001`.
   If the text before the first dash is not a short consignor code, delete that part by hand.
6. **Listing Title keeps its `[TAG]` marker.** New column, row 2:
   `=IFERROR(MID(J2,FIND("[",J2),FIND("]",J2)-FIND("[",J2)+1)&" Item","Item")` (J = Listing Title), fill down, paste
   values over Listing Title, delete the helper. `[MR] 1986 Fleer Jordan PSA 8` → `[MR] Item`. If you mark consigned
   items another way, keep that marker and tell us how (that is useful to learn).
7. Download only the `Report` tab: Sheets → File → Download → Comma-separated values (.csv); Excel → Save As → CSV UTF-8.
   Name it `week-NN-anon.csv` (no store name). Keep the map sheets private, or delete them. **Never send the maps.**
8. Self-check: search the file (Ctrl+F) for your own username, your buyers' usernames, emails, street names. Nothing found → send.

Residual risk to disclose: exact amounts and timestamps could in principle be matched by Whatnot to the seller's
account; to anyone else they are anonymous.

## 5. Minimum-data validation process
**Ask for ONE weekly file.** More only if the first one surfaces a question only another week can answer.

**Before receiving:** the seller replies "I agree" to: *"You may use this anonymized file only to test BRAND_NAME,
delete it by <date = receipt + 14 days>, and never share it. I removed buyer information."* If a file arrives with buyer
names or other PII, delete it at once, tell the seller, and ask for an anonymised copy.

**Storage:** one local folder **outside the repo** (e.g. `~/ls-validation/`), not synced to cloud drives. Never commit
a real file, an excerpt, a screenshot of rows or real values. Format facts (header spellings, type values, signs) may be
written into docs and into a **new synthetic** fixture with invented values, labelled SYNTHETIC.

**Checks run (each gets pass / fail / note in the log):**
1. **Headers:** every literal header vs `FIELD_ALIASES` in `src/core/mapping.ts`; list unmatched headers and missing
   required fields. Record exact spellings (undocumented officially).
2. **Transaction types:** literal values present (`ORDER_EARNINGS` vs "Order Earnings", `TIPS` vs `TIP`, `SHIPPING_CHARGE`);
   are Order Refund Shipping Costs / Appealed Order Refund types or columns (G4, G5)?
3. **Signs:** sign of Commission Fee, Payment Processing Fee, both fee taxes, Shipping Fee, Coupon Cost (G11).
4. **Net formula:** for earnings rows, does Transaction Amount = Post Coupon Price − Commission − Processing − Shipping
   Fee, with or without the fee taxes (G13)?
5. **Totals:** sum of Transaction Amount vs our computed total (ties-out badge), and vs the weekly total the seller sees in
   Seller Hub (optional, ask for that one number). Differences are expected from items the report excludes (referral
   bonuses, promo spend, payouts) and from Ledger "Created" vs "Completed" dates: record the gap and its reason, don't force it.
6. **Refunds:** each refund row's Order ID matches an earnings row in this file, or is flagged "sale in an earlier week";
   refund size vs that sale's net (W-22 heuristic).
7. **Window:** min/max Transaction Completed at UTC fall in one Monday–Sunday UTC week (help FAQ contradiction).
8. **App run:** import in the local prototype; mapping confirmed without manual fixes? statements generated? console errors?

**Report back to the seller (within 7 days):** what parsed, what needed fixing, their consignor statements (PDF/CSV, with
coded IDs they can look up in their private map), and the deletion date. Then the survey in §6.
**Delete within 14 days of receipt:** file, derived exports, email attachment (inbox and trash). Tell the seller when done.

**Checklist per file:** [ ] consent text received  [ ] PII self-check passed  [ ] stored outside repo  [ ] checks 1–8
run  [ ] seller report sent  [ ] survey sent  [ ] deleted + seller told  [ ] format facts (only) written to docs

**Log template** (keep the filled log outside the repo: it names a person):

| # | Seller (handle) | Source (community / 1:1) | Consent date | File received | Week | Checks run | Result (pass / issues) | Report sent | Deleted on |
|---|---|---|---|---|---|---|---|---|---|
| 1 | | | | | | 1–8 | | | |

## 6. No-call purchase-intent demo
**Self-serve flow, 60–90 seconds** (needs a public URL, owner decision; today the prototype runs locally):
landing `/` (hero "One Whatnot report in. Every consignor statement out.") → "Try the live demo" → sample
loads → consignor statement with running balance and Order IDs → "Join the early-access list" (Hero/FinalCta/PricingSection).
Read it with the existing events: `landing_view` → `cta_demo_click` → `demo_started` → `statement_viewed` →
`interest_submitted`, with `?src=validation_<community>` on any link shared (implemented: `getSource()` in src/lib/analytics.ts keeps it for the tab and attaches it as `src` to every event and as the early-access form `source`; the loop signals `statement_closed` and `payment_recorded` are also tracked).

**3-question async survey** (sent by email only after the seller has seen statements built from their own file):
1. Did these statements match what you would have paid each consignor? (Yes / Close, needed fixes: which? / No)
2. If BRAND_NAME did this every week, what would you do? (Pay $9.99/month / Pay $99/year / Use it only if free / Not use it)
3. What would stop you from using it every week? (free text)

**Honest disclosure (state it in the survey and on the list form):** "There is no checkout. Nothing is charged, no card is
asked, and answering or joining the list does not commit you to pay." Count only answers to Q2 as stated intent, never as revenue.

## 7. Rules
- No third-party credentials: never ask for, accept or store Whatnot passwords, Seller API tokens (W-33) or bank info.
- No private scraping (ToS, W-34), no automated posting, no auto-DMs, no multiple accounts, no cold DM campaigns.
- No invented files or results: never present a synthetic file, a made-up check result or a hypothetical seller as real.
  Report "0 real files received" if that is the truth.
- Documentation compatibility ≠ validation with real files. Until §5 checks pass on at least one real file, say
  "matches Whatnot's documentation", never "works with your Whatnot report".
- Disclaimer on anything public: *Independent tool, not affiliated with Whatnot, Inc. Not accounting or tax advice.*
