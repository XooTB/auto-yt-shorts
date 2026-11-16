# ENGINE (same in every short). Synthesized sound-effect helpers the story's fx.py places on picture frames and
# words: a bus with a reverb send and an event log (cues.md), beds, coins, chimes, crowds, murmur, thuds, booms, poofs,
# quill scratches, hail, thunder, whispers, gasps, a kettle, footsteps, hooves, a fuse, paper slaps, a stomach growl,
# and camera whooshes. Own numpy synthesis (sfx_gen.py + instruments.py). Call start(dur, seed) before importing names:
#   import foley; foley.start(61.0, seed=1789)
#   from foley import *
import math
import numpy as np
import instruments as I
import sfx_gen as S
from dsp import SR, ns, rng, place, pan, lp, hp, bp, fades, make_ir, convolve_st, tt, modal, smooth_noise, widen

DUR = 60.0
N = ns(DUR)
R = rng(1789)
FPS = 30
EVENTS = []  # (t, name, gain dB) for cues.md


def start(dur, seed=1789):
    """set the length (s) and the random seed; call once, before `from foley import ...`"""
    global DUR, N, R
    DUR, N, R = dur, ns(dur), rng(seed)
    EVENTS.clear()


class Bus:
    def __init__(self):
        self.dry = np.zeros((2, N)); self.send = np.zeros((2, N))
    def add(self, name, y, t, db=0.0, p=0.0, rev=0.1, log=True):
        if t >= DUR: return
        t = max(0.0, t)
        y = pan(y, p) if np.ndim(y) == 1 else y
        g = 10 ** (db / 20)
        place(self.dry, y, t, g); place(self.send, y, t, g * rev)
        if log: EVENTS.append((round(t, 2), name, db))


def env_span(dur, fin, fout):
    n = ns(dur); e = np.ones(n)
    a, b = min(n, ns(fin)), min(n, ns(fout))
    if a: e[:a] = np.linspace(0, 1, a) ** 2
    if b: e[n - b:] *= np.linspace(1, 0, b) ** 2
    return e


def bed(b, name, y, t0, dur, db, fin=0.4, fout=0.4, rev=0.1):
    y = y[..., : ns(dur)]
    e = env_span(y.shape[-1] / SR, fin, fout)
    b.add(name, y * (e[None, :] if np.ndim(y) == 2 else e), t0, db, 0, rev)


def coin(bright=1.0):
    f = math.exp(R.uniform(math.log(3200), math.log(6400)))
    y = modal(0.22, [(f, 1.0, R.uniform(0.03, 0.07)), (f * 1.52, 0.6, 0.03), (f * 2.41, 0.35 * bright, 0.015)], R)
    t = tt(0.22)
    return y + hp(R.standard_normal(len(t)), 4000) * np.exp(-t / 0.0006) * 0.3


def coins(b, name, t0, t1, rate, db, spread=0.6):
    t = t0
    while t < t1:
        b.add(name, coin(), t, db + R.uniform(-5, 0), R.uniform(-spread, spread), 0.15, log=False)
        t += R.exponential(1 / rate)
    EVENTS.append((round(t0, 2), f"{name} ({rate}/s until {t1:.2f})", db))


def chime(b, t, db=-8.0):
    for i, m in enumerate([88, 93, 96, 100]): b.add("sparkle chime", I.glock(I.m2f(m), 0.5, R, 1.0), t + i * 0.045, db, 0.3 - 0.2 * i, 0.4, log=(i == 0))


def crowd(b, name, t0, t1, voices, db, kid=False, cheer=True, fin=0.15, fout=0.3, hi=False):
    dur = t1 - t0
    y = np.zeros((2, ns(dur + 1)))
    for v in range(voices):
        tm = R.uniform(0, 0.35)
        base = R.uniform(240, 340) if kid else (R.uniform(190, 300) if hi else R.uniform(105, 220))
        while tm < dur - 0.2:
            h = S.hurrah(R, base * R.uniform(0.95, 1.08), R.uniform(1.12, 1.25) if (kid or hi) else R.uniform(0.92, 1.12), kid)
            place(y, pan(h, R.uniform(-0.8, 0.8)), tm, R.uniform(0.5, 1.0))
            tm += len(h) / SR + R.uniform(0.05, 0.6)
    y = y[:, :ns(dur)] * env_span(dur, fin, fout)[None, :]
    b.add(name, lp(y, 5200), t0, db, 0, 0.25)
    if cheer: b.add(name + " applause", S.applause(dur, R, 24, env_span(dur, fin, fout)), t0, db - 9, 0, 0.2, log=False)


