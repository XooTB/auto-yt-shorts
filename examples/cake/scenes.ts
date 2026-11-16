// STORY. Who is on screen in each shot of "Let Them Eat Brioche", what they do and when (timed to the word times W
// in story.ts), plus the story's prop and effect cards. Built with the engine's stage helpers (engine/stage.ts).
import { Expr, FrontOpts, Outfit } from "./engine/toon";
import {
  Stage, CamInfo, Who, newStage, hh, q, lidAt, person, handAt, beside, walkPhase, prop, card, sparkle, poof, pop, LEAD,
} from "./engine/stage";
import { fxSteam, fxSmoke, fxCross, fxPoof } from "./engine/fxcards";
import { V3, smooth, clamp01 } from "./engine/timeline";
import {
  GIRL, QUEEN, KING, DAUPHIN, ROUSSEAU, BAKER, WORKER, FARMER, parisian, marketWoman, prisoner, baker as bakerHat, Icon,
  fxLoaf, fxCoinStack, COIN_H, fxWheat, fxHail, fxBubble, fxIcon, fxBarrel, fxPaper,
  fxBareTable, fxPocket, fxPoster, fxCarriage, CAR_W, CAR_H,
} from "./roles";
import {
  W, GIRL_AT, ROUSSEAU_AT, FARMER_AT, WORKER_AT, BAKER_AT, TABLE_X, RUMOUR_X, GATE, BARRELS, QUEEN_AT, POSTER_X, carX, CAR_Z,
} from "./story";

const bubble = (out: Stage, t: number, t0: number, icon: Icon, at: V3, w: number, speech = false) => {
  const s = pop(t, t0, 0.22);
  if (s <= 0) return;
  card(out, `bub|${icon}|${speech}`, 420, 420, (p) => fxBubble(p, icon, 1, speech), at, w * q(s, 20));
};
const coinStack = (out: Stage, n: number, x: number, y: number, z: number, w: number) => {
  const k = Math.max(1, Math.min(53, Math.round(n)));
  prop(out, `stack${k}`, 220, 1400, (p) => fxCoinStack(p, k), x, y - (w * 10) / 220, z, w);
  return y + (w * (k * COIN_H + 10)) / 220; // top of the stack
};

// ---------------- the shots ----------------
const PARIS = Array.from({ length: 30 }, (_, v) => parisian(v));
const WOMEN = Array.from({ length: 24 }, (_, v) => marketWoman(v));
const PRISONERS = Array.from({ length: 7 }, (_, v) => prisoner(v));
const P = (i: number): Who => ({ i: i + 100, o: PARIS[i % 30], okey: `p${i % 30}` });
const KID = 0.72;
const girl = (out: Stage, cam: CamInfo, t: number, at: V3, fo: FrontOpts, swaps: number[] = []) =>
  person(out, cam, { i: 1, o: GIRL, okey: "girl" }, at[0], at[1], at[2], { blink: lidAt(t, 1, swaps), ...fo }, KID);
const queen = (out: Stage, cam: CamInfo, t: number, at: V3, fo: FrontOpts, swaps: number[] = [], o = QUEEN, okey = "queen", shadow = true) =>
  person(out, cam, { i: 2, o, okey }, at[0], at[1], at[2], { blink: lidAt(t, 2, swaps), ...fo }, 1, false, shadow);

/** shot 1: the little girl playing with her doll in the palace garden */
const hook = (cam: CamInfo, t: number, out: Stage) => {
  const laugh = t >= W.played - 0.3;
  girl(out, cam, t, GIRL_AT, { expr: laugh ? "laugh" : t < W.blamed ? "smile_closed" : "grin", prop: ["raise", "doll", q(Math.sin(t * 5.5) * 0.6, 30)],
    headTilt: q(4 * Math.sin(t * 2.2), 6), wave: laugh ? q(Math.sin(t * 8), 30) : undefined }, [W.blamed, W.played - 0.3]);
  const H = handAt(cam, GIRL_AT[0], 0, GIRL_AT[2], "raise", KID);
  sparkle(out, t, [[H[0], H[1] + 0.25, H[2] - 0.05], [H[0] + 0.18, H[1] + 0.1, H[2] - 0.05]], 1.3, 0.16);
  person(out, cam, { i: 3, o: { ...PARIS[4], hat: "bonnet", dress: "#9a7ab8", jacket: "#8a6aa8" }, okey: "gov" }, -1.9, 0, 7.0, { expr: "smile_closed", blink: lidAt(t, 3) });
};

