# ENGINE. Accompaniment grooves for the story's score, so the music fits the story instead of always being the same
# 2/4 oompah band. Each groove plays ONE bar of a chord at `t` (seconds) with `q` seconds per beat and returns the
# start of the next bar; `comp()` loops one over a chord progression. The tune on top stays the score's own
# (band.notes with any instrument). Pick the groove from the story's MUSIC BRIEF in SCRIPT.md (see SKILL.md step 2).
#
#   import band; band.start(62.0, seed=7)
#   from band import Band, notes, F, R
#   import grooves as G
#   b = Band()
#   t = G.comp(b, "reel", 0.0, 60 / 200, ["D", "D", "G", "A7"] * 2, until=12.0, vel=0.6)
#   notes(b, I.bowed, [(74, .5), (76, .5), ...], 0.0, 60 / 200, 0.6, 0.3, kind="violin")   # fiddle tune on top
#   ... at the end: G.room("hall") / G.room("tavern") gives the reverb for render() (make_ir arguments)
#
# All instruments come from sampled.py (vsco2ce + vcsl packs, installed by default; banjo / guitar are the library's
# modelled strings, no samples). No groove needs another download. Velocity 0-1 as everywhere; gain per layer is
# balanced so a groove sits about where the cake score's accompaniment sits (then the score sets the overall level).
import numpy as np
import band
import sampled as I

F = I.m2f
_Q = {"": (0, 4, 7), "m": (0, 3, 7), "7": (0, 4, 7, 10), "m7": (0, 3, 7, 10), "maj7": (0, 4, 7, 11), "dim": (0, 3, 6),
      "aug": (0, 4, 8), "sus4": (0, 5, 7), "6": (0, 4, 7, 9), "m6": (0, 3, 7, 9)}
_ROOT = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def chord_of(name):
    """'G', 'Em', 'D7', 'Bb', 'F#m', 'Am7', 'Cmaj7', 'Bdim' -> (bass midi in octave 2, chord tones midi around C4)"""
    r = _ROOT[name[0]]
    rest = name[1:]
    if rest[:1] in ("#", "b"):
        r += 1 if rest[0] == "#" else -1
        rest = rest[1:]
    r %= 12
    iv = _Q[rest]
    bass = 36 + r if r >= 4 else 48 + r          # E2 .. D#3
    tones = sorted(((60 + r + i - 55) % 12) + 55 for i in iv)   # close voicing G3 .. F#4
    return bass, tones


def _R():
    return band.R


def _add(b, y, t, gain, p=0.0, rev=0.15):
    b.add(y, t + _R().normal(0, 0.003), gain, p, rev)


# ---------------------------------------------------------------- the grooves (one bar each)
def march(b, t, q, ch, vel=0.6, horns=True, snare=True):
    """2/4 street band: tuba root / fifth on the beats, horn after-beats, snare. The bridge and cake sound: use it
    only when the story really marches (soldiers, a parade, a revolution), never as the default."""
    bass, tones = chord_of(ch)
    _add(b, I.brass(F(bass), q * 0.7, vel * 0.9, _R(), "tuba"), t, 0.5, 0.0, 0.1)
    _add(b, I.brass(F(bass + 7), q * 0.7, vel * 0.8, _R(), "tuba"), t + q, 0.45, 0.0, 0.1)
    if horns:
        for k in (0.5, 1.5):
            for m in tones: _add(b, I.brass(F(m), q * 0.3, vel * 0.5, _R(), "horn"), t + k * q, 0.12, 0.25, 0.2)
    if snare:
        for e, v in ((0, 1.0), (0.5, 0.45), (1, 0.85), (1.5, 0.5)): _add(b, I.snare(vel * v, _R(), 0.2), t + e * q, 0.28, 0.1, 0.12)
    return t + 2 * q


def waltz(b, t, q, ch, vel=0.55, upper="harp"):
    """3/4 oom-pah-pah: bass on 1 (pizzicato basses), chord on 2 and 3. upper = harp | pizz | strings | upright"""
    bass, tones = chord_of(ch)
    _add(b, I.struck(F(bass), vel, _R(), 1.2, "contrabass_pizz"), t, 0.7, -0.1, 0.12)
    for k in (1, 2):
        for m in tones:
            m += 12
            if upper == "strings":
                y = I.bowed(F(m), q * 0.55, vel * 0.5, _R(), "violins_spic")
            elif upper == "pizz":
                y = I.struck(F(m), vel * 0.55, _R(), 0.4, "violins_pizz")
            else:
                y = I.struck(F(m), vel * 0.55, _R(), 0.6 if upper == "harp" else 0.4, upper)
            _add(b, y, t + k * q, 0.28, 0.2, 0.2)
    return t + 3 * q


