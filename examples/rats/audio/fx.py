# STORY. Synthesized sound effects for "The Great Hanoi Rat Hunt" (52.7 s), every event on its picture frame
# (story.ts) or its word (voice/words.json). Engine helpers: foley.py (Bus, bed, murmur, coins, chime, poof, steps,
# thud, slap, gasp, thunder, hooves, camera_whooshes ...), generators: sfx_gen.py. The rat sounds (squeaks, claw
# patter), the slide whistle, the scissors snip, the paper tear and the sewer drips are this story's own (below).
import numpy as np
import foley
foley.start(1580 / 30, seed=1902)
from foley import *
from foley import R, EVENTS, N, FPS
import sfx_gen as S
from dsp import make_ir, convolve_st, hp, lp, bp, fades, tt, SR, smooth_noise, widen

# picture events (frames, story.ts): hard cuts, crossfades, glides (frame, seconds)
CUTS = [44, 102, 118, 148, 210, 278, 350, 376, 432, 472, 548, 580, 652, 748, 800, 842, 885, 915, 970, 1030, 1110, 1240, 1322, 1365, 1388, 1418]
FADES = [1452, 1494]
GLIDES = [(173, 0.67), (321, 0.6), (402, 0.47), (625, 0.67), (720, 0.6), (1089, 0.67), (1195, 1.0), (1540, 0.6)]
FLASH_T = 146 / FPS


# ---------------- this story's sounds ----------------
def squeak(r, base=None, dur=None, up=True):
    """a cartoon rat squeak: a thin FM chirp around 3-5 kHz that bends up (or down) and back"""
    base = base or r.uniform(2800, 4200); dur = dur or r.uniform(0.07, 0.16)
    x = tt(dur); u = x / dur
    bend = (1 + (0.35 if up else -0.25) * np.sin(np.pi * u))
    f = base * bend * (1 + 0.04 * np.sin(2 * np.pi * 38 * x))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.25 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    return y * np.sin(np.pi * u) ** 0.6 * 0.6


def squeaks(b, name, t, n, db, base=3400, spread=0.25):
    for k in range(n):
        b.add(name, squeak(R, base * R.uniform(0.85, 1.2), up=R.random() < 0.7), t + R.uniform(0, spread), db + R.uniform(-5, 0), R.uniform(-0.6, 0.6), 0.12, log=(k == 0))


def patter(b, name, t0, t1, db, rate=16.0, p=0.0):
    """tiny claws on stone: fast soft ticks"""
    t = t0
    while t < t1:
        x = tt(0.02)
        y = bp(R.standard_normal(len(x)), 2500, 9000, 1) * np.exp(-x / 0.004)
        b.add(name, y, t, db + R.uniform(-6, 0), p + R.uniform(-0.15, 0.15), 0.05, log=False)
        t += 1 / rate * R.uniform(0.6, 1.4)
    EVENTS.append((round(t0, 2), f"{name} until {t1:.2f}", db))


def slide_whistle(r, dur=0.45, f0=500, f1=1700):
    x = tt(dur); u = x / dur
    f = f0 * (f1 / f0) ** (u ** 0.8) * (1 + 0.01 * np.sin(2 * np.pi * 6 * x))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.08 * bp(r.standard_normal(len(x)), 1500, 6000, 1)
    return y * np.clip(u / 0.06, 0, 1) * np.clip((1 - u) / 0.12, 0, 1) * 0.5


def cork_pop(r):
    x = tt(0.12)
    f = 900 * np.exp(-x / 0.03) + 300
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x / 0.03) + 0.4 * bp(r.standard_normal(len(x)), 500, 4000, 1) * np.exp(-x / 0.008)) * 0.8


def snip(r):
    """scissors: two metal clicks a hair apart plus a short shear rasp"""
    out = np.zeros(ns_(0.12))
    for dt, f in ((0.0, 4200), (0.035, 3600)):
        y = S.clink(r, f, 0.05, 1.3)
        i = int(dt * SR); out[i:i + len(y)] += y[: len(out) - i]
    x = tt(0.05)
    out[: len(x)] += 0.3 * bp(r.standard_normal(len(x)), 3000, 9000, 1) * np.exp(-x / 0.015)
    return out


def ns_(d):
    return int(round(d * SR))


def tear(r, dur=0.5):
    """paper tear: crackling band noise with a falling centre"""
    x = tt(dur); u = x / dur
    n = r.standard_normal(len(x)) * (0.4 + 0.6 * (np.abs(smooth_noise(len(x), r, 90)) > 0.3))
    return bp(n, 900, 5500, 1) * np.sin(np.pi * u) ** 0.5 * 0.8


