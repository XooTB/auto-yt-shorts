// usage: node scripts/framing.mjs [step=3] [--all]      check every shot
//        node scripts/framing.mjs --at 120,455            where every card is in those frames (screen % from the left /
//                                                         top, size as % of the frame width): place subjects by numbers
// Framing check by numbers, in seconds and before any still is rendered: runs the story's real cameras (story.ts camAt)
// and staging (scenes.ts stage) in Node, projects every character, animal and prop card through the 9:16 lens, and
// lists what a viewer would not see properly:
//   OFF      a character / animal staged in a shot but outside the frame for most of it (or all of it)
//   FACE CUT a big face (>= 4 % of the frame width) crossing the left, right or top edge
//   CLOSE    a card less than 0.8 m from the lens (a huge cut-off blob)
//   DOT      an animal or prop that stays under 3 % of the frame width for the whole shot (reads as a speck)
//   TALK     a character line (talk.ts) whose speaker is missing, off screen, cut, too small to read the mouth
//            (face under 1/8 of the frame width), or that crosses a cut or a shot change
//   SIZE     the shot is not the size the plan asks for (SHOTS size, or a camera key's size from its frame on):
//            close = biggest face >= 18 % of the frame width, group = 8-30 %, wide = <= 12 % (median over the stretch;
//            people first, an animal counts as a face of 1/3 its card width when no person is in frame). Also listed:
//            a shot with no size planned at all.
//   STILL    a character in frame who keeps exactly one pose (blinks, breathing and the mouth aside) for 2.5 s or more:
//            they stand there; give them something to do (stage.ts actor(): a prop, reach, point, walk, a gesture on the
//            stressed word), or confirm it is on purpose (a deadpan beat). "no breath" = not even breathing (pass t).
//   FRONT    a character drawn front-on to the lens (person(), or actor() facing the lens) for a whole shot of 1.5 s or
//            more: fine when they address the viewer or react to the lens; otherwise stage them with actor() facing
//            what they look at or work on, so the camera sees them side-on or three-quarter.
//   HAZE     a landmark (sets.ts LANDMARKS {name, place, base}: the tower, palace, ship ... the story is about) whose base is in frame but so
//            far away that the shot's fog has turned the ground under it into sky colour: it floats over the scenery
//            (or, if its own material is fogged too, fades out). Also warns once when sets.ts exempts materials from fog.
// It knows nothing about the sets' walls: a subject hidden behind a wall is not found here (the set check stills do that).
// Head sizes are estimates for the engine's adult build (kids and seated people are smaller): a borderline FACE CUT
// or TALK size is worth one still, everything else should be fixed before rendering.
//   PROFILE  a cast member's face drawn in side view while it is 12 % of the frame width or more (group / close size): the house head has no
//            nose, chin or ear, so a big profile does not read. Face a point with stage.ts cheat() (three-quarter), or move the camera.
//   CAPTION  a face (>= 4 % of the frame width) whose eyes-to-mouth sit in the caption band (64-78 % of the height): the
//            burned-in captions cover it. Frame the face higher (look point lower, or the camera higher / tilted down).
//   MISSING  a shot's planned subject (SHOTS `subjects`: cast okeys, prop card keys, LANDMARKS names) not staged, or
//            in frame for under half of the frames it is staged in.
// GATE. Findings about the story's named cast (story.ts `export const CAST = ["hero", "boss"]`, the okeys) and about a
// shot's planned subjects are BLOCKERS, as are TALK, HAZE, MISSING and SIZE: the script exits 1 and build.sh stops.
// A blocker that is truly on purpose is waived in story.ts, one line each, with the reason the reviewer will read:
//   export const FRAMING_OK: Record<string, string> = { "7|STILL|boss": "deadpan beat: he waits for the punchline" };
// (key = shot|KIND|who, as printed). Findings about extras (anyone not in CAST or subjects) are notes, counted only.
// --all prints every finding, also on background people (crowds walking in and out are normal and hidden by default).
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";

