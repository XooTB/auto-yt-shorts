// ENGINE (same in every short; improve it here, then copy it back into the skill's templates/engine/).
// The cast as lit flat cards in the 3D world. Every frame each scene asks for drawings (a key + a draw call); the pool
// keeps one canvas per distinct drawing. People are yaw-only billboards shaded by cardShade(). Effects and props are
// unlit cards. Everything lives on NOINK. The story's scenes.ts builds a Stage per shot with the helpers below
// (person, prop, card, sparkle, poof, blob, lidAt, handAt, beside, walkPhase); world.ts places it.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, Outfit, FrontOpts, SideOpts, Prop, Expr, fxShadow, fxContact } from "./toon";
import { fxSparkle, fxPoof } from "./fxcards";
import { FPS, V3, clamp01 } from "./timeline";
import type { LightName } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export type GeoKind = "body" | "camel";
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const GEO: Record<GeoKind, THREE.BufferGeometry> = { body: BODY, camel: BODY };
const CARD = new THREE.PlaneGeometry(1, 1);

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, kind: GeoKind = "body") {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(GEO[kind], this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  tint(c: [number, number, number]) { this.mat.color.setRGB(...c); this.soft.color.setRGB(...c); }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; roll?: number; size: [number, number, number]; geo?: GeoKind;
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };

export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
export const q = (v: number, n = 120) => Math.round(v * n) / n;
const tmp = new THREE.Vector3();
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
let LNAME: LightName = "day";
export const tier = (d: number): [number, number, number] =>
  d < 3.4 ? [1800, 3000, 3.0] : d < 7 ? [1080, 1800, 1.8] : d < 17 ? [480, 800, 0.8] : [240, 400, 0.4];
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps */
export const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
export const LEAD = 2 / FPS;
const LID = [0.5, 1, 1, 0.5];
/** eyelid 0 open .. 1 shut: a 4-frame blink every 0.5-2.3 s, plus one across every expression swap */
export const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 600; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
export const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

export type Who = { i: number; o: Outfit; okey: string };
/** a front-view person; flip mirrors the card (the prop arm then points to screen left) */
export const person = (out: Stage, cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1, flip = false, shadow = true) => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2 * scale, z)) / scale;
  const [w, h, k] = tier(d);
  const f2: FrontOpts = { mode: "stand", ...fo, light: light2D(cam, flip), seed: ((who.i * 5 + 3) % 7) + 1 };
  out.places.push({ key: `F|${who.okey}|${fkey(f2)}`, x, y, z, scale, mirror: flip, draw: (p) => bodyFront(p, who.o, f2), size: [w, h, k] });
  if (shadow) blob(out, x, y, z, scale);
};
/** a side-view person (faces screen-right; faceLeft mirrors it to face screen-left) */
export const personSide = (out: Stage, cam: CamInfo, who: Who, x: number, y: number, z: number, so: SideOpts, scale = 1, faceLeft = false, shadow = true) => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2 * scale, z)) / scale;
  const [w, h, k] = tier(d);
  const s2: SideOpts = { mode: "stand", ...so, light: light2D(cam, faceLeft), seed: ((who.i * 5 + 3) % 7) + 1 };
  out.places.push({ key: `S|${who.okey}|${fkey(s2)}`, x, y, z, scale, mirror: faceLeft, draw: (p) => bodySide(p, who.o, s2), size: [w, h, k] });
  if (shadow) blob(out, x, y, z, scale);
};
/** breathing phase for a character (12 steps per ~3.4 s breath, offset per person so a group never breathes in step) */
export const breath = (t: number, i: number) => q((((t / 3.4) + hh(i, 5)) % 1 + 1) % 1, 12);

