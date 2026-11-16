// STORY. Timeline of "Let Them Eat Brioche": shots timed to the voice words (voice/words.json), where everyone
// stands, the camera keys, impact kicks and lens blur per beat. The machinery is in engine/timeline.ts.
// The engine reads: FPS, TOTAL, FLASH_AT, SHOTS, layersAt, camAt, dofAt.
import { FPS, V3, ShotDef as Def, Key, Dof, shotLayers, cameraRig, lens, pushK, dolly, zoom } from "./engine/timeline";
import type { LightName } from "./engine/lights";
import type { SetName } from "./sets";
export { FPS };
export const TOTAL = 1830;

// ---------------- shots ----------------
export type Light = LightName;
export type ShotDef = Def<SetName>;
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 140, light: "day", place: "vienna", sunAz: 120, sunEl: 44 },        // hook: the little girl
  { id: 2, a: 140, b: 310, light: "golden", place: "village", sunAz: 140, sunEl: 14 },     // Rousseau writes
  { id: 3, a: 310, b: 374, light: "day", place: "vienna", sunAz: 125, sunEl: 40 },       // far away in Vienna
  { id: 4, a: 374, b: 476, light: "storm", place: "village" },                            // the hailstorm
  { id: 5, a: 476, b: 620, light: "day", place: "paris", sunAz: 130, sunEl: 46 },        // bread prices, the worker
  { id: 6, a: 620, b: 692, light: "day", place: "paris", sunAz: 120, sunEl: 44 },        // the family's table
  { id: 7, a: 692, b: 778, light: "day", place: "paris", sunAz: 125, sunEl: 44 },        // the rumour
  { id: 8, a: 778, b: 812, light: "day", place: "paris", sunAz: 125, sunEl: 44 },        // Paris boils
  { id: 9, a: 812, b: 935, light: "day", place: "paris", sunAz: 130, sunEl: 46 },        // highest price of the century
  { id: 10, a: 935, b: 1012, light: "golden", place: "bastille", sunAz: 145, sunEl: 16 }, // storming the Bastille
  { id: 11, a: 1012, b: 1068, light: "golden", place: "bastille", sunAz: 165, sunEl: 34 },// seven prisoners
  { id: 12, a: 1068, b: 1205, light: "golden", place: "bastille", sunAz: 140, sunEl: 16 },// the gunpowder
  { id: 13, a: 1205, b: 1294, light: "day", place: "versailles", sunAz: 125, sunEl: 44 },// the queen = the girl
  { id: 14, a: 1294, b: 1362, light: "day", place: "versailles", sunAz: 125, sunEl: 44 },// never said it
  { id: 15, a: 1362, b: 1448, light: "day", place: "paris", sunAz: 120, sunEl: 44 },     // the poster
  { id: 16, a: 1448, b: 1490, light: "day", place: "paris", sunAz: 120, sunEl: 44 },     // they believed it
  { id: 17, a: 1490, b: 1612, light: "day", place: "versailles", sunAz: 130, sunEl: 40 },// the march
  { id: 18, a: 1612, b: TOTAL, light: "golden", place: "paris", sunAz: 145, sunEl: 14 },  // the baker, the baker's wife...
];
/** crossfades (frames) at time / place changes; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 3: 8, 4: 8, 5: 8, 10: 8, 13: 8, 15: 8, 17: 8, 18: 8 };
export const FLASH_AT = 138;
export const { shotAt, layersAt } = shotLayers(SHOTS, XFADE);

// ---------------- staging (shared by the cast, the sets and the cameras) ----------------
const T = (f: number) => f / FPS;
export const GIRL_AT: V3 = [0, 0, 3];
export const DESK_AT: V3 = [-30, 0, 3.4];
export const ROUSSEAU_AT: V3 = [-30, 0.36, 3.95];
export const FARMER_AT: V3 = [2.2, 0, 6.2];
export const BAKERY_X = 0, TABLE_X = -14, POSTER_X = 12;
export const WORKER_AT: V3 = [0.9, 0, 6.3], BAKER_AT: V3 = [-0.55, 0, 8.45];
export const RUMOUR_X = 6.2;
export const GATE: V3 = [0, 0, 30];
export const BARRELS: V3 = [12, 0, 20];
export const QUEEN_AT: V3 = [0, 0, 4];
/** the royal carriage rolls toward -x (screen right when looking +z) */
export const carX = (t: number) => 9 - 1.1 * (t - 53.7);
export const CAR_Z = 3.6;
/** word times (s) the picture reacts to */
export const W = {
  blamed: 1.03, line: 1.71, played: 3.11, rousseau: 6.07, princess: 6.89, brioche: 9.19, nine: 11.93,
  hailstorm: 14.31, flattens: 14.75, bread: 15.92, climb: 16.52, earns: 17.59, loaf: 19.25, fourteen: 19.93, every: 21.66,
  rumour: 23.35, queenSaid: 24.31, cake: 24.93, boils: 26.31, breadHits: 29.48, century: 30.66, storms: 32.48,
  luckily: 33.78, seven: 34.66, unluckily: 35.67, also: 37.19, barrels: 38.57, gunpowder: 39.35,
  andQueen: 40.22, littleGirl: 41.2, marie: 42.42, never: 43.33, brioche2: 44.33, notCake: 44.87,
  quote: 45.69, pinned: 46.51, hated: 47.35, hungry: 48.44, believed: 48.96, october: 49.86, thousands: 50.78,
  versailles: 52.3, dragged: 53.97, baker: 56.97, wife: 57.63, boy: 58.61,
};

