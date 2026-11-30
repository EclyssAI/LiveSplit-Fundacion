# MARKETING PLAYBOOK: LiveSplit (working name)

> Content & Acquisition agent · 2026-11-30 · Built with the `marketing:campaign-plan` framework (objective → audience →
> message → channel → measure). Binding inputs: PROJECT_STATE.md "Strategic frame", POSITIONING.md, ICP.md, PRICING.md,
> VALIDATION_PLAN.md, CREATIVE_BRIEF.md. Zero budget, organic only, no calls. **Nothing here has been published.**
> Public copy uses `BRAND_NAME`; "LiveSplit" is a codename (it collides with the speedrun timer, name-check.md).
> Footer line on every public asset: *Independent tool, not affiliated with Whatnot, Inc. Not accounting or tax advice.*

## 1. Objective and audience
- **Objective (validation, not growth):** reach the decision point in VALIDATION_PLAN.md §5 (300 unique `landing_view`
  sessions or 4 weeks) with traffic from the primary ICP, so the continue / iterate / kill rules can be applied.
- **Who:** US Whatnot card/TCG sellers (sports + Pokémon) who settle up with 1–10 consignors after shows (ICP.md §2).
  Secondary, reached by the same content: co-hosts who split a show's payout off-platform (ICP.md §1.5).
- **Not the target:** beginners asking "how much did I make?" (low WTP), and other builders (they inflate traffic but
  never reserve). Track them by `src` so they don't distort the read.
- **Stage:** problem-aware ("I re-key my sheet every Monday"), not solution-aware. Lead with the job, not the tool.

## 2. What we may say (claim guardrails)
Only differentiators 1–5 from PROJECT_STATE.md are claimable. Every asset should map to one of these:

| # | Claim (plain words) | Show it with (sample data) | Never say |
|---|---|---|---|
| 1 | One weekly upload → a statement for every consignor, each with a running balance | Week 46 sample → Marcus R. and Tasha K. statements | "Unlimited consignors" in free; "automatic payouts" |
| 2 | A refund that lands in next week's file comes off the right consignor's balance | Order SYN-41013 refunded in week 47 → Marcus's share on it drops $39.28 → $0.00 | "Never lose money on refunds" |
| 3 | Every statement line is a Whatnot Order ID; the split rule is printed on it | Statement / PDF: "70% of: Sale price minus refunds and platform fees" | "Dispute-proof", "legally binding" |
| 4 | Totals tie out to the report's own TRANSACTION_AMOUNT, to the cent, **when the file has that column** | Ties-out badge: $2,125.51 file = $2,125.51 computed (week 46 sample) | "100% accurate", "verifies Whatnot's fees" |
| 5 | No extension, no account to try; the file is processed in your browser; buyer columns dropped | Import preview listing "not stored: BUYER_NAME…" | "Bank-level security", "we never see anything" (events are recorded) |

Also never: testimonials, user counts, "sellers love", ratings, logos, Whatnot logo/colors, "official", "partner",
"#1", "best", fear copy about consignors, a fake "was $14.99" anchor, countdowns. Profit is always "incomplete until
costs are entered"; estimated fees are always "estimated".

## 3. Message hierarchy
1. **Why care:** "You sold for 6 consignors this week. Who gets what?" (illustrative number, say so if questioned).
2. **What it is:** "One Whatnot report in. Every consignor statement out." (recommended hero, POSITIONING.md §8).
3. **Why this:** Order ID on every line, split printed, late refunds carried forward, ties out to the file.
4. **Do:** "Try the demo with sample data, no account" → then "Reserve founding price, no card" ($9.99/mo or $99/yr,
   nothing charged; only if the owner has decided the founding terms, PRICING.md §7).

## 4. Channel strategy

### 4.1 Reddit (community, value-first)
Research could not read any subreddit (Reddit was blocked, customer-pain-points §0). Every rule below is **unverified:
verify current rules before posting**, read the sidebar, the wiki and the pinned posts, and message the moderators
when the rules are unclear. If a sub bans self-promotion, take part without links or skip it.

