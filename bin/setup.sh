#!/bin/sh
# Install everything the skill needs on this machine. INSTALL.md is the full procedure (written for the agent
# doing the install). First the system tools, then the data folder SHORTS_DATA
# (default ${XDG_DATA_HOME:-~/.local/share}/cartoon-3d-shorts):
#   sh bin/setup.sh preflight   the tool checklist (git, curl, tar, Node 24, ffmpeg + ffprobe, uv, python3, on Linux the
#                               headless-Chrome libraries, disk); each miss points at INSTALL.md
#   sh bin/setup.sh preflight --fresh   the same in brand-new shells as a new session starts them (login shell, then
#                               bash and zsh inside it; on Windows the registry PATH):
#                               proves every tool is still found in the next session, not just in this one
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
VPY=$(venv_py "$D") || VPY=$D/venv/bin/python   # Windows: venv/Scripts/python.exe (after deps)
CMD=${1:-status}; shift || true
FROM=""; [ "${1:-}" = "--from" ] && FROM=${2:?--from needs a path}

say() { printf '%s\n' "$*"; }
json() { node -e 'const d = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")); console.log(eval(process.argv[2]))' "$A" "$1"; }   # tiny reader for assets.json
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
  eval "$1=\$2"; export "$1"   # this run and what it starts (machine.sh) see the new value: the environment wins over the file
}

# ---- preflight: the tool checklist (INSTALL.md, step 1). Nothing here installs: each miss names the INSTALL.md
# section that says how to install it without sudo and keep it on PATH for later sessions. Run it again until clean.
case $(uname -s) in Linux) OS=linux ;; Darwin) OS=mac ;; MINGW*|MSYS*) OS=windows ;; *) OS=other ;; esac
CHROME_LIBS="libnss3.so libnspr4.so libgbm.so.1 libasound.so.2 libatk-1.0.so.0 libatk-bridge-2.0.so.0 libcups.so.2 libxkbcommon.so.0 libdrm.so.2 libXcomposite.so.1 libXdamage.so.1 libXrandr.so.2 libXfixes.so.3 libpango-1.0.so.0 libcairo.so.2"
chrome_pkgs() {   # the distro packages for CHROME_LIBS (needs root: the one install step an agent may not finish alone)
  if command -v apt-get >/dev/null; then echo "apt-get install -y libnss3 libnspr4 libgbm1 libasound2t64 libatk1.0-0 libatk-bridge2.0-0 libcups2 libxkbcommon0 libdrm2 libxcomposite1 libxdamage1 libxrandr2 libxfixes3 libpango-1.0-0 libcairo2   (older Debian/Ubuntu: libasound2)"
  elif command -v dnf >/dev/null; then echo "dnf install -y nss nspr mesa-libgbm alsa-lib atk at-spi2-atk cups-libs libxkbcommon libdrm libXcomposite libXdamage libXrandr libXfixes pango cairo"
  elif command -v pacman >/dev/null; then echo "pacman -S --needed --noconfirm nss nspr mesa alsa-lib at-spi2-core libcups libxkbcommon libdrm libxcomposite libxdamage libxrandr libxfixes pango cairo"
  elif command -v zypper >/dev/null; then echo "zypper install -y mozilla-nss libgbm1 alsa libatk-1_0-0 libatk-bridge-2_0-0 libcups2 libxkbcommon0 libdrm2 libXcomposite1 libXdamage1 libXrandr2 libXfixes3 libpango-1_0-0 libcairo2"
  else echo "the distro packages that provide: $CHROME_LIBS"; fi
}
do_preflight() {
  pok=0; pbad=0
  pp() { printf '  ok    %s\n' "$1"; pok=$((pok + 1)); }
  pf() { printf '  FIX   %s\n          -> %s\n' "$1" "$2"; pbad=$((pbad + 1)); }
  say "preflight: $(uname -sm) ($OS)"
  [ "$OS" = other ] && pf "$(uname -s) is not supported" "Linux, macOS, or Windows with Git Bash (INSTALL.md)"
  for t in git curl tar; do command -v $t >/dev/null && pp "$t" || pf "$t: not found" "INSTALL.md, tool list: $t"; done
  if command -v node >/dev/null; then
    v=$(node -p 'process.versions.node.split(".")[0]')
    [ "$v" = 24 ] && pp "node $(node --version)" || pf "node $(node --version): the skill needs Node 24" "INSTALL.md, tool list: Node 24"
    command -v npm >/dev/null && command -v npx >/dev/null && pp "npm $(npm --version)" || pf "npm / npx: not found" "INSTALL.md, tool list: Node 24"
  else pf "node: not found" "INSTALL.md, tool list: Node 24"; fi
  command -v ffmpeg >/dev/null && pp "ffmpeg ($(ffmpeg -version 2>/dev/null | awk 'NR==1 {print $3}'))" || pf "ffmpeg: not found" "INSTALL.md, tool list: ffmpeg"
  command -v ffprobe >/dev/null && pp "ffprobe" || pf "ffprobe: not found (it comes with ffmpeg)" "INSTALL.md, tool list: ffmpeg"
  command -v uv >/dev/null && pp "uv $(uv --version | awk '{print $2}')" || pf "uv: not found (it installs Python 3.12 and the venv)" "INSTALL.md, tool list: uv"
  # python3 must really run (on Windows a bare `python3` can be the Microsoft Store stub); the skill's docs call it
  python3 -c 'import sys; sys.exit(sys.version_info < (3, 9))' >/dev/null 2>&1 && pp "python3 $(python3 -c 'import platform; print(platform.python_version())')" \
    || pf "python3: missing or not runnable" "INSTALL.md, tool list: python3"
  if [ "$OS" = linux ]; then
    miss=""
    cache=$( (ldconfig -p 2>/dev/null || /sbin/ldconfig -p 2>/dev/null) || true)
    if [ -n "$cache" ]; then
      for l in $CHROME_LIBS; do printf '%s\n' "$cache" | grep -q "$l" || miss="$miss $l"; done
      [ -z "$miss" ] && pp "headless-Chrome libraries" || pf "libraries headless Chrome (the renderer) needs are missing:$miss" "as root: $(chrome_pkgs)   (INSTALL.md, tool list: Chrome libraries)"
    else say "  -     headless-Chrome libraries: no ldconfig to check; sh bin/setup.sh node checks the browser itself"; fi
  fi
  mkdir -p "$D" 2>/dev/null || true
  free=$(df -Pk "$D" 2>/dev/null | awk 'NR==2 {print int($4 / 1048576)}')
  [ -n "$free" ] && { [ "$free" -ge "${MIN_FREE_GB:-25}" ] && pp "disk: $free GB free at $D" || pf "disk: only $free GB free at $D (installs take ~6 GB, renders ~2 GB each)" "free space, or set SHORTS_DATA to a bigger drive before setup"; }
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
  sh_=$(find "$N/node_modules/.remotion" -type f \( -name chrome-headless-shell -o -name chrome-headless-shell.exe \) 2>/dev/null | head -1)
  [ -n "$sh_" ] || { say "FAILED: headless Chrome not found under $N/node_modules/.remotion"; exit 1; }
  if [ "$OS" = linux ] && command -v ldd >/dev/null; then
    m=$(ldd "$sh_" 2>/dev/null | awk '/not found/ {print $1}' | tr '\n' ' ')
    [ -z "$m" ] || { say "FAILED: headless Chrome is missing libraries: $m"; say "  -> as root: $(chrome_pkgs)"; exit 1; }
  fi
  "$sh_" --version >/dev/null 2>&1 || { say "FAILED: headless Chrome does not start: $sh_ --version"; exit 1; }
  set_conf NODE_MODULES_FROM "$N"
  say "  ok: new shorts hard-link these node_modules (NODE_MODULES_FROM=$N)"
}

