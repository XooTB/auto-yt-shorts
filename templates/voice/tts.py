# Vendored from Lemo-Opuscar (https://github.com/lemomo-ai/lemo-opuscar, commit 3a7132b, core/tts/tts.py), MIT licence:
# see audio/vendor/LICENSE. Changed: the model is read from the skill's data folder; paths and hints.
"""Kokoro offline voice: scripts/py voice/tts.py lines.json out_dir   (make_voice.py runs it)
lines.json = [{"id":..., "text":..., "voice":"bm_george", "speed":0.92, "lang":"en-us"}, ...]
  Defaults: voice=af_bella, speed=0.92, lang=en-us. For Chinese use "lang":"cmn" with a zf_*/zm_* voice (works offline, plain timbre).
Writes out_dir/<id>.wav (24 kHz, leading/trailing silence trimmed) and out_dir/dur.json.
Model: kokoro-v1.0.onnx / voices-v1.0.bin in $SHORTS_DATA/kokoro (default ~/.local/share/cartoon-3d-shorts/kokoro);
  install with sh bin/setup.sh voice in the skill (about 350 MB).
Path limit: the data folder of espeak-ng (which Kokoro uses to turn text into phonemes) must have a real path, after symlinks, shorter than
         160 bytes (a CJK character counts 3), or it is not found and the error names a path on someone else's machine (the one espeak-ng was
         built on). When the venv's own copy is too deep, this script copies that folder once to ~/.cache/cartoon-3d-shorts/espeak-ng-data
         and uses the copy; only if that path is too long as well does it stop and explain.
"""
import sys, json, os, re
if len(sys.argv) < 3 or sys.argv[1] in ('-h', '--help'):
    print(__doc__); sys.exit(0 if len(sys.argv) > 1 and sys.argv[1] in ('-h', '--help') else 2)
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
CJK = re.compile('[぀-ヿ㐀-鿿가-힯豈-﫿]')
DEFAULT_VOICE = {'cmn': 'zf_xiaoxiao'}
lines, out = json.load(open(sys.argv[1], encoding='utf-8')), sys.argv[2]

# check the input first, then load the model (the model takes a few seconds)
wrong = [L['id'] for L in lines if L.get('lang', 'en-us').lower().startswith('en') and CJK.search(L['text'])]
if wrong:
    sys.exit(f"tts.py: line(s) {', '.join(map(str, wrong))} contain Chinese/Japanese/Korean text but lang is English, and Kokoro would read them as noise.\n"
             f"  offline: add \"lang\": \"cmn\" and a zf_*/zm_* voice to those lines")
KOKORO = os.path.join(os.path.expanduser(os.environ.get('SHORTS_DATA') or os.path.join(os.environ.get('XDG_DATA_HOME') or '~/.local/share', 'cartoon-3d-shorts')), 'kokoro')
model, voices = os.path.join(KOKORO, 'kokoro-v1.0.onnx'), os.path.join(KOKORO, 'voices-v1.0.bin')
if not (os.path.exists(model) and os.path.exists(voices)):
    sys.exit(f'tts.py: the Kokoro model is not in {KOKORO}.\n  install it: sh bin/setup.sh voice   (in the cartoon-3d-shorts skill folder; about 350 MB)')
ESPEAK_LIMIT = 160   # measured: the espeak-ng data directory works when its real path is ≤159 bytes; at ≥160 bytes phontab can't be found (symlinks are resolved first, so the real path is what's measured)
try:
    import espeakng_loader
    espeak_dir = os.path.realpath(espeakng_loader.get_data_path())
except Exception:
    espeak_dir = None   # not installed via espeakng_loader (e.g. the system espeak-ng): don't check, let Kokoro report its own error
if espeak_dir and len(espeak_dir.encode('utf-8')) >= ESPEAK_LIMIT:
    # the venv sits too deep: use a copy of the data folder under a short path (made once, refreshed when the package changes)
    import shutil
    short = os.path.realpath(os.path.join(os.path.expanduser('~'), '.cache', 'cartoon-3d-shorts', 'espeak-ng-data'))
    if len(short.encode('utf-8')) < ESPEAK_LIMIT:
        stamp = os.path.join(short, '.source')
        if not (os.path.isdir(short) and os.path.exists(stamp) and open(stamp).read() == espeak_dir):
            shutil.rmtree(short, ignore_errors=True); shutil.copytree(espeak_dir, short)
            open(stamp, 'w').write(espeak_dir)
        espeakng_loader.get_data_path = lambda: short
        espeak_dir = short
if espeak_dir and len(espeak_dir.encode('utf-8')) >= ESPEAK_LIMIT:
    sys.exit(f"tts.py: the Python venv sits under a folder path that is too long for the offline voice engine (espeak-ng),\n"
             f"  and so does the short copy under your home folder ({len(espeak_dir.encode('utf-8'))} bytes, a Chinese character counts as 3; the limit is {ESPEAK_LIMIT - 1}):\n"
             f"    {espeak_dir}\n"
             f"  Set SHORTS_DATA in the machine config to a shorter folder and run `sh bin/setup.sh deps` in the skill again (a moved venv does not work).")
try: from kokoro_onnx import Kokoro
except ImportError: sys.exit('tts.py: kokoro-onnx is missing: sh bin/setup.sh deps (in the skill), and run this with scripts/py')
k = Kokoro(model, voices)
avail = k.get_voices()
for L in lines:
    v = L.get('voice') or DEFAULT_VOICE.get(L.get('lang', 'en-us'), 'af_bella')
    if v not in avail: sys.exit(f"tts.py: unknown voice '{v}' in line '{L['id']}'.\n  available: {', '.join(avail)}")
os.makedirs(out, exist_ok=True); dur = {}
for L in lines:
    lang = L.get('lang', 'en-us')
    a, sr = k.create(L['text'], voice=L.get('voice') or DEFAULT_VOICE.get(lang, 'af_bella'), speed=L.get('speed', .92), lang=lang)
    nz = np.where(np.abs(a) > (np.abs(a).max() if len(a) else 0) * .02)[0]
    if len(nz): a = a[max(0, nz[0] - int(.03 * sr)): nz[-1] + int(.08 * sr)]   # trim leading/trailing silence; if the whole clip is nearly silent, keep it as is
    else: print('warning: line', L['id'], 'is silent', file=sys.stderr)
    sf.write(os.path.join(out, f"{L['id']}.wav"), a, sr); dur[L['id']] = round(len(a) / sr, 3)
    print(L['id'], dur[L['id']], L['text'])
json.dump(dur, open(os.path.join(out, 'dur.json'), 'w', encoding='utf-8'), indent=1)
