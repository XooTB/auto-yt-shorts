# BRIDGE ONLY. The story sounds of "The Bridge That Fell for a Song", moved out of the engine's sfx_gen.py: a column
# of 74 men stomping in step, the deck flexing, the chains groaning, bolts straining and snapping, a snapped chain
# whipping up, the park swing squeaking. Built on the general primitives of templates/audio/sfx_gen.py (creak,
# clink, rattle, boot, whoosh, modal ...). Re-exports all of sfx_gen, so the bridge's sfx.py imports this as G.
# A new story writes its own sounds like these in its fx.py (or a module next to it), not in the engine.
import numpy as np
from sfx_gen import *  # noqa: F401,F403  (the general foley, for `import sfx_bridge as G`)
from sfx_gen import _place_mono, WOOD, CHAIN, SMALLMETAL, stick_slip, creak, clink, rattle, boot, whoosh
from dsp import SR, ns, tt, lp, bp, resbank, smooth_noise, fades, phase, modal, pan, st, widen


def column_stomp(r, intensity=1.0, foot=0, boots=30, spread=0.007, width=0.6, boom_gain=1.0):
    """74 men landing the same foot together: ~30 audible boots with tiny timing spread + deck boom + kit jingle"""
    dur = 0.6
    out = np.zeros((2, ns(dur)))
    pre = 0.03
    for i in range(boots):
        row = i // 4
        g = r.uniform(0.6, 1.0) * 10 ** (-0.35 * row / 20)
        dt = pre + abs(r.normal(0, spread)) * (1 if r.uniform() < 0.7 else -0.6)
        x = boot(r, intensity) * g
        p = np.clip((i % 4 - 1.5) / 1.5 * width * 0.6 + r.normal(0, 0.1) + (0.05 if foot else -0.05), -1, 1)
        k = ns(max(0, dt))
        seg = pan(x, p)
        m = min(seg.shape[1], out.shape[1] - k)
        out[:, k:k + m] += seg[:, :m]
    t = tt(dur)
    boom = np.exp(-t / 0.13) * np.sin(phase(r.uniform(47, 56) * (1 + 0.25 * np.exp(-t / 0.02)))) * 2.2 * intensity * boom_gain
    out += np.roll(st(boom), ns(pre), axis=1)
    kit = rattle(0.25, r, 50, np.exp(-np.linspace(0, 1, ns(0.25)) * 3)) * 0.35
    out[:, ns(pre + 0.02): ns(pre + 0.02) + len(kit)] += widen(kit, r, 9, 0.8)
    return out, pre


def deck_flex(r, a):
    """the deck answers a footfall once it is bouncing: low flex 'whump', plank creak on the rebound, hangers rattle"""
    dur = 0.75
    n = ns(dur)
    t = np.arange(n) / SR
    whump = np.exp(-t / 0.2) * np.sin(phase(r.uniform(38, 48) * (1 - 0.12 * t))) * (1 - np.exp(-t / 0.015))
    c = creak(r.uniform(0.2, 0.32) + 0.2 * a, r, r.uniform(70, 110), r.uniform(150, 260), WOOD, rough=0.15, scale=r.uniform(0.85, 1.2))
    y = whump * 1.6
    _place_mono(y, c * (0.35 + 0.65 * a), r.uniform(0.07, 0.13))
    ratt = rattle(0.35, r, 25 + 40 * a, np.exp(-np.linspace(0, 1, ns(0.35)) * 2.5), heavy=True) * 0.3 * a
    _place_mono(y, ratt, 0.04)
    return widen(y, r, 13, 0.6)


