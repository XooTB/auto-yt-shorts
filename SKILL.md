---
name: cartoon-3d-short
description: Make a quick-paced, entertaining vertical cartoon story short (no fixed length) in the "2D characters in a colourful 3D world" style (flat bean-head cartoon cards with ink outlines, painted 3D town/world with black ink lines, saturated sky, depth-of-field backgrounds, gliding cameras, voice narration, synthesized SFX + an original sampled score whose groove fits each story), rendered with three.js inside Remotion. Proven on "The Bridge That Fell for a Song" (2026-10-31). Use when the user asks for another video "like the bridge video", "like the soldiers/bridge short", "in that cartoon 3D style", a history/science story short with cartoon characters in 3D, or says "use the cartoon short skill".
---

# Cartoon 3D story short (three.js + Remotion)

A vertical story short: flat bean-head cartoon cards in a painted 3D world, narration, captions, one snide character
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
- Mix: music +3 dB, SFX -6 dB, voice light compression only. Final export 1440x2560.
- The look and the sound never change by accident: `templates/engine/` and `templates/audio/` are locked by
  `sh bin/style_check.sh`; a deliberate change needs the user's OK (`references/look.md`).
- **Nothing reaches the user until `sh deliver.sh` prints DELIVERABLE.** Never a draft, never "almost".
- **Two stops, no others.** (1) The user approves the script, shot plan and music brief (step 2). (2) The preview
  before the final render (step 9); the user's OK there starts the final render. Between and after them, never stop
  to ask for choices, listening or approvals: make the call, write it down in SCRIPT.md, keep going. (A look change
  needs the user's OK, but a short never makes one.) Save after every step.

## The gates
| Gate | Command | Blocks on |
|---|---|---|
| Script | `python3 bin/script_lint.py SCRIPT.md` | any FAIL; every WARN needs a written reason |
| Voice | `scripts/py voice/make_voice.py` | a line the speech check cannot match to the script |
| State | `node scripts/state_lint.mjs` | module-level variables in story files (they break the render, not the stills) |
| Framing | `node scripts/framing.mjs` | the cast (`CAST`) or a shot's planned `subjects`: missing, cut, too close, in big profile, under the captions, idle, front-on; character lines; landmarks in haze; shot sizes off the plan. Extras are notes only |
| Render match | in `sh build.sh` | the video not showing what fresh stills of the same frames show |
| Review | your own pass, then two fresh sub-agents, each with `references/REVIEW.md`, on the draft (step 9) and again on the final (step 10), line by line: a line whose frames, words and plan row did not change keeps its verdicts | a line where BOTH reviewers list a concrete defect (missing subject or state, no action, wrong pose, sliding wheels, unclear shot, cut face, floating, clipping, speaker, big profile, unreadable face); a defect left in your own pass; a disputed line or a note without the builder's written answer |
| Preview | `sh deliver.sh --preview` | the same, on the half-size draft: the user never sees a preview the reviewers have not passed |
| Deliver | `sh deliver.sh` | any of the above out of date or failing, not 2K, no audio, no character line, no learnings line |

**A gate that is wrong gets fixed, never bypassed.** A blocker that is truly on purpose is waived in story.ts
`FRAMING_OK` with its reason (the reviewer reads it). If a gate blocks something right, or misses something wrong,
say so to the user and fix the gate in the skill (step 11), so the next short is checked properly.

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

**0. Project.** `sh bin/sync.sh pull`; `sh bin/new_short.sh <project-dir> <slug> <CompName> "<Title>"` (it refuses
while the skill has uncommitted learnings or engine changes, or the last short's engine changes never came back to
`templates/`: finish that short's step 11 first, so every short starts from everything learned). Read
`learnings/shorts.md` (what the last shorts did: vary from them) and `learnings/workflow.md`, and the project's
`src/videos/<slug>/engine/API.md` once. Story files are written fresh (starters in `starter/`;
`new_short.sh --example` builds the starter, which passes every gate: copy its patterns).

**1. Mechanism and facts.** One real, counter-intuitive mechanism with a visible payoff, not one in
`references/reports/scripts.md`. Facts with sources at the top of SCRIPT.md. (PIPELINE.md step 1)

**2. Script, shot plan, music brief.** Read `references/SCRIPT_GUIDE.md` in full, then write SCRIPT.md from
`starter/SCRIPT_template.md`: the script table (beat, mood, shot size per line, with the `[speaker]` line), the shot
plan (one row per line, Picture rules 1-5, 7-8: name who is on screen, what they face, what moves on which word), the
music brief (home sound, mood map, turns, theme). (PIPELINE.md step 2) Plan only what the cards can draw: no back
views, no head looking down, no lean (script_lint warns on them).
- Gate: script_lint 0 FAIL, a reason under every WARN, the SCRIPT_GUIDE §10 checklist written out.
- **Stop 1 of 2: the user approves the script, shot plan and music brief.** After their OK, straight through to step 9.

**3. Voice.** `voice/lines.json` from the script (`say` for spoken spellings; the character line gets `speaker` and a
voice unlike the narrator's). Run `scripts/py voice/make_voice.py`. (PIPELINE.md step 3)
- Gate: it finishes with every line OK; it writes words.ts (captions, cue times) and talk.ts (mouths). The user
  hears the voice (and the character line in context) in the step 9 preview, not now.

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

**9. Draft, independent review, then the preview: stop 2 of 2.** The user's time is the most expensive check:
nothing reaches them that the reviewers have not passed.
- Your own pass first: the plan sheet (one still per line next to its shot-plan row) and the action strips (3 fps
  across EVERY line with a moving thing, not only the main moment), judged on frames at least 360 px wide
  (PIPELINE.md step 9). For each frame write what you see without the caption ("a round black tire"), then compare it
  with the words. Fix what you find before rendering.
- `SCALE=0.5 DRAFT=1 sh build.sh` (the framing gate must pass even though DRAFT lets it render), then read every QA
  contact sheet, then the **independent review** on the draft exactly as in step 10 (two fresh sub-agents A and B,
  `references/REVIEW.md`, `out/<slug>/review/`). The review runs as **find, fix once, verify**:
  - **Your own pass first** (first review only). Before any reviewer starts, fill `verdict_self.json` yourself with
    REVIEW.md on every line of the pack (set `"reviewer": "self"`), exactly as a reviewer would. Fix what it finds and
    rebuild: the reviewers' first round is for what you could not see, not for what you could.
  - **Find:** two fresh reviewers on the JUDGE lines. **Fix every defect either of them lists** (not only the ones
    both list), all in one batch, unless the frames show it is not one: then answer it in answers.json
    (`"<line>/dispute"`). A defect only one reviewer saw and nobody fixed came back as a blocker 2-6 rounds later in
    both Dec 2026 shorts. Cheap notes: fix them in the same batch.
  - **Check each fix on stills before the rebuild**, against the defect it answers ("is the arm visible now?"). The
    same defect failing twice on a line means the pose cannot be drawn: change the staging and its plan row (a
    three-quarter toward the thing, an insert, a step instead of a lean), do not try a third pose.
  - **Bring the plan rows up to date** with every staging change before the rebuild: reviewers judge against them.
  - **Verify:** the rebuild makes a new pack. JUDGE lines are the lines a reviewer has no verdict on as they look
    now (changed in this rebuild, or in an earlier one no reviewer saw); the pack keeps every other line's verdicts
    and answers. From here on your own pass runs **at the same time** as two fresh reviewers on the JUDGE lines, not
    before them (own-pass-first is for the first review only: after it, waiting costs a rebuild and finds nothing the
    reviewers would not); then fix what any of the three lists in one batch, rebuild, verify again.
- Gate: `sh deliver.sh --preview` prints `PREVIEW OK`. Then start Remotion Studio in the background (`npm run studio`)
  and stop. Give the user its URL, the script (SCRIPT.md), and anything you decided they may want to change (the
  character voice, a mishearing you kept).
- **Stop here and wait for the user's OK.** Their notes: fix at the right step, re-run this step (draft, review,
  `--preview`), stop again. Their OK: step 10, and from there straight through to delivery.

**10. Final render and review.**
- `node_modules/.bin/tsc --noEmit -p .`, then `sh build.sh`: voice if missing, state lint, framing gate, mix, 2K
  render, mux, QA, render match, review pack. It stops on any failing gate. (`SCALE=0.5 DRAFT=1 sh build.sh` for a
  look-only draft: never deliverable.)
- Read every QA contact sheet (`out/<slug>/qa/`): frames of the real render.
- **Independent review** (again, on the 2K final: a new size makes every line a JUDGE line, so it is a full review):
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
- `sh deliver.sh` must print `DELIVERABLE`; give the user that file. Then commit the skill and offer `sh bin/sync.sh push`.
- An improvement to the engine or a gate goes back into `templates/` (`references/MAINTAIN.md`): `sh bin/style_check.sh`
  passes, `node bin/api_doc.mjs` regenerates API.md, and the starter (`new_short.sh --example`, `sh build.sh`,
  reviewed, `sh deliver.sh` apart from its learnings line) still passes every gate.

## Changing this skill
- A new lesson becomes a gate check (a script that exits 1) when it can be checked, or one line in `learnings/`.
  It does not become another paragraph here: this file stays a runbook.
- Every gate change is calibrated on real shorts (the bad case fails, good shorts pass) before it lands.
- Maintenance (machines, sync, style lock, script-rule calibration): `references/MAINTAIN.md`.
