# Distribution engine (launch_week_01)

## 1. What is actually connected (verified 2026-12-02)
| Channel / tool | Status | Evidence | What it would take |
|---|---|---|---|
| YouTube (Shorts) | **Not connected** | No YouTube connector or API credential in this environment | Owner uploads manually (YouTube Studio app). Automation later: YouTube Data API v3 OAuth (free quota) on a persistent runner, owner-authorised |
| TikTok | **Not connected** | Higgsfield connector is present, `tiktok_accounts` → `[]` (no account linked). Its publish flow also needs the media hosted on Higgsfield and a per-post review form in the app | Owner either posts manually, or links TikTok via Higgsfield (`tiktok_connect`, OAuth in the owner's browser). Even then each post is confirmed in a form, so "fully hands-off" is not possible through it |
| Instagram Reels / carousels | **Not connected** | No Meta organic-publishing connector. (Higgsfield's Meta tools are for **ads**: paid traffic is forbidden in this phase, so not used) | Manual posting from the Instagram app. Automation later needs a Business/Creator account + Meta Graph API app review |
| Reddit, Facebook Groups, Discord, Skool | **Manual by design** | Community rules require a human, disclosed, one-off post after mod approval; automating it would break their rules | Owner posts by hand after a written mod yes |
| Vercel Web Analytics | **Connected (read via dashboard only)** | Custom events ingest (200) with `src`; no public read API | Owner reads the dashboard weekly; optional later: Vercel Analytics Drain (Pro) to a store we own |
| Accounts themselves | **Unknown** | No handles were given. BRAND_KIT notes X `@ShowSplit` is taken; suggests `@getshowsplit` | Owner confirms which accounts exist or creates them (we create nothing) |

**Conclusion:** no publishing automation can run today without new connections. The approved batch will be posted by
hand from the pack below (about 15 minutes a day). Nothing is posted by an agent.

## 2. Publishing pack, per post (all in this folder tree)
For each `LW01-xx` row in `calendar/CALENDAR_WEEK_01.csv`:
1. **Media:** `videos/<id>.mp4` (1080×1920, H.264, 30 fps, silent AAC track) + `videos/<id>_cover.jpg`; carousels in
   `carousels/<id>/slide_01..07.png` (1080×1350).
2. **Caption:** copy from `captions/VIDEO_CAPTIONS.md` for that platform, unchanged.
3. **Link:** before posting on TikTok/Instagram, set the profile bio link to that row's `tracked_url`
   (`distribution/LINK_REGISTRY.csv`). YouTube: paste it in the description and the channel links.
4. **Sound:** the videos ship with a silent track on purpose (no generated voice, no unlicensed music). Add a quiet track
   from the platform's own commercial-safe library in-app if you want; keep it low and don't change the captions.
5. **TikTok:** commercial content disclosure → "Your brand". Don't tick "AI-generated" (it's a screen recording).
6. **Log it:** add the post URL and time to `analytics/POST_LOG.csv` (same `id`).

## 3. Guardrails
- Never post the same text in two communities; never two communities the same day; one post per community.
- Communities C13/C14/C15 only after a written moderator yes (save a screenshot of the yes in your own notes).
- Reddit and card forums: comment-only answers from `captions/COMMUNITY_POSTS.md`, no links, no product name unless asked.
- No cold DMs, no mass messages, no follow/unfollow tactics, no engagement pods, no paid boosts.
- If the demo breaks or shows anything that contradicts a caption, pause all posting (see `analytics/LEARNING_LOOP.md` §5).

## 4. Attribution: what will and won't work
- Works: every custom event (`demo_started`, `statement_viewed`, `export_pdf`, `pricing_cta_click`…) carries the `src`
  of the link the visitor arrived with (kept for the browser tab). Filter Events by `src` in Vercel Analytics.
- Works only at landing: UTM parameters are on the first page view only; the app drops them on the next page.
- Limits: bio links can't tell two posts on the same day apart (we post one video per day per platform for this
  reason); viewers who type the URL arrive as `direct`; analytics ignores automated browsers and some ad-blockers.
- Not available: per-post click counts inside Vercel; retention curves (read those in each platform's own analytics).

## 5. One-time approval → hands-off posting (when connections exist)
After you approve the batch (`distribution/APPROVAL_BATCH_01.md`), every row marked approved may be published as written
without asking again. Today that means **you** post from the pack. If you later connect accounts through an authorised
integration on a persistent runner, the same approved rows can be scheduled by an agent within exactly that scope:
same media, same caption, same time ±2 h, same platform. Anything new (new video, new caption, new community) goes
into the next batch for approval.
