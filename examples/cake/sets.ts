// STORY. The five places of the film as static three.js groups (one visible at a time): the Habsburg palace garden in Vienna,
// a French village with its wheat field (and Rousseau's writing table), a Paris street with the bakery, the Bastille,
// and Versailles with its gilded gate. All two-tone materials; facades are painted canvases.
import * as THREE from "three";
import { Batch, boxGeo, quad, V, lam, house, prop } from "./engine/build";
import { ctex, rng, stoneHD, grassHD, cobbleHD } from "./engine/paint";
import { BAKERY_X, TABLE_X, POSTER_X, GATE } from "./story";

type G = CanvasRenderingContext2D;
const blot = (g: G, x: number, y: number, r: number, sx: number, rgb: string, a: number) => {
  g.save(); g.translate(x, y); g.scale(sx, 1);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore();
};
const box = (b: Batch, mat: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tile = 0) =>
  b.add(boxGeo(V(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), V(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)), tile, false), mat);
const at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
const ground = (b: Batch, mat: THREE.Material, half: number, y: number, tile: number) =>
  b.add(quad(V(-half, y, half), V(half, y, half), V(half, y, -half), V(-half, y, -half), (2 * half) / tile, (2 * half) / tile), mat);
const hemi = new THREE.SphereGeometry(1, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2);
/** a front wall quad facing -z at z (texture u over [0, u1]) */
const front = (b: Batch, mat: THREE.Material, x0: number, x1: number, y0: number, y1: number, z: number, u1 = 1) =>
  b.add(quad(V(x1, y0, z), V(x0, y0, z), V(x0, y1, z), V(x1, y1, z), u1, 1), mat);