def drip(r):
    x = tt(0.18)
    f = r.uniform(900, 1500) * (1 + 1.2 * x / 0.18)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x / 0.03) * 0.5


def drips(b, t0, t1, db):
    t = t0
    while t < t1:
        b.add("sewer drip", drip(R), t, db + R.uniform(-6, 0), R.uniform(-0.7, 0.7), 0.5, log=False)
        t += R.uniform(0.25, 0.7)
    EVENTS.append((round(t0, 2), f"sewer drips until {t1:.2f}", db))


def shriek(r, t, b, db):
    """a lady's short shriek (vowel voice high up)"""
    b.add("lady shriek", S.whoa(r, 520, 0.55), t, db, -0.2, 0.2)
    b.add("lady shriek 2", S.whoa(r, 640, 0.35), t + 0.12, db - 4, -0.2, 0.2)


def render():
    b = Bus()
    camera_whooshes(b, CUTS, FADES, GLIDES)
    b.add("flash swell", widen(S.whoosh(0.7, R, 0.5, 600, 5000, 1.0, 0.15), R), FLASH_T - 0.3, -12, 0, 0.2)
    # ---- 1-4 Old Quarter street (0 - 7.0): birds, murmur, passers-by; the rat's patter, squeaks; "tail" boing
    bed(b, "street birds", S.bird_chirps(7.2, R, 0.6), 0.0, 7.0, -23, 0.05, 0.4)
    murmur(b, "market murmur", 0.0, 7.0, 5, -26)
    steps(b, "passers-by", 0.0, 1.5, 5, -22)
    patter(b, "rat patter", 1.45, 2.95, -17, 18)
    squeaks(b, "squeak healthy", 2.93, 1, -13, 3600, 0.02)
    squeaks(b, "squeak happy", 3.42, 1, -12, 4200, 0.02)
    b.add("tail stub boing", slide_whistle(R, 0.22, 900, 520), 4.3, -16, 0, 0.15)
    squeaks(b, "squeak ruin", 5.8, 1, -14, 3000, 0.02)
    # ---- 5-6 boulevard (7.0 - 11.67): birds, a distant carriage; squeaks from the gully on "love them"
    bed(b, "boulevard birds", S.bird_chirps(4.8, R, 0.5), 7.0, 4.7, -24, 0.1, 0.3)
    hooves(b, 7.1, 9.2, -30)
    squeaks(b, "gully squeaks", 10.7, 5, -15, 3800, 0.7)
    patter(b, "gully scrabble", 10.6, 11.6, -22, 22)
    # ---- 7 sewer (11.67 - 12.53): water, drips, claws on the pipe
    bed(b, "sewer water", S.water_bed(1.1, R, 0.6, 0.6), 11.6, 1.0, -22, 0.05, 0.1, 0.4)
    drips(b, 11.7, 12.5, -20)
    scratch(b, 11.75, 12.5, -18)
    # ---- 8 bath (12.53 - 14.4): pop out of the toilet + slide whistle; splash; the lady shrieks
    b.add("toilet cork pop", cork_pop(R), 12.69, -10, 0.1, 0.2)
    b.add("slide whistle up", slide_whistle(R, 0.45), 12.68, -13, 0.1, 0.2)
    b.add("toilet splash", S.bubbles(0.35, R, 40, 400, 2500), 12.7, -16, 0.1, 0.2)
    squeaks(b, "toilet squeak", 13.1, 1, -13, 3800, 0.02)
    shriek(R, 13.35, b, -11)
    # ---- 9 sewer, plague (14.4 - 15.73): drips, low rumble, a slow hiss
    bed(b, "sewer water dark", S.water_bed(1.4, R, 0.4, 0.4), 14.4, 1.35, -24, 0.05, 0.2, 0.5)
    drips(b, 14.45, 15.7, -21)
    squeaks(b, "sinister squeak", 15.0, 1, -17, 2600, 0.02)
    # ---- 10-11 workers (15.73 - 19.33): birds, shovels; on "strike" the shovels drop
    bed(b, "boulevard birds 2", S.bird_chirps(3.7, R, 0.45), 15.7, 3.6, -25, 0.1, 0.3)
    b.add("shovel clank", S.clink(R, 700, 0.25, 0.6), 18.62, -13, 0.2, 0.15)
    b.add("shovel clank 2", S.clink(R, 540, 0.3, 0.6), 18.7, -15, -0.2, 0.15)
    thud(b, 18.75, -20, 70)
    # ---- 12 poster (19.33 - 21.73): paper slap on "New plan", a coin on "one cent"; folk murmur
    slap(b, 19.38, -11)
    murmur(b, "folk gather", 19.6, 21.7, 4, -24)
    b.add("coin", coin(1.2), 20.92, -14, 0.2, 0.2); chime(b, 20.95, -18)
    # ---- 13-17 the counter and the count-up (21.73 - 30.5): murmur, tails on the desk, coins faster and faster
    murmur(b, "counter murmur", 21.7, 30.4, 6, -25)
    b.add("tail plop", S.push_thump(R), 24.42, -16, 0.1, 0.1)
    coins(b, "pay out slow", 25.0, 26.7, 2.5, -19)
    coins(b, "pay out fast", 26.8, 28.1, 7, -18)
    coins(b, "pay out flood", 28.15, 29.7, 16, -17)
    thud(b, 28.72, -13, 55, "heap whomp")
    b.add("heap rustle", S.rattle(1.0, R, 40), 28.7, -20, 0.0, 0.15)
    crowd(b, "official hurrah", 29.7, 30.4, 1, -16, cheer=True, fin=0.02)
    # ---- 18-19 the streets still full of rats (30.5 - 34.4): scurrying, squeak chorus, then hush
    patter(b, "rats scurry", 30.5, 32.3, -18, 30)
    squeaks(b, "rat chorus", 30.6, 10, -17, 3600, 1.6)
    bed(b, "eerie air", S.breeze(3.8, R, 0.5, 0.1, 500), 30.5, 3.6, -27, 0.3, 0.8)
    # ---- 20-21 snip (34.33 - 41.33): street again; snip; the rat runs off; babies squeak; sparkle
    bed(b, "street birds 2", S.bird_chirps(7.2, R, 0.5), 34.3, 7.0, -24, 0.2, 0.3)
    murmur(b, "market murmur 2", 34.3, 41.3, 4, -27)
    squeaks(b, "caught squeak", 34.6, 1, -14, 4400, 0.02)
    b.add("scissors snip", snip(R), 35.58, -10, 0.15, 0.1)
    squeaks(b, "snip squeak", 35.7, 1, -15, 3300, 0.02)
    patter(b, "rat runs off", 36.4, 37.0, -17, 20)
    squeaks(b, "babies", 38.8, 5, -16, 5200, 0.5)
    squeaks(b, "babies 2", 39.8, 4, -18, 5600, 0.6)
    chime(b, 40.6, -15)
    # ---- 22-25 the countryside (41.33 - 47.27): birds, frogs-and-insects air, a creaking cart, steps, squeaks
    bed(b, "paddy birds", S.bird_chirps(6.0, R, 0.6), 41.3, 5.95, -23, 0.1, 0.2)
    bed(b, "paddy insects", S.crickets(6.0, R, 2), 41.3, 5.95, -30, 0.2, 0.2)
    b.add("cart creak", S.creak(2.6, R, 90, 140), 41.4, -20, 0.1, 0.1)
    squeaks(b, "cart squeaks", 42.4, 3, -18, 3600, 1.0)
    steps(b, "inspector steps", 44.1, 45.5, 2.2, -18)
    squeaks(b, "farm chorus", 45.5, 14, -16, 3700, 0.8)
    patter(b, "farm scrabble", 45.5, 46.3, -21, 30)
    gasp(b, 46.28, 1, -12)
    thud(b, 46.31, -17, 60)
    # ---- 26 cancel (47.27 - 48.4): the poster torn down
    b.add("poster tear", tear(R, 0.45), 47.42, -10, 0.0, 0.15)
    # ---- 27 plague (48.4 - 49.8): storm, distant thunder
    bed(b, "storm wind", S.breeze(1.6, R, 1.0, 0.3, 700), 48.3, 1.5, -22, 0.15, 0.3)
    thunder(b, 48.6, -18)
    # ---- 28 evening (49.8 - end): crickets, the rat strolls in, one squeak on "shorter"
    bed(b, "evening crickets", S.crickets(3.0, R, 3), 49.7, 2.95, -26, 0.4, 0.5)
    patter(b, "rat stroll", 50.0, 51.2, -20, 10)
    squeaks(b, "last squeak", 51.6, 1, -14, 3900, 0.02)
    ir = make_ir(0.6, 5, pre=0.006, hf=1.6)
    y = hp(b.dry + 0.8 * convolve_st(b.send, ir), 40)
    return fades(y[:, :N], 0.003, 0.6)
