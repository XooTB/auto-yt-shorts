"""Review pack: what the independent reviewers judge, cut from the FINAL video (never from stills).

usage: scripts/py scripts/review_pack.py            (reads short.json; build.sh runs it, the draft build too)
       REVIEW_DEBUG=1 scripts/py scripts/review_pack.py   also prints each line's pixel differences from the last pack
Writes out/<slug>/review/:
  line_NN.jpg   one image per script line, 360 x 640 per frame so nothing is judged as a thumbnail:
                row 1: 4 frames across the line (10 / 37 / 63 / 90 %);
                row 2 (MOTION): 3 frames 3 apart (0.1 s) at the line's middle, so what turns, rolls, walks or
                flaps can be seen moving (stills of spread-out moments never show a wheel that does not turn)
  line_NN_strip*.jpg  the whole line at 3 fps, from its first word to the next line (the last line: to the end of the
                video), 12 frames of 360 x 640 per sheet, each marked with its frame and the word being said: what
                happens between row 1's frames, and on the last word, is only here
  line_NN_key*.jpg  one row per action word the plan's "What moves" column quotes (on "slap"): 6 frames 0.1 s apart from
                just before the word, so a move faster than the strips' 0.33 s step is seen too
  brief.md      per line: the words, the times, its script row and its shot-plan row (from SCRIPT.md), and whether
                it is a JUDGE line (a reviewer has no verdict on it as it looks now) or carried (both judged this look)
  pack.json     the video (sha1, size), the review round, and per line its frames and its "rev": the round in which
                the line last changed (frames, words, script or plan row). sigs.npz: small copies of the 7 frames and of the
                strip's and action words' frames inside the line.
  verdict_self.json  the builder's own pass with REVIEW.md, before the reviewers (SKILL.md step 9)
  verdict_a.json, verdict_b.json  the forms two independent reviewers fill (defects + notes per line)
  answers.json  the builder's written answers ({"answers": {...}}): key "<line>/dispute" for a line where one reviewer
                lists a defect and the other none, key "<line>" for a line with notes
  rounds/rN/    the verdicts and answers of each earlier round, kept for the record
Line by line, not video by video: when a rebuild leaves a line's frames (within encoder noise), words and plan row
as they were, its verdicts and answers carry over and nobody judges it again; a line that changed is blanked in every
form and judged fresh. A new video size (the 2K final after the draft) changes every line: a full review.
deliver.sh blocks a line when BOTH reviewers list a defect on it, and when a disputed line or a note has no answer.
"""
import hashlib, json, os, re, shutil, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw
from video_frames import read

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

STEP, COLS, PER = 10, 6, 12      # strips: every 10th frame (3 fps at 30), 6 x 2 frames a sheet (shown at ~330 px each)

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
# A line counts as unchanged when every one of its 7 frames and its strip frames matches the last pack's copy within encoder noise: on
# 90 x 160 copies (each pixel the mean of a 4 x 4 block of the 360 x 640 grab) fewer than CHANGED_PX pixels differ by
# more than NOISE in any channel. Calibrated on the starter (Dec 2026): see learnings/workflow.md.
SIG_W, SIG_H, NOISE, CHANGED_PX = 90, 160, 16, 4
def same_look(a, b):
    if a is None or b is None or a.shape != b.shape: return False
    d = np.abs(a.astype(np.int16) - b.astype(np.int16)).max(axis=-1)
    return all(int((d[i] > NOISE).sum()) < CHANGED_PX for i in range(len(d)))

vsha = sha1(video)
probe = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height", "-of", "csv=p=0", video],
                       capture_output=True, text=True, check=True).stdout.strip().split(",")
size = [int(probe[0]), int(probe[1])]
pp = os.path.join(out, "pack.json"); sp = os.path.join(out, "sigs.npz")
prev = json.load(open(pp)) if os.path.exists(pp) else None
prev_sigs = dict(np.load(sp)) if prev and os.path.exists(sp) else {}
if prev and prev.get("size") != size: prev_sigs = {}   # new size (the 2K final after the draft): every line is judged fresh

# the strips: every line whole, so no fault can sit between the sampled frames
spans, sampled = {}, {}      # sampled: the 4 frames across the line and the 3 motion frames at its middle
for L in lines:
    ws = [w for w in words if w.get("line") == L["id"]]
    if not ws: continue
    s, e = ws[0]["s"], ws[-1]["e"]; mid = int(round((s + e) / 2 * fps))
    spans[L["id"]] = (int(s * fps), int(e * fps))
    sampled[L["id"]] = [int(round((s + (e - s) * k) * fps)) for k in (0.10, 0.37, 0.63, 0.90)], [mid - 3, mid, mid + 3]