/** shot 2: Rousseau writes about "a great princess" */
const writer = (cam: CamInfo, t: number, out: Stage) => {
  const [x, y, z] = ROUSSEAU_AT;
  const writing = t < W.princess - 0.2 || (t > W.princess + 0.9 && t < W.brioche - 0.3);
  person(out, cam, { i: 4, o: ROUSSEAU, okey: "rou" }, x, y, z, {
    mode: "sit", prop: ["hold", "quill"], expr: t >= W.brioche ? "grin" : t >= W.princess ? "stern" : "smile",
    headTilt: writing ? q(3 * Math.sin(t * 7), 10) : 6, tilt: writing ? 4 : 0, blink: lidAt(t, 4, [W.princess, W.brioche]), look: writing ? 0 : -1,
  }, 1, false, false);
  out.fx.push({ key: "paper", cw: 300, ch: 220, draw: fxPaper, x: x - 0.05, y: 0.775, z: 3.35, w: 0.5, h: 0.36, flat: true, rot: 0.15 });
  const B = beside(cam, x, 2.32, z, 0.62, 0.05);
  bubble(out, t, W.princess - 0.1, t >= W.brioche - LEAD ? "brioche" : "princess", B, 1.05);
  if (t >= W.brioche - LEAD) { poof(out, t, W.brioche, B, 0.9); sparkle(out, t, [[B[0], B[1] + 0.3, B[2] - 0.05]], 1.4, 0.22); }
};

/** shot 3: Vienna, far away; the girl is just nine */
const vienna = (cam: CamInfo, t: number, out: Stage) => {
  const hop = t >= W.nine - 0.15 ? Math.max(0, Math.sin((t - W.nine + 0.15) * 9)) * 0.22 : 0;
  girl(out, cam, t, [2.6, hop, 2], { expr: t >= W.nine - 0.1 ? "laugh" : "grin", prop: ["raise", "doll", q(Math.sin(t * 6), 30)], wave: q(Math.sin(t * 7), 30) }, [W.nine - 0.1]);
  person(out, cam, { i: 3, o: { ...PARIS[4], hat: "bonnet", dress: "#9a7ab8", jacket: "#8a6aa8" }, okey: "gov" }, 1.5, 0, 3.6, { expr: "smile_closed", blink: lidAt(t, 3) });
};

/** shot 4: the hailstorm flattens the wheat */
const WHEAT: [number, number, number][] = [];
for (let iz = 0; iz < 18; iz++) for (let ix = 0; ix < 18; ix++) {
  const x = -5 + ix * 0.78 + (hh(ix, iz) - 0.5) * 0.4, z = 2.4 + iz * 0.8 + (hh(iz, ix + 50) - 0.5) * 0.3;
  if (Math.abs(x - FARMER_AT[0]) < 0.55 && Math.abs(z - FARMER_AT[2]) < 0.45) continue;
  WHEAT.push([x, z, 1 + Math.floor(hh(ix * 3, iz) * 4)]);
}
const storm = (cam: CamInfo, t: number, out: Stage) => {
  const hit = t >= W.hailstorm - 0.2, flat = t >= W.flattens;
  const [fx0, , fz] = FARMER_AT;
  person(out, cam, { i: 5, o: FARMER, okey: "farm" }, fx0, 0, fz, flat
    ? { expr: t < W.flattens + 0.5 ? "shock" : "pained", cheer: q(Math.sin(t * 10), 30), wave: q(Math.sin(t * 10 + 1.5), 30), blink: lidAt(t, 5, [W.flattens]) }
    : { expr: hit ? "shock" : "neutral", look: hit ? 0 : -1, blink: lidAt(t, 5, [W.hailstorm - 0.2]) });
  for (const [x, z, seed] of WHEAT) {
    const u = flat ? smooth((t - W.flattens - (x + 5) * 0.025 - (z - 1) * 0.008) / 0.22) : 0, k = q(u, 6);
    prop(out, `wheat${seed}|${k}`, 300, 420, (p) => fxWheat(p, k, seed), x, -0.02, z, 0.82);
  }
  if (t >= 12.55) for (let n = 0; n < 150; n++) { // hail
    const rate = 1.1 + 0.5 * hh(n, 1), u = (t * rate + hh(n, 2)) % 1, x = -4 + 12 * hh(n, 3), z = 0.6 + 12 * hh(n, 4);
    const y = 7.5 - 7.6 * u;
    if (y < 0.02) continue;
    out.fx.push({ key: "hail", cw: 64, ch: 64, draw: fxHail, x, y, z, w: 0.13 + 0.07 * hh(n, 5), h: 0.13 + 0.07 * hh(n, 5) });
  }
};

