# Installing auto-yt-shorts (for the agent doing the install)

The user asked you to install this skill and expects to do nothing else. Do the whole install yourself: check the
tools below, install whatever is missing, make sure everything is still there in the next session, then install
the skill's own data. When you finish, the user can start a new session and say *"Use the auto-yt-shorts skill
and make the next short."*

Rules:
- **Install without sudo or admin rights**: into the user's home folder, as described for each tool. The user's
  request to install the skill is their OK for the downloads listed here (about 3 GB in all).
- **Every tool must still work in the next session**, not just in this shell. That is what step 3 checks.
- Run every command from the skill folder. Every step is safe to run again.
- Stop and ask the user only for the three cases under "When to stop and ask". Everything else is yours to solve.

Folders used: the tools go in `~/.local/share/cartoon-3d-shorts/tools/` (written as `$TOOLS` below) unless a tool's
own installer picks a place; the skill's data goes in `~/.local/share/cartoon-3d-shorts/`. Nothing goes in the
skill folder.

## Step 1: check the tools

```bash
sh bin/setup.sh preflight
```

It checks every tool in the list below and prints `ok` or `FIX`. Install each `FIX` with the matching section,
then run it again. **Done when it prints `0 to fix`.**

## The tool list

| Tool | Why | Check |
|---|---|---|
| git, curl, tar | clone, downloads, archives | `git --version`, `curl --version`, `tar --version` |
| Node 24 (with npm, npx) | Remotion renders, every `node scripts/...` command; the npm lock is tested on 24 | `node --version` says `v24.` |
| ffmpeg + ffprobe | mux, QA, review packs, delivery | `ffmpeg -version`, `ffprobe -version` |
| uv | installs Python 3.12 and the skill's venv (kokoro-onnx has no Python 3.14 wheels) | `uv --version` |
| python3 | the script linter and helpers the docs call as `python3` | `python3 -c "print(1)"` really runs |
| Chrome libraries (Linux only) | Remotion's headless Chrome needs them | preflight checks them |

Pick the files for this machine: `uname -sm` gives the OS and CPU (`x86_64` = x64, `aarch64`/`arm64` = arm64).
On Windows everything runs in Git Bash, which Claude Code itself requires (so git, curl and tar are already there).

### git, curl, tar
- **Linux**: almost always present. If not and passwordless `sudo -n true` works, install them with the package
  manager; otherwise this is a "stop and ask" case.
- **macOS**: run `xcode-select -p`. If it fails, run `xcode-select --install`; it opens a system dialog, so this is a
  "stop and ask" case (the user clicks Install once).
- **Windows**: part of Git for Windows (already installed for Claude Code).

### Node 24
If the machine has nvm or fnm, `nvm install 24 && nvm alias default 24` (or `fnm install 24 && fnm default 24`)
is fine. Otherwise use the official archive:

1. Open `https://nodejs.org/dist/latest-v24.x/`, read `SHASUMS256.txt` there, and pick the file:
   `node-v24.*-linux-x64.tar.xz`, `-linux-arm64.tar.xz`, `-darwin-arm64.tar.gz`, `-darwin-x64.tar.gz` or
   `-win-x64.zip`.
2. Download it, check its sha256 against `SHASUMS256.txt`, and unpack it so the folder is `$TOOLS/node`
   (strip the top folder: `tar -xf <file> -C "$TOOLS/node" --strip-components=1`; Windows: unpack the zip with
   `powershell -NoProfile -Command "Expand-Archive <file> <dest>"` and move the inner folder to `$TOOLS/node`).
3. Put `$TOOLS/node/bin` (Linux, macOS) or `$TOOLS/node` (Windows) **first** on PATH: see "Keeping tools on PATH".

If another Node version is already installed, Node 24 must come first on PATH. Tell the user in your final report
that `node` now means Node 24 in their shells.

### ffmpeg + ffprobe
- **Linux**: the static build from `https://johnvansickle.com/ffmpeg/` (`ffmpeg-release-amd64-static.tar.xz` or
  `-arm64-`, with its `.md5` to check). Unpack it and copy `ffmpeg` and `ffprobe` into `$TOOLS/bin`.
- **macOS**: if Homebrew is installed and works as this user, `brew install ffmpeg`. Otherwise the static builds
  from `https://ffmpeg.martin-riedl.de/` (macOS, arm64 or amd64, release: `ffmpeg.zip` and `ffprobe.zip`), unpacked
  into `$TOOLS/bin` and made executable (`chmod +x`).
- **Windows**: `winget install -e --id Gyan.FFmpeg` (no admin; winget puts it on PATH). Without winget: the
  "release essentials" zip from `https://www.gyan.dev/ffmpeg/builds/`, its `bin/` copied to `$TOOLS/bin`.

