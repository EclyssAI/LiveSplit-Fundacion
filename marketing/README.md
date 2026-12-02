# ShowSplit organic growth operation

Start here: `reports/FINAL_REPORT_GROWTH_01.md` → `distribution/APPROVAL_BATCH_01.md`.

| Folder | What's in it |
|---|---|
| `research/` | Community map, pain discussions + keywords, creators, content intelligence (agent research, labelled VF/SNIPPET/EST/HY) |
| `strategy/` | Growth readiness check, interest form spec, commercial validation plan |
| `assets/` | Archivo font (OFL), logos, `ui/` real screenshots of the live demo (sample data) |
| `videos/` | 7 vertical MP4s + covers; `src/` recorder/compositor (`node src/build.cjs <id\|all>`); `qa/` contact sheets |
| `carousels/` | 5 carousel sets (PNG); `src/` capture + renderer |
| `captions/` | Video and carousel captions, community texts, founder post, volunteer message |
| `calendar/` | Week-1 calendar (CSV + MD) and its generator |
| `distribution/` | Process, connections, approval batch, tracked-link registry |
| `analytics/` | Post log, learning loop, weekly review script |
| `reports/` | Final report, weekly reviews, hypotheses for the owner |

Excluded from Vercel deploys via `.vercelignore`. Rebuild everything from the live demo:
`cd marketing/videos/src && node build.cjs all` · `cd marketing/carousels/src && node capture.cjs && node render.cjs` ·
`python3 marketing/calendar/build_calendar.py`.
