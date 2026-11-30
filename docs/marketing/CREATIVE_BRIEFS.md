# CREATIVE BRIEFS: future paid ad hypotheses

> Content & Acquisition agent · 2026-11-30 · **FUTURE ONLY. No ad budget is approved** (PROJECT_STATE: R$100 total,
> no paid tools without owner approval). Nothing here should run until the owner approves a budget in writing and the
> organic test (ORGANIC_LAUNCH_PLAN.md) has shown which messages qualify traffic. No ad accounts exist or should be
> created by an agent. All kill thresholds are judgement-based, matched to VALIDATION_PLAN.md §5, not benchmarks.

## 0. Rules for every creative
- Assets = real prototype screen recordings on synthetic sample data (CONTENT_SCRIPTS.md), labelled `Sample data`.
- Visual system: CREATIVE_BRIEF.md direction A "Graded": light canvas, Archivo, sentence case, money-meaning colors
  only, the Split Rail as the one moving element. No purple, gradients, stock photos, faces of fake "sellers".
- Required text in every ad or its landing: "Independent tool, not affiliated with Whatnot, Inc." Never Whatnot's
  logo, colors or UI. Check each platform's trademark policy before using the word "Whatnot" in ad copy or keywords.
- Claims limited to differentiators 1–5 (PROJECT_STATE). No testimonials, counts, ratings, "#1", fake scarcity.
- Attribution: `?src=ad_<platform>_<brief>` only; no third-party pixel until the privacy note covers it.
- Landing: existing page; CTA "Try the demo" (no account). Secondary "Reserve founding price — no card" only once
  founding terms are decided (PRICING.md §7).

## 1. Prerequisites before any spend
1. Owner-approved budget and a written stop-loss (max spend per brief).
2. Persistent event storage live (VALIDATION_PLAN.md §9); final public name; privacy note updated for ad traffic.
3. At least two organic hooks with `statement_viewed` / `demo_started` ≥ 50% from their `src` (the inputs below).
4. Each brief runs alone for its cohort (sequential, PRICING.md §6); decide the session count before starting.

## 2. Hypotheses

### B1. "One report in. Every consignor statement out." (batch)
| Field | Detail |
|---|---|
| Audience | US adults; interests: sports cards, Pokémon TCG, card shops, live-selling apps (availability of these interests per platform **unverified**); placement: IG Reels, TikTok |
| Angle | The Monday chore: one weekly report, several consignors to settle (diff. 1) |
| Hook | H1 "Monday. One Whatnot report. Every consignor waiting to get paid." |
| Visual | D1 cut (20 s): CSV dropped → import summary → consignor list with balances → statement |
| CTA | "Try the demo, no account" |
| What it tests | Whether cold card-seller audiences recognise the consignor job without community context |
| Kill metric | After 150 ad-sourced `landing_view` sessions: `demo_started` / `landing_view` < 10%, or zero `statement_viewed` from ICP-tagged reservations |

### B2. Refund after payout (clawback)
| Field | Detail |
|---|---|
| Audience | Same as B1; retarget-free (no pixel) so cold only |
| Angle | The awkward moment: a refund arrives after the consignor was paid (diff. 2) |
| Hook | H2 "A card got refunded a week after I paid my consignor. Now what?" |
| Visual | D3 cut (22 s): SYN-41013 share $39.28 → refund matched next week → $0.00 → balance absorbs −$39.28 |
| CTA | "See it in the demo" |
| What it tests | Whether a specific edge-case pain out-pulls the general batch message (B1) on `statement_viewed` |
| Kill metric | `statement_viewed` / `demo_started` < 25%, or `cta_demo_click` / `landing_view` lower than B1's cohort after the same session count |

### B3. Gross vs after fees (split basis)
| Field | Detail |
|---|---|
| Audience | Card/TCG sellers and co-hosts (ICP.md §1.5 secondary); YouTube Shorts + TikTok |
| Angle | The split is only fair if both sides know what it's taken from (diff. 3) |
| Hook | H5 "80/20 on gross and 80/20 after fees are not the same payout." |
| Visual | D2 cut (15 s): Tasha 60% → 75%, $287.40 → $359.25, base toggle, rule printed on statement |
| CTA | "Set your split in the demo" |
| What it tests | Whether an educational "split math" angle brings consignment sellers or only curious beginners (ICP share) |
| Kill metric | `split_rule_changed` in < 20% of demo sessions, or ICP share of reservations < 50% of all reservations from this cohort |

### B4. The statement as the product (consignor-facing trust)
| Field | Detail |
|---|---|
| Audience | Small card-shop owners (interest/role targeting **unverified**); IG Reels |
| Angle | What you hand your consignor: Order ID on every line, split rule printed (diff. 3) |
| Hook | H7 "Your consignor texts: 'did my card sell?' Send them this instead." |
| Visual | D5 cut (16 s): Export PDF → header with split rule, owed / paid / balance → Order ID lines |
| CTA | "Make a sample statement" |
| What it tests | Whether the deliverable (PDF) motivates more than the process; read `export_pdf` |
| Kill metric | `export_pdf` in < 10% of demo sessions and `pricing_cta_click` / `pricing_view` below B1's cohort |

### B5. Ties out to the report (proof of completeness)
| Field | Detail |
|---|---|
| Audience | Mid-volume sellers already using spreadsheets; YouTube Shorts |
| Angle | "Did my sheet miss a row?" → totals match the file's own amount column, when present (diff. 4) |
| Hook | H6 "How do you know your consignor numbers didn't miss a row?" |
| Visual | D4 cut (14 s): badge "Ties out ✓", 74 lines, $4,678.78 = $4,678.78, difference $0.00; footnote "when the file has the amount column" |
| CTA | "Check it with the sample" |
| What it tests | Whether accuracy/trust is a stronger trigger than time saved for spreadsheet users (ICP.md §1.7) |
| Kill metric | `csv_uploaded` = 0 after 150 ad-sourced sessions (accuracy buyers should try their own file) |

### B6. Control: profit hook (crowded message)
| Field | Detail |
|---|---|
| Audience | Broad Whatnot sellers; TikTok |
| Angle | "How much did you actually keep?" — the table-stakes message competitors own (POSITIONING.md §8) |
| Hook | "You sold for consignors this week. How much did you actually keep?" |
| Visual | Overview Split Rail: Sold → Fees → Refunds → Consignors → You kept, with "Incomplete until costs are entered" visible |
| CTA | "Try the demo" |
| What it tests | Strategic bet (PRICING.md test 3): if this out-converts B1 on ICP reservations, the consignor wedge is wrong |
| Kill metric | Not killed early: it is the control. Stop when it reaches the same session count as the best of B1–B5 |

## 3. How to read results
- Rank briefs by ICP reservations per ad-sourced session, then `statement_viewed` / `demo_started`; views, CTR and
  likes are diagnostics only.
- Never compare a cohort with fewer sessions than agreed; small numbers (single-digit reservations) are directional.
- Pause any brief that draws comments implying Whatnot affiliation; fix the copy before continuing.
