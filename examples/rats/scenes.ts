// STORY. Who is on screen in each shot of "The Great Hanoi Rat Hunt", what they do and when (word times W in
// story.ts), plus the story's prop cards. Engine helpers: engine/stage.ts (person, prop, card, sparkle, poof, pop,
// lidAt, walkPhase), engine/animals.ts (animal + beast with the RAT looks). Lens looking down +z: +x = screen-left.
// Beast cards face screen-right (dir 1); dir -1 faces screen-left. Rats: 0.45 m card (adult), 0.26 m (baby).
import { Pen } from "./engine/toon";
import { Stage, CamInfo, Who, newStage, q, lidAt, person, walkPhase, prop, card, sparkle, poof, pop, fkey } from "./engine/stage";
import { animal, beast, BeastOpts, BeastLook, RAT, RAT_NOTAIL, RAT_BABY, BEAST_W, BEAST_H } from "./engine/animals";
import { OFFICIAL, CLERK, LADY, INSPECTOR, HUNTER, FARMER, SMUGGLER, WORKERS, fxToilet, fxPoster, fxTailTray, fxTailBasket, fxCage, fxCart } from "./roles";
import {
  W, RAT_STOP, ratRunZ, OFFICIAL_S5, GULLY, OFFICIAL_S10, WORKERS as WORK_AT, POSTER, OFFICIAL_POSTER, CLERK as CLERK_AT,
  DESK, HUNTER_DESK, HEAP, OFFICIAL_HEAP, SNIP_RAT, SNIP_HUNTER, MOM, DAD_HUNTER, SMUGGLER_Z, INSPECTOR as INSPECTOR_AT,
} from "./story";

const official = (): Who => ({ i: 1, o: OFFICIAL, okey: "official" });
const clerk = (): Who => ({ i: 2, o: CLERK, okey: "clerk" });
const lady = (): Who => ({ i: 3, o: LADY, okey: "lady" });
const inspector = (): Who => ({ i: 4, o: INSPECTOR, okey: "inspector" });
const hunter = (): Who => ({ i: 5, o: HUNTER, okey: "hunter" });
const farmer = (): Who => ({ i: 6, o: FARMER, okey: "farmer" });
const smuggler = (): Who => ({ i: 7, o: SMUGGLER, okey: "smuggler" });
const FOLK = Array.from({ length: 10 }, (_, v) => WORKERS(v));
const folk = (i: number): Who => ({ i: 100 + i, o: FOLK[i % 10], okey: `w${i % 10}` });
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const ss = (u: number) => { const c = clamp01(u); return c * c * (3 - 2 * c); };
const bl = (t: number, i: number, swaps: number[] = []) => (lidAt(t, i, swaps) ? 1 : 0);
type V3 = [number, number, number];

/** a rat (beast card); size in metres; dir 1 faces screen-right */
const rat = (out: Stage, key: string, look: BeastLook, o: BeastOpts, x: number, y: number, z: number, size = 0.45, dir: 1 | -1 = 1, shadow = true) =>
  animal(out, key, "beast", { look, ...o }, x, y, z, size, dir, shadow);
/** a rat card turned by `rot` (climbing a pipe), no shadow */
const ratRot = (out: Stage, key: string, look: BeastLook, o: BeastOpts, at: V3, size: number, rot: number) => {
  const oo: BeastOpts = { ...o, look, phase: o.phase === undefined ? undefined : q(o.phase, 12) };
  const { look: _l, ...rest } = oo; void _l;
  card(out, `beastR|${key}|${fkey(rest)}`, BEAST_W, BEAST_H, (p: Pen) => beast(p, oo), at, size, rot);
};
const runPh = (t: number, i: number, rate = 5) => q((t * rate + i * 0.37) % 1, 12);

