// STORY. The cast's outfits and the story's own prop / effect drawings (Pen API from engine/toon.ts). Generic effect
// cards (sparkle, poof, steam, smoke, a red cross) are in engine/fxcards.ts. examples/cake/roles.ts has many more:
// crowds generated from palettes, icons, thought bubbles, coin towers, barrels, a poster, a carriage. Animals: engine/animals.ts
// (bird / beast presets; animal() in scenes.ts). Dress the cast from research on the story's era and place.
import { Pen, Outfit, shade } from "./engine/toon";

// ---------------- outfits ----------------
// hats: "hair" | "cap" | "wig" | "curls" | "bonnet" | "pouf" | "tricorne" | "toque" | "tophat" | "crown" | "fez" | "kufi" | "turban" | "turban_big" | "shako" | "shako_tall" | "galea" | "slouch" | "bush" | "peaked" | null
// build: "adult" | "stout" | "kid"
export const HERO: Outfit = { jacket: "#3f6fb5", pants: "#3b3f52", boots: "#4a3426", hat: "cap", cap: "#e2453c", skin: "#f5d0b0" };
export const FRIEND: Outfit = { jacket: "#d9a441", dress: "#d9a441", pants: "#3b3f52", boots: "#5a3b2a", hat: "bonnet", skin: "#ecc09a", build: "adult" };
const COATS = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7a5a3a"];
/** passers-by from a palette, so a crowd never repeats exactly */
export const townsfolk = (v = 0): Outfit => ({
  jacket: COATS[v % 6], pants: ["#5a4a3a", "#3b3f52", "#6a5a44"][v % 3], boots: "#3a2a20", skin: ["#f5d0b0", "#ecc09a", "#d9a67c"][v % 3],
  hat: (["hair", "cap", "hair", "bonnet"] as const)[v % 4], cap: "#5a4a3a", hair: ["#5a3b2a", "#2c211e", "#8a5a30"][v % 3],
  dress: v % 4 === 3 ? shade(COATS[v % 6], 1.1) : undefined,
});

// ---------------- props ----------------
/** a wrapped gift box on a 200 x 200 canvas (base y = 190) */
export const fxGift = (p: Pen) => {
  p.poly([[30, 70], [170, 70], [170, 190], [30, 190]], "#e2453c", 8);
  p.poly([[88, 70], [112, 70], [112, 190], [88, 190]], "#f6c531", 0);
  p.ell(78, 56, 26, 16, "#f6c531", 6); p.ell(122, 56, 26, 16, "#f6c531", 6);
};
