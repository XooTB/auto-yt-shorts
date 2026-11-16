# STORY. Original score for this short (example: 10 s, matching the starter story.ts). A music-box tune over a soft
# pizzicato bass in G, a horn chord on "gift", a glockenspiel sparkle on "laugh", and a brass button at the end.
# Times follow voice/words.json and story.ts. Engine helpers: band.py (Band, notes, chord, stab, sparkle); instruments:
# sampled.py (real recordings; same calls as instruments.py). examples/cake/audio/score.py is a full 61 s score.
import numpy as np
import band
band.start(10.0, seed=1)   # length in seconds (= TOTAL / 30 in story.ts) and the random seed
from band import Band, notes, chord, stab, sparkle, I, F, R, N, DUR

I.MATCH_SYNTH = True   # gains are set per note: keep each note at its synthesized level
from dsp import make_ir, convolve_st, hp, fades

TUNE = [(79, 1), (83, 1), (86, 1), (84, 1), (83, 1), (81, 1), (79, 2), (None, 1), (81, 1), (83, 1), (84, 1), (86, 3)]
BASS = [43, 48, 50, 43]


def build():
    I.seed(1)
    b = Band()
    q = 0.45   # seconds per beat
    notes(b, I.musicbox, TUNE, 0.1, q, 0.6, 0.45, 0.1, 0.3)
    for k, m in enumerate(BASS * 2):
        b.add(I.pluck(F(m), 0.45, R, 1.0, 0.45), 0.1 + 3 * q * k, 0.6, -0.1, 0.12)
    chord(b, (55, 62, 67, 71), 2.6, 0.8, 0.65, "horn", 0.16)          # "gift"
    sparkle(b, 8.6, 86, 5)                                            # "laugh"
    stab(b, (55, 59, 62, 67, 71, 74, 79), 9.4, 0.9, 0.5, 0.18)        # button
    return b


def render():
    b = build()
    ir = make_ir(1.3, 11, pre=0.015, hf=1.2)
    y = hp(b.dry + 0.9 * convolve_st(b.send, ir), 35)
    return fades(y[:, :N], 0.005, 0.6)


if __name__ == "__main__":
    from dsp import write_wav, integrated
    m = render(); print("music", round(integrated(m), 1), "LUFS, peak", round(float(np.abs(m).max()), 2))
    write_wav("stem_music_raw.wav", m / max(1.0, np.abs(m).max()))