/** the bakery counter: a loaf and the price in coins */
const counter = (out: Stage, n: number, sparkleT = -1, t = 0) => {
  prop(out, "loafBig", 400, 160, fxLoaf, -0.42, 1.03, 7.2, 0.72);
  const top = coinStack(out, n, 0.42, 1.04, 7.18, 0.3);
  if (sparkleT >= 0) sparkle(out, t, [[0.42, top + 0.05, 7.1], [0.3, top - 0.2, 7.1]], 1.6, 0.22);
  return top;
};
/** shot 5: bread prices climb; the worker's 20 sous, the 14-sou loaf */
const bakery = (cam: CamInfo, t: number, out: Stage) => {
  const n = 3 + 11 * smooth((t - W.bread) / (W.climb + 0.4 - W.bread));
  const gave = t >= W.loaf + 0.45, paid = t >= W.fourteen - LEAD;
  counter(out, n, paid ? 1 : -1, t);
  const [bx, , bz] = BAKER_AT, [wx, , wz] = WORKER_AT;
  person(out, cam, { i: 6, o: BAKER, okey: "baker" }, bx, 0, bz, t < W.loaf
    ? { expr: t < W.earns ? "smile" : "neutral", prop: ["hold", "loaf"] }
    : gave ? { expr: "smile_closed", prop: ["give", "loaf", q(1 - smooth((t - W.loaf - 0.45) / 0.3), 30)] } : { expr: "smile", prop: ["give", "loaf", q(smooth((t - W.loaf) / 0.3), 30)] }, 1, true, false);
  person(out, cam, { i: 7, o: WORKER, okey: "worker" }, wx, 0, wz, t < W.earns - 0.1
    ? { expr: "neutral", blink: lidAt(t, 7) }
    : t < W.loaf ? { expr: "smile", prop: ["raise", "coins", q(0.3 * Math.sin(t * 6), 30)], blink: lidAt(t, 7, [W.earns]) }
      : !gave ? { expr: "nervous", prop: ["give", "coins", q(smooth((t - W.loaf) / 0.3), 30)] }
        : { expr: paid ? "pained" : "nervous", prop: ["hold", "loaf"], look: -1, blink: lidAt(t, 7, [W.fourteen]) });
  if (t >= W.earns - 0.1 && t < W.loaf) { const H = handAt(cam, wx, 0, wz, "raise"); sparkle(out, t, [[H[0], H[1] + 0.2, H[2] - 0.05]], 1.6, 0.2); }
  if (paid) { const H = handAt(cam, wx, 0, wz, "hold"); card(out, "pocket", 140, 140, fxPocket, [H[0] - cam.right.x * 0.28, 0.92, H[2] - 0.05], 0.2); }
  for (let i = 0; i < 4; i++) person(out, cam, P(i + 10), 3.2 + i * 1.3, 0, 9.4 + hh(i, 3) * 0.6, { expr: "neutral", blink: lidAt(t, i + 10), mode: "stroll", phase: walkPhase(t, i) });
};

