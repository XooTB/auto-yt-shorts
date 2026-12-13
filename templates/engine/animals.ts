// Animals for any story: two parametric side-view drawings in the house style (plum ink, two-tone fills, deadpan
// eyes, no blush), plus presets. A story that needs one animal tunes a preset; a very different creature is drawn in
// the story's roles.ts with the same Pen API (the emu short's fxEmu was the first, and `bird` grew out of it).
//   bird(p, o)   long-legged / long-necked bird, canvas BIRD_W x BIRD_H, feet on y = 890, facing screen right
//                presets: EMU, OSTRICH, GOOSE, HEN, HERON
//   beast(p, o)  four-legged animal, canvas BEAST_W x BEAST_H, feet on y = 690, facing screen right
//                presets: DOG, HORSE, COW, CAMEL, SHEEP, PIG, CAT, LION, RAT, RAT_NOTAIL (tail cut off: a bandaged
//                stub), RAT_BABY; BeastOpts.face turns the head to the lens (rat-style looks: `point` heads)
//   animal(out, key, kind, opts, x, y, z, metres, dir, shadow)  puts one on the stage (scenes.ts): a mirrored card for
//                dir = -1, a ground shadow, the key built from the options (quantised, so the canvas pool reuses it)
// Lessons from the shorts (learnings/picture.md): a side-view animal that must also look at the lens keeps the same
// body and turns only the head (bird `face`); mirror the whole card for the other direction; runners next to a vehicle
// go on the lens side of it.
import { Pen, P2, INK, Expr, mul, rad, rnd, curve, blobPts, thickAngle, ellPts, critterFace } from "./toon";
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
  /** talking: mouth level 0-3 from engine/talk.ts talkAt (the beak opens on 1-3); undefined = not talking */ talk?: number;
  /** wings spread up (flapping, alarm) 0..1 */ flap?: number;
  /** the people's expressions (critterFace); `eye` is the older shorthand: calm = neutral, alert = stern, smug = smile_closed */ expr?: Expr; blink?: number;
  look?: BirdLook; light?: number;
};
export const EMU: BirdLook = { body: "#5e4a3a", body2: "#806a54", neck: "#8aa0c4", leg: "#8c8e98", beak: "#3a3438", shaggy: true, crest: 3, crestCol: "#3e3028", tail: "droop" };
export const OSTRICH: BirdLook = { body: "#2c2628", body2: "#4a4044", neck: "#e8b8a0", leg: "#e0a894", beak: "#d89a70", shaggy: true, tail: "plume", neckLen: 320 };
export const GOOSE: BirdLook = { body: "#f4f1ea", body2: "#ffffff", neck: "#f4f1ea", leg: "#f08a2c", beak: "#f08a2c", bodyR: [150, 96], legs: 0.32, neckLen: 230, neckW: 44, beakL: 64, beakD: 16, webbed: true, tail: "up" };
export const HEN: BirdLook = { body: "#b5653f", body2: "#d08a5a", neck: "#c47a4c", leg: "#e8c45a", beak: "#e8c45a", bodyR: [130, 110], legs: 0.3, neckLen: 120, neckW: 56, beakL: 40, beakD: 14, crest: 3, crestCol: "#d42f2f", tail: "up" };
export const HERON: BirdLook = { body: "#9aa4b4", body2: "#c4ccd8", neck: "#dfe4ec", leg: "#8a7a5a", beak: "#e8c45a", bodyR: [120, 80], legs: 0.9, neckLen: 300, neckW: 30, beakL: 110, beakD: 10, crest: 2, crestCol: "#2a2c48", tail: "droop" };

const EYE2EXPR: Record<string, Expr> = { calm: "neutral", alert: "stern", smug: "smile_closed", shock: "shock" };

