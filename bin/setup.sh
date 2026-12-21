#!/bin/sh
# Install everything the skill needs on this machine. INSTALL.md is the full procedure (written for the agent
# doing the install). First the system tools, then the data folder SHORTS_DATA
# (default ${XDG_DATA_HOME:-~/.local/share}/cartoon-3d-shorts):
#   sh bin/setup.sh preflight   check the system tools (Node 24, ffmpeg, git, curl, uv or Python 3.11-3.13, the
#                               headless-Chrome libraries, disk); prints the install command for each one missing
#   sh bin/setup.sh deps        Python 3.12 venv with the pinned packages (requirements.lock)    venv/        ~0.8 GB
#   sh bin/setup.sh voice       the Kokoro voice model (from the kokoro-onnx release)              kokoro/      350 MB
#   sh bin/setup.sh samples     the sampled band: VSCO 2 CE + VCSL, CC0 (from this skill's release) instruments/ 695 MB
#   sh bin/setup.sh whisper     the speech-check model small.en (Hugging Face cache)                             480 MB
#   sh bin/setup.sh node        the pinned npm packages + Remotion's headless Chrome, shared by every short  node/  0.6 GB
#   sh bin/setup.sh recheck     optional: large-v3-turbo, the voice check's second opinion                     1.6 GB
#   sh bin/setup.sh all         preflight, then deps voice samples whisper node (about 2.7 GB of downloads), then
#                               sh bin/machine.sh
#   sh bin/setup.sh status      what is installed
# Every step is safe to run again: what is already installed and checked is skipped, a cut-off download resumes.
# Offline or from another machine: `voice --from <folder with the two model files>`, `samples --from <instruments-v1.tar>`.
# Then it writes SHORTS_DATA, PY, WHISPER_MODEL and NODE_MODULES_FROM into the machine config. Ask the user before
# running a download step: the sizes are above.
set -e
K=$(cd "$(dirname "$0")/.." && pwd)
. "$K/templates/scripts/machine.sh"
D=$SHORTS_DATA
A=$K/bin/assets.json
VPY=$D/venv/bin/python
CMD=${1:-status}; shift || true
FROM=""; [ "${1:-}" = "--from" ] && FROM=${2:?--from needs a path}

say() { printf '%s\n' "$*"; }
json() { python3 -c "import json,sys; d=json.load(open('$A')); print(eval(sys.argv[1]))" "$1"; }   # tiny reader for assets.json
sha() { if command -v sha256sum >/dev/null; then sha256sum "$1" | cut -d' ' -f1; else shasum -a 256 "$1" | cut -d' ' -f1; fi; }
size() { wc -c < "$1" | tr -d ' '; }

# fetch <url> <dest> <size> <sha256> [<repo> <tag>]: resumable download, checked; a private release falls back to gh
fetch() {
  url=$1 dest=$2 want=$3 sum=$4 repo=${5:-} tag=${6:-}
  if [ -f "$dest" ] && [ "$(size "$dest")" = "$want" ] && [ "$(sha "$dest")" = "$sum" ]; then return 0; fi
  mkdir -p "$(dirname "$dest")"; part=$dest.part
  [ -f "$part" ] && [ "$(size "$part")" -gt "$want" ] && rm -f "$part"
  say "  downloading $(basename "$dest") ($((want / 1000000)) MB) from $url"
  if ! curl -L --fail --retry 3 --retry-delay 2 --connect-timeout 20 -C - -# -o "$part" "$url"; then
    if [ -n "$repo" ] && command -v gh >/dev/null && gh auth status >/dev/null 2>&1; then
      say "  plain download failed (a private repo?): trying gh release download"
      rm -f "$part"; gh release download "$tag" -R "$repo" -p "$(basename "$dest")" -O "$part" --clobber
    else
      say "FAILED: could not download $url (network, or the release is private and gh is not signed in). Run the same command again to resume."; exit 1
    fi
  fi
  [ "$(sha "$part")" = "$sum" ] || { rm -f "$part"; say "FAILED: checksum mismatch for $(basename "$dest") (deleted; run again)"; exit 1; }
  mv "$part" "$dest"
}

