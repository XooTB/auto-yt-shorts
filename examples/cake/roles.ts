// STORY. Cast and props of "Let Them Eat Brioche": outfits (the girl / queen, the king, the dauphin, Rousseau, Parisians,
// market women, prisoners) and the 2D effect / prop drawings (wheat, hail, bubbles, cake, brioche, coin towers,
// barrels, the wanted poster, the carriage). Same Pen API and ink rules as toon.ts.
import { Pen, Outfit, P2, INK, mul, shade, blobPts, ellPts, rrect, rad, rnd, thickAngle, bodyFront, Expr } from "./engine/toon";
import { GOLD_L } from "./engine/fxcards";

export const GOLD = "#f6c531", GOLD_D = "#d99a1c";
const WHITE = "#ffffff";

// ---------------- outfits ----------------
const PALE = "#ffe6d2";
export const GIRL: Outfit = { jacket: "#a9d2f0", dress: "#a9d2f0", pants: "#f4efe6", boots: "#f4f1ea", hat: "curls", hair: "#f2cf6e", jewel: "#e86e98",
  skin: PALE, build: "kid", trim: WHITE };
export const QUEEN: Outfit = { jacket: "#f2b6c8", dress: "#f4a9c0", pants: "#f4efe6", boots: "#f4f1ea", hat: "pouf", hair: "#f1eee8", jewel: "#7fb6e6",
  skin: PALE, trim: WHITE };
export const KING: Outfit = { jacket: "#2f4f9a", pants: "#f1ead8", boots: "#2a201a", hat: "wig", hair: "#eceae6", sash: "#4f9ae0", buttons: GOLD,
  skin: "#ffe0c8", build: "stout" };
export const DAUPHIN: Outfit = { jacket: "#3f6fb5", pants: "#f1ead8", boots: "#2a201a", hat: "hair", hair: "#f2cf6e", skin: PALE, build: "kid", buttons: GOLD };
export const baker = (o: Outfit): Outfit => ({ ...o, hat: "toque" });
export const ROUSSEAU: Outfit = { jacket: "#7a5a3a", pants: "#5a4632", boots: "#3a2a20", hat: "wig", hair: "#cfcac2", skin: "#f2c9a6", buttons: "#c9a36a" };
export const BAKER: Outfit = { jacket: "#f4efe2", pants: "#5a4a3a", boots: "#5a3b2a", hat: "toque", skin: "#f2c39a", moustache: "#3a2a20", build: "stout" };
export const WORKER: Outfit = { jacket: "#8a6a4a", pants: "#5a4a3a", boots: "#4a3426", hat: "cap", cap: "#b8443a", skin: "#e8b890" };
export const FARMER: Outfit = { jacket: "#c9a26a", pants: "#6a5a44", boots: "#4a3426", hat: "tricorne", cap: "#6a5236", skin: "#e2ad82", beard: "#6a4a30" };
const SKINS = ["#f5d0b0", "#ecc09a", "#f7dcc4", "#d9a67c", "#e8b890"];
const COATS = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7a5a3a", "#6a4a7a", "#a08a5a"];
const DRESSES = ["#c25a5a", "#5a8fc2", "#d9a441", "#7a9a5a", "#a46aa0", "#c98a5a", "#6a8a9a"];
/** people of Paris: men in tricornes, caps or bare heads, women in mob caps */
export const parisian = (v = 0): Outfit => {
  const skin = SKINS[v % 5];
  if (v % 3 === 1) return { jacket: shade(DRESSES[v % 7], 0.92), dress: DRESSES[v % 7], pants: "#3b3f52", boots: "#4a3426", hat: "bonnet", skin };
  const hat = ["tricorne", "cap", "hair", "tricorne", "cap"][v % 5];
  return { jacket: COATS[v % 8], pants: ["#5a4a3a", "#3b3f52", "#6a5a44"][v % 3], boots: "#3a2a20", skin, hat,
    cap: hat === "cap" ? ["#b8443a", "#5a4a3a", "#3f5f8a"][v % 3] : undefined, hair: ["#5a3b2a", "#2c211e", "#8a5a30"][v % 3],
    moustache: v % 4 === 2 ? "#3a2a20" : undefined, beard: v % 5 === 3 ? "#4a3426" : undefined };
};
/** the market women of October 1789 */
export const marketWoman = (v = 0): Outfit => ({ jacket: shade(DRESSES[(v + 2) % 7], 0.9), dress: DRESSES[(v + 2) % 7], pants: "#3b3f52", boots: "#4a3426",
  hat: v % 4 === 3 ? "cap" : "bonnet", cap: "#b8443a", skin: SKINS[(v + 1) % 5], build: v % 3 === 0 ? "stout" : "adult" });
