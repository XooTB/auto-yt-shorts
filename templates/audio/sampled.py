# The band's instruments, played from real recordings where a sample exists.
# Same calls as instruments.py (brass, glock, vibes, fife, snare, cymbal, timpani, triangle, pluck ...), so a score
# only changes its import:  import sampled as I
# The notes come from the Lemo-Opuscar library's sampler (core/audio/sampler.py: VSCO 2 CE and VCSL recordings,
# both CC0). Sounds with no sample stay synthesized: the human whistle, music box, pad and brushes.
#
# Needs the library (default ~/lemo-opuscar, or LEMO_OPUSCAR_HOME) with its `vsco2ce` and `vcsl` sample packs, and
# its venv Python (soundfile, soxr). Nothing is downloaded from here. If the library or a pack is missing, the whole
# band falls back to instruments.py and says so once - so the level balance inside a track never mixes the two.
# Missing a pack? From the library root:  sh tools/fetch.sh instruments vsco2ce   (or vcsl)
# BAND=synth in the environment forces the synthesized band (to compare the two).
#
# Two things keep a score written for the synthesized band valid:
# - Loudness follows the score, not the recording. The velocity picks the recorded layer (soft = darker), then the
#   note is scaled so its level follows amp = vel ** 1.2 like instruments.py. Raw sample layers jump by up to 15 dB
#   between neighbours, which would swallow ghost notes and after-beats.
# - Notes land on the beat. A recorded tuba or flute speaks 30-70 ms after its first sample. Each note carries that
#   time as `.lead`, and Band.add in the score places it that much early, so the attack stays whole.
#
# MATCH_SYNTH = True (set it from the score) also gives every note the level instruments.py would have given it. Use it
# when the score balances the band with a fixed gain per note instead of measuring each track's loudness (music.py
# measures, so it doesn't need it). It renders every synthesized note as well, so the score takes about twice as long.
import os
import sys
import numpy as np
import instruments as SY
from dsp import SR, TAU

LIB = os.path.expanduser(os.environ.get("LEMO_OPUSCAR_HOME") or "~/lemo-opuscar")
PACKS = ("vsco2ce", "vcsl")
USED = []                          # sampler instrument names played so far (for the credits)

# instruments.py name -> sampler instrument
TUBA, TUBA_LONG, HORN, STAB_LO, STAB_HI = "tuba_stac", "tuba", "horn_stac", "trombone_stac", "trumpet_stac"
HORN_LONG, STAB_LO_LONG, STAB_HI_LONG = "horn", "trombone", "trumpet"      # held notes: the staccato takes die after 0.3-0.5 s
FIFE, GLOCK, VIBES, TIMP, TRI, SNARE, CLASH = "flute", "glockenspiel", "vibraphone", "timpani", "triangle", "snare", "clash"
PIZZ_BASS, PIZZ, HAND_DRUM = "contrabass_pizz", "violas_pizz", "frame_drum"
ALL = [TUBA, TUBA_LONG, HORN, STAB_LO, STAB_HI, HORN_LONG, STAB_LO_LONG, STAB_HI_LONG, FIFE, GLOCK, VIBES, TIMP, TRI, SNARE, CLASH,
       PIZZ_BASS, PIZZ, HAND_DRUM]
MATCH_SYNTH = False

m2f = SY.m2f
whistle, musicbox, pad, brush, snare_roll = SY.whistle, SY.musicbox, SY.pad, SY.brush, SY.snare_roll


def _load():
    if os.environ.get("BAND") == "synth":
        return None, "BAND=synth"
    if not os.path.isdir(os.path.join(LIB, "core", "audio")):
        return None, f"the Lemo-Opuscar library is not at {LIB}"
    os.environ["LEMO_FETCH"] = "0"               # never download from inside a render
    if LIB not in sys.path:
        sys.path.append(LIB)                     # appended, and imported as a package: its own sfx.py must not shadow ours
    try:
        from core.audio import sampler
        sampler.ensure(ALL, fetch=False)
    except Exception as e:  # noqa: a missing package (soundfile, soxr) or a missing sample pack
        return None, str(e)
    return sampler, ""


S, WHY = _load()
ON = S is not None
if not ON:
    print(f"sampled.py: playing the synthesized band instead of the sampled one ({WHY}).", file=sys.stderr, flush=True)


