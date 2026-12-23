#!/bin/sh
# Style lock: proves this machine + this skill still make the exact same look and sound.
# Rebuilds the cake example (examples/cake) from templates/ exactly as a new short would be made, renders the
# reference frames, fingerprints the score and the effects, and compares them with style-lock/.
#   sh bin/style_check.sh            check (exit 1 on drift); run on a new machine, after pulling engine changes, and before
#                                    committing any change to templates/engine or templates/audio
#   sh bin/style_check.sh --picture  frames only (~2 min)        --sound  sound only (~1.5 min)
#   sh bin/style_check.sh --update   re-record the references: ONLY after the user approved a change of the look
#                                    or the sound; commit the new style-lock/ together with that change
# The rebuild lives in ${XDG_CACHE_HOME:-~/.cache}/cartoon-3d-shorts/style-check (node_modules kept between runs).
set -e
K=$(cd "$(dirname "$0")/.." && pwd)
MODE=check; DO_PIC=1; DO_SND=1
for a in "$@"; do case $a in
  --update) MODE=update;; --picture) DO_SND=0;; --sound) DO_PIC=0;;
  *) sed -n 2,10p "$0"; exit 2;; esac; done
. "$K/templates/scripts/machine.sh"
node "$K/bin/api_doc.mjs" --check || echo "(not a style failure, but commit an up-to-date API.md with the engine change)"
C=${XDG_CACHE_HOME:-$HOME/.cache}/cartoon-3d-shorts/style-check
BASE=$C/base; RUN=$C/run
FRAMES=$(cat "$K/style-lock/frames.txt")
mkdir -p "$BASE"
# node_modules exactly as locked: kept in $BASE between runs, refreshed when the lock changes
cp "$K/templates/project/package.json" "$K/templates/project/package-lock.json" "$BASE/"
if ! node "$K/bin/lockcheck.mjs" "$BASE/package-lock.json" "$BASE/node_modules" >/dev/null 2>&1; then
  rm -rf "$BASE/node_modules"
  if [ -n "${NODE_MODULES_FROM:-}" ] && node "$K/bin/lockcheck.mjs" "$BASE/package-lock.json" "$NODE_MODULES_FROM/node_modules" >/dev/null 2>&1; then
    cp -al "$NODE_MODULES_FROM/node_modules" "$BASE/" 2>/dev/null || cp -a "$NODE_MODULES_FROM/node_modules" "$BASE/"
  else (cd "$BASE" && npm ci --no-audit --no-fund); fi
fi
rm -rf "$RUN"
SKIP_DRIFT=1 sh "$K/bin/new_short.sh" "$RUN" cake CakeShort "Let Them Eat Brioche" "$BASE" >/dev/null
cp "$K"/examples/cake/*.ts "$RUN/src/videos/cake/"
cp "$K"/examples/cake/audio/*.py "$RUN/audio/"
# the cake short predates captions and character lines: no starter words or mouths may leak into the lock frames
printf 'import type { Word } from "./engine/captions";\nexport const WORDS: Word[] = [];\n' > "$RUN/src/videos/cake/words.ts"
printf 'import type { Talk } from "./engine/talk";\nexport const TALK: Talk[] = [];\n' > "$RUN/src/videos/cake/talk.ts"
cd "$RUN"
npx tsc --noEmit -p .
mkdir -p out/lock
[ $DO_PIC = 1 ] && node scripts/stills.mjs out/lock/f_ "$FRAMES" 0.5 | grep -v "^still" || true
[ $DO_SND = 1 ] && echo "sound: rendering the score and the effects ..."
"$PY" "$K/bin/style_compare.py" "$MODE" "$K/style-lock" "$RUN" "$DO_PIC" "$DO_SND"
