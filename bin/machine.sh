#!/bin/sh
# This machine's settings for the skill, kept OUTSIDE the skill folder so the skill stays the same on every machine.
#   sh bin/machine.sh                 write the config if it is missing (detected values), then check everything
#   sh bin/machine.sh --videos [<folder>]  set SHORTS_VIDEOS, the folder this machine's shorts live in (one project
#                                     folder per short; the upload browser's sign-in belongs to it). No folder given:
#                                     <this OS's Videos folder>/auto-yt-shorts. Creates it and prints it.
#   sh bin/machine.sh --test <project> also render one still of that project with the configured GL backend and check
#                                     that it is not blank (a wrong backend gives black or empty frames)
# Config: $CARTOON_SHORTS_ENV, else ${XDG_CONFIG_HOME:-~/.config}/cartoon-3d-shorts/machine.env. Edit it by hand to
# change a value; delete it to detect again. Every project script reads it (scripts/machine.sh, scripts/machine.mjs).
K=$(cd "$(dirname "$0")/.." && pwd)

. "$K/templates/scripts/machine.sh"
if [ "${1:-}" = "--videos" ]; then
  V=${2:-}
  if [ -z "$V" ]; then
    case $(uname -s) in
      Darwin) base=$HOME/Movies ;;
      Linux) base=$(xdg-user-dir VIDEOS 2>/dev/null); { [ -z "$base" ] || [ "$base" = "$HOME" ]; } && base=$HOME/Videos ;;
      *) base=${USERPROFILE:-$HOME}/Videos ;;
    esac
    V=$base/auto-yt-shorts
  fi
  case $V in '~'*) V=$HOME${V#\~};; esac
  mkdir -p "$V" && V=$(cd "$V" && pwd) || { echo "cannot create $V"; exit 1; }
  awk -v v="$V" 'index($0, "SHORTS_VIDEOS=") == 1 { if (!d) print "SHORTS_VIDEOS=" v; d = 1; next } { print }
    END { if (!d) { print "# the folder this machine'"'"'s shorts live in (sh bin/machine.sh --videos); runs start from a session opened here"; print "SHORTS_VIDEOS=" v } }' \
    "$MACHINE_ENV" > "$MACHINE_ENV.tmp" && mv "$MACHINE_ENV.tmp" "$MACHINE_ENV"
  echo "SHORTS_VIDEOS=$V"; exit 0
fi
ok=0; bad=0
pass() { printf '  ok    %s\n' "$1"; ok=$((ok + 1)); }
fail() { printf '  FIX   %s\n' "$1"; bad=$((bad + 1)); }
echo "config: $MACHINE_ENV"
echo "  SHORTS_DATA=$SHORTS_DATA  PY=$PY  GL=$GL  WORKERS=$WORKERS  REMOTION_TMP=${REMOTION_TMP:-<project>/out/remotion-tmp}  WHISPER_MODEL=$WHISPER_MODEL  NODE_MODULES_FROM=${NODE_MODULES_FROM:-<none>}  SHORTS_VIDEOS=${SHORTS_VIDEOS:-<not set>}"
echo "checks:"
if command -v node >/dev/null; then
  v=$(node -p 'process.versions.node.split(".")[0]'); if [ "$v" = 24 ]; then pass "node $(node --version)"; elif [ "$v" -ge 18 ]; then pass "node $(node --version) (works; the skill is tested on 24: sh bin/setup.sh preflight)"; else fail "node $(node --version): need Node 24 (sh bin/setup.sh preflight)"; fi
else fail "node: not found (Node 24: sh bin/setup.sh preflight)"; fi
command -v npx >/dev/null && pass "npx" || fail "npx: not found"
command -v ffmpeg >/dev/null && pass "ffmpeg" || fail "ffmpeg: not found (needed to mux and for QA)"
command -v ffprobe >/dev/null && pass "ffprobe" || fail "ffprobe: not found (comes with ffmpeg; needed for QA and deliver.sh)"
grep -q '^LEMO_OPUSCAR_HOME=' "$MACHINE_ENV" 2>/dev/null && fail "the config still names the Lemo-Opuscar library: the skill no longer uses it; run sh bin/setup.sh deps (it rewrites PY and SHORTS_DATA)"
if "$PY" -c "import numpy, scipy, PIL, soundfile, soxr" 2>/dev/null; then pass "python $PY: numpy, scipy, PIL, soundfile, soxr"
else fail "python $PY: missing packages: sh bin/setup.sh deps"; fi
"$PY" -c "import kokoro_onnx" 2>/dev/null && pass "kokoro-onnx (voice)" || fail "kokoro-onnx missing: sh bin/setup.sh deps"
"$PY" -c "import faster_whisper" 2>/dev/null && pass "faster-whisper (speech check)" || fail "faster-whisper missing: sh bin/setup.sh deps"
"$PY" -c "import numba" 2>/dev/null && pass "numba (modelled strings)" || fail "numba missing: sh bin/setup.sh deps"
[ -f "$SHORTS_DATA/kokoro/kokoro-v1.0.onnx" ] && [ -f "$SHORTS_DATA/kokoro/voices-v1.0.bin" ] && pass "Kokoro model" || fail "Kokoro model missing in $SHORTS_DATA/kokoro: sh bin/setup.sh voice (350 MB, ask the user first)"
[ -f "$SHORTS_DATA/instruments/.installed" ] && pass "sample libraries vsco2ce, vcsl" || fail "sample libraries missing in $SHORTS_DATA/instruments: sh bin/setup.sh samples (695 MB, ask the user first; without them the band falls back to synthesis and sounds different)"
hub=${HF_HOME:-$HOME/.cache/huggingface}/hub
[ -d "$hub/models--Systran--faster-whisper-$WHISPER_MODEL" ] && pass "whisper $WHISPER_MODEL cached" || fail "whisper $WHISPER_MODEL not cached: sh bin/setup.sh whisper (small.en, 480 MB)"
t=${REMOTION_TMP:-$HOME}
free=$(df -Pk "$t" 2>/dev/null | awk 'NR==2 {print int($4 / 1048576)}')
[ -n "$free" ] && { [ "$free" -ge "${MIN_FREE_GB:-20}" ] && pass "temp drive: $free GB free" || fail "temp drive: only $free GB free at $t (bundles need ~2 GB each; set REMOTION_TMP to a bigger drive)"; }
[ -n "${SHORTS_VIDEOS:-}" ] && [ -d "$SHORTS_VIDEOS" ] && pass "videos folder $SHORTS_VIDEOS" || fail "no videos folder (SHORTS_VIDEOS): sh bin/machine.sh --videos, then tell the user where their shorts live"
[ -z "$NODE_MODULES_FROM" ] || { [ -d "$NODE_MODULES_FROM/node_modules" ] && pass "NODE_MODULES_FROM has node_modules" || fail "NODE_MODULES_FROM=$NODE_MODULES_FROM has no node_modules"; }

if [ "${1:-}" = "--test" ]; then
  P=${2:?usage: sh bin/machine.sh --test <project-dir>}
  echo "GL test: one still of $P with GL=$GL"
  f=$(cd "$P" && node -p "require('./short.json').slug" 2>/dev/null) || { fail "$P has no short.json"; f=; }
  if [ -n "$f" ]; then
    mkdir -p "$P/out/$f"
    if (cd "$P" && node scripts/stills.mjs "out/$f/gltest_" 30 0.5 >/dev/null 2>&1); then
      m=$("$PY" -c "import sys; from PIL import Image, ImageStat; s = ImageStat.Stat(Image.open(sys.argv[1]).convert('L')); print(round(s.mean[0]), round(s.stddev[0]))" "$P/out/$f/gltest_30.jpg" 2>/dev/null)
      set -- $m
      if [ -n "${2:-}" ] && [ "$2" -gt 12 ]; then pass "GL $GL renders (frame 30 mean ${1}, contrast ${2}): $P/out/$f/gltest_30.jpg"
      else fail "GL $GL gave a flat frame (mean ${1:-?}, contrast ${2:-?}): try GL=angle, egl or swangle in $MACHINE_ENV"; fi
    else fail "GL $GL: the still failed to render (run 'node scripts/stills.mjs out/x_ 30 0.5' in $P to see why)"; fi
  fi
fi
echo "$ok ok, $bad to fix"
[ "$bad" -eq 0 ]
