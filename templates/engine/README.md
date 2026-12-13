# Engine

Copied into every short as `src/videos/<slug>/engine/` by `bin/new_short.sh`. Each short keeps its own copy, so a
later engine change never alters an old short. Do not put story code here: when a short adds something reusable
(a hat, a light, a building builder, an effect card, a fix), port it back to this folder.

| File | What it does |
|---|---|
| `Short.tsx` | The composition: one canvas per shot layer, crossfades, the white flash, the post chain (ink → lens → bloom → tone map → grade), the blank-frame hold for @react-three/postprocessing |
| `world.ts` | The scene: sky shader, camera-relative sun frozen per shot, fog, clouds, shadow fit, set visibility, places the stage's cards |
| `timeline.ts` | Shots and crossfades (`shotLayers`), camera keys, glides, push-ins and kicks (`cameraRig`, `dolly`, `zoom`, `pushK`), depth of field (`lens`) |
| `stage.ts` | Character and effect cards: canvas pool, `person`, `prop`, `card`, `sparkle`, `poof`, `blob` shadows, blinks, walk phases |
| `toon.ts` | The Canvas2D `Pen` drawing API, bodies, faces, hats, held props. No cast: outfits live in the story's `roles.ts` |
| `animals.ts` | Animals in the house style: `bird` and `beast` with presets (emu, ostrich, goose, hen, heron; dog, horse, cow, camel, sheep, pig, cat, lion) and `animal()` to stage one |
| `fxcards.ts` | Generic effect drawings: sparkle, poof, steam, smoke, red cross |
| `lights.ts` | Light presets day / golden (reference-measured targets) and storm / night (story-made), sky / water / cloud palettes |
| `shade.ts`, `cardshade.ts` | Two-tone world shading, lit character cards |
| `build.ts`, `paint.ts` | Batched geometry, the European `house`, a general set kit (box, ground, flat, hill, fence, windpump, waterTank, shed, flatHouse, hut), vegetation, Kenney props, sight-line culling (`setSight`); painted HD textures incl. grounds for dry places (dryGrass, crop, dirt, sand). Whole sets live in the story's `sets.ts` (the bridge's 1831 town: `examples/bridge/build.ts`) |
| `ink.ts`, `lensblur.ts`, `grade.ts` | Outline pass, thin-lens blur, colour grade |

The story files the engine reads: `../story.ts` (FPS, TOTAL, FLASH_AT, SHOTS, layersAt, camAt, dofAt), `../sets.ts`
(buildSets, SHADOW_MIN), `../scenes.ts` (stage).
