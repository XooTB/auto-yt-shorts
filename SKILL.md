---
name: auto-yt-shorts
description: Autonomous YouTube Shorts agent. With no human input it picks a topic in the channel's niche (The Hidden Science of Everyday Life), researches it, writes and checks the script, builds the short, renders the final, uploads it to the channel and schedules it to go public (one short every other day). Make a quick-paced, entertaining vertical cartoon story short (no fixed length) in the "2D characters in a colourful 3D world" style (flat bean-head cartoon cards with ink outlines, painted 3D town/world with black ink lines, saturated sky, depth-of-field backgrounds, gliding cameras, voice narration, synthesized SFX + an original sampled score whose groove fits each story), rendered with three.js inside Remotion. Proven on "The Bridge That Fell for a Song" (2026-10-31). Use when asked to "make the next short", "run the channel", "use the auto-yt-shorts skill", or by a scheduled task that makes and uploads a short on its own.
---

# Autonomous cartoon 3D short (three.js + Remotion)

**This skill runs on its own, start to finish, with nobody to ask.** It picks the topic, writes the script, builds,
renders and uploads. Nothing in a run waits for a person: where an older note in `references/` says "the user's OK" for
a short, the gate is the OK. (A change to the look or the sound is skill maintenance, never part of a run.) A vertical story short: flat bean-head cartoon cards in a painted 3D world, narration, captions, one snide character
line, an original score. Every short is its own Remotion project with its own copy of the engine.

**How to use this file.** It is a runbook: do the steps in order. Most steps end in a **gate**: a command that must
pass before the next step starts. The gates are the quality bar; a step is done when its gate passes, not when it
looks done. The details of every step are in `references/PIPELINE.md` (read the section of the step you are on, not
the whole file); the picture rules in full are in `references/PICTURE.md`; where files live is in `references/LAYOUT.md`.

## Never break
- **The reference channel** (`references/`: STYLE_BIBLE.md, reports, frames) is private study material: never upload,
  publish or send it, never copy its scripts, characters or shots, never say its name. Story, characters and voice
  are always our own.
- English only. No length limit: a quick, entertaining story decides it (most land at 190-240 words, ~60 s).
- Scripts follow `references/SCRIPT_GUIDE.md`. The mechanism and every claim of fact are researched and sourced; the
  story around it may be invented (never with a fake date, place or real person).
- **Every short has at least one snide character line**: the character's own voice, a moving mouth, on screen front
  or three-quarter for the whole line.
- Burned-in captions (automatic from words.ts), no other on-screen text. Narrator: one steady tone.
- Mix: music +3 dB, SFX -6 dB, voice light compression only. Final export at `finalScale` in `templates/project/short.json`: 1 = 1080x1920 (1K, the setting for now), 4/3 = 1440x2560 (2K).
- The look and the sound never change by accident: `templates/engine/` and `templates/audio/` are locked by
  `sh bin/style_check.sh`; a deliberate change needs the user's OK (`references/look.md`).
- **Nothing is uploaded until `sh deliver.sh` prints DELIVERABLE.** Never a draft, never "almost".
- **No stops.** Never ask for a topic, a choice, listening or an approval: make the call, write it down in SCRIPT.md
  with its reason, keep going. The gates are the only approval. A short never changes the look or the sound
  (`templates/engine/`, `templates/audio/`); only a person maintaining the skill does. Save after every step.
- **When a run cannot finish** (a gate still fails after the step's round cap, a fact cannot be sourced, a tool is
  missing), it never ships below the bar: write `out/<slug>/RUN_REPORT.md` (what failed, what was tried, what a person
  should do), add the lesson to `learnings/`, commit, and end the run without uploading.

## The channel niche (fixed: every short is in it)
**The Hidden Science of Everyday Life**: universal curiosity + everyday physics + invisible engineering + visual
experiments.
- Every topic is the hidden science or invisible engineering behind an ordinary, everyday thing almost anyone has
  seen or used.
