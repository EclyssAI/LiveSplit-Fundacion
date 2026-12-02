"""Builds the launch_week_01 calendar and tracked-link registry (single source of truth).

Outputs:
  calendar/CALENDAR_WEEK_01.csv, calendar/CALENDAR_WEEK_01.md, distribution/LINK_REGISTRY.csv
Times are America/New_York (ET). PT = ET - 3 h. Run: python3 marketing/calendar/build_calendar.py
"""
import csv
from pathlib import Path
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://showsplit-demo.vercel.app/"
CAMPAIGN = "launch_week_01"

VIDEOS = {
    "late_refund_v1": ("The Late Refund", "Late-refund pain is the most-commented theme in seller content; it pulls consignment sellers, not buyers"),
    "revenue_reality_v1": ("Revenue vs. Reality", "'Net beats gross' framing earns attention and leads sellers to explore the overview"),
    "split_versions_v1": ("Split changes", "Split-change disputes resonate with sellers who already have 2+ consignors"),
    "missing_costs_v1": ("Unknown is not $0", "Honesty about missing costs builds trust with careful sellers (lower reach, higher intent)"),
    "stop_spreadsheet_v1": ("Stop the Spreadsheet", "Posting on Monday, settlement day, raises relevance and demo starts"),
    "order_ids_v1": ("Which sale was that?", "Traceability resonates with sellers who've had a disputed payout"),
    "platform_fees_v1": ("Fees from your file", "Fee content reaches the broad seller base; tests whether it converts to consignment interest"),
}
CAROUSELS = {
    "c1_revenue_vs_reality": "Educational carousel earns saves and profile visits from sellers",
    "c2_split_percentages": "How-to content on splits attracts sellers setting up consignment",
    "c3_late_refund": "Late-refund playbook gets comments describing real cases",
    "c4_consignor_statement": "A 'save for Monday' checklist posted Sunday night earns saves",
    "c5_close_the_week": "Monday routine carousel drives demo starts on settlement day",
}
PLAT = {  # platform -> (src prefix, utm_source, link placement)
    "tiktok": ("tt", "tiktok", "bio link (set before posting)"),
    "instagram": ("ig", "instagram", "bio link (set before posting)"),
    "youtube": ("yt", "youtube", "description + channel link"),
}


def url(src, source, content):
    return BASE + "?" + urlencode({"src": src, "utm_source": source, "utm_medium": "organic", "utm_campaign": CAMPAIGN, "utm_content": content})


# (date, weekday, video, [(platform, time_et)], extras)
DAYS = [
    ("2026-12-03", "Thu", "late_refund_v1", [("tiktok", "12:00"), ("instagram", "12:30"), ("youtube", "19:00")],
     [("founder", "linkedin_or_x", "09:00", "captions/FOUNDER_AND_VOLUNTEER.md#founder-post", "founder_post", "founder", "founder_post_v1",
       "A transparent maker post gets replies from sellers who consign", "Substantive replies from consignment sellers"),
      ("mods", "C13+C14+C15 (DM/modmail)", "10:00", "captions/COMMUNITY_POSTS.md#0-moderator-request", None, None, None,
       "Mods of seller communities allow one disclosed post", "Written yes/no per community")]),
    ("2026-12-04", "Fri", "revenue_reality_v1", [("tiktok", "12:00"), ("instagram", "12:30"), ("youtube", "19:00")],
     [("carousel", "instagram", "18:00", "captions/VIDEO_CAPTIONS.md#carousel-captions", "igc_c1_revenue", "instagram", "c1_revenue_vs_reality", CAROUSELS["c1_revenue_vs_reality"], "Saves + profile link clicks")]),
    ("2026-12-05", "Sat", "split_versions_v1", [("tiktok", "11:00"), ("instagram", "11:30"), ("youtube", "17:00")],
     [("carousel", "instagram", "10:00", "captions/VIDEO_CAPTIONS.md#carousel-captions", "igc_c2_splits", "instagram", "c2_split_percentages", CAROUSELS["c2_split_percentages"], "Saves + comments naming a split")]),
    ("2026-12-06", "Sun", "missing_costs_v1", [("tiktok", "12:00"), ("instagram", "12:30"), ("youtube", "17:00")],
     [("carousel", "instagram", "19:30", "captions/VIDEO_CAPTIONS.md#carousel-captions", "igc_c4_statement", "instagram", "c4_consignor_statement", CAROUSELS["c4_consignor_statement"], "Saves")]),
    ("2026-12-07", "Mon", "stop_spreadsheet_v1", [("tiktok", "08:00"), ("instagram", "08:30"), ("youtube", "12:00")],
     [("carousel", "instagram", "09:00", "captions/VIDEO_CAPTIONS.md#carousel-captions", "igc_c5_close_week", "instagram", "c5_close_the_week", CAROUSELS["c5_close_the_week"], "demo_started (src igc_c5_close_week)"),
      ("community", "C14 Whatnot Seller Hub Discord (only if mod said yes)", "13:00", "captions/COMMUNITY_POSTS.md#1-c14", "discord_sellerhub", "discord", "community_sellerhub_v1",
       "A disclosed question post in a seller Discord brings qualified visitors", "demo_started + substantive replies")]),
    ("2026-12-08", "Tue", "order_ids_v1", [("tiktok", "12:00"), ("instagram", "12:30"), ("youtube", "19:00")],
     [("carousel", "instagram", "18:00", "captions/VIDEO_CAPTIONS.md#carousel-captions", "igc_c3_late_refund", "instagram", "c3_late_refund", CAROUSELS["c3_late_refund"], "Comments describing real cases"),
      ("community", "C15 The Skool of Whatnot (only if admin said yes)", "13:00", "captions/COMMUNITY_POSTS.md#2-c15", "skool_whatnot", "skool", "community_skool_v1",
       "Question-first post about late refunds earns replies from consigners", "Substantive replies + demo_started")]),
    ("2026-12-09", "Wed", "platform_fees_v1", [("tiktok", "12:00"), ("instagram", "12:30"), ("youtube", "19:00")],
     [("community", "C13 Whatnot Seller Discord (only in a mod-named channel)", "13:00", "captions/COMMUNITY_POSTS.md#3-c13", "discord_whatnot_sellers", "discord", "community_whatnotdiscord_v1",
       "Asking the price question directly yields written purchase-intent answers", "Written yes/maybe/no on $9.99"),
      ("volunteer", "1:1 DM to opt-ins only", "15:00", "captions/FOUNDER_AND_VOLUNTEER.md#volunteer-message", "volunteer_dm", "dm", "volunteer_v1",
       "People who offered help will answer 5 written questions", "Written answers received")]),
]

