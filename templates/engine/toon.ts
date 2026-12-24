// Our own flat 2D cartoon characters (the drawing API: bodies, faces, hats, held props) + 2D effects, on a canvas.
// Construction v2 (characters.md, our own cast): superellipse heads (pointed crown 1.75 / full jaw 2.3, chin taper,
// seeded side bulge + tilt), bean torsos, single-stroke limbs with ink-dot hands, a thick-thin plum outline weighted
// away from the light, soft painted crescents, deadpan lidded eyes, no blush, no catchlights.
// Design space 600 x 1000 units (soles at y = 975); the canvas transform scales it.
export const INK = "#241726";
export const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.96, 0.86, 0.84]; // measured shadow/lit ratio on skin heads
const SH_CLOTH: C3 = [0.64, 0.66, 0.74]; // torsos: lit side -> far side ~0.65
const SH_FELT: C3 = [0.62, 0.62, 0.7];

export type Build = "adult" | "stout" | "kid";
export type Outfit = {
  jacket: string; pants: string; boots: string; hat?: string | null; belt?: string | null; buttons?: string; rifle?: boolean;
  sash?: string; sword?: boolean; moustache?: string; skin?: string; head?: number; cap?: string; hair?: string; dress?: string;
  build?: Build; beard?: string; trim?: string; jewel?: string;
  /** with `beard`: 0 = the short beard, up to 1 = a long one hanging down to the belly */ beardLen?: number;
  /** round spectacles, frame colour */ glasses?: string;
  /** shirt collar + V-neck showing under the jacket (sweater vest / tunic), and a tie in it */ shirt?: string; tie?: string;
  /** arm colour when it differs from the jacket (shirt sleeves under a sweater vest) */ sleeves?: string;
  /** waist belt with a brass buckle (officer's tunic, overalls) */ waist?: string;
  /** knitted ribbing at the hem (sweater vest) */ knit?: boolean;
  /** bib-and-brace overalls (jacket colour) over a shirt of this colour */ bib?: string;
  /** sheepskin collar of a flying jacket, this colour */ fleece?: string;
  /** ice skates: a steel blade of this colour under each boot (about 6 % of the height below the sole: stage the card
   *  that much above the ice, y ~0.03 m, so the blade stands on it) */ skates?: string;
};
export type P2 = [number, number];

export const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const mul = (c: string, m: C3) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, k: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c: string, k: number) => mul(c, [k, k, k]);
export const mix = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
/** deterministic per-character random in [0, 1) */
export const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q: P2, a: number, c: P2): P2 => rotPts([q], a, c[0], c[1])[0];
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** smooth curve from a through (near) k to b, as a polyline */
export const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

export const SKINS = [SKIN, "#f5c9a0", "#ecd0b6", "#c99067"];
// Story casts (outfits, crowds) live in each story's roles.ts. Examples: templates/story/roles.ts (townsfolk),
// examples/cake/roles.ts (18th-century France), examples/bridge/toon.ts (riflemen, officer, kid, parent).

export class Pen {
  g: CanvasRenderingContext2D;
  ol = 12;
  /** [angle, cx, cy] rotation about (cx, cy), optional post-translation [.., dx, dy] */
  rot: number[] | null = null;
  constructor(g: CanvasRenderingContext2D) { this.g = g; }
  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => { const [x, y] = this.P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  /** filled shape with an ink outline; fill=null draws the outline only */
  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  /** thick round-capped limb with an ink rim (effects, rope) */
  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill = INK) {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
  }
  /** draw with a closed shape as clip */
  clip(pts: P2[], fn: () => void) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  /** flat fill + soft crescent on the side away from the light (light = canvas angle the light comes FROM).
   *  Radial ramp centred `shift` R toward the light: flat out to ~0.6 R on the far side, full shadow by ~0.8 R. */
  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** broad gradient across a shape along the light: lit edge = base, far edge = shadow (torsos, coats) */
  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** thick-thin ink ring: w(θ) = w0 (1 + k cos(θ − thick)), θ from the contour centroid (canvas angles) */
  inkRing(pts: P2[], w0: number, thick: number, k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out: P2[] = [], inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0]; // outward normal for clockwise-on-screen contours
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => { r.forEach(([x0, y0], i) => { const [x, y] = this.P(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
  }
  /** flat strap with a thin ink rim (cross belts, sash, rifle, handles) */
  band(pts: P2[], fill: string, w: number, rim: number, cap: CanvasLineCap = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
}

export const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, rot = 0, n = 48): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};

export const rrect = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};

/** tapered stroke, thick end at a: brows, moustache halves */
const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};

// ---------------- contours ----------------
export type Blob = { a: number; b: number; nTop: number; nBot: number; egg: number; asym: number; rot: number; noise: number; seed: number };

/** superellipse "bean": separate crown / jaw exponents, egg taper (neg = narrower chin), one-side bulge, soft noise.
 *  Points run right -> down -> left -> up (clockwise on screen). */
export const blobPts = (cx: number, cy: number, B: Blob, n = 72): P2[] => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};

/** measured head: H/W 0.94, slightly pointed crown (1.75), fuller jaw (2.3), chin taper -0.12, 8 % bulge to the facing side */
export const headBlob = (seed: number, a = 118, facing = 0): Blob => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5), nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(8 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});

/** thickest outline direction: away from the light, pulled toward the ground (64 deg measured for upper-left light) */
export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

// ---------------- faces ----------------
export type Expr = "neutral" | "stern" | "grin" | "laugh" | "whistle" | "nervous" | "shock" | "relief" | "relief_open" | "dazed"
  | "pained" | "smile" | "smile_closed" | "lick" | "snide";
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "squeeze" | "shock" | "shockHalf" | "spiral";
type MouthK = "dash" | "frown" | "smirk" | "smile" | "smileWide" | "grin" | "laugh" | "o" | "O" | "wave" | "teeth" | "lick";
/** eyes [back, front], brows [inner, outer] offsets in u (+ = down), mouth kind */
const FACE: Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK }> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  whistle: { eye: ["dash", "dash"], brow: [-2, -4], mouth: "o" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  relief_open: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "grin" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  pained: { eye: ["squeeze", "lid"], brow: [-3, 2], mouth: "teeth" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
  lick: { eye: ["dot", "dot"], brow: [0, -1], mouth: "lick" },
  /** the side character's aside: heavy lids, inner brows down / outer up, a lopsided smirk (good while talking) */
  snide: { eye: ["lid", "lid"], brow: [2, -5], mouth: "smirk" },
};
const halfLid = (k: EyeK): EyeK => (k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k);
const eyeKind = (k: EyeK, lid: number): EyeK =>
  lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b: boolean | number | undefined) => (b === true ? 1 : Number(b) || 0);

const eye = (p: Pen, kind: EyeK, x: number, ey: number, u: number, side: number, look: number, skin: string, sx = 1) => {
  // sx < 1: the far eye of a three-quarter face, foreshortened (horizontal sizes only)
  const w = u * sx, lx = x + look * 3 * u, lw = 3.8 * u;
  switch (kind) {
    case "dot": p.ell(lx, ey, 3.8 * w, 5.5 * u, INK, 0); break;
    case "small": p.ell(lx, ey, 3 * w, 4.4 * u, INK, 0); break;
    case "lid": p.ell(lx, ey - u, 7 * w, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * w, ey - u], [x + 9 * w, ey - u]], lw); break;
    case "slit": p.ell(lx, ey, 7 * w, 2.6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * w, ey], [x + 9 * w, ey]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * w, 6 * u, 200, 340, lw); break;
    case "dash": p.stroke([[x - 8.5 * w, ey], [x + 8.5 * w, ey]], lw); break;
    case "squeeze": p.stroke([[x + 6 * w * side, ey - 5 * u], [x - 6 * w * side, ey], [x + 6 * w * side, ey + 5 * u]], lw); break;
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * w, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
      if (kind === "shockHalf") { p.ell(x, ey, 11 * w, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * w, ey], [x + 11 * w, ey]], 2.6 * u); }
      break;
    default: {
      const s: P2[] = [];
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      p.stroke(s, 2.4 * u);
    }
  }
};

/** open "D" mouth with a white teeth band (+ tongue) */
const dmouth = (p: Pen, mx: number, y: number, rx: number, ry: number, u: number, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};

const mouth = (p: Pen, kind: MouthK, mx: number, my: number, u: number, k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash": p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); break;
    case "smileWide": p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw); break;
    case "grin": dmouth(p, mx, my - u, 12 * u * k, 8 * u, u); break;
    case "laugh": dmouth(p, mx, my, 16 * u * k, 11 * u, u, true); break;
    case "o": p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
    case "lick": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u); break;
  }
};

/** the shut mouth of an expression whose own mouth is open (a talking mouth closes to this between syllables) */
const SHUT: Partial<Record<MouthK, MouthK>> = { grin: "smile", laugh: "smileWide", O: "dash", o: "dash", teeth: "dash", lick: "smile" };
/** a talking mouth. lvl 0 = shut (the expression's own mouth, or its shut form), 1 = small oval, 2 = open "D" with the
 *  teeth band, 3 = wide "D" with the tongue. A smirking expression talks out of the side of its mouth (skewed toward
 *  the smirk). Mouth levels come from the voice's loudness per frame (engine/talk.ts, voice/make_voice.py). */
const talkMouth = (p: Pen, kind: MouthK, lvl: number, mx: number, my: number, u: number, k = 1) => {
  if (lvl <= 0) { mouth(p, SHUT[kind] ?? kind, mx, my, u, k); return; }
  const sk = kind === "smirk" || kind === "lick" ? 2.5 * u * k : 0, x = mx + sk;
  if (lvl === 1) { p.ell(x, my, 5.5 * u * k, 3.6 * u, MOUTH, 2.8 * u); return; }
  if (lvl === 2) dmouth(p, x, my - 2 * u, 9 * u * k, 7 * u, u);
  else dmouth(p, x, my - 2.5 * u, 11 * u * k, 10.5 * u, u, true);
};

/** forehead under each hat: how far its lower edge sits above the eye line, in u (measured on 6 heads, Dec 2026). Hats
 *  not listed (bonnet) and hair leave the brows where they are: on hair they are drawn over the fringe. */
const HAT_ROOM: Record<string, number> = { beanie: 15.2, bush: 7.2, cap: 9.7, conical: 11, crown: 18.6, fez: 21.5, flyer: 19.5, galea: 7.1, kufi: 21.5,
  peaked: 10, picture: 8, pith: 3.6, pouf: 13.9, shako: 15.3, slouch: 7.3, tophat: 18.7, toque: 17.6, tricorne: 9.5, turban: 16.6 };
/** a hat's lower edge above the eyes at x (u from the head's middle); it tilts with the head. dn = how far the face looks down */
const roomUnder = (o: Outfit, H: Blob, seed: number, dn = 0) => {
  const E = o.hat ? HAT_ROOM[o.hat] : undefined;
  if (E === undefined) return (_x: number) => Infinity;
  const slope = Math.tan(H.rot + rad(4 * (rnd(seed, 20) - 0.5)));
  return (x: number) => E * (H.b / H.a / 0.94) + dn - slope * x;
};
/** one brow, kept on the skin: it slides down to sit just under the hat, flattens when that is not enough, and is
 *  hidden by the brim when there is no forehead left (a brow never lies on a hat). x, ey = the eye; room in u */
const brow = (p: Pen, kind: EyeK, x: number, ey: number, u: number, sx: number, dir: number, up: number, dA: number, dB: number, room: number, draw = true): boolean => {
  const big = kind === "shock" || kind === "shockHalf", top = room - 2.2;                       // under the hat's ink line
  const eyeTop = big ? 13 : kind === "squeeze" ? 7 : kind === "happy" || kind === "dot" ? 5.5 : 3.5;
  if (big) {
    const hi = Math.min(up + 11, top), lift = Math.min(3, hi - eyeTop - 3.4);
    if (lift < 0) return false;
    if (draw) p.arc(x, ey - (hi - 2 - lift) * u, 9 * u * sx, lift * u, 200, 340, (lift < 3 ? 3.4 : 4) * u);
    return true;
  }
  const peak = up + Math.max(2.5 - dA, 1.25 - dB), drop = Math.max(0, peak - top), foot = up - drop + Math.min(-2.5 - dA, -1.25 - dB);
  let k = 1, base = up - drop;
  if (foot < eyeTop) { // no room for the whole gesture: flatten it between the eye and the hat
    const need = peak - (up + Math.min(-2.5 - dA, -1.25 - dB)); k = (top - eyeTop) / need;
    if (k < 0.55) return false;
    base = top - Math.max(2.5 - dA, 1.25 - dB) * k;
  }
  if (draw) taper(p, [x - dir * 8.5 * u * sx, ey - (base - dA * k) * u], [x + dir * 8.5 * u * sx, ey - (base - dB * k) * u], 5 * k * u, 2.5 * k * u);
  return true;
};
/** the wide shocked eyes need more forehead than most hats leave: the whole face sits this much lower (u) */
const shockDrop = (expr: Expr, room: number) => (FACE[expr].eye[0] === "shock" && room < 26 ? Math.min(6, 26 - room) : 0);

/** face v3 (front / 3-4). u = 1 % of the head path width W. Front: eyes 26u apart on the centre line, brows 20u up,
 *  mouth 20u down. Three-quarter (facing +-1): everything slides 18u toward the facing side, so it reads as turned at
 *  close-up size (v2 slid 7u and read as front-on: Dec 2026); the far eye and brow are foreshortened (72 % wide) and
 *  closer in, the mouth narrower. No blush, no catchlights. */
