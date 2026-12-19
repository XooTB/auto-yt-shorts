// ENGINE. Wheels that act like wheels, for any vehicle a story builds (car, truck, cart, bike, wagon, plane gear).
// Before this existed every short built its own wheels, and the flat-tire short (2026-12-19) shipped tyres whose
// tread sat on the non-rotating group, with spokes buried inside the rim: the car drove and the wheels never turned.
//
//   const w = wheel(0.42, 0.3, sx);            // radius, width (metres), side: +1 / -1 (which face shows the hub)
//   w.g.position.set(sx * 0.85, 0.42, 1.55); vehicleRoot.add(w.g);
//   poseWheel(w, { angle: rollAngle(distanceDriven, 0.42), flat: 0..1 });   // every frame, from the pose function
//
// Rules (the review's SLIDING check looks for them):
// - The angle is ALWAYS the distance the vehicle has travelled divided by the radius (rollAngle), computed from the
//   same pure (shot, t) function that places the vehicle: never time * speed (it keeps turning after the car stops,
//   or turns at the wrong rate while it speeds up). A wheel spinning in place (stuck in sand) adds its own spin.
// - The axle is the wheel's local x; a vehicle drives toward its local +z. A positive angle rolls it forward.
// - Everything that shows rotation (tread blocks, sidewall, spokes, the red valve mark) is in `spin`; `tyre` only
//   squashes (flat). The valve is one odd mark, so a fast spin never reads as still (no wagon-wheel freeze).
import * as THREE from "three";
import { Batch, V, lam } from "./build";
import { ctex } from "./paint";

export type WheelParts = { g: THREE.Group; tyre: THREE.Group; spin: THREE.Group; r: number; w: number; side: number };
export type WheelLook = {
  /** rim colour (default steel grey) */ rim?: string;
  /** chunky lugs standing off the tread (off-road, monster truck) */ lugs?: boolean;
  /** number of spokes (default 5) */ spokes?: number;
};

const M = (x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
const col = (key: string, c: string) => lam(key, () => ({ color: c }));
const treadM = () => lam("wheelTread", () => {
  const t = ctex("wheelTreadHD", 512, 128, (g) => {
    g.fillStyle = "#24222a"; g.fillRect(0, 0, 512, 128);                       // grooves
    g.fillStyle = "#4a4752";                                                    // blocks: what shows the roll on the tread
    for (let i = 0; i < 16; i++) { g.fillRect(i * 32 + 4, 10, 20, 46); g.fillRect(i * 32 + 18, 72, 20, 46); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return { map: t };
});

/** a wheel group (axle along local x) with `tyre` (squashes when flat) and `spin` (everything that turns) */
export const wheel = (r: number, w: number, side: number, look: WheelLook = {}): WheelParts => {
  const g = new THREE.Group(), tyre = new THREE.Group(), spin = new THREE.Group();
  g.add(tyre); tyre.add(spin);
  const b = new Batch();
  const rimM = col("wheelRim" + (look.rim ?? "#8d96a3"), look.rim ?? "#8d96a3"), hubM = col("wheelHub", "#e3e9ee");
  const sideM = col("wheelSide", "#34313a"), spokeM = col("wheelSpoke", "#2c2a33"), valveM = col("wheelValve", "#d8402e");
  b.add(new THREE.CylinderGeometry(r, r, w, 40, 1, false), treadM(), M(0, 0, 0, 1, 1, 1, 0, 0, Math.PI / 2));
  b.add(new THREE.TorusGeometry(r * 0.86, r * 0.12, 10, 40), sideM, M(side * w * 0.5, 0, 0, 1, 1, 1, 0, Math.PI / 2, 0));
  b.add(new THREE.CylinderGeometry(r * 0.5, r * 0.5, w * 1.01, 32), rimM, M(side * w * 0.02, 0, 0, 1, 1, 1, 0, 0, Math.PI / 2));
  b.add(new THREE.CylinderGeometry(r * 0.2, r * 0.2, w * 1.02, 24), hubM, M(side * w * 0.06, 0, 0, 1, 1, 1, 0, 0, Math.PI / 2));
  const n = look.spokes ?? 5;
  for (let i = 0; i < n; i++) {                                                 // dark on the grey rim, standing off its face
    const a = (i / n) * Math.PI * 2;
    b.add(new THREE.BoxGeometry(0.12 * r, r * 0.11, r * 0.46), spokeM, M(side * w * 0.53, Math.sin(a) * r * 0.25, Math.cos(a) * r * 0.25, 1, 1, 1, -a, 0, 0));
  }
  b.add(new THREE.BoxGeometry(0.14 * r, r * 0.1, r * 0.1), valveM, M(side * w * 0.53, r * 0.62, 0));
  if (look.lugs) for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    b.add(new THREE.BoxGeometry(w * 0.95, r * 0.09, r * 0.2), sideM, M(0, Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02, 1, 1, 1, -a, 0, 0));
  }
  b.build(spin);
  return { g, tyre, spin, r, w, side };
};

/** the roll angle for a distance travelled (metres) on a wheel of radius r: the ONLY way to drive `angle` */
export const rollAngle = (distance: number, r: number) => distance / r;

/** pose a wheel each frame: angle (radians, from rollAngle), flat 0 (round) .. 1 (squashed: bulges wide and long,
 *  the axle drops by flatAmt * r). The group's y keeps the tyre on the ground at y = 0 of its parent. */
export const poseWheel = (wp: WheelParts, o: { angle?: number; flat?: number; flatAmt?: number } = {}) => {
  const flat = o.flat ?? 0, sq = 1 - (o.flatAmt ?? 0.3) * flat;
  wp.tyre.scale.set(1 + 0.28 * flat, sq, 1 + 0.38 * flat);
  wp.spin.rotation.x = o.angle ?? 0;
  wp.g.position.y = wp.r * sq;
};
