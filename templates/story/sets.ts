// STORY. The places of this short as static three.js groups (one visible per shot, chosen by ShotDef.place). This
// example has one set: a small town street with houses and trees. Engine builders: engine/build.ts (Batch, house,
// prop for the vegetation, boxGeo, quad, lam) and engine/paint.ts (painted HD textures). examples/cake/sets.ts has
// palaces, a Paris street row, a fortress, a wheat field and a gilded gate to borrow from. Not every story is a European
// town: build.ts also has flatHouse, hut, fence, windpump, waterTank, shed, hill; paint.ts has sand, dirt, dry grass, crops.
import * as THREE from "three";
import { Batch, boxGeo, quad, V, lam, house, prop } from "./engine/build";
import { grassHD, cobbleHD } from "./engine/paint";

const box = (b: Batch, mat: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tile = 0) =>
  b.add(boxGeo(V(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), V(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)), tile, false), mat);
const ground = (b: Batch, mat: THREE.Material, half: number, y: number, tile: number) =>
  b.add(quad(V(-half, y, half), V(half, y, half), V(half, y, -half), V(-half, y, -half), (2 * half) / tile, (2 * half) / tile), mat);
const hemi = new THREE.SphereGeometry(1, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2);

// ---------------- the town street ----------------
const buildTown = (R: THREE.Group) => {
  const b = new Batch();
  ground(b, lam("lawnHD", () => ({ map: grassHD(), color: "#c4d0b0" })), 600, 0, 4);
  b.add(quad(V(-40, 0.01, 9), V(40, 0.01, 9), V(40, 0.01, -2), V(-40, 0.01, -2), 10, 1.4), lam("cobbleHD", () => ({ map: cobbleHD() })));
  // a row of houses behind the street (front faces the camera at -z), and one across it
  house(b, -9, 14, Math.PI, 8, 7, 7, 0); house(b, 0, 14, Math.PI, 9, 7, 8.4, 1); house(b, 9.5, 14, Math.PI, 8, 7, 9.8, 2);
  house(b, 19, 14, Math.PI, 8, 7, 7, 3); house(b, -18, 14, Math.PI, 8, 7, 8.4, 4);
  // a bench by the street
  const wood = lam("benchW", () => ({ color: "#a8724a" }));
  box(b, wood, -2.6, 0.42, 5.6, -1.0, 0.48, 6.0);
  for (const x of [-2.5, -1.1]) box(b, wood, x - 0.04, 0, 5.65, x + 0.04, 0.42, 5.95);
  for (const [n, x, z, h] of [["tree_oak", -4.5, 9, 7.5], ["tree_fat", 5, 9.5, 8], ["tree_oak", -24, 20, 10], ["tree_fat", 26, 22, 11]] as const)
    prop(b, {}, n, x, 0, z, h, x);
  ([[-300, 300, 190, 40, 120], [140, 380, 240, 50, 140], [420, 170, 170, 40, 130]] as const)
    .forEach(([x, z, sx, sy, sz], i) => b.add(hemi, lam("hill" + (i % 2), () => ({ color: i % 2 ? "#6aa24e" : "#78b257" })), new THREE.Matrix4().compose(V(x, -2, z), new THREE.Quaternion(), V(sx, sy, sz))));
  b.build(R);
};

export type SetName = "town";
export type Sets = Record<SetName, THREE.Group>;
/** minimum sun-shadow radius (m) per set: big sets keep far shadows in the shadow map (world.ts reads it) */
export const SHADOW_MIN: Record<string, number> = {};
/** big structures the story is about (a tower, a palace, a ship): framing.mjs checks that the fog never swallows the
 *  ground under them (HAZE). base = where it meets the ground; keep it within ~40 % of the light's fog range (day
 *  ~135 m) from every camera that shows it, and never give scenery `fog: false`. Empty when the story has none. */
export const LANDMARKS: { name: string; place: SetName; base: [number, number, number]; at?: (shotId: number, t: number) => [number, number, number] }[] = [];
// A big piece that moves (a car, a ship) and that a shot's `subjects` names: give it `at`, the point the camera must see
// at (shot, t), so the gate checks it is in frame.
export const buildSets = (root: THREE.Object3D): Sets => {
  const s: Sets = { town: new THREE.Group() };
  buildTown(s.town);
  for (const g of Object.values(s)) { g.visible = false; root.add(g); }
  return s;
};
