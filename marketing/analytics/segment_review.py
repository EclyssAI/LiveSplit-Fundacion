"""Segment review for batch 02: card_shops vs tcg_singles (rubric in EVAL_24_48_72.md section 5).

Usage: python3 marketing/analytics/segment_review.py [marketing/analytics/SEGMENT_DASHBOARD.csv] [--checkpoint 72h]
Blank or 'NA' cells are unavailable and are reported as gaps, never counted as zero. '0' means we looked and it was zero.
Reads only the CSV; prints to stdout; writes nothing.
"""
import argparse
import csv
from collections import defaultdict

# Same scale as LEARNING_LOOP.md section 3 (statement_viewed is replaced by demo_completed; written intent = volunteer weight).
W = {"qualified_replies": 3, "demo_started": 1, "demo_completed": 2, "pricing_cta_click": 4, "interest_dm_or_email": 6, "interest_submitted": 6}
SITE = ["landing_views", "cta_demo_click", "demo_started", "demo_completed", "pricing_view", "pricing_cta_click"]
MIN_DEMO_STARTS = 5        # per leading segment, when site data is available
MIN_QR_NO_SITE = 2         # qualified replies needed when site data is unavailable
GAP_ABS, GAP_REL = 3, 0.25  # leader must beat runner-up by max(3, 25% of leader score)
CONCENTRATION = 0.75       # share of leader score from one platform that triggers a confound flag
SEGMENTS = ("card_shops", "tcg_singles")
CHECKPOINTS = ("24h", "48h", "72h")


def num(v):
    v = (v or "").strip()
    if v == "" or v.upper() == "NA":
        return None
    try:
        return float(v)
    except ValueError:
        return None


def dc_from_notes(notes):
    """demo_completed upper bound from 'sv= sc= pdf= csv=' in notes: min(sv, sc+pdf+csv). None if any part missing."""
    parts = {}
    for tok in (notes or "").replace(";", " ").split():
        if "=" in tok:
            k, v = tok.split("=", 1)
            parts[k.strip().lower()] = num(v)
    if all(parts.get(k) is not None for k in ("sv", "sc", "pdf", "csv")):
        return min(parts["sv"], parts["sc"] + parts["pdf"] + parts["csv"])
    return None


def agg(rows):
    """Sum each metric over rows; a metric is None only if every row is NA for it."""
    out, gaps = {}, defaultdict(int)
    for k in set(W) | set(SITE) | {"views", "qualified_replies"}:
        vals = [r[k] for r in rows if r[k] is not None]
        out[k] = sum(vals) if vals else None
        gaps[k] = len(rows) - len(vals)
    return out, gaps


def score(m):
    return sum(w * m[k] for k, w in W.items() if m.get(k) is not None)


def fmt(v):
    return "NA" if v is None else f"{v:g}"


def load(path):
    rows = []
    for r in csv.DictReader(open(path, newline="")):
        d = dict(r)
        for k in set(W) | set(SITE) | {"views"}:
            d[k] = num(r.get(k))
        if d["demo_completed"] is None:
            d["demo_completed"] = dc_from_notes(r.get("notes"))
        d["published"] = (r.get("published_at_et") or "").strip().upper() not in ("", "NA")
        rows.append(d)
    return rows


