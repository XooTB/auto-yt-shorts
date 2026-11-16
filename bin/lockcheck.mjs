// usage: node bin/lockcheck.mjs <package-lock.json> <node_modules dir>
// Exit 0 when every package the lock pins is installed at exactly that version (so the engine renders the same).
import fs from "node:fs";
import path from "node:path";
const [lockFile, nm] = process.argv.slice(2);
const lock = JSON.parse(fs.readFileSync(lockFile, "utf8")).packages;
let bad = [];
for (const [k, v] of Object.entries(lock)) {
  if (!k.startsWith("node_modules/") || v.optional || v.dev) continue;
  const pj = path.join(nm, k.slice("node_modules/".length), "package.json");
  const have = fs.existsSync(pj) ? JSON.parse(fs.readFileSync(pj, "utf8")).version : "missing";
  if (have !== v.version) bad.push(`${k.slice(13)} ${have} (lock ${v.version})`);
}
if (bad.length) { console.error(`${bad.length} packages differ from the lock: ${bad.slice(0, 8).join(", ")}${bad.length > 8 ? " ..." : ""}`); process.exit(1); }
console.log("node_modules match the lock");
