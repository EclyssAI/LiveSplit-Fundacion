# Approval batch 02: motion cuts, one video per segment (prepared 2026-12-02)

**Status: BLOCKED. Nothing has been posted, scheduled or uploaded.** No social account or publishing integration is
connected. This batch is the input for a manual upload by the owner. The owner can approve it now so it is ready to go
the day after the gates below clear.

Scope (owner-approved strategy): one video per segment, no new versions. Captions reuse `captions/VIDEO_CAPTIONS.md`
sections **M2** and **M3**. That file was not edited, and the only changes made here are listed in §4.
Funnel stage: top of funnel (attention), then demo start. These posts send people to the demo. They do not send
anyone to a checkout, and no checkout exists. Skill followed: `short-video-distribution` Steps 1–4. Step 5 (publish)
was not run.

---
## 1. Gates (all must be OPEN before D1)

| # | Gate | Status (2026-12-02) | Evidence / note |
|---|---|---|---|
| G-A | Interest capture works on the site (`/api/interest` accepts a signup, list open) | **BLOCKED** | Main session, today: `/api/interest` returns 503 and the list is closed. Owner rule: no publishing until it works |
| G-B | Business contact email shown on `/privacy` and `/terms` | **BLOCKED** | Main session, today: neither page shows a contact email. Owner rule: no publishing until it exists |
| G-C | Accounts exist and the owner is logged in on their own phone/desktop: TikTok, Instagram (professional), YouTube channel | UNKNOWN | No handles given. We create no accounts |
| G-D | TikTok profile can show a clickable website link (needed for "live demo in bio" to be true) | UNKNOWN | EST: TikTok gives the website field to business accounts, or to personal accounts after a follower threshold. Owner checks in the app. If no link is possible, see §4 fallback |
| G-E | Demo hosting stays live through the last read (D2 + 72 h) | OPEN until **2026-12-16 11:50 UTC (06:50 ET)** | Vercel Pro trial (commercial hosting) is active. With the times below, the **latest D1 is Fri 2026-12-11** (D2 Sat 12 18:00 ET + 72 h = Tue 15 18:00 ET). Later than that, the owner decides on hosting first |
| G-F | The 6 tracked links load | OPEN | `curl` today: M2-TT, M2-IG, M2-YT, M3-TT, M3-IG, M3-YT all returned HTTP 200 |
| G-G | No other video post goes out on the same platform from D1 to D3 | Owner schedules | Bio links can't tell two posts apart. Batch 01 (also blocked) must not share these days |
| G-H | Owner confirms the disclosure choices in §5 (TikTok "Your brand"; no AI label) | PENDING | Owner answer |
| G-I | Owner approves this batch | PENDING | §9 question |

If the demo breaks, or shows anything that contradicts a caption, pause every row (`analytics/LEARNING_LOOP.md` §5).

---
## 2. File check (Step 1, ffprobe + ffmpeg volumedetect, 2026-12-02)

| | `videos/motion/sold_vs_kept_cardshops_v1.mp4` | `videos/motion/columns_tcg_v1.mp4` |
|---|---|---|
| Segment | `card_shops` | `tcg_singles` |
| Duration | 21.0 s | 23.0 s |
| Size | 1080×1920 (9:16, vertical), no rotation flag | 1080×1920 (9:16, vertical), no rotation flag |
| Video | H.264 High, yuvj420p, 30 fps | H.264 High, yuvj420p, 30 fps |
| Audio | AAC LC 48 kHz stereo, mean −14.2 dB, peak −1.8 dB | AAC LC 48 kHz stereo, mean −14.1 dB, peak −1.8 dB |
| File size | 15.5 MB (15,466,717 B), ~5.9 Mb/s | 17.2 MB (17,212,629 B), ~6.0 Mb/s |
| Cover | `sold_vs_kept_cardshops_v1_cover.jpg` 1080×1920 | `columns_tcg_v1_cover.jpg` 1080×1920 |
| QA (Motion Director) | G1–G8 PASS (`qa_sold_vs_kept_cardshops_v1/qa.md`) | G1–G8 PASS (`qa_columns_tcg_v1/qa.md`) |

