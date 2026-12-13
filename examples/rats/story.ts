// STORY. The timeline of "The Great Hanoi Rat Hunt": shots timed to the voice (voice/words.json), where everyone
// stands, the camera keys, impact kicks and lens blur per beat. Machinery: engine/timeline.ts.
// The engine reads: FPS, TOTAL, FLASH_AT, SHOTS, layersAt, camAt, dofAt (+ CAMS, KICKS for QA).
// Lens looking down +z: +x is screen-LEFT. 9:16 visible half-width = distance x tan(fov/2) x 0.5625.
import { FPS, V3, ShotDef as Def, Key, Dof, shotLayers, cameraRig, lens, pushK, dolly, zoom } from "./engine/timeline";
import type { SetName } from "./sets";
export { FPS };
/** voice 52.1 s + tail */
export const TOTAL = 1580;

/** word times (s) from voice/words.json; every reaction lands 0-3 frames early */
export const W = {
  aRat: 1.47, healthy: 2.97, happy: 3.45, missing: 3.99, tail: 4.33,
  ruin: 5.83, official: 7.42, rats3: 8.64,
  sewers: 9.86, love: 10.78, climb: 11.73, pop: 12.71, toilets: 13.59,
  plague: 15.03, send: 15.99, strike: 18.65,
  newPlan: 19.41, anyone: 19.71, cent: 20.93, count: 23.01, bring: 24.11, tail9: 24.43,
  day1: 25.03, hundred: 25.71, thousands: 26.93, overN: 28.48, twenty: 28.72, working: 29.72,
  streets: 30.67, rats13: 31.65, where: 32.51, coming: 33.43,
  catch: 34.59, snip: 35.61, letGo: 36.41,
  noTail: 37.69, babies: 38.85, babies2: 39.83, brandNew: 40.61,
  smugglers: 41.92, countryside: 43.3,
  outside: 44.17, inspectors: 44.77, farms: 45.53, ratFarms: 46.31,
  cancel: 47.45, plague18: 48.63, anyway: 49.11,
  andRats: 49.94, stay: 50.64, shorter: 51.52,
};
const F = (t: number) => Math.round(t * FPS);

