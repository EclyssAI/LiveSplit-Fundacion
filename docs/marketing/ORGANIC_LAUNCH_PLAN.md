# ORGANIC LAUNCH PLAN (7 days): LiveSplit (working name)

> Content & Acquisition agent · 2026-11-30 · Framework: `marketing:campaign-plan`. Budget: $0. Status: **plan only,
> nothing posted, no accounts created.** The owner executes every step by hand under their own name.
> Channel details: MARKETING_PLAYBOOK.md. Assets: CONTENT_SCRIPTS.md. Thresholds: VALIDATION_PLAN.md §5.

## 1. Campaign overview
- **Working name:** "Settle-up week" (internal only).
- **Summary:** seven days of value-first posts and short screen-recorded demos that send US Whatnot card/TCG sellers
  who pay consignors to the sample-data demo, and ask the ones who see a statement to reserve the founding price.
- **Primary goal (7 days, judgement-based):** first 100 unique `landing_view` sessions with `src` set, and at least
  one reservation (`interest_submitted`, plan ≠ `just_curious`) from an ICP seller. This is a step toward the
  300-session decision point, not the decision itself.
- **Secondary:** `statement_viewed` / `demo_started` ≥ 50%; at least 3 public questions or objections collected in
  the seller's own words (copy them into a notes file, no usernames).

## 2. Day-0 gate (do not start until all are true)
| Gate | Why | Source |
|---|---|---|
| Public URL running with persistent event/interest storage (not local `.data/`) | Otherwise no metrics survive | VALIDATION_PLAN.md §9 |
| Final public name chosen (not "LiveSplit") and handles created by the owner | Speedrun-timer collision | name-check.md |
| Landing shows "sample data", disclaimer, privacy note, "Paid plans aren't open yet. Nothing is charged." | Honest fake door | VALIDATION_PLAN.md §7 |
| Owner has decided founding-price terms (lifetime or 12 months) | Can't say "founding" otherwise | PRICING.md §7 |
| `?src=` links prepared per channel; a manual post log (date, channel, link, rules checked Y/N) | Attribution | MARKETING_PLAYBOOK.md §5 |
| Shorts 1–3 from CONTENT_SCRIPTS.md recorded on the built UI and checked against it | Real flows only | CONTENT_SCRIPTS.md |
| Rules read for every community on the list; mod replies saved | Community rules | MARKETING_PLAYBOOK.md §4 |

If Reddit/forum rules forbid links, the plan still runs: those days become comment-only days, and the success
signal becomes "useful answer, no link". Do not look for loopholes.

## 3. Day-by-day plan
| Day | Task | Channel | Asset | Success signal |
|---|---|---|---|---|
| 1 | Publish profiles (bio: "After-the-show consignor statements from your Whatnot weekly report. Independent tool, not affiliated with Whatnot, Inc."). Post short #1 (upload → every statement). Reply to every comment by hand | TikTok, IG Reels, YT Shorts | Script D1 + hook H1 | `landing_view` from `src=tiktok/ig/yt` > 0; `demo_started` from shorts ≥ 1 |
| 1 | Read r/whatnotapp, r/sportscards, CU forum rules; message mods asking whether a maker post with a demo link is allowed | Reddit, CU forum | None (a polite mod message) | Written answer from mods (yes/no both count) |
| 2 | Answer 3–5 existing questions about consignor splits, co-host payouts or refunds after payout. No link | Reddit (allowed subs), CU forum | Plain-text answers using split math on sample numbers | Replies/upvotes on answers; zero removals |
| 2 | Post short #2 (change a split, watch it recalc) | TikTok, IG, YT | Script D2 + hook H4 | `split_rule_changed` sessions with short `src` ≥ 1 |
| 3 | Value post: "80/20 on gross vs after fees: same sale, two payouts", worked example labelled sample; demo link only if the rules allow, with "I'm building this" | The one subreddit whose mods said yes (else skip the link) | Text post + statement screenshot (sample) | Comments asking "what tool is that?" or about their own rule; `landing_view` from that `src` |
| 4 | Post short #3 (late refund clawback). Pin a comment explaining what "clawback" means on a statement | TikTok, IG, YT | Script D3 + hook H2 | `statement_viewed` / `demo_started` ≥ 50% for short traffic |
| 4 | Reply in yesterday's thread; log every objection verbatim (no usernames) | Reddit / CU | Objection log | ≥ 3 objections captured |
| 5 | Builder feedback post: "I built a consignor-statement tool for Whatnot sellers; what's confusing?" | r/SideProject (verify rules) | Text + 20-s demo clip | UX feedback items; tag `src=reddit_builders` and keep out of ICP reads |
| 5 | Post short #4 (ties-out badge) | TikTok, IG, YT | Script D4 + hook H6 | `cta_demo_click` / `landing_view` vs days 1–4 |
| 6 | Contribute to an existing Whatnot thread on CU forum with a concrete answer on paying consignors after a refund; link only if allowed and asked | CU forum | Plain-text answer | Answer stays up; any reply/question |
| 6 | Post short #5 (PDF statement you can send a consignor) | TikTok, IG, YT | Script D5 + hook H8 | `export_pdf` sessions ≥ 1 |
| 7 | Review: funnel by `src` (MARKETING_PLAYBOOK.md §5), top hook, objections. Decide which 2 formats to keep for week 2. Fix the single biggest drop-off in copy only | Owner notes | Week-1 review table | Review written; next week's 3 posts chosen from data, not taste |

