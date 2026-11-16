# Called by bin/style_check.sh: compares (or, with mode "update", records) the style-lock references.
#   picture: every reference frame: the share of pixels off by more than 8 levels (of 255) and the mean difference
#   sound:   the cake score and effects stems, integrated loudness and a 0.5 s loudness curve (dB)
# Same machine: everything is identical (0). Calibration: ink #030303 -> #2a2a2a (barely visible) moves 1.6 % of the
# pixels by > 8 on average over the 12 frames (up to 6.6 % on one); drift = average > 0.3 % or one frame > 2 %.
# Another GPU / driver may move a few edge pixels; if a new machine fails only slightly, look at the side-by-side
# sheet it writes (out/lock/drift_sheet.jpg in the rebuild) with the user before deciding anything.
import json, os, shutil, subprocess, sys
import numpy as np
from PIL import Image

mode, lock, run, do_pic, do_snd = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4] == "1", sys.argv[5] == "1"
AVG_PCT_MAX, FRAME_PCT_MAX, MEAN_MAX, DB_MAX, LUFS_MAX = 0.3, 2.0, 2.0, 0.5, 0.2
pcts, pairs = [], []
frames = open(os.path.join(lock, "frames.txt")).read().strip().split(",")
os.makedirs(os.path.join(lock, "frames"), exist_ok=True)
bad, report = [], []

if do_pic:
    for f in frames:
        new = os.path.join(run, "out", "lock", f"f_{f}.jpg"); ref = os.path.join(lock, "frames", f"{f}.jpg")
        if mode == "update":
            shutil.copyfile(new, ref); continue   # the exact bytes: the same machine then compares at 0
        a = np.asarray(Image.open(new).convert("RGB")).astype(int); b = np.asarray(Image.open(ref).convert("RGB")).astype(int)
        if a.shape != b.shape: bad.append(f"frame {f}: size {a.shape} vs {b.shape}"); continue
        d = np.abs(a - b); mean = d.mean(); pct = (d.max(2) > 8).mean() * 100
        pcts.append(pct); pairs.append((f, new, ref, pct))
        report.append(f"frame {f:>5}: pixels off >8: {pct:6.3f} %, mean diff {mean:.3f}")
        if mean > MEAN_MAX or pct > FRAME_PCT_MAX: bad.append(f"frame {f} ({pct:.2f} % pixels off, mean {mean:.2f})")
    if pcts and mode != "update":
        avg = float(np.mean(pcts)); report.append(f"picture: {avg:.3f} % of pixels off on average (limit {AVG_PCT_MAX} %)")
        if avg > AVG_PCT_MAX: bad.append(f"picture: {avg:.2f} % of pixels off on average")
        if any(p > 0 for p in pcts) and (bad or avg > 0):   # a sheet to judge by eye: the most-changed frames, ref | new | diff x8
            top = sorted(pairs, key=lambda x: -x[3])[:4]; tiles = []
            for f, n, r, _ in top:
                A, B = Image.open(r).convert("RGB"), Image.open(n).convert("RGB")
                D = Image.fromarray(np.clip(np.abs(np.asarray(B).astype(int) - np.asarray(A).astype(int)) * 8, 0, 255).astype("uint8"))
                row = Image.new("RGB", (A.width * 3, A.height)); [row.paste(im, (i * A.width, 0)) for i, im in enumerate((A, B, D))]; tiles.append(row)
            sheet = Image.new("RGB", (tiles[0].width, sum(t.height for t in tiles)))
            y = 0
            for t in tiles: sheet.paste(t, (0, y)); y += t.height
            out = os.path.join(run, "out", "lock", "drift_sheet.jpg"); sheet.resize((sheet.width // 2, sheet.height // 2)).save(out, quality=85)
            report.append(f"side-by-side (reference | this machine | difference x8): {out}")

if do_snd:
    code = r'''
import json, sys, numpy as np
sys.path.insert(0, "audio")
import score, fx
from dsp import SR, integrated
out = {}
for name, y in (("score", score.render()), ("fx", fx.render())):
    m = y.mean(0); w = int(SR * 0.5); n = len(m) // w
    rms = np.sqrt((m[: n * w].reshape(n, w) ** 2).mean(1) + 1e-12)
    out[name] = {"lufs": round(float(integrated(y)), 3), "curve": [round(float(v), 2) for v in 20 * np.log10(rms)]}
print(json.dumps(out))
'''
    cur = json.loads(subprocess.run([sys.executable, "-c", code], cwd=run, check=True, capture_output=True, text=True).stdout.strip().splitlines()[-1])
    ref_file = os.path.join(lock, "sound.json")
    if mode == "update":
        json.dump(cur, open(ref_file, "w"), indent=0)
    else:
        ref = json.load(open(ref_file))
        for name in ("score", "fx"):
            c, r = np.array(cur[name]["curve"]), np.array(ref[name]["curve"])
            audible = (r > -60) | (c > -60)
            dmax = float(np.abs(c - r)[audible].max()) if len(c) == len(r) and audible.any() else 99.0
            dl = abs(cur[name]["lufs"] - ref[name]["lufs"])
            report.append(f"sound {name:>5}: loudness diff {dl:.3f} LU, largest 0.5 s difference {dmax:.2f} dB")
            if dl > LUFS_MAX or dmax > DB_MAX: bad.append(f"sound {name} (loudness {dl:.2f} LU, curve {dmax:.2f} dB)")

def versions():
    v = {}
    try:
        import importlib.metadata as md
        for p in ("numpy", "scipy", "pillow", "kokoro-onnx", "faster-whisper", "onnxruntime"):
            try: v[p] = md.version(p)
            except Exception: pass
    except Exception: pass
    lib = os.environ.get("LEMO_OPUSCAR_HOME", "")
    try: v["lemo-opuscar"] = subprocess.run(["git", "-C", lib, "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip()
    except Exception: pass
    return v

if mode == "update":
    json.dump({"recorded": versions()}, open(os.path.join(lock, "deps.json"), "w"), indent=1)
    print(f"style-lock references re-recorded in {lock}: commit them together with the approved change")
    sys.exit(0)
print("\n".join(report))
dep_file = os.path.join(lock, "deps.json")
if os.path.exists(dep_file):
    rec, now = json.load(open(dep_file))["recorded"], versions()
    diff = [f"{k} {now.get(k, 'missing')} (references made with {v})" for k, v in rec.items() if now.get(k) != v]
    if diff: print("note: different library versions than the references: " + "; ".join(diff))
if bad:
    print("STYLE DRIFT:\n  " + "\n  ".join(bad)); sys.exit(1)
print("style lock: OK (same look and sound as the references)")
