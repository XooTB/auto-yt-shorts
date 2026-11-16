// usage: node scripts/stills.mjs <outPrefix> <frame,frame,...> [scale]   (bundles once, GPU via ANGLE, jpeg)
// The composition comes from short.json ("comp"); override with COMP=... . GL backend: GL=... (default angle-egl).
// ENTRY=src/sandboxes/<n>/index.tsx renders a sandbox copy (look-match loop). PROPS='{"post":{"ink":false}}' for A/B stills.
import fs from "node:fs";
import path from "node:path";
const TMP = path.resolve("out/remotion-tmp"); fs.mkdirSync(TMP, { recursive: true }); process.env.TMPDIR = process.env.TEMP = process.env.TMP = TMP;
const { bundle } = await import("@remotion/bundler");
const { renderStill, selectComposition } = await import("@remotion/renderer");
const [prefix, frames, scale = "0.5"] = process.argv.slice(2);
const chromiumOptions = { gl: process.env.GL || "angle-egl" };
const serveUrl = await bundle({ entryPoint: path.resolve(process.env.ENTRY || "src/index.ts"), publicDir: path.resolve("public") });
const inputProps = process.env.PROPS ? JSON.parse(process.env.PROPS) : {};
const comp = process.env.COMP || JSON.parse(fs.readFileSync("short.json", "utf8")).comp;
const composition = await selectComposition({ serveUrl, id: comp, chromiumOptions, inputProps });
const onBrowserLog = (l) => { if (process.env.LOGALL || l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 400)); };
for (const f of frames.split(",").map(Number)) {
  const t0 = Date.now();
  await renderStill({ composition, serveUrl, frame: f, output: `${prefix}${f}.jpg`, imageFormat: "jpeg", jpegQuality: 88, scale: Number(scale), inputProps,
    chromiumOptions, timeoutInMilliseconds: 240000, onBrowserLog });
  console.log("still", f, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
fs.rmSync(serveUrl, { recursive: true, force: true });
