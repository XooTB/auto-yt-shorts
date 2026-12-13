// STORY. The places of "The Great Hanoi Rat Hunt" (Hanoi, 1902) as static three.js groups (one visible per shot):
// - street:    the Old Quarter (36 streets): narrow 2-3 storey tube houses, open shop fronts with plank shutters,
//              tiled roofs sloping to the street, packed-earth road, open gutters, vertical sign boards (no writing)
// - boulevard: the French Quarter: wide tree-lined avenue, ochre villas with green shutters, red-tile roofs, the police
//              station's arcade with the bounty counter, a garden wall for the poster, a sewer manhole in the road
// - bath:      a French villa's tiled water closet (the toilet itself is a card in scenes.ts)
// - sewer:     a brick sewer tunnel with a water channel and a rising pipe (the lens looks along it)
// - farm:      the countryside: rice paddies, earth dykes, thatched farmhouses, bamboo, a dirt road
// Every set is centred on the origin; the lens usually looks down +z.
import * as THREE from "three";
import { Batch, quad, tri, V, lam, house, prop, box, ground, flat, front, hill } from "./engine/build";
import { ctex, rep, brick, stoneHD } from "./engine/paint";

type G = CanvasRenderingContext2D;
const at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
const blot = (g: G, x: number, y: number, r: number, sx: number, rgb: string, a: number) => {
  g.save(); g.translate(x, y); g.scale(sx, 1);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore();
};

// ---------------- painted grounds ----------------
const earth = (key: string, base: string, rgbA: string, rgbB: string) => lam(key, () => ({ map: ctex(key, 1024, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 60; i++) blot(g, r() * 1024, r() * 1024, 40 + r() * 110, 1.8, r() < 0.5 ? rgbA : rgbB, 0.22);
  for (let i = 0; i < 1600; i++) { g.fillStyle = r() < 0.5 ? "rgba(90,60,40,0.28)" : "rgba(250,230,200,0.28)"; g.fillRect(r() * 1024, r() * 1024, 2 + r() * 4, 2 + r() * 3); }
}) }));
const road = () => earth("hnRoad", "#bfa47e", "220,195,150", "140,110,80");
const pave = () => lam("hnPave", () => ({ map: stoneHD("hnPaveHD", ["#c9bba4", "#bfb099", "#d2c5ae", "#b8aa92"], "#8f8270") }));
const paddy = () => lam("hnPaddy", () => ({ map: ctex("hnPaddy", 1024, 1024, (g, r) => {
  g.fillStyle = "#8fb44e"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 50; i++) blot(g, r() * 1024, r() * 1024, 60 + r() * 120, 2, r() < 0.5 ? "170,205,110" : "90,140,70", 0.25);
  for (let y = 6; y < 1024; y += 18) for (let x = (y / 18) % 2 ? 0 : 9; x < 1024; x += 18) {   // rows of rice clumps
    g.strokeStyle = r() < 0.5 ? "rgba(70,120,50,0.55)" : "rgba(200,230,140,0.45)"; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x - 3, y - 5); g.moveTo(x, y + 6); g.lineTo(x + 3, y - 6); g.stroke();
  }
}) }));
const water = () => lam("hnSewerWater", () => ({ map: ctex("hnSewerWater", 512, 512, (g, r) => {
  g.fillStyle = "#4f6a5a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) blot(g, r() * 512, r() * 512, 30 + r() * 60, 3, r() < 0.5 ? "120,150,120" : "40,55,45", 0.3);
  g.strokeStyle = "rgba(190,210,190,0.35)"; g.lineWidth = 3;
  for (let i = 0; i < 30; i++) { const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + r() * 40, y + (r() - 0.5) * 4); g.stroke(); }
}) }));
const brickM = (key: string, u = 1, v = 1) => lam(key, () => ({ map: rep(brick(), u, v) }));