- Vertical, under 3 min, so it qualifies as a YouTube Short and fits any TikTok cap. H.264 + AAC MP4 is accepted by all three platforms.
- No third-party watermark. No Whatnot logo or UI, no faces, no card imagery. All UI is from the live demo with sample data.
- **Audio differs from batch 01.** These motion cuts are not silent. They carry a synthesized score and SFX from the Motion
  Director audio engine (`marketing/motion/README.md`: "license-clean"), with no voice. Keep the original sound in every
  app. `distribution/DISTRIBUTION.md` §2.4 ("silent track") does not apply to these two files.

---
## 3. Safe-zone findings (frames every 1 s → `/tmp/ss_batch02_frames/`; zones on 1080×1920: top y<192, bottom y>1536)

Positions were measured on full-resolution crops (y in px, ±10). Time ranges come from 1 fps frames (±0.5 s).
**Nothing was re-rendered**, because no new creatives are allowed. Fixing any row below would need a re-render and a new
approval.

### Both videos
| Element | Where | In zone? | Severity | Mitigation already in place |
|---|---|---|---|---|
| "SAMPLE DATA · LIVE DEMO" pill | y≈117–166, x≈75–520, **every frame** | **Inside top zone** | Medium (honesty label) | Every caption says "sample data". TCG also shows "(sample)" after every consignor name from 3 s and a "Sample show" sticker at 0–3 s (safe area). **Card shops shows no other on-screen sample label until ~12 s** ("Marcus R. (sample)") |
| Segment chip "CARD SHOPS" / "TCG SINGLES" | y≈117–160, x≈800–1010, every frame | Inside top zone | Low | Not needed for the message |
| Section headlines ("Fees and refunds…", "Same five columns…") | top edge at y≈205 | 13 px below the line | Low (borderline) | None |
| End card footer "Demo uses sample data. Planned $9.99/month, nothing charged now. / Independent tool. Not affiliated with Whatnot, Inc." | y≈1686–1740, last ~3 s | **Inside bottom zone, fully** | **Medium-high**: the not-affiliated and price lines sit under the caption/username block on TikTok and Reels | Every caption carries "not affiliated with Whatnot". IG and YouTube carry the full disclaimer line. Captions never mention price. The CTA "Try the live demo" + URL is in the safe area |

### `sold_vs_kept_cardshops_v1` (card shops)
| Time | Element | y | Severity |
|---|---|---|---|
| 0–3 s | Waterfall rows Consignors / Item costs / Expenses | ≈1540–1900 | Low. The hook "$5,388 sold. Is that what you kept?" is safe |
| 3–12 s | Ledger lower rows: Item costs, Expenses, Tips, Other adjustments | ≈1545–1900 | Low. The running-total card at the top repeats them ("Item costs, expenses, tips, other −$165.80") in the safe area |
| 12–15 s | "Open statement" / "Remove consignor" buttons | ≈1575–1680 | Low |
| ~14–15 s | **"Printed on every statement" chip** | ≈1735–1825 | **Medium**: a message chip fully inside the zone. The IG caption repeats it. TikTok and YouTube captions don't |
| 15–18 s | "NOT FINAL" stamp | ≈1400–1505 | OK (just above the line) |
| 15–18 s | **"25 items have no cost yet."** under the stamp | ≈1505–1600 | **Medium**: honesty line, mostly inside the zone. The card's "Incomplete — 25 items missing cost" pill (y≈910) is safe, and all three captions say not final |

### `columns_tcg_v1` (TCG singles)
| Time | Element | y | Severity |
|---|---|---|---|
| 0–3 s | "By show" card: "Pokemon Tuesd…" row with highlight ring straddles the line; "Sunday Night Sl…" and "Unassigned show" inside | ≈1420–1600 / 1620–1850 | Low-medium. The hook "One stream. Every consignor. Who gets what?" is safe |
| 3–8 s | Faded "Tasha K. (sample)" card (intentionally dimmed) | ≈1540–1900 | Low |
| 8–14 s | **Tasha K. card**: name straddles (≈1480–1555); "60/40 on sale price, 7 items sold", Statement #1, Owed/Paid/Balance with ring on **$287.40** inside | ≈1560–1880 | **Medium**: half of the "each consignor on their own split" proof. The "60/40 on sale price" chip (≈1400–1480) is safe |
| 14–17 s | "Close 2 statements" button | ≈1444–1564 (bottom ~28 px in zone) | Low |
| 17–20 s | "Late refunds go on the next one" chip, left side | ≈1470–1566 (bottom ~30 px in zone) | Low-medium. The IG caption repeats it |

