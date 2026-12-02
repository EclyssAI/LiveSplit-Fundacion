"""Weekly review: ranks posts and creatives from POST_LOG.csv using the score in LEARNING_LOOP.md §3.

Usage: python3 marketing/analytics/weekly_review.py marketing/analytics/POST_LOG.csv
Blank or 'NA' cells are treated as unavailable (reported), never as zero.
"""
import csv
import sys
from collections import defaultdict

W = {"substantive_replies": 3, "demo_started_src": 1, "statement_viewed_src": 2, "pricing_cta_click_src": 4, "qualified_sellers_identified": 6}


def num(v):
    v = (v or "").strip()
    if v == "" or v.upper() == "NA":
        return None
    try:
        return float(v)
    except ValueError:
        return None


rows = list(csv.DictReader(open(sys.argv[1] if len(sys.argv) > 1 else "marketing/analytics/POST_LOG.csv")))
posted = [r for r in rows if r.get("post_url")]
print(f"{len(posted)}/{len(rows)} rows posted")
by_creative = defaultdict(lambda: {"score": 0.0, "views": 0.0, "demo": 0.0, "posts": 0, "missing": set()})
ranked = []
for r in posted:
    score, missing = 0.0, []
    for k, w in W.items():
        v = num(r.get(k))
        if v is None:
            missing.append(k)
        else:
            score += w * v
    views = num(r.get("views"))
    a = r["asset"]
    creative = a.split("/")[-1][:-4] if a.endswith(".mp4") else (a.split("/")[1] if a.startswith("carousels/") else (r.get("src") or r["id"]))
    c = by_creative[creative]
    c["score"] += score; c["posts"] += 1; c["views"] += views or 0; c["demo"] += num(r.get("demo_started_src")) or 0; c["missing"].update(missing)
    ranked.append((score, views or 0, r["id"], r["platform"], creative, missing))
ranked.sort(reverse=True)
print("\nPosts by score (views break ties):")
for s, v, i, p, c, m in ranked:
    print(f"  {i} {p:<10} {c:<24} score={s:g} views={v:g}" + (f"  [unavailable: {', '.join(m)}]" if m else ""))
print("\nCreatives:")
for c, d in sorted(by_creative.items(), key=lambda kv: -kv[1]["score"]):
    flag = "  CUT? >=1000 views, 0 demo starts" if d["views"] >= 1000 and d["demo"] == 0 else ""
    print(f"  {c:<24} posts={d['posts']} score={d['score']:g} views={d['views']:g} demo_started={d['demo']:g}{flag}")
if sum(d["demo"] for d in by_creative.values()) < 30:
    print("\nNote: fewer than 30 demo starts in total; treat the ranking as direction, not proof.")