def minuet(b, t, q, ch, vel=0.5):
    """3/4 court dance: harpsichord bass on 1, chord on 2 and 3, a cello doubling the bass (baroque, palaces)"""
    bass, tones = chord_of(ch)
    _add(b, I.struck(F(bass + 12), vel, _R(), 1.0, "harpsichord"), t, 0.6, -0.15, 0.15)
    _add(b, I.bowed(F(bass + 12), q * 2.6, vel * 0.5, _R(), "cellos", 0.05, 0.2), t, 0.3, -0.25, 0.2)
    for k in (1, 2):
        for m in tones: _add(b, I.struck(F(m + 12), vel * 0.5, _R(), 0.35, "harpsichord"), t + k * q, 0.22, 0.2, 0.15)
    return t + 3 * q


def reel(b, t, q, ch, vel=0.6, plucker="banjo", drum=True):
    """fast 4/4 (or 2/2) folk reel / bush-band: bass on 1 and 3, strummed chords on 2 and 4, frame drum (bodhran
    feel) on every eighth with accents. plucker = banjo | acoustic_guitar | strumstick (sampled dulcimer).
    The tune on top: fiddle (bowed kind="violin"), recorder or harmonica."""
    bass, tones = chord_of(ch)
    for k in (0, 2):
        _add(b, I.struck(F(bass + (7 if k == 2 else 0)), vel, _R(), 0.6, "contrabass_pizz"), t + k * q, 0.7, -0.1, 0.1)
    for k in (1, 3):
        fs = [F(m + 12) for m in tones]
        if plucker == "strumstick":
            for i, f in enumerate(fs): _add(b, I.struck(f, vel * 0.6, _R(), 0.5, "strumstick"), t + k * q + 0.018 * i, 0.3, 0.2, 0.15)
        else:
            _add(b, I.strum(fs, vel * 0.7, _R(), 0.6, plucker), t + k * q, 0.4, 0.2, 0.15)
    if drum:
        for e in range(8):
            low = e in (0, 4)
            v = (1.0 if e in (0, 4) else 0.75 if e in (2, 6) else 0.45) * vel
            _add(b, I.perc("frame_drum", "large" if low else "small", v, _R(), 0.4), t + e * q / 2, 0.35, 0.0, 0.1)
    return t + 4 * q


def bush(b, t, q, ch, vel=0.6, plucker="banjo"):
    """2/4 boom-chick (Australian bush band, old-time country): bass on 1, strum on 2, lagerphone-ish tambourine
    and a woodblock 'spoons' click on the off-beats"""
    bass, tones = chord_of(ch)
    _add(b, I.struck(F(bass), vel, _R(), 0.5, "contrabass_pizz"), t, 0.7, -0.1, 0.1)
    _add(b, I.strum([F(m + 12) for m in tones], vel * 0.7, _R(), 0.5, plucker), t + q, 0.4, 0.2, 0.12)
    for e in (0.5, 1.5):
        _add(b, I.perc("tambourine", None, vel * 0.5, _R(), 0.3), t + e * q, 0.25, 0.3, 0.1)
        _add(b, I.perc("woodblock", "b", vel * 0.35, _R(), 0.2), t + e * q, 0.18, -0.3, 0.08)
    return t + 2 * q


def swing(b, t, q, ch, vel=0.55, ratio=2.0):
    """4/4 swing: walking pizzicato bass, hi-hat on 2 and 4, a ride pattern on the suspended cymbal, upright piano
    comping on the off-beat of 2 and 4. ratio = long / short eighth (2 = triplet swing)"""
    bass, tones = chord_of(ch)
    walk = (0, 4 if 4 in [m - tones[0] for m in tones] else 3, 7, 6)
    sw = q * ratio / (1 + ratio)                      # where the swung off-beat eighth lands
    for k in range(4):
        _add(b, I.struck(F(bass + walk[k]), vel * (1.0 if k in (0, 2) else 0.85), _R(), q * 1.1, "contrabass_pizz"), t + k * q, 0.7, -0.1, 0.12)
        _add(b, I.perc("sus_cymbal", "stick", vel * 0.35, _R(), 0.6), t + k * q, 0.18, 0.35, 0.2)
        if k in (1, 3):
            _add(b, I.perc("sus_cymbal", "stick", vel * 0.25, _R(), 0.4), t + k * q + sw, 0.15, 0.35, 0.2)
            _add(b, I.perc("hihat", "pedal", vel * 0.6, _R(), 0.2), t + k * q, 0.3, -0.2, 0.08)
            for m in tones: _add(b, I.struck(F(m + 12), vel * 0.45, _R(), q * 0.5, "upright"), t + (k - 1) * q + sw, 0.2, 0.15, 0.18)
    return t + 4 * q


