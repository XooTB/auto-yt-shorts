// STORY. The timeline of this short: shots timed to the voice words (voice/words.json), where everyone stands, the
// camera keys, impact kicks and lens blur per beat. This is a small working example (3 shots, 1 set, 2 characters):
// replace it with your own story. The machinery is in engine/timeline.ts; examples/cake/story.ts is a full short.
// The engine reads: FPS, TOTAL, FLASH_AT, SHOTS, layersAt, camAt, dofAt. The framing gate (scripts/framing.mjs) also reads
// CAST, each shot's `subjects` and FRAMING_OK.
import { FPS, V3, ShotDef as Def, Key, Dof, shotLayers, cameraRig, lens, pushK, dolly, zoom, wordTime, lineSpan, frameOf } from "./engine/timeline";
import type { SetName } from "./sets";
import { WORDS } from "./words";
export { FPS };

// ---------------- voice cues: every time below comes from words.ts, never typed in ----------------
const at = (word: string, line?: string, nth = 1) => wordTime(WORDS, word, line, nth);
/** word times (s) the picture reacts to; every reaction lands 0-3 frames early */
export const W = { hello: at("hello"), holding: at("holding"), gift: at("gift"), ribbon: at("ribbon"), street: at("street"), stopped: at("stopped"),
  evening: at("evening"), two: at("two", "l04"), laugh: at("laughing") };
/** the friend's character line (lines.json l03b): the camera cuts to her before it and holds through it */
export const SNIDE = lineSpan(WORDS, "l03b");
/** length in frames: the last word plus ~0.5 s of tail */
export const TOTAL = frameOf(WORDS[WORDS.length - 1][2] + 0.5);
/** shot starts: just before the first word of the line that opens them */
const S2 = frameOf(lineSpan(WORDS, "l03")[0] - 0.15), S3 = frameOf(lineSpan(WORDS, "l04")[0] - 0.12);

// ---------------- shots ----------------
export type ShotDef = Def<SetName>;
/** light: "day" | "golden" | "storm" (engine/lights.ts). sunAz/sunEl: degrees from the shot camera's forward axis
 *  (~120-150 = warm front light; ~6 = backlit, everything goes purple). place: a key of buildSets() in sets.ts. */
/** subjects: what the shot plan says must be seen (cast okeys, prop card keys, LANDMARKS names): the gate blocks when
 *  one is not staged or is out of frame for most of the shot */
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: S2, light: "day", place: "town", size: "group", sunAz: 125, sunEl: 44, subjects: ["hero", "friend", "gift"] }, // hook: he greets her, box in hand
  { id: 2, a: S2, b: S3, light: "day", place: "town", size: "wide", sunAz: 130, sunEl: 44, subjects: ["hero", "friend", "gift"] }, // the street stops to watch; then the friend's line
  { id: 3, a: S3, b: TOTAL, light: "golden", place: "town", size: "group", sunAz: 145, sunEl: 14, subjects: ["hero", "friend", "gift"] }, // evening: the box still closed, they laugh
];
/** the named characters (scenes.ts okeys): framing findings about them block the build; everyone else is an extra */
export const CAST = ["hero", "friend"];
/** framing blockers that are on purpose, one line each: "shot|KIND|who": "the reason (the reviewer reads it)" */
export const FRAMING_OK: Record<string, string> = {
  // "shot|KIND|who": "why it is on purpose (the reviewer reads this)", e.g. "3|FRONT|hero": "the button: he laughs to the viewer"
};
/** crossfades (frames) into a shot at time / place changes; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 3: 8 };
export const FLASH_AT = frameOf(lineSpan(WORDS, "l01")[1]);
export const { shotAt, layersAt } = shotLayers(SHOTS, XFADE);

// ---------------- staging (shared by the scenes, the sets and the cameras) ----------------
export const HERO_AT: V3 = [0, 0, 4];
export const FRIEND_AT: V3 = [0.9, 0, 4.3];
/** in the meeting (shot 1) she stands close to him: a vertical frame fits two faces side by side only when they are close */
export const FRIEND_MEET: V3 = [0.6, 0, 4.2];

// ---------------- camera ----------------
// Per shot: keys {f, dur?, cut?, s: f => pose}. cut = hard cut; otherwise a smootherstep glide over dur (24) frames.
// Every hold creeps in (pushK); punch words get a faster push for a few frames. Rolls of 2-5 degrees (radians here).
/** l02 is the close on the gift: the cut lands 3 frames before the line (under the hook's white flash) */
const GIFT_CUT = frameOf(lineSpan(WORDS, "l02")[0]) - 3;
export const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: (f) => dolly([0.3, 1.5, -1.0], [0.3, 1.2, 4.1], pushK(f, 0, 0.0025), { fov: 40 }) },
    // "gift": an insert of the box held out, his hands and his face
    { f: GIFT_CUT, cut: true, size: "close", subjects: ["hero", "friend", "gift"], s: (f) => dolly([0.3, 1.35, 1.3], [0.3, 1.2, 4.1], pushK(f, GIFT_CUT, 0.001, 0.003, 25), { fov: 44, roll: 0.035 }) },
  ],
  2: [
    { f: S2, s: (f) => zoom([2.0, 1.9, -5.6], [0.45, 2.35, 4.2], 52, pushK(f, S2, 0.0025)) },
    // the character line: cut to the friend 3 frames before it, a close three-quarter (she turns to the hero, cheated)
    { f: frameOf(SNIDE[0]) - 3, cut: true, size: "close", subjects: ["friend"], s: (f) =>
      dolly([FRIEND_AT[0] + 0.15, 1.4, FRIEND_AT[2] - 3.0], [FRIEND_AT[0] + 0.05, 1.2, FRIEND_AT[2]], pushK(f, frameOf(SNIDE[0]) - 3, 0.002), { fov: 40, roll: 0.02 }) },
  ],
  3: [
    { f: S3, s: (f) => dolly([0.45, 1.5, -1.9], [0.45, 1.25, 4.3], pushK(f, S3, 0.0025), { fov: 40 }) },
    // "the two of them": push in on both, laughing, the box between them
    { f: frameOf(W.two) - 3, cut: true, size: "group", s: (f) => dolly([0.45, 1.45, -1.1], [0.45, 1.25, 4.3], pushK(f, frameOf(W.two) - 3, 0.002, 0.006, 25), { fov: 40, roll: -0.035 }) },
  ],
};
/** impact kicks [time s, strength 0.4-0.9] on punch words */
export const KICKS: [number, number][] = [[W.gift, 0.5], [W.two, 0.6]];
export const { camAt, kickAt } = cameraRig(CAMS, KICKS);

// ---------------- lens: depth of field ----------------
/** cInf = blur-disc radius in px at 1080x1920 for things at infinity; 0 = all sharp (wides). Focus on the front row's eyes. */
export const DOF: Dof[] = [
  { f: 0, cInf: 10, focus: () => [0.3, 1.5, 4.1] },
  { f: GIFT_CUT, cInf: 13, focus: () => [0.3, 1.3, 4.0] },
  { f: S2, cInf: 0 },                                   // the wide stays sharp
  { f: frameOf(SNIDE[0]) - 3, cInf: 12, focus: () => [FRIEND_AT[0], 1.5, FRIEND_AT[2]] },
  { f: S3, cInf: 10, focus: () => [0.45, 1.5, 4.3] },
  { f: frameOf(W.two) - 3, cInf: 12, focus: () => [0.45, 1.5, 4.15] },
];
export const dofAt = lens(DOF);
