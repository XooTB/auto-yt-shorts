// STORY. The cast's outfits and the story's own prop / effect drawings (Pen API from engine/toon.ts). Generic effect
// cards (sparkle, poof, steam, smoke, a red cross) are in engine/fxcards.ts. examples/cake/roles.ts has many more:
// crowds generated from palettes, icons, thought bubbles, coin towers, barrels, a poster, a carriage. Animals: engine/animals.ts
// (bird / beast presets; animal() in scenes.ts). Dress the cast from research on the story's era and place.
// Hanoi 1902: the French in white linen and pith helmets; the Vietnamese in the ao (a loose side-fastened tunic, brown,
// indigo or white), loose light trousers, bare feet, the non la palm-leaf hat or the khan xep headwrap.
import { Pen, Outfit, P2, shade, rnd, rrect, ellPts, curve, ratTail, INK } from "./engine/toon";
import { beast, RAT } from "./engine/animals";

// ---------------- outfits ----------------
// hats: "hair" | "cap" | "wig" | "curls" | "bonnet" | "pouf" | "tricorne" | "toque" | "tophat" | "crown" | "fez" | "kufi" | "turban" | "turban_big" | "shako" | "shako_tall" | "galea" | "slouch" | "bush" | "peaked" | "pith" | "conical" | "picture" | null
//   "pith": colonial sun helmet (colour cap, band trim) · "conical": non la (colour cap) · "picture": Edwardian lady's hat
//   (ribbon jewel, hair puffs hair) · "turban" with a dark indigo cap = khan xep headwrap
// items (prop: ["hold", item] | ["raise", item, k] | ["give", item, k]): ... | "tail" | "tails" | "scissors" | "cage" | "poster"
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

const VN_SKIN = ["#e6b88c", "#d9a67c", "#ecc09a"], VN_HAIR = "#1e1a1c", HEADWRAP = "#3e3a5c";
/** the French colonial official (1902): white linen suit, brass buttons, pith helmet, big moustache */
export const OFFICIAL: Outfit = { jacket: "#f3efe4", pants: "#e8e2d4", boots: "#3a2a20", hat: "pith", cap: "#f6f2e8", trim: "#c9bfa6", buttons: "#d9a441", moustache: "#6a4a2c", skin: "#f5d0b0", build: "stout" };
/** a French clerk: dark waistcoat over the shirt, slicked hair, small moustache */
export const CLERK: Outfit = { jacket: "#3e4256", pants: "#5a5a66", boots: "#2a2024", hat: "hair", hair: "#4a3424", buttons: "#c9ccd2", moustache: "#4a3424", skin: "#f5d0b0" };
/** a French lady (1902): long lilac dress, pale bodice, wide picture hat; for the shriek */
export const LADY: Outfit = { jacket: "#eedcef", dress: "#b98cc4", pants: "#3b3f52", boots: "#4a3426", hat: "picture", cap: "#f3ead8", hair: "#8a5a30", jewel: "#7a4a9a", trim: "#fbfaf6", skin: "#f8dcc0" };
/** the French health inspector: khaki drill, belt, pith helmet */
export const INSPECTOR: Outfit = { jacket: "#cdbb8a", pants: "#b4a474", boots: "#3a2a20", hat: "pith", cap: "#e9dfc4", trim: "#9a8a62", belt: "#6a4a2a", buttons: "#8a7448", moustache: "#3a2a20", skin: "#f2cca8" };
/** the Vietnamese rat hunter: brown ao, white trousers, bare feet, non la */
export const HUNTER: Outfit = { jacket: "#8a5e3a", pants: "#ece6d6", boots: "#c99067", hat: "conical", cap: "#ead7a0", skin: VN_SKIN[0], hair: VN_HAIR };
/** a farmer on the rat farm: indigo ao, brown trousers, non la */
export const FARMER: Outfit = { jacket: "#3e4c78", pants: "#7a5e44", boots: "#c99067", hat: "conical", cap: "#e2cf96", skin: VN_SKIN[1], hair: VN_HAIR };
/** the smuggler: dark ao, khan xep headwrap */
export const SMUGGLER: Outfit = { jacket: "#2e2c36", pants: "#5a4a3c", boots: "#b98058", hat: "turban", cap: HEADWRAP, skin: VN_SKIN[1], hair: VN_HAIR };
const AO = ["#8a5e3a", "#3e4c78", "#ece6d6", "#5a4a3c", "#6a7a8a", "#a8784a"], TROUSERS = ["#ece6d6", "#d8d0bc", "#5a4a3c", "#3e4c78"];
/** sewer workers / hunters / crowd from a palette: ao + trousers + non la, headwrap or bare head */
export const WORKERS = (v = 0): Outfit => ({
  jacket: AO[v % 6], pants: TROUSERS[(v + 1) % 4], boots: "#c99067", skin: VN_SKIN[v % 3], hair: VN_HAIR,
  hat: (["conical", "turban", "hair", "conical", "turban"] as const)[v % 5], cap: v % 5 === 1 || v % 5 === 4 ? HEADWRAP : ["#ead7a0", "#e2cf96", "#d9c48a"][v % 3],
});

