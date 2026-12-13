// ENGINE (same in every short). Talking mouths for character lines (a line in voice/lines.json with a "speaker").
// voice/make_voice.py measures the loudness of every character line frame by frame and writes the story's talk.ts:
//   export const TALK: Talk[] = [{ id: "l07", speaker: "baker", f0: 412, m: "0123321012..." }]
// m holds one mouth level per frame from frame f0: 0 shut, 1 small, 2 open, 3 wide. The track already leads the sound
// by a frame and is cleaned of one-frame flickers. In scenes.ts, give the speaker's card the level for this frame:
//   person(out, cam, baker(), x, 0, z, { expr: "snide", talk: talkAt(TALK, "baker", t), blink: lidAt(t, 3) })
// talkAt returns undefined outside the speaker's lines, so the expression's own mouth comes back by itself.
import { FPS } from "./timeline";

export type Talk = { id: string; speaker: string; f0: number; m: string };

/** mouth level 0-3 of `speaker` at time t (s), or undefined when that speaker is not talking */
export const talkAt = (talk: Talk[], speaker: string, t: number): number | undefined => {
  const f = Math.round(t * FPS);
  for (const L of talk) {
    if (L.speaker !== speaker) continue;
    const k = f - L.f0;
    if (k >= 0 && k < L.m.length) return +L.m[k];
  }
  return undefined;
};

/** [start, end] in seconds of every line `speaker` says (for expressions, cuts and camera holds around a line) */
export const linesOf = (talk: Talk[], speaker: string): [number, number][] =>
  talk.filter((L) => L.speaker === speaker).map((L) => [L.f0 / FPS, (L.f0 + L.m.length) / FPS]);
