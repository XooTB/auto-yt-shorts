"""Render match: the final render must show what a single still of the same frame shows.

Every look check renders stills (renderStill: a fresh page, one frame, one world). The final render draws the frames
in order in long-lived pages, with a second canvas (a second world) during every crossfade. Anything that keeps state
between frames or between worlds (a module-level variable in a story file, a flag set by one shot and read by the
next, an object posed only by the last world built) looks right in every still and wrong in the video: the crumple
short lost both of its cars in every shot after the first crossfade, and every still check passed.

This script compares frames of the rendered video with fresh stills of the same frames and fails on a mismatch.

usage: scripts/py scripts/render_match.py <video.mp4> <stills dir> <shots.json> [--render]
  --render   render the stills first (node scripts/stills.mjs <dir>/m_ <frames> 0.25); otherwise reads <dir>/m_<f>.jpg
Writes <stills dir>/status.json (deliver.sh reads it) and <stills dir>/render_match.jpg (video | still | difference, one row per bad frame) and prints one line per frame.
Exit code 1 when any frame mismatches.
"""
import hashlib, json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageFilter

W, H = 270, 480
CAP = (0.62, 0.80)      # the caption band, masked out (captions are the same in both, but their edges shimmer)
LIMIT = 0.3             # % of pixels whose blurred grey value differs by more than 25 (0-255). Calibrated on the
                        # crumple short: the same frame measures 0.0 %, a missing car 2.8-51 % (mean difference
                        # alone missed it: a car at the frame edge moved the mean by only 2.5)

def frames_for(meta):
    """three frames per shot (25 / 50 / 75 %), kept 6 frames clear of the shot ends (crossfades, cuts)"""
    out = []
    for s in meta["shots"]:
        a, b = s["a"] + 6, s["b"] - 6
        if b <= a: continue
        out += sorted({int(a + (b - a) * k) for k in (0.25, 0.5, 0.75)})
    return out

def sha1(path):
    h = hashlib.sha1()
    with open(path, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""): h.update(b)
    return h.hexdigest()

def status(d, video, ok, n, bad):
    json.dump({"ok": ok, "video": video, "sha1": sha1(video), "frames": n, "mismatch": bad}, open(os.path.join(d, "status.json"), "w"))

def grab(video, f):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vf", f"select=eq(n\\,{f}),scale={W}:{H}", "-frames:v", "1",
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    return Image.frombytes("RGB", (W, H), raw)

def prep(im):
    g = np.asarray(im.convert("L").resize((W, H)).filter(ImageFilter.GaussianBlur(2)), dtype=np.float32)
    g[int(CAP[0] * H):int(CAP[1] * H)] = 0
    return g

def main():
    video, d, shots = sys.argv[1:4]
    meta = json.load(open(shots))
    fr = frames_for(meta)
    os.makedirs(d, exist_ok=True)
    if "--render" in sys.argv:
        subprocess.run(["node", "scripts/stills.mjs", os.path.join(d, "m_"), ",".join(map(str, fr)), "0.25"], check=True,
                       env={**os.environ, "PROPS": os.environ.get("PROPS", "{}")})
    bad, missing = [], 0
    for f in fr:
        p = os.path.join(d, f"m_{f}.jpg")
        if not os.path.exists(p): print(f"MISSING still {p}"); missing += 1; continue
        v, s = grab(video, f), Image.open(p).convert("RGB").resize((W, H))
        dd = np.abs(prep(v) - prep(s))
        share = float((dd > 25).mean() * 100)
        flag = share > LIMIT
        print(f"{'MISMATCH' if flag else 'ok      '} frame {f:5d}  changed {share:5.2f} %  mean {float(dd.mean()):5.1f}")
        if flag: bad.append((f, v, s))
    if missing:
        status(d, video, False, len(fr), [])
        print(f"RENDER MATCH FAILED: {missing} stills missing (run with --render)"); sys.exit(1)
    if bad:
        sheet = Image.new("RGB", (W * 3, H * len(bad)), "white")
        for i, (f, v, s) in enumerate(bad):
            sheet.paste(v, (0, i * H)); sheet.paste(s, (W, i * H))
            dd = np.abs(np.asarray(v, dtype=np.int16) - np.asarray(s, dtype=np.int16)).sum(2).clip(0, 255).astype(np.uint8)
            sheet.paste(Image.fromarray(dd).convert("RGB"), (2 * W, i * H))
        sheet.save(os.path.join(d, "render_match.jpg"), quality=85)
        status(d, video, False, len(fr), [f for f, _, _ in bad])
        print(f"RENDER MATCH FAILED: {len(bad)} of {len(fr)} frames differ from their stills -> {os.path.join(d, 'render_match.jpg')} "
              "(video | still | difference). Something keeps state between frames or worlds: see SKILL.md step 5 (no state outside the built objects).")
        sys.exit(1)
    status(d, video, True, len(fr), [])
    print(f"render match ok: {len(fr)} frames")

if __name__ == "__main__":
    main()