// ---------------- camera ----------------
const [RX, , RZ] = ROUSSEAU_AT;
export const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: (f) => dolly([0.55, 1.08, 0.35], [0, 0.86, 3], pushK(f, 0, 0.003), { fov: 38, roll: -0.02 }) },
    { f: 51, cut: true, s: (f) => dolly([-0.35, 0.96, 1.75], [0, 0.88, 3], pushK(f, 51, 0.002, 0.006, 30), { fov: 36, roll: 0.035 }) }, // "line"
  ],
  2: [
    { f: 140, s: (f) => dolly([RX + 1.5, 1.55, 0.9], [RX, 1.15, RZ], pushK(f, 140, 0.0022), { fov: 40 }) },
    { f: 198, dur: 26, s: (f) => dolly([RX + 0.9, 1.9, 0.3], [RX - 0.3, 1.78, RZ], pushK(f, 198, 0.002), { fov: 42, roll: -0.03 }) }, // "great princess"
    { f: 274, cut: true, s: (f) => dolly([RX - 0.85, 2.1, 1.7], [RX - 0.45, 2.1, RZ], pushK(f, 274, 0.002, 0.006, 30), { fov: 40, roll: 0.035 }) }, // "let them eat brioche"
  ],
  3: [{ f: 310, s: (f) => zoom([5, 3.0, -11], [0.6, 4.2, 24], 40, pushK(f, 310, 0.003)) }],
  4: [
    { f: 374, s: (f) => dolly([0.9, 1.45, -1.8], [1.7, 1.15, 7], pushK(f, 374, 0.0024), { fov: 42 }) },
    { f: 440, dur: 14, s: (f) => dolly([1.0, 1.25, -0.6], [1.8, 0.85, 7], pushK(f, 440, 0.002), { fov: 42, roll: 0.035 }) }, // "flattens"
  ],
  5: [
    { f: 476, s: (f) => dolly([0.55, 1.42, 4.7], [0.05, 1.22, 7.5], pushK(f, 476, 0.003), { fov: 38 }) },
    { f: 516, cut: true, s: (f) => dolly([0.75, 1.62, 2.4], [0.2, 1.35, 7.2], pushK(f, 516, 0.002), { fov: 40, roll: -0.025 }) },  // "A worker"
    { f: 575, dur: 20, s: (f) => dolly([0.6, 1.62, 2.9], [0.2, 1.4, 7.3], pushK(f, 575, 0.002), { fov: 40, roll: 0.03 }) },       // "one loaf"
  ],
  6: [{ f: 620, s: (f) => dolly([TABLE_X + 0.6, 1.75, 1.3], [TABLE_X, 1.12, 6.4], pushK(f, 620, 0.0028), { fov: 40 }) }],
  7: [
    { f: 692, s: (f) => dolly([RUMOUR_X + 0.6, 1.9, -1.6], [RUMOUR_X, 1.6, 5.5], pushK(f, 692, 0.0025), { fov: 42 }) },
    { f: 727, cut: true, s: (f) => dolly([RUMOUR_X + 0.3, 2.0, 1.5], [RUMOUR_X, 2.2, 5.6], pushK(f, 727, 0.002, 0.005, 30), { fov: 40, roll: 0.03 }) }, // "the queen said"
  ],
  8: [{ f: 778, s: (f) => dolly([RUMOUR_X, 0.95, 2.1], [RUMOUR_X, 1.75, 5.6], pushK(f, 778, 0.002, 0.008, 20), { fov: 44, roll: -0.04 }) }],
  9: [
    { f: 812, s: (f) => dolly([0.45, 1.35, 5.0], [0.12, 1.25, 7.5], pushK(f, 812, 0.0025), { fov: 38 }) },
    { f: 880, dur: 36, s: (f) => dolly([1.1, 2.1, 2.6], [0.3, 2.65, 7.5], pushK(f, 880, 0.0015), { fov: 46, roll: 0.03 }) }, // "bread hits ... century"
  ],
  10: [{ f: 935, s: (f) => zoom([3, 1.9, -7], [-2, 6.5, 28], 46, pushK(f, 935, 0.0028)) }],
  11: [{ f: 1012, s: (f) => dolly([1.2, 2.2, 15.5], [0, 2.1, 27], pushK(f, 1012, 0.0028), { fov: 40, roll: -0.02 }) }],
  12: [
    { f: 1068, s: (f) => dolly([BARRELS[0] - 1.6, 1.65, 14.3], [BARRELS[0], 1.5, 19.6], pushK(f, 1068, 0.0025), { fov: 40, roll: 0.03 }) },
    { f: 1124, cut: true, s: (f) => zoom([BARRELS[0] - 7, 3.2, 8.5], [BARRELS[0], 2.6, 21], 44, pushK(f, 1124, 0.0018)) },  // "it also held"
    { f: 1176, dur: 12, s: (f) => ({ ...zoom([BARRELS[0] - 7, 3.2, 8.5], [BARRELS[0], 2.6, 21], 44, pushK(f, 1124, 0.0018) * pushK(f, 1176, 0.004)), roll: -0.035 }) }, // "gunpowder"
  ],
  13: [
    { f: 1205, s: (f) => dolly([0.5, 1.62, 0.9], [0, 1.55, 4], pushK(f, 1205, 0.0025), { fov: 40 }) },
    { f: 1230, dur: 14, s: (f) => dolly([0.35, 1.08, 1.5], [0, 0.95, 4], pushK(f, 1230, 0.002), { fov: 40, roll: 0.02 }) },   // "that little girl"
    { f: 1271, cut: true, s: (f) => dolly([-0.4, 1.72, 1.9], [0, 1.62, 4], pushK(f, 1271, 0.002, 0.006, 25), { fov: 38, roll: 0.035 }) }, // "Marie Antoinette"
  ],
  14: [{ f: 1294, s: (f) => dolly([0, 1.68, 0.9], [0, 1.62, 4], pushK(f, 1294, 0.002), { fov: 44 }) }],
  15: [{ f: 1362, s: (f) => dolly([POSTER_X + 0.35, 2.0, 6.5], [POSTER_X, 2.1, 10.9], pushK(f, 1362, 0.0028), { fov: 40 }) }],
  16: [{ f: 1448, s: (f) => dolly([POSTER_X + 0.45, 1.75, 3.0], [POSTER_X, 1.6, 9.2], pushK(f, 1448, 0.003), { fov: 42, roll: -0.03 }) }],
  17: [
    { f: 1490, s: (f) => zoom([15, 3.0, -12], [1, 3.0, 18], 40, pushK(f, 1490, 0.0022)) },
    { f: 1556, dur: 34, s: (f) => zoom([11, 5.5, -15], [0, 7.5, 32], 44, pushK(f, 1556, 0.0018)) },  // "to Versailles"
  ],
  18: [
    { f: 1612, s: (f) => dolly([carX(T(f)) - 4.5, 3.2, -8.5], [carX(T(f)), 1.7, CAR_Z + 1], pushK(f, 1612, 0.0015), { fov: 42 }) },
    { f: 1700, cut: true, s: (f) => dolly([carX(T(f)) + 0.62, 2.0, CAR_Z - 4.1], [carX(T(f)) + 0.6, 1.55, CAR_Z + 0.28], pushK(f, 1700, 0.0016), { fov: 46, roll: -0.02 }) }, // "the baker"
    { f: 1776, dur: 48, s: (f) => dolly([carX(T(f)) - 2.5, 5.8, -9], [carX(T(f)), 2.6, CAR_Z + 3], 1, { fov: 46 }) }, // crane out
  ],
};