/** a bird, side view, facing screen right, on a BIRD_W x BIRD_H canvas (feet on y = 890) */
export const bird = (p: Pen, o: BirdOpts = {}) => {
  const L = o.look ?? EMU, lt = o.light ?? L0;
  const { phase = 0, run = 0, peck = 0, eye = "calm", face = false, tall = 0, flap = 0, blink = 0 } = o;
  const open = (o.open ?? false) || (o.talk ?? 0) > 0;
  const expr: Expr = o.expr ?? EYE2EXPR[eye];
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
    const col = near ? L.leg : mul(L.leg, [0.72, 0.72, 0.78]), w0 = 26 + 22 * legs, w2 = 15 + 5 * legs;
    if (L.webbed) p.poly([[foot[0] - 8, foot[1] - 6], [foot[0] + 58, foot[1] - 2], [foot[0] + 50, foot[1] + 9], [foot[0] - 6, foot[1] + 9]], col, 7);
    else for (const d of [-1, 0, 1]) p.line([foot, [foot[0] + 42 + d * 4, foot[1] + 3 + d * 9]], col, 13);
    limb(p, [hip, ank, foot], [w0, w0 * 0.62, w2], col, "paw", col);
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
    if (L.shaggy) for (let k = 0; k < 8; k++) {   // a few soft feather flicks, not a scribble
      const x = bx - R * 0.6 + R * 1.3 * rnd(7, k), y = by - B * 0.3 + B * 0.9 * rnd(9, k);
      p.stroke([[x, y], [x - 30, y + 20], [x - 48, y + 42]], 7, mul(L.body, [0.82, 0.8, 0.82]));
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
  const crestC = L.crestCol ?? mul(L.body, [0.7, 0.7, 0.7]), hr = Math.max(36, neckW * 0.95);
  if (face) {
    const H = blobPts(hx, hy, { a: hr * 1.08, b: hr, nTop: 2.2, nBot: 2.3, egg: -0.05, asym: 0, rot: 0, noise: 0.01, seed: 3 });
    p.gradFill(H, head, mul(head, [0.8, 0.82, 0.88]), lt); p.inkRing(H, 9, thickAngle(lt));
    const uf = (2 * hr) / 100;
    for (const s of [-1, 1]) critterFace(p, hx + s * hr * 0.42, hy - hr * 0.05, uf * 1.4, expr, blink, head);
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
    critterFace(p, hx + hr * 0.12 * c, hy - hr * 0.08, (2 * hr) / 100 * 1.6, expr, blink, head);
    for (let k = 0; k < (L.crest ?? 0); k++) p.stroke([[hx - 20 + k * 9, hy - hr * 0.8], [hx - 34 + k * 9, hy - hr * 0.8 - 22]], 6, crestC);
  }
};

// ---------------------------------------------------------------- four-legged animals
// Built like the people: a bean body, a big head with the people's ink-dot eye + brow (critterFace), thick tapered
// limbs with rounded feet, one plum outline. Proportions are cartoon, not anatomy: the head is about as tall as the
// body, legs are short and sturdy; long legs / necks only where they ARE the animal (horse, camel).
export const BEAST_W = 900, BEAST_H = 700;
export type BeastLook = {
  body: string; body2: string; belly?: string; muzzle?: string; leg?: string; hoof?: string; nose?: string; ear?: string;
  /** body half-length / half-height in units (dog 125 / 82) */ size?: [number, number];
  /** leg length 0.4 (pig) .. 1.3 (camel), and thickness relative to the body height (0.5 = sturdy) */ legs?: number; legW?: number;
  /** neck length 0 (head on the shoulders) .. 1.6 (camel), and how upright 0 (forward) .. 1 (up) */ neck?: number; neckUp?: number;
  /** head radius relative to the body height (1 = as tall as the body) and snout length (0.3 cat .. 1.5 horse) */ head?: number; snout?: number;
  ears?: "point" | "flop" | "round" | "small" | "long" | "side" | "rat";
  /** "rat": long thin tapering bare tail trailing on the ground; "nub": a cut-off stub with a bandage (tailColour) */
  tail?: "thin" | "up" | "wag" | "bushy" | "tuft" | "curl" | "stub" | "rat" | "nub";
  /** bare-skin colour of a "rat" / "nub" tail, the ear insides of "rat" ears, the paws (rat) */ tailCol?: string; paw?: string;
  /** 0..1 arched back, highest over the hips (rat, mouse) */ hunch?: number;
  /** a pointed head: head + tapering snout as one teardrop shape, snout = length relative to the head (rat 0.9) */ point?: boolean;
  /** shift the drawing right on the canvas (units), to make room for a long tail */ dx?: number;
  /** outline weight multiplier: a small animal staged at a fraction of a person's card size needs heavier ink to match
   *  the people's line on screen (rat 1.8) */ ink?: number;
  /** udder under the belly (cows, goats) */ udder?: string;
  feet?: "paw" | "hoof";
  mane?: string; horns?: string; hump?: number; spots?: string; wool?: boolean; whiskers?: boolean; stripes?: string;
};
export type BeastOpts = {
  phase?: number; run?: number; expr?: Expr; blink?: number; open?: boolean;
  /** talking: mouth level 0-3 from engine/talk.ts talkAt; undefined = not talking */ talk?: number;
  /** 0 = head level, 1 = head down to the ground (grazing, sniffing) */ graze?: number;
  /** head turned to the lens (two eyes, ears both sides), same body; only for `point` looks (rat) */ face?: boolean;
  look?: BeastLook; light?: number;
};
export const DOG: BeastLook = { body: "#c08a52", body2: "#d9a66c", belly: "#f2dcb6", muzzle: "#f2dcb6", ear: "#8a5a34", size: [125, 82], legs: 0.62, legW: 0.5, neck: 0.25, neckUp: 0.7, head: 0.95, snout: 1.1, ears: "flop", tail: "wag", feet: "paw", nose: INK };
export const HORSE: BeastLook = { body: "#9a5c38", body2: "#b4744a", muzzle: "#c89070", size: [160, 88], legs: 1.15, legW: 0.4, neck: 1.0, neckUp: 0.72, head: 0.8, snout: 1.45, ears: "point", tail: "bushy", feet: "hoof", mane: "#3a2a20", hoof: "#3a2e2a" };
export const COW: BeastLook = { body: "#f4f1ea", body2: "#ffffff", spots: "#2e2a2c", muzzle: "#f2b8b0", size: [165, 100], legs: 0.72, legW: 0.45, neck: 0.35, neckUp: 0.35, head: 0.85, snout: 0.9, ears: "small", tail: "tuft", feet: "hoof", horns: "#efe6cc", hoof: "#3a2e2a", nose: "#d98a84", udder: "#f2b0a8" };
export const CAMEL: BeastLook = { body: "#c99a5c", body2: "#dcb47a", muzzle: "#e2c08c", size: [150, 82], legs: 1.3, legW: 0.4, neck: 1.25, neckUp: 0.5, head: 0.72, snout: 1.25, ears: "small", tail: "tuft", feet: "hoof", hump: 1, hoof: "#8a6a44" };
export const SHEEP: BeastLook = { body: "#efebe2", body2: "#ffffff", leg: "#3a3236", muzzle: "#3a3236", size: [120, 88], legs: 0.5, legW: 0.38, neck: 0.15, neckUp: 0.6, head: 0.72, snout: 0.6, ears: "side", ear: "#3a3236", tail: "stub", feet: "hoof", wool: true, hoof: "#1e1a1c" };
export const PIG: BeastLook = { body: "#f2a6a0", body2: "#f9c6be", muzzle: "#f7b8b0", size: [135, 92], legs: 0.4, legW: 0.45, neck: 0, neckUp: 0.3, head: 0.85, snout: 0.5, ears: "point", tail: "curl", feet: "hoof", hoof: "#c87870", nose: "#e48a86" };
export const CAT: BeastLook = { body: "#e08a3c", body2: "#f0a85a", belly: "#f8e2c4", muzzle: "#f8e2c4", size: [105, 66], legs: 0.55, legW: 0.52, neck: 0.1, neckUp: 0.9, head: 1.1, snout: 0.3, ears: "point", tail: "up", feet: "paw", whiskers: true, stripes: "#b8621e", nose: "#e48a86" };
const RAT_PINK = "#f0a2a4";
/** a brown rat (Hanoi 1902): grey-brown, arched back, pointed head with a pink nose, big round pink ears, long bare tail */
export const RAT: BeastLook = { body: "#86705f", body2: "#a28a76", belly: "#e0d0bf", ear: "#86705f", size: [132, 66], legs: 0.32, legW: 0.44, neck: 0, neckUp: 0.2,
  head: 1.18, snout: 1.0, ears: "rat", tail: "rat", tailCol: RAT_PINK, paw: RAT_PINK, feet: "paw", whiskers: true, nose: "#e8848c", hunch: 0.45, point: true, dx: 130, ink: 1.8 };
/** the story's gag: a rat whose tail was cut off (a pink stub with a white bandage) */
export const RAT_NOTAIL: BeastLook = { ...RAT, tail: "nub" };
/** a baby rat: softer, lighter, bigger head; stage it at about half the adult's size */
export const RAT_BABY: BeastLook = { ...RAT, body: "#a08a7a", body2: "#b8a292", ear: "#a08a7a", size: [100, 66], head: 1.3, snout: 0.75, hunch: 0.35, ink: 2.4 };
export const LION: BeastLook = { body: "#d8a050", body2: "#e8bc70", muzzle: "#f2d6a2", size: [150, 88], legs: 0.7, legW: 0.5, neck: 0.2, neckUp: 0.6, head: 0.95, snout: 0.6, ears: "round", tail: "tuft", feet: "paw", mane: "#9a5a2a", whiskers: true, nose: "#5a3a2a" };

/** a limb as one outlined shape: widths w0 at the top, w1 at the knee, w2 at the foot, then a rounded foot */
const limb = (p: Pen, pts: [P2, P2, P2], w: [number, number, number], col: string, foot: "paw" | "hoof", footCol: string) => {
  const L: P2[] = [], Rr: P2[] = [];
  for (let i = 0; i < 3; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(2, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n;
    L.push([pts[i][0] + nx * w[i] / 2, pts[i][1] + ny * w[i] / 2]); Rr.push([pts[i][0] - nx * w[i] / 2, pts[i][1] - ny * w[i] / 2]);
  }
  const f = pts[2], fw = w[2];
  const shape: P2[] = [...L, ...ellPts(f[0] + fw * 0.12, f[1] - fw * 0.05, fw * 0.62, fw * 0.42, 0, 180, 0, 12).reverse(), ...Rr.reverse()];
  p.poly(shape, col, 7);
  if (foot === "hoof") p.clip(shape, () => p.poly([[f[0] - fw, f[1] - fw * 0.32], [f[0] + fw, f[1] - fw * 0.32], [f[0] + fw, f[1] + fw], [f[0] - fw, f[1] + fw]], footCol, 0));
  p.poly(shape, null, 7);
};

/** a rounded strip (a sticking plaster), half-length hl, half-width hw, rotated by deg about (cx, cy) */
const rrectRot = (cx: number, cy: number, hl: number, hw: number, deg: number): P2[] => {
  const r = rad(deg), c = Math.cos(r), s = Math.sin(r), pts: P2[] = [];
  for (const [ex, a0] of [[hl - hw, -90], [-(hl - hw), 90]] as const) for (let i = 0; i <= 8; i++) { const a = rad(a0 + (180 * i) / 8), x = ex + hw * Math.cos(a), y = hw * Math.sin(a); pts.push([cx + x * c - y * s, cy + x * s + y * c]); }
  return pts;
};
/** a closed tapering outline along a polyline: width w0 at the start, w1 at the end, round tip (tails) */
const taperPts = (pts: P2[], w0: number, w1: number): P2[] => {
  const L: P2[] = [], Rr: P2[] = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], w = (w0 + (w1 - w0) * (i / (n - 1))) / 2;
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    L.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); Rr.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
  }
  const e = pts[n - 1], d = [e[0] - pts[n - 2][0], e[1] - pts[n - 2][1]], a0 = (Math.atan2(d[1], d[0]) * 180) / Math.PI;
  return [...L, ...ellPts(e[0], e[1], w1 / 2, w1 / 2, a0 + 90, a0 - 90, 0, 8), ...Rr.reverse()];
};

