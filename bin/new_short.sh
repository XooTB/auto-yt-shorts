#!/bin/sh
# Start a new short from the skill's templates: each short gets its OWN COPY of the engine (no shared import), so an
# engine change later can never change how an old short renders.
#   sh bin/new_short.sh [--example] <project-dir> <slug> <CompName> "<Title>" [<existing project to hard-link node_modules from>]
# The story files a new short always rewrites (story.ts, sets.ts, scenes.ts, roles.ts, audio/score.py, audio/fx.py,
# SCRIPT.md, voice/lines.json) are NOT put in place: their starters go to starter/ for reference, so the real files are
# written fresh (an agent's write tool refuses to overwrite a file it has not read). The project does not type-check
# until those files exist. --example keeps the small working example in place instead (template tests, style check).
# e.g. sh bin/new_short.sh ../shorts/great-molasses molasses MolassesShort "The Great Molasses Flood"
# Without the last argument, node_modules come from NODE_MODULES_FROM in the machine config (bin/machine.sh).
# Layout made:
#   short.json  package.json  tsconfig.json  build.sh  SCRIPT.md  src/index.ts  src/Root.tsx
#   src/videos/<slug>/engine/   ENGINE: the look (world, ink, lens, grade, characters, stage helpers, timeline machinery)
#   src/videos/<slug>/*.ts      STORY:  story.ts (shots, words, cameras, lens), sets.ts, scenes.ts, roles.ts
#   audio/   engine: dsp, instruments, sampled, sfx_gen, band, foley, mixdown, vendor/ (sampler, pluck)   story: score.py, fx.py
#   voice/   make_voice.py, tts.py, asr_check.py + lines.json      scripts/  stills, shots, QA, sheets
set -e
EXAMPLE=0; [ "${1:-}" = "--example" ] && { EXAMPLE=1; shift; }
[ $# -ge 4 ] || { sed -n 2,10p "$0"; exit 1; }
K=$(cd "$(dirname "$0")/.." && pwd); T=$K/templates
. "$T/scripts/machine.sh"
DIR=$1; SLUG=$2; COMP=$3; TITLE=$4; FROM=${5:-${NODE_MODULES_FROM:-}}
[ -e "$DIR/src" ] && { echo "$DIR already has a src/ folder: not overwriting"; exit 1; }
# Every short starts from everything learned: refuse while the last short's step 11 is unfinished (uncommitted
# learnings / engine changes in this skill, or a project whose engine was changed after the template and never
# brought back). An autonomous run never sets SKIP_DRIFT: it finishes the last short's step 11 (commit, port the engine back).
if [ "${SKIP_DRIFT:-0}" != 1 ] && [ $EXAMPLE = 0 ]; then   # template tests (--example, the style check) run before the commit
  dirty=$(git -C "$K" status --porcelain -- learnings templates bin references SKILL.md 2>/dev/null)
  [ -n "$dirty" ] && { echo "the skill has uncommitted changes (the last short's step 11 is not done): commit them first"; echo "$dirty"; exit 1; }
  tpl_t=$(git -C "$K" log -1 --format=%ct -- templates/engine 2>/dev/null || echo 0)
  drift=""
  if [ -f "$K/.projects" ]; then while IFS= read -r P; do
    for e in "$P"/src/videos/*/engine; do [ -d "$e" ] || continue
      for f in "$e"/*.ts "$e"/*.tsx; do [ -f "$f" ] || continue; b=$(basename "$f")
        [ -f "$T/engine/$b" ] || continue
        if ! cmp -s "$f" "$T/engine/$b" && [ "$(stat -c %Y "$f" 2>/dev/null || stat -f %m "$f")" -gt "$tpl_t" ]; then drift="$drift
  $f"; fi
      done; done
  done < "$K/.projects"; fi
  [ -n "$drift" ] && { echo "engine files changed in a project after the template and never brought back to templates/engine (references/MAINTAIN.md):$drift"; echo "merge them into templates/engine (style check, api_doc, commit), or rerun with SKIP_DRIFT=1 if the user chose to drop them"; exit 1; }
fi
case $SLUG in *[!a-z0-9_]*|"") echo "slug: lowercase letters, digits, _ only"; exit 1;; esac
[ $EXAMPLE = 1 ] || [ "${SKIP_DRIFT:-0}" = 1 ] || python3 "$K/bin/next.py" start "$DIR"   # unfinished until uploads.log has it (bin/next.py)
mkdir -p "$DIR/src/videos/$SLUG/engine" "$DIR/audio" "$DIR/voice" "$DIR/scripts" "$DIR/public" "$DIR/out"
cp "$T"/project/package.json "$T"/project/package-lock.json "$T"/project/tsconfig.json "$T"/project/build.sh "$T"/project/deliver.sh "$T"/project/short.json "$T"/project/.gitignore "$DIR/"
cp "$T"/project/src/index.ts "$T"/project/src/Root.tsx "$T"/project/src/Sheet.tsx "$DIR/src/"
cp "$T"/engine/* "$DIR/src/videos/$SLUG/engine/"
cp "$T"/story/*.ts "$DIR/src/videos/$SLUG/"
cp "$T"/audio/*.py "$DIR/audio/"; mkdir -p "$DIR/audio/vendor"; cp "$T"/audio/vendor/*.py "$T"/audio/vendor/LICENSE "$DIR/audio/vendor/"
cp "$T"/voice/make_voice.py "$T"/voice/tts.py "$T"/voice/asr_check.py "$DIR/voice/"; cp "$T"/voice/lines_example.json "$DIR/voice/lines.json"
cp "$T"/scripts/* "$DIR/scripts/"; chmod +x "$DIR/scripts/py"
if [ $EXAMPLE = 1 ]; then cp "$T"/story/SCRIPT_starter.md "$DIR/SCRIPT.md"; else cp "$T"/SCRIPT_example.md "$DIR/SCRIPT.md"; fi
if [ $EXAMPLE = 0 ]; then
  mkdir -p "$DIR/starter"
  for f in story sets scenes roles; do mv "$DIR/src/videos/$SLUG/$f.ts" "$DIR/starter/$f.ts.txt"; done
  mv "$DIR/audio/score.py" "$DIR/starter/score.py.txt"; mv "$DIR/audio/fx.py" "$DIR/starter/fx.py.txt"
  mv "$DIR/voice/lines.json" "$DIR/starter/lines_example.json"
  mv "$DIR/SCRIPT.md" "$DIR/starter/SCRIPT_template.md"; cp "$T"/story/SCRIPT_starter.md "$DIR/starter/SCRIPT_starter.md"
fi
esc() { printf '%s' "$1" | sed 's/[\/&|]/\\&/g'; }
for f in "$DIR/short.json" "$DIR/src/Root.tsx" "$DIR/src/Sheet.tsx" "$DIR/SCRIPT.md" "$DIR/starter/SCRIPT_template.md"; do
  [ -f "$f" ] || continue
  sed -i.bak "s|__SLUG__|$(esc "$SLUG")|g; s|__COMP__|$(esc "$COMP")|g; s|__TITLE__|$(esc "$TITLE")|g" "$f" && rm -f "$f.bak"   # -i.bak: GNU and BSD (macOS) sed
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
[ $EXAMPLE = 1 ] || [ "${SKIP_DRIFT:-0}" = 1 ] || (cd "$DIR" && pwd) >> "$K/.projects"   # machine-local list of shorts for the drift check above
[ $EXAMPLE = 1 ] || [ "${SKIP_DRIFT:-0}" = 1 ] || python3 "$K/bin/next.py" made "$DIR"
echo "new short: $DIR (composition $COMP, story in src/videos/$SLUG/)"
[ $EXAMPLE = 1 ] || echo "write fresh: SCRIPT.md, voice/lines.json, src/videos/$SLUG/{story,sets,scenes,roles}.ts, audio/{score,fx}.py (starters in starter/; engine API in src/videos/$SLUG/engine/API.md)"