export const prisoner = (v = 0): Outfit => ({ jacket: ["#8d8a86", "#7a7066", "#9a9286"][v % 3], pants: "#5e5a54", boots: "#3a3430", hat: "hair",
  hair: v % 2 ? "#d8d4cc" : "#bdb6aa", beard: v % 3 === 2 ? undefined : "#e2ded6", skin: ["#efd6c0", "#e6c8ae"][v % 2] });

// ---------------- little shapes ----------------
/** tumbling coin on a 200 x 200 canvas; spin in turns */
export const fxCoin = (p: Pen, spin: number) => {
  const c = Math.abs(Math.cos(spin * Math.PI * 2)), rx = 14 + 66 * c;
  p.ell(100, 100, rx, 80, GOLD_D, 10); p.ell(100 - 6 * (1 - c), 100, Math.max(6, rx - 10), 72, GOLD, 0);
  if (c > 0.5) p.arc(100, 100, rx * 0.6, 48, 200, 330, 9, GOLD_L);
};
/** row of loaves on a 520 x 170 canvas */
export const fxLoaves = (p: Pen) => {
  for (const [x, y, r] of [[110, 110, 0], [260, 104, 0], [410, 110, 0], [186, 62, 1], [336, 60, 1]] as const) {
    p.ell(x, y, 86, 38, r ? "#d9a25c" : "#cf9450", 9);
    for (const j of [-1, 0, 1]) p.stroke([[x + j * 34 - 8, y - 18], [x + j * 34 + 8, y + 8]], 6, "#8a5a2c");
  }
};
/** one long loaf on a 400 x 160 canvas */
export const fxLoaf = (p: Pen) => {
  p.ell(200, 92, 180, 56, "#cf9450", 11);
  p.arc(200, 70, 150, 30, 200, 340, 9, "#e8b878");
  for (const j of [-2, -1, 0, 1, 2]) p.stroke([[200 + j * 60 - 14, 64], [200 + j * 60 + 14, 104]], 8, "#8a5a2c");
};
/** a stack of n coins on a 220 x 1400 canvas, base at y = 1390 (each coin 26 units high) */
export const COIN_H = 26;
export const fxCoinStack = (p: Pen, n: number) => {
  for (let i = 0; i < n; i++) {
    const y = 1390 - i * COIN_H - 14, dx = 6 * Math.sin(i * 1.7);
    p.ell(110 + dx, y + 6, 92, 20, GOLD_D, 7);
    p.ell(110 + dx, y - 4, 92, 20, GOLD, 7);
    p.arc(110 + dx, y - 4, 60, 10, 200, 320, 5, GOLD_L);
  }
};