- Open on a curiosity almost anyone shares.
- Show the mechanism as a visual experiment or demonstration on screen wherever the story allows (a cutaway, a
  side-by-side, a slowed-down moment).

## The gates
| Gate | Command | Blocks on |
|---|---|---|
| Script | `python3 bin/script_lint.py SCRIPT.md` | any FAIL; every WARN needs a written reason |
| Voice | `scripts/py voice/make_voice.py` | a line the speech check cannot match to the script |
| Own pass | in `sh build.sh` (`scripts/py scripts/own_pass.py`) | a rebuild while a line of the current draft has no verdict of yours in `verdict_self.json` |
| State | `node scripts/state_lint.mjs` | module-level variables in story files (they break the render, not the stills) |
| Framing | `node scripts/framing.mjs` | the cast (`CAST`) or a shot's planned `subjects`: missing, cut, too close, in big profile, under the captions, idle, front-on; character lines; landmarks in haze; shot sizes off the plan. Extras are notes only |
| Render match | in `sh build.sh` | the video not showing what fresh stills of the same frames show |
| Review | your own pass, then two fresh sub-agents, each with `references/REVIEW.md`, on the draft (step 9) and again on the final (step 10), line by line: a line whose frames, words and plan row did not change keeps its verdicts | a line where BOTH reviewers list a concrete defect (missing subject or state, no action, wrong pose, sliding wheels, unclear shot, cut face, floating, clipping, speaker, big profile, unreadable face); a defect left in your own pass; a disputed line or a note without the builder's written answer |
| Preview | `sh deliver.sh --preview` | the same, on the half-size draft: the final render never starts on a draft the reviewers have not passed |
| Deliver | `sh deliver.sh` | any of the above out of date or failing, not the full size, no audio, no character line, no learnings line |

**A gate that is wrong gets fixed, never bypassed.** A blocker that is truly on purpose is waived in story.ts
`FRAMING_OK` with its reason (the reviewer reads it). If a gate blocks something right, or misses something wrong,
write it in the run report and fix the gate in the skill (step 11), so the next short is checked properly.

## Picture rules (in full: references/PICTURE.md)
1. A shot-plan row for every line: place (near / middle / far), who is on screen facing what and doing what, what moves, the camera. No two lines in a row with the same composition.
2. What the narration says happens, happens on screen, as motion on its word. The main moment is built and checked first.
3. Every set: ground detail, near / middle / far layers, no plain surface over ~40 % of the frame, a deep blurred world behind close-ups, nobody sunk into the set, no placeholders.
4. One main prop, big and readable, wherever the story leans on it.
5. Light and crowds follow the story.
6. Every check also asks "is anything broken?", on frames at least 360 px wide. Any edit re-opens the checks of the shots it touches.
7. Characters act: everyone faces what they do (`actor()`), everyone does something on every line, everyone breathes.
8. Faces read at the size they are seen: close and group shots show faces front or three-quarter (`cheat()`), never a big profile; every head combination is checked at its largest size in the film.

## Runbook

**Every run starts here: `python3 bin/next.py`.** `NEW`: make a new short, steps 0-12. `RESUME <project>`: an earlier
run stopped midway; finish that short and do not start another. `BUSY`: another session is on it; end the run.

**Resuming.** Work in that project, never start it again from zero and never redo a step whose gate passes. Read its
SCRIPT.md, `out/<slug>/RUN_REPORT.md` if there is one, then the files of the step `next.py` names: that step is a guess
from which files exist, and the last one may be half-written. Run the gates in order from the script lint up to that step; the
first one that fails is where you go on.
- Step 0: the setup itself was cut off and nothing is written yet: rename the folder to `<project>.cut-off`, then
  `new_short.sh` again with the same folder and slug (topic from its short.json).
- Steps 9-10: an unfinished build is simply run again. Verdicts and answers in `out/<slug>/review/` stay valid for lines
  that did not change; a reviewer's half-filled verdict is given to a fresh reviewer.
- Step 11: `git status` in the skill first; the learnings of that short may be written and not committed.
- Step 12: the video may already be on YouTube. Look for its title on Studio's Content page before uploading
  (UPLOAD.md "Never upload twice"); if it is there, finish that one: set its schedule, then `schedule.py done`.

