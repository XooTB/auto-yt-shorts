"""Narration for a cartoon short: script lines -> checked voice -> voice.wav + words.json.

    <library>/.venv/bin/python voice/make_voice.py            generate, check, assemble
    <library>/.venv/bin/python voice/make_voice.py --keep     keep the line recordings in raw/, check and assemble again
    <library>/.venv/bin/python voice/make_voice.py --recorded take.wav    use your own recording instead
    <library>/.venv/bin/python voice/make_voice.py --captions    only rewrite words.ts from words.json (after a hand fix)

Copy this file into the project's voice/ folder, next to lines.json:

    [{"id": "l01", "text": "<the hook line>"},
     {"id": "l02", "text": "It's 1900, and ...", "say": "It's nineteen hundred, and ...", "gap": 0.3}]

  text   the line as written in the script
  say    what the voice is given, when it differs: numbers and years spelled out, a name respelled so it is said right
  asr    what the checker should expect to hear, when it keeps hearing a correct line as something else
  gap    pause after the line in seconds (default GAP, or TURN_GAP where the speaker changes); voice / speed override
         VOICE / SPEED for one line
  speaker  a character says this line in its own voice (the key scenes.ts uses for that character, e.g. "baker").
         Without it the narrator says the line. The speaker's voice is the first "voice" given on one of its lines,
         else CHAR_VOICE; give every speaker its own. Its mouth moves while it talks (talk.ts, below).
  gain   dB added to this line after the level match (rarely needed)

What it does, with the Lemo-Opuscar library's voice tools (default ~/lemo-opuscar, or LEMO_OPUSCAR_HOME; install its
voice tier with `sh plugin/skills/lemo-opuscar/scripts/setup.sh deps voice`, and run this with the library's venv Python):
  1. core/tts/tts.py       one WAV per line in raw/ (Kokoro, offline)
  2. core/tts/asr_check.py every line is transcribed and compared with the script. A line that differs stops the
                           run: fix it ("say", a comma, another speed, or "asr" if the line sounds right), run again.
                           Kokoro says the same text the same way every time, so only a change gives a new take.
                           The checker can be wrong too (homophones, a swallowed consonant): always listen first.
  3. the lines are joined with their pauses into voice.wav (48 kHz mono, 24-bit, no processing: the mix compresses it).
     Stitching, so a character line sits in the narration without a bump: every character line is matched to the
     narrator's speech level (another Kokoro voice can be several dB louder or softer), every take gets 5 ms fades
     (no clicks at the joins), and a change of speaker gets a TURN_GAP pause (a beat for the comeback) unless the
     line sets its own "gap".
     Before a line counts as DIFF, three things are tried by themselves (each one is printed):
       a. a fairer comparison: numbers in any spelling (1932 / nineteen thirty-two, 10,000 / ten thousand, 1902 /
          nineteen oh two), British / American spellings, and the line's "text" as well as its "say" respelling
          ("ee-mews" heard as "emus" is right). So "asr" is only needed for a real mishearing.
       b. a second opinion from a bigger speech model already on this machine (WHISPER_RECHECK: a model name, empty =
          the best cached one of large-v3-turbo / medium.en / small.en / small, "off" = none; never downloads).
       c. (not with --keep) a slower take: up to RETRIES times the line is generated again SPEED_STEP slower (not
          below MIN_SPEED) and checked again; the speed that passed is written into lines.json.
     Only a line that fails all three stops the run.
  4. words.json            every word with its start and end in voice.wav: [{"w", "s", "e", "line", "speaker"?}].
                           Hand-fix it where a word boundary is off: the whole picture and the mix are timed to it.
  5. talk.ts               the mouth tracks of the character lines (frame by frame, 0 shut .. 3 wide, from the take's
                           loudness), written into src/videos/<slug>/talk.ts (slug from ../short.json) for
                           engine/talk.ts talkAt(). Lines without a speaker have no track.
  6. words.ts              the burned-in captions: the script's words as written in "text" (not "say"), each timed
                           from words.json, into src/videos/<slug>/words.ts for engine/captions.tsx.
"""
import difflib
import json
import os
import re
import subprocess
import sys
import unicodedata

