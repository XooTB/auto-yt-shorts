// ENGINE (project). The fast drawing lab for the drawing quality loop (references/PIPELINE.md step 6): renders the story's sheet files in
// ~2-4 s with esbuild + the headless Chrome Remotion already ships, without a Remotion bundle and without type checks
// (run `node_modules/.bin/tsc --noEmit -p .` once at the end, not per round).
//
//   node scripts/drawlab.mjs                 every group  -> out/lab/<group>.jpg
//   node scripts/drawlab.mjs people props    only these groups
//   node scripts/drawlab.mjs --crops         also one full-size PNG per drawing: out/lab/<group>/<nn>-<name>.png
//
// Groups: every src/videos/<slug>/sheet*.ts file is read. `sheet.ts` exports SHEET (group "sheet", or one group per
// entry `group` field); `sheet_<group>.ts` exports SHEET too (group = <group>), so parallel drawing sub-agents each own
// one sheet file and never edit the same one. A PAGES export (array of arrays) becomes groups "p0", "p1", ...
// Each group image: the reference person + every drawing at true relative size, then silhouettes, then wide-shot
// size; the page grows to fit (nothing is cut off). Prints one line per image with its size.
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawn } from "node:child_process";

const t0 = Date.now();
const args = process.argv.slice(2);
const crops = args.includes("--crops");
const want = args.filter((a) => !a.startsWith("--"));
const short = JSON.parse(fs.readFileSync("short.json", "utf8"));
const story = path.resolve("src/videos", short.slug);
const outDir = path.resolve("out/lab");
fs.mkdirSync(outDir, { recursive: true });

const files = fs.readdirSync(story).filter((f) => /^sheet(_[\w-]+)?\.ts$/.test(f)).sort();
if (!files.length) { console.error(`no sheet*.ts in ${story}`); process.exit(1); }

// the lab page: imports every sheet file, lays out each group, hands the images back as data URLs in the DOM
const rel = (f) => "./" + path.relative(outDir, path.join(story, f)).split(path.sep).join("/").replace(/\.ts$/, "");
const entry = `
import { Pen, bodyFront } from "${rel("engine/toon.ts")}";
${files.map((f, i) => `import * as S${i} from "${rel(f)}";`).join("\n")}
type It = { name: string; cw: number; ch: number; draw: (p: Pen) => void; scale?: number; group?: string };
const groups: Record<string, It[]> = {};
const add = (g: string, it: It) => (groups[g] ??= []).push(it);
const mods: [string, any][] = [${files.map((f, i) => `[${JSON.stringify(f)}, S${i}]`).join(", ")}];
for (const [f, m] of mods) {
  const own = /^sheet_(.+)\\.ts$/.exec(f)?.[1];
  if (Array.isArray(m.PAGES)) m.PAGES.forEach((pg: It[], i: number) => pg.forEach((it) => add(own ? own + i : "p" + i, it)));
  else for (const it of (m.SHEET ?? []) as It[]) add(own ?? it.group ?? "sheet", it);
}
const want: string[] = ${JSON.stringify(want)};
const REF: It = { name: "reference person", cw: 600, ch: 1000,
  draw: (p) => bodyFront(p, { jacket: "#3f6fb5", pants: "#3b3f52", boots: "#4a3426", hat: "cap", cap: "#e2453c" } as any, { mode: "stand", expr: "neutral", seed: 3 } as any) };
const W = 2400, BG = "#cfe0f0", k = 0.56, gap = 30;
const silhouette = (it: It) => {
  const c = document.createElement("canvas"); c.width = it.cw; c.height = it.ch;
  const g = c.getContext("2d")!; it.draw(new Pen(g));
  g.globalCompositeOperation = "source-in"; g.fillStyle = "#1a1420"; g.fillRect(0, 0, it.cw, it.ch);
  return c;
};
// layout pass (no drawing) to size the page, then the drawing pass
const sheet = (items: It[]) => {
  const run = (g: CanvasRenderingContext2D | null) => {
    let x = gap, y = gap, rowH = 0;
    const place = (w: number, h: number) => { if (x + w > W - gap && x > gap) { x = gap; y += rowH + gap; rowH = 0; } const at = [x, y]; x += w + gap; rowH = Math.max(rowH, h); return at; };
    const label = (s: string, lx: number, ly: number) => { if (g) { g.fillStyle = "#2a2a3a"; g.font = "bold 26px sans-serif"; g.fillText(s, lx, ly); } };
    const all = [REF, ...items];
    all.forEach((it, i) => {
      const s = k * (it.scale ?? 1), [ax, ay] = place(it.cw * s, it.ch * s + 34);
      if (g) { g.save(); g.translate(ax, ay); g.scale(s, s); it.draw(new Pen(g)); g.restore(); }
      label((i ? i + ". " : "") + it.name, ax, ay + it.ch * s + 28);
    });
    y += rowH + 2 * gap; x = gap; rowH = 0;
    label("silhouettes", gap, y + 26); y += 46;
    for (const it of all) { const s = 0.5 * k * (it.scale ?? 1), [ax, ay] = place(it.cw * s, it.ch * s); if (g) g.drawImage(silhouette(it), ax, ay, it.cw * s, it.ch * s); }
    y += rowH + 2 * gap; x = gap; rowH = 0;
    label("wide-shot size", gap, y + 26); y += 46;
    for (const it of all) { const s = 0.17 * (it.scale ?? 1), [ax, ay] = place(it.cw * s, it.ch * s); if (g) { g.save(); g.translate(ax, ay); g.scale(s, s); it.draw(new Pen(g)); g.restore(); } }
    return y + rowH + gap;
  };
  const H = Math.ceil(run(null));
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!; g.fillStyle = BG; g.fillRect(0, 0, W, H); run(g);
  return c.toDataURL("image/jpeg", 0.9);
};
const out: Record<string, unknown> = {}, errs: string[] = [];
for (const [name, items] of Object.entries(groups)) {
  if (want.length && !want.includes(name)) continue;
  try {
    out[name] = sheet(items);
    if (${crops}) out[name + "/crops"] = items.map((it) => { const c = document.createElement("canvas"); c.width = it.cw; c.height = it.ch; it.draw(new Pen(c.getContext("2d")!)); return [it.name, c.toDataURL("image/png")]; });
  } catch (e) { errs.push(name + ": " + ((e as Error).stack ?? e)); }
}
const pre = document.createElement("pre"); pre.id = "lab";
pre.textContent = JSON.stringify({ out, errs, groups: Object.keys(groups) });
document.body.appendChild(pre);
`;
const entryFile = path.join(outDir, "_entry.ts");
fs.writeFileSync(entryFile, entry);

