# STORY. Original score for this short (example: 10 s, matching the starter story.ts). Write it from the MUSIC BRIEF
# in SCRIPT.md: the groove, tempo, lead instruments and room fit THIS story and differ from the last shorts
# (learnings/shorts.md). This example: a 3/4 harp waltz in G under a clarinet tune, a vibes chord on "gift", a
# marimba run on "laugh", a harp button at the end, in a small "studio" room.
# Engine helpers: grooves.py (one-bar accompaniments: march, waltz, minuet, reel, bush, swing, habanera, shanty,
# caravan, lullaby, ragtime; rooms), band.py (Band, notes, chord, stab, sparkle); instruments: sampled.py (bowed,
# wind, struck, perc, strum, plus the old band: brass, fife, glock, snare ...). Times follow voice/words.json and
# story.ts. mixdown.py sets the music's overall level. examples/cake/audio/score.py is a full 61 s score (written
# before grooves.py: borrow its code, not its sound).
import numpy as np
import band
band.start(10.0, seed=1)   # length in seconds (= TOTAL / 30 in story.ts) and the random seed
from band import Band, notes, I, F, R, N, DUR
import grooves as G
from dsp import make_ir, convolve_st, hp, fades

TUNE = [(67, 1), (71, 1), (74, 1), (72, 2), (71, 1), (69, 2), (None, 1), (71, 1), (72, 1), (74, 1), (76, 3)]
PROG = ["G", "C", "D7", "G", "Em", "C", "D7", "G"]


def build():
    I.seed(1)
    b = Band()
    q = 60 / 150   # seconds per beat: a waltz at 150 bpm
    G.comp(b, "waltz", 0.1, q, PROG, until=9.2, vel=0.5, upper="harp")
    notes(b, I.wind, TUNE, 0.1, q, 0.55, 0.5, -0.15, 0.25, until=8.4, kind="clarinet")
    for m in (67, 71, 74, 79): b.add(I.vibes(F(m), 0.5, R, 1.4), 2.6, 0.2, 0.2, 0.35)                     # "gift"
    for i, m in enumerate((79, 81, 83, 86, 88)): b.add(I.struck(F(m), 0.6, R, 0.5, "marimba"), 8.6 + i * 0.06, 0.3, 0.2, 0.2)  # "laugh"
    for i, m in enumerate((55, 59, 62, 67, 71, 74, 79)): b.add(I.struck(F(m), 0.65, R, 1.6, "harp"), 9.3 + i * 0.03, 0.4, 0.1, 0.3)  # button
    return b


def render():
    b = build()
    ir = make_ir(**G.room("studio"))
    y = hp(b.dry + 0.9 * convolve_st(b.send, ir), 35)
    return fades(y[:, :N], 0.005, 0.6)


if __name__ == "__main__":
    from dsp import write_wav, integrated
    m = render(); print("music", round(integrated(m), 1), "LUFS, peak", round(float(np.abs(m).max()), 2))
    write_wav("stem_music_raw.wav", m / max(1.0, np.abs(m).max()))