/** shot 6: a family spends almost every coin on bread */
const family = (cam: CamInfo, t: number, out: Stage) => {
  const poor = t >= W.every - 0.15;
  const [f0, f1, k0, k1] = [PARIS[0], { ...PARIS[1], hat: "bonnet" }, PARIS[2], PARIS[7]];
  person(out, cam, { i: 20, o: f0, okey: "dad" }, TABLE_X - 0.95, 0.46, 6.65, poor ? { mode: "sit", expr: "nervous", prop: ["give", "none", 0.7] } : { mode: "sit", expr: "neutral", look: 1 }, 1, false, false);
  person(out, cam, { i: 21, o: f1, okey: "mum" }, TABLE_X + 0.95, 0.46, 6.65, { mode: "sit", expr: "nervous", look: -1, blink: lidAt(t, 21) }, 1, true, false);
  person(out, cam, { i: 22, o: { ...k0, build: "kid" }, okey: "kid0" }, TABLE_X - 0.3, 0.62, 6.4, { mode: "sit", expr: poor ? "pained" : "neutral", blink: lidAt(t, 22) }, KID, false, false);
  person(out, cam, { i: 23, o: { ...k1, build: "kid" }, okey: "kid1" }, TABLE_X + 0.32, 0.62, 6.4, { mode: "sit", expr: "nervous", look: -1, blink: lidAt(t, 23) }, KID, false, false);
  prop(out, "bare", 800, 200, fxBareTable, TABLE_X, 0.79, 5.75, 1.5);
  if (poor) { const H = handAt(cam, TABLE_X - 0.95, 0.46, 6.65, "give"); card(out, "pocket", 140, 140, fxPocket, [H[0], H[1] - 0.6, H[2] - 0.05], 0.24 * q(pop(t, W.every - 0.15), 20)); }
};

/** shots 7-8: the rumour; Paris boils */
const ROW: [number, number][] = [[-2.2, 4.7], [-1.3, 5.4], [-0.4, 4.8], [0.5, 5.5], [1.4, 4.8], [2.3, 5.4]];
const rumour = (cam: CamInfo, t: number, out: Stage, boil: boolean) => {
  const shocked = t >= W.cake + 0.45;
  ROW.forEach(([dx, z], i) => {
    const x = RUMOUR_X + dx, wt = 23.1 + i * 0.19, whisp = t >= wt && t < wt + 0.38 && !boil;
    const o = boil ? { ...PARIS[i + 3], skin: "#f08870" } : PARIS[i + 3];
    const fo: FrontOpts = boil
      ? { expr: i % 2 ? "stern" : "pained", cheer: q(Math.sin(t * 11 + i), 30), wave: q(Math.sin(t * 11 + i * 2), 30), headTilt: q(5 * Math.sin(t * 14 + i), 10), blink: 0 }
      : shocked ? { expr: "shock", look: 0, blink: lidAt(t, i + 30, [W.cake + 0.45]) }
        : { expr: whisp ? "whistle" : t > wt ? "nervous" : "neutral", tilt: whisp ? -7 : 0, look: i % 2 ? 1 : -1, blink: lidAt(t, i + 30) };
    person(out, { ...cam }, { i: i + 30, o, okey: (boil ? "red" : "") + `p${i + 3}` }, x, boil ? Math.max(0, Math.sin(t * 9 + i * 1.7)) * 0.08 : 0, z, fo);
    if (whisp) card(out, "bub|dots|s", 420, 420, (p) => fxBubble(p, "dots", 1, true), beside(cam, x, 2.2, z, 0.38, 0.05), 0.55);
    if (boil) {
      const k = q((t * 1.6 + i * 0.27) % 1, 12);
      card(out, `steam${k}`, 240, 300, (p) => fxSteam(p, k), [x, 2.15, z - 0.04], 0.55, 0, true);
    }
  });
  for (let i = 0; i < 6; i++) person(out, cam, P(i + 14), RUMOUR_X - 3 + i * 1.2, 0, 8.6 + hh(i, 6) * 0.5,
    { expr: boil ? "stern" : shocked ? "shock" : "neutral", blink: lidAt(t, i + 14), cheer: boil ? q(Math.sin(t * 10 + i), 30) : undefined });
  if (!boil) {
    const C: V3 = [RUMOUR_X, 2.85, 5.75];
    bubble(out, t, W.queenSaid - 0.05, t >= W.cake - LEAD ? "cake" : "queen", C, 1.45, true);
    if (t >= W.cake - LEAD) poof(out, t, W.cake, C, 1.2);
  }
};