// ---------------- painted facades ----------------
/** one bay (4 m wide) of a palace front: rusticated ground floor, tall arched windows, pilasters, cornice + balustrade */
const palaceBay = (key: string, hm: number, wall: string, trim: string, glass: string, floors: number) => ctex(key, 256, Math.round(64 * hm), (g, r) => {
  const W = 256, H = Math.round(64 * hm), m = (v: number) => v * 64;
  g.fillStyle = wall; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 6; i++) blot(g, r() * W, r() * H, m(1 + r()), 1.4, r() < 0.5 ? "255,250,235" : "150,120,90", 0.1);
  // ground floor rustication
  const gf = hm / (floors + 0.6);
  for (let y = 0; y < gf; y += 0.5) { g.fillStyle = "rgba(90,70,50,0.22)"; g.fillRect(0, H - m(y), W, 3); }
  // pilasters at the bay edges
  g.fillStyle = trim; g.fillRect(0, 0, m(0.32), H - m(gf)); g.fillRect(W - m(0.32), 0, m(0.32), H - m(gf));
  g.fillStyle = "rgba(60,40,30,0.18)"; g.fillRect(m(0.32), 0, 3, H - m(gf)); g.fillRect(W - m(0.32) - 3, 0, 3, H - m(gf));
  const win = (y0: number, h: number, w: number, arch: boolean) => {
    const x0 = W / 2 - m(w / 2), x1 = W / 2 + m(w / 2), yb = H - m(y0), yt = H - m(y0 + h);
    const path = () => { g.beginPath(); g.moveTo(x0, yb); g.lineTo(x0, yt + (arch ? m(w / 2) : 0)); if (arch) g.arc(W / 2, yt + m(w / 2), m(w / 2), Math.PI, 0); else g.lineTo(x1, yt); g.lineTo(x1, yb); g.closePath(); };
    path(); g.fillStyle = trim; g.lineWidth = m(0.3); g.strokeStyle = trim; g.stroke();
    path(); g.fillStyle = glass; g.fill();
    g.strokeStyle = "rgba(255,255,255,0.75)"; g.lineWidth = 4;
    g.beginPath(); g.moveTo(W / 2, yb); g.lineTo(W / 2, yt); for (let y = yb - m(0.6); y > yt + m(0.3); y -= m(0.6)) { g.moveTo(x0, y); g.lineTo(x1, y); } g.stroke();
    path(); g.strokeStyle = "rgba(50,35,35,0.6)"; g.lineWidth = 3; g.stroke();
    g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(x0 + 6, yt + m(0.5), m(0.25), yb - yt - m(0.8));
  };
  win(0.45, gf * 0.72, 1.4, true);
  const fh = (hm - gf - 1.3) / floors;
  for (let f = 0; f < floors; f++) {
    win(gf + 0.4 + f * fh, fh * 0.7, 1.35, f === 0);
    g.fillStyle = trim; g.fillRect(W / 2 - m(1.0), H - m(gf + 0.4 + f * fh) , m(2.0), m(0.18)); // sill
  }
  // cornice + balustrade
  g.fillStyle = trim; g.fillRect(0, m(0.7), W, m(0.3));
  g.fillStyle = "rgba(60,40,30,0.3)"; g.fillRect(0, m(1.0), W, 3);
  for (let x = m(0.25); x < W; x += m(0.5)) { g.fillStyle = trim; g.beginPath(); g.ellipse(x, m(0.38), m(0.12), m(0.28), 0, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = trim; g.fillRect(0, 0, W, m(0.12));
  g.fillStyle = trim; g.fillRect(0, H - m(gf), W, m(0.22));
});
const palaceMat = (key: string, hm: number, wall: string, trim: string, glass: string, floors: number) =>
  lam(key, () => ({ map: palaceBay(key, hm, wall, trim, glass, floors) }));

/** Paris town house front: rusticated shop floor with arched shop fronts, tall shuttered windows, an iron balcony */
const parisFront = (key: string, wm: number, hm: number, wall: string, shutter: string) => {
  const PX = Math.min(64, 2048 / Math.max(wm, hm)), W = Math.round(wm * PX), H = Math.round(hm * PX), m = (v: number) => v * PX;
  const t = ctex(key, W, H, (g, r) => {
    g.fillStyle = wall; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 12; i++) blot(g, r() * W, r() * H, m(0.8 + r() * 1.6), 1.4, r() < 0.5 ? "255,250,232" : "140,110,80", 0.14);
    for (let y = 0; y < 3.6; y += 0.45) { g.fillStyle = "rgba(100,80,60,0.25)"; g.fillRect(0, H - m(y), W, Math.max(2, m(0.035))); }
    const n = Math.max(2, Math.round(wm / 2.4));
    for (let i = 0; i < n; i++) { // shop arches
      const cx = ((i + 0.5) / n) * wm, x0 = m(cx - 0.8), x1 = m(cx + 0.8), yb = H, yt = H - m(3.0);
      g.beginPath(); g.moveTo(x0, yb); g.lineTo(x0, yt + m(0.8)); g.arc(m(cx), yt + m(0.8), m(0.8), Math.PI, 0); g.lineTo(x1, yb); g.closePath();
      g.fillStyle = i % 2 ? "#5a3a26" : "#3d4a6a"; g.fill(); g.strokeStyle = "rgba(50,35,30,0.6)"; g.lineWidth = Math.max(2, m(0.04)); g.stroke();
      g.strokeStyle = "rgba(230,220,200,0.5)"; g.lineWidth = Math.max(2, m(0.03));
      g.beginPath(); g.moveTo(m(cx), yb); g.lineTo(m(cx), yt + m(0.4)); g.moveTo(x0, H - m(1.4)); g.lineTo(x1, H - m(1.4)); g.stroke();
    }
    g.fillStyle = "rgba(240,232,214,0.9)"; g.fillRect(0, H - m(3.75), W, m(0.25)); // string course
    for (let f = 0; f < Math.floor((hm - 4.2) / 3.0); f++) for (let i = 0; i < n; i++) {
      const cx = ((i + 0.5) / n) * wm, y0 = 4.4 + f * 3.0, x0 = m(cx - 0.55), yb = H - m(y0), yt = H - m(y0 + 2.1);
      g.fillStyle = shutter; g.fillRect(x0 - m(0.55), yt, m(0.5), yb - yt); g.fillRect(x0 + m(1.15), yt, m(0.5), yb - yt);
      g.strokeStyle = "rgba(40,30,30,0.35)"; g.lineWidth = Math.max(1.5, m(0.025));
      for (let y = yt + m(0.15); y < yb; y += m(0.18)) { g.beginPath(); g.moveTo(x0 - m(0.5), y); g.lineTo(x0 - m(0.1), y); g.moveTo(x0 + m(1.2), y); g.lineTo(x0 + m(1.6), y); g.stroke(); }
      g.fillStyle = "#3d4470"; g.fillRect(x0, yt, m(1.1), yb - yt);
      g.strokeStyle = "rgba(245,240,230,0.85)"; g.lineWidth = Math.max(2, m(0.05));
      g.strokeRect(x0, yt, m(1.1), yb - yt); g.beginPath(); g.moveTo(x0 + m(0.55), yt); g.lineTo(x0 + m(0.55), yb); g.moveTo(x0, yt + m(0.7)); g.lineTo(x0 + m(1.1), yt + m(0.7)); g.moveTo(x0, yt + m(1.4)); g.lineTo(x0 + m(1.1), yt + m(1.4)); g.stroke();
      g.fillStyle = "rgba(240,232,214,0.95)"; g.fillRect(x0 - m(0.15), yb, m(1.4), m(0.14)); g.fillRect(x0 - m(0.1), yt - m(0.22), m(1.3), m(0.16));
      if (f === 0) { // wrought-iron balcony rail
        g.strokeStyle = "#2a2a30"; g.lineWidth = Math.max(2, m(0.04));
        g.beginPath(); g.moveTo(x0 - m(0.2), yb - m(0.9)); g.lineTo(x0 + m(1.3), yb - m(0.9)); g.stroke();
        for (let x = x0 - m(0.15); x < x0 + m(1.3); x += m(0.15)) { g.beginPath(); g.moveTo(x, yb); g.lineTo(x, yb - m(0.9)); g.stroke(); }
      }
    }
    g.fillStyle = "rgba(60,40,30,0.25)"; g.fillRect(0, 0, W, m(0.12));
    g.fillStyle = "rgba(240,232,214,0.95)"; g.fillRect(0, m(0.12), W, m(0.25));
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
};
const slate = () => lam("slate", () => ({ color: "#6a7484" }));
const dormer = () => lam("dormer", () => ({ color: "#efe6d2" }));
/** a row of Paris houses along z0 (front faces -z), mansard roofs with dormers and chimneys */
const parisRow = (b: Batch, z0: number, x0: number, x1: number, hs: number[], depth: number, painted: boolean, seed: number) => {
  const r = rng(seed), walls = ["#ece0c4", "#e4d4b2", "#efe5cf", "#dccaa6", "#e8dcc0"], shutters = ["#6a7f96", "#5f7a5a", "#8a6a50", "#7a8aa0"];
  let x = x0, i = 0;
  while (x < x1) {
    const w = [8, 10, 7, 9, 11][i % 5], h = hs[i % hs.length], wall = walls[(i + seed) % 5], side = lam("pw" + wall, () => ({ color: wall }));
    box(b, side, x, 0, z0, x + w, h, z0 + depth);
    if (painted) {
      const key = `pf${seed}_${i}_${w}_${h}`;
      front(b, lam(key, () => ({ map: parisFront(key, w, h, wall, shutters[(i + seed) % 4]) })), x, x + w, 0, h, z0 - 0.02);
    }
    // mansard: steep slate slope front and back, flat top
    const mh = 2.6, inset = 1.1;
    b.add(quad(V(x + w, h, z0), V(x, h, z0), V(x, h + mh, z0 + inset), V(x + w, h + mh, z0 + inset)), slate());
    b.add(quad(V(x, h, z0 + depth), V(x + w, h, z0 + depth), V(x + w, h + mh, z0 + depth - inset), V(x, h + mh, z0 + depth - inset)), slate());
    b.add(quad(V(x, h + mh, z0 + inset), V(x, h + mh, z0 + depth - inset), V(x + w, h + mh, z0 + depth - inset), V(x + w, h + mh, z0 + inset)), slate());
    b.add(quad(V(x, h, z0), V(x, h, z0 + depth), V(x, h + mh, z0 + depth - inset), V(x, h + mh, z0 + inset)), slate());
    b.add(quad(V(x + w, h, z0 + depth), V(x + w, h, z0), V(x + w, h + mh, z0 + inset), V(x + w, h + mh, z0 + depth - inset)), slate());
    box(b, side, x + w - 0.04, h, z0 + 0.3, x + w + 0.04, h + mh + 0.2, z0 + depth - 0.3); // party wall
    for (let dx = 1.4; dx < w - 1; dx += 2.6) {
      box(b, dormer(), x + dx - 0.45, h + 0.5, z0 + 0.15, x + dx + 0.45, h + 1.8, z0 + 0.9);
      b.add(quad(V(x + dx + 0.3, h + 0.7, z0 + 0.13), V(x + dx - 0.3, h + 0.7, z0 + 0.13), V(x + dx - 0.3, h + 1.5, z0 + 0.13), V(x + dx + 0.3, h + 1.5, z0 + 0.13)), lam("pglass", () => ({ color: "#3d4470" })));
    }
    if (r() < 0.8) box(b, lam("chimP", () => ({ color: "#c8846a" })), x + w * 0.3, h + mh - 0.2, z0 + depth / 2 - 0.4, x + w * 0.3 + 1.2, h + mh + 1.3, z0 + depth / 2 + 0.4);
    x += w + 0.02; i++;
  }
};
const stall = (b: Batch, x: number, z: number, col: string) => {
  const wood = lam("stallWood", () => ({ color: "#a8724a" })), top = lam("stallTop", () => ({ color: "#d2a36c" })), stick = lam("stick", () => ({ color: "#6e4a2e" }));
  box(b, wood, x - 1.6, 0, z - 0.5, x + 1.6, 0.98, z + 0.5);
  box(b, top, x - 1.72, 0.98, z - 0.6, x + 1.72, 1.04, z + 0.6);
  for (const sx of [-1, 1]) {
    box(b, stick, x + sx * 1.78 - 0.05, 0, z - 1.05, x + sx * 1.78 + 0.05, 2.62, z - 0.95);
    box(b, stick, x + sx * 1.78 - 0.05, 0, z + 1.2, x + sx * 1.78 + 0.05, 3.12, z + 1.3);
  }
  const stripe = ctex("stripe" + col, 256, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f4ead0" : col; g.fillRect(i * 32, 0, 33, 64); } g.fillStyle = "rgba(60,30,20,0.10)"; g.fillRect(0, 56, 256, 8); });
  const cloth = lam("awn" + col, () => ({ map: stripe, side: THREE.DoubleSide }));
  b.add(quad(V(-1.95 + x, 2.6, z - 1.1), V(1.95 + x, 2.6, z - 1.1), V(1.95 + x, 3.12, z + 1.35), V(-1.95 + x, 3.12, z + 1.35), 1, 1), cloth);
  b.add(quad(V(-1.95 + x, 2.28, z - 1.12), V(1.95 + x, 2.28, z - 1.12), V(1.95 + x, 2.6, z - 1.1), V(-1.95 + x, 2.6, z - 1.1), 1, 0.25), cloth);
};
const hedge = () => lam("hedgeG", () => ({ color: "#4f9a3a" }));
const gravel = () => lam("gravelHD", () => ({ map: ctex("gravelHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#e2d4b4"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 3000; i++) { g.fillStyle = r() < 0.5 ? "rgba(150,130,100,0.3)" : "rgba(255,250,235,0.4)"; g.fillRect(r() * 1024, r() * 1024, 3 + r() * 4, 3 + r() * 4); }
}) }));
const cone = (b: Batch, x: number, z: number, h: number) => b.add(new THREE.ConeGeometry(h * 0.28, h, 18).translate(0, h / 2 + 0.3, 0), hedge(), at(x, 0, z));
const tub = (b: Batch, x: number, z: number) => box(b, lam("tubW", () => ({ color: "#f1ead8" })), x - 0.35, 0, z - 0.35, x + 0.35, 0.6, z + 0.35);

/** palace: long block, central projecting pavilion, flat roof with urns; front faces -z */
const palace = (b: Batch, pre: string, z0: number, half: number, h: number, wall: string, trim: string, glass: string, roof: string) => {
  const side = lam(pre + "side", () => ({ color: wall })), top = lam(pre + "roof", () => ({ color: roof }));
  const bay = palaceMat(pre + "bay", h, wall, trim, glass, 2), bayC = palaceMat(pre + "bayC", h + 3, wall, trim, glass, 2);
  box(b, side, -half, 0, z0, half, h, z0 + 14);
  front(b, bay, -half, half, 0, h, z0 - 0.02, (2 * half) / 4);
  box(b, top, -half, h, z0 + 1, half, h + 2.4, z0 + 13);
  // central pavilion
  box(b, side, -10, 0, z0 - 3, 10, h + 3, z0);
  front(b, bayC, -10, 10, 0, h + 3, z0 - 3.02, 5);
  const ped = new THREE.BufferGeometry().setFromPoints([V(-10.4, h + 3, z0 - 3.05), V(10.4, h + 3, z0 - 3.05), V(0, h + 6.5, z0 - 3.05)]);
  ped.computeVertexNormals();
  b.add(ped, lam(pre + "ped", () => ({ color: trim, side: THREE.DoubleSide })));
  box(b, top, -10, h + 3, z0 - 2.5, 10, h + 5.6, z0);
  for (let x = -half + 2; x <= half - 2; x += 4) b.add(new THREE.SphereGeometry(0.42, 12, 8), lam(pre + "urn", () => ({ color: trim })), at(x, h + 0.45, z0 + 0.2));
};

// ---------------- Vienna: palace garden ----------------
const buildVienna = (R: THREE.Group) => {
  const b = new Batch();
  ground(b, lam("lawnHD", () => ({ map: grassHD(), color: "#c4d0b0" })), 600, 0, 4);
  b.add(quad(V(-3, 0.01, 30), V(3, 0.01, 30), V(3, 0.01, -20), V(-3, 0.01, -20), 1.5, 12), gravel());
  b.add(quad(V(-40, 0.012, 27), V(40, 0.012, 27), V(40, 0.012, 22), V(-40, 0.012, 22), 20, 1.2), gravel());
  palace(b, "vie", 34, 52, 15, "#f2c84b", "#fbf4e2", "#5c7f6a", "#b8b0a0");
  // parterre: low hedges, cone topiaries, a round fountain
  for (const sx of [-1, 1]) {
    for (const [x0, x1, z0, z1] of [[4, 14, 6, 9], [4, 14, 12, 18], [16, 26, 6, 9], [16, 26, 12, 18]]) {
      box(b, hedge(), sx * x0, 0, z0, sx * x1, 0.55, z0 + 0.5); box(b, hedge(), sx * x0, 0, z1 - 0.5, sx * x1, 0.55, z1);
      box(b, hedge(), sx * x0, 0, z0, sx * x0 + 0.5 * sx, 0.55, z1);
      b.add(quad(V(sx * x0 + 0.5, 0.02, z1 - 0.6), V(sx * x1 - 0.5, 0.02, z1 - 0.6), V(sx * x1 - 0.5, 0.02, z0 + 0.6), V(sx * x0 + 0.5, 0.02, z0 + 0.6)), lam("flowers", () => ({ map: ctex("flowersHD", 512, 512, (g, r) => {
        g.fillStyle = "#5aa83c"; g.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 900; i++) { g.fillStyle = ["#e8508a", "#f2c230", "#ffffff", "#e2453c"][i % 4]; g.beginPath(); g.arc(r() * 512, r() * 512, 4 + r() * 4, 0, 7); g.fill(); }
      }) })));
    }
    for (const z of [5, 10, 19, 24]) cone(b, sx * 3.8, z, 2.6);
    for (const z of [8, 20]) tub(b, sx * 15.3, z);
  }
  const stoneW = lam("fountainS", () => ({ color: "#e8e2d4" })), water = lam("fountainW", () => ({ color: "#5fa8d0" }));
  b.add(new THREE.CylinderGeometry(3.4, 3.6, 0.7, 40).translate(0, 0.35, 0), stoneW, at(0, 0, 15));
  b.add(new THREE.CylinderGeometry(3.1, 3.1, 0.05, 40).translate(0, 0.66, 0), water, at(0, 0, 15));
  b.add(new THREE.CylinderGeometry(0.5, 0.7, 2.4, 16).translate(0, 1.2, 0), stoneW, at(0, 0, 15));
  b.add(new THREE.CylinderGeometry(1.4, 0.4, 0.4, 24).translate(0, 2.5, 0), stoneW, at(0, 0, 15));
  for (const [n, x, z, h] of [["tree_oak", -33, 14, 11], ["tree_fat", 34, 16, 12], ["tree_oak", -46, 24, 13], ["tree_fat", 47, 22, 12], ["tree_oak", -28, -6, 10],
    ["tree_fat", 30, -8, 11], ["tree_oak", -60, 6, 12], ["tree_fat", 62, 4, 12]] as const) prop(b, {}, n, x, 0, z, h, x);
  ([[-300, 300, 190, 40, 120], [140, 380, 240, 50, 140], [420, 170, 170, 40, 130], [-430, -120, 190, 40, 150]] as const)
    .forEach(([x, z, sx, sy, sz], i) => b.add(hemi, lam("hill" + (i % 2), () => ({ color: i % 2 ? "#6aa24e" : "#78b257" })), new THREE.Matrix4().compose(V(x, -2, z), new THREE.Quaternion(), V(sx, sy, sz))));
  b.build(R);
};