/** what an actor is doing this frame; the same options draw the front, three-quarter or side view */
export type Act = {
  expr?: Expr; blink?: boolean | number; talk?: number;
  /** stand (default), walk, run, sit (chair height; the card's y is the floor), kneel */
  mode?: "stand" | "walk" | "run" | "sit" | "kneel";
  /** walk / run cycle 0..1 (walkPhase) */ phase?: number;
  prop?: Prop; reach?: number; point?: number;
  /** pass the time in seconds to keep the body breathing (breath(t, who.i)); every actor should get it */ t?: number;
  /** front / three-quarter extras */ headTilt?: number; tilt?: number; cheer?: number; wave?: number; grip?: number; /** the free hand slaps the held item (FrontOpts.slap) */ slap?: number; slapCol?: string;
  /** front / three-quarter: 0..1 looking down (the face slides down the head, eyes under the brim) */ pitch?: number;
};
export type View = "front" | "three" | "side";
/** which view an actor at (x, z) facing `face` shows to the lens: a world point to face, or a yaw (radians, 0 = +z).
 *  front within ~25 deg of the lens, three-quarter to ~60 deg, side beyond (also when facing away: there is no back view). */
export const viewOf = (cam: CamInfo, x: number, z: number, face: V3 | number): { view: View; left: boolean } => {
  let hx = Array.isArray(face) ? face[0] - x : Math.sin(face), hz = Array.isArray(face) ? face[2] - z : Math.cos(face);
  const n = Math.hypot(hx, hz) || 1; hx /= n; hz /= n;
  const cx = cam.pos.x - x, cz = cam.pos.z - z, cn = Math.hypot(cx, cz) || 1;
  const c = (hx * cx + hz * cz) / cn, sr = hx * cam.right.x + hz * cam.right.z;
  return { view: c > 0.9 ? "front" : c > 0.5 ? "three" : "side", left: sr < 0 };
};
/** cheat to the camera: the point an actor at (x, z) should face to look toward `target` while the lens sees a
 *  three-quarter face: 45 deg off the lens, turned to the target's side (a target nearer the lens than 45 deg is faced
 *  directly). Always three-quarter, wherever the actor stands (the old "halfway to the lens" rule gave front faces for
 *  targets near the lens and side views for targets behind: Dec 2026). Use it for every close or group shot where people
 *  face each other or a thing, and for watchers in a crowd: a big profile of the house head does not read (framing.mjs
 *  PROFILE). */
export const cheat = (cam: CamInfo, x: number, z: number, target: V3, d = 1): V3 => {
  let tx = target[0] - x, tz = target[2] - z; const tn = Math.hypot(tx, tz) || 1; tx /= tn; tz /= tn;
  let cx = cam.pos.x - x, cz = cam.pos.z - z; const cn = Math.hypot(cx, cz) || 1; cx /= cn; cz /= cn;
  const a = Math.atan2(cx * tz - cz * tx, cx * tx + cz * tz);          // signed angle from the lens to the target
  const th = Math.sign(a || 1) * Math.min(Math.abs(a), Math.PI / 4), c = Math.cos(th), s = Math.sin(th);
  return [x + (cx * c - cz * s) * d, target[1], z + (cx * s + cz * c) * d];
};
/** a person who FACES something: give the point they look at or work on (or a yaw), and the view follows the camera:
 *  a painter at a wall shows in profile from beside the wall, three-quarter from an angle, front only when the
 *  lens is where they look. Use this for everyone who is doing something; person() is for addressing the viewer. */
