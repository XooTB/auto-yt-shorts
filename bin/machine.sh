#!/bin/sh
# This machine's settings for the skill, kept OUTSIDE the skill folder so the skill stays the same on every machine.
#   sh bin/machine.sh                 write the config if it is missing (detected values), then check everything
#   sh bin/machine.sh --test <project> also render one still of that project with the configured GL backend and check
#                                     that it is not blank (a wrong backend gives black or empty frames)
# Config: $CARTOON_SHORTS_ENV, else ${XDG_CONFIG_HOME:-~/.config}/cartoon-3d-shorts/machine.env. Edit it by hand to
# change a value; delete it to detect again. Every project script reads it (scripts/machine.sh, scripts/machine.mjs).
K=$(cd "$(dirname "$0")/.." && pwd)
CONF=${CARTOON_SHORTS_ENV:-${XDG_CONFIG_HOME:-$HOME/.config}/cartoon-3d-shorts/machine.env}

if [ ! -f "$CONF" ]; then
  LIB=${LEMO_OPUSCAR_HOME:-$HOME/lemo-opuscar}
  if [ -x "$LIB/.venv/bin/python" ]; then PYD=$LIB/.venv/bin/python
  elif [ -x "$LIB/.venv/Scripts/python.exe" ]; then PYD=$LIB/.venv/Scripts/python.exe
  else PYD=$(command -v python3 || command -v python || echo python3); fi
  case $(uname -s) in
    Linux) GLD=angle-egl ;;   # ANGLE on EGL: works on AMD / Intel / NVIDIA under Linux; try "angle" or "swangle" if stills are blank
    *) GLD=angle ;;
  esac
  WM=base.en
  for d in "${HF_HOME:-$HOME/.cache/huggingface}/hub"; do [ -d "$d/models--Systran--faster-whisper-small.en" ] && WM=small.en; done
  mkdir -p "$(dirname "$CONF")"
  cat > "$CONF" <<EOT
# cartoon-3d-shorts: settings for this machine (written by bin/machine.sh on $(date +%F); edit freely).
# Lemo-Opuscar library: Kokoro voice, speech check, sampled instruments
LEMO_OPUSCAR_HOME=$LIB
# Python with numpy, scipy, PIL, kokoro-onnx, faster-whisper (every voice / audio / QA helper runs with it)
PY=$PYD
# Chromium GL backend for Remotion renders: angle-egl | angle | egl | swangle (software, slow) | vulkan
GL=$GLD
# parallel render workers (each one holds a full WebGL context; raise only with a strong GPU)
WORKERS=2
# where Remotion bundles go (each project gets its own subfolder, deleted after a build).
# Empty = <project>/out/remotion-tmp. Use a drive with tens of GB free.
REMOTION_TMP=
# speech-check model for the voice: base.en (small, mishears more) or small.en (480 MB download, more accurate)
WHISPER_MODEL=$WM
# 0 = never download a sample pack from inside a script
LEMO_FETCH=0
# an existing project whose node_modules new shorts hard-link (saves a 1.5 GB npm install); empty = npm install
NODE_MODULES_FROM=
EOT
  echo "wrote $CONF (detected values: check them below)"
fi

. "$K/templates/scripts/machine.sh"
ok=0; bad=0
pass() { printf '  ok    %s\n' "$1"; ok=$((ok + 1)); }
fail() { printf '  FIX   %s\n' "$1"; bad=$((bad + 1)); }
echo "config: $MACHINE_ENV"
echo "  LEMO_OPUSCAR_HOME=$LEMO_OPUSCAR_HOME  PY=$PY  GL=$GL  WORKERS=$WORKERS  REMOTION_TMP=${REMOTION_TMP:-<project>/out/remotion-tmp}  WHISPER_MODEL=$WHISPER_MODEL  NODE_MODULES_FROM=${NODE_MODULES_FROM:-<none>}"
echo "checks:"
if command -v node >/dev/null; then
  v=$(node -p 'process.versions.node.split(".")[0]'); [ "$v" -ge 18 ] && pass "node $(node --version)" || fail "node $(node --version): need 18 or newer"
