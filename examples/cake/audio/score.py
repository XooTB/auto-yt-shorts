# STORY. Original score for "Let Them Eat Brioche". One idea carries the film: the little girl's music-box minuet in G
# (3/4), heard in Vienna, again at "that little girl from Vienna", and as the brass tutti at the very end when the
# royal family rides home as bakers. Around it: a court minuet for Rousseau (harpsichord-like plucks + flute), a dark
# storm (timpani, tremolo pad), a hungry D-minor waltz, a tiptoe rumour, a revolutionary snare march for the
# Bastille and for the market women, and stabs on every gag word. Times follow voice/words.json and story.ts.
# The band plays real recordings through sampled.py; music box and pad are synthesized.
import numpy as np
import band
band.start(61.0, seed=1789)
from band import Band, notes, chord, stab, sparkle, I, F, R, N, DUR

I.MATCH_SYNTH = True   # gains are set per note: keep each note at its synthesized level
from dsp import SR, ns, rng, place, pan, make_ir, convolve_st, hp, fades


# the girl's minuet (G major, 3/4): two phrases of four bars
GIRL = [(79, 1), (83, 1), (86, 1), (84, 1), (88, 1), (84, 1), (83, 1), (86, 1), (91, 1), (90, 2), (86, 1),
        (79, 1), (83, 1), (86, 1), (88, 1), (86, 1), (84, 1), (83, 1), (81, 1), (78, 1), (79, 3)]
MINUET_BASS = {"G": (43, 50, 55), "C": (48, 55, 60), "D": (38, 45, 50), "Em": (40, 47, 52), "Am": (45, 52, 57)}


def minuet_bar(b, t, q, ch, vel=0.5, gain=0.8, harpsi=True):
    """bass on 1, chord plucks on 2 and 3 (harpsichord-ish)"""
    r, f5, o = MINUET_BASS[ch]
    b.add(I.pluck(F(r), vel, R, 1.0, 0.45), t, gain, -0.1, 0.12)
    if harpsi:
        tri = {"G": (67, 71, 74), "C": (67, 72, 76), "D": (66, 69, 74), "Em": (67, 71, 76), "Am": (69, 72, 76)}[ch]
        for k in (1, 2):
            for m in tri: b.add(I.pluck(F(m), vel * 0.55, R, 0.35, 0.9), t + k * q + R.normal(0, 0.004), gain * 0.32, 0.2, 0.15)


def march_bar(b, t, q, root, vel=0.7, horns=True, snare=True):
    """2/4 revolutionary march: tuba on 1 and 2, snare ruffs, timpani on 1"""
    b.add(I.brass(F(root), q * 0.7, vel * 0.9, R, "tuba"), t, 0.55, 0.0, 0.1)
    b.add(I.brass(F(root + 7), q * 0.7, vel * 0.8, R, "tuba"), t + q, 0.5, 0.0, 0.1)
    b.add(I.timpani(F(root + 12), vel * 0.6, R, 0.8), t, 0.35, 0.0, 0.2)
    if snare:
        for e, v in ((0, 1.0), (0.5, 0.45), (0.75, 0.55), (1, 0.85), (1.5, 0.5)):
            b.add(I.snare(vel * v, R, 0.2, 1.0), t + e * q + R.normal(0, 0.003), 0.32, 0.1, 0.12)
    if horns:
        tri = (root + 24, root + 27, root + 31) if root < 40 else (root + 12, root + 15, root + 19)
        for m in tri: b.add(I.brass(F(m), q * 0.3, vel * 0.5, R, "horn"), t + 0.5 * q, 0.14, 0.25, 0.2)