// ---------------- shots ----------------
export type ShotDef = Def<SetName>;
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 44, light: "day", place: "street", sunAz: 125, sunEl: 46 },          // Hanoi, 1902: the Old Quarter
  { id: 2, a: 44, b: 118, light: "day", place: "street", sunAz: 130, sunEl: 46 },        // a rat runs up the street
  { id: 3, a: 118, b: 148, light: "day", place: "street", sunAz: 120, sunEl: 46 },       // ... missing its tail
  { id: 4, a: 148, b: 210, light: "day", place: "street", sunAz: 130, sunEl: 46 },       // it looks at us: your plan
  { id: 5, a: 210, b: 278, light: "day", place: "boulevard", sunAz: 125, sunEl: 48 },    // the French official
  { id: 6, a: 278, b: 350, light: "day", place: "boulevard", sunAz: 130, sunEl: 48 },    // the shiny sewers: rats in the gully
  { id: 7, a: 350, b: 376, light: "night", place: "sewer", sunAz: 120, sunEl: 60 },      // they climb the pipes
  { id: 8, a: 376, b: 432, light: "day", place: "bath", sunAz: 150, sunEl: 72 },         // pop out of French toilets
  { id: 9, a: 432, b: 472, light: "night", place: "sewer", sunAz: 120, sunEl: 60 },      // and rats carry plague
  { id: 10, a: 472, b: 548, light: "day", place: "boulevard", sunAz: 125, sunEl: 48 },   // send workers into the sewers
  { id: 11, a: 548, b: 580, light: "day", place: "boulevard", sunAz: 120, sunEl: 48 },   // they go on strike
  { id: 12, a: 580, b: 652, light: "day", place: "boulevard", sunAz: 135, sunEl: 48 },   // new plan: the poster
  { id: 13, a: 652, b: 748, light: "day", place: "boulevard", sunAz: 125, sunEl: 48 },   // the counter: bring the tail
  { id: 14, a: 748, b: 800, light: "day", place: "boulevard", sunAz: 125, sunEl: 48 },   // day one: a tray
  { id: 15, a: 800, b: 842, light: "day", place: "boulevard", sunAz: 125, sunEl: 48 },   // thousands: a queue, baskets
  { id: 16, a: 842, b: 885, light: "day", place: "boulevard", sunAz: 125, sunEl: 48 },   // twenty thousand: the heap
  { id: 17, a: 885, b: 915, light: "day", place: "boulevard", sunAz: 130, sunEl: 48 },   // "It's working!"
  { id: 18, a: 915, b: 970, light: "day", place: "boulevard", sunAz: 120, sunEl: 48 },   // but the streets are full of rats
  { id: 19, a: 970, b: 1030, light: "day", place: "boulevard", sunAz: 150, sunEl: 40 },  // where are the tails coming from?
  { id: 20, a: 1030, b: 1110, light: "day", place: "street", sunAz: 125, sunEl: 46 },    // snip, let it go
  { id: 21, a: 1110, b: 1240, light: "day", place: "street", sunAz: 130, sunEl: 46 },    // babies with brand-new tails
  { id: 22, a: 1240, b: 1322, light: "day", place: "farm", sunAz: 125, sunEl: 40 },      // smugglers from the countryside
  { id: 23, a: 1322, b: 1365, light: "day", place: "farm", sunAz: 130, sunEl: 40 },      // inspectors
  { id: 24, a: 1365, b: 1388, light: "day", place: "farm", sunAz: 125, sunEl: 40 },      // farms
  { id: 25, a: 1388, b: 1418, light: "day", place: "farm", sunAz: 140, sunEl: 40 },      // rat farms!
  { id: 26, a: 1418, b: 1452, light: "day", place: "boulevard", sunAz: 135, sunEl: 48 }, // cancel the bounty
  { id: 27, a: 1452, b: 1494, light: "storm", place: "street", sunAz: 120, sunEl: 40 },  // the plague comes anyway
  { id: 28, a: 1494, b: TOTAL, light: "golden", place: "street", sunAz: 145, sunEl: 14 }, // the rats stay. shorter.
];
export const XFADE: Record<number, number> = { 27: 8, 28: 10 };
export const FLASH_AT = 146;
export const { shotAt, layersAt } = shotLayers(SHOTS, XFADE);

// ---------------- staging ----------------
/** the hero rat's run up the Old Quarter street (shot 2): from z 8 to RAT_STOP between aRat and healthy */
export const RAT_STOP: V3 = [0.15, 0, 3.0];
export const ratRunZ = (t: number) => { const u = Math.max(0, Math.min(1, (t - W.aRat + 0.2) / (W.healthy - W.aRat))); return 8.5 - (8.5 - RAT_STOP[2]) * (1 - (1 - u) ** 2); };
/** boulevard (French Quarter) */
export const OFFICIAL_S5: V3 = [-7.6, 0.05, 2.0];
export const GULLY: V3 = [-5.7, 0, 2.6];
export const MANHOLE: V3 = [1.2, 0, 10];
export const OFFICIAL_S10: V3 = [2.4, 0, 9.3];
export const WORKERS: V3[] = [[0.55, 0, 10.7], [1.55, 0, 11.1]];
export const POSTER: V3 = [-8.88, 0.95, 4.3];
export const OFFICIAL_POSTER: V3 = [-8.2, 0.05, 3.35];
export const CLERK: V3 = [8.9, 0.12, 5.1];
export const DESK: V3 = [7.9, 0.98, 5.1];
export const HUNTER_DESK: V3 = [6.75, 0.05, 4.7];
export const HEAP: V3 = [8.2, 0.12, 7.2];
export const OFFICIAL_HEAP: V3 = [7.0, 0.12, 6.6];
/** Old Quarter */
export const SNIP_RAT: V3 = [-0.85, 0, 6.0];
export const SNIP_HUNTER: V3 = [-1.45, 0, 6.5];
export const MOM: V3 = [0.25, 0, 5.0];
export const DAD_HUNTER: V3 = [0.75, 0, 7.6];
/** farm (road along z at x = 0, the rat yard at x 2..16, z 6..22) */
export const SMUGGLER_Z = (t: number) => 21 - 2.0 * (t - 41.33);
export const INSPECTOR: V3 = [0.6, 0.12, 8.6];

