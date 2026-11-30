# PRODUCT BRIEF — LiveSplit (working name)

> Definitive commercial brief for the prototype · 2026-11-30 · Owner review pending.
> Status target: `PROTOTYPE_READY_FOR_OWNER_REVIEW` — **not** production, **not** commercially validated.
> Sources: PROJECT_STATE.md (Strategic frame is binding), docs/research/*, docs/marketing/*.
> Independent tool, not affiliated with Whatnot, Inc. Not accounting or tax advice. Does not move money.

## 1. Problem
Whatnot sellers who sell items for other people (consignors) get one weekly CSV — the Weekly Orders Report — that
has fees per order but **no idea who owns each item** (P-22). Whatnot pays all earnings to the seller/host and the
split happens off-platform (P-17). After every show the seller has to:
1. match each sale to a consignor (often by re-keying into a spreadsheet),
2. apply the agreed split — on gross, after fees, or after fees and costs, a frequent dispute point (P-20, P-24),
3. pay out by Venmo/Zelle/Cash App and keep a record (P-25),
4. fix it later when a refund lands in a **later** weekly file (W-12) after the consignor was already paid.

Existing options: whatROI's free statement covers one consignor at a time with no balance over time (C-03);
Backstage covers consignment live, on Pro ($34 founding → $49 regular), with a card-required trial (C-07, C-08);
other CSV profit tools don't do consignment (C-05, C-10, C-13); store consignment software starts at $99/mo (C-26).

## 2. Primary user
US Whatnot **card/TCG sellers** (sports cards and Pokémon) who sell for **1–10 consignors** — small card shops and
mid-volume sellers. Secondary: co-hosts/partners splitting a show; breakers later; vintage/clothing consigners later.
Detail and evidence: docs/marketing/ICP.md.

## 3. Job to be done
> "When my Weekly Orders Report is ready after the show, I want to settle up with every consignor from that file — and
> know what I actually kept — so I can pay people correctly and answer their questions with proof."

## 4. Value proposition
One weekly upload → a statement for every consignor, each line tied to a Whatnot Order ID, the split rule printed,
late refunds taken off the right consignor's next balance, totals tying out to the report's own amount column.
Hero: **"One Whatnot report in. Every consignor statement out."** (docs/marketing/POSITIONING.md §8).

## 5. Claimable differentiators (the only ones)
1. All consignor statements from one upload (batch), each with a running balance.
2. Late refunds in a later weekly file attach to the original sale and reduce that consignor's balance (clawback,
   negative balance carried forward).
3. Traceable: every statement line = Whatnot Order ID; split rule (gross / after fees / after fees & costs) printed.
4. Ties out: totals reconcile to the report's TRANSACTION_AMOUNT to the cent when the columns exist.
5. No extension, no account to try; file processed in the browser; buyer columns dropped.

## 6. Scope
### In (implemented in the prototype)
- Upload Whatnot Weekly Orders CSV or a spreadsheet CSV in the browser; column auto-detect + manual mapping.
- Validation with row-level messages; duplicate import protection.
- Fees from the file (commission, processing, tax on fees, seller-paid shipping) or labelled estimates.
- Refunds, tips, cancellations; tie-out to TRANSACTION_AMOUNT.
- Consignors with tag-based auto-assignment (e.g. `[MR]` in the title); split rule % on gross / after fees /
  after fees & costs; batch statements for all consignors; late-refund clawback.
- Manual payout recording + running balance per consignor.
- Profit marked "incomplete" until own-item costs are entered; per-show results.
- CSV + PDF export. Landing page, demo with sample data, local event log and interest form (no checkout).

### Out (explicitly)
| Out of scope | Why |
|---|---|
| Full accounting / bookkeeping, tax filing or tax advice, 1099 preparation | Different product and liability; export data instead |
| Bank integration, payout matching to deposits | Cost, security, not needed for the job |
| Moving money (paying consignors, holding funds) | Regulatory and trust burden; seller records payouts made |
| Whatnot API connection, scraping, browser extension | ToS bans automation/scraping (W-34); personal tokens must not be shared (W-33); OAuth partner path undocumented |
| Paid AI features | Zero budget; not needed for deterministic money math |
| Native mobile/desktop apps | Browser-only prototype |
| Live-show capture, consignor portal, contracts/e-signature | Backstage's ground; not our wedge |
| Fee-tier verification against Whatnot's rate card | Not built; do not claim |
| Real checkout / subscriptions | Validation phase only (fake door, disclosed) |

## 7. Success criteria for the prototype
**Product (owner review, before any public test):**
- A first-time user goes from landing to a consignor statement on sample data without help.
- Sample data shows all five differentiators visibly: batch statements, a late-refund clawback, Order IDs and split
  rule on the statement, a passing tie-out check, no-account/browser-only messaging.
- Statement totals tie out to the file to the cent in unit tests; split parts always sum to the base (D2).
- No unproven profit shown as final (D4); estimated fees always labelled.
- No copy claims beyond §5; disclaimer present on landing, statements and exports.
- All 13 events fire once per intended action with no personal data in props.

**Commercial (validation, docs/marketing/VALIDATION_PLAN.md — judgement-based targets):**
- After 300 unique landing sessions or 4 weeks: ≥ 25% start the demo, ≥ 50% of starters view a statement,
  ≥ 3% reserve a paid plan, ≥ 10 reservations from the primary ICP.

## 8. Risks
| Risk | Severity | Mitigation |
|---|---|---|
| **Name conflict.** "LiveSplit" is a well-known open-source speedrun timer (livesplit.org, ~1.9k GitHub stars), used as an OBS/Streamlabs overlay — same "live streaming" vocabulary; SERP is all the timer; livesplit.com is parked by a third party (name-check.md) | High | Keep as codename only. Public name via `BRAND_NAME`; shortlist "ShowSplit" (showsplit.com registered but unused). USPTO search by counsel in classes 9/35/36/42 before public use. Never put "Whatnot" in the name |
| **Crowded market.** 7+ tools already turn the Whatnot CSV into profit; whatROI gives a consignor statement away; Backstage does consignment live (C-§1) | High | Niche positioning on multi-consignor, after-the-show ledger; don't compete on profit features or price alone |
| **Fast-follow.** whatROI could add batch statements; Backstage could add CSV import or cut Pro price | Medium-high | Speed to the ICP; clawback + tie-out depth; watch competitor pages monthly |
| **Evidence gaps.** No Reddit data, no interviews, consignment pain is mostly VENDOR_CLAIM; no segment size (P-0, P-§6) | High | Validation plan before more build; read r/whatnotapp, r/sportscards by hand; optional async email questions |
| **Real CSV format unconfirmed.** Headers from a public GitHub PR (USER_REPORT, W-13); fixtures are synthetic | High | Get one anonymised real export from a friendly seller; manual mapping as fallback |
| **Fee/refund semantics.** Whether Whatnot returns commission/processing on cancellations and partial refunds is undocumented (W-§gaps 3) | Medium | Use file values only; label estimates; flag unexplained differences in tie-out |
| **Low WTP / thin margins** (P-15) | Medium | Free first week; founding price; target sellers with consignors (external obligation) |
| **Trademark / affiliation** (WHATNOT is registered, W-35) | Medium | Descriptive "for Whatnot sellers" only, no logo, non-affiliation disclaimer, legal review |
| **Tax-adjacent expectations** (1099-NEC at $2,000 for 2026+, P-28) | Medium | "Not tax advice"; year-end export as data only, if ever |
| **Breaks legal risk** (P-37) for the secondary segment | Low now | Don't target breakers first |
| **Local-only data** (`.data/*.jsonl`) is lost on serverless | Medium | Move to Neon before any public test |

## 9. Open questions for the owner
1. **Name:** approve "ShowSplit" (or another) for counsel/USPTO check, and a domain budget within R$100?
2. **Founding price:** honour $9.99/mo ($99/yr) for life or for 12 months for reservers? Accept $14.99 as the later
   regular-price test?
3. **Free tier at launch:** first weekly file free (all consignors) with the paywall on running balances across weeks —
   agree?
4. **Real data:** can you get one anonymised Weekly Orders Report (with a refund row) from a seller you know?
5. **Distribution:** which communities are you already a member of and allowed to post in, under your own name?
6. **Kill rule:** do you accept the pre-agreed thresholds in VALIDATION_PLAN.md §5 as binding?
7. **Email:** which sender address and physical mailing address for CAN-SPAM compliant follow-up?
8. **Secondary segment:** after consignors, co-host/partner splits or breakers — which first, if validation passes?
9. **Spreadsheet import:** keep it visible on the landing page (on-ramp for Excel users) or keep the page Whatnot-only?