def chain_groan(dur, r, i0=0.2, i1=1.0, rate0=22, rate1=40, beats=None, t0=0.0):
    """iron chains under rising tension: slow stick-slip through metal modes + a low moan; swells on each footfall"""
    n = ns(dur)
    t = np.arange(n) / SR
    inten = i0 + (i1 - i0) * (t / dur) ** 1.4
    am = np.full(n, 0.35)
    if beats is not None:
        for b in beats:
            u = t + t0 - (b + 0.04)
            am += np.where(u > 0, np.exp(-u / 0.22) * (1 - np.exp(-u / 0.03)), 0)
    env = np.clip(am, 0, 1.2) * inten
    rate = np.linspace(rate0, rate1, 64) * (1 + 0.1 * np.sin(np.linspace(0, 9, 64)))
    x = stick_slip(dur, rate, r, 0.2, env)
    y = resbank(x, [(f * r.uniform(0.97, 1.03), q, g) for f, q, g in CHAIN])
    moan_f = np.linspace(48, 72, n) * (1 + 0.03 * smooth_noise(n, r, 1.5))
    ph = phase(moan_f)
    moan = sum(np.sin(k * ph) / k for k in range(1, 14))
    moan = bp(moan, 180, 900, 2) * env * 0.4
    return fades(y + moan, 0.2, 0.05)


def bolt_strain(r, a=1.0, dur=0.32):
    c = creak(dur, r, r.uniform(320, 420) * (0.9 + 0.3 * a), r.uniform(520, 760) * (0.9 + 0.3 * a), SMALLMETAL,
              [(0, 0), (0.2, 1), (0.75, 0.7), (1, 0)], rough=0.1, noise=0.02)
    tick = clink(r, r.uniform(2500, 3800), 0.08) * 0.6
    y = c
    _place_mono(y, tick, 0.0)
    return y


def bolt_snap(r):
    """bolt shears: crack + two bolt halves ringing as they fly (slight Doppler drop) + release thunk + chain jolt"""
    dur = 1.6
    n = ns(dur)
    t = np.arange(n) / SR
    nz = r.standard_normal(n)
    crack = bp(nz, 900, 14000, 2) * np.exp(-t / 0.0028) * 2.2
    crack[: ns(0.0004)] += 1.5
    y = crack
    for k, (f0, dl, gl) in enumerate([(1760, 0.0, -0.07), (2090, 0.009, -0.05)]):
        g = 1 + gl * (1 - np.exp(-t / 0.35))
        ph = phase(f0 * g)
        ring = (np.exp(-t / 0.55) * np.sin(ph) + 0.55 * np.exp(-t / 0.22) * np.sin(2.756 * ph + 1)
                + 0.3 * np.exp(-t / 0.08) * np.sin(5.404 * ph + 2) + 0.12 * np.exp(-t / 0.03) * np.sin(8.933 * ph))
        ring *= 1 - np.exp(-t / 0.0015)
        y = y + np.roll(ring, ns(dl)) * (0.8 if k else 1.0)
    thunk = np.exp(-t / 0.07) * np.sin(phase(105 * (1 - 0.3 * t))) * 1.2
    y += thunk
    jolt = rattle(0.35, r, 70, np.exp(-np.linspace(0, 1, ns(0.35)) * 3), heavy=True) * 0.6
    _place_mono(y, jolt, 0.01)
    return fades(y, 0.0, 0.1)


def chain_whip(r):
    """the snapped backstay whipping up: fast swish + rattle along it + heavy clank as it flops"""
    y = whoosh(0.75, r, peak=0.07, f_lo=500, f_hi=2600, width=0.7, tail=0.18, air=0.3)
    ratt = rattle(0.6, r, 90, np.exp(-np.linspace(0, 1, ns(0.6)) * 2.2), heavy=True) * 0.5
    _place_mono(y, ratt, 0.02)
    clank = modal(0.5, [(310, 0.8, 0.09), (690, 0.6, 0.06), (1130, 0.4, 0.04), (1870, 0.25, 0.03)], r)
    clank += lp(r.standard_normal(ns(0.5)), 500) * np.exp(-tt(0.5) / 0.03) * 0.8
    _place_mono(y, np.concatenate([clank, np.zeros(ns(0.3))]) * 0.7, 0.6)
    return y


def swing_squeak(r, a=1.0, fwd=True):
    """playground swing hanger squeak through the bottom of the arc ('eee' forward, 'aww' back)"""
    d = 0.22 + 0.2 * a
    lo, hi = (520, 760) if fwd else (380, 470)
    c = creak(d, r, lo, hi, SMALLMETAL if fwd else CHAIN[2:], [(0, 0), (0.35, 1), (0.65, 1), (1, 0)], rough=0.06, noise=0.01,
              scale=r.uniform(0.9, 1.1))
    return c
