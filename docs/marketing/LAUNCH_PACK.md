# LAUNCH PACK: ShowSplit (working name, no rebrand)

> Launch Content agent · 2026-12-02 · Drafted with `marketing:draft-content`, checked with `marketing:brand-review`.
> Reuses POSITIONING, CONTENT_SCRIPTS, MARKETING_PLAYBOOK, ORGANIC_LAUNCH_PLAN, REAL_DATA_ACQUISITION, BRAND_SHORTLIST §3–4.
> **Status: drafts only. Nothing posted, no one contacted, no account created.** The owner posts by hand, as themself.

**Facts every asset must respect.** Public demo uses SYNTHETIC data only. Uploading real files is turned off on the
public demo. "Compatibility with real Whatnot files is still being validated." Primary CTA: **"Try the live demo"**.
Secondary: "Get early access — $9.99/month" (planned price, pre-launch, nothing charged). **The early-access list is
CLOSED** until the owner approves storage: no asset links to a signup form; interest goes to a reply/DM the owner handles.
Lead line: **"One Whatnot report in. Every consignor statement out."** Footer where relevant:
*Independent tool, not affiliated with Whatnot, Inc. Sample data. Not accounting or tax advice.*
https://showsplit-demo.vercel.app = the public demo URL; every link carries `?src=<channel>` (table in §5).