const faceFront = (p: Pen, cx: number, cy: number, W: number, expr: Expr, facing: number, look: number, lid: number, brim: boolean,
  skin: string, moustache?: string, stout = false, talk?: number, room: (x: number) => number = () => Infinity) => {
  const u = W / 100, F = FACE[expr], fx = cx + 18 * u * facing, dn = shockDrop(expr, room(18 * facing));
  cy += dn * u;
  const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  const each = [-1, 1].map((side) => {
    const far = facing !== 0 && side !== facing, sx = far ? 0.72 : 1, x = fx + side * ex * (far ? 0.8 : 1);
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    const b = (draw: boolean) => brow(p, kind, x, ey, u, sx, side, brim ? 17 : 20, F.brow[0], F.brow[1], Math.min(room((x - cx) / u - 8), room((x - cx) / u + 8)) + dn, draw);
    return { side, sx, x, kind, b };
  });
  const brows = each.every((e) => e.b(false)); // both or none
  for (const e of each) { eye(p, e.kind, e.x, ey, u, e.side, look, skin, e.sx); if (brows) e.b(true); }
  const mx = cx + 19 * u * facing, my = cy + 20 * u, mk = facing ? 0.82 : 1;
  if (talk === undefined) mouth(p, F.mouth, mx, my, u, mk); else talkMouth(p, F.mouth, talk, mx, my, u, mk);
  const wide = F.eye[0] === "shock" ? 2.5 : 0; // clear of the wide eyes' lower rim
  if (moustache) for (const s of [-1, 1])
    taper(p, [mx + s * 1.5 * u, cy + (12.5 + wide) * u], [mx + s * (stout ? 19 : 15) * u, cy + ((stout ? 10.5 : 15) + wide * (stout ? 1.6 : 1)) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(cx + 40 * u * (facing || 1), cy - 22 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

/** profile face (facing screen-right): one eye, brow, nose tick, mouth near the front edge; no skin bump nose, no ear */
const faceSide = (p: Pen, hx: number, hy: number, W: number, expr: Expr, lid: number, brim: boolean, skin: string, moustache?: string, stout = false, talk?: number,
  room: (x: number) => number = () => Infinity) => {
  const u = W / 100, F = FACE[expr], ex = hx + 27 * u, dn = shockDrop(expr, room(27));
  hy += dn * u; const ey = hy;
  const kind = eyeKind(F.eye[1], lid);
  eye(p, kind, ex, ey, u, 1, 0.6, skin);
  // drawn from the front edge back, so its inner end is on the right
  brow(p, kind, ex + 0.5 * u, ey, u, 0.88, -1, brim ? 17 : 20, F.brow[0], F.brow[1] - 1, Math.min(room(19), room(35)) + dn);
  p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  if (talk === undefined) mouth(p, F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62); else talkMouth(p, F.mouth, talk, hx + 33 * u, hy + 21 * u, u, 0.62);
  if (moustache) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 25 * u, hy + (stout ? 11.5 : 16) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(hx - 30 * u, hy - 24 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

/** the people's face pieces for an animal head seen from the side (animals.ts): one eye at (ex, ey) with its brow,
 *  and the expression's mouth at `mouthAt` (omit it for beaks). u = 1 % of the head width; lid 0..1 blinks; talk =
 *  a talking mouth level 0-3 (see talkMouth). */
export const critterFace = (p: Pen, ex: number, ey: number, u: number, expr: Expr, lid = 0, skin = SKIN, mouthAt?: P2, mk = 0.7, talk?: number) => {
  const F = FACE[expr], kind = eyeKind(F.eye[1], lid);
  eye(p, kind, ex, ey, u, 1, 0.6, skin);
  const by = ey - 20 * u, [dI, dO] = F.brow;
  if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else taper(p, [ex + 8 * u, by + dI * u], [ex - 7 * u, by - u + dO * u], 5 * u, 2.5 * u);
  if (mouthAt) { if (talk === undefined) mouth(p, F.mouth, mouthAt[0], mouthAt[1], u, mk); else talkMouth(p, F.mouth, talk, mouthAt[0], mouthAt[1], u, mk); }
};

// ---------------- hats ----------------
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
/** parts of a hat that sit behind the head (bonnet) */
const hatBehind = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, thick: number, ow: number, side: boolean) => {
  if (o.hat === "bun" || o.hat === "bob") { // "bun": hair tied up in a round bun on the crown; "bob": chin-length hair around the face
    const col = o.hair ?? "#5a3b2a", crown = hc - H.b;
    if (o.hat === "bun") {
      const bx = cx - (side ? 0.2 * H.a : 0), by = crown - 0.16 * H.b, b = ellPts(bx, by, 0.42 * H.a, 0.36 * H.b, 0, 360, 0, 30);
      p.shadedFill(b, col, mul(col, SH_FELT), light, 0.42 * H.a, 0.35); p.poly(b, null, ow * 0.85);
      p.arc(bx - 0.04 * H.a, by + 0.02 * H.b, 0.2 * H.a, 0.16 * H.b, 190, 420, ow * 0.4, shade(col, 0.7));
    } else {
      const b = blobPts(cx - (side ? 0.2 * H.a : 0), hc + 0.1 * H.b, { ...H, a: H.a * 1.16, b: H.b * 1.08, nTop: 2.1, nBot: 3.2, egg: 0.06, asym: 0, seed: H.seed + 5 });
      p.shadedFill(b, col, mul(col, SH_FELT), light, H.a * 1.16); p.inkRing(b, ow * 0.85, thick);
    }
    return;
  }
  if (o.hat !== "bonnet") return;
  const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, asym: 0, egg: 0.04, seed: H.seed + 3 });
  p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
  p.inkRing(bb, ow * 0.85, thick);
};

const hatOn = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, light: number, seed: number, facing: number, side: boolean): void => {
  if (o.hat === "bun" || o.hat === "bob") { // the fringe is the plain hair's; a headband (Outfit.trim) goes over it
    hatOn(p, { ...o, hat: "hair" }, hp, H, cx, hc, light, seed, facing, side);
    if (o.trim) p.clip(hp.map(([x, y]) => [cx + (x - cx) * 1.05, hc + (y - hc) * 1.05] as P2), () =>
      p.band(curve([cx - 1.1 * H.a, hc - 0.5 * H.b], [cx, hc - 0.78 * H.b], [cx + 1.1 * H.a, hc - 0.5 * H.b], 16), o.trim!, 0.2 * H.b, 0.035 * H.a));
    return;
  }
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5)); // tilt with the head, +-2 deg extra
  const R = (pts: P2[]) => rotPts(pts, a, cx, hc);
  const sag = (yb: number, wb: number): P2[] => {
    const base: P2[] = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]); }
    return base;
  };
  if (o.hat === "shako" || o.hat === "shako_tall") {
    const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
    if (tall) p.clip(body, () => p.band(R([[cx - wt - 5 * u, yb - ht + 0.07 * HH], [cx + wt + 5 * u, yb - ht + 0.07 * HH]]), "#e8c45a", 0.06 * HH, 1.5 * u));
    p.poly(body, null, ow);
    const deg = (a * 180) / Math.PI;
    if (side) {
      p.poly(R([[cx + 36 * u, yb - 1 * u], [cx + 60 * u, yb + 8 * u], [cx + 34 * u, yb + 6 * u]]), "#16171b", 2.5 * u);
      const [tx, ty] = R([[cx + 24 * u, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    } else {
      const [px, py] = R([[cx + 3 * u * facing, yb + 3 * u]])[0];
      p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg); // peak
      const [bx, by] = R([[cx, yb - 0.45 * ht]])[0];
      p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg); // badge plate
      p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
      const [tx, ty] = R([[cx, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u); // green tuft
    }
  } else if (o.hat === "cap" || o.hat === "hair" || o.hat === "wig" || o.hat === "curls") {
    const hairy = o.hat !== "cap", col0 = o.hat === "cap" ? o.cap! : o.hair ?? (o.hat === "wig" ? "#ecebe6" : "#5a3b2a");
    if (o.hat === "curls") { // ringlets hanging to the shoulders, behind the cheeks' edge
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
        const [rx, ry] = R([[cx + s * (0.47 * W + 2 * u * k), hc - 0.1 * HH + k * 0.2 * HH]])[0];
        p.ell(rx, ry, 0.11 * W, 0.12 * HH, col0, ow * 0.8);
      }
    }
    if (o.hat === "wig") { // side rolls above the ears
      for (const s of [-1, 1]) for (const dy of [-0.12, 0.06]) {
        const [rx, ry] = R([[cx + s * 0.5 * W, hc + dy * HH]])[0];
        p.ell(rx, ry, 0.1 * W, 0.075 * HH, col0, ow * 0.8, 0, 360, (a * 180) / Math.PI);
      }
    }
    const cut = crown + (o.hat === "cap" ? 0.3 : o.hat === "hair" ? 0.42 : 0.36) * HH;
    const keep = (x: number, y: number) => y < cut || (side && hairy && x < cx - 6 * u && y < hc + 0.42 * H.b);
    // start the arc at the first kept point after a dropped one, so the kept run is contiguous and the cut closes it
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y))
      .map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
    if (arc.length < 3) return;
    if (hairy) { // scalloped lower edge
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = col0;
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow);
    if (o.hat === "curls" && o.jewel) { // hair bow on top
      const [bx, by] = R([[cx + 0.22 * W, crown + 0.06 * HH]])[0];
      for (const s of [-1, 1]) p.poly([[bx, by], [bx + s * 0.16 * W, by - 0.08 * HH], [bx + s * 0.16 * W, by + 0.08 * HH]], o.jewel, ow * 0.7);
      p.ell(bx, by, 0.04 * W, 0.04 * W, o.jewel, ow * 0.6);
    }
    if (hairy) {
      const s = side ? -1 : facing || 1;
      p.stroke([[cx + s * 10 * u, hc - 42 * u], [cx + s * 5 * u, hc - 31 * u]], 1.2 * u); // ends above the highest brow (they crossed)
    }
    if (o.hat === "cap") {
      const deg = (a * 180) / Math.PI;
      if (side) p.poly(R([[cx + 40 * u, cut - 2 * u], [cx + 74 * u, cut + 4 * u], [cx + 40 * u, cut + 6 * u]]), shade(col, 0.8), ow);
      else {
        const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([[cx + s * 4 * u, cut + 1.5 * u]])[0];
        p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
      }
    }
  } else if (o.hat === "turban" || o.hat === "turban_big") {
    const big = o.hat === "turban_big", yb = crown + 0.27 * HH, rx = (big ? 0.64 : 0.56) * W, ry = (big ? 0.56 : 0.44) * HH, col = o.cap ?? "#f1ead8";
    const body = R([...sag(yb, 0.52 * W).reverse(), ...ellPts(cx, yb, rx, ry, 180, 360, 0, 24)]);
    p.shadedFill(body, col, mul(col, SH_CLOTH), light, rx, 0.4);
    p.poly(body, null, ow);
    p.clip(body, () => {
      const [ax, ay] = R([[cx - 0.1 * W, yb + 0.02 * HH]])[0];
      p.arc(ax, ay, 0.62 * W, ry * 0.95, 205, 300, 1.8 * u); p.arc(ax + 0.3 * W, ay, 0.5 * W, ry * 0.8, 215, 318, 1.8 * u);
    });
    if (o.jewel) { const [jx, jy] = R([[cx + 3 * u * facing, yb - 0.5 * ry]])[0]; p.ell(jx, jy, 6 * u, 7 * u, o.jewel, 2 * u); }
  } else if (o.hat === "crown") {
    const yb = crown + 0.25 * HH, ht = 0.5 * HH, wb = 0.46 * W, wt = 0.58 * W, col = "#f6c531";
    const top: P2[] = [];
    for (let i = 0; i <= 6; i++) top.push([cx - wt + (2 * wt * i) / 6, yb - ht * (i % 2 ? 0.52 : 1)]);
    const body = R([...sag(yb, wb).reverse(), ...top]);
    p.shadedFill(body, col, "#d99a1c", light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt, yb - 0.1 * HH], [cx + wt, yb - 0.1 * HH]]), "#c8323a", 0.07 * HH, 1.2 * u));
    p.poly(body, null, ow);
    for (const i of [0, 2, 4, 6]) { const [jx, jy] = R([[cx - wt + (2 * wt * i) / 6, yb - ht - 3 * u]])[0]; p.ell(jx, jy, 5 * u, 5 * u, i % 4 ? "#3fb7c9" : "#e2453c", 1.8 * u); }
  } else if (o.hat === "beanie") { // a knitted wool beanie: domed crown, a folded ribbed cuff over the brow, a pompom on top
    const yb = crown + 0.27 * HH, ht = 0.36 * HH, wb = 0.49 * W, col = o.cap ?? "#3a6a8a";
    const dome: P2[] = []; for (let i = 0; i <= 16; i++) { const a = Math.PI * (i / 16); dome.push([cx + wb * Math.cos(a), yb - ht * Math.sin(a) ** 0.8]); }
    const body = R([...sag(yb, wb).reverse(), ...dome.reverse()]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wb, 0.4);
    p.clip(body, () => { for (let k = -3; k <= 3; k++) p.stroke(R([[cx + k * 0.13 * W, yb - 0.1 * HH], [cx + k * 0.1 * W, yb - ht * 0.85]]), 0.9 * u, shade(col, 0.82)); });
    const cuff = R([...sag(yb + 0.02 * HH, wb + 2 * u).reverse(), ...sag(yb - 0.11 * HH, wb + 1 * u)]);
    p.shadedFill(cuff, shade(col, 1.12), shade(col, 0.85), light, wb, 0.4);
    p.clip(cuff, () => { for (let k = -6; k <= 6; k++) p.stroke(R([[cx + k * 0.075 * W, yb + 0.02 * HH], [cx + k * 0.075 * W, yb - 0.12 * HH]]), 0.8 * u, shade(col, 0.7)); });
    p.poly(cuff, null, ow * 0.8); p.poly(body, null, ow);
    const [px, py] = R([[cx, yb - ht - 0.05 * HH]])[0]; p.ell(px, py, 0.1 * W, 0.09 * W, o.trim ?? "#f4f1ea", ow * 0.7);
  } else if (o.hat === "kufi" || o.hat === "fez") {
    const fez = o.hat === "fez", yb = crown + 0.22 * HH, ht = (fez ? 0.42 : 0.3) * HH, wb = (fez ? 0.36 : 0.45) * W, wt = (fez ? 0.28 : 0.4) * W, col = o.cap ?? (fez ? "#b8322f" : "#f1ead8");
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wb, 0.4);
    if (!fez) p.clip(body, () => p.band(R([[cx - wb, yb - 0.08 * HH], [cx + wb, yb - 0.08 * HH]]), shade(col, 0.72), 0.05 * HH, 0.8 * u));
    p.poly(body, null, ow);
    if (fez) { const [tx, ty] = R([[cx, yb - ht]])[0]; p.stroke([[tx, ty], [tx + 16 * u, ty + 6 * u], [tx + 18 * u, ty + 22 * u]], 2 * u); p.dot(tx + 18 * u, ty + 24 * u, 3 * u); }
  } else if (o.hat === "tophat") {
    const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.13 * HH], [cx + wt + 4 * u, yb - 0.13 * HH]]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "pouf") { // towering powdered court wig with side curls and a feather
    const col = o.hair ?? "#efece6", yb = crown + 0.3 * HH, rx = 0.6 * W, ry = 1.05 * HH;
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
      const [rx2, ry2] = R([[cx + s * 0.52 * W, hc - 0.18 * HH + k * 0.17 * HH]])[0];
      p.ell(rx2, ry2, 0.13 * W, 0.09 * HH, col, ow * 0.8, 0, 360, (a * 180) / Math.PI);
    }
    const body = R([...sag(yb, 0.53 * W).reverse(), ...ellPts(cx, yb, rx, ry, 180, 360, 0, 32)]);
    p.shadedFill(body, col, mul(col, [0.82, 0.83, 0.92]), light, rx, 0.4);
    p.clip(body, () => {
      for (let k = 0; k < 4; k++) { const [ax, ay] = R([[cx, yb - (0.22 + 0.22 * k) * HH]])[0]; p.arc(ax, ay, 0.5 * W * (1 - 0.15 * k), 0.08 * HH, 20, 160, 1.6 * u, mul(col, [0.72, 0.73, 0.84])); }
    });
    p.poly(body, null, ow);
    if (o.jewel) { // ribbon bow + feather
      const [fx, fy] = R([[cx + 0.3 * W, yb - 0.85 * HH]])[0];
      p.ell(fx + 6 * u, fy - 22 * u, 7 * u, 26 * u, "#ffffff", 2 * u, 0, 360, 20);
      p.ell(fx, fy, 9 * u, 7 * u, o.jewel, 2 * u);
      for (const s of [-1, 1]) p.poly([[fx, fy], [fx + s * 15 * u, fy - 8 * u], [fx + s * 15 * u, fy + 8 * u]], o.jewel, 2 * u);
    }
  } else if (o.hat === "tricorne") {
    const yb = crown + 0.24 * HH, col = o.cap ?? "#2e2a36";
    const body = R([[cx - 0.68 * W, yb + 0.06 * HH], [cx - 0.56 * W, yb - 0.22 * HH], [cx - 0.3 * W, yb - 0.2 * HH], [cx - 0.12 * W, yb - 0.4 * HH],
      [cx + 0.12 * W, yb - 0.4 * HH], [cx + 0.3 * W, yb - 0.2 * HH], [cx + 0.56 * W, yb - 0.22 * HH], [cx + 0.68 * W, yb + 0.06 * HH], [cx, yb + 0.14 * HH]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, 0.6 * W, 0.4);
    p.poly(body, null, ow);
    if (o.trim) p.stroke(R([[cx - 0.6 * W, yb + 0.03 * HH], [cx, yb + 0.1 * HH], [cx + 0.6 * W, yb + 0.03 * HH]]), 2.2 * u, o.trim);
    if (o.jewel) { const [jx, jy] = R([[cx - 0.32 * W, yb - 0.08 * HH]])[0]; p.ell(jx, jy, 7 * u, 7 * u, o.jewel, 2 * u); } // cockade
  } else if (o.hat === "toque") { // baker's tall white hat
    const yb = crown + 0.26 * HH, col = "#fbfaf6";
    const puff = R(ellPts(cx, yb - 0.5 * HH, 0.56 * W, 0.34 * HH, 0, 360, 0, 32));
    p.shadedFill(puff, col, mul(col, [0.8, 0.82, 0.9]), light, 0.56 * W, 0.4); p.poly(puff, null, ow);
    p.clip(puff, () => { for (const dx of [-0.2, 0.05, 0.28]) { const [ax, ay] = R([[cx + dx * W, yb - 0.5 * HH]])[0]; p.arc(ax, ay, 0.14 * W, 0.3 * HH, 100, 260, 1.4 * u, "#d8d6d0"); } });
    const band = R([...sag(yb, 0.44 * W).reverse(), [cx - 0.42 * W, yb - 0.24 * HH], [cx + 0.42 * W, yb - 0.24 * HH]]);
    p.shadedFill(band, col, mul(col, [0.86, 0.87, 0.93]), light, 0.44 * W, 0.4); p.poly(band, null, ow);
  } else if (o.hat === "galea") { // Roman helmet: bronze bowl, cheek guards, neck guard, red brush crest (o.cap)
    const yb = crown + 0.36 * HH, col = "#d9a441", crest = o.cap ?? "#c8323a", deg = (a * 180) / Math.PI;
    for (const sd of [-1, 1]) { // cheek guards hang beside the face
      const g0 = R([[cx + sd * 0.4 * W, yb - 0.02 * HH], [cx + sd * 0.53 * W, yb - 0.02 * HH], [cx + sd * 0.5 * W, yb + 0.3 * HH], [cx + sd * 0.4 * W, yb + 0.24 * HH]]);
      p.shadedFill(g0, col, mul(col, SH_FELT), light, 0.15 * W, 0.4); p.poly(g0, null, ow * 0.8);
    }
    const cr = R(ellPts(cx + (side ? -6 * u : 0), crown + 0.1 * HH, (side ? 0.5 : 0.36) * W, 0.46 * HH, 180, 360, 0, 28));
    p.shadedFill(cr, crest, mul(crest, SH_FELT), light, 0.4 * W, 0.4); p.poly(cr, null, ow);
    p.clip(cr, () => { for (let k = -3; k <= 3; k++) { const [tx, ty] = R([[cx + k * 0.09 * W, crown + 0.08 * HH]])[0]; p.stroke([[tx, ty], [tx + k * 0.035 * W, ty - 0.34 * HH]], 1.4 * u, mul(crest, [0.7, 0.7, 0.75])); } });
    const bowl = R([...sag(yb, 0.52 * W).reverse(), ...ellPts(cx, yb, 0.53 * W, 0.42 * HH, 180, 360, 0, 28)]);
    p.shadedFill(bowl, col, mul(col, SH_FELT), light, 0.52 * W, 0.4);
    p.clip(bowl, () => p.band(R([[cx - 0.6 * W, yb - 0.05 * HH], [cx + 0.6 * W, yb - 0.05 * HH]]), shade(col, 0.78), 0.05 * HH, 0.8 * u));
    p.poly(bowl, null, ow);
    const [bx, by] = R([[cx + (side ? -10 * u : 0), yb + 0.5 * u]])[0];
    p.ell(bx, by, (side ? 0.4 : 0.56) * W, 0.04 * HH, shade(col, 0.85), ow * 0.8, 0, 360, deg); // brow ridge
  } else if (o.hat === "peaked") { // officer's peaked service cap: wide flat top, coloured band, dark visor
    const yb = crown + 0.28 * HH, col = o.cap ?? "#9a8a5e", band = o.trim ?? "#6a5a3a", deg = (a * 180) / Math.PI;
    const body = R([...sag(yb, 0.44 * W).reverse(), [cx - 0.58 * W, yb - 0.3 * HH], [cx - 0.3 * W, yb - 0.4 * HH], [cx + 0.3 * W, yb - 0.4 * HH], [cx + 0.58 * W, yb - 0.3 * HH]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, 0.5 * W, 0.4);
    p.clip(body, () => p.band(R([[cx - 0.6 * W, yb - 0.06 * HH], [cx + 0.6 * W, yb - 0.06 * HH]]), band, 0.12 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [gx, gy] = R([[cx, yb - 0.08 * HH]])[0];
    p.ell(gx, gy, 0.08 * W, 0.07 * W, "#d9a441", ow * 0.6); // cap badge
    const [bx, by] = R([[cx, yb + 2 * u]])[0];
    p.ell(bx, by, 0.46 * W, 0.07 * HH, "#2a2420", ow, 0, 180, deg); // visor
  } else if (o.hat === "slouch" || o.hat === "bush") { // Australian felt hat: dented crown, puggaree band, wide brim
    // "slouch" pins the brim up on the wearer's left (screen right on a front card); "bush" keeps both sides down.
    const yb = crown + 0.3 * HH, col = o.cap ?? "#b59a6a", band = o.trim ?? (o.hat === "slouch" ? "#7a6a4a" : "#4a3a2a"), deg = (a * 180) / Math.PI;
    if (o.hat === "slouch") { // the pinned-up side flap stands behind the crown
      const fl = R([[cx + 0.18 * W, yb + 0.02 * HH], [cx + 0.7 * W, yb + 0.02 * HH], [cx + 0.62 * W, yb - 0.46 * HH], [cx + 0.3 * W, yb - 0.38 * HH]]);
      p.shadedFill(fl, mul(col, [0.92, 0.92, 0.92]), mul(col, SH_FELT), light, 0.3 * W, 0.4); p.poly(fl, null, ow);
      const [rx, ry] = R([[cx + 0.42 * W, yb - 0.1 * HH]])[0];
      p.ell(rx, ry, 0.07 * W, 0.07 * W, "#d9a441", ow * 0.6); // rising-sun badge
    }
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    const brimR = o.hat === "slouch" ? 0.62 * W : 0.7 * W;
    const brim = ellPts(bx - (o.hat === "slouch" ? 0.08 * W : 0), by, brimR, 0.09 * HH, 0, 360, deg, 40);
    p.shadedFill(brim, col, mul(col, SH_FELT), light, brimR, 0.4); p.poly(brim, null, ow);
    const body = R([...sag(yb, 0.4 * W).reverse(), [cx - 0.38 * W, yb - 0.3 * HH], [cx - 0.2 * W, yb - 0.4 * HH], [cx, yb - 0.34 * HH], [cx + 0.2 * W, yb - 0.4 * HH], [cx + 0.38 * W, yb - 0.3 * HH]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, 0.4 * W, 0.4);
    p.clip(body, () => p.band(R([[cx - 0.5 * W, yb - 0.07 * HH], [cx + 0.5 * W, yb - 0.07 * HH]]), band, 0.11 * HH, 0.8 * u));
    p.poly(body, null, ow);
  } else if (o.hat === "pith") { // colonial sun helmet (1900s): white cloth-covered dome, wide sloping brim, band, top vent
    const yb = crown + 0.3 * HH, col = o.cap ?? "#f4efe2", band = o.trim ?? shade(col, 0.82), deg = (a * 180) / Math.PI, sx = side ? -6 * u : 0;
    const [bx, by] = R([[cx + sx, yb + 0.02 * HH]])[0];
    const brimR = (side ? 0.78 : 0.7) * W, brim = ellPts(bx + (side ? 4 * u : 0), by, brimR, 0.12 * HH, 0, 360, deg + (side ? 6 : 0), 44);
    p.shadedFill(brim, col, mul(col, SH_FELT), light, brimR, 0.4); p.poly(brim, null, ow);
    p.clip(brim, () => p.ell(bx + (side ? 4 * u : 0), by + 0.05 * HH, brimR * 0.9, 0.08 * HH, "#6f8a5a", 0, 0, 180, deg)); // green underside
    const dome = R([...sag(yb, 0.48 * W).reverse(), ...ellPts(cx + sx, yb, 0.5 * W, 0.52 * HH, 180, 360, 0, 28)]);
    p.shadedFill(dome, col, mul(col, SH_FELT), light, 0.5 * W, 0.4);
    p.clip(dome, () => {
      p.band(R([[cx - 0.6 * W, yb - 0.06 * HH], [cx + 0.6 * W, yb - 0.06 * HH]]), band, 0.08 * HH, 0.8 * u);
      for (const dx of [-0.22, 0.22]) { const [sx2, sy2] = R([[cx + sx + dx * W, yb - 0.1 * HH]])[0]; p.arc(sx2 - dx * 0.3 * W, sy2, 0.3 * W, 0.4 * HH, dx < 0 ? 200 : 290, dx < 0 ? 250 : 340, 1.3 * u, mul(col, [0.8, 0.8, 0.84])); }
    });
    p.poly(dome, null, ow);
    const [tx, ty] = R([[cx + sx, yb - 0.52 * HH - 2 * u]])[0];
    p.ell(tx, ty, 6 * u, 3.5 * u, col, ow * 0.6, 0, 360, deg); // top vent
  } else if (o.hat === "conical") { // Vietnamese nón lá: tall palm-leaf cone, rings, chin strap
    const yb = crown + 0.28 * HH, col = o.cap ?? "#ead7a0", rw = 0.86 * W, deg = (a * 180) / Math.PI;
    for (const sd of [-1, 1]) { const [sx2, sy2] = R([[cx + sd * 0.4 * W, yb + 0.04 * HH]])[0], [ex2, ey2] = R([[cx + sd * 0.12 * W, hc + H.b * 0.98]])[0]; p.stroke([[sx2, sy2], [ex2, ey2]], 1.6 * u, "#8a6a44"); }
    const cone = R([...ellPts(cx, yb, rw, 0.08 * HH, 0, 180, 0, 20), ...curve([cx - rw, yb], [cx - 0.36 * W, yb - 0.42 * HH], [cx, yb - 0.74 * HH], 10),
      ...curve([cx, yb - 0.74 * HH], [cx + 0.36 * W, yb - 0.42 * HH], [cx + rw, yb], 10).slice(1)]);
    p.shadedFill(cone, col, mul(col, [0.78, 0.72, 0.66]), light, rw, 0.4);
    p.clip(cone, () => {
      for (const k of [0.3, 0.56, 0.8]) { const [rx2, ry2] = R([[cx, yb - 0.74 * HH * (1 - k) + 0.02 * HH]])[0]; p.arc(rx2, ry2 - 0.04 * HH * k, rw * k * 1.02, 0.07 * HH * k, 15, 165, 1.4 * u, mul(col, [0.8, 0.74, 0.62])); }
      for (const dx of [-0.45, 0.45]) p.stroke(R([[cx + dx * 0.2 * W, yb - 0.6 * HH], [cx + dx * rw, yb + 0.05 * HH]]), 1.2 * u, mul(col, [0.86, 0.8, 0.7]));
    });
    p.poly(cone, null, ow);
    void deg;
  } else if (o.hat === "picture") { // Edwardian lady's picture hat (1900s): huge tilted brim, low crown, ribbon, flowers, feather
    const yb = crown + 0.26 * HH, col = o.cap ?? "#f3ead8", rib = o.jewel ?? "#7a4a9a", deg = (a * 180) / Math.PI - 6;
    const [bx, by] = R([[cx + (side ? -4 * u : 0), yb]])[0];
    const [fx, fy] = R([[cx - 0.34 * W, yb - 0.3 * HH]])[0];
    for (const sd of [-1, 1]) { const [hx2, hy2] = R([[cx + sd * 0.44 * W, yb + 0.12 * HH]])[0]; p.ell(hx2, hy2, 0.13 * W, 0.12 * HH, o.hair ?? "#8a5a30", ow * 0.8); } // hair puffed out under the brim
    p.ell(fx, fy - 10 * u, 9 * u, 30 * u, "#fbfaf6", 2 * u, 0, 360, -35); // ostrich feather behind the crown
    const brim = ellPts(bx, by, 0.9 * W, 0.13 * HH, 0, 360, deg, 48);
    p.shadedFill(brim, col, mul(col, SH_FELT), light, 0.9 * W, 0.4); p.poly(brim, null, ow);
    const body = R([...sag(yb - 0.02 * HH, 0.42 * W).reverse(), ...ellPts(cx, yb - 0.02 * HH, 0.44 * W, 0.3 * HH, 180, 360, 0, 24)]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, 0.44 * W, 0.4);
    p.clip(body, () => p.band(R([[cx - 0.6 * W, yb - 0.08 * HH], [cx + 0.6 * W, yb - 0.08 * HH]]), rib, 0.1 * HH, 0.8 * u));
    p.poly(body, null, ow);
    for (const [dx, c] of [[0.22, "#e86e8a"], [0.36, "#f2c84b"], [0.3, "#fbfaf6"]] as const) { const [qx, qy] = R([[cx + dx * W, yb - (dx === 0.3 ? 0.2 : 0.12) * HH]])[0]; p.ell(qx, qy, 7 * u, 7 * u, c, 2 * u); }
  } else if (o.hat === "flyer") { // leather flying helmet: snug dome to the brows, ear flaps + chin straps, goggles pushed up
    const col = o.cap ?? "#6b4428", deg = (a * 180) / Math.PI, cut = crown + 0.27 * HH;
    const n = hp.length, keep = (x: number, y: number) => y < cut || (side && x < cx - 2 * u && y < hc + 0.2 * H.b);
    const startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const dome = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y)).map(([x, y]) => [cx + (x - cx) * 1.05, hc + (y - hc) * 1.05] as P2);
    // ear flaps (front: both cheeks; side: one over the ear): long leather panels from the cap down the jaw, chin straps
    const flaps: P2[] = side ? [[cx - 0.08 * W, hc + 0.08 * HH]] : [[cx - 0.44 * W, hc + 0.1 * HH], [cx + 0.44 * W, hc + 0.1 * HH]];
    for (const [fx2, fy2] of flaps) {
      const [qx, qy] = R([[fx2, fy2]])[0], sd = side ? 1 : fx2 < cx ? 1 : -1;
      p.stroke([[qx, qy + 0.2 * HH], [qx + sd * 7 * u, qy + 0.33 * HH]], 2.8 * u, INK); p.stroke([[qx, qy + 0.2 * HH], [qx + sd * 7 * u, qy + 0.33 * HH]], 1.4 * u, shade(col, 0.8));
      const fl = ellPts(qx, qy, (side ? 0.16 : 0.12) * W, 0.25 * HH, 0, 360, deg, 28);
      p.shadedFill(fl, col, mul(col, SH_FELT), light, 0.15 * W, 0.3); p.poly(fl, null, ow * 0.85);
      p.ell(qx + sd * 0.01 * W, qy + 0.21 * HH, 2.6 * u, 2.6 * u, "#c9a04a", 1 * u); // strap buckle
    }
    if (dome.length > 2) { p.shadedFill(dome, col, mul(col, SH_FELT), light, H.a, 0.35); p.poly(dome, null, ow); }
    // seam over the crown
    const [s0x, s0y] = R([[cx + (side ? -0.1 * W : 0), crown + 1 * u]])[0], [s1x, s1y] = R([[cx + (side ? -0.02 * W : 0), cut - 10 * u]])[0];
    p.stroke([[s0x, s0y], [s1x, s1y]], 1.4 * u, shade(col, 0.6));
    // goggles on the forehead: strap, two round lenses in brass-grey rims
    const gy = crown + 0.17 * HH;
    p.clip(dome, () => p.band(R([[cx - 0.6 * W, gy], [cx + 0.6 * W, gy]]), "#3a2a20", 0.07 * HH, 0.8 * u));
    const lens = side ? [0.24] : [-0.17, 0.17];
    if (!side) { const [b0x, b0y] = R([[cx - 0.06 * W, gy]])[0], [b1x, b1y] = R([[cx + 0.06 * W, gy]])[0]; p.band([[b0x, b0y], [b1x, b1y]], "#8a8f96", 2.4 * u, 0.8 * u); }
    for (const lx of lens) {
      const [qx, qy] = R([[cx + lx * W, gy]])[0], rx = (side ? 0.07 : 0.115) * W, ry = 0.1 * W;
      p.ell(qx, qy, rx, ry, "#a9aeb6", ow * 0.8, 0, 360, deg);
      p.ell(qx, qy, rx * 0.68, ry * 0.68, "#bfe2ef", ow * 0.5, 0, 360, deg);
      p.arc(qx - rx * 0.12, qy - ry * 0.12, rx * 0.4, ry * 0.4, 200, 290, 1.6 * u, "#ffffff");
    }
  } else if (o.hat === "bonnet") {
    const [bx, by] = R([[cx + (side ? 6 * u : 0), crown + 0.16 * HH]])[0];
    p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
    p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
    const cy = hc + H.b * 0.98;
    p.stroke([[cx - 14 * u, cy - 4 * u], [cx, cy + 2 * u], [cx + 14 * u, cy - 4 * u]], 2 * u, BONNET_BRIM);
  }
};

/** a beard that grows: from cheek to cheek under the mouth, wavy point hanging down to the belly at len 1 */
const longBeard = (p: Pen, cx: number, hc: number, H: Blob, col: string, len: number, light: number, u: number) => {
  const y0 = hc + 0.36 * H.b, yb = hc + H.b * (1.12 + 2.0 * len), w = 0.82 * H.a, pts: P2[] = [];
  pts.push([cx - w, y0], [cx - 0.5 * H.a, hc + 0.5 * H.b], [cx, hc + 0.36 * H.b], [cx + 0.5 * H.a, hc + 0.5 * H.b], [cx + w, y0]);
  const n = 12;
  for (let i = 1; i <= n; i++) { const t = i / n; pts.push([cx + w * (1 - t ** 1.7) + (i % 2 ? 5 : -1) * u * (1 - t), y0 + (yb - y0) * t]); }
  for (let i = n - 1; i >= 1; i--) { const t = i / n; pts.push([cx - w * (1 - t ** 1.7) - (i % 2 ? 5 : -1) * u * (1 - t), y0 + (yb - y0) * t]); }
  p.shadedFill(pts, col, mul(col, SH_FELT), light, H.a * 1.2, 0.3); p.poly(pts, null, 3.6 * u);
  for (const s of [-0.45, 0, 0.45]) p.stroke(curve([cx + s * w, hc + H.b * 0.95], [cx + s * w * 0.9 + 4 * u, (hc + H.b + yb) / 2], [cx + s * w * 0.3, yb - 0.2 * (yb - y0)], 8), 1.5 * u, shade(col, 0.68));
};

// ---------------- bodies ----------------
export type Arms = [P2[], P2[]];
// hats (Outfit.hat): "hair" | "cap" | "wig" | "curls" | "bonnet" | "pouf" | "tricorne" | "toque" | "tophat" | "crown" | "fez" | "kufi"
//   | "turban" | "turban_big" | "shako" | "shako_tall" | "galea" | "slouch" | "bush" | "peaked" | "pith" (colonial sun helmet,
//   colour Outfit.cap, band Outfit.trim) | "conical" (Vietnamese non la palm-leaf hat, colour Outfit.cap) | "picture" (Edwardian
//   lady's wide hat with ribbon Outfit.jewel, flowers, feather; hair puffs in Outfit.hair) | "flyer" (1940s leather flying
//   helmet: ear flaps, chin straps, goggles pushed up on the forehead; leather colour Outfit.cap)
// airfield items: "brush" (paintbrush dripping red paint), "wrench" (big spanner), "cane" (officer's swagger stick; point
//   with ["raise", "cane", k]), "clipboard", "mug" (enamel tin mug), "bucket" (red paint pot hanging from its bail), "gift" (red box, gold ribbon)
// rat-hunt items: "tail" (one rat tail held up by its cut end, dangling), "tails" (a bunch), "scissors", "cage" (a small
//   bamboo rat cage hanging from the hand), "poster" (a bounty sheet: a rat + a coin, no words)
/** held prop; for the hammer the number is the strike 0 (raised) .. 1 (struck) */
export type Item = "bar" | "coin" | "loaf" | "sack" | "sackEmpty" | "sandwich" | "candy" | "doll" | "quill" | "cake" | "brioche" | "coins" | "pike" | "fan"
  | "sword" | "shield" | "spear" | "cup" | "tail" | "tails" | "scissors" | "cage" | "poster"
  | "brush" | "brushBlack" | "brushWhite" | "brushGrey" | "wrench" | "cane" | "clipboard" | "mug" | "bucket" | "gift" | "cloth" | "comb" | "phone" | "mop" | "box" | "briefcase" | "pen" | "passport" | "padlock" | "padlock2" | "padlock3" | "stick" | "ketchup" | "ketchupOpen" | "ketchupNeck" | "onion" | "none";
export type Prop = null | "icecream" | "shako" | ["hammer", number] | ["hold", Item, number?] | ["raise", Item, number] | ["give", Item, number];
const GOLD = "#f6c531", GOLD_D = "#d99a1c";
/** something in a hand at (hx, hy); drawn above / around the hand, the hand dot goes on top */
/** a fat glass ketchup bottle, upright, centred on (cx, cy), h units tall (2.6 : 1): red sauce, cream label with a tomato, white
 *  screw cap. air 0..1 = how much of the base end is empty (the bottle is upside down and has run out that far) */
export const ketchupBottle = (p: Pen, cx: number, cy: number, h: number, o: { cap?: boolean; down?: boolean; air?: number; ol?: number } = {}) => {
  const { cap = true, down = false, air = 0 } = o, s = down ? -1 : 1, ol = o.ol ?? h * 0.022, X = (x: number) => cx + x * h, Y = (y: number) => cy + s * y * h;
  const half: P2[] = [[0.062, -0.4], [0.066, -0.27], [0.09, -0.2], [0.16, -0.1], [0.185, -0.02], [0.185, 0.42], [0.165, 0.48], [0.12, 0.5]];
  const out: P2[] = [...half.map(([x, y]): P2 => [X(x), Y(y)]), ...half.slice().reverse().map(([x, y]): P2 => [X(-x), Y(y)])];
  p.poly(out, "#d92a1e", 0);
  p.clip(out, () => {
    if (air > 0) { const a = 0.5 - 0.9 * air; p.poly([[X(-0.3), Y(0.6)], [X(0.3), Y(0.6)], [X(0.3), Y(a)], [X(0.08), Y(a - 0.03)], [X(-0.1), Y(a + 0.02)], [X(-0.3), Y(a - 0.02)]], "#f3c9bd", 0); }
    p.poly([[X(0.08), Y(-0.5)], [X(0.3), Y(-0.5)], [X(0.3), Y(0.6)], [X(0.11), Y(0.6)]], "rgba(120,10,20,0.35)", 0);
  });
  p.poly([[X(-0.185), Y(0.06)], [X(0.185), Y(0.06)], [X(0.185), Y(0.35)], [X(-0.185), Y(0.35)]], "#fbf3dc", ol * 0.7);
  p.ell(X(0), Y(0.21), 0.085 * h, 0.075 * h, "#e8463a", ol * 0.6); p.ell(X(0), Y(0.145), 0.045 * h, 0.018 * h, "#4f9a44", ol * 0.4);
  p.stroke([[X(-0.135), Y(-0.03)], [X(-0.14), Y(0.02)]], h * 0.035, "rgba(255,255,255,0.8)"); p.stroke([[X(-0.03), Y(-0.36)], [X(-0.035), Y(-0.24)]], h * 0.025, "rgba(255,255,255,0.7)");
  p.poly(out, null, ol);
  if (cap) p.poly(rrect(X(-0.085), Math.min(Y(-0.5), Y(-0.37)), X(0.085), Math.max(Y(-0.5), Y(-0.37)), 0.02 * h), "#fbfaf4", ol);
  else p.ell(X(0), Y(-0.4), 0.066 * h, 0.018 * h, "#8c1510", ol * 0.8);
};
export const heldItem = (p: Pen, kind: Item, hx: number, hy: number, u: number) => {
  u *= kind === "sackEmpty" ? 2.0 : 1.4; // props must read at phone size
  switch (kind) {
    case "bar":
      p.poly([[hx - 19 * u, hy - 3 * u], [hx + 19 * u, hy - 3 * u], [hx + 14 * u, hy - 19 * u], [hx - 14 * u, hy - 19 * u]], GOLD, 2.2 * u);
      p.stroke([[hx - 9 * u, hy - 14 * u], [hx + 4 * u, hy - 14 * u]], 2.2 * u, "#fff3b0"); break;
    case "coin": p.ell(hx, hy - 13 * u, 11 * u, 11 * u, GOLD, 2.2 * u); p.arc(hx, hy - 13 * u, 6.5 * u, 6.5 * u, 200, 330, 1.8 * u, "#fff3b0"); break;
    case "loaf":
      p.ell(hx, hy - 8 * u, 24 * u, 11 * u, "#cf9450", 2.2 * u);
      for (const j of [-1, 0, 1]) p.stroke([[hx + j * 10 * u - 3 * u, hy - 13 * u], [hx + j * 10 * u + 3 * u, hy - 5 * u]], 1.8 * u, "#8a5a2c"); break;
    case "sack":
      p.ell(hx, hy - 12 * u, 15 * u, 17 * u, "#e9d9b0", 2.2 * u);
      p.ell(hx, hy - 30 * u, 7 * u, 4 * u, GOLD, 1.8 * u); p.stroke([[hx - 8 * u, hy - 26 * u], [hx + 8 * u, hy - 26 * u]], 2.4 * u, "#8a5a2c"); break;
    case "sackEmpty":
      p.poly([[hx - 9 * u, hy - 2 * u], [hx + 9 * u, hy - 2 * u], [hx + 13 * u, hy + 30 * u], [hx + 2 * u, hy + 24 * u], [hx - 12 * u, hy + 32 * u]], "#e9d9b0", 2.2 * u);
      p.stroke([[hx - 9 * u, hy + 2 * u], [hx + 9 * u, hy + 2 * u]], 2.4 * u, "#8a5a2c"); break;
    case "sandwich":
      p.poly([[hx - 20 * u, hy - 2 * u], [hx + 20 * u, hy - 2 * u], [hx, hy - 26 * u]], "#efd9a8", 2.2 * u);
      p.stroke([[hx - 17 * u, hy - 7 * u], [hx + 17 * u, hy - 7 * u]], 3.4 * u, "#5aa83c"); p.stroke([[hx - 15 * u, hy - 11 * u], [hx + 15 * u, hy - 11 * u]], 2.6 * u, "#e86e78"); break;
    case "candy":
      for (const [dx, dy, c] of [[-13, -8, "#e8508a"], [9, -6, "#49b6e0"], [-2, -20, "#f2c230"]] as const) {
        const x = hx + dx * u, y = hy + dy * u;
        p.poly([[x - 9 * u, y], [x - 16 * u, y - 5 * u], [x - 16 * u, y + 5 * u]], c, 1.6 * u); p.poly([[x + 9 * u, y], [x + 16 * u, y - 5 * u], [x + 16 * u, y + 5 * u]], c, 1.6 * u);
        p.ell(x, y, 9 * u, 7 * u, c, 1.8 * u);
      } break;
    case "doll": // rag doll: pink dress, yellow hair
      p.poly([[hx - 12 * u, hy - 2 * u], [hx + 12 * u, hy - 2 * u], [hx + 5 * u, hy - 22 * u], [hx - 5 * u, hy - 22 * u]], "#f29ab8", 2 * u);
      p.ell(hx, hy - 30 * u, 9 * u, 9 * u, "#ffe2c2", 2 * u);
      p.arc(hx, hy - 32 * u, 9 * u, 8 * u, 180, 360, 4 * u, "#f2c84b");
      p.dot(hx - 3 * u, hy - 30 * u, 1.3 * u); p.dot(hx + 3 * u, hy - 30 * u, 1.3 * u); break;
    case "quill":
      p.ell(hx + 10 * u, hy - 26 * u, 6 * u, 26 * u, "#fbfaf6", 1.8 * u, 0, 360, 25);
      p.stroke([[hx + 1 * u, hy + 2 * u], [hx + 18 * u, hy - 48 * u]], 1.6 * u); break;
    case "gift": // a red box with a gold ribbon and bow, sitting on the hand
      p.poly([[hx - 17 * u, hy + 2 * u], [hx + 17 * u, hy + 2 * u], [hx + 17 * u, hy - 28 * u], [hx - 17 * u, hy - 28 * u]], "#e2453c", 2.2 * u);
      p.poly([[hx - 3.5 * u, hy + 2 * u], [hx + 3.5 * u, hy + 2 * u], [hx + 3.5 * u, hy - 28 * u], [hx - 3.5 * u, hy - 28 * u]], GOLD, 0);
      p.ell(hx - 7 * u, hy - 33 * u, 7.5 * u, 5 * u, GOLD, 1.8 * u); p.ell(hx + 7 * u, hy - 33 * u, 7.5 * u, 5 * u, GOLD, 1.8 * u); break;
    case "cake": // two pink tiers + cherry
      p.poly([[hx - 20 * u, hy - 2 * u], [hx + 20 * u, hy - 2 * u], [hx + 20 * u, hy - 16 * u], [hx - 20 * u, hy - 16 * u]], "#f4a6c0", 2 * u);
      p.poly([[hx - 13 * u, hy - 16 * u], [hx + 13 * u, hy - 16 * u], [hx + 13 * u, hy - 28 * u], [hx - 13 * u, hy - 28 * u]], "#fbe3ea", 2 * u);
      p.ell(hx, hy - 32 * u, 4.5 * u, 4.5 * u, "#e2333c", 1.6 * u); break;
    case "brioche":
      p.ell(hx, hy - 9 * u, 19 * u, 11 * u, "#e0a24c", 2.2 * u);
      p.ell(hx, hy - 23 * u, 8 * u, 7 * u, "#e8b25c", 2 * u);
      p.arc(hx - 5 * u, hy - 12 * u, 7 * u, 4 * u, 200, 320, 1.6 * u, "#fff0c4"); break;
    case "coins":
      for (const [dx, dy] of [[-7, -4], [6, -6], [-1, -14]] as const) p.ell(hx + dx * u, hy + dy * u, 8 * u, 8 * u, GOLD, 1.8 * u); break;
    case "pike":
      p.band([[hx, hy + 30 * u], [hx, hy - 110 * u]], "#8a5a34", 3.4 * u, 1.2 * u, "round");
      p.poly([[hx - 6 * u, hy - 108 * u], [hx + 6 * u, hy - 108 * u], [hx, hy - 136 * u]], "#b9bec6", 1.8 * u); break;
    case "fan":
      p.poly([[hx, hy], [hx - 22 * u, hy - 24 * u], [hx - 8 * u, hy - 32 * u], [hx + 8 * u, hy - 32 * u], [hx + 22 * u, hy - 24 * u]], "#f7e6ef", 2 * u);
      for (const d of [-14, -5, 5, 14]) p.stroke([[hx, hy], [hx + d * u, hy - 29 * u]], 1.2 * u, "#c98aa6"); break;
    case "sword": // short straight blade (gladius / Celtic sword), point up
      p.poly([[hx - 4 * u, hy - 8 * u], [hx + 4 * u, hy - 8 * u], [hx + 4 * u, hy - 62 * u], [hx, hy - 72 * u], [hx - 4 * u, hy - 62 * u]], "#d8dde4", 1.8 * u);
      p.stroke([[hx, hy - 14 * u], [hx, hy - 60 * u]], 1.2 * u, "#a9b0ba");
      p.band([[hx - 11 * u, hy - 8 * u], [hx + 11 * u, hy - 8 * u]], "#c9a04a", 3.4 * u, 1.2 * u, "round");
      p.band([[hx, hy - 6 * u], [hx, hy + 8 * u]], "#6e4a2e", 3.4 * u, 1.2 * u, "round"); break;
    case "shield": { // tall curved Roman scutum, red with a gold boss and rim, held in front of the body
      const sw = 30 * u, sh = 46 * u, cy = hy - 6 * u;
      p.poly(rrect(hx - sw, cy - sh, hx + sw, cy + sh, 12 * u), "#c0353a", 2.4 * u);
      p.poly(rrect(hx - sw + 5 * u, cy - sh + 5 * u, hx + sw - 5 * u, cy + sh - 5 * u, 9 * u), null, 1.4 * u);
      p.clip(rrect(hx - sw, cy - sh, hx + sw, cy + sh, 12 * u), () => {
        p.band([[hx - sw, cy], [hx + sw, cy]], "#e8b830", 4 * u, 0.8 * u);
        p.band([[hx, cy - sh], [hx, cy + sh]], "#e8b830", 4 * u, 0.8 * u);
      });
      p.ell(hx, cy, 10 * u, 10 * u, "#f2c84b", 2 * u); p.arc(hx, cy, 5 * u, 5 * u, 200, 320, 1.4 * u, "#fff3b0"); break;
    }
    case "spear":
      p.band([[hx, hy + 34 * u], [hx, hy - 112 * u]], "#8a5a34", 3.2 * u, 1.2 * u, "round");
      p.poly([[hx, hy - 140 * u], [hx + 7 * u, hy - 120 * u], [hx, hy - 106 * u], [hx - 7 * u, hy - 120 * u]], "#c9ced6", 1.8 * u); break;
    case "cup":
      p.poly([[hx - 9 * u, hy - 22 * u], [hx + 9 * u, hy - 22 * u], [hx + 6 * u, hy - 6 * u], [hx - 6 * u, hy - 6 * u]], "#c9774a", 1.8 * u);
      p.ell(hx, hy - 22 * u, 9 * u, 3 * u, "#7a1e3a", 1.6 * u);
      p.stroke([[hx, hy - 6 * u], [hx, hy]], 2.4 * u); p.stroke([[hx - 6 * u, hy], [hx + 6 * u, hy]], 2.4 * u); break;
    case "tail": case "tails": { // severed rat tails pinched at the furry cut end: long, whip-thin, swinging in an S below the fist
      const n = kind === "tails" ? 3 : 1;
      for (let i = n - 1; i >= 0; i--) {
        const dx = (i - (n - 1) / 2) * 6 * u, len = (kind === "tails" ? 74 - 10 * Math.abs(i - 1) : 84) * u, x0 = hx + dx, y0 = hy - 3 * u, sd = i % 2 ? -1 : 1;
        const pts: P2[] = [];
        for (let k = 0; k <= 20; k++) { const t = k / 20; pts.push([x0 + dx * 2.6 * t + sd * 7 * u * Math.sin(t * 5.5) * t, y0 + len * t * (1 - 0.12 * t * t)]); }
        ratTail(p, pts, (n > 1 ? 3.6 : 4.4) * u, u * 0.7, true);
      }
      break;
    }
    case "scissors": { // big iron shears: two blades crossing in an X at the rivet, ring handles below the fist
      for (const sd of [-1, 1]) {
        const tip: P2 = [hx - sd * 30 * u, hy - 74 * u], piv: P2 = [hx, hy - 18 * u], ring: P2 = [hx + sd * 13 * u, hy + 9 * u];
        const dx = tip[0] - piv[0], dy = tip[1] - piv[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
        p.poly([[piv[0] + nx * 7 * u, piv[1] + ny * 7 * u], tip, [piv[0] - nx * 4 * u, piv[1] - ny * 4 * u], [ring[0], ring[1] - 4 * u]], sd > 0 ? "#dfe3ea" : "#c2c8d2", 1.8 * u);
        p.line(ellPts(ring[0], ring[1] + 4 * u, 7.5 * u, 6.5 * u, 0, 360, 0, 20), "#4a4a56", 2.6 * u);
      }
      p.ell(hx, hy - 18 * u, 2.8 * u, 2.8 * u, "#8a8e98", 1.2 * u); break;
    }
    case "cage": { // small bamboo cage hanging from a loop in the fist
      const top = hy + 9 * u, w = 22 * u, h = 30 * u;
      p.stroke([[hx, hy], [hx, top]], 1.8 * u);
      p.poly(rrect(hx - w, top, hx + w, top + h, 4 * u), "#f3e2b4", 2.2 * u);
      for (let k = -2; k <= 2; k++) p.stroke([[hx + k * w * 0.4, top + 1.5 * u], [hx + k * w * 0.4, top + h - 1.5 * u]], 2 * u, "#a5783e");
      p.band([[hx - w, top + 3 * u], [hx + w, top + 3 * u]], "#c9a35a", 3 * u, 1 * u);
      p.band([[hx - w, top + h - 3 * u], [hx + w, top + h - 3 * u]], "#c9a35a", 3 * u, 1 * u);
      p.poly(rrect(hx - w, top, hx + w, top + h, 4 * u), null, 2.2 * u); break;
    }
    case "poster": { // the bounty sheet held up: a rat + a coin, no words
      const x0 = hx - 22 * u, y0 = hy - 62 * u, x1 = hx + 22 * u, y1 = hy - 4 * u;
      p.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], "#f3ead2", 2 * u);
      p.ell(hx - 4 * u, y0 + 22 * u, 11 * u, 7 * u, "#8e7d78", 1.4 * u);
      p.ell(hx + 8 * u, y0 + 18 * u, 6 * u, 5 * u, "#8e7d78", 1.4 * u); p.ell(hx + 6 * u, y0 + 13 * u, 3 * u, 3 * u, "#f0a2a4", 1 * u);
      p.stroke([[hx - 15 * u, y0 + 24 * u], [hx - 19 * u, y0 + 30 * u], [hx - 15 * u, y0 + 33 * u]], 1.6 * u, "#c2525e");
      p.ell(hx, y0 + 44 * u, 8 * u, 8 * u, GOLD, 1.6 * u); p.arc(hx, y0 + 44 * u, 4.5 * u, 4.5 * u, 200, 330, 1.3 * u, "#fff3b0"); break;
    }
    case "brush": case "brushBlack": case "brushWhite": case "brushGrey": { // house-painter's flat brush held out sideways, bristles dipped red (or black / white / grey), paint dripping off the tip
      const RED = kind === "brushBlack" ? "#24202a" : kind === "brushWhite" ? "#f8f8f4" : kind === "brushGrey" ? "#8f979e" : "#d8312e", RED_D = kind === "brushBlack" ? "#16121a" : kind === "brushWhite" ? "#d8d8d4" : kind === "brushGrey" ? "#6a7278" : "#a31f22", rot = (q: P2[]): P2[] => rotPts(q, rad(62), hx, hy);
      p.band(rot([[hx, hy + 12 * u], [hx, hy - 34 * u]]), "#b8834c", 5 * u, 1.3 * u, "round");
      p.poly(rot([[hx - 7 * u, hy - 32 * u], [hx + 7 * u, hy - 32 * u], [hx + 8 * u, hy - 44 * u], [hx - 8 * u, hy - 44 * u]]), "#c7ccd3", 1.8 * u);
      const br = rot([[hx - 9 * u, hy - 43 * u], [hx + 9 * u, hy - 43 * u], [hx + 10 * u, hy - 64 * u], [hx - 10 * u, hy - 64 * u]]);
      p.poly(br, "#e8cf9a", 1.8 * u);
      p.clip(br, () => p.poly(rot([[hx - 14 * u, hy - 52 * u], [hx + 14 * u, hy - 52 * u], [hx + 14 * u, hy - 70 * u], [hx - 14 * u, hy - 70 * u]]), RED, 0));
      for (const dx of [-4, 0, 4]) p.stroke(rot([[hx + dx * u, hy - 46 * u], [hx + dx * u, hy - 60 * u]]), 0.9 * u, "#9a6a3a");
      p.poly(br, null, 1.8 * u);
      // drips hanging from the bristle edge + one falling drop
      const [tx, ty] = rot([[hx + 2 * u, hy - 63 * u]])[0];
      p.poly([[tx - 4 * u, ty + 3 * u], [tx + 3 * u, ty + 3 * u], [tx + 1.5 * u, ty + 12 * u], [tx - 0.5 * u, ty + 14 * u], [tx - 2.5 * u, ty + 12 * u]], RED, 1.2 * u);
      p.poly([[tx - 1 * u, ty + 20 * u], [tx + 2.6 * u, ty + 27 * u], [tx - 1 * u, ty + 30 * u], [tx - 4.6 * u, ty + 27 * u]], RED, 1.2 * u);
      p.dot(tx - 6 * u, ty + 38 * u, 2.2 * u, RED_D);
      void RED_D; break;
    }
    case "wrench": { // big open-ended spanner, jaw up, ring end below the fist
      const STEEL = "#b9c0c8", cxh = hx + 7 * u, cyh = hy - 54 * u;
      p.band([[hx - 2 * u, hy + 16 * u], [cxh, cyh + 8 * u]], STEEL, 6 * u, 1.6 * u);
      const jaw: P2[] = [...ellPts(cxh, cyh, 14 * u, 14 * u, -62, 242, 0, 26), [cxh - 5.5 * u, cyh - 11 * u], [cxh - 5.5 * u, cyh - 1 * u], [cxh + 5.5 * u, cyh - 1 * u], [cxh + 5.5 * u, cyh - 11 * u]];
      p.poly(jaw, STEEL, 2 * u);
      p.arc(cxh, cyh, 9 * u, 9 * u, 120, 200, 1.4 * u, "#eef1f4");
      p.ell(hx - 3 * u, hy + 22 * u, 9 * u, 9 * u, STEEL, 2 * u);
      p.ell(hx - 3 * u, hy + 22 * u, 4 * u, 4 * u, "#5a5e66", 1.2 * u);
      p.stroke([[hx + 1 * u, hy - 20 * u], [hx + 4 * u, hy - 40 * u]], 1.2 * u, "#eef1f4");
      break;
    }
    case "cane": { // officer's swagger stick: short, dark polished, silver tips, held at a jaunty angle
      const a: P2 = [hx - 12 * u, hy + 22 * u], b: P2 = [hx + 24 * u, hy - 58 * u];
      p.band([a, b], "#5a3420", 3.6 * u, 1.2 * u, "round");
      p.stroke([[hx + 2 * u, hy - 12 * u], [hx + 16 * u, hy - 44 * u]], 1 * u, "#8a5a3a");
      for (const [q, r] of [[b, 4.2], [a, 3.6]] as const) p.ell(q[0], q[1], r * u, r * u, "#d9dde2", 1.4 * u);
      break;
    }
    case "clipboard": { // brown board, white sheet with ruled lines and ticks, steel clip, a pencil tucked at the side
      const x0 = hx - 30 * u, x1 = hx + 10 * u, y0 = hy - 58 * u, y1 = hy + 2 * u;
      p.poly(rrect(x0, y0, x1, y1, 3 * u), "#a8783e", 2 * u);
      p.poly([[x0 + 4 * u, y0 + 7 * u], [x1 - 4 * u, y0 + 7 * u], [x1 - 4 * u, y1 - 4 * u], [x0 + 4 * u, y1 - 4 * u]], "#f8f5ec", 1.4 * u);
      for (let i = 0; i < 5; i++) {
        const y = y0 + 17 * u + i * 8 * u;
        p.stroke([[x0 + 13 * u, y], [x1 - (9 + 6 * (i % 2)) * u, y]], 1.2 * u, "#8a8fa0");
        p.stroke([[x0 + 7 * u, y - 1 * u], [x0 + 8.5 * u, y + 1 * u], [x0 + 11 * u, y - 2.5 * u]], 1 * u, "#2f4f9a");
      }
      p.poly(rrect(hx - 18 * u, y0 - 4 * u, hx - 2 * u, y0 + 8 * u, 2 * u), "#c9ced6", 1.6 * u);
      p.band([[x1 + 3 * u, y0 + 6 * u], [x1 + 3 * u, y0 + 38 * u]], "#f2c230", 3 * u, 1 * u);
      p.poly([[x1 + 1.5 * u, y0 + 38 * u], [x1 + 4.5 * u, y0 + 38 * u], [x1 + 3 * u, y0 + 44 * u]], "#f0d6b0", 0.9 * u);
      break;
    }
    case "ketchup": ketchupBottle(p, hx, hy, 66 * u, { ol: 1.7 * u }); break;                          // capped, gripped round the middle
    case "ketchupOpen": ketchupBottle(p, hx, hy, 66 * u, { cap: false, ol: 1.7 * u }); break;           // the same with its cap off
    case "ketchupNeck": ketchupBottle(p, hx, hy - 19 * u, 66 * u, { cap: false, down: true, ol: 1.7 * u }); break; // upside down, gripped by the neck
    case "onion":
      p.ell(hx, hy - 9 * u, 13 * u, 11.5 * u, "#e9c07a", 2 * u); p.arc(hx + 2 * u, hy - 9 * u, 6 * u, 10 * u, 100, 260, 1.2 * u, "#b98a45"); p.arc(hx, hy - 9 * u, 7 * u, 10 * u, -70, 70, 1.2 * u, "#b98a45");
      p.stroke([[hx, hy - 20 * u], [hx + 2 * u, hy - 26 * u]], 3 * u, "#b98a45"); break;
    case "mug": { // white enamel tin mug with a blue rim, hand on the handle, a wisp of steam
      const x0 = hx - 28 * u, x1 = hx - 6 * u, y0 = hy - 24 * u, y1 = hy + 2 * u;
      p.arc(hx - 5 * u, hy - 11 * u, 8 * u, 8 * u, -80, 80, 6 * u);
      p.arc(hx - 5 * u, hy - 11 * u, 8 * u, 8 * u, -80, 80, 3.4 * u, "#eef2f4");
      p.poly([[x0, y0], [x1, y0], [x1, y1 - 2 * u], [x1 - 2 * u, y1], [x0 + 2 * u, y1], [x0, y1 - 2 * u]], "#eef2f4", 2 * u);
      p.clip([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], () => { p.poly([[x0 + 13 * u, y0], [x1, y0], [x1, y1], [x0 + 15 * u, y1]], "#cdd6dc", 0); p.ell(x0 + 8 * u, y1 - 6 * u, 3 * u, 2 * u, "#4a5058", 0); });
      p.poly([[x0, y0], [x1, y0], [x1, y1 - 2 * u], [x1 - 2 * u, y1], [x0 + 2 * u, y1], [x0, y1 - 2 * u]], null, 2 * u);
      p.ell((x0 + x1) / 2, y0, 11 * u, 3.4 * u, "#2f5f9a", 1.8 * u);
      p.ell((x0 + x1) / 2, y0 + 0.4 * u, 8 * u, 2 * u, "#6a4426", 0);
      for (const dx of [-4, 4]) p.stroke(curve([(x0 + x1) / 2 + dx * u, y0 - 6 * u], [(x0 + x1) / 2 + (dx + 5) * u, y0 - 14 * u], [(x0 + x1) / 2 + dx * u, y0 - 22 * u], 8), 1.6 * u, "#ffffff");
      break;
    }
    case "bucket": { // a small red-paint pot hanging from its wire bail
      const RED = "#d8312e", top = hy + 14 * u, w0 = 17 * u, w1 = 14 * u, h = 28 * u;
      p.arc(hx, top, w0, 14 * u, 180, 360, 1.8 * u, "#4a4a56");
      const body: P2[] = [[hx - w0, top], [hx + w0, top], [hx + w1, top + h], [hx - w1, top + h]];
      p.poly(body, "#b9c0c8", 2 * u);
      p.clip(body, () => { p.poly([[hx + 4 * u, top], [hx + w0, top], [hx + w1, top + h], [hx + 6 * u, top + h]], "#9aa1aa", 0);
        p.poly([[hx - 8 * u, top], [hx - 3 * u, top], [hx - 3.5 * u, top + 12 * u], [hx - 5.5 * u, top + 15 * u], [hx - 7.5 * u, top + 12 * u]], RED, 1 * u); });
      p.poly(body, null, 2 * u);
      p.ell(hx, top, w0, 4.5 * u, RED, 1.8 * u);
      break;
    }
    case "cloth": { // a yellow polishing rag bunched in the fist, one corner flapping
      const c: P2[] = [[hx - 15 * u, hy - 11 * u], [hx - 3 * u, hy - 16 * u], [hx + 13 * u, hy - 12 * u], [hx + 17 * u, hy + 1 * u], [hx + 9 * u, hy + 13 * u], [hx + 1 * u, hy + 8 * u], [hx - 9 * u, hy + 19 * u], [hx - 17 * u, hy + 5 * u]];
      p.poly(c, "#ffd84a", 2 * u);
      p.stroke([[hx - 9 * u, hy - 5 * u], [hx - 4 * u, hy + 7 * u]], 1.4 * u, "#c9962a"); p.stroke([[hx + 6 * u, hy - 7 * u], [hx + 8 * u, hy + 5 * u]], 1.4 * u, "#c9962a"); break;
    }
    case "comb": { // a big comb held toward the head: spine outward, teeth toward the hair (screen-left of the hand)
      const x0 = hx - 13 * u, x1 = hx + 1 * u, y0 = hy - 34 * u, y1 = hy + 8 * u;
      for (let i = 0; i < 8; i++) p.stroke([[x1 - 2 * u, y0 + 3 * u + i * 4.4 * u], [x0, y0 + 3 * u + i * 4.4 * u]], 2 * u);
      p.poly(rrect(x1 - 4 * u, y0, x1 + 3 * u, y1, 2.5 * u), "#e2557a", 1.8 * u); break;
    }
    case "pen": { // a fat blue ballpoint gripped in the fist, tip down past the hand (jabbing, writing)
      p.poly([[hx - 5 * u, hy + 10 * u], [hx + 5 * u, hy + 10 * u], [hx + 1 * u, hy + 30 * u], [hx - 1 * u, hy + 30 * u]], "#f4e6c8", 1.6 * u);
      p.poly(rrect(hx - 6 * u, hy - 34 * u, hx + 6 * u, hy + 12 * u, 3 * u), "#2f6fd0", 2 * u);
      p.poly(rrect(hx - 7 * u, hy - 40 * u, hx + 7 * u, hy - 24 * u, 3 * u), "#ffffff", 1.8 * u); p.stroke([[hx + 7 * u, hy - 36 * u], [hx + 9 * u, hy - 16 * u]], 2 * u, "#ffffff"); break;
    }
    case "padlock": case "padlock2": case "padlock3": { // a shiny combination lock held in the fist: silver shackle, body,
      // three dark dials with a yellow digit mark each; the three variants are the dials turned (cycle them to spin)
      const r = kind === "padlock" ? 0 : kind === "padlock2" ? 1 : 2;
      p.arc(hx, hy - 30 * u, 9 * u, 12 * u, 180, 360, 4 * u, "#d7dee6");
      p.poly(rrect(hx - 17 * u, hy - 31 * u, hx + 17 * u, hy - 2 * u, 4 * u), "#e6ecf2", 2.4 * u);
      for (let k = 0; k < 3; k++) {
        const x0 = hx - 13 * u + k * 9 * u, my = hy - 22 * u + (((r + k * 2) % 3) * 5) * u;
        p.poly(rrect(x0, hy - 25 * u, x0 + 7 * u, hy - 9 * u, 1.5 * u), "#24202a", 1.2 * u);
        p.stroke([[x0 + 1 * u, my], [x0 + 6 * u, my]], 1.8 * u, "#ffd23f");
      }
      break;
    }
    case "passport": { // a navy passport booklet with a gold crest, held up
      p.poly(rrect(hx - 13 * u, hy - 38 * u, hx + 13 * u, hy + 2 * u, 2.5 * u), "#1f3a7a", 2 * u);
      p.ell(hx, hy - 22 * u, 6 * u, 6 * u, "#e8b23c", 0); p.ell(hx, hy - 22 * u, 3.4 * u, 3.4 * u, "#1f3a7a", 0);
      p.stroke([[hx - 6 * u, hy - 9 * u], [hx + 6 * u, hy - 9 * u]], 1.6 * u, "#e8b23c"); break;
    }
    case "phone": { // a smartphone with a bright screen, held upright
      const a = rrect(hx - 11 * u, hy - 36 * u, hx + 11 * u, hy + 4 * u, 4 * u);
      p.poly(a, "#2c2a36", 2 * u); p.poly(rrect(hx - 8 * u, hy - 32 * u, hx + 8 * u, hy - 2 * u, 2 * u), "#9fe4ff", 0.8 * u);
      p.poly(rrect(hx - 6 * u, hy - 29 * u, hx + 6 * u, hy - 19 * u, 1.5 * u), "#ff8fa8", 0);
      for (const k of [0, 1, 2]) p.stroke([[hx - 5 * u, hy - 14 * u + k * 4 * u], [hx + (k === 1 ? 2 : 5) * u, hy - 14 * u + k * 4 * u]], 1.4 * u, "#ffffff"); break;
    }
    case "stick": { // an ice-hockey stick: the shaft runs down past the hip to a flat blade on the ice, taped in black
      const fy = Math.max(hy + 70 * u, 935), bx = hx + 26 * u, tx = hx - 8 * u, ty = hy - 30 * u;
      p.band([[bx, fy - 8 * u], [tx, ty]], "#c98f52", 3.6 * u, 1.3 * u, "round");
      p.poly([[bx - 4 * u, fy - 12 * u], [bx + 30 * u, fy - 4 * u], [bx + 32 * u, fy + 4 * u], [bx - 4 * u, fy + 2 * u]], "#2a2430", 1.6 * u);
      p.stroke([[tx + 1 * u, ty + 6 * u], [tx + 4 * u, ty + 16 * u]], 4 * u, "#2a2430"); break;
    }
    case "mop": { // a string mop, head on the floor, the stick leaning past the shoulder
      const fy = Math.max(hy + 60 * u, 925), bx = hx + 10 * u, tx = hx - 9 * u, ty = hy - 66 * u;
      p.band([[bx, fy - 20 * u], [tx, ty]], "#c98f52", 4.4 * u, 1.4 * u, "round");
      for (let k = -4; k <= 4; k++) { const ex = bx + k * 6.5 * u, c = curve([bx + k * 1.6 * u, fy - 20 * u], [bx + k * 5 * u, fy - 8 * u], [ex, fy + 5 * u + (k % 2 ? 0 : 3 * u)], 6); p.stroke(c, 7.4 * u, INK); }
      for (let k = -4; k <= 4; k++) { const ex = bx + k * 6.5 * u, c = curve([bx + k * 1.6 * u, fy - 20 * u], [bx + k * 5 * u, fy - 8 * u], [ex, fy + 5 * u + (k % 2 ? 0 : 3 * u)], 6); p.stroke(c, 5 * u, k % 2 ? "#e9eef0" : "#cdd9de"); }
      p.poly(rrect(bx - 10 * u, fy - 27 * u, bx + 10 * u, fy - 16 * u, 3 * u), "#3f8fb0", 1.8 * u); break;
    }
    case "box": { // an open cardboard moving box with a plant and a picture frame sticking out
      const w = 27 * u, top = hy - 22 * u, bot = hy + 12 * u;
      for (const [dx, r] of [[-15, -30], [-9, 0], [-3, 30]] as const) p.ell(hx + dx * u, top - 11 * u, 4.5 * u, 11 * u, "#4f9a4a", 1.6 * u, 0, 360, r);
      p.poly(rrect(hx + 3 * u, top - 18 * u, hx + 20 * u, top + 6 * u, 1.5 * u), "#f2e6c8", 1.8 * u); p.ell(hx + 11.5 * u, top - 8 * u, 5 * u, 5 * u, "#e2753c", 1 * u);
      p.poly([[hx - w, top], [hx + w, top], [hx + w - 2 * u, bot], [hx - w + 2 * u, bot]], "#c9965a", 2.2 * u);
      p.poly([[hx - w, top], [hx - w - 9 * u, top + 8 * u], [hx - w + 1 * u, top + 10 * u]], "#dbae74", 1.8 * u); p.poly([[hx + w, top], [hx + w + 9 * u, top + 8 * u], [hx + w - 1 * u, top + 10 * u]], "#dbae74", 1.8 * u);
      p.band([[hx, top + 2 * u], [hx, bot - 2 * u]], "#e8cf9a", 6 * u, 0); break;
    }
    case "briefcase": {
      p.arc(hx, hy + 5 * u, 8 * u, 7 * u, 180, 360, 3 * u);
      p.poly(rrect(hx - 21 * u, hy + 5 * u, hx + 21 * u, hy + 33 * u, 3 * u), "#8a5230", 2 * u);
      p.stroke([[hx - 19 * u, hy + 16 * u], [hx + 19 * u, hy + 16 * u]], 1.4 * u, "#5c3420"); p.poly(rrect(hx - 4 * u, hy + 13 * u, hx + 4 * u, hy + 20 * u, 1 * u), GOLD, 1.2 * u); break;
    }
    default: break;
  }
};
/** a severed rat tail along pts (from the cut end): tapering pink tube, faint rings, a tuft of grey-brown fur at the cut
 *  end (what makes it read as a tail and not a worm). w0 = width at the cut, u = line unit */
export const ratTail = (p: Pen, pts: P2[], w0: number, u: number, fur = true) => {
  const tb = tube(pts, w0, w0 * 0.16);
  p.poly(tb, "#f0a2a4", 1.3 * u);
  p.clip(tb, () => { for (let k = 3; k < pts.length - 2; k += 2) { const a = pts[k - 1], b = pts[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = w0 * (1 - 0.78 * k / (pts.length - 1)); p.stroke([[pts[k][0] - dy / l * w, pts[k][1] + dx / l * w], [pts[k][0] + dy / l * w, pts[k][1] - dx / l * w]], 0.4 * u, "#dc939a"); } });
  p.poly(tb, null, 1.3 * u);
  if (fur) {   // a fur cuff around the cut end (jagged on the tail side), the raw red end on top
    const [x, y] = pts[0], [x1, y1] = pts[2], a = Math.atan2(y1 - y, x1 - x), c = Math.cos(a), sn = Math.sin(a), f: P2[] = [];
    const at = (al: number, ac: number): P2 => [x + c * al - sn * ac, y + sn * al + c * ac];
    f.push(at(-w0 * 0.2, -w0 * 0.95));
    for (let k = 0; k <= 6; k++) f.push(at(w0 * (k % 2 ? 0.55 : 1.0), -w0 * 0.95 + (1.9 * w0 * k) / 6));
    f.push(at(-w0 * 0.2, w0 * 0.95));
    p.poly(f, "#8e7d78", 1.3 * u);
  }
};
/** closed outline around a polyline, width w0 -> w1 (tails, cords) */
export const tube = (pts: P2[], w0: number, w1: number): P2[] => {
  const L: P2[] = [], Rr: P2[] = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], w = (w0 + (w1 - w0) * (i / (n - 1))) / 2;
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    L.push([pts[i][0] - dy / l * w, pts[i][1] + dx / l * w]); Rr.push([pts[i][0] + dy / l * w, pts[i][1] - dx / l * w]);
  }
  return [...L, ...Rr.reverse()];
};