// ---------------- the field and the storm ----------------
const WHEAT = "#f2cc5c", WHEAT_D = "#c09434", STALK = "#d8b450";
/** clump of wheat on a 300 x 420 canvas (base y = 410); flat = beaten down by the hail */
export const fxWheat = (p: Pen, flat: number, seed: number) => {
  const n = 7; p.ol = 4;
  for (let i = 0; i < n; i++) {
    const x0 = 60 + (180 * i) / (n - 1) + 14 * (rnd(seed, i) - 0.5), lean = (rnd(seed, i + 9) - 0.5) * 0.35;
    const up = 330 + 50 * rnd(seed, i + 3), ang = lean + flat * (1.25 + 0.2 * rnd(seed, i + 5)) * (i % 2 ? 1 : 1);
    const tx = x0 + Math.sin(ang) * up, ty = 410 - Math.cos(ang) * up;
    const mx = x0 + Math.sin(ang * 0.5) * up * 0.55, my = 410 - Math.cos(ang * 0.5) * up * 0.55;
    p.line([[x0, 410], [mx, my], [tx, ty]], STALK, 9);
    // the ear: a chain of kernels along the stalk direction
    const dx = Math.sin(ang), dy = -Math.cos(ang);
    for (let k = 0; k < 5; k++) {
      const cx = tx + dx * (10 + k * 15), cy = ty + dy * (10 + k * 15);
      for (const s of [-1, 1]) p.ell(cx - dy * s * 9, cy + dx * s * 9, 9, 15, k % 2 ? WHEAT : mul(WHEAT, [0.95, 0.92, 0.85]), 3, 0, 360, (Math.atan2(dy, dx) * 180) / Math.PI + 90 + s * 20);
    }
    p.stroke([[tx + dx * 80, ty + dy * 80], [tx + dx * 110, ty + dy * 110]], 3, WHEAT_D);
  }
  p.ol = 12;
};
/** hailstone on a 64 x 64 canvas */
export const fxHail = (p: Pen) => { p.ell(32, 32, 22, 22, "#f4f8ff", 5); p.arc(26, 26, 9, 8, 190, 300, 4, WHITE); };
/** splash where a hailstone lands, 200 x 120, t 0..1 */
export const fxSplat = (p: Pen, t: number) => {
  for (let i = 0; i < 6; i++) { const a = rad(200 + i * 28), d = 20 + 70 * t; p.ell(100 + d * Math.cos(a), 90 + d * 0.5 * Math.sin(a), 9 * (1 - t) + 2, 9 * (1 - t) + 2, "#f4f8ff", 3); }
};

