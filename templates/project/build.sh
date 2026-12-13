#!/bin/sh
# One command: voice (if missing) -> sound mix -> 2K picture -> mux -> frame QA. Names come from short.json; machine
# settings (Python, GL backend, workers, temp folder) from the machine config (scripts/machine.sh).
#   sh build.sh            the full build, 1440x2560, 30 fps
#   VOICE=1 sh build.sh    regenerate the narration first (then re-check the word times in story.ts)
#   SCALE=0.5 sh build.sh  quick half-size draft
set -e
cd "$(dirname "$0")"
. scripts/machine.sh
cfg() { node -p "require('./short.json').$1"; }
SLUG=$(cfg slug); COMP=$(cfg comp); OUTPUT=$(cfg output)
SCALE=${SCALE:-1.3333333333333333}   # exactly 4/3: 1440x2560
# Remotion bundles copy public/ into the temp folder and never delete it: keep them in a folder of this project only
TMPDIR=${REMOTION_TMP:+$REMOTION_TMP/$SLUG}; TMPDIR=${TMPDIR:-$PWD/out/remotion-tmp}
export TMPDIR TEMP="$TMPDIR" TMP="$TMPDIR"; mkdir -p "$TMPDIR" "out/$SLUG"
if [ "${VOICE:-0}" = "1" ] || [ ! -f voice/voice.wav ]; then "$PY" voice/make_voice.py; fi
node scripts/framing.mjs > "out/$SLUG/framing.txt" || echo "framing: findings in out/$SLUG/framing.txt (TALK / OFF lines: check them)"
"$PY" audio/mixdown.py
mkdir -p public && cp audio/mix.wav public/mix.wav   # Studio preview plays this copy (Studio ignores symlinks)
npx remotion render src/index.ts "$COMP" "out/$SLUG/video.mp4" --codec h264 --crf 16 --scale "$SCALE" --gl="$GL" --concurrency "$WORKERS" --log=error
ffmpeg -v error -y -i "out/$SLUG/video.mp4" -i audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k -movflags +faststart "$OUTPUT"
node scripts/shots.mjs
"$PY" scripts/short_qa.py "$OUTPUT" "out/$SLUG/qa" "out/$SLUG/shots.json"
rm -rf "$TMPDIR"
echo "done: $PWD/$OUTPUT"
