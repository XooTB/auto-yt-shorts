"""Own-pass gate: no rebuild while the builder's own pass on the current draft is unfinished.

usage: scripts/py scripts/own_pass.py      (build.sh runs it first; exit 1 = finish the pass, then build)
A build takes many minutes and a line's faults are all in the draft already: find them all, fix them in one batch, then
rebuild once. The ketchup short (Dec 2026) rebuilt at the first fault it saw, three times in a row, and filled its own
pass only after the fourth draft; every one of those faults was in the first.
Finished = every line of out/<slug>/review/verdict_self.json is judged on the line as it looks now, with all four
answers written. Passes when there is nothing to judge yet: no pack (first build), or a pack that is not of the current
video (the last build stopped before its pack, so there is no form for what it rendered).
"""
import hashlib, json, os, sys

cfg = json.load(open("short.json"))
video, rd = cfg["output"], os.path.join("out", cfg["slug"], "review")
load = lambda n: json.load(open(os.path.join(rd, n))) if os.path.exists(os.path.join(rd, n)) else None

def sha1(path):
    h = hashlib.sha1()
    with open(path, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""): h.update(b)
    return h.hexdigest()

pack = load("pack.json")
if not pack or not os.path.exists(video): print("own pass: no draft to judge yet"); sys.exit(0)
if pack["sha1"] != sha1(video): print("own pass: the last build stopped before its review pack, nothing to judge"); sys.exit(0)
form = load("verdict_self.json") or {}
got, todo = form.get("lines", {}), []
for i, L in pack["lines"].items():
    v = got.get(i, {})
    if v.get("defects") is None or v.get("rev") != L["rev"]: todo.append(f"{i} (not judged)")
    else:
        empty = [q for q in ("plan", "action", "broken", "motion") if not str(v.get(q, "")).strip()]
        if empty: todo.append(f"{i} (no answer: {', '.join(empty)})")
if not todo and not form.get("reviewer"): todo.append('"reviewer" is empty: set it to "self"')
if todo:
    print(f"OWN PASS NOT FINISHED: {len(todo)} open in {rd}/verdict_self.json, so this build is refused.")
    print("  " + "; ".join(todo))
    print("  Look at line_NN.jpg, line_NN_key*.jpg and every line_NN_strip*.jpg of each open line, write its verdict (references/REVIEW.md),")
    print("  then fix EVERY defect you listed in one batch, check the fixes on stills, and build once.")
    sys.exit(1)
found = [i for i in pack["lines"] if got[i]["defects"]]
print(f"own pass ok: {len(pack['lines'])} lines judged" + (f"; defects listed on {', '.join(found)}: all of them should be fixed in this build" if found else ""))