// ---------------- the village: wheat field, cottages, Rousseau's table ----------------
export const DESK: [number, number, number] = [-30, 0, 3.4];
const buildVillage = (R: THREE.Group) => {
  const b = new Batch();
  ground(b, lam("lawnHD", () => ({ map: grassHD(), color: "#c4d0b0" })), 600, 0, 4);
  const field = lam("fieldHD", () => ({ map: ctex("fieldHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#d9b04a"; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 70; i++) blot(g, r() * 1024, r() * 1024, 60 + r() * 120, 2, r() < 0.5 ? "250,220,120" : "170,120,40", 0.18);
    g.strokeStyle = "rgba(150,110,40,0.35)"; g.lineWidth = 3;
    for (let y = 8; y < 1024; y += 22) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + 4 * Math.sin(x * 0.03 + y)); g.stroke(); }
  }) }));
  b.add(quad(V(-14, 0.015, 70), V(80, 0.015, 70), V(80, 0.015, -6), V(-14, 0.015, -6), 12, 10), field);
  // cottages and trees around the field; Rousseau's cottage by his table
  house(b, -30, 11, Math.PI, 9, 7, 6.2, 1, 0); house(b, -42, 13, Math.PI, 8, 7, 5.6, 3, 0); house(b, -19, 16, Math.PI, 8, 7, 6, 5, 0);
  house(b, 6, 52, Math.PI, 9, 7, 6.2, 0, 0); house(b, 20, 56, Math.PI, 8, 7, 5.8, 2, 0); house(b, -6, 58, Math.PI, 8, 7, 6.4, 4, 0);
  for (const [n, x, z, h] of [["tree_oak", -24.5, 7, 7.5], ["tree_fat", -36.5, 8, 8], ["tree_oak", -50, 18, 10], ["tree_fat", 30, 50, 11], ["tree_oak", -16, 46, 10],
    ["tree_fat", 44, 40, 10], ["tree_oak", -26, -12, 9], ["tree_oak", 60, 20, 11], ["tree_fat", -12, 26, 9]] as const) prop(b, {}, n, x, 0, z, h, x);
  // Rousseau's writing table and stool
  const wood = lam("deskW", () => ({ color: "#8a5a34" })), top = lam("deskT", () => ({ color: "#a8724a" }));
  const [dx, , dz] = DESK;
  box(b, top, dx - 0.9, 0.7, dz - 0.4, dx + 0.9, 0.76, dz + 0.4);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(b, wood, dx + sx * 0.8 - 0.04, 0, dz + sz * 0.32 - 0.04, dx + sx * 0.8 + 0.04, 0.7, dz + sz * 0.32 + 0.04);
  box(b, wood, dx - 0.88, 0.3, dz - 0.42, dx + 0.88, 0.7, dz - 0.38); // front apron hides his legs
  b.add(new THREE.CylinderGeometry(0.06, 0.07, 0.16, 12).translate(0, 0.84, 0), lam("inkpot", () => ({ color: "#2a2a34" })), at(dx + 0.55, 0, dz - 0.05));
  ([[-300, 300, 190, 46, 120], [140, 380, 240, 56, 140], [420, 170, 170, 44, 130], [-430, -120, 190, 40, 150], [310, -320, 210, 48, 130]] as const)
    .forEach(([x, z, sx, sy, sz], i) => b.add(hemi, lam("hill" + (i % 2), () => ({ color: i % 2 ? "#6aa24e" : "#78b257" })), new THREE.Matrix4().compose(V(x, -2, z), new THREE.Quaternion(), V(sx, sy, sz))));
  b.build(R);
};