// ---------------- props ----------------
const PINK = "#f0a2a4", CUT = "#c2525e", STRAW = "#e2c27a", BAMBOO = "#c9a35a", BAMBOO_D = "#94703a", WOOD = "#9a6a42", PORC = "#f7f5ef";
const L0 = -2.1; // upper-left light, as the people
/** a wrapped gift box on a 200 x 200 canvas (base y = 190) */
export const fxGift = (p: Pen) => {
  p.poly([[30, 70], [170, 70], [170, 190], [30, 190]], "#e2453c", 8);
  p.poly([[88, 70], [112, 70], [112, 190], [88, 190]], "#f6c531", 0);
  p.ell(78, 56, 26, 16, "#f6c531", 6); p.ell(122, 56, 26, 16, "#f6c531", 6);
};

/** one severed rat tail from its furry cut end at (x, y): direction ang, the tip curling by `curl` (radians) */
const looseTail = (p: Pen, x: number, y: number, len: number, ang: number, curl: number, w = 13) => {
  const pts: P2[] = [];
  let px = x, py = y;
  for (let k = 0; k <= 16; k++) { const t = k / 16, a = ang + curl * t * t; if (k) { px += Math.cos(a) * len / 16; py += Math.sin(a) * len / 16; } pts.push([px, py]); }
  ratTail(p, pts, w, w / 7);
};

/** 1900 high-tank flush toilet, front view, 400 x 900 canvas, base y = 890: wooden cistern up high, pull chain, pipe,
 *  white pedestal bowl with a wooden seat */
export const fxToilet = (p: Pen) => {
  p.poly([[160, 150], [240, 150], [240, 610], [160, 610]], "#c49a6c", 8);                // wall board the cistern hangs on
  p.band([[200, 170], [200, 600]], "#b9bec6", 22, 5);                                     // flush pipe
  p.poly(rrect(90, 50, 310, 170, 14), WOOD, 9);                                          // cistern
  p.poly([[80, 40], [320, 40], [320, 62], [80, 62]], shade(WOOD, 0.8), 8);
  p.stroke([[110, 110], [290, 110]], 5, shade(WOOD, 0.75));
  for (const x of [110, 290]) p.poly([[x - 10, 170], [x + 10, 170], [x + 4, 205], [x - 4, 205]], shade(WOOD, 0.8), 6); // brackets
  p.band([[270, 150], [352, 168]], "#8a8e98", 10, 3.5, "round");                       // lever + chain
  for (let y = 176; y < 470; y += 16) p.ell(345, y + 8, 4, 8, null, 3.5);
  p.poly(rrect(326, 470, 354, 520, 12), "#e8e2d4", 6);                                   // porcelain pull
  const ped: P2[] = [[150, 700], [250, 700], [238, 820], [280, 880], [120, 880], [162, 820]];
  p.gradFill(ped, PORC, "#c9cdd6", L0); p.inkRing(ped, 9, 1.2);
  const bowl = [...ellPts(200, 640, 140, 80, 0, 180, 0, 24), [60, 620] as P2, [340, 620] as P2];
  p.gradFill(bowl, PORC, "#c9cdd6", L0); p.inkRing(bowl, 10, 1.2);
  p.poly(ellPts(200, 618, 150, 30, 0, 360, 0, 32), "#a8744a", 9);                        // wooden seat ring
  p.ell(200, 616, 104, 16, "#3a2a2e", 0);
  p.arc(200, 640, 120, 60, 25, 80, 5, "#ffffff");
};