**0. Project.** The session must be open in this machine's videos folder, `SHORTS_VIDEOS` (`sh bin/machine.sh`
prints it; the upload browser's sign-in and file access belong to that folder, `references/UPLOAD.md`); not set:
`sh bin/machine.sh --videos` sets the default and the run report says where. Session open somewhere else: say so at
the start and in the run report, then go on (the upload will likely stop at a sign-in page). `sh bin/new_short.sh <project-dir> <slug> <CompName> "<Title>"`, the project folder is
`$SHORTS_VIDEOS/<slug>`; pick the slug and title after step 1 has picked the topic (it refuses
while the skill has uncommitted learnings or engine changes, or the last short's engine changes never came back to
`templates/`: finish that short's step 11 first, so every short starts from everything learned). Read
`learnings/shorts.md` (what the last shorts did: vary from them) and `learnings/workflow.md`, and the project's
`src/videos/<slug>/engine/API.md` once. Story files are written fresh (starters in `starter/`;
`new_short.sh --example` builds the starter, which passes every gate: copy its patterns).

**1. Topic, mechanism and facts: picked automatically.** Read the niche above and every
line of `learnings/shorts.md` (every topic already made). List 5-8 candidate topics inside the niche, each one real,
counter-intuitive mechanism behind an everyday thing, with a visible payoff and a curiosity almost anyone shares; drop
any already made, any in `references/reports/scripts.md`, and any whose mechanism family repeats the last 2-3 shorts.
Research the best two on the web; pick the one whose facts are sourced best and whose payoff is the most visual. Write
the candidates, the pick and the reason, then the facts with their sources, at the top of SCRIPT.md. A topic whose key
fact has no reliable source is dropped, never guessed. (PIPELINE.md step 1)

**2. Script, shot plan, music brief.** Read `references/SCRIPT_GUIDE.md` in full, then write SCRIPT.md from
`starter/SCRIPT_template.md`: the script table (beat, mood, shot size per line, with the `[speaker]` line), the shot
plan (one row per line, Picture rules 1-5, 7-8: name who is on screen, what they face, what moves on which word), the
music brief (home sound, mood map, turns, theme). (PIPELINE.md step 2) Plan only what the cards can draw: no back
views, no head looking down, no lean (script_lint warns on them).
- Gate: script_lint 0 FAIL, a reason under every WARN, the SCRIPT_GUIDE §10 checklist written out.
- Round cap: 4 lint rounds. Still failing after that: rewrite from a different archetype once; then the run report.
  When the gate passes, go straight on: nobody reads the script first.

**3. Voice.** `voice/lines.json` from the script (`say` for spoken spellings; the character line gets `speaker` and a
voice unlike the narrator's). Run `scripts/py voice/make_voice.py`. (PIPELINE.md step 3)
- Gate: it finishes with every line OK; it writes words.ts (captions, cue times) and talk.ts (mouths). Nobody listens:
  the speech check is the ear, so a line it cannot match is fixed (`say`, a comma) and run again.

**4. Timeline** (`story.ts`). (PIPELINE.md step 4)
- `SHOTS` with `size` and `subjects` (what the shot-plan row says must be seen), `CAST` (the named characters),
  `FRAMING_OK` (empty), `XFADE`, `FLASH_AT`, `CAMS` (a cut to a single gets its own `size` and `subjects`), `KICKS`, `DOF`.
- **Every time comes from the voice**: `wordTime(WORDS, word)`, `lineSpan(WORDS, id)`, `frameOf(s)`; never type a
  time in. Reactions land 0-3 frames before their word; the cut to the speaker comes 2-6 frames before the line.
- Faces stay out of the caption band (64-78 % of the height). Build the main moment's shot first.

**5. World** (`sets.ts`). Research the real place and build it with the engine kit. (PIPELINE.md step 5)
- Moving pieces move in `animate(sets, id, t)`, reached through `sets` (`group.userData`), every pose a pure function
  of (shot, t): no state outside the built objects. A big piece the story is about is a `LANDMARKS` entry (with
  `at(shotId, t)` if it moves) so the gate can see it.
- Set check: empty-set stills of the planned frames on a contact sheet, judged against Picture rule 3, one line per
  frame; "where does each big structure meet the ground?".
- Gate: `node scripts/state_lint.mjs`.

**6. Characters** (`roles.ts`, `scenes.ts`). (PIPELINE.md step 6 and its drawing quality loop)
- Stage everyone with `actor()` facing what they do; in close and group shots face `cheat(cam, x, z, target)`.
  `person()` (front-on) only for addressing the viewer. Give every staged figure a distinct key.
- New drawings go through the drawing quality loop (tiers, `node scripts/drawlab.mjs --crops`); every view of every
  named head is judged as a crop at its largest size in the film.
- Gate: `node scripts/framing.mjs` prints `framing gate ok`.

**7. Post.** Nothing to write: the engine's post chain (`references/look.md`).

**8. Sound** (`audio/score.py`, `audio/fx.py` from the music brief; `scripts/py audio/mixdown.py`). Cue frames come
from story.ts: after any timing change re-run the sound. (PIPELINE.md step 8, `references/music.md`)

**9. Draft and independent review.** The reviewers are the only eyes on the film before it goes public: nothing
reaches step 10 that they have not passed.
- Before the first draft, on stills: the plan sheet (one still per line next to its shot-plan row) and the main moment's
  action strip, judged on frames at least 360 px wide (PIPELINE.md step 9). Fix what you find. The other lines' strips
  come with the draft, cut from the video for every line.
- `SCALE=0.5 DRAFT=1 sh build.sh` (a framing blocker stops a draft too: fix it, it takes a second to check), then read
  every QA contact sheet, then the **independent review** on the draft exactly as in step 10 (two fresh sub-agents A and B,
  `references/REVIEW.md`, `out/<slug>/review/`). The review runs as **find, fix once, verify**:
  - **Your own pass first** (first review only). Before any reviewer starts, fill `verdict_self.json` yourself with
    REVIEW.md on every line of the pack (set `"reviewer": "self"`), exactly as a reviewer would: `line_NN.jpg` and every
    `line_NN_key*.jpg` (the action words) and `line_NN_strip*.jpg`, at full size, writing what you see without the caption ("a round black tire") before you
    compare it with the words. **Judge all lines before you fix any**: write a fault down and look on. Then fix
    everything in one batch and rebuild once: the reviewers' first round is for what you could not see, not for what
    you could. `build.sh` refuses to start while a line of your own pass is open, in every round.
  - **Find:** two fresh reviewers on the JUDGE lines. **Fix every defect either of them lists** (not only the ones
    both list), all in one batch, unless the frames show it is not one: then answer it in answers.json
    (`"<line>/dispute"`). A defect only one reviewer saw and nobody fixed came back as a blocker 2-6 rounds later in
    both Dec 2026 shorts. Cheap notes: fix them in the same batch.
  - **Check each fix on stills before the rebuild**, against the defect it answers ("is the arm visible now?"). The
    same defect failing twice on a line means the pose cannot be drawn: change the staging and its plan row (a
    three-quarter toward the thing, an insert, a step instead of a lean), do not try a third pose.
  - **An answer that says the film does something is checked on that line's strip first**, not on what you meant to build.
  - **Bring the plan rows up to date** with every staging change before the rebuild: reviewers judge against them.
  - **Verify:** the rebuild makes a new pack. JUDGE lines are the lines a reviewer has no verdict on as they look
    now (changed in this rebuild, or in an earlier one no reviewer saw); the pack keeps every other line's verdicts
    and answers. From here on your own pass runs **at the same time** as two fresh reviewers on the JUDGE lines, not
    before them (own-pass-first is for the first review only: after it, waiting costs a rebuild and finds nothing the
    reviewers would not); then fix what any of the three lists in one batch, rebuild, verify again.
- Gate: `sh deliver.sh --preview` prints `PREVIEW OK`. Then straight on to step 10: no Studio, no stop.
- Round cap: 6 review rounds. A line still blocked after that: cut or restage the line (and its plan row) so it can be
  drawn; still blocked: the run report.

**10. Final render and review.**
- `node_modules/.bin/tsc --noEmit -p .`, then `sh build.sh`: voice if missing, state lint, framing gate, mix, full-size
  render, mux, QA, render match, review pack. It stops on any failing gate. (`SCALE=0.5 DRAFT=1 sh build.sh` for a
  look-only draft: never deliverable.)
- Read every QA contact sheet (`out/<slug>/qa/`): frames of the real render.
- **Independent review** (again, on the full-size final: a new size makes every line a JUDGE line, so it is a full review):
  your own pass (`verdict_self.json`), then start two fresh sub-agents in parallel (reviewer "A" fills `verdict_a.json`, "B"
  `verdict_b.json`), each with `references/REVIEW.md` (this skill) and the pack folder `out/<slug>/review/` as its whole
  brief. They list **defects** (concrete faults, a fixed set of kinds) and **notes** (taste and degree). Never fill or
  edit a reviewer's verdict (`verdict_a.json`, `verdict_b.json`) yourself.
  - A defect both reviewers find on a line blocks: fix it at its step, rebuild, review the JUDGE lines again.
  - A defect only one reviewer finds is disputed: look at the frames yourself; fix it, or write in `answers.json` why
    it is not a defect (key `"<line>/dispute"`).
  - Every note gets a written answer in `answers.json` (done, or why not). Fixing notes is your call; answering is not.

**11. Deliver and keep what was learned.**
- Add the short's line to `learnings/shorts.md` and every lesson to the right `learnings/*.md` (one tagged line each).
- `sh deliver.sh` must print `DELIVERABLE`. Then commit the skill (straight to `main`).
- An improvement to the engine or a gate goes back into `templates/` (`references/MAINTAIN.md`): `sh bin/style_check.sh`
  passes, `node bin/api_doc.mjs` regenerates API.md, and the starter (`new_short.sh --example`, `sh build.sh`,
  reviewed, `sh deliver.sh` apart from its learnings line) still passes every gate.

**12. Upload.** (`references/UPLOAD.md`)
- Write `out/<slug>/upload.json` from SCRIPT.md and `channel.json` (the YouTube settings): `title` (≤70 characters, the hook's curiosity as a
  question or a surprising claim, no clickbait the video does not pay off), `description` (two sentences of hook, then
  "Sources:" with every source from SCRIPT.md, then `description_footer`), `tags` (`base_tags` plus 5-10 from the
  topic), `category_id`, `default_language`, `made_for_kids`, `contains_synthetic_media`, `privacy`.
- **Every short is scheduled, one every other day** (`channel.json` `schedule`). `python3 bin/schedule.py reserve
  out/<slug>/upload.json` right before the upload picks the date from the local tracker `schedule.txt` and writes it as
  `publish_at`; `schedule.py done <slug> <link>` records it after. Never pick a date yourself, never look one up on YouTube.
- **Upload it yourself, straight after step 11**: follow `references/UPLOAD.md` in the **Playwright MCP browser** (the
  `mcp__plugin_playwright_playwright__browser_*` tools; its saved profile for the videos folder is signed in to the channel). Never type a password or a code,
  never solve a CAPTCHA, never touch another video: a sign-in or "verify it's you" page ends the run with the run
  report, `upload.json` and the video kept for the next run.
- **Done when** Studio shows the video with this title and the date `schedule.py` gave (**Scheduled**), and `schedule.py
  done` has recorded it. Commit the skill and end the run with the video link.

## Changing this skill
- A new lesson becomes a gate check (a script that exits 1) when it can be checked, or one line in `learnings/`.
  It does not become another paragraph here: this file stays a runbook.
- Every gate change is calibrated on real shorts (the bad case fails, good shorts pass) before it lands.
- Maintenance (machines, style lock, script-rule calibration): `references/MAINTAIN.md`.
