#!/bin/sh
# The delivery gate: a short is uploaded only when this prints DELIVERABLE. It re-checks everything that can be
# checked by a script, on the files as they are now, so a check made before the last edit does not count.
#   sh deliver.sh              the final: full size (short.json finalScale), every gate, the learnings line
#   sh deliver.sh --preview    the gate after the draft review (SKILL.md step 9): the same checks on the half-size
#                              draft (SCALE=0.5 DRAFT=1 sh build.sh), except the full size and the learnings line. The final render
#                              (step 10) does not start until this prints PREVIEW OK.
# Each failed gate prints FAIL with what to do. Nothing here can be waived by the builder: a framing blocker that is on
# purpose is waived in story.ts FRAMING_OK with its reason (the reviewer reads it), everything else gets fixed.
cd "$(dirname "$0")"
. scripts/machine.sh
cfg() { node -p "require('./short.json').$1"; }
SLUG=$(cfg slug); OUTPUT=$(cfg output); TITLE=$(cfg title)
SKILL=${SKILL_DIR:-$HOME/.claude/skills/auto-yt-shorts}
PREVIEW=0; [ "${1:-}" = "--preview" ] && PREVIEW=1
fails=0
fail() { echo "FAIL  $1"; fails=$((fails + 1)); }
pass() { echo "ok    $1"; }

# 1. the final file exists, is newer than every story file, and is the full-size export at short.json finalScale (a draft is never delivered)
if [ ! -f "$OUTPUT" ]; then fail "no $OUTPUT: run sh build.sh"; else
  newer=$(find src/videos/"$SLUG" voice/lines.json audio -newer "$OUTPUT" -type f \( -name '*.ts' -o -name '*.tsx' -o -name '*.py' -o -name '*.json' \) 2>/dev/null | grep -v '_cache' | head -3)
  [ -n "$newer" ] && fail "story / sound files changed after the render ($newer ...): run sh build.sh again" || pass "render is newer than every story file"
  size=$(ffprobe -v error -select_streams v -show_entries stream=width,height -of csv=p=0 "$OUTPUT")
  if [ $PREVIEW = 1 ]; then w=${size%%,*}; [ "$w" -ge 540 ] && pass "draft size ($size)" || fail "$OUTPUT is $size: the draft is at least 540 wide (SCALE=0.5)"
  else want=$(node -p "const s = require('./short.json').finalScale || 4 / 3; Math.round(1080 * s) + ',' + Math.round(1920 * s)")
    [ "$size" = "$want" ] && pass "full-size export ($size)" || fail "$OUTPUT is $size, not $want: the final is the full build (sh build.sh, no SCALE)"; fi
  ffprobe -v error -select_streams a -show_entries stream=codec_name -of csv=p=0 "$OUTPUT" | grep -q . && pass "has audio" || fail "no audio track: build.sh muxes audio/mix.wav"
fi

# 2. story code keeps no module-level state (it breaks the render, not the stills)
node scripts/state_lint.mjs >/dev/null 2>&1 && pass "state lint" || fail "state lint: node scripts/state_lint.mjs"

# 3. the framing gate, run now on the current story files
node scripts/framing.mjs > "out/$SLUG/framing.txt" 2>&1 && pass "framing gate" || fail "framing gate: see out/$SLUG/framing.txt (BLOCK lines)"

# 4-6. render match, character line, independent review: checked against this exact video
"$PY" - "$SLUG" "$OUTPUT" "$TITLE" "$SKILL" "$PREVIEW" <<'PY'
import hashlib, json, os, sys
slug, output, title, skill, preview = sys.argv[1:6]
bad = 0
def fail(m):
    global bad; bad += 1; print("FAIL  " + m)
def ok(m): print("ok    " + m)
def sha1(p):
    h = hashlib.sha1()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""): h.update(b)
    return h.hexdigest()
vid = f"out/{slug}/video.mp4"
st = f"out/{slug}/match/status.json"
if not (os.path.exists(st) and os.path.exists(vid)): fail("no render match: build.sh runs it (scripts/render_match.py ... --render)")
else:
    s = json.load(open(st))
    if s.get("sha1") != sha1(vid): fail("render match is for an older render: run it again on this one")
    elif not s.get("ok"): fail(f"render match failed on frames {s.get('mismatch')}: out/{slug}/match/render_match.jpg")
    else: ok(f"render match ({s.get('frames')} frames)")