def verdict(cp, seg_m, seg_rows, seg_plat_scores):
    if cp == "24h":
        return "EARLY READ: no verdict at 24h (sanity check only)."
    a, b = SEGMENTS
    for s in SEGMENTS:
        unpublished = [r["post_id"] for r in seg_rows[s] if not r["published"]]
        unchecked = [r["post_id"] for r in seg_rows[s] if r["published"] and r["qualified_replies"] is None]
        if unpublished or unchecked:
            return f"INSUFFICIENT DATA: {s} has unpublished {unpublished or '-'} / replies not checked {unchecked or '-'}."
    qr = {s: seg_m[s]["qualified_replies"] or 0 for s in SEGMENTS}
    wi = {s: (seg_m[s]["interest_dm_or_email"] or 0) + (seg_m[s]["interest_submitted"] or 0) for s in SEGMENTS}
    sc = {s: score(seg_m[s]) for s in SEGMENTS}
    if all(qr[s] + wi[s] == 0 for s in SEGMENTS):
        return "INSUFFICIENT DATA: 0 qualified replies and 0 written intent in both segments (views/demo starts alone never decide)."
    # Intent override: written $9.99 intent is the closest thing to a paying subscriber we can observe.
    if (wi[a] > 0) != (wi[b] > 0):
        lead, why = (a if wi[a] > 0 else b), "intent override (only segment with written $9.99 intent)"
    else:
        lead = a if sc[a] >= sc[b] else b
        why = "score"
    other = b if lead == a else a
    m = seg_m[lead]
    site_ok = m["demo_started"] is not None
    if wi[lead] == 0:
        if site_ok and (m["demo_started"] or 0) < MIN_DEMO_STARTS:
            return f"INSUFFICIENT DATA: {lead} leads but has {fmt(m['demo_started'])} demo starts (< {MIN_DEMO_STARTS}) and no written intent."
        if not site_ok and qr[lead] < MIN_QR_NO_SITE:
            return f"INSUFFICIENT DATA: site data unavailable and {lead} has {qr[lead]:g} qualified replies (< {MIN_QR_NO_SITE})."
    gap_needed = max(GAP_ABS, GAP_REL * sc[lead])
    tag = "LEANING" if cp == "48h" else "VERDICT"
    if why == "score" and sc[lead] - sc[other] < gap_needed:
        tb = None
        for name, f in (("written intent", lambda s: wi[s]), ("qualified replies", lambda s: qr[s]),
                        ("demo completion", lambda s: (seg_m[s]["demo_completed"] or 0) / seg_m[s]["demo_started"]
                         if (seg_m[s]["demo_started"] or 0) >= MIN_DEMO_STARTS and seg_m[s]["demo_completed"] is not None else -1),
                        ("views", lambda s: seg_m[s]["views"] or 0)):
            if f(a) != f(b):
                tb = (a if f(a) > f(b) else b, name)
                break
        lean = f"; tie-break lean: {tb[0]} by {tb[1]}" if tb else ""
        return f"NO CLEAR DIFFERENCE: gap {sc[lead] - sc[other]:g} < {gap_needed:g}{lean}."
    plat = seg_plat_scores[lead]
    total = sum(plat.values()) or 1
    top_p, top_s = max(plat.items(), key=lambda kv: kv[1]) if plat else ("-", 0)
    conf = f" Platform-concentrated: {top_s / total:.0%} from {top_p}; re-test before generalizing." if top_s / total > CONCENTRATION else ""
    site = "" if site_ok else " Site data unavailable: based on replies/intent only."
    return f"{tag}: {lead} likelier to produce a paying subscriber ({why}; {sc[lead]:g} vs {sc[other]:g}).{conf}{site}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("path", nargs="?", default="marketing/analytics/SEGMENT_DASHBOARD.csv")
    ap.add_argument("--checkpoint", choices=CHECKPOINTS)
    a = ap.parse_args()
    only = a.checkpoint
    rows = load(a.path)
    for cp in CHECKPOINTS:
        if only and cp != only:
            continue
        cr = [r for r in rows if r["checkpoint"] == cp]
        pub = [r for r in cr if r["published"]]
        print(f"\n=== {cp}: {len(pub)}/{len(cr)} posts published ===")
        if not pub:
            print("  NOT STARTED: no published_at_et filled for this checkpoint.")
            continue
        print("  By post (score; views are shown, never scored):")
        for r in sorted(pub, key=lambda r: -score(r)):
            na = [k for k in list(W) + ["views"] if r[k] is None]
            dc_rate = f"{r['demo_completed'] / r['demo_started']:.0%}" if r["demo_started"] and r["demo_completed"] is not None else "NA"
            print(f"    {r['post_id']} {r['segment']:<11} {r['platform']:<9} score={score(r):g} QR={fmt(r['qualified_replies'])} "
                  f"intent={fmt(r['interest_dm_or_email'])} DS={fmt(r['demo_started'])} DC<={fmt(r['demo_completed'])} ({dc_rate}) "
                  f"PCTA={fmt(r['pricing_cta_click'])} views={fmt(r['views'])}" + (f"  [NA: {', '.join(na)}]" if na else ""))
        seg_m, seg_rows, seg_plat = {}, {}, defaultdict(dict)
        for s in SEGMENTS:
            seg_rows[s] = [r for r in cr if r["segment"] == s]
            seg_m[s], gaps = agg([r for r in seg_rows[s] if r["published"]])
            for r in seg_rows[s]:
                if r["published"]:
                    seg_plat[s][r["platform"]] = score(r)
            m = seg_m[s]
            print(f"  Segment {s:<11} score={score(m):g} QR={fmt(m['qualified_replies'])} intent={fmt(m['interest_dm_or_email'])} "
                  f"submitted={fmt(m['interest_submitted'])} DS={fmt(m['demo_started'])} DC<={fmt(m['demo_completed'])} "
                  f"PCTA={fmt(m['pricing_cta_click'])} views={fmt(m['views'])}")
            missing = {k: n for k, n in gaps.items() if n and k in set(W) | {"views"}}
            if missing:
                print(f"    gaps (rows NA): {', '.join(f'{k}={n}' for k, n in sorted(missing.items()))}")
        plats = sorted({r["platform"] for r in pub})
        print("  By platform (segment scores side by side; compare segments within a platform, not platforms):")
        for p in plats:
            print("    " + p.ljust(10) + "  ".join(f"{s}={fmt(seg_plat[s].get(p))}" for s in SEGMENTS))
        print("  " + verdict(cp, seg_m, seg_rows, seg_plat))
    print("\nReminder: event counts per src are not per-visitor funnels; demo_completed is an upper bound. No new creatives until the owner reviews the 72h report.")


if __name__ == "__main__":
    main()
