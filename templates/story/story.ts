// STORY. The timeline of this short: shots timed to the voice words (voice/words.json), where everyone stands, the
// camera keys, impact kicks and lens blur per beat. This is a small working example (3 shots, 1 set, 2 characters):
// replace it with your own story. The machinery is in engine/timeline.ts; examples/cake/story.ts is a full short.
// The engine reads: FPS, TOTAL, FLASH_AT, SHOTS, layersAt, camAt, dofAt.
import { FPS, V3, ShotDef as Def, Key, Dof, shotLayers, cameraRig, lens, pushK, dolly, zoom } from "./engine/timeline";
import type { SetName } from "./sets";
export { FPS };
/** length in frames: the voice length rounded up, plus ~0.5 s of tail */
export const TOTAL = 300;

// ---------------- shots ----------------
export type ShotDef = Def<SetName>;
/** light: "day" | "golden" | "storm" (engine/lights.ts). sunAz/sunEl: degrees from the shot camera's forward axis
 *  (~120-150 = warm front light; ~6 = backlit, everything goes purple). place: a key of buildSets() in sets.ts. */
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 120, light: "day", place: "town", size: "group", sunAz: 125, sunEl: 44 },      // hook: the two of them meet
  { id: 2, a: 120, b: 210, light: "day", place: "town", size: "wide", sunAz: 130, sunEl: 44 },    // the street, wide
  { id: 3, a: 210, b: TOTAL, light: "golden", place: "town", size: "close", sunAz: 145, sunEl: 14 }, // evening: the punchline
];
/** crossfades (frames) into a shot at time / place changes; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 3: 8 };
export const FLASH_AT = 118;
export const { shotAt, layersAt } = shotLayers(SHOTS, XFADE);

// ---------------- staging (shared by the scenes, the sets and the cameras) ----------------
export const HERO_AT: V3 = [0, 0, 4];
export const FRIEND_AT: V3 = [0.9, 0, 4.3];
/** word times (s) the picture reacts to: copy them from voice/words.json; every reaction lands 0-3 frames early */
export const W = { hello: 0.9, gift: 2.6, street: 4.1, evening: 7.2, laugh: 8.6 };

// ---------------- camera ----------------
// Per shot: keys {f, dur?, cut?, s: f => pose}. cut = hard cut; otherwise a smootherstep glide over dur (24) frames.
// Every hold creeps in (pushK); punch words get a faster push for a few frames. Rolls of 2-5 degrees (radians here).
export const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: (f) => dolly([0.45, 1.5, -0.9], [0.45, 1.2, 4.2], pushK(f, 0, 0.0025), { fov: 40 }) },
    { f: 75, cut: true, s: (f) => dolly([0.05, 1.45, 1.3], [0.3, 1.2, 4.2], pushK(f, 75, 0.002, 0.006, 25), { fov: 40, roll: 0.035 }) }, // "gift"
  ],
  2: [
    { f: 120, s: (f) => zoom([6, 4.5, -10], [0, 3, 14], 42, pushK(f, 120, 0.0025)) },
    { f: 160, dur: 30, s: (f) => zoom([4, 3.5, -8], [0.5, 2.5, 10], 40, pushK(f, 160, 0.002), { roll: -0.03 }) },
  ],
  3: [
    { f: 210, s: (f) => dolly([0.45, 1.5, -0.7], [0.45, 1.25, 4.3], pushK(f, 210, 0.0025), { fov: 40 }) },
    { f: 255, cut: true, s: (f) => dolly([1.2, 1.5, 1.6], [0.8, 1.35, 4.3], pushK(f, 255, 0.002, 0.006, 25), { fov: 40, roll: -0.035 }) }, // "laugh"
  ],
};
/** impact kicks [time s, strength 0.4-0.9] on punch words */
export const KICKS: [number, number][] = [[W.gift, 0.5], [W.laugh, 0.6]];
export const { camAt, kickAt } = cameraRig(CAMS, KICKS);

// ---------------- lens: depth of field ----------------
/** cInf = blur-disc radius in px at 1080x1920 for things at infinity; 0 = all sharp (wides). Focus on the front row's eyes. */
export const DOF: Dof[] = [
  { f: 0, cInf: 10, focus: () => [0.45, 1.5, 4.2] },
  { f: 75, cInf: 13, focus: () => [0.1, 1.55, 4.0] },
  { f: 120, cInf: 0 },                                  // the wide stays sharp
  { f: 210, cInf: 10, focus: () => [0.45, 1.5, 4.3] },
  { f: 255, cInf: 13, focus: () => [0.9, 1.55, 4.3] },
];
export const dofAt = lens(DOF);