// ---------------- Paris: the street, the bakery, the family's table, the poster wall ----------------
const buildParis = (R: THREE.Group) => {
  const b = new Batch();
  ground(b, lam("cobbleHD", () => ({ map: cobbleHD() })), 600, 0, 8);
  parisRow(b, 11, -70, 70, [11, 13, 10, 12.5, 14], 10, true, 1);
  parisRow(b, 28, -90, 90, [15, 17, 14, 18], 12, false, 2);
  parisRow(b, -26, -90, 90, [12, 14, 13], 10, false, 3);
  stall(b, BAKERY_X, 7.5, "#3f6fb5");
  stall(b, BAKERY_X - 9, 7.5, "#b8443a");
  stall(b, BAKERY_X + 22, 7.5, "#4f8a5a");
  // the family's table
  const wood = lam("deskW", () => ({ color: "#8a5a34" })), top = lam("tableT", () => ({ color: "#9c6a40" }));
  box(b, top, TABLE_X - 1.4, 0.74, 5.4, TABLE_X + 1.4, 0.8, 6.2);
  box(b, wood, TABLE_X - 1.38, 0.32, 5.38, TABLE_X + 1.38, 0.74, 5.44);
  for (const sx of [-1, 1]) box(b, wood, TABLE_X + sx * 1.25 - 0.05, 0, 5.5, TABLE_X + sx * 1.25 + 0.05, 0.74, 5.6);
  // Notre-Dame's towers far behind the rooftops
  const nd = lam("ndStone", () => ({ color: "#d8ccb4" }));
  for (const x of [-30, -18]) box(b, nd, x - 4, 0, 120, x + 4, 66, 128);
  box(b, nd, -26, 0, 118, -22, 44, 128);
  b.build(R);
};