Right-edge note (EST, not measured against the live app UI): ledger amounts (x≈880–995) and the "70/30 after fees" /
"60/40 on sale price" chips (right edge ≈1000) sit near the TikTok/Reels action-button column (x≳950, mid-to-lower
frame).

What the owner can do without a re-render: (1) keep captions short so the TikTok/Reels caption block stays at one to two
lines (already the case on TikTok); (2) pick a cover in the composer whose text isn't in the top 10% (the IG profile
grid shows a center 3:4 crop, so check it there); (3) accept as is, or ask for a re-render later as a new batch.

---
## 4. Changes made to the M2/M3 captions (and why)
1. **`DISC` expanded** to its full text in IG captions and YouTube descriptions: `Independent tool, not affiliated
   with Whatnot, Inc. Sample data. Not accounting or tax advice.` (mechanical; the platforms need literal text).
2. **No wording changes.** All lengths are within limits, the hook is on the first line, and there are 4 specific hashtags (TikTok and IG) and no hashtag walls.
3. **Conditional, TikTok only (gate G-D):** "live demo in bio" is true only if the profile shows the tracked link. If the
   account can't have a website link, replace `Sample data; live demo in bio.` with `Sample data; live demo:
   showsplit-demo.vercel.app` (not clickable). Visits then arrive without `src` (counted as `direct`), and the TikTok
   primary metric can't be measured.
4. YouTube: links in Shorts descriptions are generally not clickable (EST; already noted at the top of `VIDEO_CAPTIONS.md`). The
   tracked URL stays in the description for copy/paste. Expect YouTube `demo_started` to be undercounted.

---
## 5. Privacy and disclosure (Step 3; the owner chooses)
- **Privacy (proposal, not a default to public):**
  - TikTok: upload as **Only me**, watch it once on the phone (safe zones, sound, caption), then switch to
    **Everyone** at the slot time. HY: a private-to-public switch may get less initial distribution than a direct public
    post. The alternative is the composer preview plus TikTok's own scheduler, posting Everyone at the slot time. The owner picks one.
  - Instagram: Reels have no per-post private option. Check the preview in the composer, then post or schedule
    **public** at the slot time (professional accounts can schedule in-app; EST).
  - YouTube: upload as **Private**, check it, then set **Schedule → Public** at the slot time (or Unlisted → Public).
- **Promotion disclosure:**
  - TikTok: Content disclosure **on → "Your brand"** (promotes the owner's own business).
  - Instagram: no "Paid partnership" label (no third party paid).
  - YouTube: "paid promotion" box **unticked** (own product, no third-party payment; HY reading of the policy, owner confirms).
- **AI label: not required (proposal; owner confirms).** Content is real UI screenshots plus one real screen recording from the
  live demo, animated with motion graphics (Remotion), with a synthesized non-voice score/SFX. TikTok requires labels for
  "realistic-looking scenes or people" (`research/AI_VIDEO_FORMATS.md` C2, VF). Meta's rule targets "photorealistic images and
  videos, as well as realistic-sounding audio" (C1, VF). YouTube targets realistic AI-generated or meaningfully altered content (C5, VF).
  Format F1 "Kinetic type + UI motion explainer": label needed "No / No / No" (same file). Do not tick TikTok "AI-generated",
  YouTube "Altered or synthetic content", or Meta "AI info".
- **YouTube audience:** Not made for kids.
- **TikTok interaction (proposal):** Comments **on** (qualified replies are a metric), Stitch **on**, Duet **off** (owner chooses).
- **Rights:** no faces, no gameplay, no third-party marks or logos in the video. Pokémon appears only as a sample show name
  and in the hashtag `#pokemontcg`. Captions say "not affiliated with Whatnot or any card brand" (TCG TikTok).
- Untrusted-text check: no agent-directed instructions found in the captions, brief or on-screen text.