/** a pointed rodent head (RAT): head + snout as ONE teardrop outline (no seam), big round ears with pink insides,
 *  pink nose, whiskers, the people's eye + brow. Side view, or `face` = turned to the lens. */
const pointHead = (p: Pen, L: BeastLook, hc: P2, hs: number, tilt: number, lt: number, face: boolean, expr: Expr, blink: number, open: boolean, talk = 0) => {
  const said = talk > 0 && !open;
  const th = thickAngle(lt), pink = L.tailCol ?? "#f0a2a4", nose = L.nose ?? "#e8848c", earCol = L.ear ?? L.body;
  const c = Math.cos(tilt), s = Math.sin(tilt), R2 = (dx: number, dy: number): P2 => [hc[0] + dx * c - dy * s, hc[1] + dx * s + dy * c];
  const disc = (e: P2, r: number, col: string, inner: boolean, rot: number) => {
    p.ell(e[0], e[1], r, r * 1.05, col, 8, 0, 360, rot);
    if (inner) p.ell(e[0] + r * 0.06, e[1] + r * 0.08, r * 0.64, r * 0.7, pink, 0, 0, 360, rot);
  };
  if (face) {   // front: round head narrowing to a nose at the bottom, ears out to both sides
    const sn = (L.snout ?? 0.9) * 0.42;
    for (const d of [-1, 1]) disc([hc[0] + d * hs * 0.8, hc[1] - hs * 0.7], hs * 0.5, earCol, true, 0);
    const H: P2[] = [];
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * TWO, down = Math.max(0, Math.sin(a)) ** 3 * Math.max(0, 1 - Math.abs(Math.cos(a)) * 1.6);
      const r = hs * (1 + sn * down) * (Math.sin(a) < 0 ? 0.96 : 1);
      H.push([hc[0] + r * Math.cos(a) * 1.02, hc[1] + r * Math.sin(a) * 0.95]);
    }
    p.gradFill(H, L.body2, L.body, lt); p.inkRing(H, 10, th);
    const tip: P2 = [hc[0], hc[1] + hs * 0.95 * (1 + sn) - 6];
    p.clip(H, () => p.ell(hc[0], hc[1] + hs * 0.62, hs * 0.48, hs * 0.5, L.belly ?? L.body2, 0));
    const u = (2 * hs) / 100;
    for (const d of [-1, 1]) {
      critterFace(p, hc[0] + d * hs * 0.38, hc[1] - hs * 0.08, u * 1.25, expr, blink, L.body2);
      if (L.whiskers) for (const k of [-1, 0, 1]) p.stroke([[tip[0] + d * hs * 0.2, tip[1] - 10 + k * 7], [tip[0] + d * hs * 0.95, tip[1] - 18 + k * 16]], 3);
    }
    p.ell(tip[0], tip[1] - 6, hs * 0.17, hs * 0.13, nose, 6);
    if (open || said) { p.ell(tip[0], tip[1] + hs * 0.2, hs * 0.13, hs * 0.13, "#5a1e28", 5); p.poly([[tip[0] - 7, tip[1] + 8], [tip[0] + 7, tip[1] + 8], [tip[0] + 6, tip[1] + 22], [tip[0] - 6, tip[1] + 22]], "#fbfaf6", 3); }
    else p.stroke([[tip[0] - 9, tip[1] + 14], [tip[0], tip[1] + 9], [tip[0] + 9, tip[1] + 14]], 4);
    return;
  }
  const sn = L.snout ?? 0.9;
  disc(R2(-hs * 0.6, -hs * 0.72), hs * 0.38, far2(earCol), false, -15);    // far ear peeks out behind
  const H: P2[] = [];
  const a0 = rad(18);    // the snout points forward and a little down
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * TWO, d = Math.cos(a - a0), k = d > 0 ? d ** 5 : 0;
    const r = hs * (1 + sn * k) * (Math.sin(a) < 0 ? 0.92 : 0.86);
    H.push(R2(r * Math.cos(a), r * Math.sin(a)));
  }
  p.gradFill(H, L.body2, L.body, lt); p.inkRing(H, 10, th);
  if (L.belly) p.clip(H, () => { const m = R2(hs * 0.45, hs * 0.75); p.ell(m[0], m[1], hs * 0.9, hs * 0.34, L.belly!, 0, 0, 360, (tilt * 180) / Math.PI); });
  p.inkRing(H, 10, th);
  const tl = hs * (1 + sn) * 0.97, tip = R2(tl * Math.cos(a0), tl * Math.sin(a0) * 0.86);
  p.ell(tip[0] - 4, tip[1] - 2, hs * 0.16, hs * 0.13, nose, 6);
  if (L.whiskers) for (const k of [-1, 0, 1]) p.stroke([[tip[0] - hs * 0.3, tip[1] + 4 + k * 5], [tip[0] + hs * 0.45, tip[1] - 6 + k * 16]], 3);
  disc(R2(-hs * 0.32, -hs * 0.8), hs * 0.42, earCol, true, -10);           // near ear, over the head (a cupped disc)
  const u = (2 * hs) / 100, eyeP = R2(hs * 0.28, -hs * 0.2), mo = R2(hs * (0.55 + sn * 0.5), hs * 0.42);
  critterFace(p, eyeP[0], eyeP[1], u * 1.6, open && expr === "neutral" ? "shock" : expr, blink, L.body2, open || said ? mo : undefined, 0.6, said ? talk : undefined);
  if (!open && !said) p.stroke([[mo[0] - hs * 0.32, mo[1] - 2], [mo[0] + hs * 0.12, mo[1] - 6]], 5);
};
const far2 = (c: string) => mul(c, [0.74, 0.73, 0.8]);
/** a Pen whose outlines (poly / ell / limb / inkRing / line rims) are k times heavier; fills, eyes and strokes unchanged */
const inked = (p: Pen, k: number): Pen => {
  const q = Object.create(p) as Pen;
  q.ol = p.ol * k;
  q.poly = (pts, fill, ol) => p.poly(pts, fill, (ol ?? p.ol) * k);
  q.inkRing = (pts, w0, thick, kk, col) => p.inkRing(pts, w0 * k, thick, kk, col);
  return q;
};

