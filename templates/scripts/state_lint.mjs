// usage: node scripts/state_lint.mjs        (exit 1 on findings; build.sh runs it before the render)
// Story files must keep no state at module level. The engine builds one world per canvas, and a crossfade mounts a
// second canvas: buildSets() runs again, and a module-level `let cars = ...` set inside it now points at the second
// world's objects. The first world's objects are never posed again. Stills (one fresh page, one world) look right,
// the render does not: the crumple short lost both cars in every shot after its first crossfade.
// Keep handles on the objects you build (group.userData.cars = ...) and reach them through the arguments the engine
// passes (animate(sets, id, t): sets.lot.userData.cars). A pure cache that is identical for every world (a shared
// geometry, a loaded font) may stay: mark its line `// state-ok: <why>`.
import fs from "node:fs";
import path from "node:path";

const cfg = JSON.parse(fs.readFileSync("short.json", "utf8"));
const dir = path.join("src", "videos", cfg.slug);
const files = fs.readdirSync(dir).filter((f) => /\.(ts|tsx)$/.test(f)).map((f) => path.join(dir, f)); // story files only (engine/ is not scanned)
let n = 0;
for (const file of files) {
  const lines = fs.readFileSync(file, "utf8").split("\n");
  let depth = 0;
  lines.forEach((line, i) => {
    const code = line.replace(/\/\/.*$/, "").replace(/(["'`])(?:\\.|(?!\1).)*\1/g, '""');
    if (depth === 0 && /^\s*(export\s+)?(let|var)\s/.test(code) && !/state-ok:/.test(line)) {
      console.log(`STATE   ${file}:${i + 1}  ${line.trim().slice(0, 110)}`);
      n++;
    }
    for (const ch of code) { if (ch === "{") depth++; else if (ch === "}") depth = Math.max(0, depth - 1); }
  });
}
if (n) {
  console.log(`state lint: ${n} module-level variable(s) in story files. They break the render (not the stills) as soon as`
    + ` a crossfade builds a second world: store handles on the built objects (group.userData) and reach them through the`
    + ` engine's arguments, or mark a world-independent cache with // state-ok: <why>.`);
  process.exit(1);
}
console.log("state lint ok");