# the action words: every word or phrase the plan row's "What moves" column puts in quotes, at 0.1 s steps from just before it
norm = lambda t: re.sub(r"[^a-z0-9']", "", t.lower().replace("\u2019", "'")).strip("'")
last_frame = int(float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video], capture_output=True, text=True, check=True).stdout) * fps) - 2
keys, unsaid = {i: [] for i in spans}, []
for n, L in enumerate(lines, 1):
    if L["id"] not in spans: continue
    ws = [w for w in words if w.get("line") == L["id"]]; toks = [norm(w["w"]) for w in ws]
    moves = next((v for k, v in plan.get(n, {}).items() if k.startswith("What moves")), "")
    for q in re.findall(r'["\u201c]([^"\u201c\u201d]+)["\u201d]', moves):
        for phrase in re.split(r"\.\.\.|\u2026", q):
            p = [t for t in map(norm, phrase.split()) if t]
            if not p: continue
            at = next((k for k in range(len(toks) - len(p) + 1) if toks[k:k + len(p)] == p), None)
            if at is None: unsaid.append((L["id"], phrase.strip())); continue
            f0 = int(round(ws[at]["s"] * fps)) - 3
            row = [min(max(0, f0 + 3 * k), last_frame) for k in range(6)]
            if row not in [r for _, r in keys[L["id"]]]: keys[L["id"]].append((phrase.strip(), row))
single = {f for a, b in sampled.values() for f in a + b} | {f for k in keys.values() for _, r in k for f in r}; got = {}
starts = sorted(a for a, _ in spans.values())
until = {i: next((b for b in starts if b > a), 10 ** 9) for i, (a, _) in spans.items()}
first = {i: 0 if a == starts[0] else a for i, (a, _) in spans.items()}
def said(f): return next((w["w"] for w in words if w["s"] * fps <= f <= w["e"] * fps), "")
for old in os.listdir(out):
    if re.fullmatch(r"line_\d+_(strip|key)\d*\.jpg", old): os.remove(os.path.join(out, old))
