# PRICING — LiveSplit (working name)

> Marketing Strategy agent · 2026-11-30 · **Everything in this file is a HYPOTHESIS.** No real checkout exists in this
> phase; no price has been tested with buyers. Competitor prices are "as displayed" on 2026-11-30 (competitor-matrix.md),
> several were promotional. Owner decision on record: US$9.99/mo hypothesis, US$1,000 MRR goal.

## 1. Price anchors from research
| Tool | Price shown | Consignment? | Note |
|---|---|---|---|
| Whatnot native | Free | None | Source data; no consignor concept |
| whatROI | Free (4 shows/mo) · Pro $39/mo or $390/yr | Free single-consignor statement tool | 14-day no-card trial (C-01, C-03) |
| BreakCount | Hobby $0 (30 days, no exports) · $19.99/mo or $199/yr | Not mentioned | (C-06) |
| Aftershows | Free (2 uploads) · $19/mo or $180/yr | Not mentioned | VENDOR_CLAIM, site unreachable (C-10) |
| SellDeck | Free · $8.99 · $14.99 · $24.99 /mo | Not mentioned | Whatnot import from $8.99 (C-13) |
| Seller Ledger | $10 / $20 / $50 / $100 /mo by volume | No | Bookkeeping via extension (C-19) |
| Backstage | Lite $14→$19 · Plus $24→$29 · **Pro $34→$49** /mo | **Pro only** | Founding prices end Dec 1, 2026; card-required trial (C-07) |
| ConsignR / ConsignCloud / SimpleConsign | $99–$379 /mo | Core | Store-grade (C-26–C-29) |
| Etsy trackers | ~$1.50–$47 one-time | Separate products | ESTIMATE from snippets (C-41, C-42) |

Reading: Whatnot-specific paid tiers cluster at **$19–$39/mo**; the only Whatnot-aware multi-consignor product
(Backstage) gates it at **$34→$49/mo**. Any of the three candidate prices is at the bottom of the market.
**Price alone will not win** (competitor-matrix §1 point 10).

## 2. The three candidates
Subscribers needed for US$1,000 MRR (before payment-processor fees, refunds and churn):

| Price | Subs for $1k MRR | For | Against |
|---|---|---|---|
| **$7.99/mo** | 126 | Lowest friction for thin-margin sellers (P-15); under SellDeck Starter ($8.99) | Signals "toy" next to $19–$49 consignment tools; 25% more customers to find with zero ad budget; little room for an annual discount |
| **$9.99/mo** | 101 | Owner hypothesis; under every Whatnot-aware consignment option seen; interest form already uses $9.99 / $99 | Still needs ~100 paying sellers organically; may under-price a job that is external-facing and recurring |
| **$14.99/mo** | 67 | Matches SellDeck Pro; still under Backstage Lite regular ($19) and far under Backstage Pro ($49); a third fewer customers to find | Higher bar for a no-calls, no-trust-yet product; whatROI's free statement tool is the visible "free" anchor for 1-consignor sellers |

**Judgement:** the primary ICP (sellers with consignors) has the strongest WTP signal found (ICP.md §2). The
evidence argues that $9.99 is *safe*, not that it is *optimal*. The risk of $9.99 is leaving money on the table;
the risk of $14.99 is a smaller validation signal from a small audience. During validation the bigger risk is
not getting any signal, so start low and test up.

## 3. Recommendation
- **Launch (validation) price: $9.99/mo or $99/yr, called the "founding price"**, shown on the landing page and in the
  interest form (`monthly_9_99`, `annual_99` in `src/contracts/api.ts`). Reservers keep it when paid plans open —
  only promise this if the owner commits to honouring it.
- **Planned regular price to test: $14.99/mo** (annual ~$149). Do not display a "regular" price on the page until
  the owner decides it; a fake "was $14.99" anchor would be deceptive.
- **One plan, no tiers** at launch. Tiers add decisions for buyers and support for a solo founder.
- **No per-consignor pricing** at launch (simple message; avoids punishing growth). Revisit if heavy users appear.

## 4. Free vs paid
| | Free | Paid (founding plan) |
|---|---|---|
| Demo with sample data, no account | Yes | — |
| Upload own weekly CSV, mapping, validation | **First weekly file** | Unlimited |
| Batch statements for all consignors | First file: on screen + one CSV/PDF export | Unlimited, with exports |
| Running balance + late-refund clawback across weeks | No (needs a second file) | **Yes — this is the paywall** |
| Manual payout recording | First file | Yes |
| Per-show results, profit (incomplete until costs) | First file | Yes |

Why the paywall sits on "second week onward": the differentiators that are hard to get elsewhere (running balance,
clawback carry-forward — diff. 1, 2) only exist across weeks, and the weekly report habit is what sustains
subscriptions (competitor-matrix §5). A free single-consignor statement already exists (whatROI), so
"one free statement" is not a hook; "your whole first week, all consignors" is.

**Should the first statement be free?** Yes — the whole first file, all consignors. A consignor statement the seller
can actually send is the moment of value; gating it before the seller sees it would undercut trust.

## 5. Acquisition tool: which free thing brings sellers in
| Option | Verdict | Reasoning |
|---|---|---|
| **Free calculator** (fees/split calculator page) | **Reject as main tool** | Dozens of free Whatnot fee calculators exist (competitor-matrix §4) — zero standalone value. A tiny split calculator ("80/20 after fees vs on gross") is fine as SEO content, not as the funnel |
| **Free demo with sample data** | **Choose for validation (now)** | No account, no upload, no data risk; shows batch statements, clawback and tie-out in one sitting; events already instrumented (`demo_started`, `sample_loaded`, `statement_viewed`) |
| **Free limited import (first weekly file)** | **Choose for launch (later)** | Seeing *your own* consignors' statements is the strongest proof; requires real-file confidence (no real export tested yet — fixtures are synthetic) |

Sequence: demo → (validation passes) → first-file-free at launch. The demo stays as the zero-risk entry.

## 6. What to A/B test (and how, given tiny traffic)
Traffic will be small and organic, so a classic 50/50 split will not reach significance for weeks. Use
**sequential cohorts** (one variant per period, same channels) and treat results as directional.

| # | Test | Variant A | Variant B | Primary metric | Notes |
|---|---|---|---|---|---|
| 1 | Price shown | $9.99/mo | $14.99/mo | `pricing_cta_click` / `pricing_view` and share of interest with plan ≠ `just_curious` | Needs a new plan enum value for $14.99 before running; never show two prices to the same session |
| 2 | Billing framing | Monthly first | Annual first ($99/yr) | Share choosing `annual_99` | Annual choice is a stronger intent signal |
| 3 | Hero message | Consignor batch hero | Profit hook ("how much did you actually make?") | `cta_demo_click` / `landing_view`, ICP share of interest | Tests the strategic bet itself |
| 4 | Secondary CTA copy | "Reserve founding price — no card" | "Get notified when it opens" | `interest_submitted` with a paid plan | Measures whether "price" wording lifts intent |

Rules: one change at a time; decide sample size before starting (VALIDATION_PLAN.md §5); log cohort dates.

## 7. Open pricing questions for the owner
1. Will you honour $9.99 for life for reservers, or for 12 months? (Must be decided before the page says "founding".)
2. Is $14.99 acceptable as the regular price if validation passes?
3. Annual at $99 (≈ 2 months free) — keep?
4. Any refund policy at launch? (Do not mention one until it exists.)
