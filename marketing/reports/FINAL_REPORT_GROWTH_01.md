# Growth operation 01 — final report

**Status: ORGANIC_CAMPAIGN_READY_FOR_APPROVAL** · 2026-12-02 · demo code `b89b262` · cost R$0 · nothing published.

## 1. Produced (files exist in `marketing/`)
| # | Deliverable | Where | Evidence |
|---|---|---|---|
| 1 | Verified community map: 23 communities, posting verdict each (4 "post after mod OK", 13 comment-only, 6 do-not-post) | `research/COMMUNITY_MAP.md` | URLs, rule quotes or "not readable", VF/SNIPPET labels |
| 2 | Pain research: 30 discussions (16 VF, 14 snippet), 40 keywords (volume not measured), 16 content ideas | `research/PAIN_DISCUSSIONS_AND_KEYWORDS.md` | Source URL per row |
| 2b | 28 creators, 25 reference pieces, 8 patterns, 11 original structures, 15 hooks | `research/CREATORS.md`, `research/CONTENT_INTELLIGENCE.md` | Counts as seen on 2026-12-02; estimates labelled EST |
| 3 | **7 videos**, 1080×1920, 30 fps, H.264 + silent AAC, 15.4–20.8 s, hook at 0 s, captions, end-card CTA | `videos/*.mp4`, covers, `videos/qa/` contact sheets | Recorded from the live demo by `videos/src/build.cjs` (CDP screencast, real taps/scrolls) |
| 4 | **5 carousels** (32 slides, 1080×1350) | `carousels/c1…c5/` | Real element screenshots `assets/ui/*.png` |
| 5 | Captions: 7 × (Instagram, TikTok, YouTube title + description), 5 carousel captions, 3 community texts + mod request + answer bank, founder post, volunteer message | `captions/` | — |
| 6 | 7-day calendar (Dec 3–9, ET), 32 rows: ID, media, platform, caption, CTA, time, tracked URL, hypothesis, metric | `calendar/CALENDAR_WEEK_01.{csv,md}` (generator `build_calendar.py`) | — |
| 7 | Distribution process + guardrails + attribution limits | `distribution/DISTRIBUTION.md` | — |
| 8 | Tracked link registry: 34 links (`src` + UTMs) | `distribution/LINK_REGISTRY.csv` | Sample link → 200 |
| 9 | Learning system: post log (NA ≠ 0), scoring, decision rules, review script | `analytics/LEARNING_LOOP.md`, `POST_LOG.csv`, `weekly_review.py` | Script smoke-tested on fake data (not committed) |
| 10 | Connections needed | `distribution/DISTRIBUTION.md` §1 and §4 below | — |
| 11 | Commercial validation plan (evidence ladder 0–6, async, no calls, no files) | `strategy/COMMERCIAL_VALIDATION.md` | — |
| 12 | Growth readiness check, interest form spec, approval batch | `strategy/GROWTH_READINESS.md`, `strategy/INTEREST_FORM_SPEC.md`, `distribution/APPROVAL_BATCH_01.md` | — |

## 2. Verified
- **Live site:** all routes 200; every video flow ran on the live demo today.
- **Vercel:** Pro **trial active until 2026-12-16 11:50 UTC** (team API: `status: trialing`).
- **Analytics ingestion:** labelled visit `src=growth_readiness_check` (~16:40 UTC) → `view` 200, `cta_demo_click` and
  `demo_started` 200 with `src` attached. **Not verified:** that they show in the dashboard (no read API; owner check).
  The analytics script skips automated browsers, so our recordings didn't pollute data.
- **Social accounts:** none verified. Higgsfield TikTok connector present, **0 accounts linked**. No YouTube, Instagram,
  Reddit, Facebook or Discord integration exists in this environment.
- **Automations tested:** none could be. No publishing integration is connected; no persistent runner is authorised.
  Tested locally only: the video recorder/compositor, the carousel renderer, the calendar generator and the review script.
- **Agents:** two research agents (Marketing Intelligence role) ran with web tools. Both hit the usage limit, were
  resumed, and completed. BossADS `marketing-intelligence` agent now has a ShowSplit mode
  (`.agents/showsplit-marketing.md`, + WebSearch/WebFetch). The Motion Director pipeline was not used: the brief called
  for real UI footage, so a lighter recorder was written.
- **find-skills:** searched 5 categories (organic social, trend research, short video, distribution, analytics). Nothing
  installed: local skills already cover them and the candidates were low-adoption or need paid scraping APIs.

## 3. Findings that matter for growth
- Late-refund and "net vs gross" content get the most engagement in seller content; nobody covers consignment from the
  settling seller's side (research/CONTENT_INTELLIGENCE.md). Week 1 leads with those.
- Reddit couldn't be read by any agent (blocked); its rules are unverified, so Reddit is comment-only.
- Whatnot-specific consignment threads are thin (4 found); much pain evidence comes from eBay/auction consignment, so
  transfer to Whatnot is an inference.
- Landing page scrolls sideways by 6–21 px on 360–375 px phones (proposal P-01; not fixed).

## 4. Blocked — needs you
1. **Approve batch 01** (`distribution/APPROVAL_BATCH_01.md`) and tell me which accounts exist (handles).
2. **Business contact email** for /privacy and /terms.
3. **Interest collection:** pick Neon Free (A) or Google Form/Tally (B). Until then, CTA = "Try the live demo" only.
4. **Revoke the automation-bypass secret** (Vercel → showsplit-demo → Settings → Deployment Protection).
5. **Confirm the dashboard** shows `demo_started` with `src = growth_readiness_check`.
6. **Vercel after Dec 16:** decide on Dec 14 with real numbers.
7. **Optional automation:** link TikTok in Higgsfield, or authorise YouTube/Meta APIs plus a scheduled weekly run.
   Without those, you post manually (~15 min/day) and paste numbers weekly.
8. **Optional P-01** mobile overflow fix (tiny CSS change + redeploy).
