// ENGINE (project). The drawing lab: a "Sheet" composition that lays out the story's drawings from sheet.ts on one
// image, for the drawing quality loop (references/PIPELINE.md step 6, "Drawing quality loop"). Each entry is shown three ways:
//   1. full size, next to a reference person in the house style (the bar every drawing must meet)
//   2. as a solid silhouette (is it recognisable from the outline alone?)
//   3. at the size it will have on screen in a wide shot (does it still read on a phone?)
// Render:  node scripts/drawlab.mjs  (fast, all groups, no size limit). This composition is the slow fallback:
//          COMP=Sheet node scripts/stills.mjs out/sheet_ 0 1  -> out/sheet_0.jpg (one fixed page, sheet.ts only)
import React, { useEffect, useRef } from "react";
import { Pen, bodyFront } from "./videos/__SLUG__/engine/toon";
import { SHEET, SheetItem } from "./videos/__SLUG__/sheet";

export const SHEET_W = 2400, SHEET_H = 3000;
const BG = "#cfe0f0";
const REF: SheetItem = { name: "reference person", cw: 600, ch: 1000,
  draw: (p) => bodyFront(p, { jacket: "#3f6fb5", pants: "#3b3f52", boots: "#4a3426", hat: "cap", cap: "#e2453c" }, { mode: "stand", expr: "neutral", seed: 3 }) };

const silhouette = (it: SheetItem) => {
  const c = document.createElement("canvas"); c.width = it.cw; c.height = it.ch;
  const g = c.getContext("2d")!; it.draw(new Pen(g));
  g.globalCompositeOperation = "source-in"; g.fillStyle = "#1a1420"; g.fillRect(0, 0, it.cw, it.ch);
  return c;
};

export const Sheet: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current!.getContext("2d")!;
    g.fillStyle = BG; g.fillRect(0, 0, SHEET_W, SHEET_H);
    const items = [REF, ...SHEET];
    // 1. full size: rows of cells 560 high; every drawing scaled so a 1000-unit person is 560 px (true relative size)
    const k = 0.56, gap = 30;
    let x = gap, y = gap, rowH = 0;
    const place = (w: number, h: number) => { if (x + w > SHEET_W - gap) { x = gap; y += rowH + gap; rowH = 0; } const at = [x, y]; x += w + gap; rowH = Math.max(rowH, h); return at; };
    const label = (s: string, lx: number, ly: number) => { g.fillStyle = "#2a2a3a"; g.font = "bold 26px sans-serif"; g.fillText(s, lx, ly); };
    for (const it of items) {
      const s = k * (it.scale ?? 1), [ax, ay] = place(it.cw * s, it.ch * s + 34);
      g.save(); g.translate(ax, ay); g.scale(s, s); it.draw(new Pen(g)); g.restore();
      label(it.name, ax, ay + it.ch * s + 28);
    }
    // 2. silhouettes, half size
    y += rowH + 2 * gap; x = gap; rowH = 0;
    label("silhouettes: recognisable from the outline alone?", gap, y + 26); y += 46;
    for (const it of items) {
      const s = 0.5 * k * (it.scale ?? 1), [ax, ay] = place(it.cw * s, it.ch * s);
      g.drawImage(silhouette(it), ax, ay, it.cw * s, it.ch * s);
    }
    // 3. on-screen size in a wide shot: a person about 9 % of the frame height (1920 -> ~170 px tall)
    y += rowH + 2 * gap; x = gap; rowH = 0;
    label("wide-shot size: still reads on a phone?", gap, y + 26); y += 46;
    for (const it of items) {
      const s = 0.17 * (it.scale ?? 1), [ax, ay] = place(it.cw * s, it.ch * s);
      g.save(); g.translate(ax, ay); g.scale(s, s); it.draw(new Pen(g)); g.restore();
    }
  }, []);
  return <canvas ref={ref} width={SHEET_W} height={SHEET_H} />;
};
