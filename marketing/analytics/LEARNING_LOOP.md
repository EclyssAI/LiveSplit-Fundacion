# Self-learning growth loop

Research → Produce → Review → Publish → Measure → Learn → Improve. Weekly cadence, free tools only.

## 1. Who does what (no persistent runner exists, so nothing runs on its own)
| Step | Owner | Tool | Output |
|---|---|---|---|
| Research | Marketing Intelligence agent (BossADS `.claude/agents/marketing-intelligence.md`, ShowSplit mode) | WebSearch/WebFetch, public pages only | Updates to `research/*.md` |
| Produce | Claude session: `marketing/videos/src/build.cjs`, `carousels/src/render.cjs` | Playwright + FFmpeg on the live demo | New `vN` variants |
| Review | Owner (one approval per batch) | `distribution/APPROVAL_BATCH_NN.md` | Approved rows |
| Publish | Owner, by hand (see `distribution/DISTRIBUTION.md` §1) | Platform apps | Post URLs in `POST_LOG.csv` |
| Measure | Owner pastes numbers once a week (≈15 min) | Platform analytics + Vercel Analytics (Events filtered by `src`) | Filled `POST_LOG.csv` |
| Learn | Claude session on request ("run the weekly review") | `analytics/weekly_review.py` + this doc | `reports/WEEKLY_REVIEW_YYYY-MM-DD.md` |
| Improve | Claude proposes; owner decides | Next batch | `APPROVAL_BATCH_NN+1.md` |

A temporary cloud container is not an autonomous operation. If you want the weekly review to run by itself, it needs a
scheduled task you authorise (Claude Code scheduled tasks can start a fresh session weekly), and Vercel numbers still
need either you or an Analytics Drain to get out of the dashboard.

## 2. What we record per post (`POST_LOG.csv`)
Views; average watch time or retention (when the platform shows it); likes, comments, shares, saves; profile/link clicks;
Vercel events for that post's `src`: `landing_view`, `cta_demo_click`, `demo_started`, `statement_viewed`,
`export_pdf`, `pricing_cta_click`, `interest_submitted` (only once a form is open); substantive replies; qualified
sellers identified; notes with verbatim objections (no usernames).
**Unavailable data is written `NA`, never `0`.** `0` means we looked and it was zero.

## 3. How a post is judged (not by views)
Funnel stages per `src`:
1. **Right audience:** comments/replies from people who sell for others (consign, card shop, breaker). Logged by hand.
2. **Visits:** `landing_view` or `cta_demo_click` > 0 for the `src`.
3. **Experimentation:** `demo_started`, then depth: `statement_viewed`, `export_pdf`.
4. **Commercial interest:** `pricing_cta_click`, written "yes/maybe" to $9.99, volunteer offers.
Score used to rank posts (weights are a starting hypothesis, revisit after 2 weeks):
`3×qualified replies + 1×demo_started + 2×statement_viewed + 4×pricing/price-yes + 6×volunteer offer`. Views break ties only.

## 4. Decision rules (after 7 days, then weekly)
- **Double down:** top 2 creatives by score → make 2 variations each (new hook or new first 3 s, same proof). Keep the
  same structure so the comparison means something.
- **Cut:** a creative with ≥ 1,000 views and 0 `demo_started` across platforms after 7 days.
- **Channel continue:** ≥ 1 session reaching `statement_viewed` **or** ≥ 1 substantive reply from a consignment seller.
- **Channel stop:** views but zero `demo_started` and zero qualified replies for 2 weeks; any mod objection (stop at once).
- Small numbers: with fewer than ~30 demo starts in total, treat rankings as direction, not proof.

## 5. Things the loop may NOT change by itself
Product, price ($9.99), brand identity, commercial strategy, the "nothing charged / sample data / not affiliated" facts.
Feedback becomes a **hypothesis** in `reports/HYPOTHESES.md` (problem, evidence count, proposed change, how to test) and
goes to the owner. No feature is built because an agent finds it interesting. **Pause rule:** if the demo breaks or a
post contradicts the live UI, stop posting and tell the owner.

## 6. Weekly review procedure
1. Owner fills `POST_LOG.csv` (or pastes the numbers in chat).
2. Run `python3 marketing/analytics/weekly_review.py marketing/analytics/POST_LOG.csv` → ranking + gaps.
3. Claude writes `reports/WEEKLY_REVIEW_<date>.md`: what attracted the right people, what made them try the demo, what
   produced commercial interest; 2–4 variation proposals; hypotheses for the owner. Then the next approval batch.

## 7. Batch 02 segment test (card_shops vs tcg_singles), added 2026-12-02
Six posts (B02-01…06) checked by hand at 24 h, 48 h and 72 h in `SEGMENT_DASHBOARD.csv`. Procedure, `demo_completed`
definition and the SEGMENT VERDICT rubric are in `EVAL_24_48_72.md`. Run `python3 marketing/analytics/segment_review.py`.
Same score scale and NA rule as §2–3. After 72 h, no new creatives until the owner reviews (§9 there); 7-day rules in §4 still apply.
