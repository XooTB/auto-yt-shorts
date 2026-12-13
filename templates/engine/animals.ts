// Animals for any story: two parametric side-view drawings in the house style (plum ink, two-tone fills, deadpan
// eyes, no blush), plus presets. A story that needs one animal tunes a preset; a very different creature is drawn in
// the story's roles.ts with the same Pen API (the emu short's fxEmu was the first, and `bird` grew out of it).
//   bird(p, o)   long-legged / long-necked bird, canvas BIRD_W x BIRD_H, feet on y = 890, facing screen right
//                presets: EMU, OSTRICH, GOOSE, HEN, HERON
//   beast(p, o)  four-legged animal, canvas BEAST_W x BEAST_H, feet on y = 690, facing screen right
//                presets: DOG, HORSE, COW, CAMEL, SHEEP, PIG, CAT, LION
//   animal(out, key, kind, opts, x, y, z, metres, dir, shadow)  puts one on the stage (scenes.ts): a mirrored card for
//                dir = -1, a ground shadow, the key built from the options (quantised, so the canvas pool reuses it)
// Lessons from the shorts (learnings/picture.md): a side-view animal that must also look at the lens keeps the same
// body and turns only the head (bird `face`); mirror the whole card for the other direction; runners next to a vehicle
// go on the lens side of it.
import { Pen, P2, INK, mul, rad, rnd, curve, blobPts, thickAngle, ellPts } from "./toon";
import { Stage, prop, blob, fkey, q } from "./stage";

const TWO = Math.PI * 2;
const L0 = rad(-120);   // default 2D light direction (upper left), as the emu used

// ---------------------------------------------------------------- birds
export const BIRD_W = 700, BIRD_H = 900;
export type BirdLook = {
  body: string; body2: string; neck: string; head?: string; leg: string; beak: string;
  /** body radius x / y in design units (emu 150 / 104) */ bodyR?: [number, number];
  /** 0.3 (goose, hen) .. 1 (emu, ostrich): leg length */ legs?: number;
  /** neck length in units (emu 290) */ neckLen?: number;
  /** thickness of the neck line (emu 50) */ neckW?: number;
  /** beak length (emu 58) and depth (emu 13) */ beakL?: number; beakD?: number;
  /** shaggy fringe and feather strokes on the body (emu, ostrich) */ shaggy?: boolean;
  /** 0 = none, else the number of head plumes / comb lobes */ crest?: number; crestCol?: string;
  /** 0 = three forward toes (most birds), 1 = webbed foot (goose, duck) */ webbed?: boolean;
  tail?: "droop" | "up" | "plume";
};
export type BirdOpts = {
  /** stride phase 0..1 */ phase?: number;
  /** 0 = standing / walking, 1 = full run (longer stride, body pitched forward) */ run?: number;
  /** 0 = head up, 1 = beak at the ground */ peck?: number;
  eye?: "calm" | "alert" | "smug" | "shock";
  /** head turned to the lens (two eyes, short beak) */ face?: boolean;
  /** extra neck length (a lookout) */ tall?: number;
  /** beak open (squawk, honk, cluck) */ open?: boolean;
  /** wings spread up (flapping, alarm) 0..1 */ flap?: number;
  look?: BirdLook; light?: number;
};
export const EMU: BirdLook = { body: "#5e4a3a", body2: "#806a54", neck: "#8aa0c4", leg: "#8c8e98", beak: "#3a3438", shaggy: true, crest: 3, crestCol: "#3e3028", tail: "droop" };
export const OSTRICH: BirdLook = { body: "#2c2628", body2: "#4a4044", neck: "#e8b8a0", leg: "#e0a894", beak: "#d89a70", shaggy: true, tail: "plume", neckLen: 320 };
export const GOOSE: BirdLook = { body: "#f4f1ea", body2: "#ffffff", neck: "#f4f1ea", leg: "#f08a2c", beak: "#f08a2c", bodyR: [150, 96], legs: 0.32, neckLen: 230, neckW: 44, beakL: 64, beakD: 16, webbed: true, tail: "up" };
export const HEN: BirdLook = { body: "#b5653f", body2: "#d08a5a", neck: "#c47a4c", leg: "#e8c45a", beak: "#e8c45a", bodyR: [130, 110], legs: 0.3, neckLen: 120, neckW: 56, beakL: 40, beakD: 14, crest: 3, crestCol: "#d42f2f", tail: "up" };
export const HERON: BirdLook = { body: "#9aa4b4", body2: "#c4ccd8", neck: "#dfe4ec", leg: "#8a7a5a", beak: "#e8c45a", bodyR: [120, 80], legs: 0.9, neckLen: 300, neckW: 30, beakL: 110, beakD: 10, crest: 2, crestCol: "#2a2c48", tail: "droop" };