/** shot 9: July 14th, 1789: bread at its highest price of the century */
const century = (cam: CamInfo, t: number, out: Stage) => {
  const n = 14 + 39 * smooth((t - (W.breadHits - 0.2)) / (W.century - W.breadHits + 0.1));
  const top = coinStack(out, n, 0.42, 1.04, 7.18, 0.36);
  prop(out, "loafBig", 400, 160, fxLoaf, -0.42, 1.03, 7.2, 0.72);
  if (t >= W.century - LEAD) { sparkle(out, t, [[0.42, top + 0.06, 7.1], [0.6, top - 0.3, 7.1], [0.25, top - 0.6, 7.1]], 1.7, 0.3); poof(out, t, W.century, [0.42, top, 7.1], 0.7); }
  const up = t >= W.breadHits;
  person(out, cam, { i: 6, o: BAKER, okey: "baker" }, BAKER_AT[0], 0, BAKER_AT[2], { expr: up ? "shock" : "nervous", look: 1, headTilt: up ? -6 : 0, blink: lidAt(t, 6, [W.breadHits]) }, 1, true, false);
  person(out, cam, P(5), 1.25, 0, 6.2, { expr: up ? "shock" : "nervous", prop: ["hold", "coin"], look: -1, blink: lidAt(t, 105, [W.breadHits]) });
};

/** shot 10: the crowd storms the Bastille */
const stormB = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - 31.2;
  for (let i = 0; i < 34; i++) {
    const row = i % 4, x = -8 + (i >> 2) * 1.2 + hh(i, 1) * 0.7 + 2.0 * u, z = 1.5 + row * 1.3 + hh(i, 2) * 0.6 + 1.2 * u;
    const it = (["pike", "loaf", "pike", "none"] as const)[i % 4];
    person(out, cam, P(i), x, 0, z, {
      mode: "march", phase: walkPhase(t, i, 1.6), expr: (["stern", "laugh", "grin", "stern"] as Expr[])[i % 4], facing: -1,
      ...(it === "none" ? { cheer: q(Math.sin(t * 9 + i), 30) } : { prop: ["raise", it, q(0.4 * Math.sin(t * 7 + i), 30)] }), blink: lidAt(t, i + 100),
    });
  }
  if (t >= W.storms - 0.3) for (const [k, x] of [[0, -8], [1, 8], [2, 24]] as const) {
    const v = (t - W.storms + 0.3 - k * 0.12) / 1.6;
    if (v > 0 && v < 1) card(out, `smoke${q(v, 16)}|${k}`, 400, 400, (p) => fxSmoke(p, q(v, 16), k + 1), [x, 25.5 + 2 * v, GATE[2] - 4], 5 + 3 * v, 0, true);
  }
};

/** shot 11: only seven prisoners */
const prisoners = (cam: CamInfo, t: number, out: Stage) => {
  for (let k = 0; k < 7; k++) {
    const t0 = 33.45 + k * 0.17, d = (t - t0) * 0.95;
    if (d < 0) continue;
    const z = GATE[2] - 0.6 - Math.min(d, 5.2 - Math.abs(k - 3) * 0.35), x = (k - 3) * 0.6 * Math.min(1, d / 2.5);
    person(out, cam, { i: 40 + k, o: PRISONERS[k], okey: `pr${k}` }, x, 0, z, { mode: "stroll", phase: walkPhase(t, k, 0.9), expr: k % 3 === 1 ? "dazed" : k % 2 ? "nervous" : "shock", blink: lidAt(t, 40 + k), look: k < 3 ? 1 : -1 });
  }
  for (let i = 0; i < 10; i++) {
    const side = i % 2 ? 1 : -1, k = i >> 1, x = side * (1.75 + k * 0.5 + hh(i, 4) * 0.25), z = 23.6 + k * 0.75 + hh(i, 5) * 0.4;
    person(out, cam, P(i + 8), x, Math.max(0, Math.sin(t * 8 + i * 2)) * 0.1, z, { expr: i % 3 ? "laugh" : "grin", cheer: q(Math.sin(t * 9 + i), 30), wave: q(Math.sin(t * 9 + i * 1.3), 30), blink: lidAt(t, i + 108) });
  }
};

/** shot 12: two hundred and fifty barrels of gunpowder */
const PILE: [number, number, number, number][] = [];
for (let deep = 0; deep < 3; deep++) for (let L = 0; L < 7; L++) for (let k = 0; k < 9 - L; k++)
  PILE.push([BARRELS[0] + (k - (8 - L) / 2) * 0.66 + deep * 0.33, L * 0.78, BARRELS[2] + 1.0 + deep * 0.75 + L * 0.12, 1 + ((k + L * 3 + deep) % 5)]);