// ---------------- Old Quarter tube house ----------------
/** facade of a tube house, w x h metres: open shop front with folded plank shutters below, shuttered windows above */
const tubeFace = (key: string, w: number, h: number, wall: string, wood: string, seed: number) => ctex(key, Math.round(72 * w), Math.round(72 * h), (g, r) => {
  const W = Math.round(72 * w), H = Math.round(72 * h), m = (v: number) => v * 72;
  g.fillStyle = wall; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 26 * w; i++) blot(g, r() * W, r() * H, m(0.3 + r() * 0.9), 1.4, r() < 0.5 ? "255,255,240" : "110,80,50", r() < 0.5 ? 0.08 : 0.07);
  g.fillStyle = "rgba(70,50,35,0.25)"; g.fillRect(0, H - m(0.5), W, m(0.5));                 // grimy footing
  for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(90,70,40,0.12)"; g.fillRect(r() * W, 0, m(0.05), m(1 + r() * 2)); } // rain streaks
  const ink = "rgba(40,25,25,0.9)";
  const sx0 = m(0.35), sx1 = W - m(0.35), sy0 = H - m(2.6), sy1 = H - m(0.15);
  g.fillStyle = "#3a2a22"; g.fillRect(sx0, sy0, sx1 - sx0, sy1 - sy0);
  g.fillStyle = "rgba(120,80,50,0.5)"; g.fillRect(sx0, sy1 - m(0.9), sx1 - sx0, m(0.9));   // counter / goods in the gloom
  for (let i = 0; i < 8; i++) { g.fillStyle = ["#b8644f", "#d9b56c", "#6a8a5a", "#c9c0ae"][Math.floor(r() * 4)]; g.fillRect(sx0 + r() * (sx1 - sx0 - m(0.3)), sy1 - m(0.9) - m(0.25 + r() * 0.3), m(0.22), m(0.25 + r() * 0.3)); }
  for (const s of [0, 1]) {
    const x0 = s ? sx1 - m(0.7) : sx0;
    g.fillStyle = wood; g.fillRect(x0, sy0, m(0.7), sy1 - sy0);
    g.strokeStyle = ink; g.lineWidth = 3;
    for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x0 + (k * m(0.7)) / 4, sy0); g.lineTo(x0 + (k * m(0.7)) / 4, sy1); g.stroke(); }
    g.strokeRect(x0, sy0, m(0.7), sy1 - sy0);
  }
  g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(sx0, sy0, sx1 - sx0, sy1 - sy0);
  const floors = Math.floor((h - 2.9) / 2.4);
  for (let fl = 0; fl <= floors; fl++) {
    const yb = H - m(3.3 + fl * 2.4), n = w > 4 ? 2 : seed % 2 ? 1 : 2;
    if (yb - m(1.25) < m(0.2)) break;
    for (let i = 0; i < n; i++) {
      const cx = ((i + 0.5) / n) * W, ww = m(n === 1 ? 1.5 : 0.8), wh = m(1.25);
      g.fillStyle = "#2e2420"; g.fillRect(cx - ww / 2, yb - wh, ww, wh);
      g.fillStyle = wood;
      g.fillRect(cx - ww / 2 - m(0.32), yb - wh, m(0.3), wh); g.fillRect(cx + ww / 2 + m(0.02), yb - wh, m(0.3), wh);
      g.strokeStyle = ink; g.lineWidth = 3;
      g.strokeRect(cx - ww / 2 - m(0.32), yb - wh, m(0.3), wh); g.strokeRect(cx + ww / 2 + m(0.02), yb - wh, m(0.3), wh);
      g.lineWidth = 4; g.strokeRect(cx - ww / 2, yb - wh, ww, wh);
      g.fillStyle = "rgba(255,250,235,0.5)"; g.fillRect(cx - ww / 2 - m(0.1), yb, ww + m(0.2), m(0.1));
    }
  }
});
const tileRoof = (col: string) => lam("hnTile" + col, () => ({ map: ctex("hnTile" + col, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 32) {                                     // rows of curved tiles running downhill
    g.fillStyle = "rgba(255,220,190,0.22)"; g.fillRect(x + 4, 0, 12, 512);
    g.fillStyle = "rgba(60,25,20,0.35)"; g.fillRect(x + 26, 0, 6, 512);
  }
  for (let y = 0; y < 512; y += 40) { g.fillStyle = "rgba(60,25,20,0.18)"; g.fillRect(0, y, 512, 4); }
  for (let i = 0; i < 40; i++) blot(g, r() * 512, r() * 512, 20 + r() * 60, 1, r() < 0.6 ? "70,60,50" : "255,240,220", 0.15);
}), side: THREE.DoubleSide }));
const WALLS = ["#d9b56c", "#e2cf98", "#c9bfa8", "#d8a878", "#bfc4a8", "#e0c08a"];
const WOOD = ["#7a4a30", "#5d4632", "#8a5a3a", "#4f5a4a"];
const ROOFS = ["#a8604a", "#8f5a48", "#9a6a52", "#7f5546"];
const SIGNS = ["#b8433a", "#2f3a3a", "#c49a3a", "#3a4a6a"];
/** a tube house on street side s (-1: x < 0, +1: x > 0); its facade faces the street centre at |x| = 4; z0..z1 along
 *  the street; h = wall height; 10 m deep and narrow */