def murmur(b, name, t0, t1, voices, db, angry=False):
    dur = t1 - t0
    y = np.zeros((2, ns(dur)))
    for v in range(voices):
        y += pan(S.babble(dur, R, R.uniform(120, 240) if angry else R.uniform(100, 210), R.uniform(1.0, 1.25) if angry else R.uniform(0.9, 1.15), rate=6.0 if angry else 4.2), R.uniform(-0.9, 0.9))
    b.add(name, lp(y, 3200 if angry else 2600) * env_span(dur, 0.3, 0.3)[None, :], t0, db, 0, 0.35)


def thud(b, t, db, f=58, name="impact thud"):
    x = tt(0.45)
    y = np.exp(-x / 0.07) * np.sin(2 * np.pi * f * (1 + 0.5 * np.exp(-x / 0.02)) * x)
    b.add(name, y, t, db, 0, 0.15)


def boom(b, t, db, name="cannon"):
    x = tt(1.6)
    y = lp(R.standard_normal(len(x)), 300) * np.exp(-x / 0.35) * 3 + np.exp(-x / 0.12) * np.sin(2 * np.pi * 45 * x) * 1.2
    y += bp(R.standard_normal(len(x)), 800, 5000, 1) * np.exp(-x / 0.02) * 0.8
    b.add(name, widen(y / np.abs(y).max(), R), t, db, 0, 0.35)


def poof(b, t, db=-12, name="poof"):
    b.add(name, widen(S.whoosh(0.45, R, 0.06, 300, 2200, 1.0, 0.15), R), t - 0.05, db, 0, 0.15)


def scratch(b, t0, t1, db):
    """quill on paper: short bandpassed noise strokes"""
    t = t0
    while t < t1:
        d = R.uniform(0.08, 0.2); x = tt(d)
        y = bp(R.standard_normal(len(x)), 2500, 7000, 1) * np.sin(np.pi * x / d) ** 2 * (0.6 + 0.4 * np.sin(2 * np.pi * R.uniform(18, 30) * x))
        b.add("quill scratch", y, t, db + R.uniform(-4, 0), -0.2, 0.1, log=False)
        t += d + R.uniform(0.02, 0.12)
    EVENTS.append((round(t0, 2), f"quill scratch until {t1:.2f}", db))


def hail(b, t0, t1, rate, db):
    t = t0
    while t < t1:
        f = R.uniform(2500, 5500)
        y = modal(0.06, [(f, 1.0, 0.012), (f * 1.7, 0.4, 0.006)], R) + hp(R.standard_normal(ns(0.06)), 3000) * np.exp(-tt(0.06) / 0.002) * 0.6
        b.add("hail", y, t, db + R.uniform(-8, 0), R.uniform(-0.9, 0.9), 0.1, log=False)
        t += R.exponential(1 / rate)
    EVENTS.append((round(t0, 2), f"hail ({rate}/s until {t1:.2f})", db))


def thunder(b, t, db):
    x = tt(3.0)
    env = np.exp(-x / 0.9) * (0.4 + 0.6 * np.abs(smooth_noise(len(x), R, 6)))
    y = lp(R.standard_normal(len(x)), 180) * env * 4 + bp(R.standard_normal(len(x)), 200, 1200, 1) * np.exp(-x / 0.15) * 1.2
    b.add("thunder", widen(y / np.abs(y).max(), R), t, db, 0, 0.3)


def whispers(b, t0, t1, db):
    t = t0
    while t < t1:
        d = R.uniform(0.25, 0.45); x = tt(d)
        y = bp(R.standard_normal(len(x)), 1800, 6500, 1) * (0.5 + 0.5 * np.abs(smooth_noise(len(x), R, 14))) * np.sin(np.pi * x / d)
        b.add("whisper", y, t, db + R.uniform(-3, 0), R.uniform(-0.8, 0.8), 0.15, log=False)
        t += d * 0.7
    EVENTS.append((round(t0, 2), f"whispers until {t1:.2f}", db))