// ---------------- the Bastille ----------------
const buildBastille = (R: THREE.Group) => {
  const b = new Batch();
  ground(b, lam("paveB", () => ({ map: cobbleHD(), color: "#d8ccb8" })), 600, 0, 8);
  const st = lam("bastStone", () => ({ map: stoneHD("bastHD", ["#8e8a84", "#85817c", "#96928a", "#7c7872"], "#5e5a56") }));
  const stTop = lam("bastTop", () => ({ color: "#7a7672" }));
  const Z0 = GATE[2] + 0.6, H = 22;
  box(b, st, -24, 0, Z0, 24, H, Z0 + 26, 6);
  for (const [x, z] of [[-24, Z0], [-8, Z0], [8, Z0], [24, Z0], [-24, Z0 + 26], [-8, Z0 + 26], [8, Z0 + 26], [24, Z0 + 26]]) {
    const g = new THREE.CylinderGeometry(4.6, 4.9, H + 2, 28);
    g.attributes.uv.array.forEach((_, i, a) => { (a as Float32Array)[i] *= i % 2 ? (H + 2) / 6 : 5; });
    b.add(g.translate(0, (H + 2) / 2, 0), st, at(x, 0, z));
    for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; box(b, stTop, x + Math.cos(a) * 4.5 - 0.5, H + 2, z + Math.sin(a) * 4.5 - 0.5, x + Math.cos(a) * 4.5 + 0.5, H + 3.1, z + Math.sin(a) * 4.5 + 0.5); }
  }
  for (let x = -20; x <= 20; x += 2) if (Math.abs(Math.abs(x) - 8) > 4) box(b, stTop, x - 0.5, H, Z0 - 0.5, x + 0.5, H + 1.1, Z0 + 0.5);
  // the gate and a lowered drawbridge
  const dark = lam("gateDark", () => ({ color: "#2a2422" }));
  front(b, dark, -2.4, 2.4, 0, 5.2, Z0 - 0.04);
  box(b, lam("bridgeW", () => ({ color: "#7a5236" })), -2.6, 0, Z0 - 7, 2.6, 0.22, Z0 - 0.05);
  for (const sx of [-1, 1]) b.add(new THREE.CylinderGeometry(0.06, 0.06, 7.6, 6), lam("chainB", () => ({ color: "#3a3a40" })), new THREE.Matrix4().makeRotationX(-0.72).setPosition(sx * 2.5, 2.9, Z0 - 2.9));
  // a few narrow windows
  for (const x of [-16, -12, 12, 16]) for (const y of [8, 14]) front(b, dark, x - 0.3, x + 0.3, y, y + 1.4, Z0 - 0.04);
  // Paris all around
  parisRow(b, -40, -90, 90, [12, 14, 13], 10, false, 4);
  for (const sx of [-1, 1]) parisRow(b, 14, sx > 0 ? 40 : -100, sx > 0 ? 100 : -40, [12, 14, 13, 15], 10, false, 5 + sx);
  parisRow(b, 70, -90, 90, [15, 17, 14, 18], 12, false, 7);
  b.build(R);
};