const tube = (b: Batch, s: 1 | -1, z0: number, z1: number, h: number, i: number) => {
  const w = z1 - z0, xf = 4 * s, xb = xf + 10 * s, wall = WALLS[i % 6], wood = WOOD[i % 4];
  const key = `hnTube${i % 7}_${w.toFixed(1)}_${h.toFixed(1)}`;
  const face = lam(key, () => ({ map: tubeFace(key, w, h, wall, wood, i) }));
  const plain = lam("hnPlain" + wall, () => ({ color: wall }));
  if (s > 0) b.add(quad(V(xf, 0, z0), V(xf, 0, z1), V(xf, h, z1), V(xf, h, z0)), face);
  else b.add(quad(V(xf, 0, z1), V(xf, 0, z0), V(xf, h, z0), V(xf, h, z1)), face);
  box(b, plain, Math.min(xf, xb), 0, z0 + 0.02, Math.max(xf, xb), h, z0 + 0.04);              // party walls
  box(b, plain, Math.min(xf, xb), 0, z1 - 0.04, Math.max(xf, xb), h, z1 - 0.02);
  box(b, plain, Math.min(xf, xf + 3 * s), h, z1 - 0.18, Math.max(xf, xf + 3 * s), h + 1.3, z1 - 0.02); // fire wall step
  const rm = tileRoof(ROOFS[i % 4]), ex = xf - 0.6 * s, rx = xf + 3 * s, ry = h + 1.5;
  if (s > 0) b.add(quad(V(ex, h - 0.2, z1 + 0.1), V(ex, h - 0.2, z0 - 0.1), V(rx, ry, z0 - 0.1), V(rx, ry, z1 + 0.1), w / 2, 1.6), rm);
  else b.add(quad(V(ex, h - 0.2, z0 - 0.1), V(ex, h - 0.2, z1 + 0.1), V(rx, ry, z1 + 0.1), V(rx, ry, z0 - 0.1), w / 2, 1.6), rm);
  if (s > 0) b.add(quad(V(rx, ry, z0 - 0.1), V(rx, ry, z1 + 0.1), V(xb, ry - 1, z1 + 0.1), V(xb, ry - 1, z0 - 0.1)), rm);
  else b.add(quad(V(rx, ry, z1 + 0.1), V(rx, ry, z0 - 0.1), V(xb, ry - 1, z0 - 0.1), V(xb, ry - 1, z1 + 0.1)), rm);
  box(b, lam("hnRidge", () => ({ color: "#6a4a3c" })), Math.min(rx - 0.12, rx + 0.12), ry - 0.05, z0 - 0.1, rx + 0.12, ry + 0.14, z1 + 0.1);
  // a low tiled awning over the shop front
  const aw = tileRoof(ROOFS[(i + 1) % 4]), ay = 2.75;
  if (s > 0) b.add(quad(V(xf - 1.1 * s, ay - 0.35, z1), V(xf - 1.1 * s, ay - 0.35, z0), V(xf, ay, z0), V(xf, ay, z1), w / 2, 0.6), aw);
  else b.add(quad(V(xf - 1.1 * s, ay - 0.35, z0), V(xf - 1.1 * s, ay - 0.35, z1), V(xf, ay, z1), V(xf, ay, z0), w / 2, 0.6), aw);
  // a vertical sign board (blank: no writing in the picture) on every other house
  if (i % 2 === 0) {
    const sc = lam("hnSign" + SIGNS[i % 4], () => ({ color: SIGNS[i % 4] })), zc = z0 + 0.5;
    box(b, sc, xf - 0.62 * s, 0.4, zc - 0.25, xf - 0.5 * s, 2.5, zc + 0.25);
    box(b, lam("hnSignGold", () => ({ color: "#d9b456" })), xf - 0.64 * s, 0.5, zc - 0.16, xf - 0.6 * s, 2.4, zc + 0.16);
  }
  if (i % 3 === 1 && h > 6) {                                                                  // a balcony rail
    const wd = lam("hnBalc" + wood, () => ({ color: wood }));
    box(b, wd, xf - 0.7 * s, 3.3, z0 + 0.2, xf, 3.4, z1 - 0.2);
    box(b, wd, xf - 0.72 * s, 3.4, z0 + 0.2, xf - 0.62 * s, 4.25, z1 - 0.2);
  }
};
/** goods at the house fronts: baskets, jars, stools */
const clutter = (b: Batch, s: 1 | -1, z: number, k: number) => {
  const x = 3.4 * s;
  if (k % 3 === 0) b.add(new THREE.CylinderGeometry(0.32, 0.24, 0.32, 14).translate(0, 0.16, 0), lam("hnBasket", () => ({ color: "#c9a060" })), at(x, 0, z));
  if (k % 3 === 1) b.add(new THREE.SphereGeometry(0.3, 14, 10).scale(1, 1.2, 1).translate(0, 0.33, 0), lam("hnJar", () => ({ color: "#8a5a3a" })), at(x + 0.1 * s, 0, z));
  if (k % 3 === 2) box(b, lam("hnStool", () => ({ color: "#b5653f" })), x - 0.18, 0.25, z - 0.18, x + 0.18, 0.32, z + 0.18);
};

