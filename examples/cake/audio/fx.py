# STORY. Synthesized sound effects for "Let Them Eat Brioche", every event on its picture frame (story.ts / cast.ts) or its
# word (voice/words.json): garden birds and a fountain, a scratching quill, wind, thunder and hail, coins stacking,
# whispers and gasps, a boiling kettle, the Bastille crowd and cannon, a fuse, poofs, paper slaps, marching feet,
# hooves and carriage wheels. Own numpy synthesis (sfx_gen.py + instruments.py).
import numpy as np
import foley
foley.start(61.0, seed=1789)
from foley import *
from foley import R, EVENTS, N, FPS
import instruments as I
import sfx_gen as S
from dsp import SR, ns, place, pan, lp, hp, bp, fades, make_ir, convolve_st, tt, widen

# picture events (frames, from story.ts): hard cuts, crossfades, glides (frame, seconds)
CUTS = [51, 274, 516, 620, 692, 727, 778, 812, 1012, 1068, 1124, 1271, 1294, 1448, 1700]
FADES = [310, 374, 476, 935, 1205, 1362, 1490, 1612]
GLIDES = [(198, 0.8), (440, 0.4), (575, 0.6), (880, 1.2), (1230, 0.4), (1556, 1.1), (1776, 1.4)]


def render():
    b = Bus()
    # ---- camera: a short whoosh on every hard cut, a softer one on every crossfade, a longer one riding each glide
    camera_whooshes(b, CUTS, FADES, GLIDES)
    b.add("flash swell", widen(S.whoosh(0.7, R, 0.5, 600, 5000, 1.0, 0.15), R), 4.1, -12, 0, 0.2)
    # ---- 1 Vienna garden: birds, the fountain, a giggle on "played with dolls"
    bed(b, "garden birds", S.bird_chirps(4.8, R, 0.8), 0.0, 4.7, -20, 0.05, 0.3)
    bed(b, "fountain", S.water_bed(4.8, R, 0.6, 1.2), 0.0, 4.7, -22, 0.05, 0.3)
    crowd(b, "girl giggles", 2.95, 3.95, 1, -15, kid=True, cheer=False, fin=0.03, fout=0.15)
    # ---- 2 Rousseau at his table: evening birds, the quill; a poof when the brioche appears
    bed(b, "evening birds", S.bird_chirps(7.6, R, 0.35, "blackbird") if True else 0, 4.6, 7.4, -24)
    scratch(b, 4.7, 6.75, -16); scratch(b, 7.95, 9.05, -17)
    b.add("bubble pop", I.pluck(I.m2f(84), 0.5, R, 0.25, 0.9), 6.79, -14, -0.3, 0.2)
    poof(b, 9.19, -13); chime(b, 9.25, -12)
    # ---- 3 Vienna: birds and the fountain again
    bed(b, "garden birds", S.bird_chirps(2.8, R, 0.9), 12.0, 2.7, -21, 0.25, 0.25)
    bed(b, "fountain", S.water_bed(2.8, R, 0.6, 1.2), 12.0, 2.7, -23, 0.25, 0.25)
    # ---- 4 the hailstorm: wind, thunder, hail on the field, the wheat goes down
    bed(b, "storm wind", S.breeze(3.8, R, 1.3, 0.35, 1300), 12.3, 3.7, -12, 0.3, 0.6)
    thunder(b, 12.45, -9); thunder(b, 14.31, -8)
    hail(b, 12.6, 15.9, 70, -14)
    b.add("wheat crunch", S.rattle(0.7, R, 90, None, True), 14.75, -10, 0, 0.1)
    # ---- 5 the bakery: street murmur, coins stack as the price climbs, the worker's coins, fourteen on the counter
    murmur(b, "Paris street murmur", 15.8, 23.1, 5, -24)
    for i in range(8): b.add("coin stacks", coin(), 15.95 + i * 0.09, -12 - R.uniform(0, 3), 0.25, 0.15, log=(i == 0))
    coins(b, "coins in hand", 17.62, 18.4, 14, -14)
    coins(b, "coins on the counter", 19.95, 20.4, 30, -12)
    # ---- 6 the family's table: an empty pocket, a stomach growl
    b.add("pocket flap", bp(R.standard_normal(ns(0.15)), 400, 3000, 1) * np.exp(-tt(0.15) / 0.04), 21.6, -15, -0.2, 0.1)
    growl(b, 22.15, -14)
    # ---- 7 the rumour: whispers hop down the line, a stab of gasps on "cake"
    whispers(b, 23.1, 24.3, -15)
    b.add("bubble pop", I.pluck(I.m2f(81), 0.5, R, 0.25, 0.9), 24.3, -13, 0.0, 0.2)
    poof(b, 24.93, -14); gasp(b, 25.4, 6, -11)
    # ---- 8 Paris boils: angry crowd and a kettle whistling over their heads
    murmur(b, "angry crowd", 25.9, 27.15, 8, -13, angry=True)
    kettle(b, 26.2, 0.95, -15)
    # ---- 9 the century: the coin tower climbs, faster and faster
    t = 29.4
    while t < 30.66: b.add("coin tower", coin(), t, -13 - R.uniform(0, 3), 0.2, 0.15, log=False); t += max(0.03, 0.14 - 0.09 * (t - 29.4))
    EVENTS.append((29.4, "coin tower stacks (accelerating until 30.66)", -13))
    gasp(b, 29.55, 2, -13)
    # ---- 10-12 the Bastille: crowd roar, cannon, prisoners' shuffle, cheers, barrels, the fuse, a boom
    crowd(b, "Bastille crowd roar", 31.0, 33.8, 14, -9, fin=0.2, fout=0.4)
    steps(b, "running feet", 31.2, 33.7, 14, -16, 0.7)
    boom(b, 32.48, -8); boom(b, 32.66, -12)
    steps(b, "prisoners shuffle", 33.5, 35.6, 4, -17, 0.9)
    crowd(b, "cheer for the prisoners", 34.0, 35.7, 8, -13, fin=0.1, fout=0.2)
    murmur(b, "crowd at the barrels", 35.7, 40.2, 6, -20)
    b.add("barrel roll", S.rattle(1.2, R, 25, None, True), 36.1, -16, 0.4, 0.15)
    for k in range(4): thud(b, 37.4 + k * 0.36, -17 - k, 80, "barrel knock")
    fuse(b, 38.75, 39.35, -16)
    boom(b, 39.35, -9, "powder puff boom"); gasp(b, 39.45, 5, -12)
    # ---- 13-14 Versailles: courtly hush, poofs on every swap, the queen's fan, sparkles
    bed(b, "garden birds", S.bird_chirps(5.0, R, 0.5), 40.15, 5.1, -24, 0.3, 0.3)
    poof(b, 41.2, -11); chime(b, 41.25, -12); poof(b, 42.42, -11); chime(b, 42.47, -11)
    for k in range(3): b.add("fan flutter", bp(R.standard_normal(ns(0.12)), 700, 3000, 1) * np.sin(np.pi * tt(0.12) / 0.12), 43.35 + k * 0.22, -19, 0.2, 0.1, log=(k == 0))
    b.add("bubble pop", I.pluck(I.m2f(84), 0.5, R, 0.25, 0.9), 44.33, -13, -0.4, 0.2)
    b.add("bubble pop", I.pluck(I.m2f(79), 0.5, R, 0.25, 0.9), 44.87, -13, 0.4, 0.2)
    thud(b, 44.99, -15, 140, "cross stamp")
    # ---- 15-16 the poster: paper slaps, poofs, a mocking laugh, then a grumbling crowd
    murmur(b, "Paris street murmur", 45.3, 49.7, 4, -24)
    for tt_ in (45.69, 46.51, 47.35): slap(b, tt_, -11)
    for tt_ in (46.51, 47.35): poof(b, tt_, -15)
    crowd(b, "mocking laugh", 47.5, 48.3, 2, -16, cheer=False, fin=0.05)
    murmur(b, "hungry crowd grumbles", 48.3, 49.75, 6, -16, angry=True)
    # ---- 17 the march: thousands of feet, the market women shout, the gate rattles
    steps(b, "marching feet", 49.6, 53.95, 22, -15, 0.5)
    crowd(b, "market women shout", 50.6, 53.9, 12, -12, hi=True, cheer=False, fin=0.3, fout=0.3)
    b.add("gate rattle", S.rattle(0.8, R, 40, None, False), 52.4, -14, 0.2, 0.2)
    # ---- 18 home as bakers: hooves, wheels, a cheering crowd; a poof as each baker's hat appears
    hooves(b, 53.9, 60.6, -15)
    b.add("carriage wheels", S.creak(6.5, R, 70, 90, scale=0.6) * 0.5, 53.9, -22, 0.2, 0.1)
    crowd(b, "Paris cheers", 53.9, 60.9, 14, -12, fin=0.4, fout=1.0)
    steps(b, "walking crowd", 53.9, 60.6, 10, -19)
    for tt_ in (56.97, 57.63, 58.61): poof(b, tt_, -11)
    chime(b, 59.6, -10)
    ir = make_ir(0.9, 5, pre=0.01, hf=1.3)
    y = hp(b.dry + 0.8 * convolve_st(b.send, ir), 40)
    return fades(y[:, :N], 0.003, 0.6)
