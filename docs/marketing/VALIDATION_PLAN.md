# VALIDATION PLAN — LiveSplit (working name)

> Marketing Strategy agent · 2026-11-30 · Zero cost, no calls, no money taken.
> **All thresholds below are judgement-based targets set before the test, not industry benchmarks.** They exist so the
> owner decides on pre-agreed rules instead of reading noise after the fact.

## 1. Question this experiment answers
"Will US Whatnot card/TCG sellers who sell for consignors (a) understand the offer, (b) use the demo through to a
consignor statement, and (c) reserve a paid plan at the founding price — without anyone talking to them?"

Not answered: real conversion to paid, churn, whether the engine handles every real Whatnot file (fixtures are synthetic).

## 2. The experiment
A single landing page plus the in-browser demo.

| Section | Content (see POSITIONING.md) |
|---|---|
| Problem | After the show: match sales to consignors, apply the split, pay out, then a refund shows up next week. Whatnot's report has no consignor column |
| Live demo | `Try the demo` → sample Weekly Orders file with 3+ consignors loaded in the browser; batch statements, a late-refund clawback, tie-out check visible |
| Benefit | The five key messages, each shown on the sample data |
| Proposed price | Founding price $9.99/mo or $99/yr — "Paid plans aren't open yet. Nothing is charged." |
| CTAs | `Try the demo` (primary) · `Reserve founding price — no card` (secondary → interest form) |
| Footer | Independent tool, not affiliated with Whatnot, Inc. · Not accounting or tax advice · Doesn't move money · Privacy note |

Traffic (organic only, owner posts as themselves, disclosed as the builder):
- Card/TCG and Whatnot seller communities where self-promotion is allowed by the rules (r/whatnotapp is ~79K members by
  directory estimate, P-43; follow each community's rules or don't post).
- Collectors Universe forum (public, active; P-§3) — only in threads/sections that allow it.
- Short videos/posts using the content hooks in POSITIONING.md §8, each linking to the demo.
- Tag the source with `?src=` → recorded in `interest.source` and event props. No paid ads (zero budget).

## 3. Events (recorded locally by the prototype)
Defined in `src/contracts/api.ts` (`EVENT_NAMES`); stored as JSONL in `.data/events.jsonl` with an anonymous random
`sessionId`. **No email, name, file content or buyer data in event props.**

| Event | Fires when | Why it matters |
|---|---|---|
| `landing_view` | Landing page renders | Denominator |
| `cta_demo_click` | Any "Try the demo" click | Message → curiosity |
| `demo_started` | Demo app opens | Click actually landed |
| `sample_loaded` | Sample data loaded | Zero-risk path taken |
| `csv_uploaded` | User's own CSV accepted | **Strong intent**: real data |
| `mapping_confirmed` | Column mapping confirmed | Own-file path completed import |
| `split_rule_changed` | User edits a split rule | Engaged with the consignment job |
| `statement_viewed` | A consignor statement opened | **Moment of value** |
| `export_csv` / `export_pdf` | Export clicked | Would use output outside the tool |
| `pricing_view` | Pricing section seen | Reached the offer |
| `pricing_cta_click` | "Reserve founding price" clicked | Price intent |
| `interest_submitted` | Valid interest form saved | Reservation (email, seller type, consigns, plan) |

## 4. Funnel and how to read it
```
landing_view → cta_demo_click → demo_started → (sample_loaded | csv_uploaded → mapping_confirmed)
  → statement_viewed → (split_rule_changed, export_csv/pdf) → pricing_view → pricing_cta_click → interest_submitted
```
Count **unique sessions** per step (MetricsResponse.uniqueSessions), not raw events. Report the funnel separately for
`src` values and for ICP vs non-ICP reservations (ICP = `sellerType ∈ {cards_tcg, sports_breaks}` and
`consigns ∈ {yes, sometimes}`).

## 5. Thresholds (judgement-based targets, not benchmarks)
**Decision point:** after **300 unique `landing_view` sessions** or **4 weeks**, whichever comes first. If 4 weeks pass
with fewer than 150 sessions, the result is "no traffic", not "no demand" — fix distribution before judging the offer.