# set_conf KEY VALUE: write one key into the machine config (and drop keys the skill no longer uses)
set_conf() {
  tmp=$MACHINE_ENV.tmp
  awk -v k="$1" -v v="$2" '
    /^# Lemo-Opuscar library/ || /^LEMO_OPUSCAR_HOME=/ || /^LEMO_FETCH=/ || /^# 0 = never download a sample pack/ { next }
    index($0, k "=") == 1 { if (!done) print k "=" v; done = 1; next }
    { print }
    END { if (!done) print k "=" v }' "$MACHINE_ENV" > "$tmp" && mv "$tmp" "$MACHINE_ENV"
}

find_py() {   # a Python 3.11-3.13 (kokoro-onnx has no 3.14 wheels)
  for c in python3.12 python3.13 python3.11 python3; do
    command -v "$c" >/dev/null && "$c" -c 'import sys; sys.exit(not ((3, 11) <= sys.version_info[:2] <= (3, 13)))' 2>/dev/null && { echo "$c"; return 0; }
  done; return 1
}

# ---- preflight: the system tools. Nothing here installs: each miss prints the command for this platform, and
# the agent doing the install runs it (with the user's OK for sudo), then runs preflight again until it is clean.
PM=none; for p in brew apt-get dnf pacman zypper; do command -v $p >/dev/null && { PM=$p; break; }; done
hint() {   # hint <tool>: how to install it with this machine's package manager
  case $1:$PM in
    node:brew) echo "brew install node@24 && brew link --overwrite node@24" ;;
    node:apt-get) echo "curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash - && sudo apt-get install -y nodejs" ;;
    node:dnf) echo "sudo dnf module install -y nodejs:24 || sudo dnf install -y nodejs24" ;;
    node:pacman) echo "sudo pacman -S --needed nodejs-lts-krypton npm" ;;
    node:*) echo "install Node 24 LTS from https://nodejs.org (or with nvm / fnm: nvm install 24; the skill has an .nvmrc)" ;;
    ffmpeg:brew) echo "brew install ffmpeg" ;;
    ffmpeg:apt-get) echo "sudo apt-get install -y ffmpeg" ;;
    ffmpeg:dnf) echo "sudo dnf install -y ffmpeg-free (or ffmpeg from RPM Fusion)" ;;
    ffmpeg:pacman) echo "sudo pacman -S --needed ffmpeg" ;;
    ffmpeg:zypper) echo "sudo zypper install -y ffmpeg-7 (or ffmpeg from Packman)" ;;
    ffmpeg:*) echo "install ffmpeg with ffprobe from https://ffmpeg.org/download.html" ;;
    uv:brew) echo "brew install uv" ;;
    uv:pacman) echo "sudo pacman -S --needed uv" ;;
    uv:*) echo "curl -LsSf https://astral.sh/uv/install.sh | sh   (installs to ~/.local/bin, no sudo)" ;;
    chrome:apt-get) echo "sudo apt-get install -y libnss3 libnspr4 libgbm1 libasound2t64 libatk1.0-0 libatk-bridge2.0-0 libcups2 libxkbcommon0 libdrm2 libxcomposite1 libxdamage1 libxrandr2 libxfixes3 libpango-1.0-0 libcairo2 (on older Ubuntu/Debian: libasound2)" ;;
    chrome:dnf) echo "sudo dnf install -y nss nspr mesa-libgbm alsa-lib atk at-spi2-atk cups-libs libxkbcommon libdrm libXcomposite libXdamage libXrandr libXfixes pango cairo" ;;
    chrome:pacman) echo "sudo pacman -S --needed nss nspr mesa alsa-lib at-spi2-core libcups libxkbcommon libdrm libxcomposite libxdamage libxrandr libxfixes pango cairo" ;;
    chrome:zypper) echo "sudo zypper install -y mozilla-nss libgbm1 alsa libatk-1_0-0 libatk-bridge-2_0-0 libcups2 libxkbcommon0 libdrm2 libXcomposite1 libXdamage1 libXrandr2 libXfixes3 libpango-1_0-0 libcairo2" ;;
    chrome:*) echo "install the shared libraries headless Chrome needs (nss, gbm, alsa, atk, cups, xkbcommon, drm, X composite/damage/randr/fixes, pango, cairo)" ;;
    git:*|curl:*|tar:*|python3:*)
      case $PM in brew) echo "brew install $1" ;; apt-get) echo "sudo apt-get install -y $1" ;; dnf) echo "sudo dnf install -y $1" ;;
        pacman) [ "$1" = python3 ] && echo "sudo pacman -S --needed python" || echo "sudo pacman -S --needed $1" ;;
        zypper) echo "sudo zypper install -y $1" ;; *) echo "install $1 with the system package manager" ;; esac ;;
  esac
}
CHROME_LIBS="libnss3.so libnspr4.so libgbm.so.1 libasound.so.2 libatk-1.0.so.0 libatk-bridge-2.0.so.0 libcups.so.2 libxkbcommon.so.0 libdrm.so.2 libXcomposite.so.1 libXdamage.so.1 libXrandr.so.2 libXfixes.so.3 libpango-1.0.so.0 libcairo.so.2"
do_preflight() {
  pok=0; pbad=0
  pp() { printf '  ok    %s\n' "$1"; pok=$((pok + 1)); }
  pf() { printf '  FIX   %s\n          -> %s\n' "$1" "$2"; pbad=$((pbad + 1)); }
  say "preflight: $(uname -sm), package manager: $PM"
  [ "$(uname -s)" = Linux ] || [ "$(uname -s)" = Darwin ] || pf "$(uname -s) is not supported natively" "use WSL2 (Ubuntu) on Windows and run everything inside it"
  for t in git curl tar python3; do command -v $t >/dev/null && pp "$t" || pf "$t: not found" "$(hint $t)"; done
  if command -v node >/dev/null; then
    v=$(node -p 'process.versions.node.split(".")[0]')
    [ "$v" = 24 ] && pp "node $(node --version)" || pf "node $(node --version): the skill is pinned to and tested on Node 24" "$(hint node)"
    command -v npm >/dev/null && command -v npx >/dev/null && pp "npm $(npm --version)" || pf "npm / npx: not found" "$(hint node)"
  else pf "node: not found (Node 24 is required)" "$(hint node)"; fi
  command -v ffmpeg >/dev/null && pp "ffmpeg ($(ffmpeg -version 2>/dev/null | awk 'NR==1 {print $3}'))" || pf "ffmpeg: not found" "$(hint ffmpeg)"
  command -v ffprobe >/dev/null && pp "ffprobe" || pf "ffprobe: not found (it comes with ffmpeg)" "$(hint ffmpeg)"
  if command -v uv >/dev/null; then pp "uv $(uv --version | awk '{print $2}') (makes the Python 3.12 venv; downloads Python itself)"
  elif P=$(find_py); then pp "$P $("$P" -c 'import platform; print(platform.python_version())') (for the venv; uv is preferred)"
  else pf "neither uv nor a Python 3.11-3.13 (kokoro-onnx has no Python 3.14 wheels)" "$(hint uv)"; fi
  if [ "$(uname -s)" = Linux ]; then
    miss=""
    if command -v ldconfig >/dev/null || [ -x /sbin/ldconfig ]; then
      cache=$( (ldconfig -p 2>/dev/null || /sbin/ldconfig -p 2>/dev/null) || true)
      for l in $CHROME_LIBS; do printf '%s\n' "$cache" | grep -q "$l" || miss="$miss $l"; done
      [ -z "$miss" ] && pp "headless-Chrome libraries" || pf "libraries headless Chrome (Remotion's renderer) needs are missing:$miss" "$(hint chrome)"
    else say "  -     headless-Chrome libraries: no ldconfig to check; sh bin/setup.sh node checks the browser itself"; fi
  fi
  mkdir -p "$D" 2>/dev/null || true
  free=$(df -Pk "$D" 2>/dev/null | awk 'NR==2 {print int($4 / 1048576)}')
  [ -n "$free" ] && { [ "$free" -ge 25 ] && pp "disk: $free GB free at $D" || pf "disk: only $free GB free at $D (installs take ~6 GB, renders ~2 GB each, plus room for shorts)" "free space, or set SHORTS_DATA to a bigger drive before setup"; }
  say "preflight: $pok ok, $pbad to fix"
  [ "$pbad" -eq 0 ]
}