rows, links = [], []
n = 0
for date, wd, vid, slots, extras in DAYS:
    title, hyp = VIDEOS[vid]
    for plat, t in slots:
        n += 1
        pre, source, place = PLAT[plat]
        src = f"{pre}_{vid}"[:40]
        u = url(src, source, vid)
        rid = f"LW01-{n:02d}"
        rows.append({"id": rid, "date": date, "weekday": wd, "time_et": t, "platform": plat, "format": "short video 9:16",
                     "media": f"videos/{vid}.mp4", "cover": f"videos/{vid}_cover.jpg", "caption": f"captions/VIDEO_CAPTIONS.md ({title}, {plat})",
                     "cta": "Try the live demo (link in bio)" if plat != "youtube" else "Try the live demo (link in description)",
                     "tracked_url": u, "link_placement": place, "hypothesis": hyp,
                     "primary_metric": f"demo_started where src={src}", "secondary": "views, avg watch time, profile/link clicks", "status": "awaiting owner approval"})
        links.append({"id": rid, "src": src, "utm_source": source, "utm_medium": "organic", "utm_campaign": CAMPAIGN, "utm_content": vid, "url": u, "where": place})
    for kind, plat, t, cap, src, source, content, hyp, metric in extras:
        n += 1
        rid = f"LW01-{n:02d}"
        u = url(src, source, content) if src else ""
        media = {"carousel": f"carousels/{content}/slide_*.png", "founder": "(text; optional image carousels/c4_consignor_statement/slide_01.png)"}.get(kind, "(text only)")
        rows.append({"id": rid, "date": date, "weekday": wd, "time_et": t, "platform": plat, "format": kind, "media": media, "cover": "",
                     "caption": cap, "cta": "Try the live demo" if src else "No link (permission request)", "tracked_url": u,
                     "link_placement": "bio link" if kind == "carousel" else ("in post" if src else "none"), "hypothesis": hyp,
                     "primary_metric": metric, "secondary": "replies, saves, link clicks", "status": "awaiting owner approval" + ("; blocked until mod yes" if kind == "community" else "")})
        if src:
            links.append({"id": rid, "src": src, "utm_source": source, "utm_medium": "organic", "utm_campaign": CAMPAIGN, "utm_content": content, "url": u, "where": "bio link" if kind == "carousel" else "in post"})

for d in ["tt", "ig", "yt"]:  # static bio fallbacks when the daily rotation is missed
    s = {"tt": "tiktok", "ig": "instagram", "yt": "youtube"}[d]
    links.append({"id": f"BIO-{d.upper()}", "src": f"{d}_bio", "utm_source": s, "utm_medium": "organic", "utm_campaign": CAMPAIGN, "utm_content": "bio", "url": url(f"{d}_bio", s, "bio"), "where": "profile bio (fallback)"})

cal = ROOT / "calendar" / "CALENDAR_WEEK_01.csv"
with cal.open("w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
    w.writeheader(); w.writerows(rows)
reg = ROOT / "distribution" / "LINK_REGISTRY.csv"
reg.parent.mkdir(exist_ok=True)
with reg.open("w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=list(links[0].keys()))
    w.writeheader(); w.writerows(links)

md = ["# Calendar, launch_week_01 (Dec 3–9, 2026, times ET; PT = ET − 3 h)", "",
      "Status: **awaiting one-time owner approval.** Posting times are hypotheses (vendor 'best time' claims contradict each other; see research/CONTENT_INTELLIGENCE.md). Whatnot's weekly report appears Monday 06:00 UTC (01:00 ET), so Monday is settlement day.", "",
      "| ID | Day | ET | Platform | Asset | src | Hypothesis | Primary metric |", "|---|---|---|---|---|---|---|---|"]
for r in rows:
    src = r["tracked_url"].split("src=")[1].split("&")[0] if r["tracked_url"] else "—"
    md.append(f"| {r['id']} | {r['weekday']} {r['date'][5:]} | {r['time_et']} | {r['platform']} | `{r['media']}` | `{src}` | {r['hypothesis']} | {r['primary_metric']} |")
(ROOT / "calendar" / "CALENDAR_WEEK_01.md").write_text("\n".join(md) + "\n")
print(len(rows), "calendar rows;", len(links), "links")