| Metric | Continue (all of) | Iterate (mixed) | Kill / re-position (any of) |
|---|---|---|---|
| `demo_started` / `landing_view` | ≥ 25% | 10–25% | < 10% |
| `statement_viewed` / `demo_started` | ≥ 50% | 25–50% | < 25% (demo is confusing, not necessarily no demand) |
| `interest_submitted` with paid plan / `landing_view` | ≥ 3% | 1–3% | < 1% |
| ICP reservations (paid plan, consigns yes/sometimes, cards/sports) | ≥ 10 | 4–9 | ≤ 3 |
| Sessions with `csv_uploaded` (own file) | ≥ 5 | 1–4 | 0 (and nobody asks for real-file support) |
| `annual_99` share of paid reservations | Informative only | — | — |

Interpretation guide:
- Strong demo use but low reservations → the job is real, the price or trust is wrong → run PRICING.md tests 1/4.
- Many reservations from non-consignors → the profit message is pulling; consider whether the wedge is wrong.
- Low `cta_demo_click` → headline/problem copy fails → run PRICING.md test 3 (hero message).
- Kill means: stop building consignment features, write a short post-mortem, offer reservers deletion of their email.

## 6. Sample size caveats
- At 300 sessions, a 3% rate is ~9 people. The uncertainty is wide (roughly ±2 percentage points at 95%): **3% and 1%
  can be hard to tell apart**. Use thresholds as decision rules, not proof.
- Community posts bring bursty, self-selected traffic (fellow builders, curious sellers). Segment by `src`; one viral
  post can swamp the cohort.
- Sessions are per browser; one person on phone + laptop counts twice. Local storage can be cleared.
- Bots: the interest form has a honeypot and rate limit; still review `interest.jsonl` by hand for junk.
- Sequential A/B cohorts (PRICING.md §6) confound time with variant. Keep channels constant across cohorts.

## 7. Measuring purchase intent without taking money (fake door, disclosed)
- The secondary CTA says **"Reserve founding price — no card"**. The form states, before submit:
  "Paid plans aren't open yet. We won't charge you or ask for a card. We'll email you once when they open, with the
  price you reserved. Unsubscribe anytime."
- Intent ladder (weakest → strongest): `pricing_view` → `pricing_cta_click` → `interest_submitted` with `just_curious`
  → with `monthly_9_99` → with `annual_99` → plus own `csv_uploaded` in the same session.
- After the test window: one plain-text email to reservers (no calls): "Paid plans open on [date] at the price you
  reserved. Reply 'yes' if you'd like the link." Count replies as the strongest no-money signal. Optionally ask one
  question by reply: "How many consignors did you pay last week?"
- When a real checkout exists, the true test is reservations → paid conversions. Until then, report intent, not demand.

## 8. Ethical rules (non-negotiable)
1. **Honest disclosure:** no implication that the product is for sale today; no charge, no card field.
2. **No invented proof:** no testimonials, user counts, "X sellers reserved", logos, ratings or countdown timers.
   Do not show a live reservation counter (low numbers or fake numbers both mislead).
3. **No false scarcity:** "founding price" only if the owner will honour it; no "only N spots" unless true and enforced.
4. **No Whatnot affiliation implied:** no Whatnot logo; "Independent tool, not affiliated with Whatnot, Inc." on page.
5. **Data minimisation:** CSVs processed in the browser; buyer/PII columns dropped at import; events carry no personal
   data; email only from the form, with a clear purpose, no pre-ticked marketing consent.
6. **Community rules:** post only where self-promotion is allowed; disclose "I'm building this"; no sockpuppets, no
   DMs to strangers, no scraping of member lists.
7. **Email:** CAN-SPAM basics (identify sender, physical address when sending marketing email, working unsubscribe).
8. **Never ask for Whatnot credentials or API tokens** (Whatnot tells sellers not to share them, W-33).
9. **Clean exit:** if killed, email reservers once, then delete the list.

## 9. Before going public (dependencies)
- `.data/*.jsonl` is local only; a public test needs persistent storage (Neon, per owner infra plan) — serverless
  filesystems are ephemeral (`src/server/store.ts`).
- Final public name (not "LiveSplit"; see PRODUCT_BRIEF.md risks) and a privacy note on the page.
- At least one real (anonymised) Weekly Orders Report tested, or the page must say the demo uses sample data.