do_node() {   # one shared node_modules with exactly templates/project/package-lock.json, plus Remotion's browser
  command -v npm >/dev/null || { say "run sh bin/setup.sh preflight first (Node 24 missing)"; exit 1; }
  N=$D/node
  say "node: pinned npm packages + headless Chrome in $N"
  mkdir -p "$N"; cp "$K/templates/project/package.json" "$K/templates/project/package-lock.json" "$N/"
  if [ -d "$N/node_modules" ] && node "$K/bin/lockcheck.mjs" "$N/package-lock.json" "$N/node_modules" >/dev/null 2>&1; then say "  npm packages already match the lock"
  else (cd "$N" && npm ci --no-audit --no-fund --loglevel=error); fi
  (cd "$N" && npx --no-install remotion browser ensure >/dev/null) || { say "FAILED: could not download Remotion's headless Chrome (network?). Run again."; exit 1; }
  sh_=$(find "$N/node_modules/.remotion" -type f -name 'chrome-headless-shell' -perm -u+x 2>/dev/null | head -1)
  [ -n "$sh_" ] || { say "FAILED: headless Chrome not found under $N/node_modules/.remotion"; exit 1; }
  if command -v ldd >/dev/null; then
    m=$(ldd "$sh_" 2>/dev/null | awk '/not found/ {print $1}' | tr '\n' ' ')
    [ -z "$m" ] || { say "FAILED: headless Chrome is missing libraries: $m"; say "  -> $(hint chrome)"; exit 1; }
  fi
  "$sh_" --version >/dev/null 2>&1 || { say "FAILED: headless Chrome does not start: $sh_ --version"; exit 1; }
  set_conf NODE_MODULES_FROM "$N"
  say "  ok: new shorts hard-link these node_modules (NODE_MODULES_FROM=$N)"
}

