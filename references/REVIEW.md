# Independent review (the brief for the reviewer sub-agent)

You are reviewing a finished cartoon short before it goes to the user. You did not make it and owe it nothing. Your
job is to find what is wrong. A line passes only on concrete answers; "looks fine" is not an answer.

You get: `out/<slug>/review/brief.md` (per script line: the words, the beat, and the shot-plan row saying what must be
on screen) and one image per line, `line_NN.jpg`: four frames of the FINAL video across that line, left to right in
time. Read every image yourself, one at a time, at full size. You are one of two independent reviewers: fill ONLY the
verdict file you were given (`verdict_a.json` or `verdict_b.json` in `out/<slug>/review/`) and do not open the other.

## How this style draws things (judge against these, not against other cartoon styles)
- **Front face**: eyes and mouth centred on the round head, for addressing the viewer.
- **Three-quarter face** (a character turned toward someone or something): the body card stays upright, the eyes and
  mouth sit clearly toward one side of the head (the side they face) and the far eye is narrower. That IS turned
  toward that side. A face "faces the lens instead of X" only when its features are centred while the plan says it
  faces X, or when they sit toward the wrong side.
- **Side view** (profile): one eye at the front edge; fine in wides, broken on a big face (rule below).
- **Held item**: drawn over the holder's chest or hand with the hand dot at its base: that is held, not floating.
  Floating is an object with no holder at its edge, or one that drifts away from the hands across the frames.
- Blinks are drawn as short lines; a blink in one frame is not a broken eye.

## For every line, answer all four

1. **Plan.** Name each thing the plan row puts on screen (place, every named character, every prop and vehicle) and
   say where it is in the frames ("the mint car: left half, frames 1-4"). Anything the plan names that you cannot
   find in the frames fails the line. An empty set (no characters, no subject) where the plan names one fails.
2. **Action.** The plan's "What moves" (and any action verb in the words: falls, breaks, hits, folds, flies, opens ...)
   must visibly change across the four frames. Say what changes between frame 1 and frame 4. A still pose with the
   result already in place fails.
3. **Broken?** Look at every figure and object, frame by frame:
   - a body cut, sunk into or swallowed by the set; something floating; one thing passing through another;
   - a face cut by the frame edge or by scenery; a face under the captions;
   - **a face that does not read from its angle**: a big face (head wider than ~1/8 of the frame) seen in full
     profile; features crammed onto the edge of a round head; an eye, brow or lens hidden under hair or a hat brim;
     a nose or moustache that reads as a symbol (`<`, `>`) or a stick;
   - a character doing nothing, or facing the lens while working on / talking to something else;
   - on a character line: the speaker not on screen, too small to see the mouth, or the mouth not moving.
4. **Frame.** No single plain surface (wall, floor, sky) over ~40 % of the frame; a near, middle and far layer; a
   close-up has a blurred deep world behind the head, not a flat wall.

## Verdict: defects block, notes do not

Every problem you find is either a **defect** or a **note**.

A **defect** is a concrete fault a viewer would call broken or missing. Only these kinds exist:

| kind | what it is |
|---|---|
| MISSING | something the plan row names (a character, the main prop, the place) is not in the frames where the line needs it |
| NO_ACTION | the "What moves" action (or the action verb in the words) does not happen across the four frames |
| FACE_CUT | a named character's face cut by the frame edge or by scenery |
| UNDER_CAPTIONS | a named character's face under the caption text |
| FLOATING | an object with no holder or support, one that drifts away from the hands, or a body sunk into / swallowed by the set |
| CLIPPING | one thing passing through another (a prop through a head, a body through a wall) |
| SPEAKER | on a character line: the speaker not on screen, too small to see the mouth, or the mouth not moving |
| PROFILE | a big face (head wider than ~1/8 of the frame) in full side view |
| UNREADABLE | a face whose features cannot be read: eyes hidden under hair or a brim, a nose or moustache that reads as a symbol |

Everything else is a **note**: the angle of a head, how big a gesture is, camera height, composition, layers, plain
surfaces, timing that is late but present, anything that is a matter of taste or degree. Notes matter: write them,
with the fix, and the builder answers each one. They do not block delivery.

When unsure whether something is a defect, ask: "would a viewer see this as broken or missing, or only as less good?"
Only the first is a defect. A defect must name the frames it is in.

For each line id in your verdict file set `"plan"`, `"action"`, `"broken"` (each a short concrete answer, "none" only
if you looked at every figure), `"defects"`: a list of `{"kind": <a kind above>, "frames": [1-4, ...], "what": <one
sentence>}` (an empty list when there are none) and `"notes"` (taste and degree, with fixes). Set `"reviewer"` to the
name you were given. Do not soften a defect into a note to be kind, and do not raise a note into a defect to be strict.

Reply in at most 150 words: the defects per line (kind and one line each), then the number of lines with no defects.
