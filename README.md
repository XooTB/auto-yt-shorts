# Claude Animated Shorts

The free Claude skill from the video **"How to Make Viral Animated Shorts Using Claude (Full Workflow)"**.

It makes quick-paced vertical animated story shorts (no fixed length: the story decides): 2D characters in a colourful 3D world, with ink outlines, a painted town, lens blur, gliding cameras, a checked voice-over, a march score played by sampled instruments, and sound effects. Everything is rendered with three.js inside Remotion on your own PC, with no AI video generator.

Proven on **The Bridge That Fell for a Song**, a 67 s short about the 1831 Broughton bridge.

## What's inside
| Path | What it is |
|---|---|
| `SKILL.md` | The skill: the full pipeline, every rule, every fix, and the final look values |
| `bin/machine.sh` | Writes and checks this machine's settings (`~/.config/cartoon-3d-shorts/machine.env`) |
| `bin/style_check.sh` | Style lock: rebuilds the cake example and compares frames and sound with `style-lock/` |
| `bin/sync.sh` | Pull / push the skill between machines (learnings merge by themselves) |
| `learnings/` | Lessons from every short, on every machine, one line each |
| `style-lock/` | Reference frames and sound fingerprints the output must match |
| `bin/new_short.sh` | Makes a new short's project: its own copy of the engine plus a small example story to replace |
| `templates/engine/` | The engine (the look): world, characters, ink, lens blur, grade, lights, stage helpers, timeline machinery |
| `templates/story/` | A small working example story (3 shots, 1 set, 2 characters): story.ts, sets.ts, scenes.ts, roles.ts |
| `templates/audio/` | The sound engine (sampled band, SFX helpers, the mix with voice compression, ducking and loudness) plus example score.py / fx.py |
| `templates/voice/` | The narration script: one take per line, a speech check against the script, `voice.wav` and word timings |
| `templates/project/` | package.json, Root.tsx, `short.json` and `build.sh` (voice, mix, 2K render, mux and QA in one command) |
| `templates/scripts/` | Stills, shots.json for QA, side-by-side sheets and frame-by-frame QA helpers |
| `examples/cake/` | The full story files of "Let Them Eat Brioche" (61 s) on this engine |
| `examples/bridge/` | The original source of "The Bridge That Fell for a Song", before the engine split |
| `references/machines.md`, `music.md`, `look.md` | Detail moved out of SKILL.md: machines / sync / sound tools, the music toolkit, the locked look values and the look-match loop |
| `references/STYLE_BIBLE.md` | The script and visual formula measured from 20 reference shorts |
| `references/reports/` | Seven measured reports: motion, depth, textures, characters, lighting, outlines, grade |
| `references/frames/` | 38 full-size reference frames (540x960) to compare your frames against |
| `references/sheets/` | 20 contact sheets, one per reference short, 60 frames each (1,200 frames) |

## Install
1. Copy this folder to `~/.claude/skills/cartoon-3d-short/` (clone it there, or download the ZIP).
2. You need [Remotion](https://www.remotion.dev/) with `@remotion/three`, plus Node, Python 3 and ffmpeg.
3. Run `sh bin/machine.sh`: it writes this machine's settings and lists anything missing.
4. For the voice and the sampled band, install the [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) library with its voice tier and the `vsco2ce` and `vcsl` sample packs (see `references/machines.md`). Without it the band is synthesized and you bring your own voice recording.
5. In Claude Code, say: *"Use the cartoon short skill and make a short about …"*.

Claude then follows `SKILL.md`: topic and facts, then script, then the voice (generated and checked line by line), then the shot plan in `story.ts`, then stills, then renders. Agents check your frames against the reports and the frames, and you get the final 2K render and sound mix.

## Notes
- Machine settings (Python, GL backend, temp folder, ...) live in `~/.config/cartoon-3d-shorts/machine.env`, outside this folder: run `sh bin/machine.sh` once on each machine to write and check them.
- Story, characters and voice should always be your own. Use the references for the look, not the content.

## License
The code and docs are MIT (see `LICENSE`). The reference frames are included for style study only.
