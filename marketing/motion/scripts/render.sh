#!/usr/bin/env bash
# Usage: scripts/render.sh <composition-id> <audio-timeline-basename> <out-name>
# Picture: Remotion (local Chromium headless shell). Sound: Motion Director audio engine (synthesized, -14 LUFS).
set -euo pipefail
cd "$(dirname "$0")/.."
COMP=$1; TL=$2; OUT=$3
BROWSER=${REMOTION_BROWSER:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
ENGINE=${AUDIO_ENGINE:-../../../BossADS/.claude/skills/motion-director/tools/audio_engine.py}
mkdir -p out ../videos/motion
npx remotion render src/index.ts "$COMP" "out/${OUT}_picture.mp4" --codec=h264 --crf=16 --concurrency=4 --browser-executable="$BROWSER"
python3 -I "$ENGINE" "audio/${TL}.timeline.json" "audio/${TL}_mix.wav"
ffmpeg -v error -y -i "out/${OUT}_picture.mp4" -i "audio/${TL}_mix.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "../videos/motion/${OUT}.mp4"
ffmpeg -v error -y -ss 1.6 -i "../videos/motion/${OUT}.mp4" -frames:v 1 -q:v 2 "../videos/motion/${OUT}_cover.jpg"
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate:format=duration,size -of compact "../videos/motion/${OUT}.mp4"
