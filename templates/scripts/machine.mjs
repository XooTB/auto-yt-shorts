// The same machine settings for the Node scripts (see machine.sh): environment first, then machine.env, then defaults.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const file = process.env.CARTOON_SHORTS_ENV || path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config"), "cartoon-3d-shorts", "machine.env");
// first run on a machine: let machine.sh write the file with detected values (same detection for sh and node)
if (!fs.existsSync(file)) execFileSync("sh", ["-c", '. "$1"', "sh", path.join(path.dirname(fileURLToPath(import.meta.url)), "machine.sh")], { stdio: ["ignore", "ignore", "inherit"] });
const conf = {};
if (fs.existsSync(file)) for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(line);
  if (m) conf[m[1]] = m[2].startsWith("~") ? os.homedir() + m[2].slice(1) : m[2];
}
const get = (k, d) => process.env[k] ?? conf[k] ?? d;
export const machine = { file, GL: get("GL", "angle"), WORKERS: Number(get("WORKERS", "2")), REMOTION_TMP: get("REMOTION_TMP", "") };
/** per-project temp folder for Remotion bundles (they copy public/ and are never cleaned by Remotion) */
export const tmpDir = (slug) => (machine.REMOTION_TMP ? path.join(machine.REMOTION_TMP, slug) : path.resolve("out/remotion-tmp"));