const BUILD: Record<Build, { a: number; torso: number; legs: number; tw: number }> = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
  kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 },
};

export type FrontOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stroll" | "stand" | "sit" | "kneel" | "fall"; look?: number; blink?: boolean | number; lift?: number;
  prop?: Prop; tilt?: number; headTilt?: number; wave?: number; cheer?: number;
  /** 0..1 looking down: the face slides down the head (the crown shows more, eyes drop under a brim) */ pitch?: number;
  /** both hands in front of the chest, 0 (together) .. 1 (wide apart): gripping or pulling one thing with both hands */
  grip?: number;
  /** with a held item: the free hand reaches across and slaps the top of it, 0 (raised off it) .. 1 (hit); slapCol = the hand's colour (a sore red hand) */
  slap?: number; slapCol?: string;
  /** canvas angle the key light comes FROM (painted crescent + thick outline side) */
  light?: number; facing?: -1 | 0 | 1; seed?: number;
  /** talking mouth level 0 (shut) .. 3 (wide) for this frame: talkAt(TALK, speaker, t) from engine/talk.ts; undefined = not talking */
  talk?: number;
  /** breathing phase 0..1 (stage.ts breath(t, i)): the body rises and settles a little; undefined = still */
  breathe?: number;
};

const footStroke = (p: Pen, a: P2, b: P2, w: number, col: string, blade?: string) => {
  if (blade) { // a skate blade under the boot: two short posts and a long steel runner with an upturned toe
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n, nx = -uy * Math.sign(ux || 1), ny = Math.abs(ux), d = w * 1.25;
    const A: P2 = [a[0] - ux * w * 0.4 + nx * d, a[1] - uy * w * 0.4 + ny * d], B: P2 = [b[0] + ux * w * 0.7 + nx * d, b[1] + uy * w * 0.7 + ny * d];
    for (const k of [0.18, 0.8]) { const P: P2 = [a[0] + dx * k, a[1] + dy * k]; p.stroke([P, [P[0] + nx * d, P[1] + ny * d]], w * 0.32, INK); }
    p.stroke([A, B, [B[0] + ux * w * 0.35 - nx * w * 0.45, B[1] + uy * w * 0.35 - ny * w * 0.45]], w * 0.42 + 3, INK);
    p.stroke([A, B, [B[0] + ux * w * 0.35 - nx * w * 0.45, B[1] + uy * w * 0.35 - ny * w * 0.45]], w * 0.42, blade);
  }
  if (col !== INK) p.stroke([a, b], w + 3, INK);
  p.stroke([a, b], w, col);
};