const birdEye = (p: Pen, x: number, y: number, eye: BirdOpts["eye"], k: number, lid: string) => {
  const r = (eye === "shock" ? 17 : 14) * k;
  p.ell(x, y, r, r, "#fbf6ea", 5 * k);
  if (eye === "smug") { p.ell(x, y, r, r, lid, 5 * k, 180, 360); p.arc(x, y + 2 * k, r * 0.8, r * 0.5, 20, 160, 5 * k); return; }
  p.dot(x + 3 * k, y + 1 * k, (eye === "shock" ? 5 : 7) * k);
  if (eye === "calm") p.poly(ellPts(x, y, r + 1, r + 1, 180, 360, 0, 16), lid, 5 * k);
};

/** a bird, side view, facing screen right, on a BIRD_W x BIRD_H canvas (feet on y = 890) */
export const bird = (p: Pen, o: BirdOpts = {}) => {
  const L = o.look ?? EMU, lt = o.light ?? L0;
  const { phase = 0, run = 0, peck = 0, eye = "calm", face = false, tall = 0, open = false, flap = 0 } = o;
  const [R, B] = L.bodyR ?? [150, 104], legs = L.legs ?? 1, neckLen = (L.neckLen ?? 290) + tall, neckW = L.neckW ?? 50;
  const head = L.head ?? L.neck, beakL = L.beakL ?? 58, beakD = L.beakD ?? 13;
  const FOOT = 882;
  const legSpan = 320 * legs;                                    // hip to foot, vertically
  const bob = 10 * Math.abs(Math.sin(TWO * phase)) * (0.4 + run), lean = 0.16 * run;
  const bx = 300 + 20 * run, by = FOOT - legSpan - 70 - bob + 30 * run * legs;
  const leg = (ph: number, near: boolean) => {
    const c = (phase + ph) % 1, sw = Math.sin(TWO * c), stride = (60 + 100 * run) * Math.max(0.5, legs);
    const lift = Math.max(0, Math.cos(TWO * c)) * (20 + 60 * run) * legs * Math.min(1, run * 3 + (phase ? 1 : 0));
    const hip: P2 = [bx + (near ? 20 : -10), by + 70], foot: P2 = [bx + (near ? 30 : -15) + stride * sw, FOOT - lift];
    const ank: P2 = [(hip[0] + foot[0]) / 2 - (34 + 20 * run) * legs, (hip[1] + foot[1]) / 2 + 30 * legs];
    const col = near ? L.leg : mul(L.leg, [0.72, 0.72, 0.78]);
    if (L.webbed) p.poly([[foot[0] - 6, foot[1] - 4], [foot[0] + 52, foot[1] - 2], [foot[0] + 46, foot[1] + 8], [foot[0] - 4, foot[1] + 8]], col, 6);
    else for (const d of [-1, 0, 1]) p.line([foot, [foot[0] + 40 + d * 4, foot[1] + 2 + d * 9]], col, 11);
    p.line([ank, foot], col, 14 + 6 * legs);
    p.line([hip, ank], mul(col, [0.95, 0.95, 0.95]), 18 + 18 * legs);
  };
  leg(0.5, false);
  p.rot = [-lean, bx, by];
  // tail first (behind the body)
  if (L.tail === "up") p.poly([[bx - R * 0.7, by - 20], [bx - R * 1.25, by - B * 1.1], [bx - R * 1.05, by + 10]], L.body, 9);
  if (L.tail === "plume") for (let k = 0; k < 5; k++) p.ell(bx - R * 0.95, by - 40 + k * 18, 60, 22, k % 2 ? "#f4f1ea" : "#e3ded2", 7, 0, 360, rad(-30 + k * 12));
  const body: P2[] = [];
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * TWO, sx = Math.cos(a), sy = Math.sin(a);
    const fr = L.shaggy && sy > 0 ? 1 + 0.12 * Math.abs(Math.sin(a * 12 + 0.4)) * sy : 1 + 0.015 * Math.sin(a * 9);
    const tl = L.tail === "droop" && sx < -0.5 ? 1 + 0.25 * (-sx - 0.5) : 1, chest = sx > 0.3 && sy < 0.2 ? 1 + 0.06 * (sx - 0.3) : 1;
    body.push([bx + R * sx * fr * tl * chest, by + B * sy * fr + (sx < 0 ? 30 * -sx * (L.tail === "droop" ? 1 : 0.3) : -12 * sx * (sy < 0 ? 1 : 0))]);
  }
  p.gradFill(body, L.body2, L.body, lt, 0.15);
  p.clip(body, () => {
    if (L.shaggy) for (let k = 0; k < 20; k++) {
      const x = bx - R * 0.8 + R * 1.7 * rnd(7, k), y = by - B * 0.7 + B * 1.45 * rnd(9, k);
      p.stroke([[x, y], [x - 36, y + 22], [x - 60, y + 48]], 6, mul(L.body, [0.7, 0.68, 0.7]));
    } else p.arc(bx - R * 0.1, by - B * 0.05, R * 0.62, B * 0.5, 200, 340, 6, mul(L.body, [0.78, 0.76, 0.8])); // a wing line
  });
  p.inkRing(body, 11, thickAngle(lt));
  if (flap > 0) {    // the far wing raised behind is skipped: one big near wing, a rounded fan with feather fingers
    const sx = bx - R * 0.15, sy = by - B * 0.3, up = rad(20 + 70 * flap);
    const tip: P2 = [sx - Math.cos(up) * R * 1.3, sy - Math.sin(up) * R * 1.3];
    const wing: P2[] = [[sx + 30, sy + 10], ...curve([sx + 30, sy - 10], [sx + 10, tip[1] - 10], tip, 10)];
    for (let k = 1; k <= 4; k++) { const u = k / 4; wing.push([tip[0] + (sx - 40 - tip[0]) * u - 18, tip[1] + (sy + 10 - tip[1]) * u + 26 * Math.sin(Math.PI * u)]); }
    p.gradFill(wing, L.body2, L.body, lt, 0.2); p.inkRing(wing, 9, thickAngle(lt));
  }
  p.rot = null;
  leg(0, true);
  // neck and head: a smooth S-curve
  const nb: P2 = [bx + R * 0.73 + 30 * run, by - B * 0.48 + 20 * run];
  const hx = nb[0] + 40 + 160 * run + 130 * peck, hy = (nb[1] - neckLen + 80 * run) * (1 - peck) + (FOOT - 40) * peck;
  const k1: P2 = peck > 0.5 ? [nb[0] + 150, nb[1] - 60] : [nb[0] + 70 + 60 * run, nb[1] + (hy - nb[1]) * 0.45];
  p.line(curve(nb, k1, [hx - 8, hy + 14], 16), L.neck, neckW);
  if (L.shaggy) {
    const collar = blobPts(nb[0] - 10, nb[1] + 14, { a: 64, b: 52, nTop: 2.1, nBot: 2.3, egg: 0, asym: 0, rot: 0, noise: 0.05, seed: 5 });
    p.gradFill(collar, L.body2, L.body, lt); p.inkRing(collar, 9, thickAngle(lt));
  }
  const lid = mul(head, [0.85, 0.85, 0.9]), crestC = L.crestCol ?? mul(L.body, [0.7, 0.7, 0.7]), hr = Math.max(36, neckW * 0.95);
  if (face) {
    const H = blobPts(hx, hy, { a: hr * 1.08, b: hr, nTop: 2.2, nBot: 2.3, egg: -0.05, asym: 0, rot: 0, noise: 0.01, seed: 3 });
    p.gradFill(H, head, mul(head, [0.8, 0.82, 0.88]), lt); p.inkRing(H, 9, thickAngle(lt));
    for (const s of [-1, 1]) birdEye(p, hx + s * hr * 0.46, hy - 8, eye, 0.9, lid);
    const bw = Math.max(14, beakD * 1.25), bl = Math.min(44, beakL * 0.6);
    if (open) { p.poly([[hx - bw, hy + 12], [hx + bw, hy + 12], [hx, hy + 12 + bl * 0.45]], L.beak, 6); p.poly([[hx - bw * 0.85, hy + 14 + bl * 0.5], [hx + bw * 0.85, hy + 14 + bl * 0.5], [hx, hy + 14 + bl]], L.beak, 6); }
    else p.poly([[hx - bw, hy + 12], [hx + bw, hy + 12], [hx, hy + 12 + bl]], L.beak, 6);
    for (let k = 0; k < (L.crest ?? 0); k++) { const s = k - ((L.crest ?? 1) - 1) / 2; p.stroke([[hx + s * 12, hy - hr * 0.9], [hx + s * 20, hy - hr * 0.9 - 20]], 6, crestC); }
  } else {
    const H = blobPts(hx, hy, { a: hr, b: hr * 0.8, nTop: 2.2, nBot: 2.3, egg: 0, asym: 0.1, rot: rad(peck * 60), noise: 0.01, seed: 3 });
    p.gradFill(H, head, mul(head, [0.8, 0.82, 0.88]), lt); p.inkRing(H, 9, thickAngle(lt));
    const ba = rad(peck * 70 + run * 8), c = Math.cos(ba), s = Math.sin(ba);
    const at = (fw: number, side: number): P2 => [hx + fw * c - side * s, hy + 4 + fw * s + side * c];
    const b0 = hr * 0.78;
    if (open) {
      p.poly([at(b0, -beakD), at(b0 + beakL * 0.95, -beakD * 1.8), at(b0 + 2, 0)], L.beak, 6);
      p.poly([at(b0, beakD * 0.5), at(b0 + beakL * 0.85, beakD * 1.8), at(b0 + 2, beakD)], L.beak, 6);
    } else p.poly([at(b0, -beakD), at(b0 + beakL, 0), at(b0, beakD)], L.beak, 6);
    birdEye(p, hx + 6 * c, hy - 6, eye, 1, lid);
    for (let k = 0; k < (L.crest ?? 0); k++) p.stroke([[hx - 20 + k * 9, hy - hr * 0.8], [hx - 34 + k * 9, hy - hr * 0.8 - 22]], 6, crestC);
  }
};

