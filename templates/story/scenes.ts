// STORY. Who is on screen in each shot, what they do and when (timed to the word times W in story.ts), plus the
// story's prop and effect cards. Built with the engine's stage helpers (engine/stage.ts):
//   actor(out, cam, who, x, y, z, face, act, scale?, shadow?)  a character who FACES something (a point or a yaw): the
//                              view (front / three-quarter / side) follows the camera; pass t so they breathe. Use it
//                              for everyone who is doing something (SKILL.md Picture rule 7)
//   person(out, cam, who, x, y, z, frontOpts, scale?, mirror?, shadow?)  a front-on card: addressing the viewer only
//   prop / card(out, key, canvasW, canvasH, draw, ...)                    unlit prop or effect cards
//   sparkle, poof, pop, lidAt (blinks), handAt, beside, walkPhase          timing and placement helpers
//   talkAt(TALK, speaker, t)   the talking mouth (0-3) of a character line, or undefined (engine/talk.ts; TALK comes
//                              from talk.ts, which voice/make_voice.py writes for every line with a "speaker")
// Every card needs a key that changes whenever its drawing changes (the canvas pool draws each key once).
// examples/cake/scenes.ts is a full short: crowds, marches, a storm, bubbles, a carriage.
import { FrontOpts } from "./engine/toon";
import { Stage, CamInfo, Who, newStage, q, lidAt, person, actor, cheat, breath, handAt, walkPhase, sparkle } from "./engine/stage";
import { HERO, FRIEND, townsfolk } from "./roles";
import { W, HERO_AT, FRIEND_AT, FRIEND_MEET, SNIDE } from "./story";
import type { V3 } from "./engine/timeline";
import { talkAt } from "./engine/talk";
import { TALK } from "./talk";

const hero = (i = 1): Who => ({ i, o: HERO, okey: "hero" });
const friend = (i = 2): Who => ({ i, o: FRIEND, okey: "friend" });
const FOLK = Array.from({ length: 8 }, (_, v) => townsfolk(v));
const folk = (i: number): Who => ({ i: i + 100, o: FOLK[i % 8], okey: `f${i % 8}` });
/** the friend's face: while she says her line (voice/lines.json, speaker "friend") she looks snide and her mouth moves */
const friendFace = (t: number, fo: FrontOpts): FrontOpts => {
  const talk = talkAt(TALK, "friend", t);
  return talk === undefined ? fo : { ...fo, expr: "snide", talk };
};

/** shot 1 (l01-l02): the hero greets his friend with a little red box in his hand and lifts it toward her on
 *  "holding"; on "gift" he holds it out and she reaches for it (a close two-shot); it sparkles on "ribbon". They face
 *  each other, cheated to the lens (cheat(): three-quarter faces, never big profiles). The box is a held item
 *  (prop ["hold" | "raise" | "give", "gift"]), so the hands are always on it. +x is screen-left when the lens looks down +z. */
const meet = (cam: CamInfo, t: number, out: Stage) => {
  const giving = t >= W.gift, k = giving ? Math.min(1, (t - W.gift) / 0.5) : 0, lift = Math.min(1, Math.max(0, (t - W.holding) / 0.4));
  actor(out, cam, hero(), HERO_AT[0], 0, HERO_AT[2], cheat(cam, HERO_AT[0], HERO_AT[2], FRIEND_MEET), giving
    ? { expr: "grin", prop: ["hold", "gift"], blink: lidAt(t, 1, [W.gift]), t }   // at his chest, so it never covers her face
    : { expr: t >= W.hello ? "smile" : "neutral", prop: lift > 0 ? ["give", "gift", q(0.25 * lift, 20)] : ["hold", "gift"], blink: lidAt(t, 1, [W.hello]), t });
  actor(out, cam, friend(), FRIEND_MEET[0], 0, FRIEND_MEET[2], cheat(cam, FRIEND_MEET[0], FRIEND_MEET[2], HERO_AT),
    giving ? { expr: "shock", reach: q(0.3 + 0.7 * k, 20), blink: lidAt(t, 2, [W.gift]), t }
      : { expr: lift > 0 ? "smile" : "smile_closed", blink: lidAt(t, 2, [W.holding]), t });
  if (t >= W.ribbon - 0.05) {
    const B = handAt(cam, HERO_AT[0], 0, HERO_AT[2], "hold", 1, true);
    sparkle(out, t, [[B[0] + 0.06, B[1] + 0.12, B[2] - 0.15], [B[0] - 0.1, B[1] + 0.28, B[2] - 0.15], [B[0] + 0.14, B[1] + 0.3, B[2] - 0.15]], 2.0, 0.32);
  }
};