const buildStreet = (R: THREE.Group) => {
  const b = new Batch();
  ground(b, road(), 300, 0, 6);
  flat(b, pave(), -4, -40, -2.9, 140, 0.06, 0.4, 40); flat(b, pave(), 2.9, -40, 4, 140, 0.06, 0.4, 40);
  const kerb = lam("hnKerb", () => ({ color: "#a89a84" })), gut = lam("hnGutter", () => ({ color: "#5a5048" }));
  box(b, kerb, -2.95, 0, -40, -2.85, 0.07, 140); box(b, kerb, 2.85, 0, -40, 2.95, 0.07, 140);
  flat(b, gut, -2.85, -40, -2.6, 140, 0.012, 1, 1); flat(b, gut, 2.6, -40, 2.85, 140, 0.012, 1, 1);
  let i = 0;
  for (const s of [-1, 1] as const) {
    let z = -30 + (s > 0 ? 1.7 : 0);
    while (z < 130) {
      const w = 3.4 + ((i * 7) % 5) * 0.3, h = 5.2 + ((i * 5) % 4) * 0.9;
      tube(b, s, z, z + w, h, i); clutter(b, s, z + w / 2, i); z += w; i++;
    }
  }
  for (const [x, z, h] of [[0, 150, 12], [-7, 145, 10], [8, 148, 11]] as const) prop(b, {}, "tree_fat", x, 0, z, h, x);
  b.build(R);
};

