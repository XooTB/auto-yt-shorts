// Light presets per time of day. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// Field names follow lighting.md 9.1 exactly (the CHAR and POST agents read them); values are tuned on renders.
// Where the values come from (labels only; change a value only with the user's OK + bin/style_check.sh --update):
// - day, golden: the TARGETS are reference measurements (references/reports/: sky top / horizon, fog = horizon,
//   golden backlight, violet-blue shade, luma and chroma); the numbers that hit them were tuned on the bridge
//   short's river-valley renders (4 verifier rounds) and are the style for every story, not a river setting.
// - storm: added for the cake short's hailstorm; night: added later as a cartoon moonlight. Both are story-made
//   presets, not measured from the reference: fine to reuse, check them against the reference look when you do.
// - LOOK.water is any open water (river, sea, pond, harbour); a set without water simply never shows it.
type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards (cast.ts)
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string; // depth.md 6.5
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;         // three lights (unpatched mats only)
  bias: number; normalBias: number;
};
export type LightName = "day" | "golden" | "storm" | "night";
export const LIGHTS: Record<LightName, LightPreset> = {
  day: {
    az: 75, el: 48,
    lit: [1.58, 1.5, 1.33], shade: [0.3, 0.29, 0.36], lift: [0.05, 0.06, 0.11], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.94, 0.92], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.90, 0.96],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#b8d0ec", fogNear: 25, fogFar: 300, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    az: 6, el: 7,
    lit: [1.45, 0.84, 0.44], shade: [0.17, 0.17, 0.3], lift: [0.04, 0.06, 0.17], lambert: 0.35, sideK: 0.82, term: 0.07,
    charTint: [1.0, 0.78, 0.56], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.85, 0.80, 0.95],
    blob: [0.75, 0.74, 0.9], actorShadow: true,
    top: "#6a4f8c", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#efb489", fogNear: 50, fogFar: 380, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 5.5, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
  },
  storm: { // overcast / storm (made for the cake short's 1788 hailstorm): flat grey light, low contrast, cool
    az: 60, el: 42,
    lit: [1.12, 1.13, 1.18], shade: [0.42, 0.44, 0.52], lift: [0.06, 0.07, 0.1], lambert: 0.3, sideK: 0.84, term: 0.25,
    charTint: [0.9, 0.92, 0.98], charShade: 0.88, charGrad: 0.06, bodyGrad: 0.18, sideTint: [0.9, 0.92, 0.98],
    blob: [0.62, 0.62, 0.66], actorShadow: false,
    top: "#5a6474", hor: "#a8b0bc", skyCurve: [0.0, 0.5, 0.6], fog: "#9aa2ae", fogNear: 14, fogFar: 190, sunDisc: "#000000",
    sunCol: "#e6ecf4", sunI: 1.6, sky: "#c4ccd8", ground: "#7a7468", hemiI: 0.7,
    bias: -0.00025, normalBias: 0.015,
  },
  night: { // cartoon moonlight: deep blue sky, cool blue key from a high moon, readable faces (no black night)
    az: 120, el: 40,
    lit: [0.36, 0.45, 0.82], shade: [0.07, 0.085, 0.2], lift: [0.015, 0.025, 0.075], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [0.62, 0.7, 0.95], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.2, sideTint: [0.66, 0.72, 0.98],
    blob: [0.5, 0.52, 0.66], actorShadow: false,
    top: "#0b1430", hor: "#2a3f6e", skyCurve: [0.0, 0.5, 0.6], fog: "#22355f", fogNear: 20, fogFar: 240, sunDisc: "#dfe8ff",
    sunCol: "#c8d8ff", sunI: 1.6, sky: "#5a70a8", ground: "#2a2c48", hemiI: 0.5,
    bias: -0.00025, normalBias: 0.015,
  },
};

/** world-only look per light (sky stops by elevation in degrees, water colours, cloud palette). All colours are
 *  ON-SCREEN targets under the current PBR-Neutral tone map; world.ts pre-inverts the tone map (shade.ts untone). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };                         // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                                                 // shade.ts uBounce: albedo x bounce on shaded faces turned to the lens
  sat: number;                                                // shade.ts uSat: world albedo saturation (1 = as painted)
  cloud: { lit: string; mid: string; shade: string };
};
export const LOOK: Record<LightName, WorldLook> = {
  day: {
    // depth.md 2.2: horizon #9fb6e6 just above the skyline, upper sky #5e93d9 at ~20 deg (grade: frame top #5997e2)
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.2,
  },
  golden: {
    // sunset, not dusk: #ffd08a horizon, peach/orange through ~10 deg, warm rose at 20, muted warm mauve only near the top
    // (the golden grade adds ~+11/255 blue to shadows/mids, so these lean warm)
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
  },
  storm: {
    sky: { c: ["#a9b0ba", "#98a0ac", "#848c9a", "#727a88", "#5c6472"], e: [0, 3, 8, 16, 40] },
    water: { near: "#4a6a7a", mid: "#3a5a6a", far: "#5a6a7a", crest: "#a8b8c0", trough: "#2a3a4a", glint: "#dde4ea", shade: [0.6, 0.62, 0.7] },
    cloud: { lit: "#c4c9d2", mid: "#9aa1ae", shade: "#6c7484" },
    bounce: [0, 0, 0],
    sat: 0.95,
  },
  night: {
    sky: { c: ["#2a3f6e", "#1f3262", "#172852", "#111e42", "#0a1330"], e: [0, 3, 8, 16, 40] },
    water: { near: "#1a3a6a", mid: "#16305a", far: "#2a4878", crest: "#8aa8d8", trough: "#0e1e3e", glint: "#e8f0ff", shade: [0.5, 0.56, 0.8] },
    cloud: { lit: "#56689a", mid: "#3c4a78", shade: "#28325a" },
    bounce: [0, 0, 0],
    sat: 0.82,
  },
};