export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", look = 0, blink = false, lift = 60, prop = null, tilt = 0, headTilt = 0, wave,
    light = DEF_LIGHT, facing = 0, seed = 1, talk } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  // body bob 5 % (march) / 3 % (stroll) of the height, lowest at contact (phase 0 and 0.5)
  const bob = mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : 0;
  const br = opts.breathe === undefined ? 0 : -0.008 * tall * Math.sin(two * opts.breathe);
  const torsoBot = (mode === "sit" ? sole - 0.2 * HH : mode === "kneel" ? sole - 0.36 * Bd.legs * HH : sole - Bd.legs * HH + bob) + br;
  const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  const legCol = mix(o.pants, INK, 0.55), armCol = o.sleeves ? mix(o.sleeves, INK, 0.14) : mix(o.jacket, INK, 0.5), footCol = o.boots, blade = o.skates;
  const legW = 5.8 * u, footW = 7.5 * u;
  // ---- legs + feet (not rotated) ----
  p.rot = null;
  if (mode === "kneel") { // one knee down, shin and foot lying on the ground behind it; the other knee up and out, its foot planted
    const fwd = facing < 0 ? -1 : 1, kS = -fwd, fS = fwd;
    const hk: P2 = [300 + kS * 14 * u, hipY], kk: P2 = [300 + kS * 30 * u, sole - 7 * u], heel: P2 = [300 + kS * 58 * u, sole - 9 * u];
    p.stroke([hk, kk, heel], legW, legCol);                                   // thigh down to the knee on the sand, shin back along it
    footStroke(p, [heel[0] - kS * 2 * u, heel[1] - 1 * u], [heel[0] + kS * 9 * u, heel[1] - 11 * u], footW * 0.85, footCol, blade); // toe tucked, sole up
    const hp: P2 = [300 + fS * 14 * u, hipY], kp: P2 = [300 + fS * 60 * u, hipY - 0.16 * HH], fp: P2 = [300 + fS * 56 * u, sole - 4 * u];
    p.stroke([hp, kp, fp], legW, legCol);                                     // thigh up and out, shin straight down
    footStroke(p, [fp[0] - fS * 3 * u, fp[1]], [fp[0] + fS * 14 * u, fp[1] + 0.5 * u], footW, footCol, blade);
  } else if (mode === "sit") {
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 15 * u, hipY], k: P2 = [300 + side * 36 * u, hipY + 0.2 * HH], f: P2 = [300 + side * 44 * u, sole - 8 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1] - 5 * u], footW, footCol, blade);
    }
  } else if (mode === "fall") {
    const legs: [P2, P2, P2][] = [
      [[300 - 15 * u, hipY], [300 - 46 * u, hipY + 0.5 * HH], [300 - 70 * u, hipY + 0.72 * HH]],
      [[300 + 15 * u, hipY], [300 + 50 * u, hipY + 0.45 * HH], [300 + 76 * u, hipY + 0.22 * HH]],
    ];
    legs.forEach(([h, k, f], i) => {
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, f, [f[0] + (i ? 14 : -14) * u, f[1] + (i ? -6 : 4) * u], footW, footCol, blade);
    });
  } else if (o.dress) {
    for (const side of [-1, 1]) {
      const fx = 300 + side * 12 * u, fy = sole - 4 * u;
      p.stroke([[fx, sole - 0.4 * HH], [fx + side * u, fy]], legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u], footW, footCol, blade);
    }
  } else {
    const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
    for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
      const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u - up;
      const k: P2 = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16), (hipY + fy) / 2 - up * 0.08];
      p.stroke(curve([hx, hipY], k, [fx, fy]), legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u], footW, footCol, blade);
    }
  }
  // ---- upper body: rotates about the hips (tilt + a small weight-shift sway on every step) ----
  const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : 0;
  const A = tilt + sway;
  p.rot = A ? [rad(A), 300, hipY] : null;
  const dress = !!o.dress && mode !== "sit" && mode !== "kneel" && mode !== "fall";
  const T: Blob = { a: ((Bd.tw / 2) * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: o.build === "stout" ? 0.17 : 0.12,
    asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side: number): P2 => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const hang = (side: number, fwd: number): [P2, P2, P2] => {
    const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
    const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
    return [S, [ex, S[1] + 0.48 * HH], [hx, chin + 1.04 * HH - Math.abs(fwd) * 9 * u]];
  };
  const sw = mode === "march" || mode === "stroll" ? Math.sin(two * phase) : 0;
  // rifle at the order: butt by the right hip, held by the hanging right hand, muzzle past the crown
  const R0: P2 = [300 + 47 * u, torsoBot + 0.12 * HH], R1: P2 = [300 + 64 * u, crown - 0.32 * HH];
  const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll");
  type Arm = { pts: [P2, P2, P2]; front: boolean };
  const arms: Arm[] = [];
  if (mode === "sit" && !Array.isArray(prop) && opts.grip === undefined) for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.1 * T.a + 6 * u), sh(side)[1] + 0.4 * HH], [tcx + side * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], front: false });
  else if (mode === "fall") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 12 * u), sh(side)[1] - 0.25 * HH], [tcx + side * (1.3 * T.a + 24 * u), sh(side)[1] - 0.68 * HH]], front: false });
  else if (opts.grip !== undefined) {
    // both hands held together in front of the chest (gripping one thing with both hands); grip 0..1 = hands apart
    const g = clamp(opts.grip, 0, 1);
    for (const side of [-1, 1]) { const S = sh(side), dy = Array.isArray(prop) ? 0.34 * HH * Number(prop[2] ?? 0) : 0; arms.push({ pts: [S, [tcx + side * (1.12 * T.a + 6 * u), S[1] + 0.42 * HH + dy * 0.5], [tcx + side * (0.45 * T.a + 30 * u * g), S[1] + 0.36 * HH + dy]], front: true }); }
  } else {
    if (opts.slap !== undefined) { // the free arm crosses to the top of the held item (drawn over the body, the item in the other hand)
      const S = sh(-1), k = Number((Array.isArray(prop) && prop[2]) || 0), ty = sh(1)[1] + 0.3 * HH - 0.22 * HH * k - 78 * u;
      arms.push({ pts: [S, [tcx + 0.35 * T.a, S[1] + 0.12 * HH], [tcx + 1.2 * T.a + 12 * u + 34 * u * k, ty - 34 * u * (1 - opts.slap)]], front: true });
    } else if (opts.cheer !== undefined) { const S = sh(-1), w = opts.cheer; arms.push({ pts: [S, [tcx - 1.1 * T.a - 10 * u - 3 * u * w, S[1] - 0.22 * HH], [tcx - 1.18 * T.a - 16 * u + 10 * u * w, S[1] - 0.6 * HH]], front: false }); }
    else arms.push({ pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw), front: false });
    if (rifle) {
      const G = lerp2(R0, R1, 0.1);
      arms.push({ pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], G], front: false });
    } else if (Array.isArray(prop) && prop[0] !== "hammer") {
      const S = sh(1), k = clamp(Number(prop[2] ?? 0), -1, 1);
      if (prop[0] === "hold") arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH], [tcx + 0.5 * T.a, S[1] + 0.4 * HH]], front: true });
      else if (prop[0] === "raise") arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * k, S[1] - 0.22 * HH], [tcx + 1.18 * T.a + 16 * u + 12 * u * k, S[1] - 0.6 * HH]], front: true });
      else arms.push({ pts: [S, [tcx + 1.1 * T.a + 8 * u + 12 * u * k, S[1] + 0.34 * HH - 0.1 * HH * k], [tcx + 1.2 * T.a + 12 * u + 34 * u * k, S[1] + 0.3 * HH - 0.22 * HH * k]], front: true });
    } else if (wave !== undefined) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * wave, S[1] - 0.22 * HH], [tcx + 1.18 * T.a + 16 * u + 12 * u * wave, S[1] - 0.6 * HH]], front: false });
    } else if (prop === "icecream") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH], [tcx + 0.5 * T.a, S[1] + 0.4 * HH]], front: true });
    } else if (Array.isArray(prop)) {
      const S = sh(1), k = clamp(prop[1] as number, 0, 1);
      const E = lerp2([tcx + 1.1 * T.a + 10 * u, S[1] - 0.15 * HH], [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], k);
      const Hd = lerp2([tcx + 1.15 * T.a + 14 * u, S[1] - 0.55 * HH], [tcx + 1.45 * T.a + 22 * u, S[1] + 0.35 * HH], k);
      arms.push({ pts: [S, E, Hd], front: true });
    } else arms.push({ pts: hang(1, sw), front: false });
  }
  const drawArm = (a: Arm) => {
    const c = curve(a.pts[0], a.pts[1], a.pts[2]);
    if (o.sleeves) p.stroke(c, 7.6 * u, INK); // light shirt sleeves need their own ink rim
    p.stroke(c, 5.2 * u, armCol); p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u);
  };
  // behind the body: rifle, sword, arms
  if (rifle) {
    p.band([R0, R1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(R0, R1, 0.6), R1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.sword && mode !== "sit") {
    const s0: P2 = [tcx - 0.75 * T.a, torsoBot - 0.2 * HH];
    p.band([s0, [s0[0] - Math.sin(rad(25)) * 0.8 * HH, s0[1] + Math.cos(rad(25)) * 0.8 * HH]], "#c9ccd2", 3 * u, 1.2 * u, "round");
  }
  for (const a of arms) if (!a.front) drawArm(a);
  // torso / dress: shaded fill -> clothing clipped to it -> thick-thin ink ring
  if (dress) {
    const D: Blob = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, o.dress!, mul(o.dress!, SH_CLOTH), light);
    p.inkRing(dp, ow, thick);
    const Sw: Blob = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 8 };
    const sp = blobPts(300, chin + 0.12 * HH, Sw);
    p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.inkRing(sp, ow * 0.9, thick);
    if (o.trim) p.arc(300, chin + 0.02 * HH, 0.22 * W, 0.2 * HH, 20, 160, 3.4 * u, o.trim);
  } else {
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, () => {
      if (o.belt) {
        for (const s of [-1, 1]) p.band([[tcx - s * 0.75 * T.a, chin - 0.05 * HH], [tcx + s * 0.8 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
        const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
        p.poly([[xc - 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc + 3.5 * u], [xc - 3.5 * u, yc + 3.5 * u]], "#d9dde0", 1.5 * u);
      }
      if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      if (o.bib) { // bib-and-brace overalls: shirt above the bib, braces over the shoulders, a chest pocket
        const bt = chin + 0.3 * HH, bw = 0.5 * T.a, bx = tcx + 2 * u * facing;
        p.poly([[tcx - 2 * T.a, chin - 0.4 * HH], [tcx + 2 * T.a, chin - 0.4 * HH], [tcx + 2 * T.a, bt + 0.06 * HH], [bx + bw, bt + 0.06 * HH], [bx + bw, bt], [bx - bw, bt], [bx - bw, bt + 0.06 * HH], [tcx - 2 * T.a, bt + 0.06 * HH]], o.bib, 0);
        p.clip([[tcx - 2 * T.a, torsoBot + HH], [tcx + 2 * T.a, torsoBot + HH], [tcx + 2 * T.a, bt + 0.06 * HH], [bx + bw, bt + 0.06 * HH], [bx + bw, bt], [bx - bw, bt], [bx - bw, bt + 0.06 * HH], [tcx - 2 * T.a, bt + 0.06 * HH]], () => p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light));
        p.stroke([[tcx - 2 * T.a, bt + 0.06 * HH], [bx - bw, bt + 0.06 * HH], [bx - bw, bt], [bx + bw, bt], [bx + bw, bt + 0.06 * HH], [tcx + 2 * T.a, bt + 0.06 * HH]], 1.6 * u);
        for (const sd of [-1, 1]) {
          p.band([[bx + sd * (bw - 3 * u), bt + 2 * u], [tcx + sd * 0.72 * T.a, chin - 0.1 * HH]], o.jacket, 6 * u, 1.3 * u);
          p.dot(bx + sd * (bw - 3.5 * u), bt + 4 * u, 3 * u, INK); p.dot(bx + sd * (bw - 3.5 * u), bt + 4 * u, 2.1 * u, "#c9ccd2");
        }
        p.poly(rrect(bx - 0.28 * T.a, bt + 0.1 * HH, bx + 0.28 * T.a, bt + 0.26 * HH, 2 * u), shade(o.jacket, 0.9), 1.3 * u);
        p.band([[bx - 0.26 * T.a, bt + 0.12 * HH], [bx + 0.26 * T.a, bt + 0.12 * HH]], shade(o.jacket, 0.8), 1.2 * u, 0);
        for (const sd of [-1, 1]) p.poly([[bx + sd * 1 * u, chin], [bx + sd * 13 * u, chin - 0.03 * HH], [bx + sd * 8 * u, chin + 0.09 * HH]], o.bib, 1.4 * u);
      }
      if (o.shirt) { // V-neck: shirt + tie showing, collar points
        const vx = tcx + 2 * u * facing, vb = chin + (o.knit ? 0.42 : 0.3) * HH, vw = 0.36 * T.a;
        p.poly([[vx - vw, chin - 0.1 * HH], [vx + vw, chin - 0.1 * HH], [vx, vb]], o.shirt, 1.8 * u);
        if (o.tie) {
          p.poly([[vx - 3.2 * u, chin + 0.07 * HH], [vx + 3.2 * u, chin + 0.07 * HH], [vx + 5 * u, vb + 0.02 * HH], [vx, vb + 0.06 * HH], [vx - 5 * u, vb + 0.02 * HH]], o.tie, 1.4 * u);
          p.poly([[vx - 4 * u, chin + 0.01 * HH], [vx + 4 * u, chin + 0.01 * HH], [vx + 3 * u, chin + 0.075 * HH], [vx - 3 * u, chin + 0.075 * HH]], shade(o.tie, 0.85), 1.4 * u);
        }
        for (const sd of [-1, 1]) p.poly([[vx + sd * 1 * u, chin + 0.0 * HH], [vx + sd * 13 * u, chin - 0.03 * HH], [vx + sd * 8 * u, chin + 0.09 * HH]], o.shirt, 1.4 * u);
        if (o.knit) { // ribbed V edge + hem
          for (const sd of [-1, 1]) p.stroke([[vx + sd * vw * 1.1, chin - 0.1 * HH], [vx, vb + 0.03 * HH]], 1.2 * u, shade(o.jacket, 0.72));
        }
      }
      if (o.knit) {
        p.band([[tcx - 1.2 * T.a, torsoBot - 0.05 * HH], [tcx + 1.2 * T.a, torsoBot - 0.05 * HH]], shade(o.jacket, 0.86), 0.12 * HH, 1.2 * u);
        for (let i = -9; i <= 9; i++) p.stroke([[tcx + i * 0.11 * T.a, torsoBot - 0.1 * HH], [tcx + i * 0.11 * T.a, torsoBot + 0.01 * HH]], 0.9 * u, shade(o.jacket, 0.68));
        for (let r = 0; r < 3; r++) for (let i = -3; i <= 3; i++) { // a few knit "v" stitches
          const x = tcx + i * 0.28 * T.a + (r % 2) * 0.14 * T.a, y = chin + 0.28 * HH + r * 0.2 * HH;
          if (Math.abs(x - tcx) < 0.45 * T.a && y < chin + 0.5 * HH) continue;
          p.stroke([[x - 2.2 * u, y - 2 * u], [x, y + 1.5 * u], [x + 2.2 * u, y - 2 * u]], 0.9 * u, shade(o.jacket, 0.78));
        }
      }
      if (o.waist) { // waist belt + brass buckle
        const wy = torsoBot - 0.2 * HH;
        p.band([[tcx - 1.3 * T.a, wy], [tcx + 1.3 * T.a, wy]], o.waist, 0.085 * HH, 1.4 * u);
        p.poly(rrect(tcx - 5 * u, wy - 4.5 * u, tcx + 5 * u, wy + 4.5 * u, 1.5 * u), "#d9a441", 1.4 * u);
        p.poly(rrect(tcx - 2.4 * u, wy - 2 * u, tcx + 2.4 * u, wy + 2 * u, 0.8 * u), o.waist, 0.9 * u);
      }
      for (let i = 0; i < 4; i++) {
        const y = chin + 0.12 * HH + i * 0.2 * HH;
        if ((o.shirt && !o.buttons) || o.bib) continue;
        if (o.shirt && y < chin + 0.36 * HH) continue;
        if (o.waist && Math.abs(y - (torsoBot - 0.2 * HH)) < 0.08 * HH) continue;
        if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
        p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK); p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
      }
    });
    if (o.sash) { const s = facing || 1; p.poly([[tcx + s * 0.55 * T.a, torsoBot - 0.3 * HH], [tcx + s * 0.75 * T.a, torsoBot + 0.05 * HH], [tcx + s * 0.45 * T.a, torsoBot + 0.02 * HH]], o.sash, 1.6 * u); }
    p.inkRing(tp, ow, thick);
    if (o.fleece) for (const sd of [-1, 1]) { // sheepskin collar: two woolly lapels from the neck out over the shoulders
      const cx2 = tcx + 2 * u * facing + sd * 0.42 * T.a, cy2 = chin + 0.1 * HH, cp = ellPts(cx2, cy2, 0.5 * T.a, 0.14 * HH, 0, 360, sd * 28, 32);
      p.shadedFill(cp, o.fleece, mul(o.fleece, [0.86, 0.84, 0.8]), light, 0.5 * T.a, 0.3); p.poly(cp, null, ow * 0.8);
      for (let k = 0; k < 3; k++) p.arc(cx2 + sd * (k - 1) * 0.2 * T.a, cy2 + 0.02 * HH, 3 * u, 2.4 * u, 200, 340, 1 * u, mul(o.fleece, [0.72, 0.68, 0.62]));
    }
  }
  // in front of the body: hands holding props
  const both = opts.grip !== undefined && Array.isArray(prop) && prop[0] !== "hammer"; // one item between two hands: arms, item, hands
  if (both) {
    const fa = arms.filter((a) => a.front); fa.forEach(drawArm);
    heldItem(p, (prop as [string, Item])[1], (fa[0].pts[2][0] + fa[1].pts[2][0]) / 2, (fa[0].pts[2][1] + fa[1].pts[2][1]) / 2, u);
    for (const a of fa) p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u);
  }
  for (const a of arms) if (a.front && !both) {
    if (opts.slap !== undefined && a === arms[0]) continue; // drawn last, over the item
    drawArm(a);
    const [hx, hy] = a.pts[2];
    if (prop === "icecream") {
      p.poly([[hx - 8 * u, hy - 12 * u], [hx + 8 * u, hy - 12 * u], [hx, hy + 7 * u]], "#e0a35a", 1.8 * u);
      p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop) && prop[0] !== "hammer") {
      heldItem(p, prop[1] as Item, hx, hy, u);
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop)) {
      const ang = rad(-70 + 105 * clamp(prop[1] as number, 0, 1));
      const Rh = (pts: P2[]) => rotPts(pts, ang, hx, hy);
      p.band(Rh([[hx, hy + 12 * u], [hx, hy - 44 * u]]), "#8a5a34", 5 * u, 1.5 * u, "round");
      p.poly(Rh([[hx - 12 * u, hy - 58 * u], [hx + 20 * u, hy - 58 * u], [hx + 20 * u, hy - 42 * u], [hx - 12 * u, hy - 42 * u]]), "#7d848c", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    }
  }
  if (opts.slap !== undefined && arms[0].front && !both) { drawArm(arms[0]); if (opts.slapCol) { const [hx, hy] = arms[0].pts[2]; p.dot(hx, hy, 10 * u); p.dot(hx, hy, 8 * u, opts.slapCol); } }
  if (prop === "shako") { // carried by the left hand
    const [hx, hy] = arms[0].pts[2];
    p.poly([[hx - 14 * u, hy + 3 * u], [hx + 14 * u, hy + 3 * u], [hx + 16 * u, hy + 30 * u], [hx - 16 * u, hy + 30 * u]], "#3a3d47", 2.2 * u);
    p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
    p.dot(hx, hy, 5.5 * u);
  }
  // ---- head: rotates with the body, plus its own tilt about the chin ----
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  hatBehind(p, o, H, 300, hc, light, thick, ow, false);
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  if (o.beard && o.beardLen) longBeard(p, 300 + 6 * u * facing, hc, H, o.beard, o.beardLen, light, u);
  else if (o.beard) { const bp = ellPts(300 + 6 * u * facing, hc + 0.86 * H.b, 0.6 * H.a, 0.36 * H.b, 0, 360, 0, 28); p.poly(bp, o.beard, 3.4 * u); }
  hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
  const brim = !!o.hat && !["hair", "bun", "bob", "bonnet", "cap", "kufi", "beanie", "wig", "curls", "pouf"].includes(o.hat);
  const pitch = Math.max(0, Math.min(1, opts.pitch ?? 0)), room = roomUnder(o, H, seed, 15 * pitch);
  faceFront(p, 300, hc + pitch * 0.15 * W, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout", talk, room);
  if (o.glasses) { // round spectacles on the eyes, wherever the face is: rims, bridge, temples to the head's edge, a glint
    const fx = 300 + 18 * u * facing, shock = FACE[expr].eye[0] === "shock", ex = (shock ? 12 : 13) * u, r = (shock ? 12.5 : 10.5) * u;
    const gy = hc + pitch * 0.15 * W + shockDrop(expr, room(18 * facing)) * u;
    const L = [-1, 1].map((sd) => { const far = facing !== 0 && sd !== facing; return { sd, x: fx + sd * ex * (far ? 0.8 : 1), rx: r * (far ? 0.76 : 1) }; });
    for (const { sd, x, rx } of L) {
      p.ell(x, gy, rx, r * 0.95, "rgba(225,240,250,0.18)", 0);
      p.arc(x, gy, rx, r * 0.95, 0, 360, 2.6 * u, o.glasses);
      p.arc(x - 1 * u, gy - 1 * u, rx * 0.62, r * 0.6, 200, 250, 1.4 * u, "#ffffff");
      const edge = 300 + sd * 0.49 * W;
      if (sd * (edge - (x + sd * rx)) > 2 * u) p.stroke([[x + sd * rx, gy - 2 * u], [edge, gy - 4 * u]], 1.8 * u, o.glasses);
    }
    const b0 = L[0].x + L[0].rx, b1 = L[1].x - L[1].rx;
    if (b1 > b0) p.arc((b0 + b1) / 2, gy - 1 * u, (b1 - b0) / 2, 3 * u, 190, 350, 2 * u, o.glasses);
  }
  p.rot = null;
};