// ---------------------------------------------------------------- four-legged animals
export const BEAST_W = 900, BEAST_H = 700;
export type BeastLook = {
  body: string; body2: string; belly?: string; leg?: string; hoof?: string; nose?: string;
  /** body length / height (units; horse 230 / 110) */ size?: [number, number];
  /** 0.4 (pig, dachshund) .. 1.2 (horse, camel): leg length */ legs?: number;
  /** neck length (0 = head on the shoulders) and how upright (0 = forward, 1 = straight up) */ neck?: number; neckUp?: number;
  /** head size and snout length (relative 0.5 .. 1.5) */ head?: number; snout?: number;
  ears?: "point" | "flop" | "round" | "small";
  tail?: "thin" | "up" | "bushy" | "tuft" | "curl" | "stub";
  mane?: string; horns?: string; hump?: number; spots?: string; wool?: boolean; whiskers?: boolean;
};
export type BeastOpts = {
  phase?: number; run?: number; eye?: "calm" | "alert" | "smug" | "shock"; open?: boolean;
  /** 0 = head level, 1 = head down to the ground (grazing, sniffing) */ graze?: number;
  look?: BeastLook; light?: number;
};
export const DOG: BeastLook = { body: "#b5814f", body2: "#d4a070", belly: "#f0d8b0", size: [160, 78], legs: 0.75, neck: 40, neckUp: 0.6, head: 1.2, snout: 0.95, ears: "flop", tail: "thin", nose: INK };
export const HORSE: BeastLook = { body: "#8a5434", body2: "#a86c44", size: [240, 110], legs: 1.2, neck: 140, neckUp: 0.75, head: 1.0, snout: 1.5, ears: "point", tail: "bushy", mane: "#3a2a20", hoof: "#3a2e2a" };
export const COW: BeastLook = { body: "#f4f1ea", body2: "#ffffff", spots: "#2e2a2c", size: [250, 125], legs: 0.8, neck: 50, neckUp: 0.3, head: 1.1, snout: 1.1, ears: "small", tail: "tuft", horns: "#efe6cc", hoof: "#3a2e2a", nose: "#e8a6a0" };
export const CAMEL: BeastLook = { body: "#c99a5c", body2: "#dcb47a", size: [230, 100], legs: 1.3, neck: 170, neckUp: 0.45, head: 0.9, snout: 1.4, ears: "small", tail: "tuft", hump: 1, hoof: "#8a6a44" };
export const SHEEP: BeastLook = { body: "#eeeae0", body2: "#ffffff", leg: "#3a3236", size: [170, 95], legs: 0.6, neck: 20, neckUp: 0.5, head: 0.85, snout: 0.9, ears: "flop", tail: "stub", wool: true, nose: "#3a3236" };
export const PIG: BeastLook = { body: "#f2a6a0", body2: "#f8c4bc", size: [190, 100], legs: 0.45, neck: 0, neckUp: 0.2, head: 1.0, snout: 0.8, ears: "point", tail: "curl", nose: "#e48a86" };
export const CAT: BeastLook = { body: "#e08a3c", body2: "#f0a85a", belly: "#f8e2c4", size: [140, 58], legs: 0.55, neck: 10, neckUp: 0.9, head: 1.1, snout: 0.3, ears: "point", tail: "up", whiskers: true, nose: "#e8a6a0" };
export const LION: BeastLook = { body: "#d8a050", body2: "#e8bc70", size: [210, 95], legs: 0.85, neck: 30, neckUp: 0.6, head: 1.05, snout: 0.7, ears: "round", tail: "tuft", mane: "#9a5a2a", whiskers: true, nose: "#5a3a2a" };