// ---------------- French Quarter boulevard ----------------
const buildBoulevard = (R: THREE.Group) => {
  const b = new Batch();
  ground(b, lam("hnLawn", () => ({ color: "#9cb06a" })), 300, -0.01, 6);
  flat(b, earth("hnMacadam", "#c8b494", "225,210,180", "160,140,110"), -6, -60, 6, 200, 0.0, 3, 60);
  flat(b, pave(), -9, -60, -6, 200, 0.05, 1, 60); flat(b, pave(), 6, -60, 9, 200, 0.05, 1, 60);
  const kerb = lam("hnKerb", () => ({ color: "#a89a84" }));
  for (const x of [-6.05, 5.95]) box(b, kerb, x, 0, -60, x + 0.1, 0.08, 200);
  // villas set back behind the pavements (house() style 1 = ochre walls, green shutters, terracotta roof)
  for (const [z, k] of [[-40, 0], [-20, 1], [22, 2], [40, 3], [58, 4], [76, 5], [94, 6]]) house(b, -16, z, Math.PI / 2, 12, 10, 7 + (k % 3) * 1.4, k % 2 ? 1 : 4);
  for (const [z, k] of [[-40, 0], [-22, 1], [34, 2], [52, 3], [70, 4], [88, 5]]) house(b, 16, z, -Math.PI / 2, 12, 10, 7 + (k % 3) * 1.4, k % 2 ? 4 : 1);
  // garden wall on the left with pillars (the poster goes on it at x = -8.95, z = 4)
  const wallM = lam("hnGardenWall", () => ({ color: "#e6cf96" })), capM = lam("hnWallCap", () => ({ color: "#f1e3c0" }));
  box(b, wallM, -9.3, 0, -60, -9, 2.2, 200); box(b, capM, -9.4, 2.2, -60, -8.9, 2.35, 200);
  for (let z = -56; z < 200; z += 6) if (Math.abs(z - 4) > 2) box(b, capM, -9.45, 0, z - 0.3, -8.85, 2.6, z + 0.3);
  // the police station: a long ochre building with an arcade and the bounty counter under it
  house(b, 15, 8, -Math.PI / 2, 18, 10, 8.4, 1);
  const col = lam("hnColumn", () => ({ color: "#f1e3c0" }));
  for (let z = -0.5; z <= 16.6; z += 2.4) box(b, col, 9.55, 0, z - 0.22, 9.99, 3.6, z + 0.22);
  box(b, col, 9.4, 3.6, -0.9, 10, 4.0, 17);
  b.add(quad(V(9.3, 4.0, 17), V(9.3, 4.0, -0.9), V(10.05, 4.6, -0.9), V(10.05, 4.6, 17), 6, 1), tileRoof("#b8644f"));
  const arcFloor = lam("hnArcFloor", () => ({ map: stoneHD("hnArcFloorHD", ["#d9c9a8", "#cdbb98", "#e3d5b8", "#c4b290"], "#9a8a70") }));
  box(b, arcFloor, 6, 0, -1, 10.05, 0.12, 17, 2);
  // the counter: a wooden table on the arcade floor (clerk behind it at x ~ 8.9)
  const wood = lam("hnDesk", () => ({ color: "#8a5a3a" }));
  box(b, wood, 7.4, 0.9, 4.2, 8.4, 0.98, 6.0);
  for (const [x, z] of [[7.5, 4.3], [8.3, 4.3], [7.5, 5.9], [8.3, 5.9]]) box(b, wood, x - 0.04, 0.12, z - 0.04, x + 0.04, 0.9, z + 0.04);
  box(b, lam("hnDeskCloth", () => ({ color: "#3f5a7a" })), 7.38, 0.72, 4.18, 7.42, 0.92, 6.02);
  // tamarind trees along both pavements
  for (let z = -50; z < 190; z += 11) { prop(b, {}, "tree_oak", -7.4, 0, z + 3, 8.5 + (z % 3), z); prop(b, {}, "tree_oak", 7.2, 0, z + 8.5, 8 + (z % 2), z + 1); }
  // the sewer manhole in the road, a street gully at the left kerb
  b.add(new THREE.CircleGeometry(0.45, 28).rotateX(-Math.PI / 2), lam("hnManhole", () => ({ color: "#4a4448" })), at(1.2, 0.02, 10));
  b.add(new THREE.RingGeometry(0.45, 0.55, 28).rotateX(-Math.PI / 2), lam("hnManRim", () => ({ color: "#8a8288" })), at(1.2, 0.021, 10));
  box(b, lam("hnGully", () => ({ color: "#2e2a2c" })), -6.0, 0.0, 2.2, -5.4, 0.02, 3.0);
  for (let k = 0; k < 5; k++) box(b, lam("hnGrate", () => ({ color: "#6a6266" })), -6.0, 0.02, 2.25 + k * 0.17, -5.4, 0.05, 2.3 + k * 0.17);
  const iron = lam("hnIron", () => ({ color: "#3a3a40" }));
  for (const z of [-8, 26, 60]) { box(b, iron, -6.6, 0, z - 0.06, -6.48, 4.2, z + 0.06); box(b, lam("hnLamp", () => ({ color: "#f3e7b8" })), -6.75, 4.2, z - 0.15, -6.33, 4.6, z + 0.15); }
  b.build(R);
};