Any recent version works (the style lock doesn't depend on it).

### uv
- **Linux, macOS**: `curl -LsSf https://astral.sh/uv/install.sh | sh` (installs to `~/.local/bin` and adds it to the
  shell profiles itself).
- **Windows**: `powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"` (installs to
  `%USERPROFILE%\.local\bin` and adds it to the user PATH itself).

### python3
If `python3 -c "print(1)"` fails (no Python, or on Windows the Microsoft Store stub), run
`uv python install 3.12 --default`: it puts `python3` and `python` in `~/.local/bin`, which uv's installer already
put on PATH.

### Chrome libraries (Linux only)
Desktop Linux usually has them; servers, containers and minimal installs don't. Preflight prints the exact package
command for this distro. It needs root: run it with `sudo -n` if passwordless sudo works; otherwise this is a
"stop and ask" case. macOS and Windows need nothing here.

## Keeping tools on PATH

A tool counts as installed only when a **new** session finds it. Add every folder you used, in front of the
existing PATH:

- **Linux, macOS**: add one line to each startup file that exists or that the user's shells read: `~/.profile`,
  `~/.bashrc`, `~/.zshrc` (macOS: also `~/.zprofile`; create it if missing):
  `export PATH="$HOME/.local/share/cartoon-3d-shorts/tools/node/bin:$HOME/.local/share/cartoon-3d-shorts/tools/bin:$PATH"`
  (only the folders you actually used). If the login shell is fish (`getent passwd $USER`, macOS:
  `dscl . -read /Users/$USER UserShell`), also run
  `fish -c 'fish_add_path -U ~/.local/share/cartoon-3d-shorts/tools/node/bin ~/.local/share/cartoon-3d-shorts/tools/bin'`.
- **Windows**: add the folders to the user PATH (no admin):
  `powershell -NoProfile -Command "$p=[Environment]::GetEnvironmentVariable('Path','User'); [Environment]::SetEnvironmentVariable('Path', '<folder1>;<folder2>;' + $p, 'User')"`
  using Windows paths (`cygpath -w <folder>`). Never use `setx` for PATH: it cuts it at 1024 characters.
- For the rest of **this** session, also `export PATH=...` in each command, because the change only reaches new
  shells.

## Step 2: the skill's data (Python packages, voice, samples, speech model, npm packages)

```bash
sh bin/setup.sh all
```

It runs preflight again, then installs into `~/.local/share/cartoon-3d-shorts/`:

| Step | What | Download |
|---|---|---|
| `deps` | Python 3.12 venv with the pinned packages (`requirements.lock`) | ~0.5 GB |
| `voice` | Kokoro voice model (Apache-2.0, from the kokoro-onnx release) | 350 MB |
| `samples` | the sampled band: VSCO 2 CE + VCSL (CC0), from this repo's release `assets-v1` | 695 MB |
| `whisper` | speech-check model `small.en` (Hugging Face) | 480 MB |
| `node` | the pinned npm packages + Remotion's headless Chrome, shared by every short | ~0.3 GB |

then runs `sh bin/machine.sh`, which writes `~/.config/cartoon-3d-shorts/machine.env` and checks everything.
Every file is checked against its sha256; a cut-off download resumes when you run the same command again.
**Done when it ends with `0 to fix`.** (`sh bin/setup.sh recheck` adds an optional 1.6 GB second-opinion speech
model; skip it unless the user wants it.)

## Step 3: prove it survives into the next session

```bash
sh bin/setup.sh preflight --fresh
sh bin/machine.sh
```

`--fresh` runs the checklist in brand-new shells, started the way a new Claude Code session starts them (the
account's login shell, then bash and zsh inside it; on Windows, the PATH saved in the registry). **Done when every
shell prints `0 to fix`.** A `FIX` here means a PATH line is missing or another file overrides it (for example a
`~/.bashrc` that loads an old nvm Node after your line): fix the startup file, not the check.

## Step 4: a test short

```bash
sh bin/new_short.sh --example /tmp/cartoon-test ex ExShort "Test"
(cd /tmp/cartoon-test && node_modules/.bin/tsc --noEmit -p .)
sh bin/machine.sh --test /tmp/cartoon-test
```

**Done when** `new_short.sh` says `node_modules: linked from ...`, `tsc` prints nothing, and the GL test says
`GL ... renders`. If the still is flat or black, change `GL=` in `~/.config/cartoon-3d-shorts/machine.env` and run
the `--test` line again: Linux `angle-egl`, then `egl`, `vulkan`, `angle`; macOS and Windows `angle`; anywhere
`swangle` (software, slow) as the last resort. Then delete `/tmp/cartoon-test`.

## Step 5: style check

```bash
sh bin/style_check.sh
```

It rebuilds the example short and compares 12 frames and the sound fingerprint with `style-lock/` (a few
minutes). **Done when it prints `style lock: OK`.**

The lock was recorded on one machine (AMD iGPU, Linux, `GL=angle-egl`), so another GPU or OS can move pixels a
little with nothing wrong:
- **Sound drift**: a package differs. Run `sh bin/setup.sh deps` again (it installs the pinned versions); never
  upgrade anything.
- **Pixel drift only**: try the other GL backends from step 4 and run it again.
- **Never re-record the lock** (`style_check.sh --update`) to make the check pass.

If pixels still drift, the install is still complete and usable: say so in your final report, with the numbers and
the drift sheet (`~/.cache/cartoon-3d-shorts/style-check/out/lock/drift_sheet.jpg`), so the user can look at it
whenever they like.

## Step 6: permissions

Long runs call the same commands many times. Add these to `permissions.allow` in `~/.claude/settings.json` (merge
with what is there; don't remove anything) so the user isn't asked for each one:

```json
["Bash(sh bin/*)", "Bash(sh build.sh*)", "Bash(sh deliver.sh*)", "Bash(scripts/py *)", "Bash(node scripts/*)",
 "Bash(node bin/*)", "Bash(python3 bin/script_lint.py*)", "Bash(npx remotion *)", "Bash(npx tsc*)",
 "Bash(node_modules/.bin/tsc *)", "Bash(ffmpeg *)", "Bash(ffprobe *)", "mcp__plugin_playwright_playwright"]
```

`mcp__plugin_playwright_playwright` lets the upload browser (step 7) work without a prompt for each click. It
covers the Playwright browser for every use, not only YouTube: add it only if the user is fine with that.

## Step 7: the upload browser and the YouTube sign-in (the user, last step)

Uploads go through YouTube Studio in the **Playwright MCP browser** (`references/UPLOAD.md`). It keeps its sign-in in a
saved profile **per session folder**, so every run starts from a session opened in this machine's **videos folder**,
where the shorts live (`SHORTS_VIDEOS` in the machine config).

0. **Pick the videos folder**: `sh bin/machine.sh --videos` (this OS's Videos folder + `/auto-yt-shorts`), or
   `sh bin/machine.sh --videos <folder>` if the user named one. It creates the folder and saves it. Tell the user,
   in these words with the real path: *"Your shorts will live in <folder>, one folder per short. Start every run
   from a Claude Code session opened in that folder."*

1. **The Playwright plugin**: `claude plugin install playwright@claude-plugins-official` (skip if `claude mcp list`
   already shows `plugin:playwright:playwright ... Connected`). It uses Google Chrome when it is installed; if Chrome is
   missing on Linux, that is "When to stop and ask" case 1 (it needs root), elsewhere install it from google.com/chrome.
2. **Do this last, after everything else passes. The user signs in; you never type their password or a code.** Tell
   the user: *"Open a new session in <videos folder> and say: sign the Playwright browser in to YouTube."* In that
   session: `browser_navigate` to `https://studio.youtube.com` and tell the user: *"A Chrome window with YouTube is
   open. Sign in there with the Google account of the channel the shorts should go to, then tell me."* Wait for them.
3. **Done when** a snapshot of `https://studio.youtube.com` shows the channel dashboard, not a sign-in page.
4. **If Google refuses the sign-in** ("This browser or app may not be secure"): close the Playwright browser
   (`browser_close`), find its profile (the newest `mcp-chrome-*` folder in `~/.cache/ms-playwright-mcp/`; macOS
   `~/Library/Caches/ms-playwright-mcp/`, Windows `%LOCALAPPDATA%\ms-playwright-mcp\`), and run
   `sh bin/yt_login.sh <that folder>`: it opens a normal Chrome window on the same profile, where the user signs in
   and then closes the window. Then check again as in 3.

## When to stop and ask

Only these need the user:
1. **Root is needed and passwordless sudo doesn't work**: the Chrome libraries on a minimal Linux, or git/curl/tar
   missing on Linux. Give them the one command preflight printed, wait, then continue.
2. **macOS without the command line tools**: `xcode-select --install` opens a dialog only they can click.
3. **No working GPU driver and the user cares about speed**: `GL=swangle` works everywhere but renders slowly.
   Finish the install with it and mention it in the report.
4. **The YouTube sign-in** (step 7): only the user can sign in to their Google account.

Never type a password for the user, and never re-record the style lock.

## Final report to the user

Keep it short: installed, the test short and style check passed (or the drift numbers), the Playwright browser
signed in to which channel (and the videos folder, where runs start from), anything you changed in
their shell startup files or PATH (for example "`node` is now Node 24"), and how to start:
*"Use the auto-yt-shorts skill and make the next short."*. They can start right away in a new session.

## If something fails

| Symptom | Fix |
|---|---|
| `FAILED: could not download ... instruments-v1.tar` | the network dropped (run again to resume); if the repo is private, sign in with `gh auth login` |
| `checksum mismatch` | the bad file was deleted; run the same step again |
| `uv venv` fails | check `uv --version`; uv downloads Python 3.12 itself, so the system Python doesn't matter |
| `headless Chrome is missing libraries: ...` | the Chrome libraries section, then `sh bin/setup.sh node` again |
| `node_modules: ... does not match the lock, installing instead` | `sh bin/setup.sh node` again; never `npm install` or upgrade inside a short |
| `--fresh` fails but plain preflight passes | a PATH line is missing from a startup file, or another line later in it overrides yours |
| renders are black or blank | step 4: change `GL` |
| `the config still names the Lemo-Opuscar library` | an old config: `sh bin/setup.sh deps` rewrites it |
| a script fails with `$'\r': command not found` (Windows) | the checkout has CRLF line endings: `git config core.autocrlf false`, then `git rm -rq --cached . && git reset --hard` |
