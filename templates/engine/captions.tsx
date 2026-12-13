// ENGINE (same in every short). Burned-in captions in the reference style (references/STYLE_BIBLE.md "Captions",
// measured on the reference frames): 1-3 words at a time as written in the script, white Montserrat ExtraBold with a
// thick black outline, no shadow, centred, the text band at 69-72 % of the frame height, hard swaps on the word (no
// animation). The words and their times come from the story's words.ts (written by voice/make_voice.py).
// Sizes are in the 1080x1920 composition; --scale takes them to 1440x2560 with everything else.
import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame, useVideoConfig } from "remotion";
import fontUrl from "./Montserrat-ExtraBold.ttf";

/** one spoken word: [as written, start s, end s, line id, speaker?] (the story's words.ts) */
export type Word = [string, number, number, string, string?];
/** one caption on screen from frame `a` up to (not including) frame `b` */
export type Caption = { text: string; a: number; b: number };

export const CAPTION = {
  px: 70,          // font size: the reference glyph band (ascender to descender) is ~66 px of 1920
  y: 0.705,        // centre of the text band (fraction of the height)
  stroke: 16,      // black outline (half of it shows outside the letters: ~8 px, matched by eye on the reference)
  maxChars: 12,    // a caption of several words stays this short ...
  maxWords: 3,     // ... and has at most this many words
  join: 0.12,      // only words this close together (s) share a caption
  quick: 0.12,     // a word shorter than this (s) never stands alone when it can join the next one
  rest: 0.5,       // a pause longer than this (s) clears the screen ...
  hold: 0.15,      // ... this long after the last word ends
  tail: 0.3,       // the last caption stays this long after its word
};

const STOP = /[,.!?;:…—–)"”']$/;

/** the captions of a film: words grouped 1-3 at a time (short words join their neighbour, a punctuation mark ends a
 *  caption, a line change always does), each shown from its first word's start until the next caption starts */
export const captionsOf = (words: Word[], fps: number): Caption[] => {
  const groups: Word[][] = [];
  for (const w of words) {
    const g = groups[groups.length - 1], last = g?.[g.length - 1];
    const ok = last && last[3] === w[3] && !STOP.test(last[0]) && g.length < CAPTION.maxWords && w[1] - last[2] < CAPTION.join &&
      [...g, w].map((x) => x[0]).join(" ").length <= CAPTION.maxChars &&
      (last[0].length <= 3 || w[0].length <= 3 || last[2] - last[1] < CAPTION.quick);
    if (ok) g.push(w); else groups.push([w]);
  }
  return groups.map((g, i) => {
    const a = Math.round(g[0][1] * fps), end = g[g.length - 1][2], next = groups[i + 1];
    const b = !next ? Math.round((end + CAPTION.tail) * fps)
      : next[0][1] - end > CAPTION.rest ? Math.round((end + CAPTION.hold) * fps) : Math.round(next[0][1] * fps);
    return { text: g.map((x) => x[0]).join(" "), a, b: Math.max(b, a + 1) };
  });
};

let fontReady: Promise<unknown> | null = null;
const loadFont = () => (fontReady ??= (async () => {
  const f = new FontFace("CaptionFont", `url(${fontUrl}) format("truetype")`, { weight: "800" });
  document.fonts.add(await f.load());
})());

/** the caption layer (Short.tsx puts it on top). Off with inputProps `{ post: { captions: false } }` (set checks). */
export const Captions: React.FC<{ words: Word[] }> = ({ words }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const caps = useMemo(() => captionsOf(words, fps), [words, fps]);
  const [hold] = useState(() => delayRender("caption font"));
  useEffect(() => { loadFont().then(() => continueRender(hold), () => continueRender(hold)); }, [hold]);
  if ((getInputProps() as { post?: { captions?: boolean } }).post?.captions === false) return null;
  const c = caps.find((x) => f >= x.a && f < x.b);
  if (!c) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{
        position: "absolute", left: "5%", right: "5%", top: `${CAPTION.y * 100}%`, transform: "translateY(-50%)",
        textAlign: "center", fontFamily: "CaptionFont, sans-serif", fontWeight: 800, fontSize: CAPTION.px, lineHeight: 1.1,
        color: "#ffffff", WebkitTextStroke: `${CAPTION.stroke}px #000000`, paintOrder: "stroke fill", letterSpacing: 0,
        whiteSpace: "pre-wrap",
      }}>{c.text}</div>
    </AbsoluteFill>
  );
};