def habanera(b, t, q, ch, vel=0.55, upper="strings"):
    """2/4 habanera / tango: bass on the dotted-eighth / sixteenth / two eighths figure, marcato chords on the beats
    (spiccato strings or upright piano), claves on the 3-3-2 accent. Cuba, Argentina, Spain, a sly villain."""
    bass, tones = chord_of(ch)
    for e, m in ((0, bass), (0.75, bass + 7), (1.0, bass + 12), (1.5, bass + 7)):
        _add(b, I.struck(F(m), vel * (1.0 if e == 0 else 0.8), _R(), 0.5, "cellos_pizz" if m > 47 else "contrabass_pizz"), t + e * q, 0.65, -0.1, 0.12)
    for k in (0, 1):
        for m in tones:
            y = I.struck(F(m + 12), vel * 0.5, _R(), 0.3, "upright") if upper == "piano" else I.bowed(F(m + 12), q * 0.35, vel * 0.55, _R(), "violins_spic")
            _add(b, y, t + k * q, 0.25, 0.2, 0.15)
    for e in (0, 0.75, 1.5):
        _add(b, I.perc("claves", None, vel * 0.5, _R(), 0.2), t + e * q, 0.2, 0.3, 0.12)
    return t + 2 * q


def shanty(b, t, q, ch, vel=0.6):
    """6/8 sea shanty / drinking song (q = one eighth): a stomp on 1 and 4, claps on 4, a bassoon + cellos drone
    on the root, and strummed guitar on the dotted beats. Ships, harbours, pubs, pirates."""
    bass, tones = chord_of(ch)
    _add(b, I.perc("gran_cassa", "hit", vel * 0.7, _R(), 0.6), t, 0.45, 0.0, 0.15)
    _add(b, I.perc("gran_cassa", "hit", vel * 0.55, _R(), 0.6), t + 3 * q, 0.4, 0.0, 0.15)
    _add(b, I.perc("claps", "group", vel * 0.55, _R(), 0.3), t + 3 * q, 0.3, 0.1, 0.2)
    _add(b, I.wind(F(bass + 12), q * 5.6, vel * 0.5, _R(), "bassoon"), t, 0.35, -0.2, 0.2)
    _add(b, I.bowed(F(bass), q * 5.6, vel * 0.45, _R(), "cellos", 0.08), t, 0.3, -0.3, 0.2)
    for k in (0, 3):
        _add(b, I.strum([F(m) for m in tones], vel * 0.6, _R(), 0.6, "acoustic_guitar", up=k == 3), t + k * q, 0.35, 0.25, 0.15)
    return t + 6 * q


def caravan(b, t, q, ch, vel=0.55):
    """4/4 maqsum (doum tek - tek doum - tek -) on the frame drum, a low drone on the root (cellos), the oud-like
    plucks on a modelled nylon guitar. Deserts, bazaars, the Silk Road."""
    bass, tones = chord_of(ch)
    for e, low in ((0, True), (1, False), (1.5, False), (2, True), (3, False)):
        _add(b, I.perc("frame_drum", "large" if low else "small", vel * (1.0 if low else 0.7), _R(), 0.5), t + e * q, 0.45, 0.0, 0.12)
    _add(b, I.bowed(F(bass + 12), q * 3.8, vel * 0.4, _R(), "cellos", 0.1), t, 0.3, -0.2, 0.25)
    for e, m in ((0.5, tones[0]), (2.5, tones[-1])):
        _add(b, I.modelled(F(m), vel * 0.6, _R(), 0.6, "nylon_guitar"), t + e * q, 0.35, 0.25, 0.15)
    return t + 4 * q


def lullaby(b, t, q, ch, vel=0.45):
    """3/4 or slow 4/4 bed: broken chord on the harp, soft vibes on 1; night scenes, sad turns, a gentle reveal"""
    bass, tones = chord_of(ch)
    _add(b, I.struck(F(bass + 12), vel, _R(), 2.0, "harp"), t, 0.55, -0.15, 0.3)
    for i, m in enumerate(tones):
        _add(b, I.struck(F(m + 12), vel * 0.6, _R(), 1.6, "harp"), t + (i + 1) * q * 0.75, 0.3, 0.15, 0.35)
    _add(b, I.vibes(F(tones[-1] + 12), vel * 0.5, _R(), 1.6), t, 0.15, 0.3, 0.4)
    return t + 3 * q