// ---------------- the villa's water closet ----------------
const tilesTex = (key: string, a: string, c: string, n: number) => ctex(key, 512, 512, (g) => {
  const s = 512 / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? a : c; g.fillRect(x * s, y * s, s, s); }
  g.strokeStyle = "rgba(90,80,80,0.35)"; g.lineWidth = 3;
  for (let k = 0; k <= n; k++) { g.beginPath(); g.moveTo(k * s, 0); g.lineTo(k * s, 512); g.moveTo(0, k * s); g.lineTo(512, k * s); g.stroke(); }
});
const buildBath = (R: THREE.Group) => {
  const b = new Batch();
  flat(b, lam("hnBathFloor", () => ({ map: tilesTex("hnBathFloor", "#e9e2d2", "#3a4a5a", 8) })), -1.7, -3, 1.7, 2.9, 0, 3, 5);
  const low = lam("hnBathTile", () => ({ map: tilesTex("hnBathTile", "#f3efe6", "#e6e0d2", 6) }));
  const up = lam("hnBathWall", () => ({ color: "#e8d8b4" })), trim = lam("hnBathTrim", () => ({ color: "#3a6a5a" }));
  front(b, up, -1.7, 1.7, 1.4, 3.4, 2.9); front(b, low, -1.7, 1.7, 0, 1.4, 2.9, 3);
  box(b, trim, -1.7, 1.4, 2.82, 1.7, 1.5, 2.9);
  // side walls as thin boxes (tiles below, plaster above, the trim band between)
  for (const s of [-1, 1]) {
    box(b, low, 1.7 * s, 0, -3, 1.78 * s, 1.4, 2.9, 2);
    box(b, trim, 1.62 * s, 1.4, -3, 1.78 * s, 1.5, 2.9);
    box(b, up, 1.7 * s, 1.5, -3, 1.78 * s, 3.4, 2.9);
  }
  // a small high window on the back wall and a towel rail
  front(b, lam("hnWinSky", () => ({ color: "#bfe0f4", emissive: "#6a8aa4" })), -1.25, -0.55, 2.2, 3.0, 2.88);
  box(b, lam("hnWinFrame", () => ({ color: "#f3efe6" })), -1.32, 2.12, 2.8, -0.48, 2.2, 2.9);
  box(b, lam("hnRail", () => ({ color: "#c9a24a" })), 0.75, 1.75, 2.8, 1.45, 1.79, 2.84);
  box(b, lam("hnTowel", () => ({ color: "#f2f0e8" })), 0.85, 1.25, 2.79, 1.35, 1.79, 2.82);
  b.build(R);
};

