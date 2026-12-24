// usage: node scripts/render.mjs <out.mp4> <scale>   the picture of the whole short, silent (build.sh muxes the sound)
// Every frame is drawn fresh, in WORKERS separate browsers side by side. The short is cut into 3 stretches per browser,
// handed out as browsers get free (some shots draw much slower than others), and joined without re-encoding. Tabs of ONE browser (Remotion's --concurrency) share one GPU process and
// wait for each other: 240 frames of the ketchup short took 54 s with 2 tabs, 32 s with 2 browsers.
// BUNDLE=<folder>: keep the bundle there, so that stills.mjs of the same build uses it too (build.sh deletes it).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { machine, tmpDir } from "./machine.mjs";
const cfg = JSON.parse(fs.readFileSync("short.json", "utf8"));
const TMP = tmpDir(cfg.slug); fs.mkdirSync(TMP, { recursive: true }); process.env.TMPDIR = process.env.TEMP = process.env.TMP = TMP;
const { bundle } = await import("@remotion/bundler");
const { renderMedia, selectComposition } = await import("@remotion/renderer");
const [output, scale = "1"] = process.argv.slice(2);
const t0 = Date.now(), secs = () => ((Date.now() - t0) / 1000).toFixed(0) + " s";
const keep = process.env.BUNDLE;
if (keep) fs.rmSync(keep, { recursive: true, force: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public"), ...(keep ? { outDir: path.resolve(keep) } : {}) });
const chromiumOptions = { gl: machine.GL };
const composition = await selectComposition({ serveUrl, id: cfg.comp, chromiumOptions });
const total = composition.durationInFrames, browsers = Math.max(1, machine.WORKERS);
const n = browsers === 1 ? 1 : Math.max(1, Math.min(browsers * 3, Math.floor(total / 60)));
console.log(`bundled (${secs()}); ${total} frames in ${n} stretches, ${browsers} at a time`);
const parts = Array.from({ length: n }, (_, i) => ({ a: Math.round((total * i) / n), b: Math.round((total * (i + 1)) / n) - 1, file: path.resolve(TMP, `part_${i}.mp4`) }));
const queue = [...parts];
const browser = async () => { for (let p; (p = queue.shift());) {
  await renderMedia({ composition, serveUrl, codec: "h264", crf: 16, scale: Number(scale), frameRange: [p.a, p.b], concurrency: 1, muted: true, chromiumOptions, outputLocation: p.file, logLevel: "error" });
  console.log(`frames ${p.a}-${p.b} (${secs()})`);
} };
await Promise.all(Array.from({ length: browsers }, browser));
const list = path.join(TMP, "parts.txt");
fs.writeFileSync(list, parts.map((p) => `file '${p.file.replaceAll("\\", "/").replaceAll("'", "'\\''")}'\n`).join(""));
execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", output], { stdio: "inherit" });
const got = Number(execFileSync("ffprobe", ["-v", "error", "-count_packets", "-select_streams", "v:0", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", output], { encoding: "utf8" }).trim().replace(/,$/, ""));
for (const p of parts) fs.rmSync(p.file, { force: true });
if (!keep) fs.rmSync(serveUrl, { recursive: true, force: true });
if (got !== total) { console.error(`render: ${got} frames in ${output}, expected ${total}`); process.exit(1); }
console.log(`rendered ${total} frames (${secs()})`);
