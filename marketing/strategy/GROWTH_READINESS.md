# Growth readiness check (Phase 01)

Checked 2026-12-02, 14:20–16:45 UTC, against https://showsplit-demo.vercel.app (code `b89b262`, repo HEAD `2daca24`).
Method: curl, Playwright/Chromium, Vercel REST API (read-only; the proxy-injected token). **Nothing was provisioned,
no account was created, no setting was changed.**

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Landing + demo work | **PASS** | `/`, `/app`, `/app?demo=1`, `/privacy`, `/terms`, `/brand/og.png` → 200 in 0.2–0.4 s. All 7 demo flows in `marketing/videos/` were recorded live today (overview, batch close, late refund, split versions, unknown costs, Order IDs, fees) |
| 1b | Mobile layout | **MINOR ISSUE** | On 360 px and 375 px wide phones the landing's sample statement table is 381 px wide, so the page scrolls sideways by 6–21 px. 390 px is fine. Proposal P-01 below (not fixed: dev is frozen) |
| 2 | Vercel Pro trial | **ACTIVE, ends 2026-12-16 11:50 UTC** | Team `Awua`: `plan: pro`, `status: trialing`, trial 2026-12-02 08:00 → 2026-12-16 11:50 UTC. `analyticsSampleRateInPercent: 100`. No cancellation scheduled. **Action:** decide by Dec 15 (see below) |
| 3 | Funnel events reach Vercel Web Analytics | **INGESTION PASS / DASHBOARD UNVERIFIED** | A browser visit to `/?src=growth_readiness_check&utm_source=readiness&utm_medium=test&utm_campaign=readiness_check` at ~16:40 UTC sent `view` (200) and custom events `cta_demo_click`, `demo_started` (200) with `ed.src = growth_readiness_check`. Vercel has no public read API for Web Analytics, so **only you can confirm they appear** in Dashboard → showsplit-demo → Analytics → Events |
| 3b | Automated traffic | Excluded by design | The analytics script skips `navigator.webdriver`/Headless browsers. Our recordings (`src=internal_recording`) did not pollute the data |
| 4 | Free, safe interest collection | **DECISION NEEDED** | The 5-field form already exists in code (email, sells on Whatnot, consignors, would pay $9.99, volunteer) but is closed: storage is a local JSONL file that Vercel discards. Options below |
| 5 | Business contact email for /privacy and /terms | **NEEDED FROM YOU** | Both pages say "contact details will be published here before the early-access list opens" |
| 6 | Unneeded bypass secret | **REVOKE** | Project `showsplit-demo` holds 1 `automation-bypass` secret (created 2026-12-02 12:28 UTC). The site is public (no Vercel Authentication), so it has no use. Value not read or shown |

## 2. Vercel trial: what happens and what to decide
- Until **2026-12-16 11:50 UTC** the project runs on Pro: commercial use allowed, Web Analytics custom events available.
- After that, either Pro is billed (US$20/month per seat, per Vercel's public pricing; confirm in Settings → Billing), or the
  team falls back to Hobby. On Hobby: (a) the terms say personal, non-commercial use, which a product campaign is not;
  (b) custom events (`demo_started`, `statement_viewed`…) are a Pro feature, so the funnel would go dark and only page
  views per URL would remain.
- **Recommendation:** run the 7-day campaign inside the trial (Dec 3–9), review on Dec 10–11, and decide on Dec 14 with
  real numbers: pay Pro only if at least one qualified seller showed concrete interest. This is your decision; R$ 0 is
  spent until then.

## 3. Confirm the analytics dashboard (2 minutes, you)
1. vercel.com → team Awua → project **showsplit-demo** → **Analytics**.
2. Date range "Today". In **Events**, look for `demo_started`. Open it and check the `src` property shows
   `growth_readiness_check`.
3. Check whether the panel offers **UTM parameters** or **Referrers** filters. Reply with what you see.
**Attribution rule we will use:** per-content attribution relies on the `src` property that the app attaches to every
custom event (kept for the whole tab). UTM tags only appear on the landing page view (the app strips them on the next
page), so UTMs alone do **not** attribute demo starts to a post. Every tracked link therefore carries both `src` and UTMs
(see `distribution/LINK_REGISTRY.csv`).

## 4. Interest collection: options (nothing provisioned)
| Option | Time to live | Cost | Data location | Code change | Risk |
|---|---|---|---|---|---|
| **A. Neon Free via Vercel Marketplace** (recommended for durability) | ~1–2 h: you approve and connect Neon in Vercel (Storage → Create → Neon, Free plan), then I add a ~40-line Postgres adapter for `src/server/store.ts`, set `LIVESPLIT_INTEREST_OPEN=1` and `NEXT_PUBLIC_LIVESPLIT_INTEREST_OPEN=1`, redeploy, run the e2e suite | US$0 on Neon Free (limits on neon.com/pricing; check before connecting) | Neon (US region chosen at creation) | Yes, small, already designed for (`docs/architecture/DATA_MODEL.md`) | Low; keeps the existing honeypot, rate limit, same-origin check and deletion endpoint |
| **B. Google Form or Tally (free) linked from posts** | ~15 min: you create the form in your own account with the 5 questions in `strategy/INTEREST_FORM_SPEC.md`, send me the link | US$0 | Google/Tally | None for posts; a one-line link on the landing would need a deploy | Medium: third-party processor must be named on /privacy; less control over spam and deletion |

Both options require, **before any form goes live**: (1) the business contact email in /privacy and /terms; (2) /privacy
updated to say what is collected, why, where, retention and how to delete. Until then every CTA stays **"Try the live
demo"** and interest is read from replies and DMs (manual log), never from a form.

## 5. Revoke the bypass secret (you, 1 minute)
vercel.com → showsplit-demo → **Settings → Deployment Protection → Protection Bypass for Automation** → delete the
existing secret. Don't paste it anywhere. Nothing in the repo or in our tests depends on it now that the site is public.
If you want me to do it through the API instead, say so explicitly.

## 6. Proposals (not implemented, need your approval)
- **P-01 Mobile overflow (acquisition-relevant).** Wrap the landing's sample statement table in a horizontally
  scrollable container or let the "Order" column wrap, so 360–375 px phones don't scroll sideways. Social traffic is
  mostly phones. ~5-line CSS change + e2e run + redeploy.
- **P-02 Open the list** with option A or B above once you send the contact email.