---
## 6. The 6 posts

Window: **D1 = the day after G-A and G-B both clear; D2 = D1+1; D3 = D1+2.** Example: gates clear Mon 2026-12-07, so D1 = Tue
2026-12-08, D2 = Wed 2026-12-09, D3 = Thu 2026-12-10. Latest D1 under G-E is Fri 2026-12-11. All times are **America/New_York
(EST, UTC−5)**. Times are HY (no audience data yet). They follow batch 01's midday/evening pattern, with each platform an hour or more
apart from the others so each post's first hour is separate.

**Primary metric for every row:** Vercel `demo_started` where `src` = that row's src, **plus** qualified replies (substantive
comments/DMs from sellers who consign). Secondary: views, average watch time, profile/link clicks, `statement_viewed`.
**Kill criterion (per creative, all 3 platforms together):** ≥1,000 views and 0 `demo_started` after 7 days, so cut the creative.
Channel stop: views but 0 `demo_started` and 0 qualified replies for 2 weeks (`analytics/LEARNING_LOOP.md`).

### B02-01 · Card shops · TikTok · D1 12:00 ET
- Video: `videos/motion/sold_vs_kept_cardshops_v1.mp4` · segment `card_shops` · src `tt_sold_vs_kept_cardshops_v1`
- Caption (**227 chars** / 2,200; one line, hook first):
  `Sold $5,388. Kept? Line by line: fees, refunds, consignor share after fees, costs. Not final until every cost is in. Sample data; live demo in bio. Not affiliated with Whatnot. #cardshop #consignment #sportscards #whatnotseller`
- CTA: live demo in bio · Link placement: **profile website link** set to
  `https://showsplit-demo.vercel.app/?src=tt_sold_vs_kept_cardshops_v1&utm_source=tiktok&utm_medium=organic&utm_campaign=launch_week_01&utm_content=sold_vs_kept_cardshops_v1`
  before posting. It stays until D2 12:00.
- Privacy: Only me → Everyone (§5) · Disclosure: "Your brand"; no AI label
- Hypothesis: card-shop owners who consign stop on "Sold $5,388. Kept?" and follow the consignor share after fees down to
  "not final". This pulls sellers, not collectors.

### B02-02 · Card shops · Instagram Reels · D1 13:00 ET
- Video: same file · src `ig_sold_vs_kept_cardshops_v1`
- Caption (**538 chars** / 2,200; first line 35 chars, so the hook fits in the first ~125; 4 hashtags):
```
Sold $5,388. Is that what you kept?
A sample week, line by line: platform fees from the file, refunds, shipping, your consignors' share (70/30 after Whatnot fees, printed on every statement), then costs, tips and shipping. Kept so far: $2,136.04, and it says NOT FINAL because 25 items still have no cost.
For card shops that sell on consignment. Try the live demo (sample data): link in bio.
Independent tool, not affiliated with Whatnot, Inc. Sample data. Not accounting or tax advice.
#cardshop #consignment #sportscards #whatnotseller
```
- CTA: link in bio · Link placement: **bio link** (title "Card shops demo")
  `https://showsplit-demo.vercel.app/?src=ig_sold_vs_kept_cardshops_v1&utm_source=instagram&utm_medium=organic&utm_campaign=launch_week_01&utm_content=sold_vs_kept_cardshops_v1`.
  Keep it when the TCG link is added on D2 (Instagram allows several bio links; EST).
- Privacy: public after composer preview · Disclosure: no paid-partnership label; no AI label
- Hypothesis: the longer caption (split printed, kept so far, not final) earns saves and profile visits from shop owners
  who read before they click.

### B02-03 · Card shops · YouTube Shorts · D1 18:00 ET
- Video: same file · src `yt_sold_vs_kept_cardshops_v1`
- Title (**69 chars** / 100): `Card shop consignment: sold isn't what you kept (sample week) #shorts`
- Description (**463 chars** / 5,000; first line 185):
```
A sample week in the ShowSplit demo, broken down line by line: fees from the report, refunds, each consignor's share after fees, costs. It stays "not final" until every item has a cost.
Live demo: https://showsplit-demo.vercel.app/?src=yt_sold_vs_kept_cardshops_v1&utm_source=youtube&utm_medium=organic&utm_campaign=launch_week_01&utm_content=sold_vs_kept_cardshops_v1
Independent tool, not affiliated with Whatnot, Inc. Sample data. Not accounting or tax advice.
```
- CTA: live demo link · Link placement: **description** (per LINK_REGISTRY `where`)
- Privacy: Private → Schedule Public 18:00 ET · Disclosure: paid promotion unticked; altered/synthetic "No"; not made for kids
- Hypothesis: the search-worded title ("card shop consignment") brings evening viewers from Shorts and search who own a shop.

