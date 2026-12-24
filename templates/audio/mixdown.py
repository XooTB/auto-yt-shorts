# ENGINE (same in every short). Final mix: voice (light compression) + the story's score.py (sampled band, ducked
# 3 dB under speech) + its fx.py (SFX stem). Standard balance of the style: music about -10 LU and effects about
# -12 LU under the voice. Master to -15 LUFS, look-ahead limiter <= -1.2 dBTP, exactly the score's length (score.DUR)
# at 48 kHz / stereo / 24-bit. Writes mix.wav, stem_*.wav and cues.md (title from ../short.json).
# The score and the effects render side by side, each in its own process, and each stem is kept in audio/_cache/ with the
# hash of every project file its render read (score.py / fx.py, the engine modules, words.json ...): it renders again only
# when one of them changed. A picture-only rebuild reuses both. FRESH=1 renders both anyway.
# Run:  scripts/py audio/mixdown.py   (the machine's Python, from the machine config)
import hashlib, json, os, subprocess, sys
import numpy as np
from scipy import ndimage, signal
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from dsp import SR, ns, st, dbg, read_wav, write_wav, integrated, momentary_max, true_peak, lra, compress

ROOT, CACHE = os.path.dirname(HERE), os.path.join(HERE, "_cache")
DUR = N = None      # the score's length: main() reads it from the score's stem
_cfg = os.path.join(HERE, "..", "short.json")
TITLE = json.load(open(_cfg)).get("title", "") if os.path.exists(_cfg) else ""
TARGET, CEIL, DUCK = -15.0, -1.2, -3.0
MUSIC_LU, SFX_LU = -10.0, -12.0


def sha1(path):
    with open(path, "rb") as f: return hashlib.sha1(f.read()).hexdigest()


def setup():
    """what a stem depends on besides the project's files"""
    import scipy
    return [sys.version, np.__version__, scipy.__version__, os.environ.get("BAND", ""), os.environ.get("SHORTS_DATA", "")]


def render_stem(name):
    """child process: render score.py or fx.py, keep the stem and the list of project files it was made from"""
    read = set()
    def seen(event, args):
        if event == "open" and isinstance(args[0], (str, bytes)) and not (isinstance(args[1], str) and set(args[1]) & set("wax+")):
            read.add(os.path.abspath(os.fsdecode(args[0])))
    sys.addaudithook(seen)
    m = __import__(name); y = m.render()
    read |= {os.path.abspath(f) for f in (getattr(x, "__file__", None) for x in list(sys.modules.values())) if f}
    inside = lambda p: p.startswith(ROOT + os.sep) and "__pycache__" not in p and "node_modules" not in p and not p.startswith(CACHE)
    files = sorted(p for p in read if inside(p) and p != os.path.abspath(__file__) and os.path.isfile(p))
    meta = {"setup": setup(), "files": {os.path.relpath(p, ROOT): sha1(p) for p in files}}
    if name == "score":
        meta["dur"] = m.DUR; meta["credits"] = m.I.credits()
        meta["band"] = "real recordings (" + ", ".join(m.I.USED) + "); music box and pad synthesized" if m.I.ON else "synthesized (" + m.I.WHY + ")"
    else: meta["events"] = sorted(m.EVENTS)
    os.makedirs(CACHE, exist_ok=True); base = os.path.join(CACHE, "stem_" + name)
    if os.path.exists(base + ".json"): os.remove(base + ".json")
    np.save(base + ".npy", y)
    with open(base + ".tmp", "w") as f: json.dump(meta, f, indent=1)
    os.replace(base + ".tmp", base + ".json")      # last: a render that was stopped half way leaves no valid stem


def kept(name):
    """the stem's meta when it is still what a fresh render would give, else None"""
    base = os.path.join(CACHE, "stem_" + name)
    if os.environ.get("FRESH") == "1" or not (os.path.exists(base + ".json") and os.path.exists(base + ".npy")): return None
    with open(base + ".json") as f: meta = json.load(f)
    if meta["setup"] != setup(): return None
    for p, h in meta["files"].items():
        q = os.path.join(ROOT, p)
        if not os.path.exists(q) or sha1(q) != h: return None
    return meta


def stems():
    todo = {}
    for name, what in (("score", "score"), ("fx", "effects")):
        if kept(name): print(f"{what}: unchanged, kept from the last mix")
        else:
            print(f"rendering {what} ...", flush=True)
            # one math thread each: the score's many short dot products spend more time waking threads than adding
            # (the ketchup short's first mix: 137 s with 8 threads, 66 s with 1, the same mix.wav)
            todo[name] = subprocess.Popen([sys.executable, os.path.abspath(__file__), "--stem", name],
                                          env={**os.environ, "FRESH": "", "OPENBLAS_NUM_THREADS": "1", "OMP_NUM_THREADS": "1", "MKL_NUM_THREADS": "1"})
    failed = [n for n, p in todo.items() if p.wait() != 0]
    if failed: sys.exit(f"mixdown: {' and '.join(n + '.py' for n in failed)} failed (see above)")
    out = []
    for name in ("score", "fx"):
        base = os.path.join(CACHE, "stem_" + name)
        with open(base + ".json") as f: out += [np.load(base + ".npy"), json.load(f)]
    return out


