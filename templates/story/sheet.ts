// STORY. The drawings to check on the drawing sheet (src/Sheet.tsx, references/PIPELINE.md step 6 "Drawing quality loop"): every new
// character, animal, prop, pose or angle this story needs, BEFORE it goes into a shot. Add the story's own drawings
// from roles.ts here (import them); keep the entries that are still being worked on.
//   name: label · cw, ch: the drawing's canvas size · draw: the drawing · scale: its size relative to a person
//   (1 = drawn on the same scale as the 600 x 1000 person canvas; an elephant might be 2)
// Render:  node scripts/drawlab.mjs   -> out/lab/<group>.jpg in ~1-2 s (any length: the page grows to fit).
// Groups: an entry's `group` field, or a sheet_<group>.ts file next to this one exporting SHEET (one per parallel
// drawing worker, so workers never edit the same file). The Remotion "Sheet" composition is the slow fallback.
import { Pen } from "./engine/toon";
import { bird, beast, BIRD_W, BIRD_H, BEAST_W, BEAST_H, DOG, HEN } from "./engine/animals";

export type SheetItem = { name: string; cw: number; ch: number; draw: (p: Pen) => void; scale?: number; group?: string };

export const SHEET: SheetItem[] = [
  // examples (replace with this story's drawings): an animal both ways round, and in a second pose
  { name: "dog", cw: BEAST_W, ch: BEAST_H, scale: 0.75, draw: (p) => beast(p, { look: DOG }) },
  { name: "dog running, mirrored", cw: BEAST_W, ch: BEAST_H, scale: 0.75, draw: (p) => { p.g.translate(BEAST_W, 0); p.g.scale(-1, 1); beast(p, { look: DOG, phase: 0.25, run: 1 }); } },
  { name: "hen", cw: BIRD_W, ch: BIRD_H, scale: 0.45, draw: (p) => bird(p, { look: HEN }) },
];