def seed(n):
    """same seed + same call order = the same takes (round-robins) every render"""
    if ON:
        S.seed(n)


def _m(f):
    return 69.0 + 12.0 * np.log2(f / 440.0)


class Lead(np.ndarray):
    """a note whose beat sits `lead` seconds after its first sample: the score places it that much early"""
    def __array_finalize__(self, obj):
        self.lead = getattr(obj, "lead", 0.0)


BEAT = 0.015          # where the beat sits in a note: its envelope reaches half its peak this long after the score time
_REF = {}             # (instrument, note or variant, length) -> level of that note at velocity 0.8


def _level(y):
    y = y[: int(0.3 * SR)]
    return float(np.sqrt((y ** 2).mean() + 1e-20))


def _shape(y, key, vel, ref, tight, like=None):
    """scale to the score's dynamics (amp = vel ** 1.2 around the recording's own level at 0.8, or the level of the
    synthesized note `like()` with MATCH_SYNTH) and mark the beat"""
    if MATCH_SYNTH and like is not None:
        y = y * (_level(np.asarray(like(), float)) / _level(y))
    else:
        if key not in _REF:
            _REF[key] = _level(ref())
        y = y * (_REF[key] * (vel / 0.8) ** 1.2 / _level(y))
    out = y.view(Lead)
    if tight:
        k = int(0.005 * SR)
        e = np.sqrt(np.convolve(y[: int(0.25 * SR)] ** 2, np.ones(k) / k, "same"))
        out.lead = float(np.clip(np.argmax(e > 0.5 * e.max()) / SR - BEAT, 0.0, 0.09))
    return out


def _note(inst, f, dur, vel, tight=True, like=None, **kw):
    if inst not in USED:
        USED.append(inst)
    m = _m(f)
    vel = float(np.clip(vel, 0.02, 1.0))
    y = S.note(inst, m, dur, vel, **kw).astype(float)
    return _shape(y, (inst, round(m, 2), round(dur, 2)), vel, lambda: S.note(inst, m, dur, 0.8, **kw).astype(float), tight, like)


def _hit(inst, var, vel, dur=None, tight=True, like=None):
    if inst not in USED:
        USED.append(inst)
    vel = float(np.clip(vel, 0.02, 1.0))
    y = S.hit(inst, var, vel, dur).astype(float)
    return _shape(y, (inst, var, dur), vel, lambda: S.hit(inst, var, 0.8, dur).astype(float), tight, like)


def _fall(y, dur, fall, rel=0.07):
    """the pitch drops by `fall` semitones (negative = down) over the note's second half, like instruments.brass:
    the recording is read at a changing speed, so a falling note also slows down"""
    lead = getattr(y, "lead", 0.0)
    t = np.arange(len(y)) / SR - lead
    cents = fall * 100 * np.clip((t - dur * 0.55) / (dur * 0.45 + rel), 0, 1) ** 2
    pos = np.cumsum(2 ** (cents / 1200)) - 1
    out = np.interp(pos, np.arange(len(y)), np.asarray(y, float), right=0.0)
    k = min(len(out), int(0.01 * SR))
    out[-k:] *= np.linspace(1, 0, k)
    out = out.view(Lead)
    out.lead = lead
    return out


def credits():
    """attribution lines for the recordings used (CC BY ones are required in the description, CC0 ones are thanks)"""
    return S.credits(USED) if ON and USED else []


# ---------------------------------------------------------------- brass
def brass(f, dur, vel=0.8, r=None, kind="tuba", scoop=-22.0, rel=0.07, fall=0.0):
    """tuba = tuba, soft = sustained tuba with a slow start, horn = French horns, stab = trombone below Bb3 and
    trumpet from there up. Short notes are staccato takes, held ones sustained takes. fall = semitones the pitch
    drops over the second half (the band falling off a cliff, a sad trombone). scoop is the synthesized brass's only."""
    like = lambda: SY.brass(f, dur, vel, r, kind, scoop, rel, 0.0)
    if not ON:
        return SY.brass(f, dur, vel, r, kind, scoop, rel, fall)
    if kind == "soft":
        y = _note(TUBA_LONG, f, dur, vel, tight=False, like=like, attack=0.09, release=0.3)
    elif kind == "tuba":
        y = _note(TUBA if dur <= 0.6 else TUBA_LONG, f, dur, vel, like=like)
    elif kind == "horn":
        y = _note(HORN if dur <= 0.35 else HORN_LONG, f, dur, vel, like=like)
    elif _m(f) < 58:
        y = _note(STAB_LO if dur <= 0.3 else STAB_LO_LONG, f, dur, vel, like=like)
    else:
        y = _note(STAB_HI if dur <= 0.3 else STAB_HI_LONG, f, dur, vel, like=like)
    return _fall(y, dur, fall, rel) if fall else y


