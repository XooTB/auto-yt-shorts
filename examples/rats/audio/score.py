# STORY. Original score for "The Great Hanoi Rat Hunt" (52.7 s), from the music brief in SCRIPT.md:
# home sound = a sneaky 2/4 "tiptoe" groove (pizzicato bass, violin-pizz dabs, claves) under a pentatonic tune on the
# dan tranh (Vietnamese zither); the clarinet is the French official (the same tune, bright, in C major); the count-up
# is ragtime (the cakewalk craze reached Paris in 1902) gaining a layer on every count; eerie tremolo for the mystery;
# the tiptoe again, faster and minor, for the reveal; the tune falls apart for the ending. Room: tavern (small, dry).
# Times follow voice/words.json (W below = story.ts W).
import numpy as np
import band
band.start(1580 / 30, seed=1902)
from band import Band, notes, I, F, R, N, DUR
import grooves as G
from dsp import make_ir, convolve_st, hp, fades

W = dict(plan=6.41, official=7.1, toilets=13.59, plague=15.03, l06=14.46, send=15.83, strike=18.65, newPlan=19.41,
         day1=25.03, thousands=26.8, overN=28.16, twenty=28.72, working=29.72, streets=30.51, coming=33.43, l14=34.41,
         snip=35.61, brandNew=40.61, smugglers=41.92, farms=45.53, ratFarms=46.31, cancel=47.39, plague18=48.63,
         l19=49.88, shorter=51.52)

# the theme: five-note pentatonic (A minor pentatonic A C D E G); (midi, beats)
THEME = [(76, .5), (79, .5), (81, .5), (79, .5), (76, .5), (74, .5), (76, 1), (None, .5), (76, .5), (79, .5), (81, .5), (84, .5), (81, .5), (79, .5), (76, .5), (74, 1.5)]
# the official's version: same shape in C major, rising to the top
BRIGHT = [(72, .5), (74, .5), (76, .5), (79, .5), (76, .5), (74, .5), (72, 1), (None, .5), (74, .5), (76, .5), (79, .5), (81, .5), (79, .5), (84, 1.5)]
# ragtime tune (eighths, syncopated) on clarinet + xylophone
RAG = [(72, .5), (76, .25), (79, .5), (76, .25), (74, .5), (None, .5), (72, .5), (74, .25), (76, .5), (79, .25), (81, 1),
       (79, .5), (81, .25), (84, .5), (81, .25), (79, .5), (76, .5), (74, .5), (76, .25), (79, 1.25)]


def plop(b, t, m=36, gain=0.9):
    """a dry pizzicato 'plop' that ends a phrase"""
    b.add(I.struck(F(m), 0.85, R, 0.6, "contrabass_pizz"), t, gain, -0.1, 0.1)
    b.add(I.struck(F(m + 12), 0.7, R, 0.4, "cellos_pizz"), t, 0.5, 0.1, 0.1)