VOICE = "am_michael"   # Kokoro voice: one steady male narrator (am_* American, bm_* British; a wrong name lists them all)
CHAR_VOICE = "bm_george"  # default voice of a character line: it must sound clearly unlike the narrator (accent, pitch
                          # or sex: bm_george / bm_lewis / bm_fable British men, af_bella / af_nicole / bf_emma women,
                          # am_puck / am_fenrir other American men); never the narrator's voice
TURN_GAP = 0.24        # pause where the speaker changes (narrator -> character -> narrator), unless the line sets "gap"
FADE = 0.005           # fade in / out on every take (s): no click at a join
FPS = 30               # the picture's frame rate (engine/timeline.ts) for the mouth tracks
TALK_LEAD = 1          # the mouth opens this many frames before the sound (picture leads sound, like every reaction)
SPEED = 1.2            # Kokoro speed; the style wants 3.5-4.1 words per second (the run prints what it got; 1.2 gives about 3.3)
GAP = 0.18             # pause between lines (s); the style has almost no pauses
LEAD = 0.07            # silence before the first word (the voice starts within the first 4 frames)
PACE = (3.5, 4.1)
MIN_SPEED = 1.1        # a failing line is retried slower, down to this speed
SPEED_STEP = 0.08      # how much slower each retry is
RETRIES = 2            # slower takes per failing line before the run stops
RECHECK_MODELS = [("large-v3-turbo", "models--mobiuslabsgmbh--faster-whisper-large-v3-turbo"),
                  ("medium.en", "models--Systran--faster-whisper-medium.en"),
                  ("small.en", "models--Systran--faster-whisper-small.en"),
                  ("small", "models--Systran--faster-whisper-small")]
SR = 48000

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.path.expanduser(os.environ.get("LEMO_OPUSCAR_HOME") or "~/lemo-opuscar")
RAW = os.path.join(HERE, "raw")


def die(msg, code=1):
    print("make_voice.py: " + msg, file=sys.stderr)
    sys.exit(code)


def tool(name):
    p = os.path.join(LIB, "core", "tts", name)
    if not os.path.exists(p):
        die(f"{p} not found. This script uses the Lemo-Opuscar library's voice tools: install the library, then its voice "
            f"tier (sh plugin/skills/lemo-opuscar/scripts/setup.sh deps voice), or point LEMO_OPUSCAR_HOME at it.", 2)
    return p


def norm(w):
    return re.sub(r"[^a-z0-9']", "", w.lower())


# ---------------- a fairer speech check ----------------
_ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
_TENS = "x x twenty thirty forty fifty sixty seventy eighty ninety".split()
_SPELL = {"defence": "defense", "offence": "offense", "colour": "color", "colours": "colors", "honour": "honor", "favour": "favor",
          "favourite": "favorite", "harbour": "harbor", "armour": "armor", "armoured": "armored", "armours": "armors", "maths": "math", "labour": "labor", "neighbour": "neighbor",
          "neighbours": "neighbors", "rumour": "rumor", "metre": "meter", "metres": "meters", "centre": "center", "theatre": "theater",
          "grey": "gray", "programme": "program", "travelled": "traveled", "travelling": "traveling", "cheque": "check",
          "jewellery": "jewelry", "plough": "plow", "mould": "mold", "realise": "realize", "realised": "realized",
          "organise": "organize", "organised": "organized", "apologise": "apologize", "ok": "okay", "mr": "mister", "mrs": "missus",
          "dr": "doctor", "st": "saint", "vs": "versus", "percent": "per cent", "tonne": "ton", "tonnes": "tons"}


