// ENGINE: generic effect cards every story can use (sparkle, poof, steam, smoke, a red "no" cross). Story-specific
// drawings (icons, props, the story's own fx) live in the story's roles.ts. Same Pen API and ink rules as toon.ts.
import { Pen, P2, mul, rad, rnd } from "./toon";

export const GOLD_L = "#fff3b0";
const WHITE = "#ffffff";

export function star4(p: Pen, x: number, y: number, r: number, col = WHITE, ol = 0) {
  const pts: P2[] = [];
  for (let k = 0; k < 8; k++) { const a = rad(k * 45 - 90), rr = k % 2 ? r * 0.22 : r; pts.push([x + rr * Math.cos(a), y + rr * Math.sin(a)]); }
  p.poly(pts, col, ol);
}
/** twinkle on a 200 x 200 canvas; t 0..1 (grows then shrinks) */
export const fxSparkle = (p: Pen, t: number) => {
  const s = Math.sin(Math.PI * t);
  star4(p, 100, 100, 92 * s, GOLD_L, 0); star4(p, 100, 100, 50 * s, WHITE, 0);
};
/** red "no" cross over a 300 x 300 card */
export const fxCross = (p: Pen) => {
  p.line([[50, 50], [250, 250]], "#e2333c", 34); p.line([[250, 50], [50, 250]], "#e2333c", 34);
};
/** pop-in burst of a puff (white smoke ring), 300 x 300, t 0..1 */
export const fxPoof = (p: Pen, t: number) => {
  for (let i = 0; i < 8; i++) {
    const a = rad(i * 45 + 20), d = 40 + 90 * t, r = (44 - 10 * (i % 2)) * (1 - 0.75 * t);
    p.ell(150 + d * Math.cos(a), 150 + d * Math.sin(a), r, r * 0.9, "#fbfaf6", 6 * (1 - t) + 1);
  }
};
/** steam puff over an angry head, 240 x 300, t 0..1 */
export const fxSteam = (p: Pen, t: number) => {
  for (let i = 0; i < 3; i++) {
    const u = (t + i / 3) % 1, y = 260 - 220 * u, r = 26 + 40 * u, x = 120 + 30 * Math.sin(u * 6 + i);
    p.ell(x, y, r, r * 0.85, mul("#f4f4f6", [1, 1, 1]), 6);
  }
};
/** smoke from a gun / fire, 400 x 400, t 0..1 */
export const fxSmoke = (p: Pen, t: number, seed = 1) => {
  for (let i = 0; i < 7; i++) {
    const a = rad(-90 + (rnd(seed, i) - 0.5) * 120), d = 40 + 130 * t * (0.6 + 0.4 * rnd(seed, i + 3)), r = 40 + 50 * t;
    p.ell(200 + d * Math.cos(a), 300 + d * Math.sin(a), r, r * 0.85, i % 2 ? "#d8d6d4" : "#bcb8b4", 7);
  }
};
