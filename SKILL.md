---
name: cartoon-3d-short
description: Make a ~55-70 s vertical cartoon story short in the "2D characters in a colourful 3D world" style (flat bean-head cartoon cards with ink outlines, painted 3D town/world with black ink lines, saturated sky, depth-of-field backgrounds, gliding cameras, voice narration, synthesized SFX + march-style music), rendered with three.js inside Remotion. Proven on "The Bridge That Fell for a Song" (2026-10-31). Use when the user asks for another video "like the bridge video", "like the soldiers/bridge short", "in that cartoon 3D style", a history/science story short with cartoon characters in 3D, or says "use the cartoon short skill".
---

# Cartoon 3D story short (three.js + Remotion)

Proven on **The Bridge That Fell for a Song** (67 s, the 1831 Broughton bridge) and **Let Them Eat Brioche** (61 s, the French Revolution).
- Style research: `references/`.

## Skill layout (engine vs story)
Every short is its own Remotion project with its **own copy of the engine** (never a shared import, so improving the engine can never change how an old short renders). `bin/new_short.sh` makes one:
`sh bin/new_short.sh <project-dir> <slug> <CompName> "<Title>" [<existing project to hard-link node_modules from>]`
- `templates/engine/` → `src/videos/<slug>/engine/`: the look. world (sky, sun, fog, sets, cast placement), ink, lens blur, grade, lights (day / golden / storm), two-tone shading, painted textures and building builders, the character drawing API with all hats and props (`toon.ts`), generic effect cards (`fxcards.ts`), stage helpers for scenes (`stage.ts`), the timeline machinery (`timeline.ts`: shots, crossfades, camera glides and kicks, depth of field), and the composition with the post chain and the blank-frame fix (`Short.tsx`). Do not fork it per story.
- `templates/story/` → `src/videos/<slug>/`: the story, a small working example to replace (3 shots, 1 set, 2 characters). `story.ts` (shots, word times, staging, camera keys, kicks, lens), `sets.ts` (places), `scenes.ts` (who does what per shot), `roles.ts` (outfits and the story's own drawings). The engine reads only these exports: `story.ts` FPS, TOTAL, FLASH_AT, SHOTS, layersAt, camAt, dofAt (plus CAMS and KICKS for QA); `sets.ts` buildSets, SHADOW_MIN; `scenes.ts` stage.
- `templates/audio/`: engine `dsp.py`, `instruments.py`, `sampled.py`, `sfx_gen.py`, `band.py` (score helpers), `foley.py` (SFX helpers), `mixdown.py`; story `score.py`, `fx.py` (examples to replace).
- `templates/project/`: package.json, tsconfig, Root.tsx, `short.json` (slug, composition, title, output file: every script reads it) and `build.sh` (voice → mix → 2K render → mux → QA in one command).
- `templates/scripts/`: `stills.mjs`, `shots.mjs` (shots.json for QA, read from story.ts), `short_qa.py`, `sheet.py`, `sbs_sheet.py`.
- `examples/cake/`: the full story files of Let Them Eat Brioche on this engine (story, sets with palaces / a Paris street / a fortress / a wheat field, scenes with crowds and marches, roles, score, fx, voice lines, SCRIPT.md). Borrow from it.
- `examples/bridge/`: the bridge short's original source (before the engine split) and its bridge-only scripts; reference only.
- **An improvement made while working on a short (a new hat, light, builder, effect card, a bug fix) goes back into `templates/engine/` (or `templates/audio/` for band.py / foley.py), so the next short starts with it.** Story-specific code stays in the short.

The style reference is a channel studied privately (`references/`: STYLE_BIBLE.md, reports/*.md, frames/).
- Those videos are private study material. Never upload, publish or send them.
- Never copy their scripts, characters or shots. Story, characters and voice are always OUR OWN.
- Never say the channel's name in a voice-over or description.

User rules that apply:
- No captions or labels in the video.
- English only.
- Voice: one steady tone.
- Jokes are researched real facts.
- Standard mix: music +3 dB, SFX -6 dB. Voice: light compression only (no EQ, no pitch change).
- Final export 2K vertical: 1440x2560, `--scale 1.3333`.
- Opus max verifies every check.
- Save after every step.
- "Just do it" once the script is approved.

## Machine setup (once per machine)
Nothing in this skill names a path, GPU or operating system: each machine keeps its own settings in a config file outside the skill, `~/.config/cartoon-3d-shorts/machine.env` (or `$CARTOON_SHORTS_ENV`).
- Run `sh bin/machine.sh` before the first short on a machine, and whenever something machine-related fails. It writes the config with detected values if it is missing, then checks node, npx, ffmpeg, the Python and its packages, the voice model, the sample packs, the speech-check model and the temp drive. Every `FIX` line says what to do. After the first project exists, `sh bin/machine.sh --test <project>` renders one still with the configured GL backend and fails on a flat frame.
- The keys: `LEMO_OPUSCAR_HOME`, `PY` (Python with numpy, scipy, PIL, kokoro-onnx, faster-whisper), `GL` (Chromium GL backend), `WORKERS`, `REMOTION_TMP` (empty = inside the project), `WHISPER_MODEL`, `LEMO_FETCH`, `NODE_MODULES_FROM`. Change a value by editing the file; a variable set in the environment wins for one command (`GL=swangle node scripts/stills.mjs ...`).
- The project scripts read it themselves: `build.sh`, `scripts/stills.mjs`, `bin/new_short.sh`. **Run every Python helper through `scripts/py`** (`scripts/py audio/mixdown.py`): it uses the configured Python and settings, so never type an interpreter path.

## Sound tools (voice check and sampled band)
The voice and the band use the [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) library's tools: Kokoro text-to-speech, a speech check, and a sampler of real instruments (`LEMO_OPUSCAR_HOME` in the machine config).
- `bin/machine.sh` reports whether the voice tier and the `vsco2ce` and `vcsl` sample packs are installed.
- Missing pieces, from the library root: `sh plugin/skills/lemo-opuscar/scripts/setup.sh deps voice` (about 0.55 GB) and `sh tools/fetch.sh instruments vsco2ce` / `vcsl` (395 MB / 271 MB). Ask the user before any download.
- Nothing downloads by itself from the skill's scripts. Calling the sampler directly with an instrument from another pack does start a download of that pack: the machine config sets `LEMO_FETCH=0`; keep it when exploring instruments.
- Without the library: the band falls back to the synthesized `instruments.py` (it says so once), and the voice has to be recorded or generated another way, with `words.json` as `[{w, s, e}]` in seconds.

## Pipeline
0. **Project.** `sh bin/new_short.sh <project-dir> <slug> <CompName> "<Title>" <previous project>` (see Skill layout). Write the story into its files; the engine folder only changes to port an improvement back to the skill.
1. **Topic and facts.** Pick one surprising true story with a physical cause and effect (it should be visual), plus a simple everyday analogy that explains it.
   - Write the facts with their source at the top of `SCRIPT.md`.
2. **Script** (~3.7 words/s, 55-70 s). Beat formula from the bridge short:
   - **Hook:** the absurd fact in one line ("Seventy-four soldiers knocked down an iron bridge just by walking across it.").
   - **Setting:** year, place, pride.
   - **Action:** escalation over three or four beats, each a little bigger.
   - **Snap:** the moment it breaks.
   - **Deadpan double line:** "Luckily ... / Unluckily ...".
   - **Explanation:** one physics idea through an everyday analogy (the kid on a swing).
   - **Consequence:** the rule it created.
   - **Callback twist:** the ending.
   - Never describe on screen what the viewer already sees.
3. **Voice** (`voice/make_voice.py` in the project, from `templates/voice/`).
   - Write the script as `voice/lines.json`, one entry per line (`lines_example.json` shows the format). `say` holds the spoken spelling when it differs from the script (years and numbers in words, a name respelled).
   - Run `scripts/py voice/make_voice.py`. It generates one take per line (Kokoro, offline), then transcribes every take and compares it with the script.
   - A line marked `DIFF` stops the run and nothing is assembled. Listen to `voice/raw/<id>.wav` first: the checker mishears too (on the bridge script it heard "four across" as "for a cross"). A real slip: fix the line with `say`, a comma or another `speed`. A good take: put what the checker hears in `asr`, then run with `--keep`. Run again until every line passes.
   - You cannot listen. Ask the user to judge each `DIFF` take, or, if the machine config has `WHISPER_MODEL=base.en`, check again with `WHISPER_MODEL=small.en scripts/py voice/make_voice.py` (a 480 MB download unless `bin/machine.sh` reports it cached: ask first) and use `asr` only for a line the larger model hears as written.
   - Output: `voice.wav` (48 kHz mono, unprocessed) and `words.json` (`[{w, s, e, line}]`, seconds). It also prints the pace and the total of silences: the style wants 3.5-4.1 words per second and almost no pauses. The default `SPEED` 1.2 gives about 3.3; a faster voice swallows more consonants, so raise it only with the user listening.
   - Own recording instead: `scripts/py voice/make_voice.py --recorded take.wav` writes the same two files and lists where the take differs from the script.
   - Hand-fix the word timings. Everything is timed to words.json.
4. **Shot plan** in `src/videos/<slug>/story.ts` (the project comes from step 0; replace the example story, keep the exports the engine reads).
   - `SHOTS`: id, a/b frames, light day/golden/storm, place (a set from sets.ts), optional sunAz/sunEl.
   - `XFADE`: crossfades at place/time changes.
   - `FLASH_AT`: a white flash after the hook.
   - `CAMS`: per-shot keys `{f, dur?, cut?, s: f => {pos, look, fov, roll}}`.
   - `KICKS`: impact flip-shakes.
   - `DOF`/`dofAt`: lens blur per beat.
   - `FOREGROUND`: near framing props.
   - Every visual reaction lands 0-3 frames before its word.
5. **World** (story: `sets.ts`; engine files in `engine/`).
   - `sets.ts` (story): one THREE.Group per place, built with the engine builders; `SHADOW_MIN` per big set.
   - `lights.ts`: LIGHTS plus the LOOK sky/river/cloud palette per light.
   - `shade.ts`: two-tone shading and `untone()`.
   - `build.ts`: town, houses and Kenney CC0 kit props, recoloured, with sight-line culling of anything blocking a camera.
   - `paint.ts`: HD Canvas2D painted textures with seams painted in as dark tints.
   - `world.ts`: sky shader, fog = horizon colour, per-frame posing, sun frozen per shot and camera-relative.
6. **Characters** (story: `roles.ts`, `scenes.ts`; engine: `toon.ts`, `stage.ts`, `fxcards.ts`, `cardshade.ts`).
   - `toon.ts`: the Canvas2D `Pen` drawing API, 600x1000 design canvas, soles at y = 975, bean heads, stick limbs, plum variable-width outline, face library, hats, held props.
   - `stage.ts`: the canvas pool, camera-facing billboards, `person()` / `prop()` / `card()`, blinks, walk phases, ground shadows. All billboards go on the `NOINK` layer.
   - `scenes.ts` (story): `stage(id, t, cam)` returns who and what is on screen per shot; `roles.ts` (story): outfits and story drawings.
   - `cardshade.ts`: cards lit by the scene light, no emissive.
7. **Post** (`engine/Short.tsx` + `ink.ts` + `lensblur.ts` + `grade.ts`).
   - Composer order: ink → lens pre → lens main → bloom → NEUTRAL tone map → grade (MSAA 4).
   - Every pixel parameter scales with output height / 1920.
8. **Sound** (`audio/`: write the story's `score.py` and `fx.py`; the rest is engine). Run `scripts/py audio/mixdown.py`.
   - `fx.py`: synthesized SFX on picture frames and words, with the `foley.py` helpers (beds, crowds, poofs, steps, camera whooshes ...). `score.py`: an original score with the `band.py` helpers (notes, chords, stabs, sparkles), ducked under the voice. Both call `start(seconds, seed)` first.
   - **The band plays real recordings.** The score imports `sampled.py`, which has the same calls as `instruments.py` and plays them from the sample library: tuba, horns, trombone and trumpet stabs, flute (the fife line), glockenspiel, vibraphone, snare, clash cymbals, timpani, triangle, pizzicato strings. The whistlers, music box, pad and brushes have no sample and stay synthesized.
   - Write velocities and beat times as before: `sampled.py` scales every note to the score's dynamics and starts slow-speaking notes early so they land on the beat (`Band.add` reads the note's `.lead`).
   - Held horn and stab notes switch to sustained takes by themselves, `brass(..., fall=-7)` drops the pitch (a band falling off a cliff, a sad trombone), and `hand_drum(low, vel)` is a frame drum for caravan or folk grooves.
   - A score that sets a gain per note instead of measuring each track (unlike `music.py`) sets `sampled.MATCH_SYNTH = True`: every note then keeps the level `instruments.py` would have given it, so the hand-set balance holds.
   - New instrument for a new story: look it up in `core/audio/INSTRUMENTS.md` of the library, add a function to `sampled.py` next to the others, and keep to the `vsco2ce` and `vcsl` packs unless the user agrees to a download.
   - The voice gets a light compressor in `mixdown.py` (`compress` in dsp.py) and nothing else. Generated speech has tall peaks, and without it quiet word endings sink under the band.
   - Output: mix.wav (48 kHz, exact length), stems and cues.md. cues.md lists the recordings' credit lines: copy any CC BY line into the video description (the two default packs are CC0, so none is required).
   - Lock the picture's time constants before the sound is made. Any later timing change means re-running the sound.
   - `BAND=synth scripts/py audio/mixdown.py` renders the old all-synthesized band for comparison (delete `audio/_cache/` between the two).
9. **Look checks.** Run `node scripts/stills.mjs out/<slug>/x_ 100,400 0.5`.
   - Set `ENTRY=src/sandboxes/<n>/index.tsx` to render a sandbox copy.
   - Make side-by-sides against reference frames with `scripts/py scripts/sbs_sheet.py out.jpg --ours ... --ref ...`.
   - Send them to an Opus max verifier: 1-3 images, a ≤200-word verdict.
10. **Final render.** `sh build.sh` (voice if missing → `audio/mixdown.py` → 2K render → mux → `scripts/shots.mjs` → QA). `SCALE=0.5 sh build.sh` for a quick draft.
    - Render: `npx remotion render src/index.ts <Comp> out/<slug>/video.mp4 --codec h264 --crf 16 --scale 1.3333` plus the machine's `--gl` and `--concurrency` (build.sh adds them).
    - Mux with `-map 0:v:0 -map 1:a:0` (Remotion writes a silent audio track).
    - QA: `scripts/py scripts/short_qa.py final.mp4 out/<slug>/qa out/<slug>/shots.json` checks every frame for black, white, frozen and pop frames, plus loudness and sheets. `node scripts/shots.mjs` writes shots.json from story.ts (shots, crossfades, flash, planned cuts and kicks).
    - Fix anything it finds, then run a deep Opus audit.
11. **Deliver.** Give the user the final mp4 (its full path, or a file-sending tool if the harness has one), update memory, write notes.

## Final look values (bridge after 4 verifier rounds; all in `templates/engine/`)
Every new short gets them through its copy of `templates/engine/`: the look lives in these values, the story lives in
story.ts / sets.ts / scenes.ts / roles.ts. Opus max scores at the end: colour day 7, golden 5-6,
lighting 5-6, ink 6, textures 5-6, characters 7, depth 6-7, composition 6-7 (from 5/3/4/5/4/7/4/6 at the start).
- **Light presets** (`lights.ts`, sun camera-relative and frozen per shot):
  - day: az 75 / el 48, lit [1.58,1.5,1.33], shade [.30,.29,.36], lift [.05,.06,.11] (cool tint ONLY in shade), sky
    top #3e7fd2 → horizon #b8d0ec, fog = horizon, 25→300 m, uSat 1.08, ~15 % blue haze past 60 m.
  - golden: az 6 / el 7 (backlit low sun), key toward #FFB36B ×1.5, violet-blue shade (facade ≈ #444380), sky
    #ffc47c → #8a6f8a, peach fog only past 50 m, sun disc #ffcf9e + bloom, contact blobs + real card shadows.
- **Albedos** (`paint.ts`/`build.ts`): muted brick / cream / ochre / terracotta houses with plinth, cornice, sills,
  hoods, door step, chimney + pot, heights 7 / 8.4 / 9.8 m; warm grey/beige stone (saturation −35 % from "storybook");
  ochre wood deck C* ~51-58 with near-black seams; iron dark and desaturated. Never lemon, never lavender lit faces.
- **Ink** (`ink.ts`): #030303, 5.1 px near (6 m) → 3.3 px far (90 m) at 1080x1920, creases ×0.8 from 35°, depth
  jumps from 1 %, fog tint 0.3 only far; character cards on layer `NOINK` (they carry their own plum ink).
- **Lens** (`lensblur.ts` + `dofAt` in story.ts): cInf px at 1080: hook/river CU 15-16, close-ups 12-14, MS 10-12,
  park 7, golden sway 5, wides/aerials 0. Focus on the eyes of the front row.
- **Post** (`Short.tsx`): ink → lens pre → lens main → bloom (thr 1.0, int .5, 6 levels, radius .6) → NEUTRAL tone
  map → grade; MSAA 4. Film grain exists but is OFF (reference measures no grain; it quadruples the file size).
- **Characters** (`toon.ts`/`stage.ts`/`cardshade.ts`): bean heads h/w .94, plum ink #241726, eyes .26 W apart, no blush,
  14 expressions; adults 3.5 head-heights; walk bob 5 %, lean 1-7°, planted 0.8 m stride; blinks 0.5-2.3 s; tight
  contact shadow ~.5 under the feet + sun-direction tail by day; golden rim inner only (never an offset outer copy).
- **Camera** (`story.ts`): cuts on big jumps, smootherstep glides 18-40 f, every hold creeps (no static hold ≥4 f),
  flip kicks decaying over 7 f on impacts, 4-4.6° rolls, foreground props (`FOREGROUND`) in ~1/3 of shots.

## Look targets (measured from the reference; see references/reports/)
- **Ink:**
  - World lines: about 3 px at 1080 wide, near-black #0b0a0c, nearly constant with distance. Silhouettes, depth jumps and normal creases only. No line on wall/floor joins or the horizon. Character cards are never outlined by the world ink.
  - Character ink: dark plum #201628-#2f1d28, thicker on the bottom/shadow side.
- **Colour:**
  - Day median luma ~.57. Non-ink p5 ~.23 (no crushed blacks). Lit chroma C* p90 ~55. Day sky top ~#5e93d9, horizon 1.28x brighter.
  - Golden: peach horizon #ffd08a, violet-blue shadows (never brown), backlit sun.
- **Depth:**
  - DOF on about 1/3 of screen time (CU, MS, inserts), cInf 10-16 px at 1080, focus on the eyes. Establishing and wide shots stay sharp.
  - Fog = horizon colour, 25→420 m day, 20→360 m golden.
  - Bloom only on HDR emissives: threshold 1.0.
- **Camera:**
  - Hard cuts on big jumps. Everything else is a smootherstep glide of 18-40 f, peak ≤ 25 px/f at 720p.
  - Every hold pushes in 0.15-0.35 %/f, with 0.6 %/f on punch words.
  - Rolls of 4-5°.
  - No hand-held float. Impact shakes flip sign every frame and decay over 7 f.
- **Characters:**
  - About 3.5 head-heights tall, legs 1.4 HH.
  - Stick limbs about 0.055 of head width, ink-dot hands.
  - Bean head (h/w ~0.93, narrower chin, pointier crown).
  - No blush or eye highlights. Faces at brightness ~.93.
  - Walk bob 3-7 %, lean 1-7°, planted feet.
  - Blinks every 0.5-2.3 s, lasting 4 f.

## Look-match loop (how the bridge look was reached; reuse for any "make it look like X" pass)
1. **Measure the reference first.** One analysis agent per topic (motion, depth, textures, characters, lighting, outlines, grade), each writing numbers, not adjectives, to `references/reports/<topic>.md`. Shared brief: `compare/CONTEXT.md`. Reports are the source of truth for every agent after.
2. **Sandboxes, one owner per file.** Copy the project folder to `src/videos/<name>_{cam,world,mat,char,post}` with entries `src/sandboxes/<n>/index.tsx` (same `index.tsx` as main, only the import path changed; `examples/bridge/sandbox_index_example.tsx`). Ownership used for the bridge (file names as in the engine now: cast.ts → stage.ts + scenes.ts, Bridge.tsx → engine/Short.tsx):
   - cam: story.ts (camera keys, cuts, kicks, DOF table, foreground props)
   - world: world.ts, lights.ts, shade.ts, grade.ts (sun, sky, fog, river, colour, grade)
   - mat: paint.ts, build.ts (painted textures, buildings, props)
   - char: toon.ts, stage.ts, scenes.ts, roles.ts, fxcards.ts, cardshade.ts (character drawing, posing, card lighting, fx cards)
   - post: ink.ts, Short.tsx, lensblur.ts (outline pass, composer, lens blur, bloom)
   Agents only edit their own files in their own sandbox and render stills with `ENTRY=src/sandboxes/<n>/index.tsx node scripts/stills.mjs out/<name>/<n>/x_ <frames> 0.5`.
3. **Merge** with a copy of `examples/bridge/scripts/bridge_merge.py` set to the new file names (it backs main up to `backup/<name>_<time>/` and copies owned files only). A look-match pass changes the look, so port the merged engine files back into `templates/engine/`. Then `npx tsc --noEmit` (filter to the project folder), then **re-sync every sandbox from main** (`cp -rf src/videos/<name>/. src/videos/<name>_<n>/`) before the next round.
4. **Verify** with a fresh Opus max agent: side-by-side sheets (`scripts/py scripts/sbs_sheet.py out.jpg --ours a b --ref r1 r2`), score each area out of 10 (colour day / golden, lighting, ink, textures, characters, depth, composition) plus a numbered fix list with frame numbers. Map each fix to the file owner and resume that owner's agent with SendMessage (keeps its context). Bridge scores: round 1 5/3/4/5/4/7/4/6 → round 2 5/4/5/6/4/7/6/6 → round 3 see notes.
5. Contracts between owners live in exported constants (e.g. `NOINK` layer from ink.ts, `dofAt`/`FOREGROUND` from story.ts, `LIGHTS`/`LOOK` from lights.ts). Changing a contract means telling every owner that reads it.

## Gotchas
- Kenney nature-kit materials are teal: recolour them by material name in build.ts.
- Cameras end up inside houses: the sight-line culler in build.ts/world.ts removes anything blocking any camera ray.
- Ink in the same merged effect pass as DOF gets overwritten. Ink must be its own pass before the blur.
- Pixel-sized post parameters must scale with resolution: stills are at 0.5, the final at 1.333. R3F clamps dpr to ≥ 1, so `--scale 0.5` stills still render a 1080x1920 buffer.
- **Disk:** every Remotion bundle copies `public/` into the temp folder and never deletes it; during the bridge passes 60+ GB filled a system drive and a render died with ENOSPC. `stills.mjs` and `build.sh` therefore point the temp folder at this project only (`out/remotion-tmp`, or `$REMOTION_TMP/<slug>` from the machine config), and `build.sh` deletes it at the end. After a look-match round or many stills, delete that folder when nothing is rendering; never sweep a shared system temp folder without asking the user.
- Remotion writes a silent audio track: mux with `-map 0:v:0 -map 1:a:0`.
- Sub-agents can't write report files in this harness: ask them for a ≤150-word final message and save it yourself to `out/<name>/<n>/REPORT.md`.
- Scratch `.ts` files inside `out/` break `tsc`: name them `.txt`.
- Timing on the machines used so far: 2K renders ~4 fps (≈10 min for 67 s); stills at 0.5 take 3-10 s each after a ~40 s bundle.
- Film grain at 2.5 % made the 2K file 910 MB instead of ~250 MB and will turn to mush on YouTube; the reference has none. Keep it off.

## Readability traps the verifier caught (check every new prop/shot for these)
- **A swing drawn as one rope that disappears behind the kid reads as a HANGING.** Always two ropes to a wide plank
  with the kid between them (`swingKid` in toon.ts), and a frame whose legs clear the arc (A-frame at each end).
- Props or flotsam closer than ~2 m to a lens become huge cut-off blobs at the frame edge. When a camera moves, re-check
  every prop near its new position (the river cameras moved into the floating hats).
- A foreground bush cut by the frame edge reads as a "green ball"; a foreground prop must be recognisable or gone.
- Flags: red + yellow star/diamond reads as Vietnam's. Use a period-correct flag (St George's cross for England 1831).
- Painted signs lit by a side sun go grey-blue and unreadable: give the sign face an unlit material.
- Golden rim light done as an offset outer copy turns every hat into a picture frame: inner rim only, head/torso only.
- Balcony/railing rails at chest height through characters: put the lens ~2.5 m up so rails cross legs, not torsos.
- Flat holds read as freezes in QA (frozen span ≥12 f): every hold needs a creeping push-in.