/** the bounty poster on a wall, 500 x 700 canvas (no base; hang it): an official notice (tricolour band, pins), a rat
 *  with a red dashed "cut here" line across its tail, then tail = coin. No words. */
export const fxPoster = (p: Pen) => {
  p.poly([[20, 20], [480, 30], [474, 684], [26, 676]], "#efe3c0", 9);
  p.clip([[20, 20], [480, 30], [474, 684], [26, 676]], () => {
    for (const [i, c] of [[0, "#3a5aa8"], [1, "#fbfaf6"], [2, "#c8323a"]] as const) p.poly([[20 + i * 153, 0], [173 + i * 153, 0], [173 + i * 153, 74], [20 + i * 153, 74]], c, 0);
  });
  p.stroke([[22, 76], [478, 84]], 5);
  p.poly([[20, 20], [480, 30], [474, 684], [26, 676]], null, 9);
  for (const [x, y] of [[44, 104], [456, 110], [452, 660], [50, 652]] as const) p.ell(x, y, 9, 9, "#8a8e98", 4);
  p.g.save(); p.g.translate(70, 90); p.g.scale(0.4, 0.4); beast(p, { look: RAT, expr: "stern" }); p.g.restore();
  for (let y = 300; y < 372; y += 18) p.stroke([[194, y], [198, y + 10]], 7, "#c2533c");                           // "cut here"
  p.g.save(); p.g.translate(124, 352); p.g.rotate(-1.2); p.g.scale(0.32, 0.32); p.g.translate(-150, -150); fxScissors(p); p.g.restore();
  { const pts: P2[] = []; for (let k = 0; k <= 20; k++) { const t = k / 20; pts.push([66 + 170 * t, 470 + 34 * Math.sin(t * 6.5) * (0.4 + t)]); } ratTail(p, pts, 26, 3.4); } // a cut tail
  for (const y of [478, 506]) p.poly(rrect(262, y, 318, y + 16, 6), "#c2533c", 5);                              // "="
  p.ell(400, 492, 60, 60, "#f6c531", 8); p.ell(400, 492, 41, 41, null, 4); p.ell(400, 492, 10, 10, "#efe3c0", 4);  // 1 cent coin (holed)
  p.arc(400, 492, 30, 30, 200, 300, 6, "#fff3b0");
  for (const a of [-60, -20, 20]) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); p.stroke([[400 + c * 72, 492 + s * 72], [400 + c * 92, 492 + s * 92]], 6, "#e8a820"); } // shine
};

/** a woven tray of rat tails, 500 x 300 canvas, base y = 288; n = 0 (empty) .. 3 (a heap) */
export const fxTailTray = (p: Pen, n: number) => {
  const rim = ellPts(250, 210, 230, 52, 0, 360, 0, 48);
  p.gradFill(rim, STRAW, shade(STRAW, 0.72), L0); p.inkRing(rim, 9, 1.2);
  p.ell(250, 204, 200, 38, shade(STRAW, 0.82), 6);
  p.clip(ellPts(250, 204, 200, 38, 0, 360, 0, 40), () => { for (let k = -5; k <= 5; k++) p.stroke([[250 + k * 36, 160], [250 + k * 36 + 14, 250]], 3, shade(STRAW, 0.68)); });
  const k = Math.max(0, Math.min(3, Math.round(n))), count = [0, 5, 12, 22][k];
  if (k >= 2) {   // the heap's body: a pink tangle mound sitting in the tray
    const m = [...ellPts(250, 214, 190, 34, 0, 180, 0, 20), ...curve([60, 214], [250, 214 - 70 * (k - 1.2)], [440, 214], 20)];
    p.gradFill(m, "#f0a2a4", "#c97c84", L0); p.inkRing(m, 6, 1.2);
  }
  const inside = ellPts(250, 204, 200, 38, 0, 360, 0, 40);
  for (let i = 0; i < count; i++) {
    const r = rnd(4, i), h = k >= 2 ? 60 * (k - 1) * (1 - Math.abs(r - 0.5) * 1.8) * rnd(6, i) : 0;
    const draw = () => looseTail(p, 90 + 300 * r, 205 + 20 * rnd(5, i) - h, 110 + 60 * rnd(7, i), (rnd(8, i) < 0.5 ? 0.1 : Math.PI - 0.1) + (rnd(10, i) - 0.5), (rnd(9, i) - 0.5) * 5, 10);
    if (k < 2) p.clip(inside, draw); else draw();
  }
  const front = ellPts(250, 210, 230, 52, 20, 160, 0, 24);
  p.poly([...front, ...ellPts(250, 236, 228, 52, 160, 20, 0, 24)], STRAW, 8);   // front lip over the tails
  for (let k = 0; k < 9; k++) p.stroke([[60 + k * 48, 255 + 14 * Math.sin(k / 2.6)], [80 + k * 48, 276 + 6 * Math.sin(k / 2.6)]], 3, shade(STRAW, 0.7));
};