def _say99(n):
    return [_ONES[n]] if n < 20 else [_TENS[n // 10]] + ([_ONES[n % 10]] if n % 10 else [])


def _cardinal(n):
    """an integer in words: 10000 -> ten thousand, 105 -> one hundred five ('and' is dropped on both sides)"""
    if n < 100:
        return _say99(n)
    for big, name in ((10 ** 9, "billion"), (10 ** 6, "million"), (1000, "thousand"), (100, "hundred")):
        if n >= big:
            return _cardinal(n // big) + [name] + (_cardinal(n % big) if n % big else [])
    return []


def _readings(tok):
    """the ways a number written in digits can be said: 1932 -> nineteen thirty two / one thousand nine hundred ...;
    1902 -> nineteen oh two / nineteen hundred two; 3.5 -> three point five"""
    if re.fullmatch(r"\d+\.\d+", tok):
        a, b = tok.split(".")
        return [_cardinal(int(a)) + ["point"] + [_ONES[int(c)] for c in b]]
    n = int(tok)
    out = [_cardinal(n)]
    if 1000 <= n <= 2099 and len(tok) == 4:
        hi, lo = divmod(n, 100)
        if lo == 0:
            out.append(_say99(hi) + ["hundred"])
        elif lo < 10:
            out += [_say99(hi) + ["oh", _ONES[lo]], _say99(hi) + ["hundred", _ONES[lo]], _say99(hi) + ["o", _ONES[lo]]]
        else:
            out.append(_say99(hi) + _say99(lo))
    if len(tok) > 1 and tok.startswith("0"):
        out.append(["oh" if c == "0" else _ONES[int(c)] for c in tok])
    return out


def _variants(text, cap=256):
    """every word sequence a line can be said as: lower case, no punctuation, hyphens split, 'and' after 'hundred'
    dropped, British spellings folded, each number in every reading"""
    t = text.lower().replace("\u2019", "'").replace("'", "").replace("-", " ").replace("%", " percent ")
    t = unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode()   # André -> andre (the checker writes no accents)
    t = re.sub(r"(?<=\d),(?=\d{3})", "", t)                      # 10,000 -> 10000
    seqs = [[]]
    for raw in t.split():
        m = re.fullmatch(r"\W*(\d+(?:\.\d+)?)(st|nd|rd|th|s)?\W*", raw)
        if m and not m.group(2):
            seqs = [s + r for s in seqs for r in _readings(m.group(1))][:cap]
            continue
        w = re.sub(r"[^a-z0-9]", "", raw)
        if not w:
            continue
        w = _SPELL.get(w, w)
        for part in w.split():
            seqs = [s + [part] for s in seqs]
    clean = []
    for s in seqs:
        o = []
        for w in s:
            if not (w == "and" and o and o[-1] in ("hundred", "thousand")):
                o.append(w)
        clean.append(" ".join(o))
    return set(clean)


def _contractions(want):
    """the wanted text, and the same text with its 's written out: the checker writes "the elevator's broken" as
    "the elevator is broken". Only this way round: a script that says "is" must still be heard as "is"."""
    t = want.replace("\u2019", "'")
    spots = [m.start() for m in re.finditer(r"(?<=[A-Za-z])'s\b", t)]
    out = [t] + [t[:i] + " is" + t[i + 2:] for i in spots]
    for i in reversed(spots):
        t = t[:i] + " is" + t[i + 2:]
    return out + [t]


def same_line(heard, *wants):
    """True when what the checker heard is one way of saying any of the wanted texts"""
    h = _variants(heard)
    return any(h & _variants(v) for w in wants if w for v in _contractions(w))


_ROW = re.compile(r"^(OK  |DIFF) (\S+) \| (.*?) \u2192 (.*?)(?:   \((.*)\))?$")


def run_check(tts, folder, model=None, quiet=False):
    """asr_check.py on the takes in folder: {id: (passed, heard)} plus the exit code; words.json lands in folder"""
    env = dict(os.environ)
    if model:
        env["WHISPER_MODEL"] = model
        env.setdefault("HF_HUB_OFFLINE", "1")
    js = os.path.join(folder, "tts_lines.json")
    json.dump(tts, open(js, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    p = subprocess.run([sys.executable, tool("asr_check.py"), js, folder, "--lang", "en"], env=env, capture_output=True, text=True)
    if p.returncode not in (0, 1):
        sys.stdout.write(p.stdout); sys.stderr.write(p.stderr)
        return None, p.returncode
    res = {}
    for row in p.stdout.splitlines():
        m = _ROW.match(row)
        if m:
            res[m.group(2)] = (m.group(1) == "OK  ", m.group(4))
        elif not quiet and row.strip() and not row.startswith("mismatches:"):
            print(row)
    return res, p.returncode


def cached_recheck(primary):
    """the bigger speech model for a second opinion: WHISPER_RECHECK, else the best one already downloaded"""
    want = os.environ.get("WHISPER_RECHECK", "").strip()
    if want.lower() == "off":
        return None
    if want:
        return want if want != primary else None
    hub = os.path.join(os.environ.get("HF_HOME") or os.path.expanduser("~/.cache/huggingface"), "hub")
    for name, d in RECHECK_MODELS:
        if name != primary and os.path.isdir(os.path.join(hub, d)):
            return name
    return None


def check_lines(lines, tts, ids, keep_words):
    """check the takes of `ids` in raw/: the speech check, then the fairer comparison, then a bigger model.
    Returns the ids that still fail; words of passing lines are merged into raw/words.json."""
    import shutil
    by = {L["id"]: L for L in lines}
    sub = [x for x in tts if x["id"] in ids]
    full = set(ids) == {x["id"] for x in tts}
    folder = RAW if full else os.path.join(RAW, "_check")
    if not full:
        shutil.rmtree(folder, ignore_errors=True); os.makedirs(folder)
        for i in ids:
            shutil.copy(os.path.join(RAW, i + ".wav"), folder)
    res, rc = run_check(sub, folder)
    if res is None:
        die("the speech check could not run (see the message above). Nothing was assembled.", 2)
    words = json.load(open(os.path.join(folder, "words.json"), encoding="utf-8"))
    bad = []
    for x in sub:
        i = x["id"]
        ok, heard = res.get(i, (False, ""))
        L = by[i]
        if not ok and same_line(heard, L.get("asr"), L["text"], L.get("say")):
            print(f"OK~  {i} | {L['text']} \u2192 {heard}   (same words, numbers or spelling written differently)")
            ok = True
        elif ok:
            print(f"OK   {i} | {L['text']}")
        else:
            print(f"DIFF {i} | {L.get('asr') or L.get('say') or L['text']} \u2192 {heard}")
        if ok:
            keep_words[i] = words[i]
        else:
            bad.append(i)
    primary = os.environ.get("WHISPER_MODEL") or "base.en"
    big = cached_recheck(primary) if bad else None
    if big:
        print(f"second opinion on {', '.join(bad)} with the bigger model {big} ...")
        folder2 = os.path.join(RAW, "_recheck")
        shutil.rmtree(folder2, ignore_errors=True); os.makedirs(folder2)
        for i in bad:
            shutil.copy(os.path.join(RAW, i + ".wav"), folder2)
        res2, _ = run_check([x for x in sub if x["id"] in bad], folder2, model=big, quiet=True)
        if res2 is not None:
            w2 = json.load(open(os.path.join(folder2, "words.json"), encoding="utf-8"))
            still = []
            for i in bad:
                ok, heard = res2.get(i, (False, ""))
                L = by[i]
                ok = ok or same_line(heard, L.get("asr"), L["text"], L.get("say"))
                print(f"{'OK  ' if ok else 'DIFF'} {i} ({big}) \u2192 {heard}")
                if ok:
                    keep_words[i] = w2[i]
                else:
                    still.append(i)
            bad = still
    return bad


def write_voice(v):
    import numpy as np
    import soundfile as sf
    v = np.asarray(v, np.float32)
    v = v * (0.89 / max(1e-6, float(np.abs(v).max())))
    sf.write(os.path.join(HERE, "voice.wav"), v, SR, subtype="PCM_24")
    return v


def pauses(v):
    """silences longer than 0.25 s, measured on the audio (40 dB under the loud level): the checker's word times end
    early before a comma, so gaps between words overstate them"""
    import numpy as np
    hop = SR // 100
    lev = 10 * np.log10((np.asarray(v, float)[: len(v) // hop * hop].reshape(-1, hop) ** 2).mean(1) + 1e-12)
    quiet = lev < np.percentile(lev[lev > lev.max() - 45], 95) - 40
    edges = np.flatnonzero(np.diff(np.concatenate([[0], quiet.astype(int), [0]])))
    runs = (edges[1::2] - edges[::2]) / 100.0
    return float(runs[runs > 0.25].sum())


def report(v, words, lines=None):
    said = [w for w in words if norm(w["w"])]
    n = sum(len(L["text"].split()) for L in lines) if lines else len(said)     # the script's count: the checker writes "74" as one word
    span = said[-1]["e"] - said[0]["s"] if said else 0.0
    pace = n / span if span else 0.0
    print(f"voice.wav {len(v) / SR:.2f} s, {n} words, {pace:.2f} words/s (style: {PACE[0]}-{PACE[1]}), "
          f"silences over 0.25 s add up to {pauses(v):.2f} s (the style has almost none)")
    if pace and not PACE[0] <= pace <= PACE[1]:
        print("  pace is outside the style's range" + (f": {'raise' if pace < PACE[0] else 'lower'} SPEED (now {SPEED}), "
              f"then listen: a faster voice swallows more consonants" if lines else ""))
    if lines:
        for L in lines:
            who = f"[{L['speaker']}] " if L.get("speaker") else ""
            print(f"  {L['id']} {L['t0']:6.2f}-{L['t1']:6.2f}  {who}{L['text']}")


def speech_db(a):
    """the level of the speech in a take (dB): the mean power of its 10 ms frames within 30 dB of its loudest, so the
    pauses and the word tails do not pull it down"""
    import numpy as np
    hop = SR // 100
    fr = np.asarray(a, float)[: len(a) // hop * hop].reshape(-1, hop)
    lev = 10 * np.log10((fr ** 2).mean(1) + 1e-12)
    act = lev[lev > lev.max() - 30]
    return float(10 * np.log10(np.mean(10 ** (act / 10)) + 1e-12))


def fade(a):
    import numpy as np
    n = min(int(FADE * SR), len(a) // 2)
    if n:
        r = np.linspace(0.0, 1.0, n, dtype=np.float32)
        a[:n] *= r
        a[-n:] *= r[::-1]
    return a


MOUTH_DB = (-20, -11, -4)   # dB under the take's loud level where the mouth goes 0 -> 1 -> 2 -> 3


def mouth_track(a):
    """mouth level per picture frame for one take: 0 shut, 1 small, 2 open, 3 wide. The level follows the vowel band
    (250-1800 Hz: vowels open the mouth, an "s" or "f" does not) in a 1.2-frame window around each frame, relative to
    the take's own loud level (a quiet voice flaps as much as a loud one). One-frame flickers are removed (a mouth that
    changes every frame looks like a buzz, not speech), and the track starts and ends shut. Tuned on Kokoro takes: a
    snide line comes out about 30 % shut with levels 1-3 spread across the syllables."""
    import numpy as np
    from scipy import signal
    sos = signal.butter(2, [250, 1800], btype="band", fs=SR, output="sos")
    x = signal.sosfiltfilt(sos, np.asarray(a, float))
    hop = SR / FPS
    n = int(np.ceil(len(x) / hop)) + 1
    lev = np.empty(n)
    for f in range(n):
        c = f * hop + hop / 2
        s, e = int(max(0, c - 0.6 * hop)), int(min(len(x), c + 0.6 * hop))
        lev[f] = 10 * np.log10((x[s:e] ** 2).mean() + 1e-12) if e > s else -120.0
    top = np.percentile(lev[lev > lev.max() - 30], 95)
    q = np.digitize(lev - top, MOUTH_DB)
    pad = np.concatenate([[0], q, [0]])
    q = np.array([sorted(pad[i: i + 3])[1] for i in range(len(q))])   # 3-frame median: no one-frame flicker
    q[0] = 0
    return "".join(str(int(v)) for v in q) + "0"


def story_dir():
    """the story folder (slug from ../short.json), else this file's folder"""
    cfg = os.path.join(HERE, "..", "short.json")
    if os.path.exists(cfg):
        slug = json.load(open(cfg, encoding="utf-8")).get("slug")
        d = os.path.join(HERE, "..", "src", "videos", slug or "")
        if slug and os.path.isdir(d):
            return d
    return HERE


def write_talk(tracks):
    """talk.ts for engine/talk.ts: into the story folder (slug from ../short.json), else next to this file"""
    dest = story_dir()
    body = ",\n".join(f'  {{ id: "{t["id"]}", speaker: "{t["speaker"]}", f0: {t["f0"]}, m: "{t["m"]}" }}' for t in tracks)
    with open(os.path.join(dest, "talk.ts"), "w", encoding="utf-8") as f:
        f.write("// STORY, written by voice/make_voice.py (do not edit by hand: run it again). Mouth tracks of the character lines.\n"
                'import type { Talk } from "./engine/talk";\n'
                f"export const TALK: Talk[] = [{chr(10) + body + chr(10) if tracks else ''}];\n")
    return os.path.normpath(os.path.join(dest, "talk.ts"))


def caption_words(words, lines):
    """the script's own words (text, not say / not what the checker heard) timed from words.json, for the burned-in
    captions: per line the script words are aligned to the heard ones; a run that differs (\"1902\" heard as \"nineteen
    oh two\", \"two-thirds\" as \"two thirds\") shares the heard run's time by length. [[w, s, e, line, speaker?], ...]"""
    by = {L["id"]: L for L in lines}
    out, ids = [], []
    for w in words:                                    # line order as spoken
        if w.get("line") not in ids:
            ids.append(w.get("line"))
    for lid in ids:
        heard = [w for w in words if w.get("line") == lid]
        L = by.get(lid)
        sp = heard[0].get("speaker") if heard else None
        if not L:                                      # no script for it (a recording): the heard words as they are
            out += [[w["w"], w["s"], w["e"], lid or "", sp] for w in heard]
            continue
        said = L["text"].split()
        a = [norm(t.replace("-", "")) for t in said]
        b = [norm(w["w"].replace("-", "")) for w in heard]
        prev = heard[0]["s"] if heard else 0.0
        for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
            if op == "equal":
                for k in range(i2 - i1):
                    h = heard[j1 + k]
                    out.append([said[i1 + k], h["s"], h["e"], lid, sp]); prev = h["e"]
            elif i2 > i1:                              # replace / insert: share the heard run (or a zero-length slot)
                s0, e0 = (heard[j1]["s"], heard[j2 - 1]["e"]) if j2 > j1 else (prev, prev)
                n = [max(1, len(t)) for t in said[i1:i2]]
                t = s0
                for k, c in enumerate(n):
                    e = round(s0 + (e0 - s0) * sum(n[: k + 1]) / sum(n), 3)
                    out.append([said[i1 + k], round(t, 3), e, lid, sp]); t = e
                prev = e0
    return out


def write_captions(words, lines):
    """words.ts for engine/captions.tsx: into the story folder, like talk.ts"""
    dest = story_dir()
    rows = caption_words(words, lines)
    body = ",\n".join("  " + json.dumps([w, s, e, lid] + ([sp] if sp else []), ensure_ascii=False) for w, s, e, lid, sp in rows)
    with open(os.path.join(dest, "words.ts"), "w", encoding="utf-8") as f:
        f.write("// STORY, written by voice/make_voice.py (do not edit by hand: hand-fix voice/words.json, then make_voice.py --captions).\n"
                "// The script's words with their times in voice.wav (s): the burned-in captions (engine/captions.tsx).\n"
                'import type { Word } from "./engine/captions";\n'
                f"export const WORDS: Word[] = [{chr(10) + body + chr(10) if rows else ''}];\n")
    return os.path.normpath(os.path.join(dest, "words.ts"))


def voices_of(lines):
    """every line's voice: the narrator's VOICE, a speaker's own voice (the first one given on its lines, else CHAR_VOICE)"""
    own = {}
    for L in lines:
        if L.get("speaker") and L.get("voice"):
            own.setdefault(L["speaker"], L["voice"])
    out = []
    for L in lines:
        sp = L.get("speaker")
        out.append(L.get("voice") or (own.get(sp, CHAR_VOICE) if sp else VOICE))
    used = {}
    for L, v in zip(lines, out):
        if L.get("speaker"):
            used.setdefault(v, set()).add(L["speaker"])
            if v == VOICE:
                die(f"line {L['id']}: the speaker '{L['speaker']}' has the narrator's voice ({VOICE}); give it its own \"voice\"", 2)
    for v, sps in used.items():
        if len(sps) > 1:
            print(f"note: speakers {', '.join(sorted(sps))} share the voice {v}: give each its own \"voice\" if they talk in the same short")
    return out


def generated(keep):
    import numpy as np
    import soundfile as sf
    import soxr
    src = os.path.join(HERE, "lines.json")
    if not os.path.exists(src):
        die(f"{src} not found (see the top of this file for its format)", 2)
    lines = json.load(open(src, encoding="utf-8"))
    ids = [L["id"] for L in lines]
    if len(set(ids)) != len(ids):
        die("two lines in lines.json share an id", 2)
    os.makedirs(RAW, exist_ok=True)
    # the tools read their own copy: "say" becomes the spoken text, and the checker expects it unless "asr" says otherwise
    voices = voices_of(lines)
    mk = lambda L, v: dict(id=L["id"], text=L.get("say", L["text"]), voice=v, speed=L.get("speed", SPEED),
                           **({"asr": L["asr"]} if "asr" in L else {}))
    tts = [mk(L, v) for L, v in zip(lines, voices)]
    tts_json = os.path.join(RAW, "tts_lines.json")
    json.dump(tts, open(tts_json, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    if not keep:
        for f in os.listdir(RAW):                      # a line removed from the script must not leave its take behind
            if f.endswith(".wav"):
                os.remove(os.path.join(RAW, f))
        if subprocess.run([sys.executable, tool("tts.py"), tts_json, RAW]).returncode:
            die("the voice was not generated (see the message above)", 2)
    missing = [i for i in ids if not os.path.exists(os.path.join(RAW, i + ".wav"))]
    if missing:
        die(f"no recording in raw/ for {', '.join(missing)}: run again without --keep", 2)
    heard = {}
    bad = check_lines(lines, tts, ids, heard)
    # slower takes for the lines that still fail (Kokoro swallows consonants when it is fast)
    for _ in range(0 if keep else RETRIES):
        slow = [i for i in bad if float(next(L for L in lines if L["id"] == i).get("speed", SPEED)) - SPEED_STEP >= MIN_SPEED - 1e-9]
        if not slow:
            break
        for L in lines:
            if L["id"] in slow:
                old_sp = float(L.get("speed", SPEED))
                L["speed"] = round(old_sp - SPEED_STEP, 2)
                print(f"retry {L['id']} slower: speed {old_sp:g} -> {L['speed']:g}")
        tts = [mk(L, v) for L, v in zip(lines, voices)]
        json.dump(tts, open(tts_json, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
        sub_json = os.path.join(RAW, "tts_retry.json")
        json.dump([x for x in tts if x["id"] in slow], open(sub_json, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
        if subprocess.run([sys.executable, tool("tts.py"), sub_json, RAW]).returncode:
            die("the voice was not generated (see the message above)", 2)
        fixed = set(slow) - set(check_lines(lines, tts, slow, heard))
        bad = [i for i in bad if i not in fixed]
        if fixed:                                      # keep the speed that passed, so the next run makes the same take
            json.dump(lines, open(src, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
            print(f"lines.json: new speed kept for {', '.join(sorted(fixed))}")
    json.dump(heard, open(os.path.join(RAW, "words.json"), "w", encoding="utf-8"), indent=0, ensure_ascii=False)
    if bad:
        die(f"{', '.join(bad)} still differ after the fairer comparison, a second model and slower takes. Listen to raw/<id>.wav, then fix the line in lines.json: "
            "\"say\" (spell a number or a name the way it sounds), a comma, another \"speed\"; or, if it sounds right and the "
            "checker mishears it, put what the checker hears in \"asr\". Then run again (--keep when only \"asr\" changed). "
            "Nothing was assembled.")
    takes = []
    for L in lines:
        a, sr = sf.read(os.path.join(RAW, L["id"] + ".wav"), dtype="float32")
        if a.ndim > 1:
            a = a.mean(1)
        takes.append(soxr.resample(a, sr, SR, quality="HQ").astype(np.float32) if sr != SR else a.astype(np.float32))
    # level match: every character line to the narrator's typical line (the narration itself is left as it is)
    narr = [speech_db(a) for L, a in zip(lines, takes) if not L.get("speaker")]
    ref = float(np.median(narr)) if narr else None
    parts, words, timed, tracks, t = [np.zeros(int(LEAD * SR), np.float32)], [], [], [], LEAD
    for i, (L, a) in enumerate(zip(lines, takes)):
        sp = L.get("speaker")
        g = (ref - speech_db(a) if sp and ref is not None else 0.0) + float(L.get("gain", 0.0))
        a = fade(a * np.float32(10 ** (g / 20)))
        nxt = lines[i + 1] if i + 1 < len(lines) else None
        turn = nxt is not None and (nxt.get("speaker") or None) != (sp or None)
        d, gap = len(a) / SR, float(L.get("gap", TURN_GAP if turn else GAP))
        for w, s, e in heard[L["id"]]:
            s, e = min(max(0.0, s), d), min(max(0.0, e), d)
            words.append(dict(w=w, s=round(t + s, 3), e=round(t + max(s, e), 3), line=L["id"], **({"speaker": sp} if sp else {})))
        timed.append(dict(id=L["id"], text=L["text"], t0=round(t, 3), t1=round(t + d, 3), speaker=sp, gain=g))
        if sp:
            tracks.append(dict(id=L["id"], speaker=sp, f0=int(round(t * FPS)) - TALK_LEAD, m=mouth_track(a)))
        parts += [a, np.zeros(int(gap * SR), np.float32)]
        t += d + gap
    v = write_voice(np.concatenate(parts[:-1]))        # no pause after the last line
    json.dump(words, open(os.path.join(HERE, "words.json"), "w", encoding="utf-8"), indent=0, ensure_ascii=False)
    talk = write_talk(tracks)
    print(f"captions: {write_captions(words, lines)}")
    report(v, words, timed)
    if tracks:
        print(f"character lines ({len(tracks)}), matched to the narrator's level; mouth tracks in {talk}:")
        for T in tracks:
            L = next(x for x in timed if x["id"] == T["id"])
            print(f"  {T['id']} {T['speaker']}: frames {T['f0']}-{T['f0'] + len(T['m']) - 1}, level {L['gain']:+.1f} dB, "
                  f"mouth open {sum(c != '0' for c in T['m']) / len(T['m']):.0%} of the line")
    else:
        print("WARNING: no character line (no \"speaker\" in lines.json). Every short needs at least one snide remark in a "
              "character's own voice (SKILL.md \"Never break\", references/PIPELINE.md step 2 \"Character lines\"): add it to the script before going on.")


def recorded(path):
    """your own recording: resample to voice.wav, time every word, and compare what was said with lines.json"""
    import numpy as np
    import soundfile as sf
    import soxr
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        die("faster-whisper is missing: run this with the Lemo-Opuscar library's venv Python (voice tier installed)", 2)
    a, sr = sf.read(path, dtype="float32")
    if a.ndim > 1:
        a = a.mean(1)
    v = write_voice(soxr.resample(a, sr, SR, quality="HQ") if sr != SR else a)
    model = WhisperModel(os.environ.get("WHISPER_MODEL") or "base.en", device="cpu", compute_type="int8")
    segs, _ = model.transcribe(soxr.resample(v, SR, 16000, quality="HQ").astype(np.float32), beam_size=5, language="en", word_timestamps=True)
    words = [dict(w=w.word.strip(), s=round(w.start, 3), e=round(w.end, 3)) for s in segs for w in s.words]
    json.dump(words, open(os.path.join(HERE, "words.json"), "w", encoding="utf-8"), indent=0, ensure_ascii=False)
    print(f"captions: {write_captions(words, [])} (the words as heard: fix their spelling in words.json, then --captions)")
    report(v, words)
    src = os.path.join(HERE, "lines.json")
    if not os.path.exists(src):
        print("no lines.json next to this file: the recording was not compared with the script")
        return
    want = [norm(w) for L in json.load(open(src, encoding="utf-8")) for w in L["text"].replace("-", " ").split()]
    want, got = [w for w in want if w], [norm(w["w"]) for w in words if norm(w["w"])]
    said = [w for w in words if norm(w["w"])]
    bad = 0
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, want, got, autojunk=False).get_opcodes():
        if op == "equal":
            continue
        a_, b_ = " ".join(want[i1:i2]), " ".join(got[j1:j2])
        number = bool(re.search(r"\d", a_ + b_))          # "seventy four" comes back as "74": not a slip, but not checked either
        bad += not number
        at = said[min(j1, len(said) - 1)]["s"] if said else 0.0
        print(f"  {'NUM ' if number else 'DIFF'} at {at:6.2f} s: script '{a_}' / heard '{b_}'")
    print("the recording matches the script (NUM = a number written differently: check those by ear)" if not bad else
          f"{bad} place(s) differ from the script: listen there, and record the line again if it is a slip")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    args = sys.argv[1:]
    if args[:1] in (["-h"], ["--help"]):
        print(__doc__)
    elif args[:1] == ["--recorded"] and len(args) == 2:
        recorded(args[1])
    elif args in ([], ["--keep"]):
        generated(keep=bool(args))
    elif args == ["--captions"]:
        ws = json.load(open(os.path.join(HERE, "words.json"), encoding="utf-8"))
        src = os.path.join(HERE, "lines.json")
        print(f"captions: {write_captions(ws, json.load(open(src, encoding='utf-8')) if os.path.exists(src) else [])}")
    else:
        die("usage: make_voice.py [--keep] | --recorded take.wav | --captions", 2)
