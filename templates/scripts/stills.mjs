// usage: node scripts/stills.mjs <outPrefix> <frame,frame,...> [scale]   (bundles once, GPU via ANGLE, jpeg)
// The composition comes from short.json ("comp"); override with COMP=... . GL backend and temp folder come from the
// machine settings (machine.mjs; GL=... overrides).
// ENTRY=src/sandboxes/<n>/index.tsx renders a sandbox copy (look-match loop). PROPS='{"post":{"ink":false}}' for A/B stills.
import fs from "node:fs";
import path from "node:path";
import { machine, tmpDir } from "./machine.mjs";
const cfg = JSON.parse(fs.readFileSync("short.json", "utf8"));
const TMP = tmpDir(cfg.slug); fs.mkdirSync(TMP, { recursive: true }); process.env.TMPDIR = process.env.TEMP = process.env.TMP = TMP;
const { bundle } = await import("@remotion/bundler");
const { renderStill, selectComposition } = await import("@remotion/renderer");
const [prefix, frames, scale = "0.5"] = process.argv.slice(2);
const chromiumOptions = { gl: machine.GL };
// BUNDLE=<folder>: the bundle render.mjs made a moment ago in the same build
const made = process.env.BUNDLE && !process.env.ENTRY && fs.existsSync(path.join(process.env.BUNDLE, "index.html")) ? path.resolve(process.env.BUNDLE) : null;
const serveUrl = made ?? await bundle({ entryPoint: path.resolve(process.env.ENTRY || "src/index.ts"), publicDir: path.resolve("public") });
const inputProps = process.env.PROPS ? JSON.parse(process.env.PROPS) : {};
const comp = process.env.COMP || cfg.comp;
const composition = await selectComposition({ serveUrl, id: comp, chromiumOptions, inputProps });
const onBrowserLog = (l) => { if (process.env.LOGALL || l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 400)); };
// WORKERS stills at a time; each one still gets its own fresh browser, page and world
const queue = frames.split(",").map(Number);
const worker = async () => { while (queue.length) {
  const f = queue.shift();
  const t0 = Date.now();
  await renderStill({ composition, serveUrl, frame: f, output: `${prefix}${f}.jpg`, imageFormat: "jpeg", jpegQuality: 88, scale: Number(scale), inputProps,
    chromiumOptions, timeoutInMilliseconds: 240000, onBrowserLog });
  console.log("still", f, ((Date.now() - t0) / 1000).toFixed(1) + "s");
} };
await Promise.all(Array.from({ length: Math.max(1, Math.min(machine.WORKERS, queue.length)) }, worker));
if (!made) fs.rmSync(serveUrl, { recursive: true, force: true });