def build():
    I.seed(1902)
    b = Band()
    # ---- 1-2 hook (0 - 6.4): tiptoe in A minor under the dan tranh theme; hard stop on "plan"
    q = 60 / 100
    G.comp(b, "tiptoe", 0.05, q, ["Am", "Am", "Em", "Am", "Dm", "Am", "Em", "Am"], until=W["plan"] - 0.1, vel=0.5)
    notes(b, I.struck, THEME, 0.05 + 2 * q, q, 0.62, 0.55, -0.2, 0.25, until=W["plan"] - 0.2, kind="dan_tranh")
    plop(b, W["plan"])
    b.add(I.struck(F(69), 0.7, R, 1.0, "dan_tranh"), W["plan"] + 0.02, 0.45, -0.2, 0.3)
    # ---- 3-5 the official (7.1 - 14.4): tiptoe in C, the clarinet takes the theme brightly
    t0 = W["official"] - 0.05
    G.comp(b, "tiptoe", t0, q, ["C", "C", "F", "G7", "C", "Am", "F", "G7", "C", "C", "F", "G7"], until=W["l06"] - 0.15, vel=0.48, tick="woodblock")
    notes(b, I.wind, BRIGHT, t0, q, 0.6, 0.55, 0.15, 0.25, until=W["toilets"] - 0.4, kind="clarinet")
    for i, m in enumerate((79, 84, 88, 91)): b.add(I.struck(F(m), 0.6, R, 0.6, "xylophone"), W["toilets"] - 0.1 + i * 0.05, 0.28, 0.2, 0.2)  # toilet sting (with the fx slide whistle)
    # ---- 6 plague (14.46 - 15.8): groove gone; low held D minor, frame-drum heartbeat, tremolo
    b.add(I.bowed(F(38), 1.6, 0.6, R, "contrabass", 0.1), W["l06"] - 0.05, 0.6, -0.1, 0.3)
    b.add(I.bowed(F(50), 1.5, 0.5, R, "cellos", 0.1), W["l06"], 0.45, -0.2, 0.3)
    b.add(I.bowed(F(74), 1.3, 0.35, R, "violins_trem", 0.15), W["l06"] + 0.1, 0.3, 0.3, 0.35)
    for k, v in ((0, 0.8), (0.32, 0.55), (0.9, 0.7), (1.22, 0.5)): b.add(I.perc("frame_drum", "large_muted", v, R, 0.5), W["l06"] + k, 0.6, 0.0, 0.15)
    # ---- 7 workers / strike (15.83 - 18.9): light tiptoe (pizz only), a plop + bassoon blat on "strike"
    G.comp(b, "tiptoe", W["send"] - 0.05, q, ["Dm", "Am", "Dm", "E7"], until=W["strike"] - 0.12, vel=0.42, tick=None)
    plop(b, W["strike"] - 0.02, 40)
    b.add(I.wind(F(40), 0.45, 0.75, R, "bassoon"), W["strike"], 0.55, -0.1, 0.2)
    # ---- 8-12 new plan -> count-up (19.41 - 30.1): ragtime in C, one layer more on every count
    qr = 60 / 118
    t0 = W["newPlan"] - 0.03
    end = W["working"] + 0.45
    prog = ["C", "C", "G7", "C", "F", "C", "G7", "C", "C", "A7", "Dm", "G7", "C", "C", "G7", "C", "F", "F", "C", "G7", "C", "C", "G7", "C"]
    G.comp(b, "ragtime", t0, qr, prog, until=end - 0.3, vel=0.55)
    notes(b, I.wind, RAG * 3, t0 + 2 * qr, qr, 0.62, 0.5, 0.15, 0.2, until=end - 0.3, kind="clarinet")
    # day one: woodblock clip-clop / thousands: pizz strings double the bass + shaker / twenty thousand: xylophone + tambourine
    t = W["day1"] - 0.05
    while t < end - 0.3:
        b.add(I.perc("woodblock", "b", 0.45, R, 0.12), t + qr * 0.5, 0.18, -0.3, 0.08); t += qr
    t = W["thousands"] - 0.05
    while t < end - 0.3:
        b.add(I.perc("shaker", "down", 0.5, R, 0.2), t, 0.2, 0.35, 0.1); b.add(I.perc("shaker", "up", 0.4, R, 0.2), t + qr * 0.5, 0.16, 0.35, 0.1)
        b.add(I.struck(F(48), 0.5, R, 0.3, "cellos_pizz"), t, 0.35, -0.2, 0.1); t += qr
    notes(b, I.struck, RAG, W["overN"] - 0.05, qr, 0.6, 0.3, -0.25, 0.2, until=end - 0.3, tr=12, kind="xylophone")
    t = W["overN"] - 0.05
    while t < end - 0.3:
        b.add(I.perc("tambourine", None, 0.45, R, 0.25), t + qr, 0.2, 0.3, 0.12); t += 2 * qr
    for i, m in enumerate(range(72, 97, 2)): b.add(I.struck(F(m), 0.55, R, 0.3, "xylophone"), W["twenty"] - 0.3 + i * 0.022, 0.25, 0.1, 0.2)   # gliss up
    b.add(I.cymbal(0.55, R, 2.0), W["twenty"], 0.35, 0.0, 0.3)
    # "It's working!": one big C chord, then the music stops dead
    for m in (48, 60, 64, 67, 72, 76, 79, 84):
        b.add(I.struck(F(m), 0.85, R, 0.9, "upright"), W["working"], 0.22, 0.0, 0.25)
    for m in (60, 64, 67, 72): b.add(I.bowed(F(m + 12), 0.5, 0.65, R, "violins"), W["working"], 0.18, 0.2, 0.3)
    b.add(I.struck(F(96), 0.7, R, 1.0, "xylophone"), W["working"], 0.3, 0.3, 0.3)
    # ---- 13 mystery (30.5 - 34.3): tremolo strings, harp harmonics, a low drone; silence on "coming from?"
    s0 = W["streets"] - 0.1
    b.add(I.bowed(F(81), 2.6, 0.3, R, "violins_trem", 0.3), s0, 0.32, 0.3, 0.45)
    b.add(I.bowed(F(80), 2.5, 0.28, R, "violins_trem", 0.3), s0 + 0.1, 0.22, -0.3, 0.45)
    b.add(I.bowed(F(33), 2.8, 0.45, R, "contrabass", 0.3), s0, 0.4, 0.0, 0.3)
    for i, m in enumerate((88, 83, 87)): b.add(I.struck(F(m), 0.5, R, 1.6, "harp"), s0 + 0.4 + i * 0.95, 0.3, 0.25, 0.5)
    b.add(I.vibes(F(76), 0.4, R, 2.0), W["coming"] - 0.7, 0.2, -0.2, 0.5)
    # ---- 14-17 reveal (34.4 - 46.4): tiptoe again in A minor, faster, the theme on dan tranh; bassoon joins for the smugglers
    qf = 60 / 112
    t0 = W["l14"] - 0.05
    G.comp(b, "tiptoe", t0, qf, ["Am", "Am", "Em", "Am"] * 6, until=W["ratFarms"] - 0.12, vel=0.52)
    notes(b, I.struck, THEME + THEME, t0 + 2 * qf, qf, 0.62, 0.55, -0.2, 0.25, until=W["smugglers"] - 0.3, kind="dan_tranh")
    for i, m in enumerate((76, 79, 81, 84, 88)): b.add(I.struck(F(m), 0.6, R, 0.8, "dan_tranh"), W["brandNew"] - 0.05 + i * 0.07, 0.4, -0.2, 0.3)
    BASS_LINE = [(45, 1), (48, .5), (50, .5), (52, 1), (50, .5), (48, .5), (45, 1), (43, 1), (45, 2)]
    notes(b, I.wind, BASS_LINE * 2, W["smugglers"] - 0.05, qf, 0.6, 0.5, 0.25, 0.2, until=W["ratFarms"] - 0.2, gate=0.6, kind="bassoon")
    notes(b, I.wind, THEME, W["smugglers"] - 0.05 + 2 * qf, qf, 0.55, 0.35, -0.15, 0.25, until=W["ratFarms"] - 0.3, kind="oboe")
    plop(b, W["ratFarms"] - 0.03, 33)
    b.add(I.wind(F(34), 0.7, 0.85, R, "bassoon"), W["ratFarms"], 0.6, 0.0, 0.2)   # the blat on "rat farms"
    b.add(I.cymbal(0.3, R, 1.4), W["ratFarms"], 0.18, 0.2, 0.3)
    # ---- 18 deflate (47.4 - 49.8): the clarinet theme slow, falling; a low minor pizz on "plague"
    qs = 60 / 70
    FALL = [(81, .5), (79, .5), (76, .5), (74, .5), (72, 1), (69, 1.5)]
    notes(b, I.wind, FALL, W["cancel"] + 0.1, qs * 0.7, 0.5, 0.55, 0.15, 0.3, kind="clarinet")
    b.add(I.bowed(F(45), 2.0, 0.4, R, "cellos", 0.15), W["cancel"] + 0.1, 0.35, -0.2, 0.3)
    plop(b, W["plague18"] - 0.02, 38, 0.7)
    b.add(I.bowed(F(41), 1.4, 0.45, R, "cellos", 0.1), W["plague18"], 0.35, -0.1, 0.3)
    # ---- 19 button (49.9 - end): almost bare tiptoe steps, then one dan tranh note on "shorter"
    for i, (m, k) in enumerate(((45, 0), (52, 1), (45, 2), (52, 3))):
        b.add(I.struck(F(m), 0.45, R, 0.4, "contrabass_pizz"), W["l19"] + 0.05 + k * 0.42, 0.7, -0.1, 0.1)
        b.add(I.perc("claves", None, 0.3, R, 0.15), W["l19"] + 0.26 + k * 0.42, 0.14, 0.35, 0.08)
    b.add(I.struck(F(81), 0.7, R, 1.4, "dan_tranh"), W["shorter"] + 0.02, 0.55, -0.1, 0.3)
    b.add(I.struck(F(57), 0.6, R, 1.0, "contrabass_pizz"), W["shorter"] + 0.02, 0.6, 0.0, 0.2)
    return b


def render():
    b = build()
    ir = make_ir(**G.room("tavern"))
    y = hp(b.dry + 0.9 * convolve_st(b.send, ir), 35)
    return fades(y[:, :N], 0.005, 0.8)


if __name__ == "__main__":
    from dsp import write_wav, integrated
    m = render(); print("music", round(integrated(m), 1), "LUFS, peak", round(float(np.abs(m).max()), 2))
    write_wav("stem_music_raw.wav", m / max(1.0, np.abs(m).max()))
