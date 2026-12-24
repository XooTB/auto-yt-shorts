# Claude Animated Shorts

The free Claude skill from the video **"How to Make Viral Animated Shorts Using Claude (Full Workflow)"**.

It makes quick-paced vertical animated story shorts (no fixed length: the story decides): 2D characters in a colourful 3D world, with ink outlines, a painted town, lens blur, gliding cameras, a checked voice-over, a march score played by sampled instruments, and sound effects. Everything is rendered with three.js inside Remotion on your own PC, with no AI video generator.

Proven on **The Bridge That Fell for a Song**, a 67 s short about the 1831 Broughton bridge.

## What's inside
| Path | What it is |
|---|---|
| `SKILL.md` | The skill: the full pipeline, every rule, every fix, and the final look values |
| `bin/setup.sh` | Installs the Python venv, voice model, sample libraries and speech model (`bin/assets.json`, `requirements.lock`) |
| `bin/yt_login.sh` | Fallback sign-in: opens YouTube Studio in normal Chrome on the Playwright browser's profile when Google refuses the automated window (`references/UPLOAD.md` is the upload itself) |
| `bin/next.py` | Says what a run does: finish the short an earlier run left unfinished, or make a new one (`in_progress.txt`, this machine only, not in git) |
| `bin/schedule.py` | Picks each short's publish date, one every other day (`channel.json` `schedule`), and keeps them in `schedule.txt` (this machine only, not in git) |
| `bin/machine.sh` | Writes and checks this machine's settings (`~/.config/cartoon-3d-shorts/machine.env`) |
| `bin/style_check.sh` | Style lock: rebuilds the cake example and compares frames and sound with `style-lock/` |
| `learnings/` | Lessons from every short, on every machine, one line each |
| `style-lock/` | Reference frames and sound fingerprints the output must match |
| `bin/new_short.sh` | Makes a new short's project: its own copy of the engine plus a small example story to replace |
| `templates/engine/` | The engine (the look): world, characters, ink, lens blur, grade, lights, stage helpers, timeline machinery |
| `templates/story/` | A small working example story (3 shots, 1 set, 2 characters): story.ts, sets.ts, scenes.ts, roles.ts |
| `templates/audio/` | The sound engine (sampled band, SFX helpers, the mix with voice compression, ducking and loudness) plus example score.py / fx.py; `vendor/` holds the sampler and modelled strings (MIT, from Lemo-Opuscar) |
| `templates/voice/` | The narration script: one take per line (Kokoro, `tts.py`), a speech check against the script (`asr_check.py`), `voice.wav` and word timings |
| `templates/project/` | package.json, Root.tsx, `short.json` and `build.sh` (voice, mix, final render (1080x1920 for now), mux and QA in one command) |
| `templates/scripts/` | Stills, shots.json for QA, side-by-side sheets and frame-by-frame QA helpers |
| `examples/cake/` | The full story files of "Let Them Eat Brioche" (61 s) on this engine |
| `examples/bridge/` | The original source of "The Bridge That Fell for a Song", before the engine split |
| `references/machines.md`, `music.md`, `look.md` | Detail moved out of SKILL.md: machines / sound tools, the music toolkit, the locked look values and the look-match loop |
| `references/STYLE_BIBLE.md` | The script and visual formula measured from 20 reference shorts |
| `references/reports/` | Seven measured reports: motion, depth, textures, characters, lighting, outlines, grade |
| `references/frames/` | 38 full-size reference frames (540x960) to compare your frames against |
| `references/sheets/` | 20 contact sheets, one per reference short, 60 frames each (1,200 frames) |

## Install
Tell Claude: *"Install the skill in this repo, following INSTALL.md."* and nothing else: [`INSTALL.md`](INSTALL.md) is written for the agent doing the install. Linux, macOS, or Windows with Git Bash. The agent:
1. Clones this repo to `~/.claude/skills/auto-yt-shorts/`.
2. Checks the tool list with `sh bin/setup.sh preflight` (git, curl, tar, Node 24, ffmpeg with ffprobe, uv, python3, on Linux the headless-Chrome libraries) and installs whatever is missing in the user's home folder, without sudo, keeping it on PATH for later sessions (`preflight --fresh` proves it).
3. Runs `sh bin/setup.sh all`: the pinned Python packages, the Kokoro voice model, the sampled band (VSCO 2 CE + VCSL, CC0), the speech-check model and one shared copy of the pinned npm packages with Remotion's browser, about 2.7 GB, in `~/.local/share/cartoon-3d-shorts/`, then `sh bin/machine.sh`.
4. `sh bin/style_check.sh` proves this machine makes the same look and sound.
5. In Claude Code, say: *"Use the auto-yt-shorts skill and make the next short."* It picks a topic in the channel niche (written in `SKILL.md`) and runs to the upload on its own.

Claude then follows `SKILL.md` with no stops: topic (in the niche) and facts, then script, then the voice (generated and checked line by line), then the shot plan in `story.ts`, then stills, then renders. Agents check your frames against the reports and the frames, then it renders the final 2K short and uploads it to the channel (step 12).

## Notes
- Machine settings (Python, GL backend, temp folder, ...) live in `~/.config/cartoon-3d-shorts/machine.env`, outside this folder: run `sh bin/machine.sh` once on each machine to write and check them.
- Story, characters and voice should always be your own. Use the references for the look, not the content.

## License
The code and docs are MIT (see `LICENSE`). The reference frames are included for style study only.
