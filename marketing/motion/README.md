# ShowSplit motion videos (Remotion)

Motion-reveal cut of the launch videos: a 3 s pop-up intro, then **real UI from the live demo** (element screenshots
at 3x + one real screen recording), revealed with the brand motif (the slab label split 70/30, consignor blue / kept
green) as the wipe device, drawn highlight rings on real numbers, kinetic captions and a pop CTA. Sample data only.

## Pipeline
1. `node scripts/capture.cjs` — screenshots of UI pieces from https://showsplit-demo.vercel.app + `public/ui/boxes.json`
   (pixel boxes of key numbers, so rings land on the real values).
2. `src/kit.tsx` — motif wipe, pop words, chips, rings, markers, camera, drift, end card. `src/<Film>.tsx` — one film.
3. `scripts/render.sh <composition> <audio-timeline> <out>` — Remotion renders the picture with the local Chromium
   headless shell; the Motion Director audio engine (BossADS `.claude/skills/motion-director/tools/audio_engine.py`)
   synthesizes score + SFX from `audio/<name>.timeline.json` (−14 LUFS, license-clean); FFmpeg muxes.
4. QA: `python3 -I <BossADS>/.claude/skills/motion-director/tools/qa.py <mp4> <timeline> <outdir>`.

| Film | Composition | Output | QA |
|---|---|---|---|
| The Late Refund | `late-refund-motion` | `../videos/motion/late_refund_motion_v1.mp4` (23.5 s, 1080×1920, 30 fps, AAC) | G1–G8 PASS (`../videos/motion/qa/qa.md`) |
| Sold isn't what you kept — segment: card shops (animated ledger) | `sold-vs-kept-cardshops` | `../videos/motion/sold_vs_kept_cardshops_v1.mp4` (21 s) | G1–G8 PASS (`qa_sold_vs_kept_cardshops_v1/`) |
| The columns you rebuild every Monday — segment: TCG singles (sheet vs. statement) | `columns-tcg` | `../videos/motion/columns_tcg_v1.mp4` (23 s) | G1–G8 PASS (`qa_columns_tcg_v1/`) |

## Why Remotion (skill search, 2026-12-02, `npx skills find`)
- Installed: `remotion-dev/skills` → `remotion-create`, `remotion-markup`, `remotion-render` (BossADS `.claude/skills/`;
  Markdown + examples, audited before install).
- Also evaluated: `heygen-com/hyperframes` (Apache-2.0, 1.8M installs). Not chosen: its CLI sends a usage beacon tied to a
  HeyGen account and reports plan usage; Remotion renders fully locally.
- License: Remotion is free for individuals and companies of up to 3 people (remotion.dev/docs/license/pricing); CLI
  renders send no telemetry without a license key. Re-check if the team grows past 3.
- Dependencies: lint tooling removed from the scaffold (a Babel tarball 404 blocked install); render deps only.

Requires Python `scipy soundfile pyloudnorm` for audio, plus `opencv-python-headless librosa` for QA.