export type SideOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "run" | "stand" | "sit" | "kneel" | "swing" | "push"; blink?: boolean | number; stomp?: number; pose?: number;
  /** step length as a multiple of 0.8 m (370 units): matches 1.6 m/s at 2 steps/s; scale by the view's foreshortening */
  stride?: number; light?: number; seed?: number;
  /** talking mouth level 0-3 (engine/talk.ts talkAt); undefined = not talking */ talk?: number;
  /** push mode: where the hands land at pose 1, in final canvas units (e.g. the swing kid's back) */
  hand?: [number, number];
  /** the near (front) hand: a prop, like the front view's ["hold", item] / ["raise", item, k] (k sweeps the arm: a brush
   *  stroke, a wave) / ["give", item, k] (0 low .. 1 held straight out); "hammer" is not drawn from the side */
  prop?: Prop;
  /** the near arm reaches forward, 0 (hanging) .. 1 (straight out at chest height): pressing, grabbing, touching */
  reach?: number;
  /** the near arm points straight, this many degrees above the horizontal (negative = down) */
  point?: number;
  /** breathing phase 0..1 (stage.ts breath(t, i)); undefined = still */
  breathe?: number;
};

/** two-bone leg, knee bending forward (+x) */
const ik = (hip: P2, ank: P2, l1: number, l2: number): P2 => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};