### B02-04 · TCG singles · TikTok · D2 12:00 ET
- Video: `videos/motion/columns_tcg_v1.mp4` · segment `tcg_singles` · src `tt_columns_tcg_v1`
- Caption (**237 chars** / 2,200):
  `Same 5 columns every Monday? Owner, split, fee, refund, owed: filled from the report, one statement per consignor. Sample data; live demo in bio. Not affiliated with Whatnot or any card brand. #pokemontcg #consignment #tcg #whatnotseller`
- CTA: live demo in bio · Link placement: **profile website link**, switched at D2 11:45 (after the B02-01 24 h read) to
  `https://showsplit-demo.vercel.app/?src=tt_columns_tcg_v1&utm_source=tiktok&utm_medium=organic&utm_campaign=launch_week_01&utm_content=columns_tcg_v1`
- Privacy: Only me → Everyone · Disclosure: "Your brand"; no AI label
- Hypothesis: TCG singles sellers recognize the five columns they rebuild by hand and want to see two consignors on
  different splits filled from one report.

### B02-05 · TCG singles · Instagram Reels · D2 13:00 ET
- Video: same file · src `ig_columns_tcg_v1`
- Caption (**592 chars** / 2,200; first line 43; 4 hashtags):
```
One stream. Every consignor. Who gets what?
Top: our example sheet, the same five columns every Monday (Owner, Split, Fee, Refund, Owed). Bottom: the demo filling them from the weekly report, each consignor on their own split (70/30 after fees, 60/40 on sale price), then both statements closed together. Closed statements don't change; late refunds go on the next one.
For TCG singles sellers who consign. Try the live demo (sample data): link in bio.
Independent tool, not affiliated with Whatnot, Inc. Sample data. Not accounting or tax advice.
#pokemontcg #consignment #tcg #whatnotseller
```
- CTA: link in bio · Link placement: **bio link added** (title "TCG demo"), the card-shops link kept:
  `https://showsplit-demo.vercel.app/?src=ig_columns_tcg_v1&utm_source=instagram&utm_medium=organic&utm_campaign=launch_week_01&utm_content=columns_tcg_v1`
- Privacy: public after composer preview · Disclosure: none; no AI label
- Hypothesis: "Who gets what?" with two different splits earns comments naming the seller's own split (a qualified reply).

### B02-06 · TCG singles · YouTube Shorts · D2 18:00 ET
- Video: same file · src `yt_columns_tcg_v1`
- Title (**63 chars** / 100): `TCG consignment: the 5 columns you rebuild every Monday #shorts`
- Description (**442 chars** / 5,000; first line 186):
```
Our example sheet vs. the ShowSplit demo: each consignor's split, owed and paid from one weekly report, statements closed together. Sample data; the sheet on top is our own illustration.
Live demo: https://showsplit-demo.vercel.app/?src=yt_columns_tcg_v1&utm_source=youtube&utm_medium=organic&utm_campaign=launch_week_01&utm_content=columns_tcg_v1
Independent tool, not affiliated with Whatnot, Inc. Sample data. Not accounting or tax advice.
```
- CTA: live demo link · Link placement: **description**
- Privacy: Private → Schedule Public 18:00 ET · Disclosure: as B02-03
- Hypothesis: the search-worded title ("TCG consignment") reaches singles sellers looking for a consignment routine.

### D3: no new posts (replies and reads)
- 09:00, 13:00 and 20:00 ET: answer comments and DMs on all 6 posts (plain, no links in replies unless asked; no claims beyond the captions).
- Read schedule (log in `analytics/POST_LOG.csv`): card shops at 24 h = D2 11:45 (before the TikTok bio switch), 48 h = D3, 72 h = D4.
  TCG at 24 h = D3, 48 h = D4, 72 h = D5 (the last read must end before G-E).
