# STORY. Synthesized sound effects for this short (example: 10 s, matching the starter story.ts), every event on its
# picture frame (story.ts / scenes.ts) or its word (voice/words.json). Engine helpers: foley.py (Bus, bed, crowd,
# murmur, poof, chime, steps, thud, boom, ... and camera_whooshes); generators: sfx_gen.py. examples/cake/audio/fx.py
# is a full 61 s effects track.
import numpy as np
import foley
foley.start(10.0, seed=1)   # length in seconds (= TOTAL / 30 in story.ts) and the random seed
from foley import *
from foley import R, EVENTS, N, FPS
import sfx_gen as S
from dsp import make_ir, convolve_st, hp, fades

# picture events (frames, from story.ts): hard cuts, crossfades, glides (frame, seconds)
CUTS = [75, 120, 255]
FADES = [210]
GLIDES = [(160, 1.0)]


def render():
    b = Bus()
    camera_whooshes(b, CUTS, FADES, GLIDES)
    b.add("flash swell", widen(S.whoosh(0.7, R, 0.5, 600, 5000, 1.0, 0.15), R), FLASH_T - 0.3, -12, 0, 0.2)
    # ---- 1-2 the street by day: birds, a light murmur; a poof and a chime when the gift appears
    bed(b, "street birds", S.bird_chirps(7.2, R, 0.7), 0.0, 7.0, -21, 0.05, 0.4)
    murmur(b, "street murmur", 0.0, 7.0, 4, -25)
    poof(b, 2.6, -12); chime(b, 2.65, -12)
    steps(b, "passers-by", 4.0, 7.0, 6, -19)
    # ---- 3 evening: the two laugh
    crowd(b, "laugh", 8.6, 9.8, 2, -14, cheer=False, fin=0.05)
    ir = make_ir(0.9, 5, pre=0.01, hf=1.3)
    y = hp(b.dry + 0.8 * convolve_st(b.send, ir), 40)
    return fades(y[:, :N], 0.003, 0.6)


FLASH_T = 118 / FPS   # FLASH_AT in story.ts