export const actor = (out: Stage, cam: CamInfo, who: Who, x: number, y: number, z: number, face: V3 | number, a: Act, scale = 1, shadow = true): View => {
  const { view, left } = viewOf(cam, x, z, face), mode = a.mode ?? "stand";
  const breathe = a.t === undefined || mode === "walk" || mode === "run" ? undefined : breath(a.t, who.i);
  if (view === "side") {
    const sm: SideOpts["mode"] = mode === "walk" ? "march" : mode;
    personSide(out, cam, who, x, y, z, { expr: a.expr, blink: a.blink, talk: a.talk, mode: sm, phase: a.phase, stride: mode === "walk" ? 0.75 : 1,
      stomp: mode === "walk" ? 0.8 : 1, prop: a.prop, reach: a.reach, point: a.point, breathe }, scale, left, shadow);
  } else {
    // the front view has no run (it strides); kneel has its own front pose (never the chair sit: that read as a stride)
    const fm: FrontOpts["mode"] = mode === "walk" ? "stroll" : mode === "run" ? "march" : mode;
    const prop: Prop = a.prop ?? (a.reach !== undefined || a.point !== undefined ? ["give", "none", a.point !== undefined ? 1 : a.reach!] : null);
    person(out, cam, who, x, y, z, { expr: a.expr, blink: a.blink, talk: a.talk, mode: fm, phase: a.phase, prop, breathe,
      facing: view === "three" ? 1 : 0, look: view === "three" ? 1 : 0, headTilt: a.headTilt, tilt: a.tilt, cheer: a.cheer, wave: a.wave, grip: a.grip, slap: a.slap, slapCol: a.slapCol, pitch: a.pitch },
      scale, view === "three" && left, shadow);
  }
  return view;
};
/** where the prop hand of a person card is, in world space */
export const handAt = (cam: CamInfo, x: number, y: number, z: number, kind: "raise" | "give" | "hold", scale = 1, flip = false): V3 => {
  const [dx, dy] = kind === "raise" ? [0.3, 1.47] : kind === "give" ? [0.37, 1.02] : [0.1, 0.95];
  const s = (flip ? -1 : 1) * dx * scale;
  return [x + cam.right.x * s, y + dy * scale, z + cam.right.z * s];
};
/** a point beside (screen offset s metres to the right) a world point */
export const beside = (cam: CamInfo, x: number, y: number, z: number, s: number, back = 0): V3 => {
  const n = Math.hypot(cam.pos.x - x, cam.pos.z - z) || 1;
  return [x + cam.right.x * s - ((cam.pos.x - x) / n) * back, y, z + cam.right.z * s - ((cam.pos.z - z) / n) * back];
};

const CONTACT: Record<LightName, [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], storm: [0.3, 0.31, 0.38], night: [0.12, 0.13, 0.26] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
/** ground shadow under a card: tight contact pool + (by day) a soft tail away from the sun */
export const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1, wide = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc * wide, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc * wide, h: 0.4 * sc, flat: true, rot });
};
export const walkPhase = (t: number, i: number, rate = 1.0) => q((t * rate + (i % 3) / 3 + hh(i, 40) * 0.2) % 1, 30);

// ---------------- props as effect cards ----------------
/** upright cut-out card; (x, y, z) is the middle of its base */
export const prop = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, rot = 0, soft = false) => {
  const h = (w * ch) / cw;
  out.fx.push({ key, cw, ch, draw, x, y: y + h / 2, z, w, h, rot, soft });
};
/** centred card at (x, y, z) */
export const card = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, at: V3, w: number, rot = 0, soft = false) =>
  out.fx.push({ key, cw, ch, draw, x: at[0], y: at[1], z: at[2], w, h: (w * ch) / cw, rot, soft });
export const sparkle = (out: Stage, t: number, pts: V3[], rate = 0.9, size = 0.3) =>
  pts.forEach(([x, y, z], i) => {
    const u = (t * rate * (0.8 + 0.4 * hh(i, 3)) + hh(i, 4)) % 1;
    if (u > 0.4) return;
    const k = q(u / 0.4, 12);
    out.fx.push({ key: `spark${k}`, cw: 200, ch: 200, draw: (p) => fxSparkle(p, k), x, y, z, w: size, h: size, rot: 0.3 * i });
  });
/** a white puff that pops a swap (0.3 s) */
export const poof = (out: Stage, t: number, t0: number, at: V3, size = 1.1) => {
  const u = (t - t0 + LEAD) / 0.3;
  if (u < 0 || u >= 1) return;
  const k = q(u, 15);
  card(out, `poof${k}`, 300, 300, (p) => fxPoof(p, k), at, size * (0.7 + 0.5 * u));
};
export const pop = (t: number, t0: number, d = 0.2) => { const u = clamp01((t - t0 + LEAD) / d); return u <= 0 ? 0 : 1 + 0.3 * Math.sin(Math.PI * u) * (1 - u); };

/** world.ts calls this before the story's stage(): the shot's light and its frozen, camera-relative sun */
export const beginStage = (light: LightName, sun: THREE.Vector3) => { LNAME = light; SUN.copy(sun); };
/** an empty stage for scenes.ts to fill */
export const newStage = (): Stage => ({ places: [], fx: [] });