else fail "node: not found (install Node 18+)"; fi
command -v npx >/dev/null && pass "npx" || fail "npx: not found"
command -v ffmpeg >/dev/null && pass "ffmpeg" || fail "ffmpeg: not found (needed to mux and for QA)"
if "$PY" -c "import numpy, scipy, PIL" 2>/dev/null; then pass "python $PY: numpy, scipy, PIL"
else fail "python $PY: missing numpy / scipy / PIL (set PY to the Lemo-Opuscar venv Python)"; fi
"$PY" -c "import kokoro_onnx" 2>/dev/null && pass "kokoro-onnx (voice)" || fail "kokoro-onnx missing: in $LEMO_OPUSCAR_HOME run 'sh plugin/skills/lemo-opuscar/scripts/setup.sh deps voice' (~0.55 GB, ask the user first)"
"$PY" -c "import faster_whisper" 2>/dev/null && pass "faster-whisper (speech check)" || fail "faster-whisper missing (same voice tier install)"
[ -f "$LEMO_OPUSCAR_HOME/core/tts/kokoro-v1.0.onnx" ] && pass "Kokoro model" || fail "Kokoro model missing: $LEMO_OPUSCAR_HOME/core/tts/kokoro-v1.0.onnx (voice tier install)"
for p in vsco2ce vcsl; do
  [ -d "$LEMO_OPUSCAR_HOME/core/audio/instruments/$p" ] && pass "sample pack $p" || fail "sample pack $p missing: in $LEMO_OPUSCAR_HOME run 'sh tools/fetch.sh instruments $p' (ask the user first; the band falls back to synthesis)"
done
hub=${HF_HOME:-$HOME/.cache/huggingface}/hub
[ -d "$hub/models--Systran--faster-whisper-$WHISPER_MODEL" ] && pass "whisper $WHISPER_MODEL cached" || fail "whisper $WHISPER_MODEL not cached: the first voice check downloads it (base.en ~140 MB, small.en ~480 MB)"
t=${REMOTION_TMP:-$HOME}
free=$(df -Pk "$t" 2>/dev/null | awk 'NR==2 {print int($4 / 1048576)}')
[ -n "$free" ] && { [ "$free" -ge 20 ] && pass "temp drive: $free GB free" || fail "temp drive: only $free GB free at $t (bundles need ~2 GB each; set REMOTION_TMP to a bigger drive)"; }
[ -z "$NODE_MODULES_FROM" ] || { [ -d "$NODE_MODULES_FROM/node_modules" ] && pass "NODE_MODULES_FROM has node_modules" || fail "NODE_MODULES_FROM=$NODE_MODULES_FROM has no node_modules"; }

if [ "${1:-}" = "--test" ]; then
  P=${2:?usage: sh bin/machine.sh --test <project-dir>}
  echo "GL test: one still of $P with GL=$GL"
  f=$(cd "$P" && node -p "require('./short.json').slug" 2>/dev/null) || { fail "$P has no short.json"; f=; }
  if [ -n "$f" ]; then
    mkdir -p "$P/out/$f"
    if (cd "$P" && node scripts/stills.mjs "out/$f/gltest_" 30 0.5 >/dev/null 2>&1); then
      m=$("$PY" -c "from PIL import Image, ImageStat; s = ImageStat.Stat(Image.open('$P/out/$f/gltest_30.jpg').convert('L')); print(round(s.mean[0]), round(s.stddev[0]))" 2>/dev/null)
      set -- $m
      if [ -n "${2:-}" ] && [ "$2" -gt 12 ]; then pass "GL $GL renders (frame 30 mean ${1}, contrast ${2}): $P/out/$f/gltest_30.jpg"
      else fail "GL $GL gave a flat frame (mean ${1:-?}, contrast ${2:-?}): try GL=angle, egl or swangle in $MACHINE_ENV"; fi
    else fail "GL $GL: the still failed to render (run 'node scripts/stills.mjs out/x_ 30 0.5' in $P to see why)"; fi
  fi
fi
echo "$ok ok, $bad to fix"
[ "$bad" -eq 0 ]