const barrels = (cam: CamInfo, t: number, out: Stage) => {
  for (const [x, y, z, s] of PILE) prop(out, `barrel${s}`, 220, 280, (p) => fxBarrel(p, s), x, y, z, 0.7);
  const boom = t >= W.gunpowder - LEAD;
  for (let i = 0; i < 6; i++) {
    const x = BARRELS[0] - 2.4 + i * 0.95, z = BARRELS[2] - 1.3 + (i % 2) * 0.6;
    person(out, cam, P(i + 16), x, 0, z, boom ? { expr: "shock", blink: lidAt(t, i + 116, [W.gunpowder]) } : { expr: i % 2 ? "laugh" : "grin", cheer: q(Math.sin(t * 8 + i), 30), blink: lidAt(t, i + 116) });
    if (i % 2 === 0) prop(out, `barrel${(i % 5) + 1}`, 220, 280, (p) => fxBarrel(p, (i % 5) + 1), x + cam.right.x * 0.12, 0, z - 0.32, 0.62);
  }
  for (let i = 0; i < 8; i++) { // more of the crowd hauling barrels in the wide
    const x = BARRELS[0] - 7 + i * 1.2 + hh(i, 8), z = BARRELS[2] - 4 + hh(i, 9) * 2;
    person(out, cam, P(i + 22), x, 0, z, { expr: boom ? "shock" : "grin", cheer: boom ? undefined : q(Math.sin(t * 8 + i), 30), blink: lidAt(t, i + 122) });
  }
  if (t >= W.gunpowder - 0.4) { const v = clamp01((t - W.gunpowder + 0.4) / 1.2); card(out, `smoke${q(v, 16)}|9`, 400, 400, (p) => fxSmoke(p, q(v, 16), 9), [BARRELS[0] + 0.6, 4.8 + v, BARRELS[2] + 1.2], 2 + 2 * v, 0, true); }
  sparkle(out, t, [[BARRELS[0] - 0.2, 5.5, BARRELS[2] + 1.0], [BARRELS[0] + 1.2, 3.2, BARRELS[2] + 0.9]], 1.2, 0.3);
};

/** shot 13: and the queen? that little girl from Vienna: Marie Antoinette */
const COURT: [number, number, Outfit][] = [[-2.2, 7.5, { ...KING, sash: undefined, jacket: "#7a3a5a", build: "adult" }], [2.4, 7.8, { ...ROUSSEAU, jacket: "#3a6a5a", hair: "#ecebe6" }]];
const reveal = (cam: CamInfo, t: number, out: Stage) => {
  const kid = t >= W.littleGirl - LEAD && t < W.marie - LEAD;
  if (kid) girl(out, cam, t, QUEEN_AT, { expr: "grin", prop: ["raise", "doll", q(0.4 * Math.sin(t * 6), 30)], wave: q(Math.sin(t * 7), 30) }, [W.littleGirl]);
  else queen(out, cam, t, QUEEN_AT, t >= W.marie ? { expr: "smile_closed", prop: ["hold", "fan"], headTilt: 4 } : { expr: "smile", prop: ["hold", "fan"], look: -1 }, [W.marie]);
  poof(out, t, W.littleGirl, [QUEEN_AT[0], 1.2, QUEEN_AT[2] - 0.1], 1.5);
  poof(out, t, W.marie, [QUEEN_AT[0], 1.3, QUEEN_AT[2] - 0.1], 1.6);
  if (t >= W.marie) sparkle(out, t, [[0.55, 2.2, 3.9], [-0.6, 1.9, 3.9], [0.35, 1.0, 3.9]], 1.3, 0.25);
  COURT.forEach(([x, z, o], i) => person(out, cam, { i: 50 + i, o, okey: `court${i}` }, x, 0, z, { expr: "smile_closed", blink: lidAt(t, 50 + i) }));
};

