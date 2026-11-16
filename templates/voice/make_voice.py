"""Narration for a cartoon short: script lines -> checked voice -> voice.wav + words.json.

    <library>/.venv/bin/python voice/make_voice.py            generate, check, assemble
    <library>/.venv/bin/python voice/make_voice.py --keep     keep the line recordings in raw/, check and assemble again
    <library>/.venv/bin/python voice/make_voice.py --recorded take.wav    use your own recording instead

Copy this file into the project's voice/ folder, next to lines.json:

    [{"id": "l01", "text": "Seventy-four soldiers knocked down an iron bridge just by walking across it."},
     {"id": "l02", "text": "It's 1831, and ...", "say": "It's eighteen thirty-one, and ...", "gap": 0.3}]

  text   the line as written in the script
  say    what the voice is given, when it differs: numbers and years spelled out, a name respelled so it is said right
  asr    what the checker should expect to hear, when it keeps hearing a correct line as something else
  gap    pause after the line in seconds (default GAP); voice / speed override VOICE / SPEED for one line

What it does, with the Lemo-Opuscar library's voice tools (default ~/lemo-opuscar, or LEMO_OPUSCAR_HOME; install its
voice tier with `sh plugin/skills/lemo-opuscar/scripts/setup.sh deps voice`, and run this with the library's venv Python):
  1. core/tts/tts.py       one WAV per line in raw/ (Kokoro, offline)
  2. core/tts/asr_check.py every line is transcribed and compared with the script. A line that differs stops the
                           run: fix it ("say", a comma, another speed, or "asr" if the line sounds right), run again.
                           Kokoro says the same text the same way every time, so only a change gives a new take.
                           The checker can be wrong too (homophones, a swallowed consonant): always listen first.
  3. the lines are joined with their pauses into voice.wav (48 kHz mono, 24-bit, no processing: the mix compresses it)
  4. words.json            every word with its start and end in voice.wav: [{"w", "s", "e", "line"}]. Hand-fix it
                           where a word boundary is off: the whole picture and the mix are timed to this file.
"""
import difflib
import json
import os
import re
import subprocess
import sys

VOICE = "am_michael"   # Kokoro voice: one steady male narrator (am_* American, bm_* British; a wrong name lists them all)
SPEED = 1.2            # Kokoro speed; the style wants 3.5-4.1 words per second (the run prints what it got; 1.2 gives about 3.3)
GAP = 0.18             # pause between lines (s); the style has almost no pauses
LEAD = 0.07            # silence before the first word (the voice starts within the first 4 frames)
PACE = (3.5, 4.1)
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
            print(f"  {L['id']} {L['t0']:6.2f}-{L['t1']:6.2f}  {L['text']}")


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
    tts = [dict(id=L["id"], text=L.get("say", L["text"]), voice=L.get("voice", VOICE), speed=L.get("speed", SPEED),
                **({"asr": L["asr"]} if "asr" in L else {})) for L in lines]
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
    rc = subprocess.run([sys.executable, tool("asr_check.py"), tts_json, RAW, "--lang", "en"]).returncode
    if rc == 1:
        die("the lines marked DIFF above were not said as written. Listen to raw/<id>.wav, then fix the line in lines.json: "
            "\"say\" (spell a number or a name the way it sounds), a comma, another \"speed\"; or, if it sounds right and the "
            "checker mishears it, put what the checker should hear in \"asr\". Then run again (--keep when only \"asr\" changed). "
            "The default checker model is small and mishears homophones; WHISPER_MODEL=small.en is more accurate "
            "(about 480 MB, downloaded on first use). Nothing was assembled.")
    if rc:
        die("the speech check could not run (see the message above). Nothing was assembled.", 2)
    heard = json.load(open(os.path.join(RAW, "words.json"), encoding="utf-8"))
    parts, words, timed, t = [np.zeros(int(LEAD * SR), np.float32)], [], [], LEAD
    for L in lines:
        a, sr = sf.read(os.path.join(RAW, L["id"] + ".wav"), dtype="float32")
        if a.ndim > 1:
            a = a.mean(1)
        a = soxr.resample(a, sr, SR, quality="HQ").astype(np.float32) if sr != SR else a
        d, gap = len(a) / SR, float(L.get("gap", GAP))
        for w, s, e in heard[L["id"]]:
            s, e = min(max(0.0, s), d), min(max(0.0, e), d)
            words.append(dict(w=w, s=round(t + s, 3), e=round(t + max(s, e), 3), line=L["id"]))
        timed.append(dict(id=L["id"], text=L["text"], t0=round(t, 3), t1=round(t + d, 3)))
        parts += [a, np.zeros(int(gap * SR), np.float32)]
        t += d + gap
    v = write_voice(np.concatenate(parts[:-1]))        # no pause after the last line
    json.dump(words, open(os.path.join(HERE, "words.json"), "w", encoding="utf-8"), indent=0, ensure_ascii=False)
    report(v, words, timed)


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
    else:
        die("usage: make_voice.py [--keep] | --recorded take.wav", 2)