const args = process.argv.slice(2);
const AT = args.includes("--at") ? args[args.indexOf("--at") + 1].split(",").map(Number) : null;
const STEP = Number(args.find((a, i) => /^\d+$/.test(a) && args[i - 1] !== "--at") ?? 3), ALL = args.includes("--all");
const cfg = JSON.parse(fs.readFileSync("short.json", "utf8"));
const dir = path.resolve(`src/videos/${cfg.slug}`);
const hasTalk = fs.existsSync(path.join(dir, "talk.ts"));
const setsSrc = fs.readFileSync(path.join(dir, "sets.ts"), "utf8");
const hasMarks = /export const LANDMARKS\b/.test(setsSrc);
const entry = `export * as S from "./story"; export { stage } from "./scenes"; export * as THREE from "three";
export { LIGHTS } from "./engine/lights"; ${hasMarks ? 'export { LANDMARKS } from "./sets";' : "export const LANDMARKS = [];"}
${hasTalk ? 'export { TALK } from "./talk";' : "export const TALK = [];"}`;
// the engine makes canvases at import time (texture pool, painted textures): a stub document is enough, nothing is drawn
const banner = `const __cv = () => ({ width: 2, height: 2, style: {}, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) });
globalThis.document = globalThis.document || { createElement: __cv }; globalThis.window = globalThis.window || globalThis;
globalThis.OffscreenCanvas = globalThis.OffscreenCanvas || function () { return __cv(); };`;
const out = await build({ stdin: { contents: entry, resolveDir: dir, loader: "ts" }, bundle: true, format: "esm", platform: "node", write: false,
  logLevel: "error", banner: { js: banner }, loader: { ".png": "empty", ".jpg": "empty", ".glb": "empty" } });
const M = await import("data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64"));
const { S, stage, THREE, TALK, LIGHTS, LANDMARKS } = M;
const CAST = new Set(S.CAST ?? []), WAIVE = S.FRAMING_OK ?? {};
const FPS = S.FPS ?? 30, ASPECT = 9 / 16;
const cam = new THREE.PerspectiveCamera(40, ASPECT, 0.2, 1500);
const v = new THREE.Vector3();

// person card: soles at y; adult head centre ~1.44 m, crown ~1.68 m, head ~0.51 m wide (toon.ts BUILD.adult); seated ~0.7x
const headOf = (p) => {
  const sc = p.scale ?? 1, sit = /"mode":"(sit|kneel)/.test(p.key) ? (p.key.startsWith("S|") ? 0.72 : 0.7) : 1;
  return { c: [p.x, p.y + 1.44 * sc * sit, p.z], top: p.y + 1.68 * sc * sit, half: 0.255 * sc };
};
const nameOf = (key) => {
  if (key.startsWith("F|") || key.startsWith("S|")) return key.split("|")[1];
  const k = key.split("|");
  return k[0] === "bird" || k[0] === "beast" ? `${k[0]}:${k[1]}` : k[0];
};
const SKIP = /^(blob|spark|poof)/;
/** screen position of a world point: x, y in -1..1 (frame edges), behind = true when behind the lens */
const proj = (x, y, z) => { v.set(x, y, z).project(cam); const behind = v.z > 1; return { x: v.x, y: v.y, behind }; };
/** half-width of `metres` at a world point, in frame widths (1 = the whole frame) */
const across = (c, metres) => {
  const d = cam.position.distanceTo(v.set(...c));
  const vis = 2 * d * Math.tan((cam.fov * Math.PI) / 360) * ASPECT;
  return metres / vis;
};

const findings = [];            // {shot, kind, who, f}
const poses = new Map();        // shot|who -> [[frame, pose key, front-on, breathing]] for STILL / FRONT
const poseOf = (key) => {
  const i = key.indexOf("|", 2), o = JSON.parse(key.slice(i + 1));
  const breathing = o.breathe !== undefined;
  for (const k of ["blink", "talk", "light", "breathe", "seed"]) delete o[k];
  return { pose: JSON.stringify(o), front: key.startsWith("F|") && !o.facing, breathing };
};
const seen = new Map();         // shot|who -> {n, inFrame, maxW, main}
const note = (shot, kind, who, f, extra = "") => findings.push({ shot, kind, who, f, extra });
const talkFrames = new Map();   // frame -> [speaker, line id]
for (const L of TALK) for (let k = 0; k < L.m.length; k++) talkFrames.set(L.f0 + k, [L.speaker, L.id]);

