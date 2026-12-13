// STORY. Who is on screen in each shot, what they do and when (timed to the word times W in story.ts), plus the
// story's prop and effect cards. Built with the engine's stage helpers (engine/stage.ts):
//   person(out, cam, who, x, y, z, frontOpts, scale?, mirror?, shadow?)  a lit character card (+ ground shadow)
//   prop / card(out, key, canvasW, canvasH, draw, ...)                    unlit prop or effect cards
//   sparkle, poof, pop, lidAt (blinks), handAt, beside, walkPhase          timing and placement helpers
//   talkAt(TALK, speaker, t)   the talking mouth (0-3) of a character line, or undefined (engine/talk.ts; TALK comes
//                              from talk.ts, which voice/make_voice.py writes for every line with a "speaker")
// Every card needs a key that changes whenever its drawing changes (the canvas pool draws each key once).
// examples/cake/scenes.ts is a full short: crowds, marches, a storm, bubbles, a carriage.
import { FrontOpts } from "./engine/toon";
import { Stage, CamInfo, Who, newStage, q, lidAt, person, handAt, beside, walkPhase, prop, sparkle, poof, pop } from "./engine/stage";
import { HERO, FRIEND, townsfolk, fxGift } from "./roles";
import { W, HERO_AT, FRIEND_AT } from "./story";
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

/** shot 1: the hero says hello, then hands over a gift (it pops in with a poof). The friend stands to screen-left
 *  (+x is screen-left when the lens looks down +z), so the hero's card is mirrored: its prop arm then points left. */
const meet = (cam: CamInfo, t: number, out: Stage) => {
  const giving = t >= W.gift;
  person(out, cam, hero(), HERO_AT[0], 0, HERO_AT[2], giving
    ? { expr: "grin", prop: ["give", "none", q(Math.min(1, (t - W.gift) / 0.3), 30)], blink: lidAt(t, 1, [W.gift]) }
    : { expr: t >= W.hello ? "smile" : "neutral", wave: t >= W.hello ? q(Math.sin(t * 8), 30) : undefined, blink: lidAt(t, 1, [W.hello]) }, 1, true);
  person(out, cam, friend(), FRIEND_AT[0], 0, FRIEND_AT[2], { expr: giving ? "laugh" : "smile_closed", look: -1, blink: lidAt(t, 2, [W.gift]) }, 1, true);
  if (giving) {
    const H = handAt(cam, HERO_AT[0], 0, HERO_AT[2], "give", 1, true), s = pop(t, W.gift);
    prop(out, "gift", 200, 200, fxGift, H[0], H[1] - 0.12, H[2] - 0.05, 0.32 * q(s, 20));
    poof(out, t, W.gift, [H[0], H[1], H[2] - 0.1], 0.6);
    sparkle(out, t, [[H[0], H[1] + 0.25, H[2] - 0.08]], 1.4, 0.18);
  }
};

/** shot 2: the street, wide: passers-by stroll on both pavements */
const street = (cam: CamInfo, t: number, out: Stage) => {
  person(out, cam, hero(), HERO_AT[0], 0, HERO_AT[2], { expr: "smile", blink: lidAt(t, 1) });
  person(out, cam, friend(), FRIEND_AT[0], 0, FRIEND_AT[2], friendFace(t, { expr: "smile_closed", look: -1, blink: lidAt(t, 2) }), 1, true);
  for (let i = 0; i < 8; i++) {
    const dir = i % 2 ? 1 : -1, x = -8 + i * 2.2 + dir * 0.9 * t, z = i % 2 ? 7.2 : 2.2;
    person(out, cam, folk(i), x, 0, z, { mode: "stroll", phase: walkPhase(t, i), facing: dir as 1 | -1, expr: "neutral", blink: lidAt(t, i + 100) });
  }
};

/** shot 3: evening; the punchline: both laugh */
const evening = (cam: CamInfo, t: number, out: Stage) => {
  const laugh = t >= W.laugh;
  const fo = (i: number): FrontOpts => ({ expr: laugh ? "laugh" : "smile", cheer: laugh ? q(Math.sin(t * 9 + i), 30) : undefined, blink: lidAt(t, i, [W.laugh]) });
  person(out, cam, hero(), HERO_AT[0], 0, HERO_AT[2], fo(1));
  person(out, cam, friend(), FRIEND_AT[0], 0, FRIEND_AT[2], friendFace(t, fo(2)), 1, true);
  if (laugh) { const B = beside(cam, FRIEND_AT[0], 2.0, FRIEND_AT[2], 0.4, 0.05); sparkle(out, t, [B], 1.3, 0.22); }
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