# ---------------------------------------------------------------- mallets / bells
def glock(f, vel=0.7, r=None, dur=1.8):
    if not ON:
        return SY.glock(f, vel, r, dur)
    return _note(GLOCK, f, dur, vel, like=lambda: SY.glock(f, vel, r, dur), release=0.3)


def vibes(f, vel=0.6, r=None, dur=1.6, damp=None, trem=5.2, trem_depth=0.25):
    """the bar rings for dur, or is damped at `damp` s; the motor tremolo is added on top of the recording"""
    if not ON:
        return SY.vibes(f, vel, r, dur, damp, trem, trem_depth)
    held = damp if damp is not None and damp < dur else dur
    y = _note(VIBES, f, held, vel, like=lambda: SY.vibes(f, vel, r, dur, damp, trem, 0.0), release=0.12 if held < dur else 0.5)
    t = np.arange(len(y)) / SR
    ph = r.uniform(0, TAU) if r is not None else 0.0
    return y * (1 - trem_depth * (0.5 + 0.5 * np.sin(TAU * trem * t + ph)))


def triangle(vel=0.5, r=None, dur=1.6, f=1320.0):
    if not ON:
        return SY.triangle(vel, r, dur, f)
    return _hit(TRI, "open", vel, dur, like=lambda: SY.triangle(vel, r, dur, f))


# ---------------------------------------------------------------- winds
def fife(f, dur, vel=0.7, r=None, rel=0.05):
    """a flute plays the fife line: it covers the whole tune (Bb4-F6), the piccolo's samples start at G5"""
    if not ON:
        return SY.fife(f, dur, vel, r, rel)
    return _note(FIFE, f, dur, vel, like=lambda: SY.fife(f, dur, vel, r, rel), release=max(rel, 0.08))


# ---------------------------------------------------------------- drums
def snare(vel=0.8, r=None, dur=0.34, tune=1.0, snappy=1.0, buzz=False):
    """orchestral snare, one stroke; buzz = the short strokes a roll is made of"""
    if not ON:
        return SY.snare(vel, r, dur, tune, snappy, buzz)
    return _hit(SNARE, "on", vel, dur if (buzz or dur < 0.3) else None, like=lambda: SY.snare(vel, r, dur, tune, snappy, buzz))


def hand_drum(low, vel=0.6, r=None, dur=0.6):
    """frame drum: low = the open bass stroke (doum), not low = the high edge stroke (tek).
    Synthesized stand-in: a low timpani / a small high-tuned snare."""
    like = (lambda: SY.timpani(78.0, vel, r, dur)) if low else (lambda: SY.snare(vel, r, min(dur, 0.16), 1.7, 0.45))
    if not ON:
        return like()
    return _hit(HAND_DRUM, "large" if low else "small", vel, dur, like=like)


def cymbal(vel=0.7, r=None, dur=2.4, bright=1.0):
    if not ON:
        return SY.cymbal(vel, r, dur, bright)
    return _hit(CLASH, "crash", vel, dur, like=lambda: SY.cymbal(vel, r, dur, bright))


def timpani(f, vel=0.8, r=None, dur=2.2):
    if not ON:
        return SY.timpani(f, vel, r, dur)
    return _note(TIMP, f, dur, vel, like=lambda: SY.timpani(f, vel, r, dur))


# ---------------------------------------------------------------- strings
def pluck(f, vel=0.7, r=None, dur=0.9, bright=0.5, pos=0.17):
    """pizzicato: double bass below D3, violas from there up"""
    if not ON:
        return SY.pluck(f, vel, r, dur, bright, pos)
    return _note(PIZZ_BASS if _m(f) < 50 else PIZZ, f, dur, vel, like=lambda: SY.pluck(f, vel, r, dur, bright, pos))