lines = json.load(open("voice/lines.json"))
spk = [l["id"] for l in lines if l.get("speaker")]
talk = open(f"src/videos/{slug}/talk.ts").read() if os.path.exists(f"src/videos/{slug}/talk.ts") else ""
if not spk: fail("no character line (lines.json speaker): every short has a snide remark")
elif not all(i in talk for i in spk): fail("talk.ts lacks a mouth track for a character line: run voice/make_voice.py")
else: ok(f"character line(s) {', '.join(spk)} with mouth tracks")
# independent review: the builder's own pass, then two fresh reviewers (references/REVIEW.md), judged line by line: a
# verdict on a line counts only if it was made on the line as it is now (pack.json "rev": the round the line last
# changed). A line blocks when BOTH reviewers list a defect on it; a line only one of them faults (disputed) and every
# line with notes needs the builder's written answer in answers.json; the builder's own pass must end with no defect.
KINDS = {"MISSING", "NO_ACTION", "FACE_CUT", "UNDER_CAPTIONS", "FLOATING", "CLIPPING", "SPEAKER", "PROFILE", "UNREADABLE", "WRONG_POSE", "SLIDING", "UNCLEAR"}
rd = f"out/{slug}/review"
load = lambda p: json.load(open(p)) if os.path.exists(p) else None
pack = load(f"{rd}/pack.json")
V = {k: load(f"{rd}/verdict_{k}.json") for k in ("self", "a", "b")}
if not os.path.exists(output) or not pack or not all(V.values()): fail("no review: scripts/py scripts/review_pack.py, then your own pass (verdict_self.json) and two fresh reviewer sub-agents (verdict_a.json, verdict_b.json) with references/REVIEW.md")
elif pack.get("sha1") != sha1(output): fail("the review pack is of an older video: scripts/py scripts/review_pack.py (it keeps the verdicts of every line that did not change), then review the JUDGE lines")
else:
    ids = [l["id"] for l in lines]; rev = {i: pack["lines"].get(i, {}).get("rev") for i in ids}
    A = load(f"{rd}/answers.json") or {}
    arev = A.get("revs", {})
    ans = {k: t for k, t in A.get("answers", {}).items() if arev.get(k.split("/")[0]) == rev.get(k.split("/")[0])}
    probs = []
    for k, v in V.items():
        L = v.get("lines", {}); who = "your own pass (verdict_self)" if k == "self" else f"verdict_{k}"
        stale = [i for i in ids if i in L and L[i].get("rev") != rev[i]]
        if set(L) != set(ids): probs.append(f"{who} covers {len(L)} of {len(ids)} lines: scripts/py scripts/review_pack.py")
        elif stale: probs.append(f"{who} judged {', '.join(stale)} on an older look: scripts/py scripts/review_pack.py")
        elif any(x.get("defects") is None for x in L.values()): probs.append(f"{who}: {', '.join(i for i in ids if L[i].get('defects') is None)} not judged (the JUDGE lines in brief.md)")
        elif not v.get("reviewer"): probs.append(f"{who} has no reviewer: not done")
        elif any(not str(x.get(q, "")).strip() for x in L.values() for q in ("plan", "action", "broken", "motion")): probs.append(f"{who}: empty plan / action / broken / motion answers")
        else:
            unknown = [d.get("kind") for x in L.values() for d in x["defects"] if d.get("kind") not in KINDS]
            if unknown: probs.append(f"{who}: unknown defect kinds {unknown} (REVIEW.md lists the kinds)")
    if not probs and V["a"]["reviewer"] == V["b"]["reviewer"]: probs.append("both verdicts name the same reviewer: two independent reviewers are needed")
    if probs:
        for m in probs: fail(m)
    else:
        Ls, La, Lb = V["self"]["lines"], V["a"]["lines"], V["b"]["lines"]
        own = [i for i in ids if Ls[i]["defects"]]
        agreed = [i for i in ids if La[i]["defects"] and Lb[i]["defects"]]
        disputed = [i for i in ids if bool(La[i]["defects"]) != bool(Lb[i]["defects"])]
        noted = [i for i in ids if str(La[i].get("notes", "")).strip() or str(Lb[i].get("notes", "")).strip()]
        said = lambda key: len(str(ans.get(key, "")).strip()) >= 20
        need = [f"{i}/dispute" for i in disputed if not said(f"{i}/dispute")] + [i for i in noted if not said(i)]
        if own:
            fail(f"your own pass lists defects on {', '.join(own)}: fix them (in the first review before the reviewers start; the line is judged again when its frames change)")
        if agreed:
            fail("both reviewers found defects: " + "; ".join(f"{i}: " + ", ".join(sorted({d['kind'] for d in La[i]['defects'] + Lb[i]['defects']})) for i in agreed) + ": fix, rebuild, review the JUDGE lines again")
        if need:
            fail(f"answers.json needs the builder's answer (20+ chars) for {', '.join(need)}: key \"<line>/dispute\" for a defect only one reviewer found (look at the frames: fix it, or say why it is not one), key \"<line>\" for the reviewers' notes")
        if not own and not agreed and not need:
            ok(f"independent review, round {pack.get('round')}: no defect both reviewers agree on ({len(disputed)} disputed, {len(noted)} noted line(s), all answered)")
sh = os.path.join(skill, "learnings", "shorts.md")
if preview == "1": pass
elif not (os.path.exists(sh) and (title in open(sh).read() or slug in open(sh).read())): fail(f"learnings/shorts.md has no line for this short ({title}): SKILL.md step 11")
else: ok("learnings/shorts.md has this short")
sys.exit(1 if bad else 0)
PY
[ $? -eq 0 ] || fails=$((fails + 1))

if [ $PREVIEW = 1 ]; then
  if [ "$fails" -eq 0 ]; then echo "PREVIEW OK: go straight on to the final render (SKILL.md step 10)"; else echo "NOT READY FOR PREVIEW: fix the FAIL lines above (rebuild the draft, review again), then sh deliver.sh --preview"; exit 1; fi
  exit 0
fi
if [ "$fails" -eq 0 ]; then echo "DELIVERABLE: $PWD/$OUTPUT"; else echo "NOT DELIVERABLE: fix the FAIL lines above, then run sh deliver.sh again"; exit 1; fi