// impact kicks [time s, strength]: the image offset flips sign every frame and decays to 0 in 7 f
export const KICKS: [number, number][] = [[W.flattens, 0.8], [W.loaf + 0.6, 0.4], [W.cake, 0.5], [W.boils, 0.9], [W.century, 0.7], [W.storms, 0.9],
  [W.gunpowder, 0.8], [W.littleGirl, 0.4], [W.marie, 0.5], [W.notCake + 0.1, 0.5], [W.quote, 0.4], [W.pinned, 0.5], [W.hated, 0.6],
  [W.baker, 0.4], [W.wife, 0.4], [W.boy + 0.1, 0.5]];
export const { camAt, kickAt } = cameraRig(CAMS, KICKS);

// ---------------- lens: depth of field ----------------
/** cInf = blur-disc radius in px at 1080x1920 for things at infinity; 0 = all sharp. focus = world point (else the look point). */
export const DOF: Dof[] = [
  { f: 0, cInf: 13, focus: () => [0, 0.86, 3] },
  { f: 140, cInf: 9, focus: () => [RX, 1.5, RZ] },
  { f: 274, cInf: 12, focus: () => [RX, 2.0, RZ] },
  { f: 310, cInf: 0 },                                  // Vienna wide
  { f: 374, cInf: 7, focus: () => FARMER_AT.map((v, i) => (i === 1 ? 1.4 : v)) as V3 },
  { f: 476, cInf: 13, focus: () => [0, 1.2, 7.5] },
  { f: 516, cInf: 10, focus: () => [0.4, 1.4, 7.0] },
  { f: 620, cInf: 10, focus: () => [TABLE_X, 1.2, 6.6] },
  { f: 692, cInf: 6, focus: () => [RUMOUR_X, 1.5, 5.2] },
  { f: 727, cInf: 11, focus: () => [RUMOUR_X, 2.0, 5.6] },
  { f: 778, cInf: 10, focus: () => [RUMOUR_X, 1.6, 5.0] },
  { f: 812, cInf: 13, focus: () => [0.1, 1.25, 7.5] },
  { f: 880, dur: 30, cInf: 8, focus: () => [0.3, 2.4, 7.6] },
  { f: 935, cInf: 0 },                                  // Bastille wide
  { f: 1012, cInf: 7, focus: () => [0, 1.4, 25.5] },
  { f: 1068, cInf: 10, focus: () => [BARRELS[0], 1.5, 18.6] },
  { f: 1124, cInf: 0 },
  { f: 1205, cInf: 12, focus: () => [0, 1.55, 4] },
  { f: 1230, dur: 14, cInf: 12, focus: () => [0, 0.9, 4] },
  { f: 1271, cInf: 13, focus: () => [0, 1.6, 4] },
  { f: 1294, cInf: 11, focus: () => [0, 1.6, 4] },
  { f: 1362, cInf: 9, focus: () => [POSTER_X, 2.0, 10.9] },
  { f: 1448, cInf: 10, focus: () => [POSTER_X, 1.55, 8.4] },
  { f: 1490, cInf: 0 },                                 // the march
  { f: 1612, cInf: 0 },
  { f: 1700, cInf: 11, focus: (f) => [carX(T(f)) + 0.6, 1.6, CAR_Z + 0.28] },
  { f: 1776, dur: 40, cInf: 0 },
];
export const dofAt = lens(DOF);