/** a basket of rat tails, front view, 400 x 400 canvas, base y = 382; n = 0 (empty) .. 3 (heaped over the rim) */
export const fxTailBasket = (p: Pen, n: number) => {
  const k = Math.max(0, Math.min(3, Math.round(n)));
  if (k > 0) {   // tails stand in the basket: roots hidden behind the front, tips sticking out and drooping
    const cnt = [0, 3, 10, 16][k];
    for (let i = 0; i < cnt; i++) {
      const r = (i + 0.5) / cnt, x = 80 + 240 * r + 20 * (rnd(11, i) - 0.5), ang = -1.57 + (r - 0.5) * 1.6;
      looseTail(p, x, 240, 110 + 30 * k + 40 * rnd(13, i), ang, (r < 0.5 ? -1 : 1) * (1.6 + rnd(14, i)), 11);
    }
    if (k >= 2) {   // the heap's body
      const m = [[60, 190] as P2, ...curve([60, 190], [200, 190 - 90 * (k - 1.3)], [340, 190], 20)];
      p.gradFill(m, "#f0a2a4", "#c97c84", L0); p.inkRing(m, 6, 1.2);
    }
    if (k >= 2) for (let i = 0; i < (k - 1) * 9; i++) {   // a tangle heaped above the rim
      const x = 80 + 240 * rnd(15, i), y = 178 - (k - 1) * 30 * (1 - Math.abs(x - 200) / 140) * rnd(16, i);
      looseTail(p, x, y, 120 + 40 * rnd(17, i), rnd(18, i) < 0.5 ? 0.15 : Math.PI - 0.15, (rnd(19, i) - 0.5) * 4, 11);
    }
  }
  const body: P2[] = [[50, 180], [350, 180], [318, 382], [82, 382]];
  p.gradFill(body, STRAW, shade(STRAW, 0.7), L0);
  p.clip(body, () => { for (let y = 200; y < 390; y += 26) p.stroke([[40, y], [360, y]], 4, shade(STRAW, 0.72)); for (let x = 70; x < 340; x += 36) p.stroke([[x, 180], [x + (x - 200) * 0.1, 390]], 3, shade(STRAW, 0.8)); });
  p.inkRing(body, 9, 1.2);
  p.band([[44, 182], [356, 182]], shade(STRAW, 0.88), 18, 5, "round");
  if (k >= 3) for (let i = 0; i < 4; i++) { const x = 80 + i * 75; looseTail(p, x, 176, 90 + 20 * (i % 2), 1.45 + (i - 1.5) * 0.12, (i % 2 ? 1 : -1) * 1.2, 11); } // draping over the front
};

/** one bamboo rat cage, front view, (x0, y0)-(x1, y1); `rat` = a pair of eyes and ears inside */
const cage = (p: Pen, x0: number, y0: number, x1: number, y1: number, rat: boolean) => {
  p.poly(rrect(x0, y0, x1, y1, 10), "#4a3a34", 8);
  if (rat) {
    const cx = (x0 + x1) / 2 + 6, cy = y1 - 34;
    for (const d of [-1, 1]) { p.ell(cx + d * 26, cy - 28, 17, 18, "#8e7d78", 5); p.ell(cx + d * 26, cy - 26, 10, 11, PINK, 0); }
    p.ell(cx, cy, 36, 30, "#a8968e", 6);
    for (const d of [-1, 1]) p.ell(cx + d * 12, cy - 6, 3.5, 5, INK, 0);
    p.ell(cx, cy + 16, 7, 5, "#e8848c", 3);
  }
  for (let x = x0 + 20; x < x1 - 8; x += 24) p.band([[x, y0 + 6], [x, y1 - 6]], BAMBOO, 7, 2.5);
  for (const y of [y0 + 10, y1 - 10]) p.band([[x0 + 4, y], [x1 - 4, y]], BAMBOO_D, 12, 3);
  p.poly(rrect(x0, y0, x1, y1, 10), null, 8);
  p.ell((x0 + x1) / 2, y0 - 10, 22, 12, null, 6, 180, 360);                      // carry loop
};