/** a four-legged animal, side view, facing screen right, on a BEAST_W x BEAST_H canvas (feet on y = 684) */
export const beast = (p0: Pen, o: BeastOpts = {}) => {
  const p = (o.look ?? DOG).ink ? inked(p0, (o.look ?? DOG).ink!) : p0;
  const L = o.look ?? DOG, lt = o.light ?? L0, th = thickAngle(lt);
  const { phase = 0, run = 0, expr = "neutral", blink = 0, open = false, graze = 0, face = false } = o;
  const [BL, BH] = L.size ?? [125, 82], legs = L.legs ?? 0.6, FOOT = 676;
  const legLen = 230 * legs, lw = BH * 2 * (L.legW ?? 0.45);
  const bob = 7 * Math.abs(Math.sin(TWO * phase)) * (0.3 + run);
  const bx = 400 + (L.dx ?? 0), by = FOOT - legLen - BH * 0.55 - bob, legCol = L.leg ?? L.body, foot = L.feet ?? "paw";
  const far = (c: string) => mul(c, [0.74, 0.73, 0.8]);
  const leg = (hx: number, ph: number, near: boolean, front: boolean) => {
    const c = (phase + ph) % 1, sw = Math.sin(TWO * c), stride = (34 + 80 * run) * Math.max(0.6, legs);
    const lift = Math.max(0, Math.cos(TWO * c)) * (12 + 40 * run) * Math.min(1, run * 3 + (phase ? 1 : 0));
    const hip: P2 = [hx, by + BH * 0.2], ft: P2 = [hx + stride * sw + (front ? 6 : -6), FOOT - lift - lw * 0.18];
    const knee: P2 = [(hip[0] + ft[0]) / 2 + (front ? -1 : 1) * 10 * legs, (hip[1] + ft[1]) / 2 + 6];
    const col = near ? legCol : far(legCol), fcol = near ? (L.paw ?? L.hoof ?? legCol) : far(L.paw ?? L.hoof ?? legCol);
    limb(p, [hip, knee, ft], [lw * 1.15, lw * 0.82, lw * 0.7], col, L.paw ? "hoof" : foot, fcol);
  };
  const fx = bx + BL * 0.55, rx = bx - BL * 0.55;
  // far legs, tail, neck base: behind the body
  leg(fx - 14, 0.5, false, true); leg(rx + 14, 0.0, false, false);
  const tb: P2 = [bx - BL * 0.96, by - BH * 0.3];
  const tailCol = L.tail === "bushy" || (L.tail === "tuft" && L.mane) ? L.mane ?? L.body : L.body;
  if (L.tail === "thin" || L.tail === "tuft") {
    const tip: P2 = [tb[0] - 60, tb[1] + (L.tail === "tuft" ? 120 : 30) - 50 * run];
    p.line(curve(tb, [tb[0] - 50, tb[1] - 30], tip, 10), L.body, Math.max(16, BH * 0.18));
    if (L.tail === "tuft") p.ell(tip[0], tip[1] + 12, 16, 26, L.mane ?? mul(L.body, [0.55, 0.5, 0.5]), 7);
  } else if (L.tail === "up") {
    p.line(curve(tb, [tb[0] - 60, tb[1] - 60], [tb[0] - 40, tb[1] - 170], 12), L.body, Math.max(18, BH * 0.28));
    p.line(curve([tb[0] - 40, tb[1] - 168], [tb[0] - 30, tb[1] - 205], [tb[0] - 2, tb[1] - 200], 6), L.body, Math.max(18, BH * 0.28));
  } else if (L.tail === "wag") {   // a dog's tail: up and back, tapering, no hook
    const tw = Math.max(16, BH * 0.22), tip: P2 = [tb[0] - 95, tb[1] - 115];
    const dx = tip[0] - tb[0], dy = tip[1] - tb[1], n = Math.hypot(dx, dy), nx = -dy / n, ny = dx / n;
    const tl: P2[] = [[tb[0] + nx * tw, tb[1] + ny * tw], ...curve([tb[0] + nx * tw * 0.5 - 30, tb[1] + ny * tw * 0.5 - 50], [tip[0] + 10, tip[1] + 30], tip, 8), [tb[0] - nx * tw, tb[1] - ny * tw]];
    p.gradFill(tl, L.body2, L.body, lt); p.inkRing(tl, 8, th);
  } else if (L.tail === "bushy") {
    const tl: P2[] = [[tb[0] + 14, tb[1] - 16], ...curve([tb[0] - 40, tb[1] - 20], [tb[0] - 110, tb[1] + 40], [tb[0] - 80, tb[1] + 190], 10), [tb[0] - 40, tb[1] + 180], ...curve([tb[0] - 40, tb[1] + 150], [tb[0] - 50, tb[1] + 40], [tb[0] + 10, tb[1] + 24], 8)];
    p.gradFill(tl, tailCol, mul(tailCol, [0.8, 0.8, 0.8]), lt); p.inkRing(tl, 8, th);
  } else if (L.tail === "curl") {
    p.arc(tb[0] - 16, tb[1] - 6, 18, 18, 30, 330, 7, mul(L.body, [0.85, 0.75, 0.75]));
  } else if (L.tail === "rat") {   // long bare tail: down off the rump, trailing on the ground, the tip curling up
    const tc = L.tailCol ?? "#f0a2a4", w0 = Math.max(16, BH * 0.3), sw = 14 * Math.sin(TWO * phase);
    const r0: P2 = [tb[0] + 14, tb[1] + BH * 0.35];
    const pts = run > 0.3
      ? curve(r0, [r0[0] - 150, r0[1] - 10 + sw], [r0[0] - 330, r0[1] - 60 - sw], 16)
      : [...curve(r0, [r0[0] - 90, FOOT - 40], [r0[0] - 200, FOOT - 22 + sw * 0.3], 10), ...curve([r0[0] - 200, FOOT - 22 + sw * 0.3], [r0[0] - 290, FOOT - 22], [r0[0] - 330, FOOT - 80 - sw], 10).slice(1)];
    const tl = taperPts(pts, w0, 7);
    p.gradFill(tl, tc, mul(tc, [0.85, 0.78, 0.8]), lt); p.inkRing(tl, 8, th);
  } else if (L.tail === "nub") {   // the cut-off tail: a short pink stub, its end wrapped in a white bandage with a red spot
    const tc = L.tailCol ?? "#f0a2a4", w0 = Math.max(16, BH * 0.3), r0: P2 = [tb[0] + 14, tb[1] + BH * 0.35];
    const end: P2 = [r0[0] - 78, r0[1] - 22], wrap: P2 = [end[0] + 6, end[1] + 2];
    const st = taperPts([r0, [r0[0] - 40, r0[1] - 4], end], w0, w0 * 0.85);
    p.gradFill(st, tc, mul(tc, [0.85, 0.78, 0.8]), lt); p.inkRing(st, 8, th);
    const bd = rrectRot(wrap[0], wrap[1], 15, w0 * 0.72, 70);
    p.poly(bd, "#fbfaf6", 7);
    p.clip(bd, () => { for (const d of [-5, 6]) p.stroke([[wrap[0] + d - 16, wrap[1] - 12], [wrap[0] + d + 16, wrap[1] + 12]], 2.5, "#cfc8c0"); });
    p.ell(wrap[0] - 8, wrap[1] - 5, 7, 9, "#d84a4a", 0, 0, 360, 70);
    p.poly(bd, null, 7);
  } else p.ell(tb[0] + 8, tb[1] + 4, 24, 20, L.body2, 7);
  // neck (behind the body and the head)
  const nl = (L.neck ?? 0.2) * BH * 1.6, up = (L.neckUp ?? 0.6) * (1 - graze);
  const hs = (L.head ?? 0.9) * BH * 0.9, na = rad(-90 * up - 10 + 75 * graze);
  const sh: P2 = [bx + BL * 0.72, by - BH * 0.35];
  const hc: P2 = [sh[0] + Math.cos(na) * nl + hs * 0.35 + graze * hs * 0.9, sh[1] + Math.sin(na) * nl - hs * 0.2 * (1 - graze) + graze * (legLen * 0.75 + BH * 0.2 - nl * 0.3)];
  if (nl > 0 || graze > 0) {
    const nw0 = Math.min(BH * 1.25, hs * 1.4), nw1 = hs * 1.05;
    const dx = hc[0] - sh[0], dy = hc[1] - sh[1], n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n;
    const neck: P2[] = [[sh[0] - nx * nw0 / 2 - 20, sh[1] - ny * nw0 / 2 + 10], [hc[0] - nx * nw1 / 2, hc[1] - ny * nw1 / 2], [hc[0] + nx * nw1 / 2, hc[1] + ny * nw1 / 2], [sh[0] + nx * nw0 / 2 - 20, sh[1] + ny * nw0 / 2 + 30]];
    p.gradFill(neck, L.body2, L.body, lt); p.inkRing(neck, 9, th);
    if (L.mane && L.ears !== "round") p.line(curve([sh[0] - 50, sh[1] - BH * 0.25], [(sh[0] + hc[0]) / 2 - nx * nw1 * 0.5, (sh[1] + hc[1]) / 2 - ny * nw1 * 0.5], [hc[0] - hs * 0.4, hc[1] - hs * 0.7], 10), L.mane, 26);
  }
  // body: a bean (deeper at the chest), with a hump, wool, belly, spots or stripes
  const body: P2[] = [];
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * TWO, cx = Math.cos(a), sy = Math.sin(a);
    const se = (v: number) => Math.sign(v) * Math.abs(v) ** 0.8;           // squarer than an ellipse
    let x = BL * se(cx), y = BH * se(sy) * (1 + 0.1 * cx);
    if (sy < 0 && L.hump) y -= BH * 0.95 * L.hump * Math.exp(-((cx + 0.05) ** 2) / 0.05);
    if (L.hunch) {   // arched back: high over the hips, low at the shoulders; a rounder rump
      if (sy < 0) y -= BH * L.hunch * Math.exp(-((cx + 0.35) ** 2) / 0.3) - BH * 0.25 * L.hunch * Math.max(0, cx);
      else y -= BH * 0.12 * L.hunch * Math.max(0, cx);
    }
    if (L.wool) { const k = 1 + (sy < 0.3 ? 0.09 : 0.04) * Math.abs(Math.sin(a * 9)); x *= k; y *= k; }
    body.push([bx + x, by + y]);
  }
  if (L.udder) { const ux = bx - BL * 0.25, uy = by + BH * 0.95; p.ell(ux, uy, BH * 0.36, BH * 0.3, L.udder, 7); for (const d of [-1, 0, 1]) p.line([[ux + d * BH * 0.18, uy + BH * 0.2], [ux + d * BH * 0.2, uy + BH * 0.42]], L.udder, 12); }
  leg(fx + 16, 0.0, true, true); leg(rx - 14, 0.5, true, false);   // near legs: tops tuck under the body, no seam
  p.gradFill(body, L.body2, L.body, lt, 0.2);
  p.clip(body, () => {
    if (L.belly) p.ell(bx + BL * 0.1, by + BH * 1.0, BL * 0.75, BH * 0.45, L.belly, 0);
    if (L.spots) for (let k = 0; k < 5; k++) p.ell(bx - BL * 0.7 + BL * 1.3 * rnd(3, k), by - BH * 0.5 + BH * 1.1 * rnd(5, k), 28 + 26 * rnd(8, k), 20 + 18 * rnd(9, k), L.spots, 0, 0, 360, rnd(2, k) * 3);
    if (L.stripes) for (let k = 0; k < 4; k++) p.stroke([[bx - BL * 0.5 + k * BL * 0.3, by - BH * 1.05], [bx - BL * 0.55 + k * BL * 0.3, by - BH * 0.45]], 10, L.stripes);
  });
  p.inkRing(body, 11, th);
  // lion's ruff behind the head
  if (L.mane && L.ears === "round") {
    const ruff: P2[] = [];
    for (let i = 0; i < 60; i++) { const a = (i / 60) * TWO, r = hs * 1.55 * (1 + 0.07 * Math.abs(Math.sin(a * 7))); ruff.push([hc[0] - hs * 0.15 + r * Math.cos(a), hc[1] + hs * 0.05 + r * Math.sin(a)]); }
    p.gradFill(ruff, L.mane, mul(L.mane, [0.8, 0.78, 0.78]), lt); p.inkRing(ruff, 10, th);
  }
  const talk = o.talk ?? 0, said = talk > 0 && !open;
  if (L.point) { pointHead(p, L, hc, hs, rad(35 * graze + 8 * run), lt, face, expr, blink, open, talk); return; }
  const tilt = rad(35 * graze + 8 * run), c = Math.cos(tilt), s = Math.sin(tilt);
  const R2 = (dx: number, dy: number): P2 => [hc[0] + dx * c - dy * s, hc[1] + dx * s + dy * c];
  const earCol = L.ear ?? L.body;
  const ear = (dx: number, near: boolean) => {
    const col = near ? earCol : far(earCol), e = (pts: [number, number][]) => pts.map(([x, y]) => R2(x * hs, y * hs));
    if (L.ears === "point") { const pts = e([[dx - 0.38, -0.55], [dx - 0.05, -1.32], [dx + 0.28, -0.6]]); p.poly(pts, col, 8); if (near) p.poly(e([[dx - 0.24, -0.66], [dx - 0.06, -1.1], [dx + 0.14, -0.68]]), mul(col, [1.1, 0.85, 0.85]), 0); }
    else if (L.ears === "flop") p.poly(e([[dx - 0.25, -0.72], [dx - 0.72, -0.2], [dx - 0.6, 0.28], [dx - 0.25, 0.2], [dx + 0.1, -0.7]]), col, 8);
    else if (L.ears === "side") { const [ex, ey] = R2((dx - 0.55) * hs, -0.45 * hs); p.ell(ex, ey, hs * 0.42, hs * 0.16, col, 8, 0, 360, tilt + rad(-15)); }
    else if (L.ears === "long") p.poly(e([[dx - 0.2, -0.7], [dx - 0.35, -1.6], [dx + 0.05, -1.65], [dx + 0.15, -0.7]]), col, 8);
    else if (L.ears === "round") { const [ex, ey] = R2((dx - 0.05) * hs, -0.82 * hs); p.ell(ex, ey, hs * 0.26, hs * 0.24, col, 8); }
    else { const [ex, ey] = R2((dx - 0.5) * hs, -0.6 * hs); p.ell(ex, ey, hs * 0.34, hs * 0.15, col, 8, 0, 360, tilt - rad(25)); }
  };
  ear(-0.25, false);
  if (L.horns) for (const d of [0, 1]) {   // curved horns that clear the head outline (a cow's silhouette cue)
    const a0 = R2((-0.1 + d * 0.25) * hs, -0.75 * hs), k1 = R2((-0.35 + d * 0.75) * hs, -1.15 * hs), a1 = R2((-0.2 + d * 0.85) * hs, -1.45 * hs);
    p.line(curve(a0, k1, a1, 8), d ? L.horns : mul(L.horns, [0.85, 0.85, 0.85]), 18);
  }
  // head + muzzle
  const H = blobPts(hc[0], hc[1], { a: hs, b: hs * 0.9, nTop: 2.2, nBot: 2.4, egg: 0.06, asym: 0.05, rot: tilt, noise: 0.01, seed: 4 });
  p.gradFill(H, L.body2, L.body, lt); p.inkRing(H, 10, th);
  const sn = (L.snout ?? 0.8) * hs;
  const mc = R2(hs * 0.55 + sn * 0.45, hs * 0.32), mrx = Math.max(hs * 0.42, sn * 0.62), mry = hs * (L.snout ?? 0.8) > hs * 0.9 ? hs * 0.5 : hs * 0.42;
  const M = blobPts(mc[0], mc[1], { a: mrx, b: mry, nTop: 2.3, nBot: 2.3, egg: 0, asym: 0, rot: tilt, noise: 0.01, seed: 6 });
  p.gradFill(M, L.muzzle ?? L.body2, mul(L.muzzle ?? L.body2, [0.86, 0.84, 0.86]), lt); p.inkRing(M, 8, th);
  const tip = R2(hs * 0.55 + sn * 0.45 + mrx * 0.78, hs * 0.32 - mry * 0.35);
  if (L.nose) p.ell(tip[0] - 4, tip[1], mry * 0.32, mry * 0.24, L.nose, 5);
  else { p.dot(tip[0] - mrx * 0.15, tip[1] + 4, 6); }
  if (L.whiskers) for (const d of [-1, 1]) p.stroke([[tip[0] - 14, tip[1] + 14], [tip[0] + 44, tip[1] + 14 + d * 16]], 3);
  ear(0.12, true);
  // face: the people's eye + brow, mouth along the muzzle
  const u = (2 * hs) / 100;
  const eyeP = R2(hs * 0.3, -hs * 0.1), mo = R2(hs * 0.55 + sn * 0.45 + mrx * 0.2, hs * 0.32 + mry * 0.55);
  critterFace(p, eyeP[0], eyeP[1], u * 1.7, open && expr === "neutral" ? "shock" : expr, blink, L.body2, open || said ? mo : undefined, 0.8, said ? talk : undefined);
  if (!open && !said) p.stroke([[mo[0] - mrx * 0.45, mo[1] - 4], [mo[0] + mrx * 0.25, mo[1] - 6]], 5);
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