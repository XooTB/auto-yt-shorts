# ENGINE (same in every short). Final mix: voice (light compression) + the story's score.py (sampled band, ducked
# 3 dB under speech) + its fx.py (SFX stem). Standard balance of the style: music about -10 LU and effects about
# -12 LU under the voice. Master to -15 LUFS, look-ahead limiter <= -1.2 dBTP, exactly the score's length (score.DUR)
# at 48 kHz / stereo / 24-bit. Writes mix.wav, stem_*.wav and cues.md (title from ../short.json).
# Run:  scripts/py audio/mixdown.py   (the machine's Python, from the machine config)
import json, os, sys
import numpy as np
from scipy import ndimage, signal
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from dsp import SR, ns, st, dbg, read_wav, write_wav, integrated, momentary_max, true_peak, lra, compress
import score, fx

DUR = score.DUR
N = ns(DUR)
_cfg = os.path.join(HERE, "..", "short.json")
TITLE = json.load(open(_cfg)).get("title", "") if os.path.exists(_cfg) else ""
TARGET, CEIL, DUCK = -15.0, -1.2, -3.0
MUSIC_LU, SFX_LU = -10.0, -12.0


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
    x, sr = read_wav(os.path.join(HERE, "..", "voice", "voice.wav")); assert sr == SR
    v = np.zeros(N); v[: min(N, x.shape[1])] = x[0][:N]
    v, comp = compress(v); v = st(v)
    words = json.load(open(os.path.join(HERE, "..", "voice", "words.json")))
    spans = []
    for w in words:
        if spans and w["s"] - spans[-1][1] < 0.3: spans[-1][1] = max(spans[-1][1], w["e"])
        else: spans.append([w["s"], w["e"]])
    print("rendering score ..."); m = score.render()
    print("rendering effects ..."); s = fx.render()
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
           "band: " + ("real recordings (" + ", ".join(score.I.USED) + "); music box and pad synthesized" if score.I.ON else "synthesized (" + score.I.WHY + ")")]
    rep += ["credits: " + c for c in score.I.credits()]
    print("\n".join(rep))
    with open(os.path.join(HERE, "cues.md"), "w") as f:
        f.write(f"# Sound cues — {TITLE}\n\n" + "\n".join("- " + r for r in rep) + "\n\n## Effects (time s, event, gain dB before the stem gain)\n")
        for t, name, db in sorted(fx.EVENTS): f.write(f"- {t:6.2f}  {name}  ({db:+.0f} dB)\n")


if __name__ == "__main__":
    main()
