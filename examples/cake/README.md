# Example: "Let Them Eat Brioche" (61 s)

The story files of the second short, on the current engine. To rebuild it: make a project with
`bin/new_short.sh <dir> cake CakeShort "Let Them Eat Brioche"`, then copy `*.ts` over `src/videos/cake/`,
`audio/*.py` over `audio/`, `voice/lines.json` over `voice/lines.json` and `SCRIPT.md` over `SCRIPT.md`.
This was checked against the original project: 25 stills across all 18 shots and the full sound mix came out
byte-identical.

Worth borrowing: `sets.ts` (palace fronts, Paris house rows with mansards, market stalls, a fortress, a wheat field,
a gilded gate), `scenes.ts` (crowds, marches, a hailstorm, thought bubbles, a coin tower, a carriage), `roles.ts`
(18th-century outfits, crowd palettes, icons, props), `audio/score.py` (a minuet theme, a revolutionary march) and
`audio/fx.py`.

The same rebuild is the **style lock**: `bin/style_check.sh` renders 12 of its frames and fingerprints its score and
effects, and compares them with `style-lock/`. Changing these files changes the references: treat them as part of the engine.