/** hip height of the seated kid in `swing` mode (design units); swingKid seats the torso bottom on the plank */
const SWING_HIP = 733;

/** side view facing screen-right; march footfalls land at phase 0 (near foot) and 0.5 (far foot), like the front view.
 *  The stance foot is planted: it slides back at exactly the walking speed while the hip rises and falls over it. */
export const bodySide = (p: Pen, o: Outfit, opts: SideOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", blink = false, stomp = 1, pose = 0, stride = 1, light = DEF_LIGHT, seed = 1, prop = null } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H: Blob = { ...headBlob(seed, Bd.a, 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 5 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
  const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots, blade = o.skates;
  type LegS = { ank: P2; pitch: number; near: boolean; knee?: P2 };
  const legs: LegS[] = [];
  let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;
  if (mode === "march" || mode === "run") {
    const run = mode === "run", S = 370 * stride * (run ? 1.12 : 1), liftH = Math.max(22, 40 + 70 * (stomp - 1)) * (run ? 1.5 : 1);
    const st = (ph: number) => {
      const c = (((phase + ph) % 1) + 1) % 1;
      if (c < 0.5) { const s = c / 0.5; return { x: S / 2 - S * s, h: 0, stance: true, s }; }
      const s = (c - 0.5) / 0.5; // swing: cycloid in world space, so the foot leaves and lands at zero ground speed
      return { x: -S / 2 + S * s - (S / Math.PI) * Math.sin(2 * Math.PI * s), h: liftH * Math.sin(Math.PI * s), stance: false, s };
    };
    const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
    const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
    hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
    for (const [L, near] of [[fL, false], [nL, true]] as const)
      legs.push({ ank: [300 + L.x, ankY - L.h], pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)), near });
    lean = 4 + 3 * Math.cos(2 * two * phase) + (run ? 9 : 0); // 7 deg at contact, 1 deg at passing; running leans in
    nearFwd = nL.x / (S / 2);
  } else if (mode === "push") {
    hipY = ankY - 0.87 * legLen;
    legs.push({ ank: [300 - 0.5 * legLen, ankY], pitch: rad(-8), near: false }, { ank: [300 + 0.32 * legLen, ankY], pitch: 0, near: true });
    lean = 14 * pose;
  } else if (mode === "swing") {
    hipY = SWING_HIP;
    const a = rad(60 * pose);
    for (const [dx, near] of [[-6, false], [0, true]] as const) {
      const knee: P2 = [300 + l1 * 0.98 + dx * u, hipY + 6 * u];
      legs.push({ ank: [knee[0] + l2 * Math.sin(a), knee[1] + l2 * Math.cos(a)], pitch: -a * 0.5, near });
    }
  } else if (mode === "sit") { // on a chair-height seat (the card's y is the floor): thighs level, shins down
    hipY = ankY - l2 * 0.98;
    for (const [dx, near] of [[-6, false], [0, true]] as const) legs.push({ ank: [300 + l1 + 4 * u + dx * u, ankY], pitch: 0, near, knee: [300 + l1 + dx * u, hipY] });
  } else if (mode === "kneel") { // near knee on the ground, far foot planted forward
    hipY = ankY - l1 * 0.97;
    legs.push({ ank: [300 + 0.8 * l1, ankY], pitch: 0, near: false });
    legs.push({ ank: [300 - 0.92 * l2, ankY], pitch: rad(-12), near: true, knee: [300 + 3 * u, ankY - 4 * u] });
  } else {
    legs.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
  }
  if (opts.breathe !== undefined && mode !== "march" && mode !== "run") hipY -= 0.012 * HH * Math.sin(two * opts.breathe);
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hip: P2 = [300, hipY];
  p.rot = null;
  for (const L of legs) {
    const knee = L.knee ?? (mode === "swing" ? ([300 + l1 * 0.98 + (L.near ? 0 : -6 * u), hipY + 6 * u] as P2) : ik(hip, L.ank, l1, l2));
    const hp0: P2 = [300 + (L.near ? 0 : -5 * u), hipY];
    p.stroke([hp0, knee, L.ank], 5.8 * u, L.near ? nearCol : farCol);
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
    footStroke(p, [L.ank[0] - 3 * u * c, L.ank[1] - 3 * u * s], [L.ank[0] + 13 * u * c, L.ank[1] + 13 * u * s + 0.5 * u],
      7.5 * u, L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82), blade);
  }
  // ---- upper body leans about the hip ----
  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const T: Blob = { a: (o.build === "stout" ? 0.36 : 0.31) * W, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06,
    rot: 0, noise: 0.006, seed: seed + 7 };
  if (o.dress && mode !== "sit" && mode !== "kneel" && mode !== "swing") { // the dress from the side: a narrower bell down to the shins, like the front view's
    const hem = Math.min(ankY - 0.3 * HH, hipY + 0.55 * legLen);
    Object.assign(T, { a: 0.4 * W, b: 0.5 * (hem - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35 });
  }
  const tcx = 300 + 2 * u, tcy = o.dress && T.egg === 0.35 ? chin - 0.2 * HH + T.b : torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const armCol = o.sleeves ? mix(o.sleeves, INK, 0.14) : mix(o.jacket, INK, 0.5), farArm = o.sleeves ? mix(o.sleeves, INK, 0.32) : mix(o.jacket, INK, 0.68);
  const S: P2 = [tcx + 0.05 * T.a, chin + 0.14 * HH], aLen = 0.95 * HH;
  const swingArm = (ang: number): [P2, P2, P2] => {
    const e: P2 = [S[0] + Math.sin(ang) * aLen * 0.5, S[1] + Math.cos(ang) * aLen * 0.5], a2 = ang + rad(16) * Math.sign(ang || 1);
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
  };
  const rifle = !!o.rifle && (mode === "march" || mode === "stand") && !prop && opts.reach === undefined && opts.point === undefined;
  const B0: P2 = [tcx + 0.72 * T.a, chin + 0.58 * HH], B1: P2 = [tcx - 0.95 * T.a - 22 * u, crown - 0.4 * HH];
  let near: [P2, P2, P2], far: [P2, P2, P2] | null;
  if (mode === "swing") { near = [S, [S[0] + 12 * u, S[1] - 0.16 * HH], [300 + 6 * u, chin - 0.3 * HH]]; far = [S, [S[0] + 8 * u, S[1] - 0.18 * HH], [300 + 2 * u, chin - 0.36 * HH]]; }
  else if (mode === "push") {
    const reach = 0.55 * HH + 0.45 * HH * pose;
    let hN: P2 = [S[0] + reach, S[1] + 0.06 * HH];
    if (opts.hand) {
      // target is in final canvas units; the arm is drawn inside the lean rotation, so undo it
      const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
      const tg: P2 = [300 + dx * Math.cos(th) - dy * Math.sin(th), hipY + dx * Math.sin(th) + dy * Math.cos(th)];
      hN = [hN[0] + (tg[0] - hN[0]) * pose, hN[1] + (tg[1] - hN[1]) * pose];
    }
    near = [S, [(S[0] + hN[0]) / 2, (S[1] + hN[1]) / 2 + 0.06 * HH], hN];
    far = [S, [(S[0] + hN[0]) / 2 - 4 * u, (S[1] + hN[1]) / 2 - 0.02 * HH], [hN[0] - 6 * u, hN[1] - 0.08 * HH]];
  } else if (rifle) { near = [S, [S[0] - 4 * u, S[1] + 0.42 * HH], B0]; far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0); }
  else if (mode === "run") { near = swingArm(rad(-55) * nearFwd + rad(15)); far = swingArm(rad(55) * nearFwd + rad(15)); }
  else if (mode === "sit" || mode === "kneel") { near = [S, [S[0] + 0.1 * HH, S[1] + 0.4 * HH], [S[0] + 0.38 * HH, hipY - 0.04 * HH]]; far = null; }
  else { near = swingArm(rad(-30) * nearFwd); far = mode === "march" ? swingArm(rad(30) * nearFwd) : null; }
  // the near hand's job overrides its resting pose (not in swing / push, which pose both arms)
  if (mode !== "swing" && mode !== "push") {
    const k = Array.isArray(prop) ? clamp(Number(prop[2] ?? 0), -1, 1) : 0;
    // a working arm hangs from a shoulder a little lower than the resting one, so raised arms clear the jaw
    const S2: P2 = [S[0] + 0.03 * HH, S[1] + 0.1 * HH];
    const arm = (ang: number): [P2, P2, P2] => {
      const e: P2 = [S2[0] + Math.sin(ang) * aLen * 0.5, S2[1] + Math.cos(ang) * aLen * 0.5], a2 = ang - rad(18);
      return [S2, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
    };
    if (Array.isArray(prop) && prop[0] === "hold") near = [S2, [S2[0] + 0.05 * HH, S2[1] + 0.4 * HH], [S2[0] + 0.48 * HH, S2[1] + 0.42 * HH]];
    else if (Array.isArray(prop) && prop[0] === "raise") near = arm(rad(100 + 40 * k));
    else if (Array.isArray(prop) && prop[0] === "give") near = arm(rad(40 + 55 * clamp(k, 0, 1)));
    else if (opts.point !== undefined) { const a = rad(90 + opts.point); near = [S2, [S2[0] + Math.sin(a) * aLen * 0.5, S2[1] + Math.cos(a) * aLen * 0.5], [S2[0] + Math.sin(a) * aLen, S2[1] + Math.cos(a) * aLen]]; }
    else if (opts.reach !== undefined) near = arm(rad(25 + 70 * clamp(opts.reach, 0, 1)));
  }
  if (far) { if (o.sleeves) p.stroke(curve(far[0], far[1], far[2]), 7.6 * u, INK); p.stroke(curve(far[0], far[1], far[2]), 5.2 * u, farArm); p.dot(far[2][0], far[2][1], 5.5 * u); }
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.belt) p.band([[tcx - 0.65 * T.a, chin - 0.05 * HH], [tcx + 0.75 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
    if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
    if (o.shirt) { // shirt front + tie in the neck opening
      const fx0 = tcx + 0.55 * T.a, vb = chin + (o.knit ? 0.4 : 0.28) * HH;
      p.poly([[fx0, chin - 0.1 * HH], [tcx + 1.2 * T.a, chin - 0.1 * HH], [tcx + 1.2 * T.a, vb], [tcx + 0.95 * T.a, vb]], o.shirt, 1.6 * u);
      if (o.tie) p.poly([[tcx + 0.88 * T.a, chin + 0.03 * HH], [tcx + 1.05 * T.a, chin + 0.03 * HH], [tcx + 1.1 * T.a, vb + 0.02 * HH], [tcx + 0.98 * T.a, vb + 0.04 * HH]], o.tie, 1.3 * u);
    }
    if (o.knit) {
      p.band([[tcx - 1.2 * T.a, torsoBot - 0.05 * HH], [tcx + 1.2 * T.a, torsoBot - 0.05 * HH]], shade(o.jacket, 0.86), 0.12 * HH, 1.2 * u);
      for (let i = -9; i <= 9; i++) p.stroke([[tcx + i * 0.12 * T.a, torsoBot - 0.1 * HH], [tcx + i * 0.12 * T.a, torsoBot + 0.01 * HH]], 0.9 * u, shade(o.jacket, 0.68));
    }
    if (o.waist) {
      const wy = torsoBot - 0.2 * HH;
      p.band([[tcx - 1.3 * T.a, wy], [tcx + 1.3 * T.a, wy]], o.waist, 0.085 * HH, 1.4 * u);
      p.poly(rrect(tcx + 0.7 * T.a, wy - 4.5 * u, tcx + 0.7 * T.a + 7 * u, wy + 4.5 * u, 1.5 * u), "#d9a441", 1.4 * u);
    }
    if (!o.dress && !(o.shirt && !o.buttons)) for (let i = 0; i < 3; i++) { const y = chin + 0.16 * HH + i * 0.24 * HH; if (o.waist && Math.abs(y - (torsoBot - 0.2 * HH)) < 0.08 * HH) continue; p.dot(tcx + 0.8 * T.a, y, 3 * u, INK); p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7)); }
  });
  p.inkRing(tp, ow, thick);
  if (rifle) {
    p.band([B0, B1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(B0, B1, 0.6), B1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.fleece) p.ell(tcx + 0.25 * T.a, chin + 0.04 * HH, 0.7 * T.a, 0.12 * HH, o.fleece, ow * 0.8, 0, 360, -12);
  if (o.sleeves) p.stroke(curve(near[0], near[1], near[2]), 7.6 * u, INK);
  p.stroke(curve(near[0], near[1], near[2]), 5.2 * u, armCol);
  if (Array.isArray(prop) && prop[0] !== "hammer" && mode !== "swing" && mode !== "push") heldItem(p, prop[1] as Item, near[2][0], near[2][1], u);
  p.dot(near[2][0], near[2][1], 5.5 * u);
  // ---- head ----
  const hx = 300 + 4 * u;
  hatBehind(p, o, H, hx, hc, light, thick, ow, true);
  const hp = blobPts(hx, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  if (o.beard && o.beardLen) longBeard(p, hx + 20 * u, hc, H, o.beard, o.beardLen, light, u);
  else if (o.beard) { const bp = ellPts(hx + 26 * u, hc + 0.8 * H.b, 0.42 * H.a, 0.36 * H.b, 0, 360, 0, 28); p.poly(bp, o.beard, 3.4 * u); }
  hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bun" && o.hat !== "bob" && o.hat !== "bonnet" && o.hat !== "cap";
  faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout", opts.talk, roomUnder(o, H, seed));
  if (o.glasses) { // one round lens in profile + the temple arm back to the ear
    const ex = hx + 27 * u, r = 10 * u;
    p.ell(ex, hc, r * 0.8, r * 0.95, "rgba(225,240,250,0.18)", 0);
    p.arc(ex, hc, r * 0.8, r * 0.95, 0, 360, 2.6 * u, o.glasses);
    p.stroke([[ex - r * 0.8, hc - 2 * u], [hx - 8 * u, hc - 4 * u]], 1.8 * u, o.glasses);
    p.stroke([[ex + r * 0.8, hc - 1 * u], [ex + r * 0.8 + 5 * u, hc + 1 * u]], 1.8 * u, o.glasses);
  }
  p.rot = null;
};

/** rope + seat + seated kid on a 700 x 2300 canvas; the pivot is design (350, 20); kid drawn at 0.92 scale */
export const swingKid = (p: Pen, o: Outfit, kick: number, expr: Expr, light = DEF_LIGHT, blink: number = 0) => {
  const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
  // two ropes from the pivot to the ends of a wide plank, the kid framed between them: a single rope behind the kid
  // ended at the cap and read as a hanging. Far rope behind the kid, near rope drawn over (clear of the face).
  const seat = rope + 18, x0 = 150, x1 = 550;
  p.line([[350, 20], [x0 + 16, seat + 4]], "#a07a4c", 10);
  p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
  const g = p.g;
  g.save();
  g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
  g.scale(k, k);
  bodySide(new Pen(g), o, { expr, mode: "swing", pose: kick, light, seed: 5, blink });
  g.restore();
  p.line([[350, 20], [x1 - 16, seat + 4]], "#a07a4c", 10);
};

// ---------------- effects ----------------
export const fxNote = (p: Pen, kind: number, col = "#1f2a44") => {
  p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
  p.stroke([[110, 190], [110, 40]], 14);
  if (kind === 0) p.poly([[110, 40], [170, 70], [170, 110], [110, 82]], col, 8);
  else {
    p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
    p.stroke([[186, 160], [186, 20]], 14);
    p.poly([[110, 40], [186, 20], [186, 50], [110, 70]], col, 8);
  }
};

/** spark / impact star on a 500 x 500 canvas; t in 0..1 */
export const fxBurst = (p: Pen, t: number, col = "#fff3b0", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly([[c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(3, 8 * (1 - t)));
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};

/** water splash crown on an 800 x 800 canvas; t in 0..1 */
export const fxSplash = (p: Pen, t: number) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  const blue = "#bfe8ff", deep = "#6cc0f0";
  if (rise > 0.02) {
    const pts: P2[] = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], blue, 10);
    p.ell(c, size - 100, 360, 46, deep, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
  }
};

/** dust puff on a 300 x 300 canvas; t in 0..1 */
export const fxPuff = (p: Pen, t: number) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
  }
};

