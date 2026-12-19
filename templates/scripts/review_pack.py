"""Review pack: what the independent reviewer judges, cut from the FINAL video (never from stills).

usage: scripts/py scripts/review_pack.py            (reads short.json; build.sh runs it, the draft build too)
Writes out/<slug>/review/:
  line_NN.jpg   one image per script line, 360 x 640 per frame so nothing is judged as a thumbnail:
                row 1: 4 frames across the line (10 / 37 / 63 / 90 %);
                row 2 (MOTION): 3 frames 3 apart (0.1 s) at the line's middle, so what turns, rolls, walks or
                flaps can be seen moving (stills of spread-out moments never show a wheel that does not turn)
  brief.md      per line: the words, the times, its script row and its shot-plan row (from SCRIPT.md)
  verdict_a.json, verdict_b.json  the forms two independent reviewers fill (defects + notes per line), tied to the
                video by its sha1
  answers.json  the builder's written answers ({"answers": {...}}): key "<line>/dispute" for a line where one reviewer
                lists a defect and the other none, key "<line>" for a line with notes
The reviewers are two fresh sub-agents, each with references/REVIEW.md as its whole brief (SKILL.md step 10).
deliver.sh blocks a line when BOTH reviewers list a defect on it, and when a disputed line or a note has no answer.
"""
import hashlib, json, os, re, subprocess, sys
from PIL import Image, ImageDraw

W, H = 360, 640
cfg = json.load(open("short.json"))
slug, video = cfg["slug"], cfg["output"]
out = os.path.join("out", slug, "review")
os.makedirs(out, exist_ok=True)

def sha1(path):
    h = hashlib.sha1()
    with open(path, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""): h.update(b)
    return h.hexdigest()

def fps_of(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=r_frame_rate", "-of", "csv=p=0", path],
                       capture_output=True, text=True, check=True).stdout.strip()
    a, b = r.split("/"); return float(a) / float(b)

def grab(path, f):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"select=eq(n\\,{f}),scale={W}:{H}", "-frames:v", "1",
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    return Image.frombytes("RGB", (W, H), raw)

def table(md, header_start):
    """rows of the first markdown table whose header starts with header_start, keyed by the # column"""
    lines = md.splitlines(); rows = {}; head = None
    for i, l in enumerate(lines):
        if head is None and l.strip().startswith(header_start):
            head = [c.strip() for c in l.strip().strip("|").split("|")]
            continue
        if head is not None:
            if not l.strip().startswith("|"): break
            cells = [c.strip() for c in l.strip().strip("|").split("|")]
            if cells and cells[0].isdigit(): rows[int(cells[0])] = dict(zip(head, cells))
    return rows

lines = json.load(open("voice/lines.json"))
words = json.load(open("voice/words.json"))
md = open("SCRIPT.md").read() if os.path.exists("SCRIPT.md") else ""
script = table(md, "| # | Beat")
plan = table(md, "| # | Place")
fps = fps_of(video)
brief = [f"# Review brief: {cfg['title']}", "", f"Video: `{video}` ({fps:.0f} fps). One image per line: row 1, 4 frames across the line; row 2, 3 frames 0.1 s apart (motion).",
         "Judge every line with references/REVIEW.md. Plan columns below are what must be on screen.", ""]
verdict = {"video": video, "sha1": sha1(video), "reviewer": "", "lines": {}}
for n, L in enumerate(lines, 1):
    ws = [w for w in words if w.get("line") == L["id"]]
    if not ws: print(f"no words for line {L['id']}"); continue
    s, e = ws[0]["s"], ws[-1]["e"]
    frames = [int(round((s + (e - s) * k) * fps)) for k in (0.10, 0.37, 0.63, 0.90)]
    mid = int(round((s + e) / 2 * fps)); motion = [mid - 3, mid, mid + 3]
    sheet = Image.new("RGB", (W * 4, 2 * H + 56), "black")
    d = ImageDraw.Draw(sheet)
    d.text((6, 6), f"line {n} ({L['id']}{', speaker ' + L['speaker'] if L.get('speaker') else ''})  {s:.2f}-{e:.2f} s  frames {frames}", fill="white")
    for i, f in enumerate(frames): sheet.paste(grab(video, f), (i * W, 28))
    d.text((6, H + 34), f"MOTION: frames {motion} (0.1 s apart): wheels must turn, walkers' feet move, a moving thing changes place", fill="yellow")
    for i, f in enumerate(motion): sheet.paste(grab(video, f), (i * W, H + 56))
    img = os.path.join(out, f"line_{n:02d}.jpg"); sheet.save(img, quality=88)
    sr, pr = script.get(n, {}), plan.get(n, {})
    brief += [f"## Line {n} ({L['id']}) {s:.2f}-{e:.2f} s, frames {frames[0]}-{frames[-1]} (motion {motion}): `{img}`", "",
              f"- Words: {L['text']}" + (f"  (character line, speaker **{L['speaker']}**: on screen, mouth moving, front or three-quarter)" if L.get("speaker") else ""),
              *(f"- {k}: {v}" for k, v in sr.items() if k not in ("#", "Line")),
              *(f"- Plan, {k}: {v}" for k, v in pr.items() if k != "#"), ""]
    if not pr: brief.append("- (no shot-plan row for this line in SCRIPT.md: judge from the words)\n")
    verdict["lines"][L["id"]] = {"plan": "", "action": "", "broken": "", "motion": "", "defects": None, "notes": ""}
open(os.path.join(out, "brief.md"), "w").write("\n".join(brief))
for name in ("verdict_a.json", "verdict_b.json"):
    vp = os.path.join(out, name)
    old = json.load(open(vp)) if os.path.exists(vp) else None
    if old and old.get("sha1") == verdict["sha1"]: print(f"{name} already exists for this video: kept")
    else: json.dump(verdict, open(vp, "w"), indent=1)
ap = os.path.join(out, "answers.json")
old = json.load(open(ap)) if os.path.exists(ap) else None
if not (old and old.get("sha1") == verdict["sha1"]):
    json.dump({"sha1": verdict["sha1"], "answers": {}}, open(ap, "w"), indent=1)
if os.path.exists(os.path.join(out, "verdict.json")): os.remove(os.path.join(out, "verdict.json"))   # the old single-reviewer form
print(f"review pack: {len(verdict['lines'])} lines -> {out}/ (brief.md, line_NN.jpg, verdict_a.json, verdict_b.json, answers.json).")
print("Next: two fresh reviewers in parallel, each with references/REVIEW.md and its own verdict file; then answer disputes and notes in answers.json.")
