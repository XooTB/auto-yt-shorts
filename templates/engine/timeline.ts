// ENGINE (same in every short). The timeline machinery the story's story.ts feeds with data: shots and crossfades,
// the camera grammar of the style (hard cuts on big jumps, smootherstep glides, creeping push-ins, 7-frame kicks)
// and the lens (depth of field per beat). story.ts only holds numbers and calls these builders.
import type { LightName } from "./lights";

export const FPS = 30;
export type V3 = [number, number, number];

// ---------------- voice timing ----------------
// Read every time the picture reacts to from the story's words.ts (make_voice.py writes it), never copy numbers by
// hand: a new voice take then moves the shots, cuts and reactions with it. A cue whose word is gone throws, loudly.
type VoiceWord = [string, number, number, string, string?];
const normWord = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, "");
/** the start (or end) time in s of the nth `word` (punctuation and case ignored), optionally only in `line` */
export const wordTime = (words: VoiceWord[], word: string, line?: string, nth = 1, end = false): number => {
  let k = 0;
  for (const w of words) if ((!line || w[3] === line) && normWord(w[0]) === normWord(word) && ++k === nth) return end ? w[2] : w[1];
  throw new Error(`wordTime: "${word}"${line ? ` in ${line}` : ""} #${nth} is not in words.ts: the voice changed, update this cue`);
};
/** [start, end] in s of a voice line (lines.json id) */
export const lineSpan = (words: VoiceWord[], line: string): [number, number] => {
  const ws = words.filter((w) => w[3] === line);
  if (!ws.length) throw new Error(`lineSpan: line "${line}" is not in words.ts`);
  return [ws[0][1], ws[ws.length - 1][2]];
};
/** seconds to the nearest frame */
export const frameOf = (s: number) => Math.round(s * FPS);

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
/** smootherstep: the glide curve of every camera move */
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// ---------------- shots ----------------
/** a shot: frames [a, b), its light preset, which set (sets.ts) is visible, optional sun override (camera-relative degrees) */
/** planned shot size, picked per beat by what the line is about (SKILL.md step 2 "Shot" column); framing.mjs checks it:
 *  close = one face, a reaction, a character line, a small object · group = the subject plus some context, 2-4 people
 *  (medium / medium-wide) · wide = the place itself, a crowd, scale or distance, movement through space */
export type ShotSize = "close" | "group" | "wide";
export type ShotDef<P extends string = string> = { id: number; a: number; b: number; light: LightName; place: P; sunAz?: number; sunEl?: number;
  /** the planned shot size (a camera key's own size overrides it from that key's frame on) */
  size?: ShotSize;
  /** what the shot plan says must be seen in this shot: cast okeys, prop card keys or LANDMARKS names. framing.mjs
   *  blocks the build when one of them is not staged or is out of frame for most of the shot (MISSING). */
  subjects?: string[];
  /** night only: a moon disc [az, el, size] (degrees, camera-relative like the sun; size = angular radius, default 3) */
  moon?: number[] };
/** shotAt / layersAt for a shot list; xfade[id] = crossfade length in frames into shot id (centred on its first frame) */
export const shotLayers = (shots: ShotDef[], xfade: Record<number, number>) => {
  const shotAt = (f: number) => shots.find((s) => f >= s.a && f < s.b) ?? shots[shots.length - 1];
  const layersAt = (f: number): { id: number; alpha: number }[] => {
    for (const s of shots) {
      const x = xfade[s.id];
      if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
    }
    return [{ id: shotAt(f).id, alpha: 1 }];
  };
  return { shotAt, layersAt };
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
export type Shot = Partial<Cam> & { pos: V3; look: V3 };
/** a camera key: from frame f, glide (dur frames, default 24) or cut to the pose s(f) */
/** a camera key; size / subjects override the shot's from this key's frame on (a cut to a single: its own subjects) */
export type Key = { f: number; dur?: number; cut?: boolean; size?: ShotSize; subjects?: string[]; s: (f: number) => Shot };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
/** push-in factor since f0: the subject grows ~rate per frame; `punch` raises it for the first n frames */
export const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
/** move the lens toward the look point by factor k (k < 1 = closer) */
export const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
/** keep the lens still and narrow the field of view by factor k (for wides and aerials) */
export const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
export const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });

/** impact kicks [time s, strength]: the image offset flips sign every frame and decays to 0 in 7 f */
export const kicker = (kicks: [number, number][]) => (t: number) => {
  let a = 0;
  for (const [t0, g] of kicks) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
/** camAt(id, f) for per-shot camera keys plus impact kicks */
export const cameraRig = (cams: Record<number, Key[]>, kicks: [number, number][]) => {
  const kickAt = kicker(kicks);
  const camAt = (id: number, f: number): Cam => {
    const c = run(cams[id], f), a = kickAt(f / FPS);
    if (!a) return c;
    const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
    const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
    const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
    return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
  };
  return { camAt, kickAt };
};

// ---------------- lens: depth of field ----------------
/** cInf = blur-disc radius in px at 1080x1920 for things at infinity; 0 = all sharp. focus = world point (else the look point).
 *  A key holds from frame f; with dur it blends from the previous key over dur frames. */
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const lens = (dof: Dof[]) => (f: number) => {
  let i = 0; while (i + 1 < dof.length && f >= dof[i + 1].f) i++;
  const d = dof[i], p = dof[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