/** circling stars on a 420 x 210 canvas */
export const fxStars = (p: Pen, t: number) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI) / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts: P2[] = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90); pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    p.poly(pts, "#ffd84a", 6);
  }
};

/** three jittering strain ticks on a 300 x 300 canvas */
export const fxCreak = (p: Pen, t: number) => {
  const j = 6 * Math.sin(t * 40);
  for (const a of [-30, 0, 30]) {
    const b = rad(a - 90);
    p.stroke([[150 + 70 * Math.cos(b) + j, 230 + 70 * Math.sin(b)], [150 + 100 * Math.cos(b) + 10 + j, 230 + 100 * Math.sin(b)],
      [150 + 130 * Math.cos(b) + j, 230 + 130 * Math.sin(b)]], 10);
  }
};

/** flat water ring (drawn top-down) on a 600 x 600 canvas; t in 0..1 */
export const fxRing = (p: Pen, t: number) => {
  // thin light water rings (white crest, pale blue trailing rings), thinning as they spread
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22;
    if (u <= 0 || u >= 1) continue;
    g.beginPath(); g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
    g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa"; g.lineWidth = 9 * (1 - u) + 3; g.stroke();
  }
};

/** soft cartoon cloud on a 600 x 300 canvas */
export const fxCloud = (p: Pen, seed: number) => {
  const blobs: [number, number, number][] = [[150, 190, 80], [250, 150, 105], [360, 160, 95], [450, 195, 70], [300, 210, 90]];
  for (const [x, y, r] of blobs) p.ell(x + ((seed * 37) % 20) - 10, y, r, r * 0.8, "#ffffff", 0);
  p.ell(300, 235, 230, 40, "#ffffff", 0);
};

