# AI-made and AI-assisted short-video formats (2026): what is trending and what fits ShowSplit

- **Prepared by:** Marketing Intelligence agent (ShowSplit mode)
- **Research date:** 2026-12-02. Every source below was accessed that day.
- **Language:** en-US
- **Builds on:** `marketing/research/CONTENT_INTELLIGENCE.md` (patterns P1–P8, structures S1–S11, platform ranking notes). That work is not repeated here.
- **Product facts:** see `BossADS/.agents/showsplit-marketing.md`. Pre-launch, synthetic demo only, nothing charged, not affiliated with Whatnot, Inc.

## Method and counts

| Step | Count | Notes |
|---|---|---|
| WebSearch (standard mode) | 19 | No extended searches |
| WebFetch | 7 | 3 usable (YouTube disclosure help page, TechCrunch 2025-11-18). TikTok, Instagram and Meta help pages render empty (JavaScript); Gartner returned 403 |
| curl fetches of public pages, text extracted | 9 | 6 usable: TikTok Community Guidelines, TikTok transparency page, Meta newsroom labeling post, TikTok Next 2026 newsroom post, RevenueCat article. The YouTube monetization page loaded, but no "inauthentic content" text came back |
| Local files read | 3 | Context file, CONTENT_INTELLIGENCE.md, `videos/src/flows.cjs` (real demo cues and sample numbers) |

- **I watched no video and read no comments.** There are no view counts in this file except where a source states one, and those are labelled SNIPPET.
- **No logins.** Public pages only.
- **Search coverage was thin for some formats.** I found no trend evidence for split-screen comparisons, POV or AI 3D/isometric renders. Each one is marked "none found" rather than filled in.

**Labels:** VF = verified on a page I fetched · SNIPPET = seen only in a search result or summary · EST = my estimate · HY = hypothesis.

---

## 1. Context: the 2026 climate for AI-made video

| # | Finding | Label | Source |
|---|---|---|---|
| C1 | **Meta changed its policy today.** Its labeling post, updated 2026-12-02 08:00 PT, says: "we'll begin making unlabeled realistic AI content and, in some instances, profiles posting such content ineligible to appear in recommendations on Instagram and Facebook." The scope is "photorealistic images and videos, as well as realistic-sounding audio." | VF | https://about.fb.com/news/2024/04/metas-approach-to-labeling-ai-generated-content-and-manipulated-media/ |
| C2 | **TikTok labeling rule:** "we require creators to label AI-generated or significantly edited content that shows realistic-looking scenes or people." It adds: "Unlabeled content may be removed, restricted, or labeled by our team." | VF | https://www.tiktok.com/community-guidelines/en/integrity-authenticity |
| C3 | **TikTok auto-labeling:** TikTok automatically labels AIGC made with TikTok AI effects. It also labels content from other platforms that carries C2PA Content Credentials. | VF | https://www.tiktok.com/transparency/en/supporting-responsible-transparent-ai-generated-content/ |
| C4 | **TikTok "see less AI" control:** a slider that lets users see less AI-generated content in the For You feed. It lives in Settings > Content Preferences > Manage Topics. TikTok is also testing invisible watermarks. Published 2025-11-18. | VF | https://techcrunch.com/2025/11/18/tiktok-now-lets-you-choose-how-much-ai-generated-content-you-want-to-see/ |
| C5 | **YouTube disclosure rule:** creators must disclose realistic content that is AI-generated or meaningfully altered. Three uses are exempt: "Production assistance … script", "Caption creation", and "Cloning one's own voice to create voice overs or dubs". The label for non-photorealistic or animated content appears in the expanded description. Repeated non-disclosure can lead to labels, removal or suspension from the YouTube Partner Program. | VF | https://support.google.com/youtube/answer/14328491?hl=en |
| C6 | **YouTube "inauthentic content":** "repetitious content" was renamed "inauthentic content" from 2025-07-15. The rule targets mass-produced, repetitive videos and was widely read as aimed at AI content farms. | SNIPPET | https://techcrunch.com/2025/07/09/youtube-prepares-crackdown-on-mass-produced-and-repetitive-videos-as-concern-over-ai-slop-grows |
| C7 | **TikTok Next 2026, "Reali-TEA" signal:** "Fantasy is fading." It also says: "Humanizing your brand goes beyond an AI avatar or chat bot." | VF | https://newsroom.tiktok.com/introducing-tiktok-next-2026-our-trend-forecast-for-marketers-for-the-year-ahead?lang=en |
| C8 | **TikTok Next 2026, "Curiosity Detours" signal:** "2 in 3 searchers on TikTok" say they use it to discover useful things beyond their search. Users scan "the comments for answers". | VF | same |
| C9 | **Mosseri's 2026-01-01 year-end post:** he says attention shifts to raw, imperfect content and "authenticity is becoming infinitely reproducible." | SNIPPET | https://www.engadget.com/social-media/instagram-chief-ai-is-so-ubiquitous-it-will-be-more-practical-to-fingerprint-real-media-than-fake-media-202620080.html |
| C10 | **Gartner, 2026-09-22 (1,006 US consumers):** 65% say brands produce too much AI content, 57% say it made them less trusting, and 35% rely on influencers less because of AI. | SNIPPET (page returned 403) | https://www.gartner.com/en/newsroom/press-releases/2026-09-22-gartner-marketing-survuey-finds-35-percent-of-consumers-rely-on-influencers-less-due-to-ai |
| C11 | **IAB, via eMarketer and DesignRush:** 71% of Gen Z and Millennial consumers believe they have seen an AI-generated ad, up from 54%. Negative sentiment rose 12 points. | SNIPPET | https://news.designrush.com/86-use-generative-ai-video-ads-creativity-still-wins |
| C12 | **"AI slop" sentiment:** Brand24 found 48% of tracked May 2026 mentions were negative. Meltwater reported a 54% negative peak in October 2025. | SNIPPET (vendor social listening) | https://brand24.com/blog/why-people-hate-ai-content-report/ · https://meltwater.com/en/blog/ai-slop-consumer-sentiment-social-listening-analysis |