// ---------------- the Old Quarter ----------------
/** shot 1: wide street, passers-by */
const quarterWide = (cam: CamInfo, t: number, out: Stage) => {
  for (let i = 0; i < 6; i++) {
    const dir = i % 2 ? 1 : -1, x = i % 2 ? -1.9 : 1.8, z = 8 + i * 4.5 + dir * 1.1 * t;
    person(out, cam, folk(i), x + (i % 3) * 0.4 - 0.4, 0, z, { mode: "stroll", phase: walkPhase(t, i), expr: "neutral", blink: lidAt(t, 100 + i) });
  }
};
/** shots 2-4 and 28: the tailless rat */
const heroRat = (cam: CamInfo, t: number, out: Stage, id: number) => {
  if (id === 2) {
    const z = ratRunZ(t), running = t < W.healthy - 0.05, x = lerp(1.1, RAT_STOP[0], clamp01((8.5 - z) / (8.5 - RAT_STOP[2])));
    rat(out, "hero", RAT_NOTAIL, running ? { run: 1, phase: runPh(t, 0, 6) } : { expr: t >= W.happy ? "smile" : "neutral", blink: bl(t, 9) }, x, 0, z, 0.45, 1);
    person(out, cam, folk(1), -1.2, 0, 9 + 0.6 * t, { mode: "stroll", phase: walkPhase(t, 1), expr: "neutral" });
    person(out, cam, folk(2), 1.9, 0, 12 - 0.5 * t, { mode: "stroll", phase: walkPhase(t, 2), expr: "neutral" });
  } else if (id === 3) {
    rat(out, "hero", RAT_NOTAIL, { expr: "smile", blink: 0 }, RAT_STOP[0], 0, RAT_STOP[2], 0.45, -1);
  } else if (id === 4) {
    rat(out, "hero", RAT_NOTAIL, { face: true, expr: t >= W.ruin ? "grin" : "smile_closed", blink: bl(t, 9, [W.ruin]) }, RAT_STOP[0], 0, RAT_STOP[2], 0.45, 1);
    person(out, cam, folk(3), -1.3, 0, 8.5, { expr: "neutral", blink: lidAt(t, 103) });
  } else {
    // 28: evening; the rat strolls in, stops, turns to us on "shorter"
    const u = clamp01((t - W.andRats + 0.3) / 1.4), x = lerp(1.2, RAT_STOP[0], ss(u)), walking = u > 0 && u < 1;
    const face = t >= W.shorter - 0.15;
    rat(out, "hero", RAT_NOTAIL, face ? { face: true, expr: "smile_closed", blink: bl(t, 9, [W.shorter]) } : walking ? { phase: runPh(t, 0, 2.2), run: 0 } : { expr: "neutral" }, x, 0, RAT_STOP[2], 0.45, 1);
    for (let i = 0; i < 3; i++) rat(out, `dusk${i}`, i === 1 ? RAT : RAT_NOTAIL, { run: 1, phase: runPh(t, i + 3, 6) }, 2.4 - i * 1.6 - 0.8 * (t - 50), 0, 9 + i * 2.5, 0.45, 1);
  }
};
/** shot 20: the hunter catches a rat, snips the tail off, lets it go */
const snip = (cam: CamInfo, t: number, out: Stage) => {
  const cut = t >= W.snip - 0.05, gone = t >= W.letGo - 0.05;
  person(out, cam, hunter(), SNIP_HUNTER[0], 0, SNIP_HUNTER[2],
    { expr: cut ? "grin" : "stern", prop: cut ? ["raise", "tail", 1] : ["raise", "scissors", q(clamp01((t - W.catch) / 0.4), 10)], blink: lidAt(t, 5, [W.snip]) }, 1, true);
  if (!gone) rat(out, "caught", cut ? RAT_NOTAIL : RAT, { expr: cut ? "shock" : "nervous", blink: 0 }, SNIP_RAT[0], 0, SNIP_RAT[2], 0.45, -1);
  else { const u = (t - W.letGo + 0.05) / 0.9; rat(out, "caught", RAT_NOTAIL, { run: 1, phase: runPh(t, 1, 7), expr: "smile" }, SNIP_RAT[0] - 2.2 * u, 0, SNIP_RAT[2] - 0.6 * u, 0.45, 1); }
  if (cut) poof(out, t, W.snip, [SNIP_RAT[0] - 0.15, 0.2, SNIP_RAT[2] - 0.05], 0.35);
  for (let i = 0; i < 3; i++) person(out, cam, folk(i + 4), -3.0 + i * 2.6, 0, 13 + i * 2, { mode: "stroll", phase: walkPhase(t, i + 4), expr: "neutral" });
};
/** shot 21: a tailless mother, then babies with brand-new tails; the hunter grins behind */
const babies = (cam: CamInfo, t: number, out: Stage) => {
  rat(out, "mom", RAT_NOTAIL, { expr: t >= W.babies ? "smile" : "neutral", blink: bl(t, 11, [W.babies]) }, MOM[0], 0, MOM[2], 0.45, -1);
  const B: [number, number][] = [[-0.2, -0.35], [0.12, -0.5], [0.32, -0.25], [-0.3, -0.05], [0.42, 0.05]];
  B.forEach(([dx, dz], i) => {
    const t0 = W.babies - 0.1 + i * 0.12, s = pop(t, t0);
    if (s <= 0) return;
    const hop = t > W.brandNew ? 0.04 * Math.abs(Math.sin((t + i) * 9)) : 0;
    rat(out, `baby${i}`, RAT_BABY, { expr: "smile", phase: runPh(t, i, 3), blink: bl(t, 20 + i) }, MOM[0] + dx, hop, MOM[2] + dz, 0.26 * q(s, 20), i % 2 ? 1 : -1);
    if (i === 0) poof(out, t, t0, [MOM[0] + dx, 0.1, MOM[2] + dz], 0.3);
  });
  if (t >= W.brandNew) sparkle(out, t, B.slice(0, 3).map(([dx, dz]) => [MOM[0] + dx - 0.12, 0.12, MOM[2] + dz] as V3), 1.6, 0.14);
  if (t >= W.babies2 - 0.2) person(out, cam, hunter(), DAD_HUNTER[0], 0, DAD_HUNTER[2], { expr: "grin", prop: ["hold", "scissors"], blink: lidAt(t, 5) });
};
/** shot 27: storm over the Old Quarter, people hurry, rats scurry */
const plague = (cam: CamInfo, t: number, out: Stage) => {
  for (let i = 0; i < 4; i++) person(out, cam, folk(i + 2), (i % 2 ? -1.6 : 1.5), 0, 9 + i * 4 - 1.6 * (t - 48.4), { mode: "stroll", phase: walkPhase(t, i, 1.6), expr: "nervous", blink: lidAt(t, 110 + i) });
  for (let i = 0; i < 5; i++) rat(out, `storm${i}`, i % 2 ? RAT : RAT_NOTAIL, { run: 1, phase: runPh(t, i, 6) }, -2 + 1.5 * ((i * 0.7 + (t - 48.4) * 1.3) % 3), 0, 5 + i * 1.3, 0.45, -1);
};