number = {L["id"]: n for n, L in enumerate(lines, 1)}
strips, strip_sig = {i: [] for i in spans}, {i: [] for i in spans}
def flush(i, cells):
    sheet = Image.new("RGB", (W * COLS, (H + 20) * -(-len(cells) // COLS)), "black"); d = ImageDraw.Draw(sheet)
    for k, (f, im) in enumerate(cells):
        x, y = k % COLS * W, k // COLS * (H + 20)
        d.text((x + 6, y + 4), f"{f}  {said(f)}", fill="yellow"); sheet.paste(im, (x, y + 20))
    name = f"line_{number[i]:02d}_strip{len(strips[i]) + 1}.jpg"
    sheet.save(os.path.join(out, name), quality=85); strips[i].append(name)
cells = {i: [] for i in spans}
for f, im in read(video, single, W, H, STEP):      # one decode for the sampled frames and the strips
    if f in single: got[f] = im
    if f % STEP: continue
    i = next((i for i in spans if first[i] <= f < until[i]), None)
    if i is None: continue
    cells[i].append((f, im))
    # the look of the line itself: not the gap after its last word, where the next shot may already be fading in
    if f <= spans[i][1]: strip_sig[i].append(np.asarray(im.resize((SIG_W, SIG_H), Image.BOX)))
    if len(cells[i]) == PER: flush(i, cells[i]); cells[i] = []
for i, c in cells.items():
    if c: flush(i, c)

new, sigs, changed, carried = {}, {}, [], []
rows = []
for n, L in enumerate(lines, 1):
    ws = [w for w in words if w.get("line") == L["id"]]
    if not ws: print(f"no words for line {L['id']}"); continue
    s, e = ws[0]["s"], ws[-1]["e"]
    frames, motion = sampled[L["id"]]
    sheet = Image.new("RGB", (W * 4, 2 * H + 56), "black")
    d = ImageDraw.Draw(sheet)
    d.text((6, 6), f"line {n} ({L['id']}{', speaker ' + L['speaker'] if L.get('speaker') else ''})  {s:.2f}-{e:.2f} s  frames {frames}", fill="white")
    grabs = []
    for i, f in enumerate(frames): g = got[f]; grabs.append(g); sheet.paste(g, (i * W, 28))
    d.text((6, H + 34), f"MOTION: frames {motion} (0.1 s apart): wheels must turn, walkers' feet move, a moving thing changes place", fill="yellow")
    for i, f in enumerate(motion): g = got[f]; grabs.append(g); sheet.paste(g, (i * W, H + 56))
    img = os.path.join(out, f"line_{n:02d}.jpg"); sheet.save(img, quality=88)
    key = keys[L["id"]]; inside = []
    for part in range(0, len(key), 3):      # 3 rows a sheet: more and the reader shrinks the frames
        block = key[part:part + 3]
        sheet = Image.new("RGB", (W * 6, (H + 20) * len(block)), "black"); d = ImageDraw.Draw(sheet)
        for y, (phrase, row) in enumerate(block):
            for x, f in enumerate(row):
                d.text((x * W + 6, y * (H + 20) + 4), f"{f}  {said(f)}" + (f"   <- plan: on \"{phrase}\"" if x == 0 else ""), fill="yellow")
                sheet.paste(got[f], (x * W, y * (H + 20) + 20))
                if f <= spans[L["id"]][1]: inside.append(np.asarray(got[f].resize((SIG_W, SIG_H), Image.BOX)))
        name = f"line_{n:02d}_key{part // 3 + 1}.jpg"
        sheet.save(os.path.join(out, name), quality=85); strips[L["id"]].insert(part // 3, name)
    sr, pr = script.get(n, {}), plan.get(n, {})
    text = hashlib.sha1(json.dumps([L.get("text"), L.get("speaker"), sr, pr], sort_keys=True).encode()).hexdigest()
    sig = np.stack([np.asarray(g.resize((SIG_W, SIG_H), Image.BOX)) for g in grabs] + strip_sig[L["id"]] + inside)
    sigs[L["id"]] = sig
    P = (prev or {}).get("lines", {}).get(L["id"])
    if os.environ.get("REVIEW_DEBUG") and prev_sigs.get(L["id"]) is not None and prev_sigs[L["id"]].shape == sig.shape:
        dd = np.abs(sig.astype(np.int16) - prev_sigs[L["id"]].astype(np.int16)).max(axis=-1)
        print(f"  debug {L['id']}: per frame max diff {[int(x.max()) for x in dd]}, px > {NOISE}: {[int((x > NOISE).sum()) for x in dd]}")
    same = bool(P) and P.get("frames") == frames + motion and P.get("text") == text and same_look(sig, prev_sigs.get(L["id"]))
    new[L["id"]] = {"n": n, "frames": frames + motion, "text": text, "rev": P["rev"] if same else None}
    (carried if same else changed).append(L["id"])
    rows.append((n, L, s, e, frames, motion, img, sr, pr))

last = (prev or {}).get("round", 0)
rnd = last + 1 if (changed or not prev) else last
for v in new.values():
    if v["rev"] is None: v["rev"] = rnd
pack = {"video": video, "sha1": vsha, "size": size, "round": rnd, "lines": new}

# keep the record of the round that just ended before its forms are carried over / blanked
if prev and rnd != last:
    arch = os.path.join(out, "rounds", f"r{last}"); os.makedirs(arch, exist_ok=True)
    for name in ("verdict_self.json", "verdict_a.json", "verdict_b.json", "answers.json", "pack.json", "brief.md"):
        if os.path.exists(os.path.join(out, name)): shutil.copy(os.path.join(out, name), arch)

blank = lambda r: {"plan": "", "action": "", "broken": "", "motion": "", "defects": None, "notes": "", "rev": r}
open_defects, forms = [], {}
for name in ("verdict_self.json", "verdict_a.json", "verdict_b.json"):
    vp = os.path.join(out, name)
    old = json.load(open(vp)) if os.path.exists(vp) else {}
    ol = old.get("lines", {}) if prev else {}
    vl = {}
    for i, v in new.items():
        o = ol.get(i)
        if i in carried and o and o.get("rev") == v["rev"]: vl[i] = o
        else: vl[i] = blank(v["rev"])
    who = old.get("reviewer", "") if any(x["defects"] is not None for x in vl.values()) else ""
    json.dump({"video": video, "sha1": vsha, "round": rnd, "reviewer": who, "lines": vl}, open(vp, "w"), indent=1)
    forms[name] = vl
    if name != "verdict_self.json":
        for i in carried:
            if vl[i].get("defects"): open_defects.append((i, name[8], sorted({d.get("kind", "?") for d in vl[i]["defects"]})))
# JUDGE: a line still missing a reviewer's verdict, whether it changed in this pack or in an earlier one that no
# reviewer saw (a rebuild after your own pass). Your own pass covers the lines its own form has empty.
judge = [i for i in new if forms["verdict_a.json"][i]["defects"] is None or forms["verdict_b.json"][i]["defects"] is None]
self_open = [i for i in new if forms["verdict_self.json"][i]["defects"] is None]
def rel(n): return f"line_{n:02d}.jpg"
brief = [f"# Review brief: {cfg['title']}", "", f"Video: `{video}` ({fps:.0f} fps). One image per line: row 1, 4 frames across the line; row 2, 3 frames 0.1 s apart (motion). Then its action words (`line_NN_key*.jpg`: 6 frames 0.1 s apart around each word the plan puts an action on) and its strip sheets: the whole line at 3 fps, each frame marked with its number and the word being said.",
         "Judge every line marked **JUDGE** with references/REVIEW.md. Plan columns below are what must be on screen.", "",
         f"Review round {rnd}. **Judge these lines:** {', '.join(f'{i} ({rel(new[i]['n'])})' for i in judge) or 'none'}: the lines whose entry in your verdict file is empty.",
         f"Already judged by both reviewers on these same frames, words and plan row (leave them as they are): {', '.join(i for i in new if i not in judge) or 'none'}.", ""]
for n, L, s, e, frames, motion, img, sr, pr in rows:
    tag = "**JUDGE**" if L["id"] in judge else f"carried (unchanged since round {new[L['id']]['rev']}, judged by both reviewers): do not re-judge"
    brief += [f"## Line {n} ({L['id']}) {s:.2f}-{e:.2f} s, frames {frames[0]}-{frames[-1]} (motion {motion}): `{img}`, then {', '.join(f'`{s}`' for s in strips[L['id']])}: {tag}", "",
              f"- Words: {L['text']}" + (f"  (character line, speaker **{L['speaker']}**: on screen, mouth moving, front or three-quarter)" if L.get("speaker") else ""),
              *(f"- {k}: {v}" for k, v in sr.items() if k not in ("#", "Line")),
              *(f"- Plan, {k}: {v}" for k, v in pr.items() if k != "#"), ""]
    if not pr: brief.append("- (no shot-plan row for this line in SCRIPT.md: judge from the words)\n")
open(os.path.join(out, "brief.md"), "w").write("\n".join(brief))

ap = os.path.join(out, "answers.json")
oa = json.load(open(ap)) if os.path.exists(ap) and prev else {}
orevs = oa.get("revs", {})
keep = {k: t for k, t in oa.get("answers", {}).items() if k.split("/")[0] in carried and orevs.get(k.split("/")[0]) == new[k.split("/")[0]]["rev"]}
json.dump({"sha1": vsha, "answers": keep, "revs": {i: v["rev"] for i, v in new.items()}}, open(ap, "w"), indent=1)
json.dump(pack, open(pp, "w"), indent=1)
np.savez_compressed(sp, **sigs)
if os.path.exists(os.path.join(out, "verdict.json")): os.remove(os.path.join(out, "verdict.json"))   # the old single-reviewer form

print(f"review pack, round {rnd}: {len(new)} lines -> {out}/ (brief.md, line_NN.jpg, verdict_self/a/b.json, answers.json).")
print(f"  changed since round {last}: {', '.join(changed) or 'none'}")
print(f"  reviewers judge (no verdict yet on this look): {', '.join(judge) or 'none'}")
print(f"  your own pass covers: {', '.join(self_open) or 'none'}")
if unsaid: print("  WARN the plan's \"What moves\" quotes words its line does not say (no action frames for them): " + "; ".join(f"{i} \"{q}\"" for i, q in unsaid))
unanswered = [(i, k, kinds) for i, k, kinds in open_defects if f"{i}/dispute" not in keep]
if unanswered:
    print("  WARN unchanged lines that still carry a reviewer's defect, neither fixed nor answered: " +
          "; ".join(f"{i} ({k.upper()}: {', '.join(kinds)})" for i, k, kinds in unanswered) +
          ". Every defect either reviewer lists gets fixed before the rebuild unless the frames show it is not one (then answer it).")
if judge or self_open:
    first = not any(forms["verdict_self.json"][i]["defects"] is not None for i in new)   # your own pass has never run
    if first:
        print("Next (first review): your own pass on every line (verdict_self.json, REVIEW.md) and fix what it finds BEFORE the reviewers;")
        print("      then two fresh reviewers in parallel on the JUDGE lines; then fix every defect either lists, or answer it in answers.json.")
    else:
        print("Next (verify): your own pass on its open lines AND two fresh reviewers on the JUDGE lines, all at once;")
        print("      then fix every defect any of the three lists in one batch, or answer it in answers.json.")
