# Sourced (not run) by build.sh, scripts/py, bin/new_short.sh and bin/machine.sh: loads this machine's settings,
# and writes them first if this machine has none yet.
# File: $CARTOON_SHORTS_ENV, else ${XDG_CONFIG_HOME:-~/.config}/cartoon-3d-shorts/machine.env (written by the skill's
# bin/machine.sh). Plain KEY=value lines, # comments, a leading ~ is expanded. A variable already set in the
# environment wins over the file, so `GL=swangle sh build.sh` still works.
MACHINE_ENV=${CARTOON_SHORTS_ENV:-${XDG_CONFIG_HOME:-$HOME/.config}/cartoon-3d-shorts/machine.env}
# First run on a machine: write the file with detected values, so nothing silently runs on wrong defaults.
if [ ! -f "$MACHINE_ENV" ]; then
  DATA=${SHORTS_DATA:-${XDG_DATA_HOME:-$HOME/.local/share}/cartoon-3d-shorts}
  if [ -x "$DATA/venv/bin/python" ]; then PYD=$DATA/venv/bin/python
  else PYD=$(command -v python3 || command -v python || echo python3); fi
  case $(uname -s) in
    Linux) GLD=angle-egl ;;   # ANGLE on EGL: works on AMD / Intel / NVIDIA under Linux; try "angle" or "swangle" if stills are blank
    *) GLD=angle ;;
  esac
  mkdir -p "$(dirname "$MACHINE_ENV")"
  cat > "$MACHINE_ENV" <<EOT
# cartoon-3d-shorts: settings for this machine (written by bin/machine.sh on $(date +%F); edit freely).
# the skill's data folder (sh bin/setup.sh fills it): venv/ (Python), kokoro/ (voice model), instruments/ (samples)
SHORTS_DATA=$DATA
# Python with numpy, scipy, PIL, kokoro-onnx, faster-whisper (every voice / audio / QA helper runs with it)
PY=$PYD
# Chromium GL backend for Remotion renders: angle-egl | angle | egl | swangle (software, slow) | vulkan
GL=$GLD
# parallel render workers (each one holds a full WebGL context; raise only with a strong GPU)
WORKERS=2
# where Remotion bundles go (each project gets its own subfolder, deleted after a build).
# Empty = <project>/out/remotion-tmp. Use a drive with tens of GB free.
REMOTION_TMP=
# speech-check model for the voice: small.en (what the skill is tuned on; sh bin/setup.sh whisper caches it) or base.en (smaller, mishears more)
WHISPER_MODEL=small.en
# a folder whose node_modules new shorts hard-link (sh bin/setup.sh node makes SHORTS_DATA/node); empty = npm ci in each short
NODE_MODULES_FROM=
EOT
  echo "machine config was missing: wrote $MACHINE_ENV with detected values (check them: sh bin/machine.sh in the skill)" >&2
fi

if [ -f "$MACHINE_ENV" ]; then
  while IFS= read -r line || [ -n "$line" ]; do
    case $line in ''|'#'*) continue;; esac
    k=${line%%=*}; v=${line#*=}
    case $k in *[!A-Z0-9_]*|'') continue;; esac
    case $v in '~'*) v=$HOME${v#\~};; esac
    eval "set_=\${$k+x}"
    [ -n "$set_" ] || { eval "$k=\$v"; export "$k"; }
  done < "$MACHINE_ENV"
fi
# defaults when the file is missing a key
: "${SHORTS_DATA:=${XDG_DATA_HOME:-$HOME/.local/share}/cartoon-3d-shorts}"
if [ -z "${PY:-}" ]; then
  if [ -x "$SHORTS_DATA/venv/bin/python" ]; then PY=$SHORTS_DATA/venv/bin/python; else PY=python3; fi
fi
: "${GL:=angle}" "${WORKERS:=2}" "${WHISPER_MODEL:=small.en}"
export SHORTS_DATA PY GL WORKERS WHISPER_MODEL