## 1. Demo video scripts (9:16, screen recording of the public demo, corner tag "Sample data" throughout)
Rules: record only the live public demo (synthetic workspace). Check every label and number against the screen before
recording; if the UI differs, the UI wins. On-screen text ≤ 7 words, ≥ 1.5 s. VO optional (owner's voice, captions on).
End card (2 s, all videos): **"Try the live demo"** · ShowSplit · small: "Sample data. Independent tool, not affiliated
with Whatnot, Inc." Reference frames: `docs/audit/screenshots/v2b-mobile-landing-teaser.png`,
`v2b-*-overview-this-week.png`, `v2b-*-overview-batch-closed.png`, `v2-*-loop-marcus.png`, `v2b-*-statement-history.png`,
`v2-*-rule-history.png`, `v2-*-draft-blocked.png`, `v2-*-closed-partial.png`.

### V1. "Monday close" — one report in, every statement out (22 s)
| Sec | Record (real UI) | On-screen text | Optional VO |
|---|---|---|---|
| 0–2 | Landing hero: "One Whatnot report in. Every consignor statement out." | "Monday. Every consignor waiting." | "Monday. Every consignor wants their statement." |
| 2–4 | Tap **Try the live demo** | "Sample data, no account" | "This is the live demo, with sample data." |
| 4–9 | Overview → **This week** panel: consignors with statements ready | "This week, at a glance" | "This week's panel shows who's ready." |
| 9–14 | Tap **Close all ready statements through Sun, Nov 15** → closed state | "Close the week. One tap." | "One tap closes every ready statement through Sunday." |
| 14–20 | Open Marcus R. (sample) statement: opening → closing balance | "Every consignor. One statement." | "And each consignor gets a statement with a running balance." |
| 20–22 | End card | "Try the live demo" | "Try the live demo." |

### V2. "Refunded after you paid" — Marcus statement #2 (24 s)
| Sec | Record (real UI) | On-screen text | Optional VO |
|---|---|---|---|
| 0–2 | Marcus R. (sample) statement #2 header | "Refunded after payout?" | "A card got refunded after I'd paid my consignor." |
| 2–6 | Opening balance **$842.73**, labelled as carried from statement #1 | "Opening: $842.73 from #1" | "Statement two opens with last week's closing balance." |
| 6–12 | Line SYN-41013: late refund **−$39.28** (red), linked to the original sale | "Late refund: −$39.28" | "The late refund lands here, linked to the original sale." |
| 12–16 | Payment line **−$842.73** (recorded by the seller) | "Payment recorded: −$842.73" | "The payment I made is recorded. It doesn't move money." |
| 16–20 | Closing balance **$1,209.81** | "Closing: $1,209.81" | "Closing balance: twelve oh nine eighty-one." |
| 20–22 | Tap **Export PDF** (then flash **Export CSV**) | "PDF or CSV" | "Export it as a PDF or a CSV." |
| 22–24 | End card | "Try the live demo" | — |

### V3. "Statements don't drift" — versions and unknown costs (20 s)
| Sec | Record (real UI) | On-screen text | Optional VO |
|---|---|---|---|
| 0–2 | Split rule editor for a sample consignor | "Changed a split?" | "What happens when you change a split?" |
| 2–7 | Save a new split → rule history shows a **new dated version** | "New split = new dated version" | "It becomes a new dated version." |
| 7–10 | Statement history with the note **"Closed statements never change"** | "Closed statements never change" | "Weeks you already closed stay as they were." |
| 10–15 | Draft statement with an item whose cost is unknown → **NOT FINAL** badge | "Unknown cost = NOT FINAL" | "If an item's cost is unknown, the statement says NOT FINAL." |
| 15–18 | Helper text **"Unknown is not $0"** and the **Set $0** button | "Unknown is not $0" | "Unknown isn't zero. You decide, then it can close." |
| 18–20 | End card | "Try the live demo" | — |

Captions (all three): "[hook]. I'm building this; it's a prototype with sample data. Try the live demo: https://showsplit-demo.vercel.app?src=<ch>.
Independent tool, not affiliated with Whatnot, Inc." Hashtags (max 4): #whatnotseller #consignment #sportscards #cardshop.

## 2. Five short posts (X / Threads / LinkedIn; owner may trim for X's limit)
**P1. Problem → batch close (V1 clip or `v2b-desktop-overview-batch-closed.png`)**
> Your Whatnot weekly report has every sale. It doesn't have a consignor column.
> I'm building ShowSplit: one Whatnot report in, every consignor statement out. In the demo, "This week" shows who's
> ready, and one button closes every ready statement through Sunday.
> Sample data only. Try the live demo: https://showsplit-demo.vercel.app?src=x
> Independent tool, not affiliated with Whatnot, Inc.

**P2. Late refund (V2 clip or `v2-desktop-loop-marcus.png`)**
> A card gets refunded after you've already paid the consignor. Where does that go?
> In the demo's sample statement #2: opening $842.73 carried from #1, late refund −$39.28 linked to order SYN-41013,
> payment recorded −$842.73, closing $1,209.81. The paid week isn't reopened.
> Try the live demo (sample data): https://showsplit-demo.vercel.app?src=threads

**P3. Split changes (V3 first half or `v2-desktop-rule-history.png`)**
> "We changed my split last month. Did that change what you already paid me?"
> In ShowSplit a split change is a new dated version. Closed statements never change; later changes show up as
> corrections on the next statement.
> I'm building this, prototype with sample data: https://showsplit-demo.vercel.app?src=x

**P4. Unknown cost (V3 second half or `v2-desktop-draft-blocked.png`)**
> A blank cost cell is not $0. Treating it like $0 quietly changes a consignor's payout.
> So the demo marks that statement NOT FINAL until you enter the cost or deliberately click "Set $0".
> Try the live demo: https://showsplit-demo.vercel.app?src=threads · Independent tool, not affiliated with Whatnot, Inc.

**P5. LinkedIn maker note (`v2b-desktop-overview-this-week.png`)**
> I'm building a small tool for Whatnot sellers who sell on consignment.
> The weekly job: take the Weekly Orders Report, work out each consignor's share, handle refunds that arrive a week
> late, and send a statement that matches what was paid.
> ShowSplit does that from one report: a statement per consignor, opening and closing balances, every line tied to an
> Order ID, exports to PDF/CSV. It's pre-launch. The public demo runs on synthetic data, and compatibility with real
> Whatnot files is still being validated, so uploads are off.
> Planned price: $9.99/month; nothing is charged now. Try the live demo: https://showsplit-demo.vercel.app?src=linkedin
> If you pay consignors and want to help test with a real (anonymised) week, reply or message me.
> Independent tool, not affiliated with Whatnot, Inc. Not accounting or tax advice.

## 3. Community post (Whatnot / card-seller communities)
**Before posting: verify the community's current rules and ask the mods first** (REAL_DATA_ACQUISITION §1). Post only
with a written yes; if links aren't allowed, drop the link and keep the question. One post per community. Never ask
for files in the thread.
> **Title:** How do you handle a refund that lands after you've paid the consignor?
> Question first, disclosure below. When a consigned card is refunded the week after payout,
> I've seen three approaches: deduct it from the next payout, ask for money back, or absorb it. The part that seems to
> cause arguments is the statement: the consignor sees a smaller number with no explanation.
> What works for you? Do you write your split as % of sale price or % after Whatnot fees?
> Disclosure: I'm the maker of ShowSplit, a pre-launch tool (not affiliated with Whatnot, Inc.) that builds consignor
> statements from the Weekly Orders Report, carrying late refunds to the next statement. The demo uses sample data
> only; real-file support is still being validated. [If mods allow links:] https://showsplit-demo.vercel.app?src=reddit_<sub>
> Honest feedback welcome, including "I'd never use this".

## 4. Volunteer message (one anonymised Weekly Orders Report; 1:1 only)
Use only with sellers the owner already knows, or people who publicly opted in (e.g. replied "happy to help").
**No public form, no cold DMs, one follow-up at most.** The owner handles every reply personally; steps in
REAL_DATA_ACQUISITION §3–5 (export, anonymise, consent "I agree", local storage outside the repo, delete within 14 days).
> Hi, I'm a solo maker building ShowSplit, a pre-launch tool (not affiliated with Whatnot) that turns a Weekly Orders
> Report into consignor statements. I've only tested it on sample files. Could you share one week's report, anonymized
> with my short guide? In return: free early access, plus statements for your consignors from that file. I never ask for
> passwords, API tokens or bank info. I open the file only on my own computer to test the tool, delete it within 14 days
> and never share it.

Follow-up (once, 5+ days, only if they replied or opted in):
> Checking once, no pressure: if you'd rather not share a file, a quick "no" is fine and I won't follow up again.

Owner must define "free early access" before sending (suggestion: free use until paid plans open, no card).

## 5. Seven-day organic calendar
Early-access list is closed: intent is read from **demo depth + replies/DMs**, not signups. `pricing_cta_click` counts
as price interest only. Tags: `x`, `threads`, `linkedin`, `tiktok`, `ig`, `yt`, `reddit_<sub>`, `fb_<group>`, `discord_<server>`.

| Day | Channel | Asset | CTA | Success signal (events per `src`) |
|---|---|---|---|---|
| 1 | X + Threads | P1 + V1 | Try the live demo | `landing_view` > 0; `cta_demo_click`/`landing_view` noted as baseline |
| 1 | Communities (mods) | Mod message asking if §3 is allowed | — (no link) | Written yes/no from each mod |
| 2 | TikTok / IG Reels / YT Shorts | V1 | Try the live demo (link in bio) | `demo_started` ≥ 1 from short `src` |
| 3 | X + Threads | P2 + V2 | Try the live demo | `statement_viewed`/`demo_started` ≥ 50% |
| 3 | Shorts | V2 | Try the live demo | `export_pdf` ≥ 1 from short `src` |
| 4 | LinkedIn | P5 | Try the live demo; reply/DM to help test | `landing_view` (`linkedin`); volunteer replies (count, no names) |
| 4 | The one community whose mods said yes | §3 post | Feedback; link only if allowed | Substantive replies; post stays up |
| 5 | X + Threads | P3 + V3 | Try the live demo | `statement_viewed`; depth (`split_rule_changed`) |
| 5 | Shorts | V3 | Try the live demo | `statement_viewed`/`demo_started` |
| 6 | X + Threads | P4 | Try the live demo | `pricing_cta_click` (price interest), `export_pdf` |
| 6 | 1:1 (known sellers / opt-ins only) | §4 message | Reply with "I agree" + file | ≥ 1 yes to share one file |
| 7 | Owner notes | Week review per `src` | — | Funnel table written; keep 2 formats, cut the rest |

Funnel per `src`: `landing_view` → `cta_demo_click` → `demo_started` → `statement_viewed` → `export_pdf` →
`pricing_cta_click`. Plus manual log: replies, DMs, objections (verbatim, no usernames).

## 6. No-call distribution strategy
- **Channels, in order:** owned short posts (X, Threads, LinkedIn) and Shorts first (no permission needed) → one
  community post per approved community (after mod yes) → 1:1 volunteer asks only to known sellers/opt-ins.
- **Sequence:** each day one problem, one real UI clip, one CTA. Same asset is adapted per channel, never pasted into
  several communities on one day.
- **Replies, async:** the owner answers by hand within 24 h, in text. FAQ bank: CONTENT_SCRIPTS §3, updated: "How much?"
  → "Planned $9.99/month. Pre-launch, nothing is charged, and the early-access list isn't open yet." "Can I try my file?"
  → "Not on the public demo; uploads are off while real-file compatibility is validated. If you'd help test one
  anonymised week, message me." Anyone interested in access: note handle in a private log; contact when the list opens.
  No calls offered; if someone asks for one, offer a written walkthrough or a recorded clip instead.
- **Measure:** funnel above per `src`, replies, volunteer yes count, objections. Views/likes are logged but are not
  success metrics.
- **Stop / continue rule (after 7 days):** continue a channel if it sent ≥ 1 session reaching `statement_viewed` *or* a
  substantive reply from a consignment seller; cut a channel with views but zero `demo_started`. Stop the community
  track at once on any mod objection or removal. Pause all posting if the demo breaks or shows anything that
  contradicts this pack. Real-data track succeeds at ≥ 1 anonymised file received with consent.

## 7. Owner approval checklist (before anything is posted)
- [ ] Public demo URL live; synthetic data only; uploads off; notice "Compatibility with real Whatnot files is still being validated" visible
- [ ] Early-access form stays closed (or storage approved and opened); no asset links to a form
- [ ] Every clip recorded from the live demo; numbers match screen ($842.73, −$39.28 SYN-41013, −$842.73, $1,209.81, "Sun, Nov 15")
- [ ] "Sample data" tag on every video; no real seller, buyer or consignor data visible
- [ ] Disclaimer "Independent tool, not affiliated with Whatnot, Inc." in captions/bios; no Whatnot logo or UI
- [ ] No testimonials, user counts, time-saved or money claims ("save money", "earn more"), "official", "automatic payouts"
- [ ] Price phrased as planned, nothing charged; "free early access" terms decided before §4 is sent
- [ ] `?src=` links built per channel; manual post log ready (date, channel, link, rules checked Y/N)
- [ ] Community rules re-read and mod yes saved for each community post
- [ ] Volunteer message sent only 1:1 to known sellers/opt-ins; storage and 14-day deletion plan ready (outside repo)
- [ ] Owner posts by hand from own accounts; no automation, no cold DMs, no paid engagement
