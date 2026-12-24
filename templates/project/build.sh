#!/bin/sh
# One command: voice (if missing) -> sound mix -> final picture -> mux -> frame QA. Names come from short.json; machine
# settings (Python, GL backend, workers, temp folder) from the machine config (scripts/machine.sh).
#   sh build.sh            the full build at short.json finalScale (1 = 1080x1920, 4/3 = 1440x2560), 30 fps
#   VOICE=1 sh build.sh    regenerate the narration first (then re-check the word times in story.ts)
#   SCALE=0.5 DRAFT=1 sh build.sh  half-size draft for the review (never deliverable); stops on the same gates as the final
#   FRAMING=look ...       render in spite of framing blockers, only to look at a blocked shot in motion (never deliverable)
# It refuses to start while your own pass on the current draft is unfinished (own_pass.py): find every fault of a draft,
# fix them in one batch, build once.
# It stops on a story file that keeps module-level state (state_lint) and on a render that does not show what the
# stills show (render_match): both mean the stills you checked are not the video you made.
set -e
cd "$(dirname "$0")"
. scripts/machine.sh
cfg() { node -p "require('./short.json').$1"; }
SLUG=$(cfg slug); COMP=$(cfg comp); OUTPUT=$(cfg output)
SCALE=${SCALE:-$(cfg "finalScale || 4 / 3")}   # short.json finalScale: 1 = 1080x1920 (1K), 4/3 = 1440x2560 (2K); no key = 2K
# Remotion bundles copy public/ into the temp folder and never delete it: keep them in a folder of this project only
TMPDIR=${REMOTION_TMP:+$REMOTION_TMP/$SLUG}; TMPDIR=${TMPDIR:-$PWD/out/remotion-tmp}
export TMPDIR TEMP="$TMPDIR" TMP="$TMPDIR"; mkdir -p "$TMPDIR" "out/$SLUG"
"$PY" scripts/own_pass.py
if [ "${VOICE:-0}" = "1" ] || [ ! -f voice/voice.wav ]; then "$PY" voice/make_voice.py; fi
node scripts/state_lint.mjs
# the framing gate stops every build, drafts too, on a blocker (out/$SLUG/framing.txt, BLOCK lines): it takes a second, a build many minutes
if ! node scripts/framing.mjs > "out/$SLUG/framing.txt"; then
  grep -E "BLOCK|GATE" "out/$SLUG/framing.txt"
  if [ "${FRAMING:-}" = "look" ]; then echo "framing gate failed: FRAMING=look, rendering anyway (this build cannot be delivered)"; else exit 1; fi
fi
"$PY" audio/mixdown.py
mkdir -p public && cp audio/mix.wav public/mix.wav   # Studio preview plays this copy (Studio ignores symlinks)
npx remotion render src/index.ts "$COMP" "out/$SLUG/video.mp4" --codec h264 --crf 16 --scale "$SCALE" --gl="$GL" --concurrency "$WORKERS" --log=error
ffmpeg -v error -y -i "out/$SLUG/video.mp4" -i audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k -movflags +faststart "$OUTPUT"
node scripts/shots.mjs
"$PY" scripts/short_qa.py "$OUTPUT" "out/$SLUG/qa" "out/$SLUG/shots.json"
# three fresh stills per shot against the same frames of the render (about 3-4 min); fails the build on a mismatch
"$PY" scripts/render_match.py "out/$SLUG/video.mp4" "out/$SLUG/match" "out/$SLUG/shots.json" --render
rm -rf "$TMPDIR"
"$PY" scripts/review_pack.py
echo "done: $PWD/$OUTPUT"
echo "next: your own pass (verdict_self.json), then the independent review of the JUDGE lines (two fresh sub-agents A and B, references/REVIEW.md, out/$SLUG/review/), answers.json, then sh deliver.sh"
