import React from "react";
import { Composition } from "remotion";
import { Short, SHORT_FRAMES } from "./videos/__SLUG__/engine/Short";
import { Sheet, SHEET_W, SHEET_H } from "./Sheet";

export const Root: React.FC = () => (
  <>
    <Composition id="__COMP__" component={Short} durationInFrames={SHORT_FRAMES} fps={30} width={1080} height={1920} />
    {/* the drawing lab (references/PIPELINE.md step 6 "Drawing quality loop"): node scripts/drawlab.mjs (fast); fallback COMP=Sheet node scripts/stills.mjs out/sheet_ 0 1 */}
    <Composition id="Sheet" component={Sheet} durationInFrames={1} fps={30} width={SHEET_W} height={SHEET_H} />
  </>
);
