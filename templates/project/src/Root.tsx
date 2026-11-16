import React from "react";
import { Composition } from "remotion";
import { Short, SHORT_FRAMES } from "./videos/__SLUG__/engine/Short";

export const Root: React.FC = () => (
  <Composition id="__COMP__" component={Short} durationInFrames={SHORT_FRAMES} fps={30} width={1080} height={1920} />
);