def build():
    I.seed(1789)
    b = Band()
    # ---- 1 hook 0.0 - 4.6: the girl's music box (q .45), soft pizzicato bass; a little chime on "blamed"
    q = 0.45
    notes(b, I.musicbox, GIRL[:11], 0.08, q, 0.6, 0.45, 0.1, 0.3)
    for k, ch in enumerate(["G", "C", "D"]): minuet_bar(b, 0.08 + 3 * q * k, q, ch, 0.4, 0.6, harpsi=False)
    b.add(I.triangle(0.4, R, 1.2), 1.03, 0.25, 0.2, 0.4)
    b.add(I.cymbal(0.35, R, 2.0), 4.05, 0.18, 0.0, 0.35)    # swell into the flash
    stab(b, (67, 71, 74, 79), 4.6, 0.7, 0.35, 0.16)
    # ---- 2 Rousseau 4.6 - 12.0: court minuet (harpsichord + flute); haughty horn on "great princess"; glock on "brioche"
    q = 0.42
    t0 = 4.65
    prog = ["G", "D", "G", "C", "G", "D", "Em", "D", "G", "C", "D", "G"]
    for k, ch in enumerate(prog):
        if t0 + 3 * q * k < 11.9: minuet_bar(b, t0 + 3 * q * k, q, ch, 0.5, 0.75)
    notes(b, I.fife, [(74, 1), (79, 1), (78, 1), (76, 2), (74, 1), (72, 1), (71, 1), (69, 1), (71, 3)], t0, q, 0.5, 0.26, -0.2, 0.3, until=6.85)
    chord(b, (55, 62, 67, 71), 6.89, 0.9, 0.7, "horn", 0.18)          # "a great princess"
    notes(b, I.fife, [(79, 1), (81, .5), (79, .5), (78, 1), (76, 1), (78, 1), (74, 1)], 7.8, q, 0.5, 0.26, -0.2, 0.3, until=9.1)
    sparkle(b, 9.19, 86, 5)                                            # "brioche"
    notes(b, I.fife, [(83, 1), (81, 1), (79, 1), (78, 1.5), (79, 1.5)], 9.9, q, 0.5, 0.24, -0.2, 0.3, until=12.0)
    # ---- 3 Vienna 12.0 - 14.5: the music box again, glock on "nine"
    q = 0.45
    notes(b, I.musicbox, GIRL[11:17], 12.1, q, 0.55, 0.42, 0.1, 0.3)
    sparkle(b, 11.93, 91, 3, 0.07, 0.5, 0.2)
    # ---- 4 storm 14.5 - 15.9: timpani rumble, dark pad, crash on "flattens"
    b.add(I.pad([F(m) for m in (38, 45, 50, 53)], 2.2, 0.6, R, 0.3, 0.8), 13.9, 0.55, 0.0, 0.3)
    t = 13.95
    while t < 14.75: b.add(I.timpani(F(38), 0.25 + 0.5 * (t - 13.95) / 0.8, R, 0.6), t, 0.4, 0.0, 0.25); t += 0.07
    b.add(I.timpani(F(38), 0.95, R, 1.8), 14.75, 0.7, 0.0, 0.3); b.add(I.cymbal(0.6, R, 2.4), 14.75, 0.3, 0.0, 0.35)
    b.add(I.brass(F(38), 1.0, 0.8, R, "tuba", fall=-3.0), 14.75, 0.5, 0.0, 0.2)
    # ---- 5 bread prices climb 15.9 - 17.2: pizzicato climbs a chromatic stair
    for i, m in enumerate(range(62, 70)): b.add(I.pluck(F(m), 0.55 + 0.04 * i, R, 0.3, 0.8), 15.95 + i * 0.09, 0.6, 0.15, 0.15)
    stab(b, (62, 65, 69), 16.7, 0.6, 0.15, 0.14)
    # ---- 5-6 the worker and the family 17.2 - 23.0: hungry D-minor waltz, lonely flute
    q = 0.44
    for k, ch in enumerate([(38, (62, 65, 69)), (43, (62, 67, 70)), (45, (61, 64, 69)), (38, (62, 65, 69))] * 2):
        tt_ = 17.25 + 3 * q * k
        if tt_ > 22.8: break
        b.add(I.pluck(F(ch[0]), 0.5, R, 1.0, 0.4), tt_, 0.75, -0.1, 0.12)
        for kk in (1, 2):
            for m in ch[1]: b.add(I.pluck(F(m), 0.3, R, 0.3, 0.7), tt_ + kk * q, 0.25, 0.2, 0.15)
    notes(b, I.fife, [(74, 2), (72, 1), (70, 2), (69, 1), (70, 1), (69, 1), (67, 1), (69, 3)], 17.25, q, 0.42, 0.22, -0.2, 0.35, until=19.9)
    b.add(I.brass(F(50), 0.8, 0.7, R, "tuba", fall=-4.0), 19.93, 0.5, 0.0, 0.2)                  # "fourteen"
    notes(b, I.fife, [(65, 1), (67, 1), (69, 2), (65, 1), (62, 3)], 20.4, q, 0.42, 0.22, -0.2, 0.35, until=22.9)
    for i, (m, d) in enumerate([(57, .3), (56, .3), (55, .9)]):                                      # "every coin"
        b.add(I.brass(F(m), d, 0.6, R, "horn", scoop=-30.0, fall=-1.2 if i == 2 else -0.2), 21.66 + i * 0.3, 0.3, 0.0, 0.3)
    # ---- 7 the rumour 23.1 - 26.0: tiptoe pizzicato, vibes; stab on "the queen said", sparkle + cymbal on "cake"
    for i in range(10):
        m = (62, 65, 69, 65)[i % 4] + (0 if i < 8 else 3)
        b.add(I.pluck(F(m), 0.5, R, 0.2, 0.9), 23.12 + i * 0.12, 0.55, 0.3 * (1 if i % 2 else -1), 0.12)
    stab(b, (62, 68, 71), 24.31, 0.75, 0.25, 0.18)
    notes(b, I.vibes, [(77, .5), (76, .5), (74, 1)], 24.45, 0.25, 0.5, 0.3, 0.0, 0.4)
    sparkle(b, 24.93, 88, 6, 0.05, 0.6, 0.26); b.add(I.cymbal(0.45, R, 1.8), 25.41, 0.22, 0.0, 0.35)
    # ---- 8 Paris boils 25.6 - 27.1: snare roll crescendo into a timpani hit
    for ts, v in I.snare_roll(25.6, 26.3, 0.15, 0.75, R): b.add(I.snare(v, R, 0.12, 1.0, 1.0, True), ts, 0.35, 0.1, 0.15)
    b.add(I.timpani(F(38), 0.95, R, 1.4), 26.31, 0.7, 0.0, 0.3); stab(b, (50, 62, 65, 68), 26.31, 0.9, 0.35, 0.2)
    # ---- 9 the century 27.1 - 31.2: brass climbs over a snare roll, crash on "century"
    for i, m in enumerate((50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62)):
        tt_ = 27.2 + i * 0.27
        if tt_ < 30.6: chord(b, (m, m + 4, m + 7), tt_, 0.24, 0.45 + 0.03 * i, "horn", 0.13)
    for ts, v in I.snare_roll(29.4, 30.66, 0.2, 0.8, R): b.add(I.snare(v, R, 0.12, 1.0, 1.0, True), ts, 0.3, 0.1, 0.15)
    b.add(I.cymbal(0.75, R, 2.4), 30.66, 0.32, 0.0, 0.35); stab(b, (62, 66, 69, 74), 30.66, 0.95, 0.4, 0.2)
    b.add(I.timpani(F(38), 0.95, R, 1.4), 30.66, 0.7, 0.0, 0.3)
    # ---- 10-11 the Bastille 31.2 - 35.6: revolutionary march in D minor (q .5), crash on "storms"; seven plinks
    q = 0.5
    for k, root in enumerate([38, 38, 43, 45, 38, 38, 43, 45]):
        tt_ = 31.2 + 2 * q * k
        if tt_ < 35.5: march_bar(b, tt_, q, root, 0.72, horns=True)
    notes(b, I.fife, [(74, 1.5), (74, .5), (77, 1), (74, 1), (81, 2), (79, 1), (77, .5), (76, .5), (74, 2)], 31.2, q, 0.62, 0.3, -0.2, 0.3, tr=0, until=33.7)
    b.add(I.cymbal(0.7, R, 2.2), 32.48, 0.3, 0.0, 0.35)
    for i in range(7): b.add(I.glock(F(86 + (0, 2, 4, 5, 7, 9, 11)[i]), 0.5, R), 34.66 + i * 0.09, 0.22, 0.3, 0.35)  # seven prisoners
    # ---- 12 unluckily 35.67: the band stops (tuba fall), heartbeat timpani under the barrels, boom on "gunpowder"
    b.add(I.brass(F(38), 1.2, 0.85, R, "tuba", fall=-7.0), 35.67, 0.6, 0.0, 0.2)
    for k in range(5):
        tt_ = 37.19 + k * 0.42
        b.add(I.timpani(F(38), 0.45 + 0.08 * k, R, 0.7), tt_, 0.5, 0.0, 0.25); b.add(I.timpani(F(38), 0.3, R, 0.5), tt_ + 0.16, 0.35, 0.0, 0.25)
    b.add(I.pad([F(m) for m in (38, 44, 50, 53)], 1.9, 0.5, R, 0.4, 0.6), 37.3, 0.4, 0.0, 0.3)
    b.add(I.timpani(F(36), 1.0, R, 2.0), 39.35, 0.8, 0.0, 0.35); b.add(I.cymbal(0.8, R, 2.6), 39.35, 0.32, 0.0, 0.4)
    stab(b, (38, 50, 56, 62), 39.35, 0.95, 0.5, 0.2)
    # ---- 13 the reveal 40.2 - 43.2: the girl's music box returns; harp-like flourish + horn chord on "Marie Antoinette"
    q = 0.42
    notes(b, I.musicbox, GIRL[:9], 40.25, q, 0.6, 0.45, 0.1, 0.3, until=42.35)
    for k, ch in enumerate(["G", "C"]): minuet_bar(b, 40.25 + 3 * q * k, q, ch, 0.4, 0.55, harpsi=False)
    for i, m in enumerate((67, 71, 74, 79, 83, 86, 91)): b.add(I.pluck(F(m), 0.55, R, 0.8, 0.8), 42.42 + i * 0.045, 0.45, 0.3 - 0.1 * i, 0.35)
    chord(b, (55, 62, 67, 71, 74), 42.42, 1.0, 0.75, "horn", 0.17)
    # ---- 14 never said it 43.2 - 45.3: dainty pizzicato; glock up on "brioche", a sad "wah-wah" on "not cake"
    for i in range(6): b.add(I.pluck(F((79, 74, 78, 74, 76, 74)[i]), 0.45, R, 0.25, 0.9), 43.3 + i * 0.17, 0.5, 0.2, 0.15)
    sparkle(b, 44.33, 86, 4)
    for i, (m, d) in enumerate([(55, .25), (54, .6)]): b.add(I.brass(F(m), d, 0.65, R, "horn", scoop=-30.0, fall=-1.0 if i else -0.2), 44.87 + i * 0.27, 0.3, 0.0, 0.3)
    # ---- 15-16 the poster 45.4 - 49.7: sneaky minor pizzicato + vibes; stabs on "pinned" and "most hated"
    for i in range(18):
        m = (57, 60, 64, 60, 57, 60, 63, 60)[i % 8]
        b.add(I.pluck(F(m), 0.45, R, 0.22, 0.85), 45.45 + i * 0.22, 0.55, 0.25 * (1 if i % 2 else -1), 0.12)
    notes(b, I.vibes, [(76, 1), (75, 1), (76, 1), (72, 2)], 45.5, 0.33, 0.45, 0.28, 0.0, 0.4)
    stab(b, (57, 63, 69), 46.51, 0.8, 0.2, 0.17); stab(b, (58, 64, 70), 47.35, 0.9, 0.3, 0.19)
    b.add(I.brass(F(45), 1.1, 0.6, R, "horn"), 48.96, 0.28, 0.0, 0.3)
    # ---- 17 the march 49.7 - 53.9: snare march in D minor building to major; crash on "Versailles"
    q = 0.46
    for k, root in enumerate([38, 38, 43, 45, 38, 45]):
        tt_ = 49.72 + 2 * q * k
        if tt_ < 53.8: march_bar(b, tt_, q, root, 0.62 + 0.04 * k, horns=k >= 2)
    notes(b, I.fife, [(69, 1), (74, 1), (74, .5), (76, .5), (77, 1), (76, 1), (74, 1), (73, 1), (74, 1), (76, 1), (77, 1), (79, 1), (81, 2)], 50.64, q, 0.6, 0.3, -0.2, 0.3, until=53.85)
    b.add(I.cymbal(0.7, R, 2.2), 52.3, 0.3, 0.0, 0.35); stab(b, (62, 66, 69, 74), 52.3, 0.9, 0.35, 0.2)
    # ---- 18 home as bakers 53.9 - 61.0: the girl's minuet as a jaunty brass-and-flute tutti in G; stabs climb on
    #      "baker", "wife", "little boy"; button ending
    q = 0.42
    t0 = 53.92
    for k, ch in enumerate(["G", "C", "D", "G", "C", "D", "G"]):
        tt_ = t0 + 3 * q * k
        if tt_ < 59.5:
            minuet_bar(b, tt_, q, ch, 0.55, 0.7)
            r = MINUET_BASS[ch][0]
            b.add(I.brass(F(r), q * 0.8, 0.7, R, "tuba"), tt_, 0.5, 0.0, 0.1)
            b.add(I.snare(0.5, R, 0.2, 1.0), tt_, 0.25, 0.1, 0.12)
    notes(b, I.fife, GIRL[:14], t0, q, 0.62, 0.3, -0.2, 0.3, tr=-12 + 12, until=56.9)
    notes(b, I.glock, GIRL[:14], t0, q, 0.45, 0.16, 0.3, 0.3, until=56.9)
    for tt_, ms in ((56.97, (67, 71, 74)), (57.63, (69, 72, 76)), (58.61, (71, 74, 79))):
        stab(b, ms, tt_, 0.85, 0.22, 0.2); b.add(I.snare(0.7, R, 0.2, 1.0), tt_, 0.4, 0.1, 0.15)
    for tt_, ms, v, d in ((59.3, (62, 66, 69), 0.8, 0.15), (59.55, (55, 59, 62, 67, 71, 74, 79), 0.95, 0.7)):
        stab(b, ms, tt_, v, d, 0.2); b.add(I.brass(F(43), d, v, R, "tuba"), tt_, 0.5, 0.0, 0.15)
    b.add(I.timpani(F(43), 0.95, R, 1.6), 59.55, 0.7, 0.0, 0.3); b.add(I.cymbal(0.6, R, 2.2), 59.55, 0.3, 0.0, 0.35)
    sparkle(b, 59.6, 91, 4, 0.05, 0.5, 0.2)
    return b


def render():
    b = build()
    ir = make_ir(1.3, 11, pre=0.015, hf=1.2)
    wet = convolve_st(b.send, ir)
    y = hp(b.dry + 0.9 * wet, 35)
    return fades(y[:, :N], 0.005, 0.6)


if __name__ == "__main__":
    from dsp import write_wav, integrated
    m = render(); print("music", round(integrated(m), 1), "LUFS, peak", round(float(np.abs(m).max()), 2))
    write_wav("stem_music_raw.wav", m / max(1.0, np.abs(m).max()))
