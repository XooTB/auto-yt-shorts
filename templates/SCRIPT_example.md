# __TITLE__ — cartoon 3D short (1080x1920 → 1440x2560)
Script v0 (keep this line; bump the version on each approved revision). Structure: references/SCRIPT_GUIDE.md (examples/cake and examples/bridge predate it: borrow their facts format, not their script style).

## Facts and sources
- The mechanism, in one or two sentences, with its source. Every claim of fact in the narration is here with a source.
- Real or invented story: <real (who, when, source) / invented around the mechanism (no date, place or real name in the narration)>.

## Story choices (references/SCRIPT_GUIDE.md; vary from the last shorts)
Last 2-3 shorts (learnings/shorts.md): <archetype / hook form / mechanism family each used>.
- Archetype: <A mocked oddball (default) / B hidden scheme / C phenomenon / D second person>
- Hook (§5 form): <form> — <the line>
- Quoted lines (2-4: ridicule / gloat; in D your inner voice + a side character) and which ones are [speaker] lines (voice, why it fits): <...>
- Plant → payoff: <the detail> → <how the ending cashes it in>
- Mystery beat (short, starting at 45-75 %): <the line>
- Reveal + analogy: <the line>
- Ending (stops at the peak): <the last sentence>

## Music brief (written with the script)
Last 2-3 shorts (learnings/shorts.md): <groove, lead instruments, room each used>. This one must differ in groove AND lead.
Fit the story first; differ from the last shorts second.
- Home sound (setting, era, culture): <e.g. outback bush band: fiddle + harmonica over strumstick, pizzicato bass, tambourine; bush groove, 2/4 ~115 bpm; outdoor room>
- Theme: <the tune that comes back, and how it changes with the mood>
- Mood map (beats from the Mood column, grouped into sections):
  | Beats | Mood | Music (groove, key, tempo, instruments) | How it turns into the next section |
  |---|---|---|---|
  | 1-2 | comic | <...> | <e.g. hard stop on "won"> |
- Stings on gag words: <which instrument, not always brass>

## Script
Shot = what the line is about (SKILL.md step 2): close (one face / subject, every character line), group (the subject + 2-4 people of context), wide (the place, a crowd, scale, movement, a big consequence). No quota.
Mood: comic, tense, sneaky, snide, eerie, grand, sad, warm, triumphant, chaotic (one per row; it feeds the music brief).
| # | Beat | Mood | Shot | Line |
|---|------|------|------|------|
| 1 | Hook | comic | close | He <did a strange specific thing, past tense, a number or a vivid object>. |
| 2 | Bridge + setting | comic | wide | You see, <the stakes and the rival, present tense>. |
| 3 | Ridicule | snide | close | [<speaker>] "<sarcastic line tied to the prop>" |
| 4 | Stubborn | comic | close | But he <keeps going without explaining>. |

## Checks
- `python3 bin/script_lint.py SCRIPT.md`: <paste the summary line; a reason for every WARN>
- SCRIPT_GUIDE §10 checklist: <1-14, one short line each>

## Shot plan
SKILL.md "Picture rules". One row per script line; written with the script. Never the same composition twice in a row.
"What moves": put the word an action lands on in quotes, exactly as the line says it (the slap on "slap"): the review pack cuts 0.1 s frames around each quoted word.
- Main prop: <the one object the story leans on; how it looks; the lines it appears in>
- Light per section: <e.g. lines 1-6 day, 7-10 storm, 11-15 golden: follows the mood map>
| # | Place: near / middle / far | On screen (each character: faces what, does what; props) | What moves (on which word) | Camera (angle, height, size) |
|---|----------------------------|-------------------------|----------------------------|------------------------------|
| 1 | <foreground detail> / <subject's spot> / <deep background> | <who: faces the wall, paints it; who: watches from the side> | <the action, timed to its word> | <low / eye / high / POV, close / group / wide> |