// ---------------- camera ----------------
export const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => zoom([1.6, 6.5 - 0.03 * f, -9], [0, 3.2 - 0.01 * f, 30], 46, pushK(f, 0, 0.0025)) }],
  2: [{ f: 44, s: (f) => dolly([0.05, 0.32, 0.4], [0.12, 0.24, 4.2], pushK(f, 44, 0.0022, 0.005, 20), { fov: 40, roll: 0.03 }) },
      { f: F(W.happy) - 2, cut: true, s: (f) => dolly([0.0, 0.3, 1.75], [0.13, 0.25, 3.0], pushK(f, F(W.happy) - 2, 0.003), { fov: 38, roll: -0.03 }) }],
  3: [{ f: 118, s: (f) => dolly([-1.35, 0.24, 3.0], [0.15, 0.16, 3.07], pushK(f, 118, 0.003, 0.008, 20), { fov: 30, roll: 0.04 }) }],
  4: [{ f: 148, s: (f) => dolly([0.12, 0.3, 1.85], [0.15, 0.27, 3.0], pushK(f, 148, 0.0025, 0.007, 25), { fov: 38, roll: 0.0 }) },
      { f: F(W.ruin) - 2, dur: 20, s: (f) => dolly([0.1, 0.3, 2.15], [0.15, 0.28, 3.0], pushK(f, F(W.ruin) - 2, 0.003), { fov: 38, roll: 0.035 }) }],
  5: [{ f: 210, s: (f) => dolly([-5.5, 1.45, -1.6], [-7.6, 1.5, 2.0], pushK(f, 210, 0.0025, 0.006, 22), { fov: 38, roll: -0.02 }) }],
  6: [{ f: 278, s: (f) => dolly([-4.6, 0.38, 1.6], [-5.65, 0.12, 2.65], pushK(f, 278, 0.0025), { fov: 40 }) },
      { f: F(W.love) - 2, dur: 18, s: (f) => dolly([-4.95, 0.3, 1.95], [-5.65, 0.1, 2.65], pushK(f, F(W.love) - 2, 0.003), { fov: 40, roll: 0.035 }) }],
  7: [{ f: 350, s: (f) => dolly([0.1, 0.9, 1.4], [1.05, 1.5, 4.0], pushK(f, 350, 0.003), { fov: 42 }) }],
  8: [{ f: 376, s: (f) => dolly([-0.05, 1.25, -1.1], [-0.1, 0.85, 2.4], pushK(f, 376, 0.0025, 0.007, 18), { fov: 40 }) },
      { f: F(W.toilets) - 6, dur: 14, s: (f) => dolly([-0.2, 1.3, -0.6], [-0.2, 0.95, 2.3], pushK(f, F(W.toilets) - 6, 0.003), { fov: 40, roll: -0.04 }) }],
  9: [{ f: 432, s: (f) => dolly([-0.55, 0.34, 2.55], [-1.0, 0.26, 4.0], pushK(f, 432, 0.003, 0.008, 25), { fov: 36, roll: 0.03 }) }],
  10: [{ f: 472, s: (f) => dolly([1.6, 1.6, 5.0], [1.45, 1.05, 10.2], pushK(f, 472, 0.0022), { fov: 40 }) }],
  11: [{ f: 548, s: (f) => dolly([1.05, 1.3, 6.9], [1.05, 1.1, 10.9], pushK(f, 548, 0.0025, 0.007, 22), { fov: 38, roll: 0.04 }) }],
  12: [{ f: 580, s: (f) => dolly([-4.5, 1.45, 3.9], [-8.5, 1.3, 3.95], pushK(f, 580, 0.0025, 0.006, 20), { fov: 40 }) },
       { f: F(W.cent) - 3, dur: 20, s: (f) => dolly([-6.6, 1.35, 4.15], [-8.8, 1.25, 4.25], pushK(f, F(W.cent) - 3, 0.003), { fov: 38, roll: -0.03 }) }],
  13: [{ f: 652, s: (f) => dolly([3.1, 1.6, 3.2], [7.8, 1.15, 5.0], pushK(f, 652, 0.0022), { fov: 40 }) },
       { f: F(W.bring) - 3, dur: 18, s: (f) => dolly([5.4, 1.45, 4.2], [7.6, 1.25, 4.95], pushK(f, F(W.bring) - 3, 0.003), { fov: 38, roll: 0.03 }) }],
  14: [{ f: 748, s: (f) => dolly([6.3, 1.65, 4.6], [7.95, 1.05, 5.1], pushK(f, 748, 0.003), { fov: 36 }) }],
  15: [{ f: 800, s: (f) => dolly([3.6, 1.7, 1.2], [7.4, 1.0, 5.2], pushK(f, 800, 0.003), { fov: 42, roll: -0.03 }) }],
  16: [{ f: 842, s: (f) => dolly([3.2, 2.2, 1.8], [7.8, 1.6, 6.6], pushK(f, 842, 0.0025, 0.007, 20), { fov: 44, roll: 0.04 }) }],
  17: [{ f: 885, s: (f) => dolly([4.6, 1.55, 5.5], [7.0, 1.6, 6.6], pushK(f, 885, 0.003, 0.008, 20), { fov: 36, roll: -0.03 }) }],
  18: [{ f: 915, s: (f) => zoom([5.0, 1.8, 1.0], [-1.0, 0.2, 10], 46, pushK(f, 915, 0.002)) }],
  19: [{ f: 970, s: (f) => dolly([9.5, 1.75, 7.95], [7.0, 1.7, 6.65], pushK(f, 970, 0.0035), { fov: 34, roll: 0.03 }) }],
  20: [{ f: 1030, s: (f) => dolly([-0.55, 0.95, 3.6], [-1.1, 0.65, 6.25], pushK(f, 1030, 0.0022, 0.006, 20), { fov: 40 }) },
       { f: F(W.letGo) - 3, dur: 20, s: (f) => dolly([-0.3, 0.7, 3.8], [-0.7, 0.4, 6.0], pushK(f, F(W.letGo) - 3, 0.002), { fov: 40, roll: 0.03 }) }],
  21: [{ f: 1110, s: (f) => dolly([0.45, 0.42, 3.0], [0.4, 0.3, 5.2], pushK(f, 1110, 0.002), { fov: 40 }) },
       { f: F(W.babies2), dur: 30, s: (f) => dolly([0.5, 0.8, 2.6], [0.55, 0.5, 5.8], pushK(f, F(W.babies2), 0.002, 0.005, 20), { fov: 40, roll: -0.03 }) }],
  22: [{ f: 1240, s: (f) => zoom([1.4, 1.3, 5.0], [0.0, 1.0, 16], 40, pushK(f, 1240, 0.002)) }],
  23: [{ f: 1322, s: (f) => dolly([-1.1, 1.5, 5.2], [0.55, 1.35, 8.6], pushK(f, 1322, 0.0025), { fov: 38 }) }],
  24: [{ f: 1365, s: (f) => zoom([-1.6, 3.4, 1.4], [7.5, 0.8, 14], 48, pushK(f, 1365, 0.003)) }],
  25: [{ f: 1388, s: (f) => dolly([2.7, 1.55, 10.6], [0.6, 1.6, 8.6], pushK(f, 1388, 0.003, 0.009, 20), { fov: 36, roll: 0.045 }) }],
  26: [{ f: 1418, s: (f) => dolly([-4.3, 1.5, 3.75], [-8.6, 1.3, 3.8], pushK(f, 1418, 0.003, 0.007, 18), { fov: 40, roll: -0.03 }) }],
  27: [{ f: 1452, s: (f) => zoom([0.3, 1.7, -3], [0, 2.2, 20], 44, pushK(f, 1452, 0.002)) }],
  28: [{ f: 1494, s: (f) => dolly([0.05, 0.34, 0.9], [0.12, 0.26, 4.0], pushK(f, 1494, 0.0022), { fov: 40 }) },
       { f: F(W.shorter) - 6, dur: 18, s: (f) => dolly([0.1, 0.3, 2.0], [0.15, 0.27, 3.1], pushK(f, F(W.shorter) - 6, 0.0025), { fov: 38, roll: 0.03 }) }],
};
/** impact kicks [time s, strength] on punch words */
export const KICKS: [number, number][] = [[W.tail, 0.5], [W.pop, 0.5], [W.plague, 0.4], [W.strike, 0.5], [W.twenty, 0.7], [W.snip, 0.4], [W.ratFarms, 0.7], [W.cancel, 0.5]];
export const { camAt, kickAt } = cameraRig(CAMS, KICKS);