// ---------------- icons, bubbles ----------------
/** the "great princess": a crowned head in profile-free front view, on a 300 x 300 canvas */
const iconPrincess = (p: Pen, x: number, y: number, s: number) => {
  p.ell(x, y + 18 * s, 52 * s, 58 * s, "#ffe6d2", 7 * s);
  p.arc(x, y - 4 * s, 54 * s, 46 * s, 180, 360, 22 * s, "#f2cf6e");
  const top: P2[] = [];
  for (let i = 0; i <= 6; i++) top.push([x - 44 * s + (88 * s * i) / 6, y - 52 * s - (i % 2 ? 12 : 40) * s]);
  p.poly([[x - 44 * s, y - 46 * s], ...top, [x + 44 * s, y - 46 * s]], GOLD, 6 * s);
  p.dot(x - 18 * s, y + 18 * s, 6 * s); p.dot(x + 18 * s, y + 18 * s, 6 * s);
  p.arc(x, y + 34 * s, 16 * s, 12 * s, 200, 340, 5 * s);   // a haughty little frown
};
const iconQueen = (p: Pen, x: number, y: number, s: number) => {
  p.ell(x, y - 70 * s, 54 * s, 74 * s, "#f1eee8", 7 * s);
  p.ell(x, y + 22 * s, 46 * s, 52 * s, "#ffe6d2", 7 * s);
  p.ell(x + 22 * s, y - 128 * s, 10 * s, 26 * s, WHITE, 4 * s, 0, 360, 20);
  p.dot(x - 15 * s, y + 20 * s, 5.5 * s); p.dot(x + 15 * s, y + 20 * s, 5.5 * s);
  p.arc(x, y + 36 * s, 14 * s, 9 * s, 20, 160, 5 * s);
};
export const iconCake = (p: Pen, x: number, y: number, s: number) => {
  p.poly([[x - 90 * s, y + 60 * s], [x + 90 * s, y + 60 * s], [x + 90 * s, y], [x - 90 * s, y]], "#f4a6c0", 8 * s);
  p.poly([[x - 60 * s, y], [x + 60 * s, y], [x + 60 * s, y - 50 * s], [x - 60 * s, y - 50 * s]], "#fbe3ea", 8 * s);
  for (let i = 0; i < 7; i++) p.ell(x - 75 * s + i * 25 * s, y + 2 * s, 12 * s, 9 * s, WHITE, 0, 0, 180);
  for (let i = 0; i < 5; i++) p.ell(x - 48 * s + i * 24 * s, y - 48 * s, 12 * s, 9 * s, WHITE, 0, 0, 180);
  p.ell(x, y - 68 * s, 16 * s, 16 * s, "#e2333c", 6 * s);
  p.stroke([[x + 2 * s, y - 84 * s], [x + 14 * s, y - 104 * s]], 5 * s);
};
export const iconBrioche = (p: Pen, x: number, y: number, s: number) => {
  const base = blobPts(x, y + 20 * s, { a: 92 * s, b: 52 * s, nTop: 2.4, nBot: 2.8, egg: 0, asym: 0, rot: 0, noise: 0.02, seed: 3 });
  p.gradFill(base, "#e8a850", "#b8742c", rad(-120)); p.inkRing(base, 8 * s, thickAngle(rad(-120)));
  for (const dx of [-46, 0, 46]) p.arc(x + dx * s, y + 20 * s, 18 * s, 40 * s, 230, 310, 5 * s, "#a8642a");
  p.ell(x, y - 42 * s, 36 * s, 30 * s, "#eeb460", 8 * s);
  p.arc(x - 10 * s, y - 50 * s, 16 * s, 10 * s, 200, 300, 6 * s, "#fff0c4");
  p.arc(x - 30 * s, y + 4 * s, 30 * s, 14 * s, 200, 300, 6 * s, "#fff0c4");
};
export type Icon = "princess" | "queen" | "cake" | "brioche" | "dots" | "bread";
const drawIcon = (p: Pen, icon: Icon, x: number, y: number, s: number) => {
  if (icon === "princess") iconPrincess(p, x, y, s);
  else if (icon === "queen") iconQueen(p, x, y + 30 * s, s * 0.95);
  else if (icon === "cake") iconCake(p, x, y + 10 * s, s);
  else if (icon === "brioche") iconBrioche(p, x, y, s);
  else if (icon === "bread") fxLoafAt(p, x, y, s);
  else for (const dx of [-50, 0, 50]) p.dot(x + dx * s, y, 16 * s);
};
const fxLoafAt = (p: Pen, x: number, y: number, s: number) => {
  p.ell(x, y, 100 * s, 36 * s, "#cf9450", 8 * s);
  for (const j of [-1, 0, 1]) p.stroke([[x + j * 40 * s - 9 * s, y - 18 * s], [x + j * 40 * s + 9 * s, y + 12 * s]], 6 * s, "#8a5a2c");
};
/** thought bubble on a 420 x 420 canvas: cloud + two trailing puffs toward the bottom-left; scale k pops it in */
export const fxBubble = (p: Pen, icon: Icon, k = 1, speech = false) => {
  const cx = 230, cy = 175, s = k;
  const pts: P2[] = [];
  if (speech) pts.push(...ellPts(cx, cy, 170 * s, 140 * s, 0, 360, 0, 60));
  else for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2, r = 1 + 0.07 * Math.abs(Math.sin(a * 4.5));
    pts.push([cx + 168 * s * r * Math.cos(a), cy + 138 * s * r * Math.sin(a)]);
  }
  if (speech) p.poly([[cx - 90 * s, cy + 100 * s], [cx - 150 * s, cy + 220 * s], [cx - 20 * s, cy + 125 * s]], WHITE, 9);
  else { p.ell(cx - 150 * s, cy + 170 * s, 26 * s, 22 * s, WHITE, 8); p.ell(cx - 185 * s, cy + 215 * s, 15 * s, 13 * s, WHITE, 7); }
  p.poly(pts, WHITE, 10);
  if (speech) p.ell(cx - 60 * s, cy + 108 * s, 40 * s, 14 * s, WHITE, 0);
  drawIcon(p, icon, cx, cy, s * 0.95);
};
/** a big icon on its own (300 x 300) */
export const fxIcon = (p: Pen, icon: Icon) => drawIcon(p, icon, 150, 160, 1.15);
// ---------------- props ----------------
/** gunpowder barrel on a 220 x 280 canvas (base y = 272) */
export const fxBarrel = (p: Pen, seed = 1) => {
  const w = 96, top = 30, bot = 268;
  const body: P2[] = [];
  for (let i = 0; i <= 16; i++) { const v = i / 16, y = top + (bot - top) * v; body.push([110 + w * (0.86 + 0.14 * Math.sin(Math.PI * v)), y]); }
  for (let i = 16; i >= 0; i--) { const v = i / 16, y = top + (bot - top) * v; body.push([110 - w * (0.86 + 0.14 * Math.sin(Math.PI * v)), y]); }
  p.gradFill(body, "#a8703e", "#6e4426", rad(-120)); p.poly(body, null, 9);
  for (const dx of [-50, -18, 18, 50]) p.stroke([[110 + dx, top + 8], [110 + dx * 1.12, (top + bot) / 2], [110 + dx, bot - 8]], 3, "#5a361e");
  for (const y of [top + 34, bot - 34]) p.band([[110 - w * 0.98, y], [110 + w * 0.98, y]], "#5c5a5a", 14, 3);
  p.ell(110, top, w * 0.86, 20, "#c28a52", 8);
  if (seed % 3 === 0) { p.stroke([[110, top - 4], [124, top - 30]], 5); p.dot(126, top - 34, 6, "#f2a640"); } // fuse
};
/** writing desk paper (flat) 300 x 220 */
export const fxPaper = (p: Pen) => {
  p.poly([[20, 30], [280, 14], [290, 200], [30, 210]], "#f6efdc", 7);
  for (let i = 0; i < 6; i++) p.stroke([[50, 50 + i * 26], [250 - 30 * (i % 2), 44 + i * 26]], 4, "#8a7a6a");
};
/** a bare table set: one small loaf and four empty bowls (on the table top), 800 x 200 */
export const fxBareTable = (p: Pen) => {
  for (const x of [120, 300, 500, 680]) { p.ell(x, 140, 62, 22, "#d8c8a8", 6); p.ell(x, 132, 46, 12, "#a89878", 0); }
  p.ell(400, 88, 64, 26, "#cf9450", 7);
  for (const j of [-1, 0, 1]) p.stroke([[400 + j * 24 - 6, 74], [400 + j * 24 + 6, 98]], 4, "#8a5a2c");
};
/** pocket turned inside out, 140 x 140 */
export const fxPocket = (p: Pen) => { p.poly([[30, 20], [110, 20], [120, 90], [70, 128], [20, 90]], "#efe6d0", 7); p.stroke([[50, 60], [62, 76]], 4); };

