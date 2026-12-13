# Example: "The Bridge That Fell for a Song" (67 s)

The original source of the first short, from before the engine split (single folder: `Bridge.tsx`, `cast.ts`,
`story.ts` ...), with its bridge-only audio (`audio/`) and helpers (`scripts/`: stills, merge for the look-match
loop, shots.json). Reference only: new shorts start from `templates/` via `bin/new_short.sh`. Its story would port
to the engine the same way the cake short did (cast.ts top → engine/stage.ts, bottom → scenes.ts).

What else lives here because it is this story's, not the style's (moved out of the templates in the skill audit):
- `SCRIPT.md`, `voice/lines.json`: the bridge script (facts, hook, Luckily / Unluckily, the swing analogy).
- `audio/sfx_bridge.py`: the bridge's own sounds (marching column, deck flex, chain groan, bolt strain / snap, chain
  whip, swing squeak), built on the engine's `templates/audio/sfx_gen.py`; `audio/sfx.py` imports it as `G`.
- `audio/music.py`: the march score (2/4 oompah, whistled tune). One groove among many now: `templates/audio/grooves.py`.
- `toon.ts`: the cast (RIFLEMAN, OFFICER, soldier(), KID, PARENT, townsfolk) and the "no marching in step" sign
  (`fxSign`). Copy them into a story's `roles.ts` if a story needs them.
- `build.ts`: `buildTown` (the 1831 river town: quays, church + clock, mill + chimneys, park, St George's flag
  `flagTex`). The engine's `build.ts` keeps the builders it uses (house, prop, Batch, Strand) and `setSight`.
