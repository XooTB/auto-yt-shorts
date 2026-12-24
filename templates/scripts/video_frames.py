"""Frames out of a video, all of them in ONE decode (review_pack.py, render_match.py).

Asking ffmpeg for one frame at a time decodes from the start of the video for each: on the ketchup short (Dec 2026,
2146 frames) that was 7 of the final build's 21 minutes. Never grab frames in a loop of ffmpeg calls: list them here.
"""
import subprocess
from PIL import Image

def read(path, want, w, h, step=0):
    """yields (frame, w x h RGB image) in order, for every frame in `want` and, with step, every step-th frame.
    Raises when a wanted frame is past the end of the video."""
    want = sorted(set(want))
    terms = ([f"not(mod(n\\,{step}))"] if step else []) + [f"eq(n\\,{f})" for f in want]
    # paired up as a balanced tree: a plain a+b+c+... nests one level per term and ffmpeg refuses more than 100 levels
    while len(terms) > 1: terms = [f"({'+'.join(terms[i:i + 2])})" for i in range(0, len(terms), 2)]
    pick = "".join(terms)
    if not pick: return
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", path, "-vf", f"select={pick},scale={w}:{h}", "-fps_mode", "passthrough",
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    size, k, tick = w * h * 3, 0, 0
    try:
        while len(raw := p.stdout.read(size)) == size:
            nxt = [want[k]] if k < len(want) else []
            f = min(nxt + ([tick] if step else []))
            if nxt and f == want[k]: k += 1
            if step and f == tick: tick += step
            yield f, Image.frombytes("RGB", (w, h), raw)
        if p.wait() != 0: raise RuntimeError(f"ffmpeg could not read {path}")
        if k < len(want): raise RuntimeError(f"{path} ends before frame {want[k]}")
    finally:
        if p.poll() is None: p.kill()
        p.stdout.close(); p.wait()