/** where each passer-by stands once the street stops ([x, z]): near row in front, far row behind; none in front of
 *  or straight behind the pair (x 0-0.9 at z 4), all inside the wide */
const MARKS: [number, number][] = [[-0.9, 2.6], [3.6, 6.6], [2.0, 3.4], [-1.9, 6.8], [-2.4, 3.0], [2.4, 7.6], [3.3, 3.2], [-3.0, 7.4]];

/** shot 2 (l03-l03b): the street, wide. Passers-by stroll both pavements; on "stopped" every one of them stops on
 *  their mark and turns to watch the two (cheated three-quarter; a wide, so faces stay small). Then the friend's
 *  line, a close single: she turns to the hero (off screen right), eyeing the box, snide. */
const street = (cam: CamInfo, t: number, out: Stage) => {
  const H = HERO_AT, F = FRIEND_AT, ff = friendFace(t, { expr: "smile_closed", blink: lidAt(t, 2) });
  actor(out, cam, hero(), H[0], 0, H[2], cheat(cam, H[0], H[2], F), { expr: "smile", prop: ["hold", "gift"], blink: lidAt(t, 1, [SNIDE[0]]), t });
  actor(out, cam, friend(), F[0], 0, F[2], cheat(cam, F[0], F[2], H), { expr: ff.expr, blink: ff.blink, talk: ff.talk, point: ff.talk !== undefined ? 10 : undefined, t });
  const stopped = t >= W.stopped, ts = Math.min(t, W.stopped);
  for (let i = 0; i < 8; i++) {
    // each walker heads for a mark and is standing on it on "stopped"
    const [mx, z] = MARKS[i], dir = i % 2 ? 1 : -1, x = mx - dir * 0.9 * (W.stopped - ts);
    if (!stopped) actor(out, cam, folk(i), x, 0, z, (dir * Math.PI) / 2, { mode: "walk", phase: walkPhase(t, i), expr: "neutral", blink: lidAt(t, i + 100) });
    // stopped: they turn to watch the pair (cheat(): three-quarter toward them)
    else actor(out, cam, folk(i), x, 0, z, cheat(cam, x, z, [0.45, 1.4, 4.15]), { expr: i % 3 ? "shock" : "smile", blink: lidAt(t, i + 100), t });
  }
};

/** shot 3 (l04): evening. The box is still closed in the hero's hands; he shakes it, both puzzled, and from "the two of
 *  them" they cannot stop laughing, straight to the viewer (the button). */
const evening = (cam: CamInfo, t: number, out: Stage) => {
  const laugh = t >= W.two, BOX: V3 = [0.25, 1.0, 3.95];
  if (!laugh) {
    actor(out, cam, hero(), HERO_AT[0], 0, HERO_AT[2], cheat(cam, HERO_AT[0], HERO_AT[2], BOX), { expr: "nervous", prop: ["give", "gift", q(0.25 + 0.17 * Math.sin(t * 4.5), 20)], blink: lidAt(t, 1), t });   // shakes the box in front of him, puzzled
    actor(out, cam, friend(), FRIEND_AT[0], 0, FRIEND_AT[2], cheat(cam, FRIEND_AT[0], FRIEND_AT[2], BOX), { expr: "nervous", reach: q(0.25 + 0.15 * Math.sin(t * 3), 20), blink: lidAt(t, 2), t });
  } else {
    const fo = (i: number): FrontOpts => ({ expr: "laugh", cheer: q(Math.sin(t * 9 + i), 30), blink: lidAt(t, i, [W.two]) });
    person(out, cam, hero(), HERO_AT[0], 0, HERO_AT[2], { ...fo(1), prop: ["hold", "gift"], breathe: breath(t, 1) });
    person(out, cam, friend(), FRIEND_AT[0], 0, FRIEND_AT[2], friendFace(t, { ...fo(2), breathe: breath(t, 2) }), 1, true);
  }
};

/** everything with a face (and every prop card) in shot `id` at time t (s). The engine calls this every frame. */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out = newStage();
  switch (id) {
    case 1: meet(cam, t, out); break;
    case 2: street(cam, t, out); break;
    default: evening(cam, t, out);
  }
  return out;
};