# ================================================================ beyond the march band
# More of the installed vsco2ce + vcsl packs (all CC0), so a score can be a waltz, a reel, a swing, a tango, a
# shanty, a minuet ... and not always the oompah band above. Names are the sampler's (core/audio/INSTRUMENTS.md in
# the library). Same rules: velocity -> recorded layer + vel ** 1.2 level, notes carry `.lead` so they land on the
# beat. Without the library each call falls back to the nearest synthesized voice of instruments.py (rough, but the
# score still renders). Every family function takes `kind` = the sampler instrument name.
# Functions that take a duration as their second argument are marked `.held` so band.notes() passes it.
BOWED = ("violin", "violins", "violins_trem", "violas", "cellos", "contrabass")
BOWED_SHORT = ("violins_spic", "cellos_spic")
WINDS = ("clarinet", "oboe", "bassoon", "flute", "recorder", "ocarina", "tenor_sax", "tenor_sax_nv", "harmonica",
         "trumpet_mute", "organ_soft", "vibraphone_bowed")
WINDS_SHORT = ("clarinet_stac", "oboe_stac", "bassoon_stac", "flute_stac", "tenor_sax_stac")
STRUCK = ("harp", "harpsichord", "upright", "strumstick", "marimba", "xylophone", "mbira", "tubular_bells", "hand_chimes",
          "violins_pizz", "violin_pizz", "cellos_pizz", "contrabass_pizz", "violas_pizz", "dan_tranh")
PERC = ("woodblock", "claves", "cowbell", "tambourine", "shaker", "sleighbells", "cajon", "conga", "claps", "hihat",
        "toms", "snare2", "gran_cassa", "bass_drum", "sus_cymbal", "gong2", "log_drum", "frame_drum", "triangle")


def _need(kind, allowed):
    if kind not in allowed:
        raise ValueError(f"sampled.py: {kind!r} is not one of {allowed}")


def _level_held(y):
    """level of a held note: its loudest 0.4 s (the march band's _level reads only the first 0.3 s, which makes a
    slow-speaking soft bow or reed take look quiet and gets it boosted far too much)"""
    y = np.asarray(y, float)
    k = max(1, min(len(y), int(0.4 * SR)))
    e = np.convolve(y ** 2, np.ones(k) / k, "valid")
    return float(np.sqrt(e.max() + 1e-20))


def _held(inst, f, dur, vel, like, tight=True, **kw):
    if inst not in USED:
        USED.append(inst)
    m = _m(f)
    vel = float(np.clip(vel, 0.02, 1.0))
    y = S.note(inst, m, dur, vel, **kw).astype(float)
    if MATCH_SYNTH:
        y = y * (_level_held(like()) / _level_held(y))
    else:
        key = ("held", inst, round(m, 2), round(dur, 2))
        if key not in _REF:
            _REF[key] = _level_held(S.note(inst, m, dur, 0.8, **kw).astype(float))
        y = y * (_REF[key] * (vel / 0.8) ** 1.2 / _level_held(y))
    return _mark(y, tight)


def _mark(y, tight):
    out = y.view(Lead)
    if tight:
        k = int(0.005 * SR)
        e = np.sqrt(np.convolve(y[: int(0.25 * SR)] ** 2, np.ones(k) / k, "same"))
        out.lead = float(np.clip(np.argmax(e > 0.5 * e.max()) / SR - BEAT, 0.0, 0.09))
    return out


def bowed(f, dur, vel=0.6, r=None, kind="violins", attack=0.04, release=0.25):
    """held string note: violin (a solo fiddle), violins, violins_trem, violas, cellos, contrabass;
    violins_spic / cellos_spic for short bouncing bows (dur is then only the gate)"""
    _need(kind, BOWED + BOWED_SHORT)
    like = lambda: SY.pad([f], dur, vel, r, min(attack + 0.02, dur * 0.4), release, 1600.0, 0.0)
    if not ON:
        return SY.pluck(f, vel, r, max(dur, 0.25), 0.7) if kind in BOWED_SHORT else like()
    if kind in BOWED_SHORT:
        return _note(kind, f, dur, vel, like=like)
    return _held(kind, f, dur, vel, like, tight=attack < 0.06, attack=attack, release=release)