// ---------------- lens ----------------
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: 44, cInf: 12, focus: (f) => [0.15, 0.25, f < F(W.happy) - 2 ? 4.5 : 3.0] },
  { f: 118, cInf: 15, focus: () => [0.15, 0.2, 3.0] },
  { f: 148, cInf: 14, focus: () => [0.15, 0.3, 3.0] },
  { f: 210, cInf: 11, focus: () => [-7.6, 1.55, 2.0] },
  { f: 278, cInf: 12, focus: () => [-5.65, 0.15, 2.65] },
  { f: 350, cInf: 8, focus: () => [1.05, 1.4, 4.0] },
  { f: 376, cInf: 7, focus: () => [-0.1, 1.0, 2.2] },
  { f: 432, cInf: 14, focus: () => [-1.0, 0.28, 4.0] },
  { f: 472, cInf: 7, focus: () => [1.3, 1.4, 10.4] },
  { f: 548, cInf: 11, focus: () => [1.05, 1.4, 10.9] },
  { f: 580, cInf: 9, focus: () => [-8.5, 1.4, 3.9] },
  { f: 652, cInf: 8, focus: () => [7.4, 1.4, 4.9] },
  { f: 748, cInf: 12, focus: () => [7.95, 1.05, 5.1] },
  { f: 800, cInf: 7, focus: () => [7.0, 1.3, 4.0] },
  { f: 842, cInf: 6, focus: () => [7.8, 1.4, 6.6] },
  { f: 885, cInf: 13, focus: () => [7.0, 1.6, 6.6] },
  { f: 915, cInf: 0 },
  { f: 970, cInf: 15, focus: () => [7.0, 1.6, 6.65] },
  { f: 1030, cInf: 11, focus: () => [-1.1, 0.9, 6.3] },
  { f: 1110, cInf: 12, focus: () => [0.4, 0.35, 5.2] },
  { f: 1240, cInf: 5, focus: (f) => [0.0, 1.2, 21 - 2.0 * (f / FPS - 41.33)] },
  { f: 1322, cInf: 10, focus: () => [0.6, 1.5, 8.6] },
  { f: 1365, cInf: 0 },
  { f: 1388, cInf: 14, focus: () => [0.6, 1.6, 8.6] },
  { f: 1418, cInf: 10, focus: () => [-8.4, 1.4, 3.8] },
  { f: 1452, cInf: 0 },
  { f: 1494, cInf: 12, focus: () => [0.15, 0.28, 3.1] },
];
export const dofAt = lens(DOF);