const esbuild = path.resolve("node_modules/.bin/esbuild");
const js = path.join(outDir, "_lab.js");
execFileSync(esbuild, [entryFile, "--bundle", "--format=iife", `--outfile=${js}`, "--log-level=error"], { stdio: "inherit" });
const html = path.join(outDir, "_lab.html");
fs.writeFileSync(html, `<html><body><script src="_lab.js"></script></body></html>`);

// Chrome: the headless shell Remotion downloaded for this project (no extra install)
const shellRoot = path.resolve("node_modules/.remotion/chrome-headless-shell");
const findBin = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { const r = findBin(p); if (r) return r; } else if (e.name === "chrome-headless-shell" || e.name === "chrome-headless-shell.exe") return p; } return null; };
const chrome = process.env.LAB_CHROME || (fs.existsSync(shellRoot) && findBin(shellRoot));
if (!chrome) { console.error("no chrome-headless-shell under node_modules/.remotion: render one still once (node scripts/stills.mjs ...) so Remotion downloads it, or set LAB_CHROME"); process.exit(1); }
// --dump-dom / --screenshot hang on some machines, so drive the page over the DevTools protocol (Node's WebSocket)
const profile = fs.mkdtempSync(path.join(outDir, "_chrome-"));
const proc = spawn(chrome, ["--headless", "--no-sandbox", "--disable-gpu", "--allow-file-access-from-files", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const done = (code) => { try { proc.kill("SIGKILL"); } catch {} fs.rmSync(profile, { recursive: true, force: true }); if (code !== undefined) process.exit(code); };
const timer = setTimeout(() => { console.error("drawlab: timed out after 60 s"); done(1); }, 60000);
const port = await new Promise((ok, no) => {
  let buf = ""; proc.stderr.on("data", (d) => { buf += d; const m = /DevTools listening on ws:\/\/[^:]+:(\d+)\//.exec(buf); if (m) ok(m[1]); });
  proc.on("exit", () => no(new Error("chrome exited: " + buf.slice(-400))));
});
const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((ok) => ws.addEventListener("open", ok, { once: true }));
let id = 0; const pending = new Map();
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((ok) => { const i = ++id; pending.set(i, ok); ws.send(JSON.stringify({ id: i, method, params })); });
await send("Page.navigate", { url: "file://" + html });
let text = null;
for (let i = 0; i < 300 && text === null; i++) {
  const r = await send("Runtime.evaluate", { expression: "(document.getElementById('lab')||{}).textContent ?? null", returnByValue: true });
  text = r.result?.result?.value ?? null;
  if (text === null) await new Promise((ok) => setTimeout(ok, 100));
}
clearTimeout(timer); ws.close(); done();
if (text === null) { console.error("the lab page did not finish: a drawing threw at load. Bundle check: node_modules/.bin/tsc --noEmit -p ."); process.exit(1); }
const res = JSON.parse(text);
for (const e of res.errs) console.error("ERROR " + e);
const save = (file, url) => fs.writeFileSync(file, Buffer.from(url.split(",")[1], "base64"));
for (const [key, val] of Object.entries(res.out)) {
  if (key.endsWith("/crops")) {
    const d = path.join(outDir, key.slice(0, -6)); fs.mkdirSync(d, { recursive: true });
    val.forEach(([name, url], i) => save(path.join(d, `${String(i + 1).padStart(2, "0")}-${name.replace(/[^\w-]+/g, "_").slice(0, 40)}.png`), url));
    console.log(`${d}/ (${val.length} crops)`);
  } else { const f = path.join(outDir, key + ".jpg"); save(f, val); console.log(f); }
}
if (want.length) for (const w of want) if (!res.groups.includes(w)) console.error(`no group "${w}" (groups: ${res.groups.join(", ")})`);
console.log(`drawlab: ${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (res.errs.length) process.exit(1);