| Subreddit | Fit | Size / rules as known | Approach |
|---|---|---|---|
| r/whatnotapp | High: Whatnot sellers | ~79K members (directory estimate, P-43). Self-promo rules **unknown: verify current rules before posting** | Ask the mods first. Answer consignment/split/refund questions with no link. One maker post only if allowed |
| r/sportscards | High: card sellers, shop owners | Rules **unknown: verify current rules before posting**. Large hobby subs often limit selling or promo posts to set threads | Comment-only on consignment threads; link only if asked and allowed |
| r/PokemonTCG / r/pkmntcgcollections | Medium: collectors more than sellers | Rules **unknown: verify current rules before posting** | Low priority; comment only where a seller asks about consigning |
| r/Flipping, r/Reselling | Medium: resellers, few consignors | Rules **unknown: verify current rules before posting** | A how-to post on "gross vs after fees splits" with a worked sample example |
| r/SideProject, r/microsaas, r/indiehackers | Low ICP; builder feedback only | Generally made for sharing projects, **still verify current rules before posting** | One "I built this" post for UX feedback; tag `src=reddit_builders` and exclude from ICP reads |

Value-first pattern (every subreddit):
1. Two weeks of plain help in threads about consignment, splits, co-host payouts, refunds after payout. No link.
2. A standalone post that is useful without the product: e.g. "80/20 on gross vs after fees: the same $64 sale,
   two different payouts" with the math written out on sample numbers. The demo link goes last, only where allowed,
   with "I'm building this, it's a prototype, sample data only."
3. Reply to every comment yourself, by hand, from your own account. Take criticism in public; don't argue.
4. Never: multiple accounts, asking friends to upvote, DMing commenters, cross-posting the same text to many subs
   on one day, deleting and reposting, scraping usernames.

### 4.2 Collectors Universe forum and other card forums
CU forum is public and active (research P-10–P-13, its "Buying/selling on Whatnot helpful hints" thread). Section rules
for commercial posts are **unknown: verify current rules before posting**. Contribute to existing Whatnot threads in
your own voice first; a link only if the section allows it and someone asks how you handle consignor payouts.
Other card forums and Discords (e.g. Blowout Cards forum, shop Discords) are *(unverified)* channels: read the rules,
ask an admin, or don't post.

### 4.3 TikTok, Instagram Reels, YouTube Shorts (owned short video)
Same 9:16 asset, cut once, posted to all three from an account the owner creates under the final public name (not
"LiveSplit"). Content = real screen recordings of the prototype on synthetic sample data (CONTENT_SCRIPTS.md).

| Platform | Why | Format notes | Caption must include |
|---|---|---|---|
| TikTok | Hypothesis: card-hobby and seller how-to content reaches sellers there *(unverified)* | 10–25 s, hook in first 1.5 s, on-screen text (many watch muted) | "Sample data. Independent tool, not affiliated with Whatnot, Inc." + link in bio |
| Instagram Reels | Hypothesis: small card shops keep an Instagram presence *(unverified)*; Reels can reach non-followers | Same cut; cover frame = statement with balance | Same disclaimer; link in bio with `?src=ig` |
| YouTube Shorts | Card YouTube carries Whatnot fee/1099 explainers (titles seen, P-39); Shorts can later point to a 3-min walkthrough | Same cut; title = the question the seller searches | Same disclaimer; link in description `?src=yt` |

Cadence: 3–5 shorts per week across the first two weeks, then keep only formats whose `src` produces `demo_started`.
Use only platform-native trending audio cleared for business use, or none (voiceover only). No paid boosts.
Visual rules (CREATIVE_BRIEF.md, direction A "Graded"): light canvas, sentence-case overlays, Ink text; color only
with money meaning (green = kept, blue = consignor, red = refund, amber = needs review); the Split Rail as the one
moving element; no purple, gradients, emoji walls or stock "money rain".

### 4.4 Search (long tail, owned pages later)
No paid SEO tools are connected (Ahrefs, Similarweb need OAuth). **Search volumes and difficulty are unknown**; do not
quote any. Use the list to name pages, video titles and FAQ entries, then check Google Search Console after launch.