Effort: about 60–90 minutes a day for one person. Video production is screen capture + voiceover, no filming.

## 4. Content pieces needed
| Asset | Type | Priority | Ready by |
|---|---|---|---|
| D1–D5 short videos (9:16, 10–25 s) | Screen recording + VO | Must (D1–D3), Nice (D4–D5) | Day 0 / Day 4 |
| Split explainer post with worked sample math | Text + 1 screenshot | Must | Day 2 |
| Bio + link-in-bio page = landing with `src` | Profile | Must | Day 0 |
| Pinned FAQ comment ("Is this Whatnot's?" "Do you need my login?" "What does it cost?") | Text | Must | Day 1 |
| Sample PDF statement (synthetic) for screenshots | Export from demo | Nice | Day 5 |
| Objection log + post log | Owner notes (private) | Must | Day 1 |

## 5. Ethical rules (non-negotiable)
1. **No spam.** One post per community per week at most; never the same text across many subs on one day.
2. **No fake engagement.** No sockpuppets, purchased followers/views/upvotes, engagement pods, or friends asked to
   like/comment on cue. No fake "customer" comments.
3. **No automation of interactions.** Every reply, comment and message is written and sent by the owner by hand.
   No bots, auto-DMs, auto-follow, scheduled comment tools.
4. **Disclose you're the maker** every time the product or a link appears: "I'm building this; it's a prototype."
5. **Respect community rules.** Read the rules first, ask mods when unclear, follow removals without reposting.
6. **No cold DMs** and no scraping of member lists or usernames. Reply to DMs only when someone writes first.
7. **Honest content:** synthetic sample data on screen and labelled; no testimonials, user counts, logos, ratings or
   implied Whatnot partnership; disclaimer "Independent tool, not affiliated with Whatnot, Inc." in every caption/bio.
8. **Data:** never ask for Whatnot credentials, a seller's real CSV in public, or consignor names.

## 6. Risks and mitigations
| Risk | Mitigation |
|---|---|
| Subreddits forbid self-promotion → almost no Reddit traffic | Comment-only help still builds the account; lean on shorts + CU forum; don't judge demand until 150+ sessions |
| Shorts reach collectors/buyers, not sellers with consignors | Hooks name the seller's job ("your consignors", "Monday payout"); read ICP share of reservations, not views |
| Builder traffic inflates numbers | Separate `src=reddit_builders`; exclude from the decision |
| Recorded UI differs from shipped UI after changes | Re-record before posting; scripts cite synthetic fixture values computed by `src/core` on 2026-11-30 |

## 7. Next steps
Owner: clear the Day-0 gate, create handles under the final name, record D1–D3, send mod messages. Decision on day 7:
keep/cut formats by `demo_started` and `statement_viewed` per `src`; reach the 300-session decision point later.