/** a four-legged animal, side view, facing screen right, on a BEAST_W x BEAST_H canvas (feet on y = 690) */
export const beast = (p: Pen, o: BeastOpts = {}) => {
  const L = o.look ?? DOG, lt = o.light ?? L0;
  const { phase = 0, run = 0, eye = "calm", open = false, graze = 0 } = o;
  const [BL, BH] = L.size ?? [190, 90], legs = L.legs ?? 0.8, FOOT = 684;
  const legLen = 250 * legs, bob = 8 * Math.abs(Math.sin(TWO * phase)) * (0.3 + run);
  const bx = 420, by = FOOT - legLen - BH * 0.45 - bob;
  const leg = (hx: number, ph: number, near: boolean, front: boolean) => {
    const c = (phase + ph) % 1, sw = Math.sin(TWO * c), stride = (40 + 90 * run) * legs;
    const lift = Math.max(0, Math.cos(TWO * c)) * (14 + 50 * run) * legs * Math.min(1, run * 3 + (phase ? 1 : 0));
    const hip: P2 = [hx, by + BH * 0.25], foot: P2 = [hx + stride * sw, FOOT - lift];
    const knee: P2 = [(hip[0] + foot[0]) / 2 + (front ? -8 : 14) * legs, (hip[1] + foot[1]) / 2];
    const base = L.leg ?? L.body, col = near ? base : mul(base, [0.72, 0.72, 0.78]), w = Math.max(18, BH * 0.32);
    p.line([hip, knee, foot], col, w);
    if (L.hoof) p.ell(foot[0], foot[1] - 4, w * 0.55, 9, near ? L.hoof : mul(L.hoof, [0.8, 0.8, 0.8]), 6);
  };
  const hx0 = bx + BL * 0.62, hx1 = bx - BL * 0.62;
  leg(hx0 - 12, 0.5, false, true); leg(hx1 + 12, 0.0, false, false);
  // tail
  const tb: P2 = [bx - BL * 0.98, by - BH * 0.35];
  if (L.tail === "thin" || L.tail === "tuft") {
    const tip: P2 = [tb[0] - 70, tb[1] + (L.tail === "tuft" ? 150 : 40) - 60 * run];
    p.line(curve(tb, [tb[0] - 50, tb[1] - 40], tip, 10), L.body, L.tail === "thin" ? 16 : 10);
    if (L.tail === "tuft") p.ell(tip[0], tip[1] + 14, 14, 26, L.mane ?? mul(L.body, [0.6, 0.55, 0.55]), 7);
  } else if (L.tail === "up") {   // a cat's tail: straight up with a hooked tip
    p.line(curve(tb, [tb[0] - 40, tb[1] - 120], [tb[0] - 10, tb[1] - 230], 12), L.body, 18);
    p.line(curve([tb[0] - 10, tb[1] - 228], [tb[0] + 10, tb[1] - 262], [tb[0] + 36, tb[1] - 250], 6), L.body, 18);
  } else if (L.tail === "bushy") {
    p.poly([[tb[0] + 10, tb[1] - 10], [tb[0] - 60, tb[1] + 20], [tb[0] - 70, tb[1] + 180], [tb[0] - 20, tb[1] + 150], [tb[0] + 6, tb[1] + 30]], L.mane ?? L.body, 8);
  } else if (L.tail === "curl") {
    p.arc(tb[0] - 18, tb[1] - 4, 18, 18, 20, 330, 7, mul(L.body, [0.85, 0.8, 0.8]));
  } else if (L.tail === "stub") p.ell(tb[0] + 6, tb[1] + 6, 22, 18, L.body2, 7);
  // body (+ hump)
  const body: P2[] = [];
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * TWO, sx = Math.cos(a), sy = Math.sin(a);
    let rx = BL, ry = BH;
    if (sy < 0 && L.hump) ry *= 1 + 0.9 * L.hump * Math.exp(-((sx + 0.05) ** 2) / 0.06);
    const wool = L.wool ? 1 + 0.06 * Math.abs(Math.sin(a * 11)) : 1;
    body.push([bx + rx * sx * wool, by + ry * sy * wool * (sy > 0 ? 1.05 : 1)]);
  }
  p.gradFill(body, L.body2, L.body, lt, 0.18);
  p.clip(body, () => {
    if (L.belly) p.ell(bx + BL * 0.1, by + BH * 0.95, BL * 0.7, BH * 0.45, L.belly, 0);
    if (L.spots) for (let k = 0; k < 6; k++) p.ell(bx - BL * 0.7 + BL * 1.4 * rnd(3, k), by - BH * 0.6 + BH * 1.2 * rnd(5, k), 30 + 28 * rnd(8, k), 22 + 20 * rnd(9, k), L.spots, 0, 0, 360, rnd(2, k) * 3);
  });
  p.inkRing(body, 11, thickAngle(lt));
  leg(hx0 + 14, 0.0, true, true); leg(hx1 - 12, 0.5, true, false);
  // neck and head
  const sh: P2 = [bx + BL * 0.78, by - BH * 0.35];
  const nl = L.neck ?? 40, up = (L.neckUp ?? 0.5) * (1 - graze), hs = (L.head ?? 1) * 58;
  const na = rad(-90 * up + 70 * graze);
  const hc: P2 = nl > 0 ? [sh[0] + Math.cos(na) * nl + 30, sh[1] + Math.sin(na) * nl + graze * (legLen + BH * 0.3)] : [sh[0] + 30, sh[1] + 20 + graze * legLen * 0.6];
  if (nl > 0 || graze > 0) {
    p.line([[sh[0] - 30, sh[1] + 20], [(sh[0] + hc[0]) / 2 + 10, (sh[1] + hc[1]) / 2], hc], L.body, Math.max(40, BH * 0.6));
    if (L.mane && L.ears !== "round") p.line([[sh[0] - 40, sh[1] - 10], [(sh[0] + hc[0]) / 2 - 6, (sh[1] + hc[1]) / 2 - 22], [hc[0] - 12, hc[1] - hs * 0.8]], L.mane, 22);
  }
  if (L.mane && L.ears === "round") {   // a lion's ruff around the head
    const ruff: P2[] = [];
    for (let i = 0; i < 48; i++) { const a = (i / 48) * TWO, r = hs * 1.7 * (1 + 0.12 * Math.abs(Math.sin(a * 7))); ruff.push([hc[0] - 10 + r * Math.cos(a), hc[1] + r * Math.sin(a)]); }
    p.gradFill(ruff, L.mane, mul(L.mane, [0.8, 0.78, 0.78]), lt); p.inkRing(ruff, 9, thickAngle(lt));
  }
  const tilt = rad(25 * graze + 10 * run);
  // ears behind the head
  const ear = (dx: number, near: boolean) => {
    const ex = hc[0] + dx * hs, ey = hc[1] - hs * 0.75, c = near ? L.body : mul(L.body, [0.75, 0.75, 0.8]);
    if (L.ears === "point") p.poly([[ex - hs * 0.28, ey + 10], [ex - hs * 0.05, ey - hs * 0.6], [ex + hs * 0.25, ey + 12]], c, 7);
    else if (L.ears === "flop") p.poly([[ex - hs * 0.2, ey + 6], [ex - hs * 0.45, ey + hs * 0.6], [ex - hs * 0.05, ey + hs * 0.75], [ex + hs * 0.15, ey + 10]], mul(c, [0.8, 0.75, 0.72]), 7);
    else if (L.ears === "round") p.ell(ex, ey + 4, hs * 0.26, hs * 0.24, c, 7);
    else p.ell(ex - hs * 0.25, ey + 16, hs * 0.3, hs * 0.14, c, 7, 0, 360, rad(-20));
  };
  ear(-0.1, false);
  // head + snout
  const H = blobPts(hc[0], hc[1], { a: hs, b: hs * 0.86, nTop: 2.2, nBot: 2.3, egg: 0, asym: 0.1, rot: tilt, noise: 0.01, seed: 4 });
  p.gradFill(H, L.body2, L.body, lt); p.inkRing(H, 9, thickAngle(lt));
  const sn = (L.snout ?? 1) * hs, c = Math.cos(tilt), s = Math.sin(tilt);
  const sx0 = hc[0] + hs * 0.55 * c, sy0 = hc[1] + hs * 0.25 + hs * 0.55 * s;
  const snout = blobPts(sx0 + sn * 0.45 * c, sy0 + sn * 0.45 * s, { a: Math.max(hs * 0.42, sn * 0.6), b: hs * 0.48, nTop: 2.3, nBot: 2.3, egg: 0, asym: 0, rot: tilt, noise: 0.01, seed: 6 });
  p.gradFill(snout, L.belly ?? L.body2, L.body, lt); p.inkRing(snout, 8, thickAngle(lt));
  const tipx = sx0 + sn * 1.02 * c, tipy = sy0 + sn * 1.02 * s;
  if (L.nose) p.ell(tipx - 6, tipy - hs * 0.12, hs * 0.16, hs * 0.12, L.nose, 5);
  else p.dot(tipx - 10, tipy - hs * 0.08, 5);
  p.stroke([[tipx - sn * 0.5 * c, tipy + hs * 0.22], [tipx - 6, tipy + hs * (open ? 0.42 : 0.24)]], 6);
  if (open) p.ell(tipx - sn * 0.35, tipy + hs * 0.32, sn * 0.22, hs * 0.14, "#5a1e28", 5);
  if (L.whiskers) for (const d of [-1, 1]) p.stroke([[tipx - 8, tipy], [tipx + 40, tipy + d * 14]], 3);
  if (L.horns) for (const d of [0, 1]) p.line([[hc[0] - hs * 0.2 + d * 22, hc[1] - hs * 0.7], [hc[0] - hs * 0.05 + d * 30, hc[1] - hs * 1.25]], d ? L.horns : mul(L.horns, [0.85, 0.85, 0.85]), 14);
  ear(0.18, true);
  // eye (deadpan, like the people)
  const ex = hc[0] + hs * 0.18, ey = hc[1] - hs * 0.2, r = (eye === "shock" ? 15 : 12) * Math.max(0.8, L.head ?? 1);
  p.ell(ex, ey, r, r, "#fbf6ea", 5);
  if (eye === "smug") { p.ell(ex, ey, r, r, L.body2, 5, 180, 360); p.arc(ex, ey + 2, r * 0.8, r * 0.5, 20, 160, 5); }
  else {
    p.dot(ex + 3, ey + 1, eye === "shock" ? 4 : 6);
    if (eye === "calm") p.poly(ellPts(ex, ey, r + 1, r + 1, 180, 360, 0, 16), L.body2, 5);
  }
};