/** the "wanted" style poster: parchment, a portrait (head and shoulders) and a speech bubble with a cake; 600 x 760 */
export const fxPoster = (p: Pen, who: Outfit, expr: Expr, seed: number) => {
  const g = p.g;
  const sheet: P2[] = [[18, 22], [584, 10], [592, 746], [10, 752]];
  p.poly(sheet, "#efe0bc", 10);
  p.clip(sheet, () => {
    for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(150,110,60,${0.06 + 0.05 * rnd(seed, i)})`; g.beginPath(); g.arc(600 * rnd(seed, i + 1), 760 * rnd(seed, i + 2), 40 + 60 * rnd(seed, i + 3), 0, 7); g.fill(); }
    p.poly([[70, 230], [530, 230], [530, 700], [70, 700]], "#d8c9a4", 7);
    p.clip([[70, 230], [530, 230], [530, 700], [70, 700]], () => {
      g.save(); g.translate(300 - 300 * 1.05, 210 - 30); g.scale(1.05, 1.05);
      bodyFront(new Pen(g), who, { mode: "stand", expr, seed });
      g.restore();
    });
    p.poly([[70, 230], [530, 230], [530, 700], [70, 700]], null, 7);
  });
  p.dot(300, 34, 13, "#7a7a7e"); // the pin
  // the "quote": a speech bubble with a cake, top right
  g.save(); g.translate(250, -10); g.scale(0.82, 0.62); fxBubble(new Pen(g), "cake", 0.9, true); g.restore();
};

/** an open royal carriage pulled by one horse, side view, facing screen right; 1800 x 900 (wheels on y = 880).
 *  phase 0..1 turns the wheels and walks the horse. The seats are behind the door panel, from x 380 to 980. */
export const CAR_W = 1800, CAR_H = 900;
export const fxCarriage = (p: Pen, phase: number) => {
  const two = Math.PI * 2;
  // horse (behind its shafts), simple and friendly
  const HC = "#f2ece2", HC_D = "#cfc6b8", hx = 1420, hy = 470;
  const leg = (x: number, ph: number, near: boolean) => {
    const c = (phase * 2 + ph) % 1, sw = 60 * Math.sin(two * c), lift = Math.max(0, Math.sin(two * c)) * 34;
    p.line([[x, hy + 60], [x + sw * 0.5, hy + 210], [x + sw, 876 - lift]], near ? HC : HC_D, 30);
    p.ell(x + sw + 6, 876 - lift, 22, 12, "#4a3a30", 6);
  };
  leg(1300, 0.5, false); leg(1540, 0.0, false);
  p.line([[1240, hy + 10], [1360, hy - 160], [1560, hy - 150]], "#c9a04a", 16, true); // reins arc
  const body = blobPts(hx, hy, { a: 190, b: 96, nTop: 2.2, nBot: 2.4, egg: 0.02, asym: 0, rot: 0, noise: 0.01, seed: 4 });
  p.gradFill(body, HC, HC_D, rad(-120)); p.inkRing(body, 10, thickAngle(rad(-120)));
  p.line([[1560, hy - 30], [1640, hy - 180]], HC, 92);
  const head = blobPts(1690, hy - 210, { a: 70, b: 48, nTop: 2.1, nBot: 2.3, egg: 0, asym: 0, rot: rad(28), noise: 0.01, seed: 7 });
  p.gradFill(head, HC, HC_D, rad(-120)); p.inkRing(head, 10, thickAngle(rad(-120)));
  p.ell(1648, hy - 268, 14, 28, HC, 7, 0, 360, -20);
  p.poly([[1590, hy - 250], [1570, hy - 120], [1608, hy - 110], [1640, hy - 240]], "#c9b48a", 6); // mane
  p.dot(1700, hy - 222, 8); p.dot(1746, hy - 186, 5);
  p.poly([[1236, hy - 10], [1170, hy + 100], [1186, hy + 108], [1252, hy + 6]], "#c9b48a", 6); // tail
  leg(1320, 0.0, true); leg(1560, 0.5, true);
  // shafts
  p.band([[860, 620], [1460, 520]], "#7a4b2a", 16, 4);
  // carriage body: gold-trimmed blue tub on springs
  const tub: P2[] = [[300, 470], [1000, 470], [1060, 560], [1010, 700], [360, 700], [270, 600]];
  p.gradFill(tub, "#2f4f9a", "#1e3366", rad(-120)); p.poly(tub, null, 11);
  p.clip(tub, () => { p.band([[260, 500], [1080, 500]], GOLD, 16, 4); p.band([[260, 660], [1080, 660]], GOLD, 12, 3); });
  p.ell(660, 585, 70, 52, GOLD, 7); p.ell(660, 585, 42, 30, "#2f4f9a", 5); // crest
  p.band([[300, 470], [240, 380]], GOLD, 10, 3); p.band([[1000, 470], [1050, 400]], GOLD, 10, 3);
  // wheels
  const wheel = (x: number, r: number) => {
    p.ell(x, 880 - r, r, r, null, 0);
    p.ell(x, 880 - r, r, r, "#c94a3a", 9); p.ell(x, 880 - r, r - 22, r - 22, null, 0);
    p.g.save(); p.clip(ellPts(x, 880 - r, r - 20, r - 20), () => {
      for (let k = 0; k < 6; k++) { const a = two * (k / 12 + phase * 1.4); p.stroke([[x - Math.cos(a) * r, 880 - r - Math.sin(a) * r], [x + Math.cos(a) * r, 880 - r + Math.sin(a) * r]], 10, "#c94a3a"); }
    }); p.g.restore();
    p.ell(x, 880 - r, r - 20, r - 20, null, 7);
    p.ell(x, 880 - r, 24, 24, GOLD, 7);
  };
  wheel(380, 170); wheel(950, 130);
};

// ---------------- the carriage riders' rim (front edge of the tub drawn over the riders) ----------------
/** the near rim of the carriage tub alone (to sit in front of the riders' cards), 1800 x 900 */
export const fxCarriageRim = (p: Pen) => {
  const rim: P2[] = [[300, 470], [1000, 470], [1060, 560], [1010, 700], [360, 700], [270, 600]];
  p.gradFill(rim, "#2f4f9a", "#1e3366", rad(-120)); p.poly(rim, null, 11);
  p.clip(rim, () => { p.band([[260, 500], [1080, 500]], GOLD, 16, 4); p.band([[260, 660], [1080, 660]], GOLD, 12, 3); });
  p.ell(660, 585, 70, 52, GOLD, 7); p.ell(660, 585, 42, 30, "#2f4f9a", 5);
};

export { INK, rrect };
