#!/bin/sh
# Start a new short from the skill's templates: each short gets its OWN COPY of the engine (no shared import), so an
# engine change later can never change how an old short renders.
#   sh bin/new_short.sh <project-dir> <slug> <CompName> "<Title>" [<existing project to hard-link node_modules from>]
# e.g. sh bin/new_short.sh ../shorts/great-molasses molasses MolassesShort "The Great Molasses Flood"
# Without the last argument, node_modules come from NODE_MODULES_FROM in the machine config (bin/machine.sh).
# Layout made:
#   short.json  package.json  tsconfig.json  build.sh  SCRIPT.md  src/index.ts  src/Root.tsx
#   src/videos/<slug>/engine/   ENGINE: the look (world, ink, lens, grade, characters, stage helpers, timeline machinery)
#   src/videos/<slug>/*.ts      STORY:  story.ts (shots, words, cameras, lens), sets.ts, scenes.ts, roles.ts
#   audio/   engine: dsp, instruments, sampled, sfx_gen, band, foley, mixdown   story: score.py, fx.py
#   voice/   make_voice.py + lines.json      scripts/  stills, shots, QA, sheets
set -e
[ $# -ge 4 ] || { sed -n 2,6p "$0"; exit 1; }
K=$(cd "$(dirname "$0")/.." && pwd); T=$K/templates
. "$T/scripts/machine.sh"
DIR=$1; SLUG=$2; COMP=$3; TITLE=$4; FROM=${5:-${NODE_MODULES_FROM:-}}
[ -e "$DIR/src" ] && { echo "$DIR already has a src/ folder: not overwriting"; exit 1; }
case $SLUG in *[!a-z0-9_]*|"") echo "slug: lowercase letters, digits, _ only"; exit 1;; esac
mkdir -p "$DIR/src/videos/$SLUG/engine" "$DIR/audio" "$DIR/voice" "$DIR/scripts" "$DIR/public" "$DIR/out"
cp "$T"/project/package.json "$T"/project/package-lock.json "$T"/project/tsconfig.json "$T"/project/build.sh "$T"/project/short.json "$T"/project/.gitignore "$DIR/"
cp "$T"/project/src/index.ts "$T"/project/src/Root.tsx "$T"/project/src/Sheet.tsx "$DIR/src/"
cp "$T"/engine/* "$DIR/src/videos/$SLUG/engine/"
cp "$T"/story/*.ts "$DIR/src/videos/$SLUG/"
cp "$T"/audio/*.py "$DIR/audio/"
cp "$T"/voice/make_voice.py "$DIR/voice/"; cp "$T"/voice/lines_example.json "$DIR/voice/lines.json"
cp "$T"/scripts/* "$DIR/scripts/"; chmod +x "$DIR/scripts/py"
cp "$T"/SCRIPT_example.md "$DIR/SCRIPT.md"
esc() { printf '%s' "$1" | sed 's/[\/&|]/\\&/g'; }
for f in "$DIR/short.json" "$DIR/src/Root.tsx" "$DIR/src/Sheet.tsx" "$DIR/SCRIPT.md"; do
  sed -i "s|__SLUG__|$(esc "$SLUG")|g; s|__COMP__|$(esc "$COMP")|g; s|__TITLE__|$(esc "$TITLE")|g" "$f"
done
# node_modules: exactly the versions in package-lock.json (the tested engine). Link them from another project only if
# that project has exactly those versions; otherwise install them with npm ci (~1.5 GB, once per machine).
if [ -n "$FROM" ] && [ -d "$FROM/node_modules" ] && node "$K/bin/lockcheck.mjs" "$DIR/package-lock.json" "$FROM/node_modules"; then
  cp -al "$FROM/node_modules" "$DIR/" 2>/dev/null || cp -a "$FROM/node_modules" "$DIR/"
  echo "node_modules: linked from $FROM"
else
  [ -n "$FROM" ] && echo "node_modules: $FROM does not match the lock, installing instead"
  (cd "$DIR" && npm ci --no-audit --no-fund)
  echo "node_modules: installed with npm ci"
fi
echo "new short: $DIR (composition $COMP, story in src/videos/$SLUG/)"