const setCam = (id, f) => {
  const c = S.camAt(id, f);
  cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll ?? 0);
  cam.fov = c.fov ?? 40; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
  return { right, st: stage(id, f / FPS, { pos: cam.position.clone(), right, sun: new THREE.Vector3(0.5, 0.75, -0.4).normalize() }) };
};
// shot size by numbers: the biggest face in frame, as a share of the frame width
const SIZES = { close: [0.18, 9], group: [0.08, 0.30], wide: [0, 0.12] };
const sizeName = (w) => w > 0.30 ? "close" : w > 0.12 ? (w >= 0.18 ? "close / group" : "group") : w >= 0.08 ? "group / wide" : "wide";
const biggestFace = (st) => {
  let best = 0, beast = 0;
  for (const p of st.places) {
    const h = headOf(p), P = proj(...h.c);
    if (!P.behind && Math.abs(P.x) <= 1 && Math.abs(P.y) <= 1) best = Math.max(best, across(h.c, h.half * 2));
  }
  for (const p of st.fx) {
    if (!/^(bird|beast)\|/.test(p.key)) continue;
    const P = proj(p.x, p.y, p.z);
    if (!P.behind && Math.abs(P.x) <= 1.2 && Math.abs(P.y) <= 1.2) beast = Math.max(beast, across([p.x, p.y, p.z], p.w) / 3);
  }
  return best || beast || null;
};
const plannedSubjects = (s, f) => {
  let z = s.subjects ?? [];
  for (const k of S.CAMS?.[s.id] ?? []) if (k.f <= f && k.subjects) z = k.subjects;
  return z;
};
const plannedSize = (s, f) => {
  let z = s.size;
  for (const k of S.CAMS?.[s.id] ?? []) if (k.f <= f && k.size) z = k.size;
  return z;
};
const pct = (P) => P.behind ? "behind the lens" : `x ${(50 + 50 * P.x).toFixed(0)} %, y ${(50 - 50 * P.y).toFixed(0)} %`;
if (AT) {
  for (const f of AT) {
    const s = S.SHOTS.find((x) => f >= x.a && f < x.b) ?? S.SHOTS[S.SHOTS.length - 1];
    const { st } = setCam(s.id, f);
    const bf = biggestFace(st), pz = plannedSize(s, f);
    console.log(`frame ${f} (shot ${s.id}, ${s.place}): ${bf == null ? "no faces" : `biggest face ${(100 * bf).toFixed(1)} % = ${sizeName(bf)}`}${pz ? `, planned ${pz}` : ""}`);
    for (const p of st.places) {
      const h = headOf(p), P = proj(...h.c), w = across(h.c, h.half * 2);
      console.log(`  ${nameOf(p.key).padEnd(14)} face at ${pct(P)}, face ${(100 * w).toFixed(1)} % wide${/"talk":/.test(p.key) ? ", talking" : ""}`);
    }
    for (const p of st.fx) {
      if (SKIP.test(p.key) || p.flat) continue;
      const P = proj(p.x, p.y, p.z), w = across([p.x, p.y, p.z], p.w);
      console.log(`  ${nameOf(p.key).padEnd(14)} card at ${pct(P)}, ${(100 * w).toFixed(1)} % wide`);
    }
  }
  process.exit(0);
}