// ---------------------------------------------------------------- on the stage
/** put a bird or a beast on the stage as an upright card: (x, y, z) = the middle of its feet, `metres` = card width
 *  in the world, dir = -1 faces screen-left. Options are quantised so the canvas pool reuses drawings. */
export const animal = (out: Stage, key: string, kind: "bird" | "beast", o: BirdOpts | BeastOpts, x: number, y: number, z: number,
  metres: number, dir: 1 | -1 = 1, shadow = true) => {
  const oo = { ...o, phase: o.phase === undefined ? undefined : q(o.phase, 12), run: o.run === undefined ? undefined : q(o.run, 4) };
  const [W, H] = kind === "bird" ? [BIRD_W, BIRD_H] : [BEAST_W, BEAST_H];
  const draw = (p: Pen) => {
    if (dir < 0) { p.g.translate(W, 0); p.g.scale(-1, 1); }
    if (kind === "bird") bird(p, oo as BirdOpts); else beast(p, oo as BeastOpts);
  };
  const { look, ...rest } = oo as BirdOpts & BeastOpts;
  prop(out, `${kind}|${key}|${fkey(rest)}|${dir}`, W, H, draw, x, y - (10 / W) * metres, z, metres);
  if (shadow) blob(out, x, y, z, metres * 0.9, 1, kind === "beast" ? 2.2 : 1.5);
  void look;
};