/** shot 14: she never said it; brioche, not cake */
const never = (cam: CamInfo, t: number, out: Stage) => {
  const shake = t >= W.never && t < W.never + 0.75 ? q(9 * Math.sin((t - W.never) * 15), 10) : 0;
  queen(out, cam, t, QUEEN_AT, { expr: t < W.brioche2 ? "nervous" : "smile_closed", prop: ["hold", "fan"], headTilt: shake }, [W.brioche2]);
  const B = beside(cam, QUEEN_AT[0], 1.08, QUEEN_AT[2], -0.5, 0.35), C = beside(cam, QUEEN_AT[0], 1.08, QUEEN_AT[2], 0.5, 0.35);
  const sb = pop(t, W.brioche2, 0.22), sc = pop(t, W.notCake, 0.22), sx = pop(t, W.notCake + 0.12, 0.18);
  if (sb > 0) card(out, "icon|brioche", 300, 300, (p) => fxIcon(p, "brioche"), B, 0.5 * q(sb, 20));
  if (sc > 0) card(out, "icon|cake", 300, 300, (p) => fxIcon(p, "cake"), C, 0.5 * q(sc, 20));
  if (sx > 0) card(out, "cross", 300, 300, fxCross, [C[0], C[1], C[2] - 0.05], 0.48 * q(sx, 20));
  if (sb > 0) sparkle(out, t, [[B[0], B[1] + 0.25, B[2] - 0.05]], 1.5, 0.18);
};

/** shots 15-16: the quote pinned on whoever is most hated; hungry people believed it */
const POSTER_WHO: [Outfit, Expr][] = [[{ ...PARIS[8], hat: "hair", hair: "#5a3b2a" }, "nervous"], [{ ...PARIS[3], cap: undefined, hat: "tricorne" }, "shock"], [QUEEN, "stern"]];
const posterAt = (out: Stage, idx: number) => {
  const [o, e] = POSTER_WHO[idx];
  prop(out, `poster${idx}`, 600, 760, (p) => fxPoster(p, o, e, idx + 2), POSTER_X, 1.2, 10.86, 1.35);
};
const poster = (cam: CamInfo, t: number, out: Stage) => {
  const idx = t < W.pinned - LEAD ? 0 : t < W.hated - LEAD ? 1 : 2;
  posterAt(out, idx);
  for (const tt of [W.pinned, W.hated]) poof(out, t, tt, [POSTER_X, 2.0, 10.75], 1.4);
  if (t < W.quote - LEAD) card(out, "poof0", 300, 300, (p) => fxPoof(p, 0), [POSTER_X, 2.0, 10.75], 0.01); // keep the pool warm
  person(out, cam, P(11), POSTER_X - 1.35, 0, 9.7, { expr: idx === 2 ? "laugh" : "grin", prop: ["raise", "none", 0.5], look: 1, blink: lidAt(t, 111) }, 1, true);
  person(out, cam, P(12), POSTER_X + 1.4, 0, 9.8, { expr: idx === 2 ? "stern" : "smile", look: -1, blink: lidAt(t, 112) });
};
const believed = (cam: CamInfo, t: number, out: Stage) => {
  posterAt(out, 2);
  for (let i = 0; i < 7; i++) {
    const x = POSTER_X - 1.25 + (i % 4) * 0.82 + (i >= 4 ? 0.4 : 0) + hh(i, 11) * 0.2, z = i >= 4 ? 8.6 : 7.6;
    const it = i % 3 === 0 ? "loaf" : "none";
    person(out, cam, P(i + 18), x, 0, z, { expr: (["stern", "pained", "stern", "neutral"] as Expr[])[i % 4], headTilt: q(5 * Math.sin(t * 9 + i * 0.8), 10), ...(it === "loaf" ? { prop: ["hold", "loaf"] } : {}), blink: lidAt(t, i + 118) });
  }
};

/** shot 17: thousands of market women march to Versailles for bread */
const march = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - 49.7;
  for (let i = 0; i < 45; i++) {
    const row = i % 5, x = 6.5 + (i / 5 | 0) * 1.25 + hh(i, 21) * 0.8 - 1.4 * u, z = 2.5 + row * 1.4 + hh(i, 22) * 0.6 + 0.3 * u;
    const it = (["loaf", "pike", "none", "loaf", "pike"] as const)[i % 5];
    person(out, cam, { i: i + 200, o: WOMEN[i % 24], okey: `w${i % 24}` }, x, 0, z, {
      mode: "march", phase: walkPhase(t, i, 1.5), facing: 1, expr: (["stern", "laugh", "grin", "stern", "laugh"] as Expr[])[i % 5],
      ...(it === "none" ? { cheer: q(Math.sin(t * 8 + i), 30) } : { prop: ["raise", it, q(0.4 * Math.sin(t * 6 + i), 30)] }), blink: lidAt(t, i + 200),
    });
  }
};

