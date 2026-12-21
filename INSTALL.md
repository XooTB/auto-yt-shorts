# Installing cartoon-3d-shorts (for the agent doing the install)

You are installing this skill on the user's machine. Follow these steps in order. Each step says how to verify it;
do not move on until it passes. Every command runs from the skill folder. Every step is safe to run again.

**Ask the user first** before anything that uses `sudo`, changes system packages, or downloads a lot (sizes are
given below). Never type the user's password for them: if a command needs `sudo` and you cannot run it, give them
the exact command to run and wait.

## What it needs

| Need | Version | Who installs it |
|---|---|---|
| Linux (x86_64 or arm64) or macOS | Windows: inside WSL2 (Ubuntu) only | the user |
| Claude Code with sub-agents (the Agent tool) | a strong model is recommended | the user |
| git, curl, tar, python3 (any version) | | you, step 1 |
| **Node 24** + npm | 24.x (pinned in `.nvmrc`; the npm lock is tested on 24) | you, step 1 |
| **ffmpeg + ffprobe** | any recent | you, step 1 |
| uv (preferred) or Python 3.11-3.13 | not 3.14: kokoro-onnx has no 3.14 wheels | you, step 1 |
| Headless-Chrome shared libraries (Linux) | nss, gbm, alsa, atk, cups, xkbcommon, drm, X libs, pango, cairo | you, step 1 |
| ~25 GB free disk | installs ~6 GB; each render needs ~2 GB of temp space | the user |
| A GPU with working WebGL | AMD, Intel, NVIDIA or Apple; software rendering works, slowly | step 5 checks it |

