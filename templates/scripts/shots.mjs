// usage: node scripts/shots.mjs   -> out/<slug>/shots.json for scripts/short_qa.py
// Reads the real timeline from src/videos/<slug>/story.ts (bundled with esbuild, which ships with Remotion): shot
// ranges, crossfade windows, the flash, and the planned discontinuities (hard cuts inside shots, 7-frame kicks) that
// QA must not flag as pops.
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";
const cfg = JSON.parse(fs.readFileSync("short.json", "utf8"));
const out = await build({ entryPoints: [path.resolve(`src/videos/${cfg.slug}/story.ts`)], bundle: true, format: "esm", platform: "node", write: false, logLevel: "error" });
const S = await import("data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64"));
const shots = S.SHOTS.map((s) => ({ id: s.id, a: s.a, b: s.b }));
const xfade = S.SHOTS.filter((s) => S.XFADE[s.id]).map((s) => [s.a - Math.floor(S.XFADE[s.id] / 2), s.a + Math.floor(S.XFADE[s.id] / 2)]);
const cuts = Object.values(S.CAMS ?? {}).flat().filter((k) => k.cut).map((k) => [k.f, k.f]);
const kicks = (S.KICKS ?? []).map(([t]) => { const f0 = Math.round(t * S.FPS); return [f0, f0 + 8]; });
const res = { shots, xfade, flash: [S.FLASH_AT, S.FLASH_AT + 4], planned: [...cuts, ...kicks] };
fs.mkdirSync(`out/${cfg.slug}`, { recursive: true });
fs.writeFileSync(`out/${cfg.slug}/shots.json`, JSON.stringify(res, null, 1));
console.log(`${shots.length} shots, ${S.TOTAL} frames, crossfades ${JSON.stringify(xfade)}, flash ${S.FLASH_AT}, ${cuts.length} cuts, ${kicks.length} kicks`);