/** shot 18: they bring home the baker, the baker's wife and the baker's little boy */
const carriage = (cam: CamInfo, t: number, out: Stage) => {
  const cx = carX(t), ph = q((t * 0.55) % 1, 24);
  prop(out, `car${ph}`, CAR_W, CAR_H, (p) => fxCarriage(p, ph), cx, 0.0, CAR_Z, 4.6);
  const seat = (s: number, y: number): V3 => beside(cam, cx, y, CAR_Z, s, 0.28);
  const K = seat(-1.22, 0.8), Q = seat(-0.58, 0.8), D = seat(0.02, 0.92);
  const hk = t >= W.baker - LEAD, hq = t >= W.wife - LEAD, hd = t >= W.boy - LEAD;
  person(out, cam, { i: 60, o: hk ? bakerHat(KING) : KING, okey: hk ? "kingB" : "king" }, K[0], K[1], K[2], { mode: "sit", expr: hk ? "pained" : "nervous", look: 1, blink: lidAt(t, 60, [W.baker]) }, 1, false, false);
  queen(out, cam, t, Q, { mode: "sit", expr: hq ? "stern" : "nervous", look: -1 }, [W.wife], hq ? bakerHat(QUEEN) : QUEEN, hq ? "queenB" : "queen", false);
  person(out, cam, { i: 61, o: hd ? bakerHat(DAUPHIN) : DAUPHIN, okey: hd ? "dauB" : "dau" }, D[0], D[1], D[2], { mode: "sit", expr: hd ? "laugh" : "grin", blink: lidAt(t, 61, [W.boy]) }, KID, false, false);
  poof(out, t, W.baker, [K[0], 1.95, K[2] - 0.1], 0.8); poof(out, t, W.wife, [Q[0], 2.0, Q[2] - 0.1], 0.8); poof(out, t, W.boy, [D[0], 1.6, D[2] - 0.1], 0.7);
  for (let i = 0; i < 22; i++) {
    const back = i % 2 === 0, off = (back ? -7 : -8) + (i >> 1) * 1.45 + hh(i, 31) * 0.5;
    if (!back && Math.abs(off) < 3.2) continue;
    const x = cx + off, z = back ? 6.2 + hh(i, 32) * 1.2 : 1.6 + hh(i, 33) * 0.4;
    const o = i % 3 === 0 ? WOMEN[i % 24] : PARIS[i % 30];
    person(out, cam, { i: i + 300, o, okey: i % 3 === 0 ? `w${i % 24}` : `p${i % 30}` }, x, 0, z, {
      mode: "stroll", phase: walkPhase(t, i, 1.0), expr: (["laugh", "grin", "laugh", "stern"] as Expr[])[i % 4], facing: 1,
      ...(i % 2 ? { prop: ["raise", "loaf", q(0.5 * Math.sin(t * 7 + i), 30)] } : { cheer: q(Math.sin(t * 8 + i), 30) }), blink: lidAt(t, i + 300),
    });
  }
};

/** everything with a face (and every prop card) in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out = newStage();
  switch (id) {
    case 1: hook(cam, t, out); break;
    case 2: writer(cam, t, out); break;
    case 3: vienna(cam, t, out); break;
    case 4: storm(cam, t, out); break;
    case 5: bakery(cam, t, out); break;
    case 6: family(cam, t, out); break;
    case 7: rumour(cam, t, out, false); break;
    case 8: rumour(cam, t, out, true); break;
    case 9: century(cam, t, out); break;
    case 10: stormB(cam, t, out); break;
    case 11: prisoners(cam, t, out); break;
    case 12: barrels(cam, t, out); break;
    case 13: reveal(cam, t, out); break;
    case 14: never(cam, t, out); break;
    case 15: poster(cam, t, out); break;
    case 16: believed(cam, t, out); break;
    case 17: march(cam, t, out); break;
    default: carriage(cam, t, out);
  }
  return out;
};
