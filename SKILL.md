---
name: cartoon-3d-short
description: Make a quick-paced, entertaining vertical cartoon story short (no fixed length) in the "2D characters in a colourful 3D world" style (flat bean-head cartoon cards with ink outlines, painted 3D town/world with black ink lines, saturated sky, depth-of-field backgrounds, gliding cameras, voice narration, synthesized SFX + an original sampled score whose groove fits each story), rendered with three.js inside Remotion. Proven on "The Bridge That Fell for a Song" (2026-10-31). Use when the user asks for another video "like the bridge video", "like the soldiers/bridge short", "in that cartoon 3D style", a history/science story short with cartoon characters in 3D, or says "use the cartoon short skill".
---

# Cartoon 3D story short (three.js + Remotion)

Proven on **The Bridge That Fell for a Song** (67 s, the 1831 Broughton bridge) and **Let Them Eat Brioche** (61 s, the French Revolution).
- Style research: `references/`.

## Skill layout (engine vs story)
Every short is its own Remotion project with its **own copy of the engine** (never a shared import, so improving the engine can never change how an old short renders). `bin/new_short.sh` makes one:
`sh bin/new_short.sh <project-dir> <slug> <CompName> "<Title>" [<existing project to hard-link node_modules from>]`
- `templates/engine/` → `src/videos/<slug>/engine/`: the look. world (sky, sun, fog, sets, cast placement), ink, lens blur, grade, lights (day / golden / storm), two-tone shading, painted textures and building builders, the character drawing API with all hats and props (`toon.ts`), generic effect cards (`fxcards.ts`), stage helpers for scenes (`stage.ts`), the timeline machinery (`timeline.ts`: shots, crossfades, camera glides and kicks, depth of field), and the composition with the post chain and the blank-frame fix (`Short.tsx`). Do not fork it per story.
- `templates/story/` → `src/videos/<slug>/`: the story, a small working example to replace (3 shots, 1 set, 2 characters). `story.ts` (shots, word times, staging, camera keys, kicks, lens), `sets.ts` (places), `scenes.ts` (who does what per shot), `roles.ts` (outfits and the story's own drawings), `sheet.ts` (the drawings to check on the drawing sheet), `talk.ts` (the mouth tracks of the character lines: written by voice/make_voice.py, never by hand). The engine reads only these exports: `story.ts` FPS, TOTAL, FLASH_AT, SHOTS, layersAt, camAt, dofAt (plus CAMS and KICKS for QA); `sets.ts` buildSets, SHADOW_MIN; `scenes.ts` stage.
- `templates/audio/`: engine `dsp.py`, `instruments.py`, `sampled.py` (the instruments), `grooves.py` (one-bar accompaniments in many styles + rooms), `band.py` (score helpers), `sfx_gen.py` (general foley generators), `foley.py` (SFX helpers), `mixdown.py`; story `score.py`, `fx.py` (examples to replace).
- `templates/project/`: package.json, tsconfig, Root.tsx, `short.json` (slug, composition, title, output file: every script reads it) and `build.sh` (voice → mix → 2K render → mux → QA in one command).
- `templates/scripts/`: `stills.mjs`, `shots.mjs` (shots.json for QA, read from story.ts), `short_qa.py`, `sheet.py`, `sbs_sheet.py`.
- `examples/cake/`: the full story files of Let Them Eat Brioche on this engine (story, sets with palaces / a Paris street / a fortress / a wheat field, scenes with crowds and marches, roles, score, fx, voice lines, SCRIPT.md). Borrow from it.
- `examples/bridge/`: the bridge short's original source (before the engine split), its script, its own sounds (`audio/sfx_bridge.py`), cast (`toon.ts`) and town (`build.ts buildTown`); reference only.
- **Examples are code to borrow, not a shape to copy.** The bridge and cake stories, scripts and scores are one way to do it: a new short picks its own story devices and its own music (steps 2 and 8), different from the last shorts (`learnings/shorts.md`).
- **An improvement made while working on a short (a new hat, light, builder, effect card, a bug fix) goes back into `templates/engine/` (or `templates/audio/` for band.py / foley.py), so the next short starts with it.** Story-specific code stays in the short.

The style reference is a channel studied privately (`references/`: STYLE_BIBLE.md, reports/*.md, frames/).
- Those videos are private study material. Never upload, publish or send them.
- Never copy their scripts, characters or shots. Story, characters and voice are always OUR OWN.
- Never say the channel's name in a voice-over or description.

User rules that apply:
- No length limit: a good, quick-paced, entertaining story decides the length.
- No captions or labels in the video.
- English only.
- Voice: the narrator keeps one steady tone.
- **Every short includes at least one snide remark**: a character line in the character's own, different voice (usually a side character's snide aside), with a moving mouth (step 2 "Character lines", step 3, step 6 "Talking mouths"). A script without one is not ready to show the user.
- Jokes are researched real facts.
- Standard mix: music +3 dB, SFX -6 dB. Voice: light compression only (no EQ, no pitch change).
- Final export 2K vertical: 1440x2560, `--scale 1.3333`.
- Opus max verifies every check.
- Save after every step.
- "Just do it" once the script is approved.

## Across machines: learnings, style lock, sync
The user makes shorts on more than one machine. Everything that should carry over lives in this skill's git repo, so it travels both ways: the engine and templates, `learnings/`, and `style-lock/`. Local memory on a machine is only for facts about that machine.
- **Learnings** (`learnings/*.md`, see its README): read them all before starting a short. The moment something is learned (a framing trap, a voice speed, a user preference), add it as one line at the end of the right file, tagged with the date and the short, written so it holds on any machine. Never edit or reorder old lines (two machines' additions merge by themselves).
- **The look and the sound must never change by accident.** `sh bin/style_check.sh` rebuilds the cake example from the templates and compares 12 frames and the score / effects fingerprints with `style-lock/`. It must pass on a new machine, after every pull that touched the engine, and before committing any change to `templates/engine/`, `templates/audio/` or the package lock. A change that moves the look or the sound needs the user's explicit OK; then `sh bin/style_check.sh --update` re-records the references in the same commit.
- **The style check only tests the cake example**, so a change to the starter's own files (`templates/story/`, `templates/audio/score.py`, `templates/audio/fx.py`) and the templates' TypeScript never runs through it. Before committing template edits, also build a throwaway project in a scratch dir (`sh bin/new_short.sh <dir> <slug> <Comp> "<Title>"`, hard-linking node_modules from an existing project), run `npx tsc --noEmit -p .` there, and render its starter audio (`scripts/py audio/mixdown.py`).
- Iterate on the Python audio helpers in a **scratch copy of `templates/audio/`**, never in the tree: run them from there with the machine config's `PY` and `LEMO_OPUSCAR_HOME` exported, and with `PYTHONDONTWRITEBYTECODE=1` — a bare interpreter run inside the skill drops `__pycache__` dirs into the repo.
- **Pinned packages**: projects install exactly `templates/project/package-lock.json` (`npm ci`, or a hard link from a project that matches it, checked by `bin/lockcheck.mjs`). Never `npm install` or upgrade a package inside a short; an upgrade is an engine change (style check, user OK).
- **Sync**: `sh bin/sync.sh pull` before a short (prints the new learnings; runs the style check when needed), commit the learnings and engine improvements as you go, and `sh bin/sync.sh push` when the user agrees to push (it runs the style check first when the engine changed).
- **A new machine**: clone the skill, the user installs the Lemo-Opuscar library, then `sh bin/machine.sh` (config + checks) and `sh bin/style_check.sh` (proves this machine makes the same output).

## Machine setup (once per machine)
Nothing in this skill names a path, GPU or operating system: each machine keeps its own settings in a config file outside the skill, `~/.config/cartoon-3d-shorts/machine.env` (or `$CARTOON_SHORTS_ENV`).
- Run `sh bin/machine.sh` before the first short on a machine, and whenever something machine-related fails. The config is written with detected values the first time any script needs it; machine.sh then checks node, npx, ffmpeg, the Python and its packages, the voice model, the sample packs, the speech-check model and the temp drive. Every `FIX` line says what to do. After the first project exists, `sh bin/machine.sh --test <project>` renders one still with the configured GL backend and fails on a flat frame.
- The keys: `LEMO_OPUSCAR_HOME`, `PY` (Python with numpy, scipy, PIL, kokoro-onnx, faster-whisper), `GL` (Chromium GL backend), `WORKERS`, `REMOTION_TMP` (empty = inside the project), `WHISPER_MODEL`, `LEMO_FETCH`, `NODE_MODULES_FROM`. Change a value by editing the file; a variable set in the environment wins for one command (`GL=swangle node scripts/stills.mjs ...`).
- The project scripts read it themselves: `build.sh`, `scripts/stills.mjs`, `bin/new_short.sh`. **Run every Python helper through `scripts/py`** (`scripts/py audio/mixdown.py`): it uses the configured Python and settings, so never type an interpreter path.

## Sound tools (voice check and sampled band)
The voice and the band use the [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) library's tools: Kokoro text-to-speech, a speech check, and a sampler of real instruments (`LEMO_OPUSCAR_HOME` in the machine config).
- `bin/machine.sh` reports whether the voice tier and the `vsco2ce` and `vcsl` sample packs are installed.
- Missing pieces, from the library root: `sh plugin/skills/lemo-opuscar/scripts/setup.sh deps voice` (about 0.55 GB) and `sh tools/fetch.sh instruments vsco2ce` / `vcsl` (395 MB / 271 MB). Ask the user before any download.
- Nothing downloads by itself from the skill's scripts. Calling the sampler directly with an instrument from another pack does start a download of that pack: the machine config sets `LEMO_FETCH=0`; keep it when exploring instruments.
- Without the library: the band falls back to the synthesized `instruments.py` (it says so once), and the voice has to be recorded or generated another way, with `words.json` as `[{w, s, e}]` in seconds.

## Pipeline
0. **Project.** `sh bin/sync.sh pull`, read `learnings/`, then `sh bin/new_short.sh <project-dir> <slug> <CompName> "<Title>"` (see Skill layout; node_modules come from the lock). Write the story into its files; the engine folder only changes to port an improvement back to the skill.
1. **Topic and facts.** Pick one surprising true story with a visible cause and effect. An everyday analogy is one way to explain it, not a requirement.
   - Write the facts with their source at the top of `SCRIPT.md`.
2. **Script** (~3.7 words/s) **and music brief.** **No length limit: storytelling comes first.** The story must be quick-paced and entertaining; if it is, the length does not matter. Cut any line that slows it down or only fills time, and never pad or squeeze a story to hit a target length.
   - **Read `learnings/shorts.md` first** (one line per finished short: its devices and its music). The new short uses a different hook, turn and ending device from the last 3, and a different groove + lead instruments + room from the last 2-3. Write the choices into `SCRIPT.md` (the template has the slots) and get them approved with the script.
   - **Shape** (only the shape is fixed; it is the reference channel's, measured on 20 videos in `references/STYLE_BIBLE.md`): hook in sentence 1 with no setup → setting in 1-2 lines → rising action → the break / turn → why it happened (optional) → consequence → a short ironic payoff that ends the video on its last word. Pick a device for each from the menus, or invent one; the story decides, not the last short.
   - **Narration mode** (pick per story): story mode (third person, present tense, a named everyman or the real person) · second person ("Imagine you're a Roman guard ...": good for science, "what would happen if", or putting the viewer in the shoes of someone) · a mix (story, then "Now imagine you're ..." for the explanation).
   - **Voices inside the narration:** the reference drops short in-character lines into the escalation ("The officers laugh: 'A bird?'"). The narrator says them, in one steady tone; the picture shows who says it (a speech bubble or the speaker's close-up). Use them when a reaction is funnier quoted than described.
   - **Character lines: REQUIRED, at least one snide remark per short.** Write it into the first script draft (never "add it later"), and point it out when presenting the script for approval. a character speaks for itself, in its own voice (lines.json `speaker`, step 3), different from the narrator's. Usually a **side character** (a bystander, a rival, the animal, the assistant), rarely the hero, with a **snide, deadpan or smug aside** that reacts to the beat just told: "Oh good. A box.", "Told you.", "Worth it." Rules:
     - Short: 2-8 words, one sentence. It comments; it never carries a fact the story needs (the narrator tells the story).
     - It lands right after the beat it mocks: the narrator stops, a short pause (the stitch adds it), the comeback, straight back to the narrator. Best spots: after the turn, after the consequence, or as the ending's button line.
     - One or two per short. More turns the short into a sketch and slows it down.
     - Real-history shorts: the aside is the character's attitude, not a made-up quote, unless the quote is real (and then it is in the facts list).
     - Write it in the script table with the speaker (`[baker] "Told you."`) and its mood, so it is approved with the script.
     - The shot: the speaker is on screen for the whole line, face big enough to see the mouth (a medium shot or closer; the face at least ~1/8 of the frame width), and the line never crosses a cut. Cut to the speaker 2-6 frames before the line, give it a snide expression (`snide`, `smile`, `stern`), and cut or glide away after it.
   - **Mystery beat:** about one per video, a question that makes the viewer lean in ("So why did the bridge fall, and not the one next to it?", "Wait, how many prisoners?"). Put it where the story could lose the viewer, usually just before the explanation.
   - **Pivot:** the reference turns to the explanation with "You see," in most videos; fine to use, also fine to vary ("Here's the thing.", "The problem?", straight into it).
   - **Hook menu:** the absurd fact in one line (bridge) · a question the viewer can't answer · a mystery person or object, named only at the reveal (cake) · start at the disaster, then "how did we get here" · a number that sounds wrong · a quote, then who said it · a deadpan claim + a two-word contradiction ("The birds won.").
   - **Turn menu:** escalation in 3-4 growing beats · a "Luckily ... / Unluckily ..." double line (used in bridge, cake AND emu: rest it) · a rule of three where the third breaks · a plan vs. what happened · a countdown or a count-up · a reversal (the hunter becomes the hunted) · the wrong person gets the blame · a cutaway to what someone else was doing at that moment.
   - **Explainer menu (optional):** an everyday analogy (bridge: a kid on a swing; emu: spilled marbles) · a quick diagram-style beat · a "for scale" comparison · a myth-buster line (cake) · none: let the events explain.
   - **Ending menu:** a callback twist (used in all three so far: rest it) · the consequence still felt today · a deadpan button line · a reveal of who it was · a "meanwhile" tag · a question back to the viewer · an absurd epilogue fact.
   - Never describe on screen what the viewer already sees.
   - **Music brief** (in SCRIPT.md, approved with the script). **The music serves the story first; being different from the last shorts comes second** (if the best fit repeats a groove, change the lead instruments, key, tempo or room instead).
     - **Home sound:** the genre / feel that fits the setting (place, era, culture), its main groove, lead instruments and room. This is what ties the film together.
     - **Mood map:** a story's mood changes, so the music does too. Give every script beat a mood (the Mood column in SCRIPT.md: comic, tense, sad, triumphant, sneaky, grand, warm, eerie ...), then group the beats into music sections. One short can be cheerful, then tense, then sad, then triumphant: each section gets the colour of its mood (the mood guide in step 8) while keeping the home sound's instruments and theme where it can, so it stays one score.
     - **Turns:** for every point where the mood changes, say how the music gets there (the turn tools in step 8), and land it on the word or the cut that causes the change.
     - **Theme:** the one tune that comes back, and how it changes with the mood (major when happy, minor and slower when sad, full and loud at the triumph).
     - Plus the stings on gag words (which instrument; not always brass). March only when the story really marches: it was the default for the first three shorts and they sound alike because of it.
3. **Voice** (`voice/make_voice.py` in the project, from `templates/voice/`).
   - Write the script as `voice/lines.json`, one entry per line (`lines_example.json` shows the format). `say` holds the spoken spelling when it differs from the script (years and numbers in words, a name respelled).
   - **Character lines:** add `"speaker": "<key>"` (the same key scenes.ts uses, e.g. `"friend"`) and a `"voice"` that sounds clearly unlike the narrator (`am_michael`): another accent, pitch or sex (`bm_george`, `bm_lewis`, `bm_fable`, `bf_emma`, `af_bella`, `af_nicole`, `am_puck`). Pick it for the character (a pompous official: `bm_george`; a dry bystander: `bf_emma`) and keep the same voice on all its lines; every speaker gets its own. Without `voice` it gets `CHAR_VOICE`. A snide line can run slower than the narration (`"speed": 1.0-1.1`) so the attitude lands. The script refuses a speaker with the narrator's voice.
   - **Stitching** (automatic, so a character line sits in the narration without a bump): every character take is level-matched to the narrator's median line, every take gets 5 ms fades (no click at a join), and a change of speaker gets a `TURN_GAP` pause (0.24 s: the beat before the comeback and the breath after it) unless the line sets its own `gap`. The run prints each character line's level shift: more than ±6 dB means the take is odd (shouted, whispered): listen, or try another speed. `gain` (dB) on a line nudges it after the match; use it only when the user hears a jump.
   - The music ducks under the character line exactly like under the narration (mixdown reads every word in words.json), so nothing changes in `mixdown.py`. Leave the score room around it too: no sting or groove hit on the comeback itself; a sting goes right AFTER it, on the button.
   - Run `scripts/py voice/make_voice.py`. It generates one take per line (Kokoro, offline), then transcribes every take and compares it with the script.
   - A line marked `DIFF` stops the run and nothing is assembled. Listen to `voice/raw/<id>.wav` first: the checker mishears too (on the bridge script it heard "four across" as "for a cross"). A real slip: fix the line with `say`, a comma or another `speed`. A good take: put what the checker hears in `asr`, then run with `--keep`. Run again until every line passes.
   - You cannot listen. Ask the user to judge each `DIFF` take, or, if the machine config has `WHISPER_MODEL=base.en`, check again with `WHISPER_MODEL=small.en scripts/py voice/make_voice.py` (a 480 MB download unless `bin/machine.sh` reports it cached: ask first) and use `asr` only for a line the larger model hears as written.
   - Output: `voice.wav` (48 kHz mono, unprocessed), `words.json` (`[{w, s, e, line, speaker?}]`, seconds) and the story's `talk.ts` (the mouth tracks of the character lines, step 6 "Talking mouths"). talk.ts is rewritten on every run: never edit it by hand. `--recorded` writes no mouth tracks (it does not know who says what): generate the character lines with Kokoro. It also prints the pace and the total of silences: the style wants 3.5-4.1 words per second and almost no pauses. The default `SPEED` 1.2 gives about 3.3; a faster voice swallows more consonants, so raise it only with the user listening.
   - Own recording instead: `scripts/py voice/make_voice.py --recorded take.wav` writes the same two files and lists where the take differs from the script.
   - Hand-fix the word timings. Everything is timed to words.json.
   - **Ask the user to listen to the character line in context** (`voice.wav` around it), not alone: does the voice fit the character, is the join smooth (same loudness, no click, a natural beat before and after)? You cannot hear it, so this is the user's call; adjust `voice`, `speed`, `gap` or `gain` and run again (`--keep` when only `gap` / `gain` changed: the takes stay).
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
   - `sets.ts` (story): one THREE.Group per place, built with the engine builders; `SHADOW_MIN` per big set. **The setting decides the set**: research what the real place looked like (era, climate, building style, ground, plants) and build that, instead of reusing the green European town of the first shorts.
   - `lights.ts`: LIGHTS plus the LOOK sky/river/cloud palette per light.
   - `shade.ts`: two-tone shading and `untone()`.
   - `build.ts`: Batch / quad / boxGeo / lam, the European gabled `house` (towns like 1831 England or Paris), the general set kit (`box`, `ground`, `flat`, `front`, `hill`, `fence`, `windpump`, `waterTank`, `shed`, `flatHouse` for flat-roofed plaster or mud-brick houses with arches and roof beams, `hut` for round thatched huts), Kenney CC0 kit props (trees, lanterns, stalls ...), and sight-line culling (`setSight`). A building style the kit lacks (a pagoda, a log cabin, an igloo) is built in the story's sets.ts from these pieces; if it is reusable, port it back.
   - `paint.ts` grounds: `grassHD`, `cobbleHD`, `stoneHD` (towns), `dryGrassHD` (paddock, savanna), `cropHD` (fields), `dirtHD` (roads, yards, any soil colour), `sandHD` (desert, beach); water textures for rivers, harbours, seas.
   - `paint.ts`: HD Canvas2D painted textures with seams painted in as dark tints.
   - `world.ts`: sky shader, fog = horizon colour, per-frame posing, sun frozen per shot and camera-relative.
   - **Set check before any character is staged.** Once the shot plan and the sets exist, render the planned frames with the stage empty (`node scripts/stills.mjs out/<slug>/set_ <frames> 0.5`), tile them into a contact sheet, and read it with vision crops, row by row. Look for: a foreground prop filling a frame edge at a medium shot, the camera inside or right against geometry, flat un-painted panels, stray seam lines, a subject's spot hidden by scenery. Fix the staging by moving the subject, not by pushing the camera into scenery — and a subject's spot is named in several places (its position constant, the camera path's end, the focus target): move them all together, or the camera glides to where the subject used to be. Keep a frame-edge occluder only when it is there to frame the shot.
6. **Characters** (story: `roles.ts`, `scenes.ts`; engine: `toon.ts`, `stage.ts`, `fxcards.ts`, `cardshade.ts`).
   - `toon.ts`: the Canvas2D `Pen` drawing API, 600x1000 design canvas, soles at y = 975, bean heads, stick limbs, plum variable-width outline, face library, hats, held props.
   - `stage.ts`: the canvas pool, camera-facing billboards, `person()` / `prop()` / `card()`, blinks, walk phases, ground shadows. All billboards go on the `NOINK` layer.
   - `scenes.ts` (story): `stage(id, t, cam)` returns who and what is on screen per shot; `roles.ts` (story): outfits and story drawings.
   - **The cast comes from the story**: its people (era, place, job, clothes from research) and its animals. The engine has no default cast; the bridge's riflemen live in `examples/bridge/toon.ts`.
   - `animals.ts`: animals built like the people (bean bodies, big heads, the people's eyes, brows and expressions through `critterFace`, chunky tapered limbs, one plum outline). `bird` (presets EMU, OSTRICH, GOOSE, HEN, HERON: long or short legs and neck, crest, webbed feet, flapping wing, head turned to the lens) and `beast` (DOG, HORSE, COW, CAMEL, SHEEP, PIG, CAT, LION: body size, legs, neck, snout, ears, tail, mane, horns, hump, udder, spots, stripes, wool, grazing), both walking / running by `phase` / `run`, any `expr` the people have. Each preset passed the drawing quality loop (recognised unlabelled, from its silhouette and at wide-shot size; 8-9 / 10 against the reference person). `animal(out, key, "bird" | "beast", opts, x, y, z, metres, dir)` puts one on the stage. Tune a preset (`{ ...DOG, body: "#3a3236" }`) for a new breed; a creature far from both (a fish, an elephant, a dragon) is drawn in roles.ts with the Pen API and, if reusable, ported back.
   - `cardshade.ts`: cards lit by the scene light, no emissive.
   - **Talking mouths** (`engine/talk.ts`, the story's `talk.ts` from step 3): a character line's mouth flaps with its own voice. make_voice.py turns the take's loudness into one mouth level per frame (0 shut, 1 small oval, 2 open "D" with teeth, 3 wide with tongue), 1 frame ahead of the sound, without one-frame flicker, shut at both ends. In scenes.ts pass it to the speaker's card: `person(out, cam, who, x, 0, z, { expr: "snide", talk: talkAt(TALK, "friend", t), ... })`. `talkAt` is undefined outside the speaker's lines, so the expression's own mouth comes back by itself; `linesOf(TALK, speaker)` gives the lines' [start, end] in seconds for cuts, expression swaps and camera holds. `talk` works on front (`bodyFront`) and side (`bodySide`) people and on `beast` / `bird` animals (the beak opens). A smirking expression talks out of the side of its mouth; an open-mouthed one (grin, laugh) closes to its shut form between syllables.
   - Never hand-animate a mouth that talks, and never open a mouth on a narrator line: only the speaker of a character line talks. Listeners react (a blink on the line's start, a look toward the speaker).
   - Check it like any drawing: put the speaker at mouth levels 0-3 on the sheet (`bodyFront(p, outfit, { expr: "snide", talk: 2 })`), then render 4-6 frames across the line at final framing: the mouth must read at that size, and the levels must change over the line (the make_voice report says how much of the line the mouth is open: under ~40 % or over ~85 % means the track or the take is off).
   - **Every new drawing goes through the drawing quality loop below** before it is used in a shot: a new character, animal, prop, pose or camera angle (a side or back view of a character that so far only existed from the front counts as new). The `animals.ts` presets are starting points and go through it too.

### Drawing quality loop
The bar is "does this look good in a polished cartoon short, next to our people?", never "the code runs" and never "the first shorts did it this way". Be your own demanding art director.
1. **Research the subject.** Look at real photos (web search) and write down the 2-4 features that make it that thing (a camel: the hump, the long curved neck, knobbly knees, droopy lips). The drawing exaggerates those and simplifies everything else.
2. **Design in the house style**, built like the people: blob / bean shapes, a big head that carries the expression, the people's ink-dot eyes and brows (`critterFace` in toon.ts), one plum outline, two-tone shading (`gradFill` + `inkRing`), chunky tapered limbs with rounded ends, no anatomy detail lines. Start from the nearest existing drawing (an `animals.ts` preset, a person outfit or pose) and extend it; never invent a second style.
3. **Put it on the drawing sheet.** Add every pose, angle and direction (mirrored too) the story needs to `src/videos/<slug>/sheet.ts`, then `COMP=Sheet node scripts/stills.mjs out/sheet_ 0 1`. The sheet shows each drawing next to a reference person, as a silhouette, and at wide-shot size.
4. **Critique it cold.** Give the sheet to `vision_analyze` (or a fresh Opus max verifier) **without saying what the drawings are**: first ask what each one reads as, then rate it against the checklist. Use crops (`region`) to look closely. Generic art-school notes ("no ribcage", "no muscle definition") don't apply to this flat style: judge against the reference person, not against realism.
   - It reads as the right thing at a glance, unlabelled, and from its silhouette alone.
   - It still reads at wide-shot size.
   - It matches the reference person: line weight, shading, face style, amount of detail. It must not look drawn by another artist.
   - Construction: nothing detached or floating, no seams or outlines crossing what should be one shape, legs carry the body's weight, feet on the ground line, nothing clipped by the canvas.
   - Appeal: a simple, clear silhouette, a head big enough to read the expression, a deadpan face with charm (not vacant).
   - Every pose, angle and direction the story uses.
   Score each drawing 1-10; anything under 8 gets a concrete fix list (what shape, where, how).
5. **Fix and repeat.** Fix the worst problem first, re-render, critique again. Stop when every drawing scores 8+ on every point, or when two rounds bring no improvement: then show the user the sheet (MEDIA path) and ask.
6. **Check it in the shot.** Render the real frames (`node scripts/stills.mjs`) at the final framing: light, scale, overlaps and the crop can break a drawing that passed on the sheet. Fix it there too. A drawing missing from a frame is almost always outside the narrow 9:16 view (visible half-width = distance x tan(fov/2) x 0.5625, about 1 m at 5 m), not an engine fault.
7. **Keep it.** A reusable drawing (an animal, a hat, a pose, a prop) goes back into the engine (`animals.ts`, `toon.ts`, `fxcards.ts`), and what made it work goes into `learnings/picture.md`.

7. **Post** (`engine/Short.tsx` + `ink.ts` + `lensblur.ts` + `grade.ts`).
   - Composer order: ink → lens pre → lens main → bloom → NEUTRAL tone map → grade (MSAA 4).
   - Every pixel parameter scales with output height / 1920.
8. **Sound** (`audio/`: write the story's `score.py` and `fx.py`; the rest is engine). Run `scripts/py audio/mixdown.py`.
   - `fx.py`: synthesized SFX on picture frames and words, with the `foley.py` helpers (beds, crowds, poofs, steps, camera whooshes ...) and the general generators in `sfx_gen.py` (creaks, clinks, rattles, whooshes, cracks, splashes, water, voices, nature). A sound only this story needs is written in its own `fx.py` (or a module next to it); `examples/bridge/audio/sfx_bridge.py` shows how, on the same primitives.
   - `score.py`: an original score written from the **music brief** (step 2), ducked under the voice. Both call `start(seconds, seed)` first.
   - **Grooves** (`grooves.py`): one-bar accompaniments, looped over a chord progression with `comp(b, name, t0, q, ["G", "Em", "C", "D7"], until=...)`: march (2/4 band), waltz (harp / pizz / strings), minuet (harpsichord), reel (fiddle-band drive, frame drum), bush (2/4 boom-chick, tambourine, woodblock), swing (walking bass, ride, piano), habanera / tango, shanty (6/8 stomp + claps), caravan (maqsum frame drum + drone), lullaby (harp), ragtime (stride piano), tiptoe (2/4 sneaky pizzicato: bass on 1, its fifth on 2, violin-pizz chord dabs, claves). `GROOVES` lists each one's bar length, tempo range and a fitting lead. `room(name)` gives the reverb (hall, tavern, church, outdoor, studio): pick it per story too. A new groove for a new story goes into `grooves.py`. Before using a new groove or instrument, level-check it against the others (per-track integrated loudness): soft, slow-speaking takes can sit 10+ dB off the rest, and each story's mixdown target hides the offset. You cannot listen: to let the user judge grooves or instruments, hand them ONE demo file — every take loudnormed to a common level (~-18 LUFS), about a second of pad between takes, concatenated to mp3.
   - **Mood guide** (how to colour a section; mix with the home sound, not instead of it):
     | Mood | Tempo / key | Sound | Grooves / tools |
     |---|---|---|---|
     | comic, playful | bouncy, medium-fast, major | plucked and short notes, high woodwinds, xylophone / marimba, woodblock | waltz, ragtime, bush, reel; stings on gags |
     | happy, warm | medium, major | harp, strings, clarinet, glock, a full tune | waltz, lullaby, minuet, reel |
     | tense, building | slow then faster, minor, a held low note | low strings or tremolo violins, timpani / frame drum pulse, snare roll, rising notes | drone under a pulse; take the groove away, keep the beat |
     | sad, loss | slow, minor | one solo voice (violin, clarinet, oboe) over soft harp or held strings, lots of space | lullaby in minor; the theme slower and minor |
     | sneaky, sly | light, minor, staccato | pizzicato, bassoon, muted trumpet, claves | habanera, tiptoe pizzicato |
     | triumphant, grand | strong, major, louder | brass chords, timpani, cymbals, the theme in full | the home groove with everything in; march only if it fits |
     | eerie, mystery | slow, unclear key | bowed vibes, harp harmonics, tremolo strings, gong | no groove, held notes |
     | chaotic, panic | fast, clashing | everything short and loud, falling brass, rolls | a groove at double speed, then a stop |
   - **Turn tools** (moving between moods): a hard stop on the word (silence is strong); a falling note (`brass(..., fall=-7)`, a falling pizzicato run); a cymbal or timpani swell into the new section; a sting that cuts the old groove; the same theme in the new mood (major to minor, slower, another instrument); dropping layers one by one (sadness) or adding them (triumph). Change mood on the beat the script changes mood, never halfway through a line.
   - **The instruments are real recordings.** The score imports `sampled.py`. The march band (same calls as `instruments.py`): tuba, horns, trombone and trumpet stabs, flute (the fife line), glockenspiel, vibraphone, snare, clash cymbals, timpani, triangle, pizzicato strings. The rest of the installed packs: `bowed` (violin as a fiddle, violins, violas, cellos, contrabass, spiccato), `wind` (clarinet, oboe, bassoon, flute, recorder, ocarina, tenor sax, harmonica, muted trumpet, soft organ), `struck` (harp, harpsichord, upright piano, strumstick, marimba, xylophone, mbira, tubular bells, pizzicato strings), `perc` (woodblock, claves, cowbell, tambourine, shaker, sleigh bells, cajon, conga, claps, hi-hat, toms, bass drum, suspended cymbal, log drum, frame drum), and `strum` / `modelled` (banjo, steel and nylon guitar: the library's modelled strings, which need numba; without it they fall back to the sampled strumstick and say so). The whistlers, music box, pad and brushes stay synthesized. Use `notes(b, I.bowed, seq, t, q, vel, gain, pan, rev, kind="violin")` for a held tune.
   - Write velocities and beat times as before: `sampled.py` scales every note to the score's dynamics and starts slow-speaking notes early so they land on the beat (`Band.add` reads the note's `.lead`).
   - Held horn and stab notes switch to sustained takes by themselves, `brass(..., fall=-7)` drops the pitch (a band falling off a cliff, a sad trombone), and `hand_drum(low, vel)` is a frame drum for caravan or folk grooves.
   - A score that sets a gain per note instead of measuring each track (unlike `music.py`) sets `sampled.MATCH_SYNTH = True`: every note then keeps the level `instruments.py` would have given it, so the hand-set balance holds.
   - New instrument for a new story: look it up in `core/audio/INSTRUMENTS.md` of the library; if it is in `vsco2ce` / `vcsl`, add its name to the matching family tuple in `sampled.py` (BOWED, WINDS, STRUCK, PERC). Any other pack is a download: ask the user first.
   - The voice gets a light compressor in `mixdown.py` (`compress` in dsp.py) and nothing else. Generated speech has tall peaks, and without it quiet word endings sink under the band.
   - Output: mix.wav (48 kHz, exact length), stems and cues.md. cues.md lists the recordings' credit lines: copy any CC BY line into the video description (the two default packs are CC0, so none is required).
   - Lock the picture's time constants before the sound is made. Any later timing change means re-running the sound — and because fx.py's cut / fade / glide frame lists are hand-copied from story.ts, re-copy the lists too: nothing errors when they drift, the whooshes just land on the wrong frames.
   - `BAND=synth scripts/py audio/mixdown.py` renders the old all-synthesized band for comparison (delete `audio/_cache/` between the two).
9. **Look checks.** Run `node scripts/stills.mjs out/<slug>/x_ 100,400 0.5`.
   - A character line: render every 2nd frame across it at final size (`node scripts/stills.mjs out/<slug>/talk_ <f0>,<f0+2>,... 1.3333`, f0 from the talk.ts track: at the 0.5 draft size a medium-shot mouth is ~10 px and levels 2 and 3 look alike), crop the speaker's face and look at the strip: the speaker in frame the whole time, the mouth readable, opening and closing with the syllables, shut before and after. In the final mp4, check that the cut onto the speaker comes before the first word.
   - Set `ENTRY=src/sandboxes/<n>/index.tsx` to render a sandbox copy.
   - Make side-by-sides against reference frames with `scripts/py scripts/sbs_sheet.py out.jpg --ours ... --ref ...`.
   - Send them to an Opus max verifier: 1-3 images, a ≤200-word verdict.
10. **Final render.** `sh build.sh` (voice if missing → `audio/mixdown.py` → 2K render → mux → `scripts/shots.mjs` → QA). `SCALE=0.5 sh build.sh` for a quick draft.
    - Render: `npx remotion render src/index.ts <Comp> out/<slug>/video.mp4 --codec h264 --crf 16 --scale 1.3333` plus the machine's `--gl` and `--concurrency` (build.sh adds them).
    - Mux with `-map 0:v:0 -map 1:a:0` (Remotion writes a silent audio track).
    - QA: `scripts/py scripts/short_qa.py final.mp4 out/<slug>/qa out/<slug>/shots.json` checks every frame for black, white, frozen and pop frames, plus loudness and sheets. `node scripts/shots.mjs` writes shots.json from story.ts (shots, crossfades, flash, planned cuts and kicks).
    - Fix anything it finds, then run a deep Opus audit.
    - Before delivering, confirm the snide remark is in: lines.json has a `speaker` line, talk.ts has its track, and in the final mp4 the speaker is on screen with the mouth moving for the whole line.
11. **Deliver.** Give the user the final mp4 (its full path, or a file-sending tool if the harness has one). Add the short's line to `learnings/shorts.md` (devices, grooves, lead instruments, room), make sure every learning of this short is in `learnings/`, port reusable engine improvements to `templates/` (style check), commit, and offer `sh bin/sync.sh push`.

## Final look values (the style; first fitted on the bridge short over 4 verifier rounds; all in `templates/engine/`)
Every new short gets them through its copy of `templates/engine/`: the look lives in these values, the story lives in
story.ts / sets.ts / scenes.ts / roles.ts. The targets are reference measurements; the numbers were tuned on bridge renders
but belong to the style, not to a river or a town (lights.ts says which presets are measured and which story-made). Opus max scores at the end: colour day 7, golden 5-6,
lighting 5-6, ink 6, textures 5-6, characters 7, depth 6-7, composition 6-7 (from 5/3/4/5/4/7/4/6 at the start).
- **Light presets** (`lights.ts`, sun camera-relative and frozen per shot):
  - day: az 75 / el 48, lit [1.58,1.5,1.33], shade [.30,.29,.36], lift [.05,.06,.11] (cool tint ONLY in shade), sky
    top #3e7fd2 → horizon #b8d0ec, fog = horizon, 25→300 m, uSat 1.08, ~15 % blue haze past 60 m.
  - golden: az 6 / el 7 (backlit low sun), key toward #FFB36B ×1.5, violet-blue shade (facade ≈ #444380), sky
    #ffc47c → #8a6f8a, peach fog only past 50 m, sun disc #ffcf9e + bloom, contact blobs + real card shadows.
- **Albedos** (`paint.ts`/`build.ts`), the colour rule for any setting: muted, not candy (saturation about −35 % from
  "storybook"); warm grey/beige stone; wood C* ~51-58 with near-black seams; metal dark and desaturated. Never lemon,
  never lavender lit faces. (The European `house` example: muted brick / cream / ochre / terracotta with plinth, cornice,
  sills, hoods, door step, chimney + pot, heights 7 / 8.4 / 9.8 m.) A desert, a jungle or a snowfield keeps the same
  muted, warm-lit rule in its own palette.
- **Ink** (`ink.ts`): #030303, 5.1 px near (6 m) → 3.3 px far (90 m) at 1080x1920, creases ×0.8 from 35°, depth
  jumps from 1 %, fog tint 0.3 only far; character cards on layer `NOINK` (they carry their own plum ink).
- **Lens** (`lensblur.ts` + `dofAt` in story.ts): cInf px at 1080: big hook close-ups 15-16, close-ups 12-14, MS 10-12,
  medium-wide group shots 7, slow golden-hour moves 5, wides/aerials 0 (measured on the bridge's shots, used by shot type). Focus on the eyes of the front row.
- **Post** (`Short.tsx`): ink → lens pre → lens main → bloom (thr 1.0, int .5, 6 levels, radius .6) → NEUTRAL tone
  map → grade; MSAA 4. Film grain exists but is OFF (reference measures no grain; it quadruples the file size).
- **Characters** (`toon.ts`/`stage.ts`/`cardshade.ts`): bean heads h/w .94, plum ink #241726, eyes .26 W apart, no blush,
  15 expressions (incl. `snide`) and 4 talking mouth levels; adults 3.5 head-heights; walk bob 5 %, lean 1-7°, planted 0.8 m stride; blinks 0.5-2.3 s; tight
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