def gasp(b, t, n, db):
    for k in range(n): b.add("gasp", S.whoa(R, R.uniform(140, 260), 0.4), t + R.uniform(0, 0.12), db + R.uniform(-4, 0), R.uniform(-0.8, 0.8), 0.2, log=(k == 0))


def kettle(b, t, dur, db):
    x = tt(dur)
    f = 1900 + 500 * np.clip(x / 0.4, 0, 1)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.clip(x / 0.25, 0, 1) * np.clip((dur - x) / 0.2, 0, 1)
    y = y * (0.7 + 0.3 * np.sin(2 * np.pi * 7 * x)) + 0.3 * bp(R.standard_normal(len(x)), 3000, 8000, 1) * np.clip(x / 0.2, 0, 1) * np.clip((dur - x) / 0.2, 0, 1)
    b.add("kettle whistle (steam)", y, t, db, 0.1, 0.2)


def steps(b, name, t0, t1, rate, db, scuff=0.4):
    t = t0
    while t < t1:
        b.add(name, S.stroll_step(R, scuff), t, db + R.uniform(-5, 0), R.uniform(-0.7, 0.7), 0.05, log=False)
        t += (1 / rate) * R.uniform(0.6, 1.3)
    EVENTS.append((round(t0, 2), f"{name} ({rate}/s until {t1:.2f})", db))


def hooves(b, t0, t1, db):
    t = t0
    while t < t1:
        for dt in (0.0, 0.11):
            f = R.uniform(900, 1300)
            y = modal(0.12, [(f, 1.0, 0.02), (f * 0.52, 0.8, 0.03), (f * 2.3, 0.3, 0.01)], R)
            b.add("hooves", y, t + dt, db + R.uniform(-4, 0), -0.3, 0.12, log=False)
        t += 0.42
    EVENTS.append((round(t0, 2), f"hooves until {t1:.2f}", db))


def fuse(b, t0, t1, db):
    d = t1 - t0; x = tt(d)
    y = hp(R.standard_normal(len(x)), 3000) * (0.6 + 0.4 * np.abs(smooth_noise(len(x), R, 40)))
    b.add("fuse hiss", y * np.clip(x / 0.1, 0, 1), t0, db, 0.3, 0.1)


def slap(b, t, db):
    x = tt(0.18)
    y = bp(R.standard_normal(len(x)), 600, 4500, 1) * np.exp(-x / 0.025) + 0.8 * np.exp(-x / 0.04) * np.sin(2 * np.pi * 120 * x)
    b.add("paper slap", y, t, db, 0.1, 0.15)


def growl(b, t, db):
    x = tt(0.9)
    f = 70 + 30 * np.sin(2 * np.pi * 2.5 * x)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.5 + 0.5 * np.abs(smooth_noise(len(x), R, 12))) * np.sin(np.pi * x / 0.9)
    y += 0.3 * bp(R.standard_normal(len(x)), 150, 600, 1) * np.sin(np.pi * x / 0.9)
    b.add("stomach growl", y, t, db, 0.0, 0.1)



def camera_whooshes(b, cuts, fades_, glides):
    """a short whoosh on every hard cut, a softer one on every crossfade, a longer one riding each glide (frames)"""
    for f in cuts: b.add("cut whoosh", widen(S.whoosh(0.3, R, 0.09, 400, 2400, 0.8, 0.09), R), f / FPS - 0.07, -17, 0, 0.1, log=False)
    for f in fades_: b.add("fade swish", widen(S.whoosh(0.5, R, 0.25, 300, 1600, 0.9, 0.15), R), f / FPS - 0.25, -20, 0, 0.15, log=False)
    for f, d in glides: b.add("glide whoosh", widen(S.whoosh(d + 0.5, R, d * 0.5 + 0.1, 300, 1800, 0.9, 0.25), R), f / FPS - d * 0.5 - 0.1, -16, 0, 0.15)
    EVENTS.append((0.0, f"cut whooshes at frames {cuts}, fade swishes at {fades_}", -17))