// ---------------- the French Quarter ----------------
const proudOfficial = (cam: CamInfo, t: number, out: Stage) => {
  person(out, cam, official(), OFFICIAL_S5[0], OFFICIAL_S5[1], OFFICIAL_S5[2], { expr: t >= W.rats3 ? "grin" : "smile_closed", blink: lidAt(t, 1, [W.official]), headTilt: t >= W.rats3 ? 0.06 : 0 }, 1, true);
  person(out, cam, folk(4), -4.0, 0, 9.5, { mode: "stroll", phase: walkPhase(t, 4), expr: "neutral" });
};
/** shot 6: rats pop up from the street gully on "love them" */
const gully = (_cam: CamInfo, t: number, out: Stage) => {
  for (let i = 0; i < 4; i++) {
    const t0 = W.love - 0.25 + i * 0.15, s = pop(t, t0);
    if (s <= 0) continue;
    const x = GULLY[0] - 0.25 + i * 0.17, z = GULLY[2] - 0.2 + (i % 2) * 0.3;
    rat(out, `gully${i}`, RAT, { face: i % 2 === 0, expr: i === 1 ? "grin" : "smile", blink: bl(t, 30 + i) }, x, -0.12 + 0.12 * Math.min(1, s), z, 0.32, i % 2 ? 1 : -1, false);
  }
};
/** shot 7: sewer; rats climb the pipe */
const sewerClimb = (_cam: CamInfo, t: number, out: Stage) => {
  for (let i = 0; i < 3; i++) {
    const y = ((t - 11.6) * 0.9 + i * 0.75) % 2.6;
    ratRot(out, `climb${i}`, RAT, { run: 1, phase: runPh(t, i, 6) }, [1.0, 0.2 + y, 3.86], 0.4, Math.PI / 2);
  }
  for (let i = 0; i < 3; i++) rat(out, `ledge${i}`, RAT, { run: 1, phase: runPh(t, i + 4, 6) }, 1.05, 0, 6 + i * 1.4 - 1.5 * (t - 11.6), 0.4, 1);
};
/** shot 8: the toilet: a rat pops out; the lady shrieks */
const toilet = (cam: CamInfo, t: number, out: Stage) => {
  prop(out, "toilet", 400, 900, fxToilet, -0.1, 0, 2.45, 0.85);
  const s = pop(t, W.pop, 0.25);
  if (s > 0) {
    rat(out, "toiletRat", RAT, { face: true, expr: t >= W.toilets ? "grin" : "shock", blink: 0 }, -0.1, 0.5 + 0.08 * Math.min(1, s), 2.35, 0.42 * q(Math.min(s, 1.15), 20), 1, false);
    poof(out, t, W.pop, [-0.1, 0.75, 2.3], 0.45);
    sparkle(out, t, [[-0.4, 0.95, 2.3], [0.2, 1.05, 2.3]], 1.5, 0.12);
  }
  const shriek = t >= 13.3;
  person(out, cam, lady(), 0.55, 0, 1.9, { expr: shriek ? "shock" : "neutral", cheer: shriek ? q(Math.sin(t * 14), 20) : undefined, look: -1, blink: lidAt(t, 3, [13.3]) }, 1, false);
};
/** shot 9: sewer close-up: a rat on the ledge in the dark */
const sewerDark = (_cam: CamInfo, t: number, out: Stage) => {
  rat(out, "plagueRat", RAT, { face: t >= W.plague - 0.1, expr: "stern", blink: bl(t, 12) }, -1.0, 0, 4.0, 0.45, 1);
  for (let i = 0; i < 2; i++) rat(out, `dark${i}`, RAT, { run: 1, phase: runPh(t, i, 6) }, -1.1, 0, 8 + i * 2 - 2 * (t - 14.4), 0.45, -1);
};
/** shots 10-11: the official sends the workers into the manhole; they strike */
const workers = (cam: CamInfo, t: number, out: Stage, strike: boolean) => {
  person(out, cam, official(), OFFICIAL_S10[0], 0, OFFICIAL_S10[2], { expr: strike ? "shock" : "stern", prop: strike ? null : ["raise", "none", q(clamp01((t - W.send) / 0.4), 10)], blink: lidAt(t, 1, [W.send, W.strike]) }, 1, false);
  WORK_AT.forEach(([x, , z], i) => person(out, cam, folk(i), x, 0, z,
    strike && t >= W.strike - 0.05 ? (i === 0 ? { mode: "sit", expr: "stern", blink: lidAt(t, 100 + i) } : { expr: "stern", headTilt: -0.12, blink: lidAt(t, 100 + i) })
      : { expr: "nervous", look: 1, blink: lidAt(t, 100 + i) }, 1, i === 1));
};
/** shots 12 + 26: the poster on the garden wall */
const poster = (cam: CamInfo, t: number, out: Stage, id: number) => {
  const torn = id === 26 && t >= W.cancel + 0.1;
  if (!torn) prop(out, "poster", 500, 700, fxPoster, POSTER[0], POSTER[1], POSTER[2], 0.7);
  if (id === 12) {
    person(out, cam, official(), OFFICIAL_POSTER[0], 0, OFFICIAL_POSTER[2], { expr: t >= W.cent ? "grin" : "smile", prop: ["raise", "none", q(clamp01((t - W.anyone) / 0.4), 10)], look: -1, blink: lidAt(t, 1, [W.anyone, W.cent]) }, 1, true);
    for (let i = 0; i < 3; i++) {
      const u = clamp01((t - 19.6 - i * 0.35) / 1.2);
      person(out, cam, folk(i + 2), lerp(-4.8, -6.6 - (i % 2) * 0.4, ss(u)), 0, 4.9 + i * 0.75, { mode: u > 0 && u < 1 ? "stroll" : "stand", phase: walkPhase(t, i + 2), expr: t >= W.cent ? "grin" : "neutral", blink: lidAt(t, 102 + i, [W.cent]) });
    }
    if (t >= W.cent) sparkle(out, t, [[POSTER[0] + 0.05, POSTER[1] + 0.3, POSTER[2] - 0.15], [POSTER[0] + 0.05, POSTER[1] + 0.62, POSTER[2] + 0.2]], 1.4, 0.2);
  } else {
    person(out, cam, official(), OFFICIAL_POSTER[0], 0, OFFICIAL_POSTER[2], { expr: torn ? "pained" : "stern", prop: torn ? ["raise", "poster", 1] : null, blink: lidAt(t, 1, [W.cancel]) }, 1, true);
    if (torn) poof(out, t, W.cancel + 0.1, [POSTER[0] + 0.1, POSTER[1] + 0.5, POSTER[2]], 0.6);
  }
};
/** shots 13-17: the bounty counter */
const counter = (cam: CamInfo, t: number, out: Stage, id: number) => {
  person(out, cam, clerk(), CLERK_AT[0], CLERK_AT[1], CLERK_AT[2], { expr: id >= 15 ? "nervous" : "neutral", look: -1, blink: lidAt(t, 2, [W.bring, W.thousands]) }, 1, false);
  const n = id === 13 ? (t >= W.tail9 ? 1 : 0) : id === 14 ? (t >= W.hundred ? 2 : 1) : 3;
  prop(out, `tray${n}`, 500, 300, (p) => fxTailTray(p, n), DESK[0], DESK[1], DESK[2], 0.55);
  if (id === 13) {
    const give = id === 13 && t >= W.bring - 0.1;
    person(out, cam, hunter(), HUNTER_DESK[0], 0, HUNTER_DESK[2], { expr: "grin", prop: give ? ["give", "tail", q(clamp01((t - W.bring + 0.1) / 0.3), 10)] : ["hold", "tail"], look: 1, blink: lidAt(t, 5, [W.bring]) }, 1, true);
  }
  if (id === 14 && t >= W.hundred) sparkle(out, t, [[DESK[0], DESK[1] + 0.25, DESK[2]]], 1.3, 0.18);
  if (id >= 15) {
    // a queue of hunters, each holding a bunch of tails; baskets fill beside the desk
    for (let i = 0; i < 6; i++) person(out, cam, folk(i), HUNTER_DESK[0] - 0.1 * (i % 2), 0, HUNTER_DESK[2] - 1.1 * i, { expr: i % 2 ? "grin" : "smile", prop: ["hold", "tails"], look: 1, blink: lidAt(t, 100 + i) }, 1, true);
    for (let k = 0; k < (id === 15 ? 2 : 4); k++) prop(out, `basket${id === 15 ? 2 : 3}`, 400, 400, (p) => fxTailBasket(p, id === 15 ? 2 : 3), HEAP[0] - 0.55 + (k % 2) * 0.55, HEAP[1], HEAP[2] - 0.6 + Math.floor(k / 2) * 0.55, 0.5);
  }
  if (id >= 16) {
    const s = id === 16 ? pop(t, W.twenty - 0.05, 0.3) : 1;
    if (s > 0) {
      for (let k = 0; k < 3; k++) prop(out, "basket3", 400, 400, (p) => fxTailBasket(p, 3), HEAP[0] + 0.3 - k * 0.3, HEAP[1] + (k === 1 ? 0.42 : 0), HEAP[2] + 0.35 + (k === 1 ? 0.1 : 0), 0.55 * q(s, 20));
      if (id === 16) poof(out, t, W.twenty - 0.05, [HEAP[0], HEAP[1] + 0.5, HEAP[2] + 0.3], 1.0);
      sparkle(out, t, [[HEAP[0], HEAP[1] + 1.0, HEAP[2]], [HEAP[0] + 0.5, HEAP[1] + 0.6, HEAP[2] + 0.2]], 1.2, 0.25);
    }
    const happy = id === 17 && t >= W.working - 0.1;
    person(out, cam, official(), OFFICIAL_HEAP[0], OFFICIAL_HEAP[1], OFFICIAL_HEAP[2],
      { expr: happy ? "laugh" : id === 16 ? "grin" : "smile", cheer: happy ? q(Math.sin(t * 10), 20) : undefined, look: -1, blink: lidAt(t, 1, [W.twenty, W.working]) }, 1, true);
    if (happy) sparkle(out, t, [[OFFICIAL_HEAP[0], 2.1, OFFICIAL_HEAP[2]], [OFFICIAL_HEAP[0] - 0.5, 1.8, OFFICIAL_HEAP[2] - 0.2]], 1.5, 0.22);
  }
};
/** shot 18: the boulevard still crawling with rats */
const crawling = (_cam: CamInfo, t: number, out: Stage) => {
  for (let i = 0; i < 24; i++) {
    const dir = i % 2 ? 1 : -1, speed = 1.2 + (i % 5) * 0.25;
    const x = -6 + ((i * 2.71 + dir * speed * (t - 30.5) + 60) % 12), z = 3 + (i * 1.37) % 14;
    rat(out, `crawl${i % 6}`, i % 4 === 0 ? RAT_NOTAIL : RAT, { run: 1, phase: runPh(t, i, 6) }, x, 0, z, 0.45, dir as 1 | -1);
  }
};
/** shot 19: the official close: where are these tails coming from? */
const puzzled = (cam: CamInfo, t: number, out: Stage) => {
  person(out, cam, official(), OFFICIAL_HEAP[0], OFFICIAL_HEAP[1], OFFICIAL_HEAP[2], { expr: t >= W.where ? "shock" : "nervous", headTilt: t >= W.where ? -0.1 : 0.05, look: 1, blink: lidAt(t, 1, [W.where]) }, 1, true);
};

