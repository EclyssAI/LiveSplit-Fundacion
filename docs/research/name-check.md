# Name Conflict Check: "LiveSplit" and alternatives

Prepared by: Customer Research agent · Date: 2026-11-30
**PRELIMINARY. This is not legal clearance.** It is based only on public web search, public DNS (Google DNS-over-HTTPS) and public
homepages. We used no paid WHOIS and attempted no purchases. A direct USPTO search could not be run from this session (gap below).
Before any public use, have counsel run a knockout and full search in USPTO classes 9, 35, 36 and 42.

## 1. Verdict on "LiveSplit"

**Do not use it as the public product name. Keep it as an internal codename only.**

| Check | Finding | Label |
|---|---|---|
| Existing product | **LiveSplit** is a free, open-source (MIT) speedrunning timer. It is widely described as the standard tool for speedrunners, with speedrun.com integration and a library (livesplit-core) that other timers build on | VERIFIED_FACT ([livesplit.org](https://livesplit.org), [GitHub](https://github.com/LiveSplit/LiveSplit)) |
| Scale of that project | GitHub LiveSplit/LiveSplit: about 1.9k stars, 825 forks, 3,592 commits, MIT licence | VERIFIED_FACT (repo page, 2026-11-30) |
| Same audience overlap | LiveSplit is routinely added as an overlay in OBS and Streamlabs, and Streamlabs publishes guides on adding it. That is the same "live streaming" vocabulary we would market with, so confusion is likely | VERIFIED_FACT ([Streamlabs guide](https://streamlabs.com/fr-fr/content-hub/post/how-to-add-a-speedrun-timer-to-streamlabs-desktop)) / ESTIMATE (confusion) |
| livesplit.org | Live; the official site of the timer (GitHub Pages IP) | VERIFIED_FACT |
| livesplit.com | Resolves; the homepage JavaScript-redirects to `/lander`, a page with GoDaddy "parked" markers. Registered by an unknown party, probably for resale or parking | VERIFIED_FACT (observed) / ESTIMATE (purpose) |
| livesplit.app / .io / .co / .net | NXDOMAIN on public DNS. **This does not prove the names are unregistered**, since a domain can be registered with no DNS | VERIFIED_FACT (DNS) / unknown (registration) |
| USPTO | No LIVESPLIT record appeared in public search results or trademark-mirror results. A direct TESS/tmsearch query was **not performed**: the API call was not permitted in this session, and Justia's mirror sits behind a Cloudflare challenge | GAP: absence is not evidence |
| SEO | Search results for "LiveSplit" are almost entirely the timer: GitHub, livesplit.org, SourceForge, speedrun.com guides, AlternativeTo, crates.io, app stores. Ranking a finance tool on the bare term is not realistic | VERIFIED_FACT (SERP observed) / ESTIMATE (SEO difficulty) |
| Unregistered rights | Even without a registration, a long-used open-source name may carry common-law rights and community goodwill. Using it risks objections and community backlash | HYPOTHESIS (ask counsel) |

## 2. Alternative directions (preliminary visible-conflict notes)

How to read the table: "Resolves" means the .com has public DNS records, so it is almost certainly registered.
"NXDOMAIN" means there is no DNS record, which still does not mean the domain is available. Searches were web search only, not
USPTO.

| # | Name direction | What we saw | Visible conflict |
|---|---|---|---|
| 1 | **ShowSplit** | No app or company named ShowSplit found; search returns generic bill-splitting apps (SPL/IT, Split). showsplit.com resolves to a DreamHost "Site not found" page (registered, unused); showsplit.app NXDOMAIN | **Low** (domain .com taken) |
| 2 | **ShowLedger** | No "ShowLedger" product found; "Ledger" is crowded (Ledger CLI, SoftLedger, LedgerSMB) and Ledger is also a large crypto-wallet brand. showledger.com resolves behind Cloudflare (same IP as payoutpal.com, which suggests a holding or parking host) | **Low-medium** |
| 3 | **ConsignLive** | No product found; consignlive.com NXDOMAIN. Category is crowded with "Consign*" names (ConsignCloud, Consignify, ConsignR, Consignable, ConsignLux) | **Low exact conflict**, but descriptive (weak mark) and narrows us to consignment |
| 4 | **StreamTally** | No product named StreamTally found; streamtally.com resolves (content not identified). Note **TallyPrime/Tally Solutions** is a major accounting-software brand, and "Tally" forms also exist | **Medium** (Tally in finance) |
| 5 | **SpotLedger** (breaks-oriented) | spotledger.com parked (GoDaddy `/lander`, same pattern as livesplit.com). No product search done beyond DNS | **Unknown / medium** |
| 6 | **SplitLedger** | **Two existing apps** use the name: an iOS group-expense app, and a Product Hunt tool that splits app-store revenue between partners. splitledger.com resolves (Cloudflare) | **High**: avoid |
| 7 | **PayoutPal** | No exact product found, but "-Pal" plus "payout" evokes PayPal, and PayPal's own "Payouts" product exists. payoutpal.com resolves | **High risk** (likelihood-of-confusion argument): avoid |
| 8 | **BreakLedger** | **Live competitor**: breakledger.com, "Know exactly where you stand on every break" (card-break P&L) | **Direct conflict**: avoid |
| 9 | **AfterShow(s)** | **Live competitor**: AfterShows does Whatnot CSV profit analytics | **Direct conflict**: avoid |
| 10 | **NetShow** | Historic Microsoft streaming product (1996–98); netshow.app resolves to a server test page | **Medium**: avoid on confusion and SEO grounds |
| 11 | **ShowTally** | No product named ShowTally; many "Tally" counter apps (My Tally, Tally by Agile Tortoise); showtally.com resolves | **Medium** (same Tally issue as #4) |

### Suggested shortlist for counsel to clear first
1. **ShowSplit.** It keeps the "split" idea (fees and consignor splits) and "show" is the community's own word. Check whether
   showsplit.com can be bought; otherwise use getshowsplit.com or showsplit.app (NXDOMAIN today).
2. **ShowLedger.** It reads as bookkeeping-grade, but it is broader, less memorable, and "Ledger" is crowded.
3. Combinations that use community words: "Spots & Splits" or "ConsignorBook" (not yet checked).

## 3. Gaps and next steps
- **USPTO:** run tmsearch.uspto.gov for each shortlisted mark (exact, phonetic, and with "live"/"show"/"split" variants) in
  classes 9, 35, 36 and 42. EUIPO and WIPO too if international plans exist.
- **Domains:** check registrar availability manually (no purchases were made). NXDOMAIN does not mean available.
- **Marketplaces:** check the App Store, Google Play and Chrome Web Store for exact-name apps; only partially done.
- **Whatnot's terms:** look at any brand-use restrictions on referring to "Whatnot" in a product name. We recommend not putting
  "Whatnot" in the name.