def duck(spans, depth=DUCK, pre=0.08, post=0.12, att=0.07, rel=0.45):
    ctrl = 1000; nc = int(DUR * ctrl) + 2; va = np.zeros(nc)
    for s, e in spans: va[max(0, int((s - pre) * ctrl)): int((e + post) * ctrl)] = 1.0
    ka, kr = 1 - np.exp(-1 / (att * ctrl)), 1 - np.exp(-1 / (rel * ctrl))
    env = np.zeros(nc); e = 0.0
    for i in range(nc):
        e += (va[i] - e) * (ka if va[i] > e else kr); env[i] = e
    return np.interp(np.arange(N) / SR, np.arange(nc) / ctrl, depth * env)


def limiter(x, ceil_db=CEIL, look=0.003, rel=0.08):
    c = dbg(ceil_db); n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    La = max(1, ns(look))
    g1 = ndimage.minimum_filter1d(gr, 2 * La + 1, mode="nearest")
    g2 = g1.copy(); kr = 1 - np.exp(-1 / (rel * SR)); g = 1.0
    idx = np.flatnonzero(g1 < 1.0)
    if len(idx):
        a, b = idx[0], min(n, idx[-1] + ns(rel * 8))
        for k in range(a, b):
            g = min(g1[k], g + (1 - g) * kr); g2[k] = g
    g3 = np.minimum(ndimage.uniform_filter1d(g2, 2 * La + 1, mode="nearest"), 1.0)
    return x * g3[None, :], g3


def main():
    global DUR, N
    m, score, s, fx = stems()
    DUR = score["dur"]; N = ns(DUR)
    x, sr = read_wav(os.path.join(HERE, "..", "voice", "voice.wav")); assert sr == SR
    v = np.zeros(N); v[: min(N, x.shape[1])] = x[0][:N]
    v, comp = compress(v); v = st(v)
    words = json.load(open(os.path.join(HERE, "..", "voice", "words.json")))
    spans = []
    for w in words:
        if spans and w["s"] - spans[-1][1] < 0.3: spans[-1][1] = max(spans[-1][1], w["e"])
        else: spans.append([w["s"], w["e"]])
    Lv = integrated(v)
    m = m * dbg(duck(spans))[None, :]
    m *= dbg(Lv + MUSIC_LU - integrated(m))
    s *= dbg(Lv + SFX_LU - integrated(s))
    # no single effect may sit on top of the voice: cap the loudest moment at voice - 3 LU
    over = momentary_max(s) - (Lv - 3.0)
    if over > 0: s *= dbg(-over)
    mix = v + m + s
    G = dbg(TARGET - integrated(mix))
    out, gr = limiter(mix * G)
    for name, y in (("mix", out), ("stem_voice", v * G), ("stem_music", m * G), ("stem_sfx", s * G)):
        write_wav(os.path.join(HERE, name + ".wav"), y[:, :N])
    rep = [f"integrated {integrated(out):.2f} LUFS, true peak {true_peak(out):.2f} dBTP, LRA {lra(out):.1f} LU, limiter max reduction {20 * np.log10(gr.min()):.2f} dB",
           f"voice {integrated(v * G):.1f} LUFS | music {integrated(m * G):.1f} LUFS ({integrated(m) - Lv:+.1f} LU vs voice, ducked {DUCK} dB under speech) | sfx {integrated(s * G):.1f} LUFS ({integrated(s) - Lv:+.1f} LU), loudest effect moment {momentary_max(s) - Lv:+.1f} LU vs voice",
           f"length {out.shape[1] / SR:.3f} s, {SR} Hz, stereo, 24-bit",
           f"voice: light compression only (2:1 above {comp['thr_db']:.1f} dBFS; reduction max {comp['max_gr']:.1f} dB, mean {comp['mean_gr']:.1f} dB while speaking)",
           "band: " + score["band"]]
    rep += ["credits: " + c for c in score["credits"]]
    print("\n".join(rep))
    with open(os.path.join(HERE, "cues.md"), "w") as f:
        f.write(f"# Sound cues — {TITLE}\n\n" + "\n".join("- " + r for r in rep) + "\n\n## Effects (time s, event, gain dB before the stem gain)\n")
        for t, name, db in fx["events"]: f.write(f"- {t:6.2f}  {name}  ({db:+.0f} dB)\n")


if __name__ == "__main__":
    render_stem(sys.argv[2]) if sys.argv[1:2] == ["--stem"] else main()