do_deps() {
  say "deps: Python venv in $D/venv"
  mkdir -p "$D"
  if command -v uv >/dev/null; then
    [ -x "$VPY" ] || uv venv -q -p 3.12 "$D/venv"
    uv pip install -q -p "$VPY" -r "$K/requirements.lock"
  else
    P=$(find_py) || { say "FAILED: need Python 3.11-3.13 (or uv: https://docs.astral.sh/uv/). Python 3.14 has no kokoro-onnx wheels yet."; exit 1; }
    [ -x "$VPY" ] || "$P" -m venv "$D/venv"
    "$VPY" -m pip install -q --upgrade pip && "$VPY" -m pip install -q -r "$K/requirements.lock"
  fi
  "$VPY" -c "import numpy, scipy, PIL, soundfile, soxr, numba, kokoro_onnx, faster_whisper" && say "  ok: $("$VPY" -V)"
  set_conf SHORTS_DATA "$D"; set_conf PY "$VPY"
}

do_voice() {
  say "voice: Kokoro model in $D/kokoro"
  for i in 0 1; do
    f=$(json "d['kokoro'][$i]['file']")
    if [ -n "$FROM" ]; then
      [ -f "$D/kokoro/$f" ] || { mkdir -p "$D/kokoro"; cp "$FROM/$f" "$D/kokoro/$f"; }
      [ "$(sha "$D/kokoro/$f")" = "$(json "d['kokoro'][$i]['sha256']")" ] || { rm -f "$D/kokoro/$f"; say "FAILED: $FROM/$f is not the expected file"; exit 1; }
    else
      fetch "$(json "d['kokoro'][$i]['url']")" "$D/kokoro/$f" "$(json "d['kokoro'][$i]['size']")" "$(json "d['kokoro'][$i]['sha256']")"
    fi
  done
  say "  ok"
}