// ---------------- Versailles ----------------
const buildVersailles = (R: THREE.Group) => {
  const b = new Batch();
  ground(b, gravel(), 600, 0, 6);
  palace(b, "ver", 40, 62, 14, "#efe2c6", "#fbf6ea", "#3d4a6a", "#5a6474");
  // the two wings of the royal court
  const side = lam("verside", () => ({ color: "#efe2c6" })), top = lam("verroof", () => ({ color: "#5a6474" }));
  for (const sx of [-1, 1]) {
    const x0 = sx * 18, x1 = sx * 30;
    box(b, side, Math.min(x0, x1), 0, 20, Math.max(x0, x1), 13, 40);
    box(b, top, Math.min(x0, x1) + 0.6, 13, 20.6, Math.max(x0, x1) - 0.6, 15.2, 39.4);
    const m = palaceMat("verbay", 14, "#efe2c6", "#fbf6ea", "#3d4a6a", 2);
    // inner wing faces look across the court
    const xi = sx > 0 ? x0 : x0;
    b.add(quad(V(xi, 0, sx > 0 ? 20 : 40), V(xi, 0, sx > 0 ? 40 : 20), V(xi, 13, sx > 0 ? 40 : 20), V(xi, 13, sx > 0 ? 20 : 40), 5, 1), m);
    front(b, m, Math.min(x0, x1), Math.max(x0, x1), 0, 13, 19.98, 3);
  }
  // the gilded gate
  const gold = lam("gateGold", () => ({ color: "#e8b830" })), iron = lam("gateIron", () => ({ color: "#2a2a34" }));
  for (let x = -17; x <= 17.01; x += 0.36) {
    const centre = Math.abs(x) < 3, h = centre ? 4.2 - 0.06 * x * x : 3.4;
    box(b, iron, x - 0.04, 0, 13.96, x + 0.04, h, 14.04);
    b.add(new THREE.ConeGeometry(0.09, 0.32, 8), gold, at(x, h + 0.15, 14));
  }
  for (const y of [0.4, 2.9]) box(b, iron, -17.1, y, 13.94, 17.1, y + 0.1, 14.06);
  box(b, gold, -17.1, 3.25, 13.93, 17.1, 3.35, 14.07);
  for (const x of [-17.6, -3.4, 3.4, 17.6]) {
    box(b, lam("pierS", () => ({ color: "#f4ead4" })), x - 0.5, 0, 13.5, x + 0.5, 4.6, 14.5);
    b.add(new THREE.SphereGeometry(0.42, 14, 10), gold, at(x, 5.0, 14));
  }
  for (const sx of [-1, 1]) cone(b, sx * 19, 8, 2.8);
  for (const [n, x, z, h] of [["tree_oak", -46, 4, 11], ["tree_fat", 48, 6, 12], ["tree_oak", -60, 14, 12], ["tree_fat", 62, 12, 12]] as const) prop(b, {}, n, x, 0, z, h, x);
  b.build(R);
};

export type SetName = "vienna" | "village" | "paris" | "bastille" | "versailles";
export type Sets = Record<SetName, THREE.Group>;
/** minimum sun-shadow radius (m) per set: big sets keep far shadows in the shadow map (world.ts reads it) */
export const SHADOW_MIN: Record<string, number> = { bastille: 40, versailles: 40 };
export const buildSets = (root: THREE.Object3D): Sets => {
  const s: Sets = { vienna: new THREE.Group(), village: new THREE.Group(), paris: new THREE.Group(), bastille: new THREE.Group(), versailles: new THREE.Group() };
  buildVienna(s.vienna); buildVillage(s.village); buildParis(s.paris); buildBastille(s.bastille); buildVersailles(s.versailles);
  for (const g of Object.values(s)) { g.visible = false; root.add(g); }
  return s;
};