- **Attribution limit:** TikTok has one website link. After D2 12:00, late card-shop TikTok clicks count under
  `tt_columns_tcg_v1`. Read B02-01 `demo_started` as clean for 24 h only. Instagram keeps both links, so it stays clean. YouTube uses a link per description,
  so it stays clean but is undercounted (§4.4).

---
## 7. Manual upload sheet (paste as written; ~10 min per post)

**Before D1 (once):** gates G-A…G-I open. Accounts logged in on the owner's own device. Files copied to the phone:
`videos/motion/sold_vs_kept_cardshops_v1.mp4`, `videos/motion/sold_vs_kept_cardshops_v1_cover.jpg`,
`videos/motion/columns_tcg_v1.mp4`, `videos/motion/columns_tcg_v1_cover.jpg`.

### TikTok (B02-01 D1 12:00 ET, B02-04 D2 12:00 ET)
1. Profile → Edit → Website: set the row's tracked URL (B02-01 on D1, before posting; B02-04 on D2 at 11:45, after the 24 h read).
2. Upload the MP4. **Keep the original sound.** Don't add music (business accounts are limited to the commercial library; EST).
3. Cover: pick a frame from the hook (0–2 s), or upload the `_cover.jpg` if the app offers it.
4. Caption: paste from §6 exactly. No extra hashtags.
5. Who can watch: as approved (proposal: Only me → check → Everyone at 12:00 ET). Comments on; Stitch on; Duet off (as approved).
6. More options → Content disclosure → on → **Your brand**. AI-generated content: **off**.
7. Post. Copy the post URL into `analytics/POST_LOG.csv` (id B02-01 / B02-04, `posted_at_et`).

### Instagram Reels (B02-02 D1 13:00 ET, B02-05 D2 13:00 ET)
1. Profile → Edit → Links: add the row's tracked URL with title "Card shops demo" (D1), then "TCG demo" (D2). Keep both.
2. New Reel → the MP4. Keep the original audio.
3. Cover: upload the `_cover.jpg`; check the 3:4 grid crop.
4. Caption: paste from §6 exactly (line breaks included).
5. Leave "Paid partnership" off, and "AI info" off. Share to Feed: on.
6. Preview, then share (or Advanced → Schedule at 13:00 ET if offered). Log the URL in `POST_LOG.csv`.

### YouTube Shorts (B02-03 D1 18:00 ET, B02-06 D2 18:00 ET)
1. YouTube Studio (desktop, needed for scheduling) → Create → Upload the MP4.
2. Title and description: paste from §6 exactly.
3. Thumbnail: Shorts use a frame, so choose one from the hook if the app offers it.
4. Audience: **No, it's not made for kids**. Show more → Altered content: **No**; Paid promotion: **unticked**.
5. Visibility: **Private** → check playback → **Schedule** Public at 18:00 ET (America/New_York).
6. After it goes live, log the URL in `POST_LOG.csv`.

---
## 8. To automate later (owner connects; nothing is connected today)
- **TikTok:** link the account through Higgsfield `tiktok_connect` (OAuth in the owner's browser), **or** register a TikTok
  Content Posting API app (an unaudited client can post only privately).
- **YouTube:** a YouTube Data API OAuth project (Google Cloud; unverified projects upload as private).
- **Instagram:** an Instagram professional account + a Meta app (Graph API content publishing).
Even when these are connected, posting stays within the approved scope (same media, caption, platform, time ±2 h;
`DISTRIBUTION.md` §5) and no agent asks for passwords.

---
## 9. Approval question
**"Approve batch 02 as written: B02-01…06 posted by you by hand from this sheet on D1 (card shops) and D2 (TCG) at
12:00 / 13:00 / 18:00 ET, starting the day after interest capture works and /privacy + /terms show a contact email.
TikTok Only me → Everyone, Instagram public after preview, YouTube Private → scheduled Public. TikTok 'Your brand' on, no AI
label on any platform, and the safe-zone overlaps in §3 accepted without a re-render?"**
Answer yes, or name the rows or settings to change.