def ragtime(b, t, q, ch, vel=0.55):
    """2/4 stride / ragtime / silent-film piano: bass note on 1, chord on 2 (upright piano), a woodblock tick.
    Early 1900s, slapstick chases, saloons."""
    bass, tones = chord_of(ch)
    _add(b, I.struck(F(bass), vel, _R(), q * 0.9, "upright"), t, 0.55, -0.15, 0.12)
    for m in tones: _add(b, I.struck(F(m + 12), vel * 0.55, _R(), q * 0.6, "upright"), t + q, 0.3, 0.1, 0.12)
    _add(b, I.perc("woodblock", "a", vel * 0.3, _R(), 0.15), t + q, 0.15, 0.3, 0.08)
    return t + 2 * q


def tiptoe(b, t, q, ch, vel=0.5, tick="claves"):
    """2/4 sneaky tiptoe: a dry pizzicato bass on 1 and its fifth on 2, short violin-pizz chord dabs on the
    off-beats, a claves / woodblock tick. Sneaking, schemes, sly animals, a plan that will go wrong.
    (First used in the Hanoi rat short under a dan tranh tune.)"""
    bass, tones = chord_of(ch)
    _add(b, I.struck(F(bass), vel, _R(), q * 0.9, "contrabass_pizz"), t, 0.8, -0.1, 0.1)
    _add(b, I.struck(F(bass + 7), vel * 0.8, _R(), q * 0.9, "contrabass_pizz"), t + q, 0.7, -0.1, 0.1)
    for e in (0.5, 1.5):
        for m in tones[-2:]: _add(b, I.struck(F(m + 12), vel * 0.45, _R(), q * 0.4, "violins_pizz"), t + e * q, 0.3, 0.2, 0.12)
    if tick:
        for e, v in ((0.5, 0.6), (1.5, 0.45), (1.75, 0.3)): _add(b, I.perc(tick, "a" if tick == "woodblock" else None, vel * v, _R(), 0.15), t + e * q, 0.18, 0.35, 0.08)
    return t + 2 * q


GROOVES = {
    "tiptoe":   (tiptoe, 2, (90, 115), "dan tranh, clarinet, bassoon (sly), pizzicato"),
    # name: (function, beats per bar, typical bpm range, a fitting palette for the tune on top)
    "march":    (march, 2, (100, 130), "fife / flute, glockenspiel; brass stabs"),
    "waltz":    (waltz, 3, (140, 190), "violin, clarinet, flute, vibes"),
    "minuet":   (minuet, 3, (90, 120), "recorder, oboe, solo violin"),
    "reel":     (reel, 4, (180, 230), "fiddle (bowed violin), recorder, harmonica"),
    "bush":     (bush, 2, (100, 130), "fiddle, harmonica, banjo picking"),
    "swing":    (swing, 4, (110, 180), "tenor sax, clarinet, muted trumpet, vibes"),
    "habanera": (habanera, 2, (60, 80), "violin, bassoon, oboe (sly), muted trumpet"),
    "shanty":   (shanty, 6, (160, 220), "fiddle, harmonica, bassoon, tin-whistle-ish recorder"),
    "caravan":  (caravan, 4, (90, 120), "oboe (as a mizmar), recorder, dan_tranh"),
    "lullaby":  (lullaby, 3, (60, 90), "music box, celesta (glock), clarinet"),
    "ragtime":  (ragtime, 2, (90, 120), "clarinet, xylophone, muted trumpet"),
}


def comp(b, groove, t0, q, prog, until=None, **kw):
    """loop a groove over a progression (one chord per bar) from t0; stops before `until`; returns the end time"""
    fn = GROOVES[groove][0]
    t = t0
    until = band.DUR if until is None else until
    for ch in prog:
        if t >= until - 1e-6:
            break
        t = fn(b, t, q, ch, **kw)
    return t


ROOMS = {
    # make_ir(rt60, seed, pre=, hf=) arguments: the space changes with the story, not one reverb for every short
    "hall": (1.3, 11, 0.015, 1.2),      # the bridge / cake reverb: a concert band outdoors on a square
    "tavern": (0.6, 5, 0.006, 1.6),     # small, wooden, dry: pubs, kitchens, ship decks, a saloon
    "church": (2.6, 17, 0.03, 0.9),     # long and dark: cathedrals, caves, palaces at night
    "outdoor": (0.45, 3, 0.004, 1.8),   # almost dry: fields, deserts, the outback, the open sea
    "studio": (0.9, 7, 0.01, 1.3),      # neutral small room: swing / jazz / ragtime
}


def room(name):
    """make_ir() keyword set for render(): `ir = make_ir(**grooves.room("tavern"))`"""
    rt, seed, pre, hf = ROOMS[name]
    return {"rt60": rt, "seed": seed, "pre": pre, "hf": hf}
