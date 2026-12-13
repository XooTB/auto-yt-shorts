# ENGINE (same in every short). The band the story's score.py writes for: a dry bus + a reverb send, note sequences,
# brass chords and stabs, glockenspiel sparkles. Instruments come from sampled.py (real recordings, same calls as
# instruments.py). Call start(dur, seed) before importing names from this module:
#   import band; band.start(61.0, seed=1789)
#   from band import Band, notes, chord, stab, sparkle, I, F, R
import numpy as np
import sampled as I
from dsp import ns, rng, place, pan

DUR = 60.0
N = ns(DUR)
F = I.m2f
R = rng(1789)


def start(dur, seed=1789):
    """set the score length (s) and the random seed; call once, before `from band import ...`"""
    global DUR, N, R
    DUR, N, R = dur, ns(dur), rng(seed)


class Band:
    def __init__(self):
        self.dry = np.zeros((2, N)); self.send = np.zeros((2, N))
    def add(self, y, t, gain=1.0, p=0.0, rev=0.15):
        if t < 0 or t >= DUR: return
        t -= getattr(y, "lead", 0.0)
        t = max(0.0, t)
        y = pan(y, p) if np.ndim(y) == 1 else y
        place(self.dry, y, t, gain); place(self.send, y, t, gain * rev)


def notes(b, fn, seq, t, q, vel=0.6, gain=1.0, p=0.0, rev=0.2, tr=0, gate=0.9, until=None, **kw):
    """seq = [(midi or None, beats)] at q seconds per beat; sustained voices get a duration; stops at `until` (default: the end)"""
    until = DUR if until is None else until
    for m, beats in seq:
        d = beats * q
        if t >= until: break
        if m is not None:
            f = F(m + tr)
            if fn in (I.fife, I.brass) or getattr(fn, "held", False): y = fn(f, d * gate, vel, R, **kw)
            elif fn is I.pluck: y = fn(f, vel, R, **({"dur": max(0.25, d * 1.4), "bright": 0.85} | kw))
            else: y = fn(f, vel, R, **kw)
            b.add(y, t + R.normal(0, 0.003), gain, p, rev)
        t += d
    return t


def chord(b, ms, t, dur, vel, kind="horn", gain=0.16, rev=0.3):
    for m in ms: b.add(I.brass(F(m), dur, vel, R, kind), t, gain, 0.0, rev)


def stab(b, ms, t, vel=0.85, dur=0.2, gain=0.2):
    for m in ms: b.add(I.brass(F(m), dur, vel, R, "stab"), t, gain, 0.0, 0.3)


def sparkle(b, t, base=86, n=4, step=0.05, vel=0.55, gain=0.24):
    for i, d in enumerate((0, 4, 7, 12, 16, 19)[:n]): b.add(I.glock(F(base + d), vel, R), t + i * step, gain, 0.3, 0.4)