const sizeRuns = new Map();   // "shot|size" -> [biggest face per checked frame]
const subj = new Map();       // "shot|subject" -> {n, staged, inFrame}
for (const s of S.SHOTS) {
  const frames = [];
  for (let f = s.a; f < s.b; f += STEP) frames.push(f);
  if (frames[frames.length - 1] !== s.b - 1) frames.push(s.b - 1);
  for (const f of frames) {
    const { right, st } = setCam(s.id, f);
    const pz = plannedSize(s, f), bf = biggestFace(st);
    if (!pz) note(s.id, "SIZE", "-", -1, "no size planned (SHOTS size or a camera key's size: close / group / wide, from the script's Shot column)");
    else if (bf != null) { const k = `${s.id}|${pz}`; sizeRuns.set(k, [...(sizeRuns.get(k) ?? []), [f, bf]]); }
    const talking = talkFrames.get(f);
    let speakerFound = false;
    for (const p of st.places) {
      const who = nameOf(p.key), h = headOf(p), P = proj(...h.c), w = across(h.c, h.half * 2);
      const inF = !P.behind && Math.abs(P.x) <= 1 && Math.abs(P.y) <= 1;
      const k = `${s.id}|${who}`, e = seen.get(k) ?? { n: 0, inFrame: 0, maxW: 0, kind: "person" };
      e.n++; e.inFrame += inF; e.maxW = Math.max(e.maxW, inF ? w : 0); seen.set(k, e);
      if (inF && w >= 0.04) { const po = poseOf(p.key); poses.set(k, [...(poses.get(k) ?? []), [f, po.pose + `@${p.x.toFixed(2)},${p.z.toFixed(2)}`, po.front, po.breathing]]); }
      const d = cam.position.distanceTo(v.set(...h.c));
      if (d < 0.8) note(s.id, "CLOSE", who, f, `${d.toFixed(2)} m from the lens`);
      const e6 = 0.6 * h.half;   // the inner 60 % of the head: a rounded cheek or ear clipped in a close-up is fine
      const L = proj(h.c[0] - right.x * e6, h.c[1], h.c[2] - right.z * e6), R = proj(h.c[0] + right.x * e6, h.c[1], h.c[2] + right.z * e6);
      const T = proj(h.c[0], h.c[1] + 0.6 * (h.top - h.c[1]), h.c[2]);   // brow line: a hat or crown cut by the top edge is fine
      const cut = inF && (Math.min(L.x, R.x) < -1 || Math.max(L.x, R.x) > 1 || T.y > 1);
      if (cut && w >= 0.04) note(s.id, "FACE CUT", who, f, Math.min(L.x, R.x) < -1 ? "left edge" : Math.max(L.x, R.x) > 1 ? "right edge" : "top edge");
      if (inF && w >= 0.04 && !P.behind && 50 - 50 * P.y >= 62 && 50 - 50 * P.y <= 80) note(s.id, "CAPTION", who, f, `face at y ${(50 - 50 * P.y).toFixed(0)} % sits under the captions (band 64-78 %): frame it higher`);
      if (inF && w >= 0.12 && p.key.startsWith("S|")) note(s.id, "PROFILE", who, f, `face ${(100 * w).toFixed(0)} % of the frame width drawn in side view: face cheat(cam, x, z, target) instead of the target (three-quarter), or move the camera 30-55 deg off the facing line`);
      if (/"talk":/.test(p.key)) {
        speakerFound = true;
        if (!inF) note(s.id, "TALK", who, f, "speaker's face off screen");
        else if (cut) note(s.id, "TALK", who, f, "speaker's face cut by the frame");
        else if (w < 0.125) note(s.id, "TALK", who, f, `face ${(100 * w).toFixed(0)} % of the frame width (needs >= 12.5 % to read the mouth)`);
      }
    }
    for (const p of st.fx) {
      if (SKIP.test(p.key) || p.flat) continue;
      const who = nameOf(p.key), P = proj(p.x, p.y, p.z), w = across([p.x, p.y, p.z], p.w);
      const inF = !P.behind && Math.abs(P.x) <= 1 && Math.abs(P.y) <= 1;
      const k = `${s.id}|${who}`, e = seen.get(k) ?? { n: 0, inFrame: 0, maxW: 0, kind: /^(bird|beast):/.test(who) ? "animal" : "prop" };
      e.n++; e.inFrame += inF; e.maxW = Math.max(e.maxW, inF ? w : 0); seen.set(k, e);
      if (cam.position.distanceTo(v.set(p.x, p.y, p.z)) < 0.8 && Math.max(p.w, p.h) > 0.3) note(s.id, "CLOSE", who, f, "big card within 0.8 m");
    }
    // landmarks: the base must stand on ground the fog has not turned into sky
    const L = LIGHTS?.[s.light];
    for (const m of L ? LANDMARKS.filter((x) => x.place === s.place) : []) {
      const B = proj(...m.base);
      if (B.behind || Math.abs(B.x) > 1.1 || B.y > 1.1 || B.y < -1.1) continue;
      const d = cam.position.distanceTo(v.set(...m.base)), k = (d - L.fogNear) / (L.fogFar - L.fogNear);
      if (k > 0.45) note(s.id, "HAZE", m.name, f, `base ${d.toFixed(0)} m away is ${Math.min(100, 100 * k).toFixed(0)} % fogged (${s.light}: fog ${L.fogNear}-${L.fogFar} m): the ground under it reads as sky and it floats; bring it within ~${(L.fogNear + 0.4 * (L.fogFar - L.fogNear)).toFixed(0)} m, or hide its base behind nearer scenery`);
    }
    // planned subjects: cast cards, prop cards or landmarks named in SHOTS subjects
    for (const name of plannedSubjects(s, f)) {
      const k = `${s.id}|${name}`, e = subj.get(k) ?? { n: 0, staged: 0, inFrame: 0 };
      e.n++;
      const card = st.places.find((p) => nameOf(p.key) === name) ?? st.fx.find((p) => nameOf(p.key) === name);
      // a held item (prop ["hold" | "raise" | "give", name, ...]) is on screen where its holder's hands are
      const holder = card ? null : st.places.find((p) => p.key.includes(`"prop":["`) && new RegExp(`"prop":\\["(hold|raise|give)","${name}"`).test(p.key));
      const mark = LANDMARKS.find((m) => m.name === name && m.place === s.place);
      const hand = (p) => { const h = headOf(p); return [h.c[0], h.c[1] - 0.55 * (p.scale ?? 1), h.c[2]]; };
      const at = card ? (st.places.includes(card) ? headOf(card).c : [card.x, card.y, card.z]) : holder ? hand(holder) : mark ? (mark.at ? mark.at(s.id, f / FPS) : mark.base) : null;
      if (at) { e.staged++; const P = proj(...at); if (!P.behind && Math.abs(P.x) <= 1 && Math.abs(P.y) <= 1) e.inFrame++; }
      subj.set(k, e);
    }
    if (talking && !speakerFound) note(s.id, "TALK", talking[0], f, `line ${talking[1]}: no card has a talking mouth (pass talk: talkAt(TALK, "${talking[0]}", t))`);
  }
}
// a line must not cross a shot change or a hard cut
const cuts = new Set([...S.SHOTS.map((s) => s.a), ...Object.values(S.CAMS ?? {}).flat().filter((k) => k.cut).map((k) => k.f)]);
for (const L of TALK) for (let f = L.f0 + 1; f < L.f0 + L.m.length; f++) if (cuts.has(f)) {
  const sh = S.SHOTS.find((s) => f >= s.a && f < s.b);
  note(sh?.id ?? "?", "TALK", L.speaker, f, `line ${L.id} crosses a cut at frame ${f}`);
}
for (const [k, e] of subj) {
  const [id, name] = k.split("|");
  if (!e.staged) note(+id, "MISSING", name, -1, "planned subject never staged (no card with that key, nobody holding it as a prop item, no LANDMARKS entry with that name in this place)");
  else if (e.inFrame / e.staged < 0.5) note(+id, "MISSING", name, -1, `planned subject in frame only ${(100 * e.inFrame / e.staged).toFixed(0)} % of the frames it is staged in`);
}
// shot sizes: the median biggest face of each planned stretch against the plan
for (const [k, list] of sizeRuns) {
  const [id, pz] = k.split("|"), ws = list.map((x) => x[1]).sort((a, b) => a - b), med = ws[Math.floor(ws.length / 2)];
  const [lo, hi] = SIZES[pz];
  if (med < lo || med > hi) note(+id, "SIZE", pz, list[0][0], `planned ${pz}, but the biggest face is ${(100 * med).toFixed(0)} % of the frame width (${sizeName(med)}; ${pz} = ${pz === "close" ? ">= 18" : pz === "group" ? "8-30" : "<= 12"} %): ${med > hi ? "pull the lens back or widen the fov" : "move in or narrow the fov"}, or re-plan the size if the line is about something else`);
}
// per-shot summaries: staged but (mostly) not on screen, animals / props that stay specks
for (const [k, e] of seen) {
  const [id, who] = k.split("|"), share = e.inFrame / e.n;
  const main = e.maxW >= 0.04 || e.kind !== "person";
  if (share < 0.5 && (main || ALL || share === 0)) note(+id, "OFF", who, -1, share === 0 ? "never in frame in this shot" : `in frame only ${(100 * share).toFixed(0)} % of the shot`);
  if (e.kind !== "person" && e.inFrame && e.maxW < 0.03) note(+id, "DOT", who, -1, `at most ${(100 * e.maxW).toFixed(1)} % of the frame width: a speck`);
}
// STILL / FRONT: characters that stand there, or face the lens a whole shot
for (const [k, list] of poses) {
  const [id, who] = k.split("|"), sh = S.SHOTS.find((x) => x.id === +id);
  let best = 0, a = 0, at = list[0][0];
  for (let i = 1; i <= list.length; i++) {
    if (i < list.length && list[i][1] === list[a][1] && list[i][0] - list[i - 1][0] <= STEP) continue;
    const dur = list[i - 1][0] - list[a][0];
    if (dur > best) { best = dur; at = list[a][0]; }
    a = i;
  }
  if (best >= 2.5 * FPS) note(+id, "STILL", who, at, `one pose for ${(best / FPS).toFixed(1)} s${list.some((x) => x[3]) ? "" : ", no breath"}: give them something to do, or confirm it is on purpose`);
  const len = (sh.b - sh.a) / FPS;
  if (len >= 1.5 && list.length >= 0.8 * Math.ceil((sh.b - sh.a) / STEP) && list.every((x) => x[2])) note(+id, "FRONT", who, -1, `front-on to the lens the whole shot (${len.toFixed(1)} s): fine if they address the viewer, else actor() facing what they do`);
}
// crowds: a person appearing in many places at once (same outfit key) is reported once per shot
const groups = new Map();
for (const x of findings) {
  if (!ALL && x.kind === "FACE CUT" && findings.filter((y) => y.shot === x.shot && y.who === x.who && y.kind === "FACE CUT").length < 2) continue;
  const g = `${x.shot}|${x.kind}|${x.who}|${x.extra.replace(/[\d.]+ m from/, "m from").replace(/face \d+ %/, "face small")}`;
  const r = groups.get(g) ?? { ...x, fs: [] };
  if (x.f >= 0) r.fs.push(x.f);
  r.extraLast = x.extra; groups.set(g, r);
}
const span = (fs) => {
  if (!fs.length) return "";
  fs = [...new Set(fs)].sort((a, b) => a - b);
  const out = []; let a = fs[0], b = fs[0];
  for (const f of fs.slice(1)) { if (f - b <= STEP) b = f; else { out.push(a === b ? `${a}` : `${a}-${b}`); a = b = f; } }
  out.push(a === b ? `${a}` : `${a}-${b}`);
  return ` f${out.slice(0, 6).join(",")}${out.length > 6 ? ",..." : ""}`;
};
const all = [...groups.values()].sort((a, b) => a.shot - b.shot || a.kind.localeCompare(b.kind));
// severity: the gate blocks on what the story is about, and only notes the extras
const ALWAYS = new Set(["TALK", "HAZE", "MISSING", "SIZE"]);
const keyOf = (x) => `${x.shot}|${x.kind}|${x.who}`;
for (const x of all) {
  const sh = S.SHOTS.find((s) => s.id === x.shot);
  const subject = [...(sh?.subjects ?? []), ...(S.CAMS?.[x.shot] ?? []).flatMap((k) => k.subjects ?? [])].includes(x.who), named = CAST.has(x.who) || subject;
  // OFF is a note: MISSING already blocks a planned subject that is out of frame (per camera key: a cut to a single
  // leaves the other cast member out on purpose)
  x.block = ALWAYS.has(x.kind) || (x.kind !== "OFF" && named);
  x.waived = x.block && typeof WAIVE[keyOf(x)] === "string" && WAIVE[keyOf(x)].trim().length >= 10;
}
const rows = all.filter((x) => x.block || ALL);
for (const s of S.SHOTS) {
  const r = rows.filter((x) => x.shot === s.id);
  if (r.length) console.log(`shot ${s.id} (f${s.a}-${s.b - 1}, ${s.place}):`);
  for (const x of r) console.log(`  ${x.waived ? "waived" : x.block ? "BLOCK " : "note  "} ${x.kind.padEnd(8)} ${x.who}${span(x.fs)}: ${x.waived ? `OK: ${WAIVE[keyOf(x)]}` : x.extraLast}${x.block && !x.waived ? `   [${keyOf(x)}]` : ""}`);
}
if (/fog:\s*false/.test(setsSrc.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, ""))) console.log("FOGOFF   sets.ts exempts materials from fog: the ground under them still fogs. Check every shot that shows them for where they meet the ground (HAZE needs LANDMARKS).");
if (!hasMarks) console.log("note     sets.ts exports no LANDMARKS: big structures far from the lens are not checked for HAZE");
if (!CAST.size) console.log("BLOCK    story.ts exports no CAST (the okeys of the named characters): the gate cannot tell the cast from extras");
const noSubj = S.SHOTS.filter((s) => !(s.subjects ?? []).length).map((s) => s.id);
if (noSubj.length) console.log(`BLOCK    shots without subjects (SHOTS subjects: what the shot plan says must be seen): ${noSubj.join(", ")}`);
const blockers = all.filter((x) => x.block && !x.waived).length + (CAST.size ? 0 : 1) + (noSubj.length ? 1 : 0);
const notes = all.filter((x) => !x.block).length, waived = all.filter((x) => x.waived).length;
console.log(blockers ? `framing GATE FAILED: ${blockers} blocker(s); ${waived} waived, ${notes} note(s) on extras (--all lists them). Fix each blocker, or waive a deliberate one in story.ts FRAMING_OK with its reason.`
  : `framing gate ok (${S.SHOTS.length} shots, every ${STEP} frames; ${waived} waived, ${notes} note(s) on extras)`);
process.exit(blockers ? 1 : 0);