Everything else (Python packages, voice model, sample libraries, speech model, npm packages, Remotion's browser)
is installed by `sh bin/setup.sh` into the data folder `~/.local/share/cartoon-3d-shorts/` (set `SHORTS_DATA` to move
it), never into the skill folder.

## Step 0: put the skill in place

```bash
git clone https://github.com/XooTB/cartoon-3d-shorts.git ~/.claude/skills/cartoon-3d-short
cd ~/.claude/skills/cartoon-3d-short
```

The sample archive is a release asset of that repo. While the repo is private, downloading it needs the GitHub
CLI signed in with access (`gh auth status`); `setup.sh` falls back to `gh release download` by itself.

## Step 1: preflight (system tools)

```bash
sh bin/setup.sh preflight
```

It checks every system tool and prints `ok` or `FIX` with the install command for this machine's package manager
(brew, apt-get, dnf, pacman, zypper). For each `FIX`:

1. Show the user the command and get their OK (most need `sudo`).
2. Run it.
3. Run `sh bin/setup.sh preflight` again.

**Done when it prints `0 to fix`.** Notes for the common cases:

- **Node 24.** If the machine already has another Node version that other projects use, don't replace it: install
  Node 24 alongside with nvm (`nvm install 24 && nvm use 24`) or fnm, and make sure `node --version` says v24 in the
  shell you use for the skill. Ubuntu/Debian's own `nodejs` package is too old; use NodeSource (the printed command)
  or nvm. On Arch the package is `nodejs-lts-krypton`.
- **ffmpeg.** Fedora: `ffmpeg-free` works (it includes ffprobe), or the full `ffmpeg` from RPM Fusion. openSUSE:
  `ffmpeg-7` or Packman. macOS: `brew install ffmpeg`.
- **uv.** `curl -LsSf https://astral.sh/uv/install.sh | sh` needs no sudo; open a new shell (or add `~/.local/bin`
  to PATH) so `uv` is found. uv downloads Python 3.12 by itself, so the system Python version doesn't matter.
- **Chrome libraries (Linux).** Minimal installs, containers and WSL usually lack them. On Ubuntu before 24.04 use
  `libasound2` instead of `libasound2t64`.
- **macOS** needs the Xcode command line tools for git (`xcode-select --install`) and Homebrew (https://brew.sh).

## Step 2: the data folder (downloads, ask first)

Tell the user what will be downloaded, about **2.7 GB** in all, and get their OK:

| Step | What | Download |
|---|---|---|
| `deps` | Python 3.12 venv with the pinned packages (`requirements.lock`) | ~0.5 GB (0.8 GB on disk) |
| `voice` | Kokoro voice model (Apache-2.0, from the kokoro-onnx release) | 350 MB |
| `samples` | the sampled band: VSCO 2 CE + VCSL (CC0), from this repo's release `assets-v1` | 695 MB |
| `whisper` | speech-check model `small.en` (Hugging Face) | 480 MB |
| `node` | the pinned npm packages + Remotion's headless Chrome, shared by every short | ~0.3 GB (0.6 GB on disk) |

```bash
sh bin/setup.sh all
```

That runs preflight again, then the five steps, then `sh bin/machine.sh`. You can also run the steps one at a
time (`sh bin/setup.sh deps`, and so on). A cut-off download resumes when you run the same command again; every
file is checked against its sha256. **Done when `sh bin/setup.sh status` shows every line `ok`** (`recheck` is
optional: a 1.6 GB second-opinion speech model; offer it, don't push it).

Offline, or copying from another machine: `sh bin/setup.sh voice --from <folder with kokoro-v1.0.onnx and
voices-v1.0.bin>` and `sh bin/setup.sh samples --from <instruments-v1.tar>`.

## Step 3: machine check

```bash
sh bin/machine.sh
```

It writes `~/.config/cartoon-3d-shorts/machine.env` on first run (Python, GL backend, workers, temp folder,
speech model, shared node_modules) and checks everything. **Done when it prints `0 to fix`.** Each `FIX` line says
what to run.

## Step 4: a test short

```bash
sh bin/new_short.sh --example /tmp/cartoon-test ex ExShort "Test"
cd /tmp/cartoon-test && node_modules/.bin/tsc --noEmit -p . && cd -
sh bin/machine.sh --test /tmp/cartoon-test
```

**Done when** `new_short.sh` says `node_modules: linked from ...`, `tsc` prints nothing, and the GL test says
`GL ... renders`. If the still is flat or black, set `GL=` in `machine.env` to `angle`, `egl`, `vulkan` or
`swangle` (software, slow) and run the `--test` line again until one renders. On NVIDIA under Linux try `egl` or
`vulkan` first.

## Step 5: style check (proves this machine makes the same look and sound)

```bash
sh bin/style_check.sh
```

It rebuilds the example short and compares 12 frames and the sound fingerprint with `style-lock/`. It takes a
few minutes. **Done when it prints `style lock: OK`.**

If it prints `STYLE DRIFT`: the lock was recorded on one machine (AMD iGPU, Linux, `GL=angle-egl`), so a different
GPU or OS can move pixels slightly with nothing actually wrong.

- Sound drift means a package differs: check `sh bin/setup.sh deps` ran (the pinned versions), and don't upgrade
  anything.
- Pixel drift only: try the other GL backends from step 4. If it still drifts, show the user the numbers and the drift sheet it writes
  (`~/.cache/cartoon-3d-shorts/style-check/out/lock/drift_sheet.jpg`), and let them judge by eye.
- **Never re-record the lock** (`style_check.sh --update`) on a new machine to make the check pass.

## Step 6: suggested permissions

Long runs call the same commands many times. Offer the user this allow list for `~/.claude/settings.json`
(`permissions.allow`); add it only with their OK:

```json
["Bash(sh bin/*)", "Bash(sh build.sh*)", "Bash(sh deliver.sh*)", "Bash(scripts/py *)", "Bash(node scripts/*)",
 "Bash(npx remotion *)", "Bash(ffmpeg *)", "Bash(ffprobe *)", "Bash(node_modules/.bin/tsc *)"]
```

## Then

Tell the user it is installed and how to start: *"Use the cartoon short skill and make a short about ..."*.

Step 0 of `SKILL.md` runs `sh bin/sync.sh pull`, which needs a git remote branch (it carries the skill's learnings
between machines). On a fresh clone that is the repo it was cloned from. If the user wants their own learnings
kept, have them fork the repo and point `origin` at the fork.

## If something fails

| Symptom | Fix |
|---|---|
| `FAILED: could not download ... instruments-v1.tar` | the repo is private and `gh` isn't signed in (`gh auth login`), or the network dropped: run again to resume |
| `checksum mismatch` | the file was deleted; run the same step again |
| `uv venv` / `pip` fails building a package | the Python is 3.14: use uv (it fetches 3.12) |
| `headless Chrome is missing libraries: ...` | install the printed packages (step 1's Chrome line) and run `sh bin/setup.sh node` again |
| `node_modules: ... does not match the lock, installing instead` | run `sh bin/setup.sh node` again; never `npm install` or upgrade inside a short |
| renders are black or blank | step 4: change `GL` in `machine.env` |
| `the config still names the Lemo-Opuscar library` | an old config: run `sh bin/setup.sh deps` (it rewrites it) |
