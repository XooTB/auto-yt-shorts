#!/usr/bin/env python3
"""What this run does (SKILL.md step 0): finish the short an earlier run left unfinished, or make a new one.

  python3 bin/next.py               prints one of
        RESUME <project>            an earlier run stopped midway: finish this one, from the step it names
        NEW                         nothing is unfinished: make a new short
        BUSY <project>              its files changed in the last 30 minutes, so another session is probably on it: stop
  python3 bin/next.py --now         the same, without the BUSY wait (a person knows that nothing else is running)
  python3 bin/next.py list          the unfinished shorts, changes nothing
  python3 bin/next.py start|made <project-dir>   bin/new_short.sh calls these

in_progress.txt (skill root, this machine only, not in git) has one line per short that new_short.sh started; the line
goes when uploads.log has the short. Only shorts in that file are ever resumed: older projects in the videos folder are
left alone. A short resumed TRIES times without getting a step further is set aside (kept on disk, not resumed again) so one bad short
cannot block the channel; a short that is ready to upload is never set aside.
"""
import json, os, re, subprocess, sys, time
from pathlib import Path

ROOT = Path(os.environ.get("SCHEDULE_ROOT") or Path(__file__).resolve().parent.parent)   # SCHEDULE_ROOT: tests only
FILE, LOG, LEARNED = ROOT / "in_progress.txt", ROOT / "uploads.log", ROOT / "learnings" / "shorts.md"
QUIET, TRIES = 30 * 60, 3
HEAD = "# Shorts started and not uploaded yet (bin/next.py writes this): project | setup, open or aside | step at the last resume | resumes at that step\n"
STEPS = {0: "0 (project setup)", 2: "2 (script)", 3: "3 (voice)", 4: "4 (timeline)", 5: "5 (world)", 6: "6 (characters)", 8: "8 (sound)",
         9: "9 (draft and review)", 10: "10 (final render and review)", 11: "11 (deliver, learnings)", 12: "12 (upload)"}

def load():
    rows = []
    for line in FILE.read_text(encoding="utf-8").splitlines() if FILE.exists() else []:
        if not line.strip() or line.startswith("#"): continue
        p = [x.strip() for x in line.split("|")]
        if len(p) != 4 or p[1] not in ("setup", "open", "aside") or not (p[2] + p[3]).isdigit(): sys.exit(f"next: {FILE} has a line that is not readable, fix it by hand: {line}")
        rows.append({"dir": Path(p[0]), "state": p[1], "step": int(p[2]), "tries": int(p[3])})
    return rows

def save(rows):
    tmp = FILE.with_suffix(".tmp")
    tmp.write_text(HEAD + "".join(f"{r['dir']} | {r['state']} | {r['step']} | {r['tries']}\n" for r in rows), encoding="utf-8"); os.replace(tmp, FILE)

def cfg(d):
    try: return json.loads((d / "short.json").read_text(encoding="utf-8"))
    except (OSError, ValueError): return {}

def uploaded(d):
    slug = cfg(d).get("slug")
    return bool(slug and LOG.exists() and re.search(rf"^\d{{4}}-\d\d-\d\d {re.escape(slug)} \|", LOG.read_text(encoding="utf-8"), re.M))

def step(r):
    """the step to go on from, by the files each step leaves"""
    d, c = r["dir"], cfg(r["dir"]); slug = c.get("slug", ""); src = d / "src/videos" / slug
    if r["state"] == "setup": return 0
    if (d / "out" / slug / "upload.json").exists(): return 12
    if LEARNED.exists() and any(slug and re.search(rf"\b{re.escape(w)}\b", l) for l in LEARNED.read_text(encoding="utf-8").splitlines() for w in (slug, c.get("title") or slug)) and (d / c.get("output", "?")).exists(): return 11
    if not (d / "SCRIPT.md").exists(): return 2
    if not (d / "voice/voice.wav").exists(): return 3
    for f, n in (("story.ts", 4), ("sets.ts", 5), ("roles.ts", 6), ("scenes.ts", 6)):
        if not (src / f).exists(): return n
    if not all((d / "audio" / f).exists() for f in ("score.py", "fx.py", "mix.wav")): return 8
    full = d / c.get("output", "?")
    if full.exists():
        w = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=width", "-of", "csv=p=0", str(full)], capture_output=True, text=True).stdout.strip()
        if w == str(round(1080 * c.get("finalScale", 4 / 3))): return 10
    return 9

def last_change(d):
    t = 0
    for p, dirs, files in os.walk(d):
        dirs[:] = [x for x in dirs if x != "node_modules"]
        for f in files:
            try: t = max(t, os.lstat(os.path.join(p, f)).st_mtime)
            except OSError: pass
    return t

def main():
    a = sys.argv[1:]; rows = load()
    if len(a) == 2 and a[0] in ("start", "made"):
        d = Path(a[1]).resolve(); r = next((r for r in rows if r["dir"] == d), None)
        if not r: r = {"dir": d, "step": 0, "tries": 0}; rows.append(r)
        r["state"] = "setup" if a[0] == "start" else "open"; save(rows); return
    if a not in ([], ["--now"], ["list"]): sys.exit(__doc__)
    keep = [r for r in rows if r["dir"].exists() and not uploaded(r["dir"])]      # uploaded, or deleted by a person: done with
    if a == ["list"]:
        for r in keep: print(f"{r['state']:6} {r['dir']}  step {STEPS[step(r)]}, resumed {r['tries']}x there")
        if not keep: print("nothing unfinished")
        return
    for r in [r for r in keep if r["state"] != "aside"]:                          # oldest first
        d, n = r["dir"], step(r); idle = time.time() - last_change(d)
        if idle < QUIET and a != ["--now"]:
            save(keep); print(f"BUSY {d}\nits files changed {int(idle // 60)} min ago: another session is probably working on it. Change nothing and end this run."); return
        if n != r["step"]: r["step"], r["tries"] = n, 0
        if r["tries"] >= TRIES and n != 12:
            r["state"] = "aside"; print(f"set aside: {d} was resumed {TRIES} times and never got past step {STEPS[n]}. Name it in the final message: a person has to look at it.", file=sys.stderr); continue
        r["tries"] += 1; save(keep)
        print(f"RESUME {d}\nits files reach step {STEPS[n]}, resume {r['tries']} at that step. SKILL.md \"Resuming\" says how.")
        rep = d / "out" / cfg(d).get("slug", "") / "RUN_REPORT.md"
        if rep.exists(): print(f"the last run left a report, read it first: {rep}")
        return
    save(keep); print("NEW\nnothing is unfinished: make a new short")

if __name__ == "__main__": main()