// ---------------- the sewer ----------------
const buildSewer = (R: THREE.Group) => {
  const b = new Batch();
  flat(b, water(), -0.6, -10, 0.6, 60, -0.18, 1, 12);
  const ledge = lam("hnLedge", () => ({ map: stoneHD("hnLedgeHD", ["#8a8478", "#7f796e", "#958f82", "#767066"], "#5a554c") }));
  const br = brickM("hnSewerBrick", 1, 1);
  for (const s of [-1, 1]) {
    box(b, ledge, 0.6 * s, -0.5, -10, 1.5 * s, 0, 60, 2);
    box(b, br, 1.5 * s, -0.5, -10, 1.75 * s, 2.0, 60, 2);
  }
  // the barrel vault: an open half-cylinder seen from inside
  const vault = new THREE.CylinderGeometry(1.75, 1.75, 70, 28, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
  b.add(vault, lam("hnVault", () => ({ map: rep(brick(), 6, 30), side: THREE.BackSide })), at(0, 2.0, 25));
  // a pipe rising from the right ledge into the vault (rats climb it) at x = 1.15, z = 4
  const pipe = lam("hnPipe", () => ({ color: "#6a5a4e" }));
  b.add(new THREE.CylinderGeometry(0.17, 0.17, 4.5, 16).translate(0, 2.25, 0), pipe, at(1.15, 0, 4));
  for (const y of [0.6, 1.6, 2.6]) b.add(new THREE.CylinderGeometry(0.21, 0.21, 0.08, 16).translate(0, y, 0), lam("hnPipeBand", () => ({ color: "#4a3e36" })), at(1.15, 0, 4));
  // the far round outfall glows at the end of the tunnel
  b.add(new THREE.CircleGeometry(1.4, 24).rotateY(Math.PI), lam("hnOutfall", () => ({ color: "#c8d8c0", emissive: "#a0b090" })), at(0, 1.2, 58));
  b.build(R);
};

// ---------------- the countryside: rice paddies and a farm ----------------
const thatchM = () => lam("hnThatch", () => ({ map: ctex("hnThatch", 512, 512, (g, r) => {
  g.fillStyle = "#c2a45e"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1800; i++) { g.strokeStyle = r() < 0.5 ? "rgba(120,90,40,0.4)" : "rgba(250,230,170,0.35)"; g.lineWidth = 3; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y + 18 + r() * 14); g.stroke(); }
}), side: THREE.DoubleSide }));
/** a Vietnamese farmhouse: low mud walls, a big thatched gable roof (ridge along x), front toward -z */
const farmhouse = (b: Batch, x: number, z: number, w: number, d: number) => {
  const wall = lam("hnMud", () => ({ color: "#b8956a" })), h = 2.1, rh = 2.2, o = 0.7;
  box(b, wall, x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2);
  const dark = lam("hnDoorDark", () => ({ color: "#3a2a20" }));
  front(b, dark, x - 0.7, x + 0.7, 0, 1.8, z - d / 2 - 0.01);
  front(b, dark, x - w / 2 + 0.6, x - w / 2 + 1.4, 0.9, 1.6, z - d / 2 - 0.01);
  const t = thatchM();
  b.add(quad(V(x - w / 2 - o, h - 0.3, z - d / 2 - o), V(x + w / 2 + o, h - 0.3, z - d / 2 - o), V(x + w / 2 + o, h + rh, z), V(x - w / 2 - o, h + rh, z), w / 3, 1), t);
  b.add(quad(V(x + w / 2 + o, h - 0.3, z + d / 2 + o), V(x - w / 2 - o, h - 0.3, z + d / 2 + o), V(x - w / 2 - o, h + rh, z), V(x + w / 2 + o, h + rh, z), w / 3, 1), t);
  b.add(tri(V(x - w / 2, h, z + d / 2), V(x - w / 2, h, z - d / 2), V(x - w / 2, h + rh * 0.9, z)), wall);
  b.add(tri(V(x + w / 2, h, z - d / 2), V(x + w / 2, h, z + d / 2), V(x + w / 2, h + rh * 0.9, z)), wall);
  box(b, lam("hnRidge", () => ({ color: "#6a4a3c" })), x - w / 2 - o, h + rh - 0.06, z - 0.12, x + w / 2 + o, h + rh + 0.1, z + 0.12);
};
const bamboo = (b: Batch, x: number, z: number, n: number) => {
  const cane = lam("hnCane", () => ({ color: "#8aa85a" }));
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, rr = 0.3 + (i % 3) * 0.25, h = 6 + (i % 4) * 1.2, lean = ((i % 5) - 2) * 0.04;
    b.add(new THREE.CylinderGeometry(0.05, 0.07, h, 6).translate(0, h / 2, 0), cane, new THREE.Matrix4().makeRotationZ(lean).setPosition(x + Math.cos(a) * rr, 0, z + Math.sin(a) * rr));
  }
  prop(b, {}, "tree-high-round", x, 2.5, z, 6.5, x);
};
const buildFarm = (R: THREE.Group) => {
  const b = new Batch();
  ground(b, paddy(), 400, -0.05, 8);
  const dirt = earth("hnFarmRoad", "#b99a6c", "215,190,140", "140,110,75");
  box(b, lam("hnRoadSide", () => ({ color: "#a88a5e" })), -1.6, -0.3, -40, 1.6, 0.12, 220);
  flat(b, dirt, -1.6, -40, 1.6, 220, 0.121, 1, 40);
  const dyke = lam("hnDyke", () => ({ color: "#a88a5e" }));
  for (let z = -20; z < 200; z += 16) { box(b, dyke, -120, -0.3, z, -1.6, 0.18, z + 0.6); box(b, dyke, 1.6, -0.3, z + 6, 120, 0.18, z + 6.6); }
  // the rat-farm yard on the right with the farmhouse behind it (the cages are cards in scenes.ts)
  const yard = earth("hnYard", "#bca27a", "220,200,160", "150,120,85");
  box(b, lam("hnYardSide", () => ({ color: "#a88a5e" })), 1.6, -0.3, 6, 16, 0.1, 22);
  flat(b, yard, 1.6, 6, 16, 22, 0.101, 3, 3);
  farmhouse(b, 10, 19, 9, 5); farmhouse(b, -12, 40, 8, 5); farmhouse(b, 18, 60, 9, 5);
  for (const [x, z, n] of [[4, 25, 9], [16, 24, 8], [-6, 46, 10], [-20, 34, 7], [24, 56, 9], [2, 70, 8]] as const) bamboo(b, x, z, n);
  for (const [x, z, h] of [[-10, 60, 9], [30, 80, 10], [-30, 90, 11], [12, 95, 9]] as const) prop(b, {}, "tree_fat", x, 0, z, h, x);
  ([[-180, 320, 140, 60, 80], [90, 380, 180, 80, 90], [320, 300, 120, 55, 70]] as const).forEach(([x, z, sx, sy, sz], i) =>
    hill(b, lam("hnHill" + i, () => ({ color: ["#7fa66a", "#6f9a62", "#86ab72"][i] })), x, z, sx, sy, sz));
  b.build(R);
};

export type SetName = "street" | "boulevard" | "bath" | "sewer" | "farm";
export type Sets = Record<SetName, THREE.Group>;
/** minimum sun-shadow radius (m) per set: big sets keep far shadows in the shadow map (world.ts reads it) */
export const SHADOW_MIN: Record<string, number> = { street: 40, boulevard: 50, farm: 40 };
export const buildSets = (root: THREE.Object3D): Sets => {
  const s: Sets = { street: new THREE.Group(), boulevard: new THREE.Group(), bath: new THREE.Group(), sewer: new THREE.Group(), farm: new THREE.Group() };
  buildStreet(s.street); buildBoulevard(s.boulevard); buildBath(s.bath); buildSewer(s.sewer); buildFarm(s.farm);
  for (const g of Object.values(s)) { g.visible = false; root.add(g); }
  return s;
};