// ---------------- the countryside ----------------
const smugglers = (cam: CamInfo, t: number, out: Stage) => {
  const z = SMUGGLER_Z(t);
  prop(out, "cart", 900, 600, fxCart, 0.1, 0.12, z, 1.8);
  person(out, cam, smuggler(), -0.35, 0.12, z + 1.0, { mode: "stroll", phase: walkPhase(t, 7), expr: "grin", look: 1, blink: lidAt(t, 7) });
  person(out, cam, folk(5), 0.7, 0.12, z + 1.3, { mode: "stroll", phase: walkPhase(t, 5), expr: "smile", prop: ["hold", "cage"], blink: lidAt(t, 105) });
};
const CAGES: [number, number][] = [[3.2, 8.4], [4.0, 8.4], [4.8, 8.4], [3.2, 9.3], [4.0, 9.3], [4.8, 9.3], [6.4, 10.5], [7.2, 10.5], [8.0, 10.5], [6.4, 11.4], [7.2, 11.4], [9.6, 12.6], [10.4, 12.6], [11.2, 12.6], [9.6, 13.5], [10.4, 13.5]];
const ratFarm = (cam: CamInfo, t: number, out: Stage, id: number) => {
  if (id >= 24) {
    CAGES.forEach(([x, z], i) => prop(out, "cages", 500, 500, fxCage, x, 0.1, z, 0.95 + (i % 3) * 0.05));
    person(out, cam, farmer(), 5.6, 0.1, 10.2, { expr: "smile", prop: ["hold", "cage"], look: -1, blink: lidAt(t, 6) }, 1, true);
    person(out, cam, folk(6), 8.9, 0.1, 12.0, { expr: "neutral", prop: ["hold", "tails"], blink: lidAt(t, 106) });
  }
  if (id === 24) for (let i = 0; i < 4; i++) rat(out, `farm${i}`, RAT, { run: 1, phase: runPh(t, i, 6) }, 3.5 + i * 1.6, 0.1, 9.8 + (i % 2) * 1.6, 0.45, i % 2 ? 1 : -1);
  const shock = id === 25;
  person(out, cam, inspector(), INSPECTOR_AT[0], INSPECTOR_AT[1], INSPECTOR_AT[2],
    { mode: id === 23 && t < W.inspectors + 0.4 ? "stroll" : "stand", phase: walkPhase(t, 4), expr: shock ? "shock" : id === 24 ? "nervous" : "stern", look: -1, blink: lidAt(t, 4, [W.farms, W.ratFarms]) }, 1, false);
};

/** everything with a face (and every prop card) in shot `id` at time t (s). The engine calls this every frame. */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out = newStage();
  switch (id) {
    case 1: quarterWide(cam, t, out); break;
    case 2: case 3: case 4: case 28: heroRat(cam, t, out, id); break;
    case 5: proudOfficial(cam, t, out); break;
    case 6: gully(cam, t, out); break;
    case 7: sewerClimb(cam, t, out); break;
    case 8: toilet(cam, t, out); break;
    case 9: sewerDark(cam, t, out); break;
    case 10: workers(cam, t, out, false); break;
    case 11: workers(cam, t, out, true); break;
    case 12: case 26: poster(cam, t, out, id); break;
    case 13: case 14: case 15: case 16: case 17: counter(cam, t, out, id); break;
    case 18: crawling(cam, t, out); break;
    case 19: puzzled(cam, t, out); break;
    case 20: snip(cam, t, out); break;
    case 21: babies(cam, t, out); break;
    case 22: smugglers(cam, t, out); break;
    case 23: case 24: case 25: ratFarm(cam, t, out, id); break;
    case 27: plague(cam, t, out); break;
  }
  return out;
};