**What this means for us (HY):**
- The algorithm risk and the trust risk point the same way. Content that looks AI-generated is now labelled, can be filtered out by viewers (TikTok slider), and can lose recommendations on Meta from today if it is unlabeled.
- Our audience distrusts hype, so the formats that win for us are human-real or product-real ones: real UI, real numbers from the file, and plainly labelled sample data.
- **"AI-assisted" should mean the craft layer only:** Remotion motion, captions, synthesized sound effects. It should never mean generated people, voices or scenes.

---

## 2. Format table

**Fit score (0–5):** how well the format fits our audience and our hard rules:
- real product UI on screen
- sample data labelled
- no avatars, generic AI voices or random AI imagery
- no fake testimonials and no income claims
- $0 budget
- our tools: Remotion, Playwright, FFmpeg, synthesized audio

"Label needed?" means a platform AI label, applying C1–C5 to our version of the format.

| # | Format | Trend evidence | Audience reaction | Label needed? (TikTok / Meta / YouTube) | Fit | Reason | Borrow | Avoid |
|---|---|---|---|---|---|---|---|---|
| F1 | **Kinetic type + UI motion explainer** (screen recording with animated captions, zooms, highlights) | SNIPPET: a 2026 B2B guide says "screen recording + kinetic text works great for B2B SaaS" (https://flowjam.com/blog/startup-product-demo-video). Freelance marketplaces sell "Apple-style kinetic typography" SaaS demos (https://www.upwork.com/services/product/video-audio-an-apple-style-typography-promo-video-1727647414003879936). A LinkedIn snippet calls "Abstracted UI" the top SaaS animation trend. All vendor-side; no platform data. | No sentiment data found. HY: it reads as "a product," not "AI," so it should avoid slop backlash. | No / No / No. Real screen recording, not realistic synthetic content (C2, C1, C5). | **5** | It is literally our pipeline (`build.cjs` + Remotion). It shows real UI and keeps sample numbers legible. | Big-number pop-ups, highlight boxes, zoom-to-row, word-by-word captions | "Abstracted UI" (redrawn, prettier fake screens). Our rule is real UI. Also avoid "mostly text" frames (Instagram may show them less; see CONTENT_INTELLIGENCE §4). |
| F2 | **Faceless money-breakdown** (voice + stock or AI visuals explaining money) | SNIPPET: "payday routine" and budget-breakdown trends got mainstream coverage (https://foxbusiness.com/lifestyle/tiktok-gen-z-creators-reveal-how-much-theyre-earning-budget-payday-routine-trend). A promo blog calls "show your receipts" cost breakdowns the #1 small-business trend for 2026 (https://tlinky.com/?p=12566), which is weak evidence. Vendor blogs say faceless AI channels are being demonetized (https://outlierkit.com/resources/faceless-youtube-channel-demonetized/); unverified. | SNIPPET: the YouTube crackdown (C6) and slop sentiment (C12) hit the "AI voice over stock footage" version hardest. | Depends on the version. With a realistic AI voice: Meta yes (C1), TikTok likely, YouTube yes unless it is your own cloned voice (C5). | **3** | The money-reveal structure fits P1 ("net beats gross"). The usual execution breaks our rules (AI voice, stock footage, income framing). | The reveal arc (gross, then deductions line by line, then what's left) | Generic AI voice, stock B-roll, "I made $X," the word "profit" |
| F3 | **Animated receipt / ledger breakdown** (numbers peel off a total line by line, receipt or ledger styling) | None found for "animated receipt" as a named format (search 2026-12-02). Adjacent evidence: budget breakdowns (F2). Our own VF evidence: net-vs-gross titles are the strongest pattern in our niche (CONTENT_INTELLIGENCE P1, P5). | HY: positive for bookkeeping-minded sellers, because it is itemized and checkable. | No / No / No, as long as every number is pulled from the recorded real UI. | **5** | This is the "careful bookkeeper" voice turned into a video format. Every line can carry its source (Order ID, "from file", "not final"). | Line-by-line subtraction, a running total, an end total with a status tag | A paper "receipt" that is not tied to the UI. Each ledger line must cut back to the real row it came from. Don't call the result "profit". |
| F4 | **AI 3D product renders / isometric scenes** | None found for 2026 (search 2026-12-02). General AI-ad adoption is rising (C11). | SNIPPET: viewers mock visible AI errors (C11 sources). | Yes on Meta and TikTok if photorealistic. | **0** | No physical product. Random AI imagery is banned by our rules. It signals hype. | Nothing | Everything |
| F5 | **AI B-roll** (generated cutaways) | SNIPPET: the hybrid pattern is common, with AI B-roll around real creator footage (https://programminginsider.com/how-ai-video-is-transforming-marketing-and-ugc-advertising-in-2026/). | SNIPPET: negative sentiment toward AI ads is rising (C11). | Yes if realistic. Since 2026-12-02, unlabeled realistic AI content can lose recommendations on Meta (C1, VF). | **0** | Banned by our rules (random AI imagery). It would also trigger labels in a trust-sensitive niche. | If cutaways are ever needed: the owner's own real footage (sleeves, top-loaders, shipping table), no third-party marks | AI cutaways of cards, shops or people |
| F6 | **AI voiceover explainers** (TTS narrator) | SNIPPET: marketers report AI-voice short-form performs well on engagement (Adobe survey, via https://www.contentgrip.com/ai-voices-in-marketing-adobe/). A 2024 UBC study found AI-voice TikToks were more numerous and more negative in sentiment (https://news.ubc.ca/2024/05/tiktok-users-more-productive-and-negative-when-they-use-ai-voice/). | SNIPPET: the same Adobe coverage says acceptance drops in credibility-sensitive contexts and human narration "still carries greater credibility." | Meta: a realistic AI voiceover Reel needs a label (Instagram help example, SNIPPET; scope "realistic-sounding audio", C1 VF). YouTube: a synthetic voice that isn't your own clone is a gray zone, so disclose (HY). TikTok: label recommended (HY). | **1** | Generic AI voices are banned by our rules. A settlement tool lives on credibility. | Short, plain, captioned lines. If voice is needed later: the owner's real voice | Stock TTS narrators |
| F7 | **Talking AI avatars** (HeyGen/Synthesia) | VF: RevenueCat (2026-05-06) reports an "80% failure rate" for AI-avatar ad variants. Avatars "struggle to convey genuine emotion" and looked like "generic stock models" (https://www.revenuecat.com/blog/growth/ad-generated-ads-ugc). TikTok's own 2026 report says humanizing a brand "goes beyond an AI avatar" (C7). | SNIPPET: a CHI 2026 paper finds AI-mediated video, including avatars, lowers interpersonal trust (https://arxiv.org/html/2603.18868). | Yes everywhere (realistic person). | **0** | Banned by our rules. Lowest trust for a money tool. | Nothing | Everything |
| F8 | **AI UGC ads** (synthetic "customers" reviewing a product) | VF: RevenueCat says synthetic avatars struggled most "in formats that rely on credibility, especially testimonials." SNIPPET: Gartner 2026 (C10). | Negative (C10, C11). FTC endorsement risk. | Yes, plus ad disclosure. | **0** | Fake testimonials, paid media and income claims are all banned. There are no customers yet. | Nothing | Everything |
| F9 | **Fake text message / DM story** | SNIPPET: a guide calls text-thread storytime "one of the most reliable hooks" (https://www.influencers-time.com/text-message-storytime-videos-scripting-disclosure-that-conv/). The "wrong text" trend ran in 2026-08 (https://thetab.com/2026/08/24/the-spicy-wrong-text-trend-is-all-over-tiktok-right-now-so-heres-what-it-is-and-how-to-do-it). | SNIPPET: the same guide flags deception and FTC disclosure issues. Fake-chat tools are "easy to misuse." | Not an AI-label issue, but there is a deception risk. | **1** | A "consignor texting the seller" thread is a fabricated exchange. It reads like a fake testimonial even when labelled. | At most, one on-screen question bubble clearly marked "Example" (e.g., "Which sale was this refund for?"), immediately answered by real UI | A fabricated conversation presented as real. Real names or real usernames |
| F10 | **POV text-overlay format** ("POV: …" over footage) | None found for 2026 via search. TikTok's "Reali-TEA" signal favors relatable real situations (C7, VF). | No data. HY: second-person scenarios fit our pain points (P4, P7). | No / No / No with real UI. | **4** | Cheap, native-looking, works with screen footage. No acting needed. | Second-person scenario hook ("POV: a refund lands after you paid out") | Acted scenes, stock people, AI-generated "you" footage |
| F11 | **Split-screen comparison** (generic A vs. B) | None found (search 2026-12-02 returned spreadsheet software comparisons, not video formats). | No data. | No / No / No. | **3** | Useful, but two half-width panels on 9:16 shrink UI text. Use a top/bottom split. | Stacked top/bottom layout, synchronized beats | Side-by-side tiny UI. Third-party apps or logos in the "A" panel |
| F12 | **Before/after: spreadsheet vs. app** | Same as F11 (none found as a named trend). Our own evidence: sellers describe rebuilding columns by hand (CONTENT_INTELLIGENCE Line 2, S4). | HY: high recognition for spreadsheet users. Risk: the comparison could read as an implied time-saved claim. | No / No / No. The spreadsheet is our own mock, labelled. | **4** | It shows the job ("the columns you rebuild every Monday") and the real output, with no claims beyond what is on screen. | Our own blank sheet (Owner / Split / Fee / Refund / Owed) vs. the real filled statement | Timers or "X min vs. Y sec" (that is a time-saved claim). Screenshots of anyone's real sheet |
| F13 | **ASMR / satisfying sorting** | SNIPPET: GMA reports a card designer's ASMR TikToks, one "close to 40 million views" (https://www.goodmorningamerica.com/living/video/card-designers-asmr-videos-tiktok-99789727). Card-making, not sorting. | SNIPPET: "satisfying" organization videos irritate some viewers (https://www.scarymommy.com/organization-videos-on-tiktok-make-my-skin-crawl/). Kapwing published "most liked and hated AI sounds" (https://www.kapwing.com/resources/ai-asmr-the-most-liked-and-hated-ai-sounds-on-social-media/; not read). | No for synthesized UI sounds. Yes if realistic AI ASMR footage. | **2** | We have no physical footage, and AI footage is banned. As a micro-beat it works: report rows sliding into one statement per consignor, with soft synthesized ticks. | The "everything lands in its place" beat plus tick sounds | Standalone ASMR videos. AI-generated hands or cards |
| F14 | **Day in the life with captions** | Fits "Reali-TEA" (C7, VF) and Mosseri's raw/real direction (C9, SNIPPET). | HY: positive when the person is real. | No if real footage. | **1 now (4 later)** | Needs a real seller on camera with written, dated authorization. We have none, and faking it is out. | Later: a partner seller's real Monday settle-up, credited | Simulated "a day in the life of a card shop" |
| F15 | **Data-viz race charts** | SNIPPET: a 2026 vendor guide calls bar chart races "one of the most reliable formats in short-form video" (https://data-reel-maker.lovable.app/blog/how-to-make-viral-bar-chart-race-videos). The format dates from 2019 (https://omr.com/de/daily/datenvisualisierung-youtube-millionen-views). | No data. | No. | **1** | We have no real market data to chart, and we must not invent any. | An animated counter running down from Sold to Kept (used inside F3) | Charts of made-up category sales or seller counts |
| F16 (added) | **Search-question explainer** (the hook is the exact question people type) | VF: TikTok's "Curiosity Detours" signal, with "2 in 3 searchers" (C8). TikTok as a search engine (same source). | HY: practical sellers search for "how to split consignment Whatnot." | No. | **4** | Works as the caption and hook layer for F3 or F12. Keywords in on-screen text and the caption. | The question as on-screen text plus caption keywords | Faking TikTok's search UI or "people also searched" panels |
| F17 (added) | **Reply-to-comment video** | SNIPPET: TikTok Next lists #CommentReactStack (search summary of https://ads.tiktok.com/business/library/TikTok_Next_2026_Trend_Report.pdf). | HY: high relevance when the comment is real. | No. | **2 now (4 later)** | Needs real comments on our posts. Never fabricate them. | Once real questions arrive: answer one per video with the real UI | Invented or paraphrased-as-real comments |

---

## 3. Recommendation: the two formats for the next two videos

### Pick 1: Animated ledger breakdown (F3), built with the kinetic UI motion craft (F1)
- **Funnel stage:** awareness to demo visit.
- **Why:**
  - Highest fit (5).
  - It is the strongest proven pattern in our niche: "net beats gross" (CONTENT_INTELLIGENCE P1, VF).
  - No AI label is needed.
  - Every number already exists in the live demo cues (`marketing/videos/src/flows.cjs`, flow `revenue_reality_v1`).

### Pick 2: Before/after, our own spreadsheet vs. the real statement (F12), top/bottom split, with a search-question hook (F16)
- **Funnel stage:** awareness to demo visit.
- **Why:**
  - It names the weekly chore in the seller's own words: rebuilding Owner / Split / Fee / Refund / Owed.
  - Then it shows the real filled output.
  - It needs no claims beyond what is on screen.
  - The real UI part already exists as flow `stop_spreadsheet_v1`.

**Why not the others:**
- **POV (F10, fit 4):** a good alternative hook layer. The late-refund POV angle already has `motion/late_refund_motion_v1.mp4`.
- **F1 on its own:** it is the craft both picks use, not a separate concept.

### Rules for both videos
- **Sample data tag:** a persistent "Sample data" tag (top-left, every frame).
- **Disclaimer:** "Independent tool, not affiliated with Whatnot, Inc." on the end card and in the caption.
- **Labels:**
  - No AI-content label is required (real screen recording plus motion graphics; C1, C2, C5).
  - Do not upload with AI metadata. Do not use a synthetic narrator.
  - Audio: synthesized non-voice sound only (ticks, soft whooshes, a low bed). If a voice is ever added, it is the owner's real voice. A TTS voice means switching on the AI label on all three platforms.
- **Numbers:** every number comes from the recorded demo. The values below are the sample cues in `flows.cjs` (VF locally). Re-check them on `/app?demo=1` at record time and replace any that changed. Where the flow has no value, the script says `[from demo]`. Do not fill it in by hand.
- **Words:** say "kept so far / not final", never "profit". No time-saved or income claims. No Whatnot logos or app UI.
- **CTA:** "Try the demo (sample data)." The early-access list is closed and there is no checkout. Use a link from `distribution/LINK_REGISTRY.csv` with `src` and UTMs.
- **Export:** 1080x1920, native and unwatermarked per platform.

### Video A: "Sold isn't what you kept" (ledger breakdown, about 22 s)

| Time | Picture (Remotion over the real Playwright recording) | On-screen text (pop-up) | Sound |
|---|---|---|---|
| 0.0–0.4 s | First frame is already the real "Sold" row, zoomed (no logo intro) | "Sample data" tag fixed top-left | Soft tick |
| 0.4–3.0 s | **Pop-up hook:** the "$5,388" chip lifts out of the row and lands at the top of an empty ledger strip | "Sold $5,388." then, word by word: "Is that what you kept?" | Tick per word |
| 3.0–7.0 s | Cut to the real "Platform fees" row, highlighted. Its value flies into ledger line 1 | "− Platform fees [from demo] · from your file" | Tick, small down-tone |
| 7.0–10.0 s | Real "Refunds" row highlighted, then ledger line 2 | "− Refunds [from demo]" | Same |
| 10.0–14.0 s | Real "Consignors" row highlighted, then ledger line 3. Brief zoom on a statement line showing an Order ID | "− Consignors' share $2,339.94" / sub: "split rule printed on every statement" | Same |
| 14.0–17.0 s | Scroll to "Item costs"; ledger lines for costs, tips and shipping slide in as a group | "Then costs, tips, shipping." | Quick ticks |
| 17.0–20.0 s | Running total settles. Real "You kept" row highlighted, then "Needs review: 25 items" | "Kept so far: $2,136.04" / stamp "NOT FINAL: 25 items have no cost yet" | Low settle tone |
| 20.0–22.0 s | End card over a blurred UI frame | "One Whatnot report in. Every consignor statement out." / "Try the demo (sample data)" / "Independent tool, not affiliated with Whatnot, Inc." | Fade |

**Caption (draft):** "Sold isn't what you kept. Here's a sample week, line by line: fees from the file, refunds, each consignor's share, then costs. It stays 'not final' until every item has a cost. Demo uses sample data. Independent tool, not affiliated with Whatnot, Inc."

### Video B: "The columns you rebuild every Monday" (spreadsheet vs. statement, about 22 s)

| Time | Picture (top half: our own mock sheet built in Remotion, labelled · bottom half: real UI recording) | On-screen text (pop-up) | Sound |
|---|---|---|---|
| 0.0–0.4 s | Top: our blank sheet with headers Owner / Split / Fee / Refund / Owed. Bottom: dimmed real "This week" view | Tags: "Our example sheet" (top) · "Sample data" (bottom) | Tick |
| 0.4–3.0 s | **Pop-up hook:** the five headers pulse one after another | "How do you split a Whatnot week with consignors?" then "Same five columns. Every Monday." | Tick per header |
| 3.0–8.0 s | Top: a cursor fills one row ("Marcus R. (sample)", "70/30") and stops at Fee, with a "?" in the cell. No timer | "Fee? Refund? Which order?" | Typing clicks |
| 8.0–13.0 s | Bottom brightens to full: the real statement with Order ID lines and "Fees from file" highlighted | "Same columns. Filled from the report." | Soft whoosh |
| 13.0–17.0 s | Bottom: "2 statements ready to close" highlighted, then tap "Close all ready statements", then dialog "Close 2 statements" | "Close the week." | Click, settle |
| 17.0–20.0 s | Bottom: "Closed statements" list. Top half fades out | "Closed statements don't change. Late refunds go on the next one." | Low tone |
| 20.0–22.0 s | End card | "Try the demo (sample data)" / "Independent tool, not affiliated with Whatnot, Inc." | Fade |

**Video B constraints:**
- The top sheet is ours, with sample names only. It is not a screenshot of anyone's sheet and has no third-party app chrome.
- No speed comparison. The cursor stops; it does not "race."
- Check that "Closed statements don't change" and the late-refund wording match the demo text before rendering. Flow `late_refund_v1` shows the refund landing on the next statement.

### Measurement and kill criteria (experiment, HY thresholds; owner to confirm)
- **Metrics:**
  - Per platform: average % watched and 3-second hold (native analytics).
  - Demo clicks by `src` (LINK_REGISTRY UTMs).
  - Comments that ask a product question.
  - Log everything in `analytics/POST_LOG.csv`.
- **Kill criterion per format:**
  - After 3 posts of the format on a platform, drop it there if both of these hold:
    - its median % watched is below the account median for our other posts;
    - it produced 0 demo clicks.
  - Revisit at the weekly review (`analytics/LEARNING_LOOP.md`).
- **Learnings:** record nothing as a Learning until the owner approves it with the data.

---

## 4. Limits
- **Trend evidence for screen-based formats (F1, F3, F10–F12) is thin.** It comes from vendors or is missing. Their high fit rests on our niche evidence (CONTENT_INTELLIGENCE, VF on YouTube) and on rule compliance, not on platform data.
- **Platform policy pages could not be read directly:**
  - The TikTok support page, Instagram help and Meta help pages rendered empty.
  - TikTok rules are VF via the Community Guidelines and transparency page.
  - Meta rules are VF via the newsroom post (including the 2026-12-02 update).
  - The Instagram "AI voiceover Reel needs a label" example is SNIPPET only.
- **The YouTube "inauthentic content" wording is SNIPPET.** I could not extract it from the official monetization page.
- **Survey figures (Gartner, IAB, Brand24, Meltwater, Adobe) are SNIPPET.** Their methods were not read.
- **No first-party performance data exists yet** for any of these formats on our accounts.