do_samples() {
  say "samples: VSCO 2 CE + VCSL in $D/instruments"
  stamp=$D/instruments/.installed
  sum=$(json "d['samples']['sha256']")
  if [ -f "$stamp" ] && [ "$(cat "$stamp")" = "$sum" ]; then say "  ok (already installed)"; return 0; fi
  tar_=$D/$(json "d['samples']['file']")
  if [ -n "$FROM" ]; then
    [ "$(sha "$FROM")" = "$sum" ] || { say "FAILED: $FROM is not the expected archive"; exit 1; }
    tar_=$FROM
  else
    fetch "$(json "d['samples']['url']")" "$tar_" "$(json "d['samples']['size']")" "$sum" "$(json "d['samples']['repo']")" "$(json "d['samples']['tag']")"
  fi
  rm -rf "$D/instruments.new"; mkdir -p "$D/instruments.new"
  tar -xf "$tar_" -C "$D/instruments.new"
  rm -rf "$D/instruments"; mv "$D/instruments.new/instruments" "$D/instruments"; rmdir "$D/instruments.new"
  echo "$sum" > "$stamp"
  [ -n "$FROM" ] || rm -f "$tar_"
  say "  ok"
}

do_whisper() {   # $1 = faster-whisper model name
  [ -x "$VPY" ] || { say "run sh bin/setup.sh deps first"; exit 1; }
  say "whisper: $1 into the Hugging Face cache"
  "$VPY" -c "import sys; from faster_whisper.utils import download_model; download_model(sys.argv[1])" "$1" >/dev/null
  say "  ok"
}

status() {
  say "data folder: $D   machine config: $MACHINE_ENV"
  [ -x "$VPY" ] && "$VPY" -c "import kokoro_onnx, faster_whisper, numba" 2>/dev/null && say "  ok    deps (venv)" || say "  MISS  deps      sh bin/setup.sh deps"
  [ -f "$D/kokoro/kokoro-v1.0.onnx" ] && [ -f "$D/kokoro/voices-v1.0.bin" ] && say "  ok    voice" || say "  MISS  voice     sh bin/setup.sh voice"
  [ -f "$D/instruments/.installed" ] && say "  ok    samples" || say "  MISS  samples   sh bin/setup.sh samples"
  hub=${HF_HOME:-$HOME/.cache/huggingface}/hub
  [ -d "$hub/models--Systran--faster-whisper-small.en" ] && say "  ok    whisper" || say "  MISS  whisper   sh bin/setup.sh whisper"
  [ -d "$D/node/node_modules/.remotion" ] && say "  ok    node (npm packages + headless Chrome)" || say "  MISS  node      sh bin/setup.sh node"
  [ -d "$hub/models--mobiuslabsgmbh--faster-whisper-large-v3-turbo" ] && say "  ok    recheck (optional)" || say "  -     recheck   optional: sh bin/setup.sh recheck"
}

case $CMD in
  preflight) do_preflight ;;
  node) do_node ;;
  deps) do_deps ;;
  voice) do_voice ;;
  samples) do_samples ;;
  whisper) do_whisper small.en; set_conf WHISPER_MODEL small.en ;;
  recheck) do_whisper large-v3-turbo ;;
  all) do_preflight || { say "fix the preflight items first (INSTALL.md step 1), then run this again"; exit 1; }
       do_deps; do_voice; do_samples; do_whisper small.en; set_conf WHISPER_MODEL small.en; do_node; sh "$K/bin/machine.sh" ;;
  status) status ;;
  *) sed -n 2,22p "$0"; exit 2 ;;
esac