/** a stack of rat cages (two below, one on top), 500 x 500 canvas, base y = 488 */
export const fxCage = (p: Pen) => {
  cage(p, 30, 320, 240, 488, true); cage(p, 260, 320, 470, 488, false); cage(p, 130, 150, 360, 318, true);
};

/** a two-wheeled hand cart with rat cages under a heap of straw (a tail sneaks out), 900 x 600 canvas, base y = 590 */
export const fxCart = (p: Pen) => {
  p.band([[600, 400], [870, 306]], shade(WOOD, 0.8), 18, 6, "round");             // far shaft / handle
  cage(p, 150, 220, 320, 360, true); cage(p, 340, 240, 500, 360, false);
  const straw: P2[] = [...curve([90, 370], [300, 170], [620, 350], 20), [620, 372], [90, 372]];
  p.clip(straw, () => p.poly([[0, 0], [900, 0], [900, 600], [0, 600]], STRAW, 0));
  p.clip([[0, 0], [900, 0], [900, 300], [0, 300]], () => { cage(p, 150, 220, 320, 360, true); });  // a cage peeks out on top
  p.poly(straw, null, 8);
  for (let i = 0; i < 14; i++) { const x = 120 + 470 * rnd(21, i), y = 300 + 60 * rnd(22, i) - (x > 200 && x < 520 ? 50 : 0); p.stroke([[x, y], [x + 26 * (rnd(23, i) - 0.5), y - 24]], 4, shade(STRAW, 0.7)); }
  const bed: P2[] = [[70, 360], [660, 360], [640, 440], [90, 440]];
  p.gradFill(bed, WOOD, shade(WOOD, 0.7), L0); p.inkRing(bed, 9, 1.2);
  for (const y of [385, 412]) p.stroke([[85, y], [650, y]], 4, shade(WOOD, 0.7));
  looseTail(p, 560, 344, 170, 0.35, 2.6, 14);   // a live rat's tail sneaks out of the straw and hangs over the side
  const wheel = (x: number) => {
    p.ell(x, 500, 88, 88, shade(WOOD, 0.85), 9); p.ell(x, 500, 66, 66, "#cfe0f0", 0); p.ell(x, 500, 66, 66, null, 5);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; p.band([[x, 500], [x + Math.cos(a) * 64, 500 + Math.sin(a) * 64]], WOOD, 8, 2.5); }
    p.ell(x, 500, 16, 16, "#4a3a34", 5);
  };
  p.band([[70, 446], [640, 446], [884, 326]], WOOD, 18, 6, "round");               // near shaft: under the bed, out to the handle
  wheel(360);
  p.band([[120, 440], [120, 586]], shade(WOOD, 0.8), 14, 5, "round");             // rest leg
};

/** big iron shears on their own (a cut-tail prop), 300 x 300 canvas, centred: blades crossing in an X, ring handles */
export const fxScissors = (p: Pen) => {
  for (const sd of [-1, 1]) {
    const tip: P2 = [150 - sd * 92, 22], piv: P2 = [150, 150], ring: P2 = [150 + sd * 56, 230];
    const dx = tip[0] - piv[0], dy = tip[1] - piv[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
    p.poly([[piv[0] + nx * 22, piv[1] + ny * 22], tip, [piv[0] - nx * 14, piv[1] - ny * 14], [ring[0] - sd * 10, ring[1] - 22], [ring[0] + sd * 8, ring[1] - 26]], sd > 0 ? "#dfe3ea" : "#c2c8d2", 7);
    p.stroke([[piv[0] + dx * 0.2 + nx * 6, piv[1] + dy * 0.2 + ny * 6], [piv[0] + dx * 0.8 + nx * 3, piv[1] + dy * 0.8 + ny * 3]], 4, "#ffffff");
    p.line(ellPts(ring[0], ring[1] + 14, 32, 28, 0, 360, 0, 32), "#4a4a56", 13);
  }
  p.ell(150, 150, 11, 11, "#8a8e98", 5);
};