def wind(f, dur, vel=0.6, r=None, kind="clarinet", release=0.12):
    """held reed / flute / free-reed note: clarinet, oboe, bassoon, flute, recorder, ocarina, tenor_sax(_nv),
    harmonica, trumpet_mute, organ_soft, vibraphone_bowed; the *_stac kinds are short tongued notes"""
    _need(kind, WINDS + WINDS_SHORT)
    like = lambda: SY.fife(f, dur, vel, r, release)
    if not ON:
        return like()
    if kind in WINDS_SHORT:
        return _note(kind, f, dur, vel, like=like, release=release)
    return _held(kind, f, dur, vel, like, release=release)


def struck(f, vel=0.7, r=None, dur=1.2, kind="harp"):
    """plucked / struck pitched note that rings out: harp, harpsichord, upright (piano), strumstick (a folk
    dulcimer), marimba, xylophone, mbira, tubular_bells, hand_chimes, *_pizz strings, dan_tranh"""
    _need(kind, STRUCK)
    like = lambda: SY.pluck(f, vel, r, dur, 0.6)
    if not ON:
        return like()
    return _note(kind, f, dur, vel, like=like)


def perc(kind, var=None, vel=0.6, r=None, dur=None):
    """unpitched hit. Variants (INSTRUMENTS.md): hihat closed/open/loose/pedal, toms high/low/high_mallet/low_mallet,
    snare2 on/off/stick/taps, cajon bass/slap/tone, conga conga/quinto/tumba/muted, claps group/solo,
    shaker down/up/slap, woodblock a/b/c, log_drum hi/lo, sus_cymbal hit/stick/bell/roll, gran_cassa hit/roll,
    frame_drum large/small/large_muted/small_muted/hand, triangle open/muted/semi"""
    _need(kind, PERC)
    like = lambda: SY.snare(vel, r, 0.2 if dur is None else min(dur, 0.4), 1.4, 0.5)
    if not ON:
        return like()
    return _hit(kind, var, vel, dur, like=like)


_P = None


def modelled(f, vel=0.7, r=None, dur=None, kind="banjo", **kw):
    """physically modelled plucked string from the library's pluck.py (synthesis, no samples, no download):
    banjo, acoustic_guitar (steel strings), nylon_guitar, upright_bass_pizz, harp, koto, pipa, shamisen, guqin.
    kw goes to pluck.pluck (bend, vib, trem, damp, bright ...)"""
    global _P
    like = lambda: SY.pluck(f, vel, r, dur or 1.2, 0.8)
    if not ON:
        return like()
    if _P is None:
        try:
            from core.audio import pluck as _P
        except ImportError as e:   # pluck.py needs numba (the library's music tier); ask before installing it
            _P = False
            print(f"sampled.py: modelled strings unavailable ({e}); playing sampled stand-ins (strumstick / harp / "
                  "pizzicato bass) instead.", file=sys.stderr, flush=True)
    if _P is False:
        sub = {"harp": "harp", "koto": "dan_tranh", "upright_bass_pizz": "contrabass_pizz"}.get(kind, "strumstick")
        return struck(f, vel, r, dur or 1.0, sub)
    y = np.asarray(_P.pluck(kind, _m(f), dur, vel, **kw), float)
    return _shape(y, ("pluck:" + kind, round(_m(f), 2), dur), vel,
                  lambda: np.asarray(_P.pluck(kind, _m(f), dur, 0.8, **kw), float), True, like)


def strum(fs, vel=0.6, r=None, dur=None, kind="banjo", spread=0.022, up=False):
    """a strummed chord on a modelled string instrument: fs = frequencies low to high (up = an upstroke)"""
    order = list(fs)[::-1] if up else list(fs)
    notes = [modelled(f, vel * (1 - 0.06 * i), r, dur, kind) for i, f in enumerate(order)]
    n = max(len(y) for y in notes) + int(spread * SR * len(notes)) + 1
    out = np.zeros(n)
    for i, y in enumerate(notes):
        k = int(i * spread * SR)
        out[k:k + len(y)] += y
    out = out.view(Lead)
    out.lead = getattr(notes[0], "lead", 0.0)
    return out


bowed.held = wind.held = True