/** cast shadow on a 128 x 256 canvas: dark soft contact pool at the feet (y 205) and a softer tail that runs up the
 *  canvas = away from the sun, fading with distance; multiply colour (sRGB-encoded linear ratio), white = no change */
export const fxShadow = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};

/** tight contact shadow right under the feet on a 128 x 128 canvas: dark core, short fall-off (multiply colour) */
export const fxContact = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

/** floating wooden plank, side-on, on a 320 x 110 canvas */
export const fxPlank = (p: Pen) => {
  p.poly(rrect(14, 30, 306, 78, 10), "#a8744a", 9);
  p.line([[40, 46], [150, 44], [270, 50]], "#7d5234", 4);
  p.line([[60, 62], [200, 64], [284, 60]], "#7d5234", 4);
  p.dot(36, 54, 5, INK); p.dot(284, 54, 5, INK);
};

/** floating marching drum (no text) on a 260 x 240 canvas: white shell, red hoops, ink zig-zag cord */
export const fxDrum = (p: Pen) => {
  p.poly(rrect(40, 70, 220, 190, 16), "#f1ece0", 9);
  p.poly(rrect(32, 58, 228, 86, 12), "#c9373a", 8);
  p.poly(rrect(32, 176, 228, 204, 12), "#c9373a", 8);
  p.line([[52, 88], [82, 172], [112, 88], [142, 172], [172, 88], [202, 172]], INK, 6);
  p.ell(130, 58, 98, 18, "#f7f3ea", 8);
};

/** soft ground contact blob on a 128 x 128 canvas, multiply colour (sRGB-encoded linear ratio) in the centre */
export const fxBlob = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  // soft contact shadow: flat core, then a long smooth (roughly gaussian) fall-off to white = no change
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.5, 0.04], [0.64, 0.18], [0.76, 0.42], [0.87, 0.72], [0.95, 0.92], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};