| Keyword / phrase (commercial intent) | Intent | Volume | Use for |
|---|---|---|---|
| whatnot consignment tracker | Find a tool | Unknown | Landing title / meta test |
| whatnot consignor payout | Solve the job | Unknown | Short + FAQ |
| how to pay consignors whatnot | Solve the job | Unknown | Short + how-to page |
| whatnot consignment spreadsheet | Replace a sheet | Unknown | "Import your sheet" page (CSV export back) |
| consignment split after fees vs gross | Learn the rule | Unknown | Split explainer page (worked sample) |
| 80/20 consignment split calculator | Quick math | Unknown | Small split calculator section (not the funnel, PRICING.md §5) |
| whatnot co-host split payout | Co-host secondary | Unknown | FAQ |
| consignor statement template | Find a template | Unknown | Free sample PDF statement |
| whatnot refund after payout consignor | Edge case | Unknown | Clawback short + page |
| whatnot weekly orders report | Understand the file | Unknown | "What's in your weekly report" explainer |
| whatnot sales tracker for card sellers | Find a tool (crowded) | Unknown | Secondary only |
| whatnot profit tracker | Crowded, competitor-owned | Unknown | Don't target as primary (POSITIONING.md §1) |
| backstage alternative / whatroi consignor | Comparison | Unknown | Only a fair comparison page using POSITIONING.md §4; no attacks |

## 5. Metrics mapped to the prototype's events
Events are defined in `src/contracts/api.ts` and stored locally (`.data/events.jsonl`, VALIDATION_PLAN.md §3).
Count unique sessions, split by `src` (`?src=reddit_whatnotapp`, `cu_forum`, `tiktok`, `ig`, `yt`, `reddit_builders`).
Thresholds are the judgement-based ones in VALIDATION_PLAN.md §5; none below are industry benchmarks.

| Stage | Question | Events (ratio) | Read with |
|---|---|---|---|
| Acquisition | Did the channel send people? | `landing_view` count per `src` | Posts made per channel (manual log) |
| Acquisition → interest | Did the hook/headline land? | `cta_demo_click` / `landing_view` | Which hook/post sent them |
| Activation: start | Did the click reach the app? | `demo_started` / `cta_demo_click`; `sample_loaded` / `demo_started` | Mobile vs desktop |
| Activation: value | Did they see a statement? | `statement_viewed` / `demo_started` (moment of value) | Target ≥ 50% (VALIDATION_PLAN) |
| Activation: depth | Did they work the consignment job? | `split_rule_changed`, `export_csv`, `export_pdf` per demo session | Which short showed that flow |
| Strong intent | Real data? | `csv_uploaded` → `mapping_confirmed` | Any own-file session is a signal (target ≥ 5) |
| Purchase intent | Did they look at the price? | `pricing_view`, `pricing_cta_click` / `pricing_view` | Price cohort (PRICING.md §6) |
| Purchase intent | Did they reserve? | `interest_submitted` (plan ≠ `just_curious`) / `landing_view`; ICP share (`sellerType`, `consigns`) | Target ≥ 3% and ≥ 10 ICP reservations |

Weekly review (Monday, after posting): one table per `src` with the rows above; note bursts from a single post.
Content-level signals (views, likes, comments) are logged manually from each platform and are **not** success
metrics on their own; a short with many views and zero `demo_started` is a hook that doesn't qualify.

## 6. Operating rules for the owner
- You post as yourself and say "I'm building this" every time a link appears. One account per platform.
- No automation of any interaction: no auto-replies, auto-follows, auto-DMs, scheduled comment bots or engagement pods.
- No buying followers, views, upvotes or reviews. No asking friends to engage on cue.
- Screen recordings use synthetic data only (`public/samples/*`); never a real seller's or consignor's file.
- Never ask anyone for Whatnot logins or API tokens (W-33). Don't scrape Whatnot or communities (ToS, W-34).
- Answer "is this Whatnot's?" with: "No. Independent tool, not affiliated with Whatnot, Inc."