do_deps() {
  command -v uv >/dev/null || { say "uv is missing: sh bin/setup.sh preflight"; exit 1; }
  say "deps: Python venv in $D/venv"
  mkdir -p "$D"
  venv_py "$D" >/dev/null || uv venv -q -p 3.12 "$D/venv"
  VPY=$(venv_py "$D")
  uv pip install -q -p "$VPY" -r "$K/requirements.lock"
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
  preflight)
    if [ "${1:-}" = "--fresh" ]; then   # the same checklist in brand-new shells: proves the tools stay on PATH next time
      if [ "$OS" = windows ]; then
        # what a new Git Bash / Claude Code session gets: the Windows machine + user PATH (from the registry), then Git's tools
        wp=$(powershell.exe -NoProfile -Command '[Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [Environment]::GetEnvironmentVariable("Path","User")' | tr -d '\r')
        say "fresh shell: Windows PATH from the registry"
        PATH="$(cygpath -p "$wp"):/usr/bin:/mingw64/bin" sh "$0" preflight
      else
        # what a new Claude Code session gets: the login shell's environment, then bash or zsh started on top of it
        # (Claude Code runs commands in bash or zsh, reading their rc files)
        L=$(getent passwd "$(id -un)" 2>/dev/null | cut -d: -f7)   # the account's login shell (Linux)
        [ -n "$L" ] || L=$(dscl . -read "/Users/$(id -un)" UserShell 2>/dev/null | awk '{print $2}')   # macOS
        [ -n "$L" ] || L=${SHELL:-/bin/sh}; rc=0
        E="env -i HOME=$HOME USER=${USER:-} LOGNAME=${LOGNAME:-} TERM=dumb SHORTS_DATA=$D"
        say "fresh login shell ($L):"
        $E "$L" -lic "sh '$0' preflight" </dev/null 2>/dev/null || rc=1
        for sh_ in zsh bash; do
          command -v $sh_ >/dev/null || continue; [ "$(basename "$L")" = $sh_ ] && continue
          say "fresh $sh_ inside the login shell:"
          $E "$L" -lic "$sh_ -ic \"sh '$0' preflight\"" </dev/null 2>/dev/null || rc=1
        done
        exit $rc
      fi
    else do_preflight; fi ;;
  node) do_node ;;
  deps) do_deps ;;
  voice) do_voice ;;
  samples) do_samples ;;
  whisper) do_whisper small.en; set_conf WHISPER_MODEL small.en ;;
  recheck) do_whisper large-v3-turbo ;;
  all) do_preflight || { say "fix the preflight items first (INSTALL.md step 1), then run this again"; exit 1; }
       do_deps; do_voice; do_samples; do_whisper small.en; set_conf WHISPER_MODEL small.en; do_node; sh "$K/bin/machine.sh" ;;
  status) status ;;
  *) sed -n 2,24p "$0"; exit 2 ;;
esac
