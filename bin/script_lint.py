#!/usr/bin/env python3
"""Script lint: measures a short's script against the reference channel's numbers (35 story shorts, Dec 2026).

  python3 bin/script_lint.py <project>/SCRIPT.md        (reads the Line column of the script table)
  python3 bin/script_lint.py --text plain.txt           (a plain-text script)
  python3 bin/script_lint.py --mode D ...               (second-person / explainer mode: relaxes the hook and ending checks)
  (default --mode A is also the right mode for archetypes B and C)

Every FAIL must be fixed before the script goes to the user. A WARN needs a reason written in SCRIPT.md.
The numbers only catch the rhythm and the shape; references/SCRIPT_GUIDE.md's checklist judges the story.
"""
import re, sys, statistics as st

CONNECT = ("so", "but", "then", "and", "because", "until", "while", "now", "still", "yet", "instead", "meanwhile",
           "eventually", "soon", "by", "within", "when", "every", "the next", "one", "that's", "well", "you see")
BANNED = [r"\bluckily\b", r"\bunluckily\b", r"\bto this day\b", r"\bhow did we get here\b", r"\bthe moral\b",
          r"\blesson learned\b", r"\bfun fact\b", r"\bin conclusion\b", r"\blike and subscribe\b"]

CANT_DRAW = re.compile(r"(?<!out )(?:seen |shot |viewed )?from behind(?! (?:his|her|their|the|a) (?:desk|counter|wall|door|tree|car|bush))|"
                       r"backs? to (?:us|the (?:camera|lens|viewer))|back view|looks? down|looking down|"
                       r"leans? (?:in|forward|over)|leaning (?:in|forward|over)|tilts? (?:his|her|their) head", re.I)


def read_script(path, text_mode):
    raw = open(path, encoding="utf-8").read()
    if text_mode:
        return raw.strip(), []
    lines, speaker_lines = [], []
    col = None
    for row in raw.splitlines():
        if not row.lstrip().startswith("|"):
            if lines:  # the script table ended: later tables (shot plan) are not script lines
                break
            continue
        cells = [c.strip() for c in row.strip().strip("|").split("|")]
        if col is None and any(c.lower() == "line" for c in cells):
            col = [c.lower() for c in cells].index("line")
            continue
        if col is None or set(row.strip()) <= set("|-: ") or col >= len(cells):
            continue
        if not re.match(r"\d", cells[0]):
            continue
        cell = cells[col]
        m = re.match(r"\[([a-zA-Z0-9_]+)\]\s*(.*)", cell)
        if m:
            speaker_lines.append((m.group(1), m.group(2)))
            cell = m.group(2)
        lines.append(cell)
    if col is None:
        sys.exit("no script table with a 'Line' column found (or use --text)")
    return " ".join(lines), speaker_lines


def sentences(t):
    t = re.sub(r"\s+", " ", t)
    parts = re.split(r'(?<=[.!?…])["”]?\s+(?=["“]?[A-Z0-9])', t)
    return [p.strip() for p in parts if p.strip()]


def wc(s):
    return len(re.findall(r"[A-Za-z0-9']+", s))


def main():
    args = sys.argv[1:]
    text_mode = "--text" in args
    mode = "A"
    if "--mode" in args:
        mode = args[args.index("--mode") + 1].upper()
    paths = [a for a in args if not a.startswith("--") and a.upper() not in ("A", "B", "C", "D")]
    if not paths:
        sys.exit(__doc__)
    t, spk = read_script(paths[0], text_mode)
    S = sentences(t)
    W = [wc(s) for s in S]
    N = sum(W)
    fails, warns, info = [], [], []

    def check(ok, level, msg):
        if not ok:
            (fails if level == "FAIL" else warns).append(msg)

    med = st.median(W)
    frag = sum(w <= 4 for w in W) / len(W)
    info.append(f"words {N} (~{N/3.7:.0f} s at 3.7 w/s) · sentences {len(S)} · median {med:g} words · "
                f"<=4-word sentences {frag:.0%} · longest {max(W)}")
    check(140 <= N <= 300, "FAIL", f"length {N} words: the reference runs 112-295 (aim 190-240, ~50-65 s)")
    check(N <= 240, "WARN", f"{N} words is over the 190-240 aim (reference median ~220): cut the lines that only "
          "carry a gag or a side character")
    check(N >= 165, "WARN", f"{N} words is short: the reference's sub-45 s videos are its weakest (aim 190-240)")
    stud = re.findall(r"\bstud(?:y|ies)\b|\bresearchers?\b|\buniversity\b|\bscientists found\b", t, re.I)
    check(not stud, "FAIL", f"studies in the narration {stud}: say the effect as an event, keep the source in the facts list")
    pct = re.findall(r"\b\d+(?:\.\d+)? ?(?:percent|%)", t, re.I)
    check(len(pct) <= 1, "FAIL", f"statistics in the narration {pct}: at most one, said as part of the story")
    check(not pct, "WARN", f"a percentage {pct}: fine once as a story beat ('gets 90 percent of them right'), never as a study result")
    msg = (f"median sentence {med:g} words: the reference's median is 14 (most videos 10-20). "
           "Join clipped sentences with so / but / then / and / because / until")
    check(8 <= med <= 28, "FAIL", msg)
    check(11 <= med <= 17 or not (8 <= med <= 28), "WARN", msg)
    msg = (f"{frag:.0%} of sentences have <=4 words: the reference median is 7 % (max 26 %). No fragment stacks "
           "('Charming. Rich. Bored.'); a short line is a punch, used once or twice")
    check(frag <= 0.27, "FAIL", msg)
    check(frag <= 0.15 or frag > 0.27, "WARN", msg)
    runs = max((len(m) for m in re.findall(r"(?:s){3,}", "".join("s" if w <= 5 else "L" for w in W))), default=0)
    check(runs < 5, "FAIL", f"{runs} short sentences (<=5 words) in a row: the reference median is 1, max 4")
    check(runs < 3 or runs >= 5, "WARN", f"{runs} short sentences in a row: allowed once, as a deliberate beat (a count, a quick exchange)")

    years = re.findall(r"\b(1[0-9]{3}|20[0-9]{2})\b(?!s)", t)
    check(not years, "FAIL", f"exact years {years}: the reference never says a year (one '1700s' in 35 videos). "
          "Use 'back then' or a decade at most once")
    hook = S[0]
    hw = wc(hook)
    check(6 <= hw <= 32, "FAIL", f"hook is {hw} words: the reference's first sentence is 6-31, median 14, one full "
          "sentence, no place/date opener")
    check(not re.match(r"^[A-Z][a-z]+,? (in )?1[0-9]{3}", hook), "FAIL", "hook opens on a place/date")
    check(hw <= 22, "WARN", f"hook is {hw} words: the pro's are one hard image, median 14; move the extra to sentence 2")
    if mode != "D":
        hookok = re.match(r"^(He|She|They|A|An|The|Someone|One|If|There|Look|This|When|Every|[A-Z][a-z]+ is)\b", hook)
        check(bool(hookok), "WARN", "hook is not one of the reference forms (He/She did X · If you X, Y · X is ..., "
              "yet Y · Look at these ...)")

    nys = len(re.findall(r"\byou see\b", t, re.I))
    check(nys <= 1, "WARN", f"'You see' {nys} times: the pro uses it once (only 4/35 twice); twice reads as a template")
    first_ys = re.search(r"\byou see\b", t, re.I)
    check(bool(first_ys), "WARN", "no 'You see,': the reference uses it in 25/35, as the bridge into the setting "
          "right after the hook and/or as the pivot into the reveal")

    quotes = re.findall(r'["“][^"”]{2,}["”]', t)
    nq = len(quotes) + (len(spk) if not quotes else 0)
    if mode in ("A", "B", "C"):
        check(nq >= 2, "FAIL", f"{nq} quoted lines: story mode needs 2-4 (the doubters' ridicule, a gloat, a "
              "brush-off) that the ending pays off")
    check(nq <= 6, "WARN", f"{nq} quoted lines: more than 5 turns it into a sketch")
    if not text_mode:
        check(len(spk) >= 1, "FAIL", "no [speaker] character line: the user's rule needs at least one, and it should "
              "be one of the doubters' lines")
        for who, line in spk:
            check(wc(line) <= 10, "WARN", f"[{who}] line is {wc(line)} words: pro ridicule is mostly 3-8, short and blunt")

    pos, mid_q = 0, False
    for s, w in zip(S, W):
        if s.rstrip('"”').endswith("?") and 0.3 <= pos / N <= 0.85:
            mid_q = True
            q = s.split(",")[-1] if wc(s.split(",")[-1]) >= 3 else s
            if wc(q) > 10 and not s.lstrip().startswith(('"', '“')):
                warns.append(f"mystery question is {wc(q)} words: keep it 3-8, no list of props ('{q.strip()[:60]}')")
        pos += w
    check(mid_q or True, "WARN", "no mystery question between 30 % and 85 % ('Wait, ...?', 'But how?', 'So what's in there?')")

    starts = sum(1 for s in S[1:] if s.lower().lstrip('"“').startswith(CONNECT))
    rate = starts / max(1, len(S) - 1)
    info.append(f"sentences opening on a link word (so/but/then/and/...): {rate:.0%}")
    check(rate >= 0.25, "FAIL", f"only {rate:.0%} of sentences open on a link word (reference min 33 %)")
    check(rate <= 0.78, "WARN", f"{rate:.0%} of sentences open on a link word (reference max 75 %): vary the openers")
    check(rate >= 0.33 or rate < 0.25, "WARN", f"only {rate:.0%} of sentences open on a link word: the story should run as a "
          "chain (but / so / then), not a list")

    last = S[-1]
    lw = wc(last)
    if mode != "D":
        msg = (f"last sentence is {lw} words: the reference ends on one of its longest sentences (median 17), "
               "the payoff image or mechanism landing on its last word, not a short button")
        check(lw >= 6, "FAIL", msg)
        check(lw >= 10 or lw < 6, "WARN", msg)
        check(not last.rstrip('"”').endswith("?"), "FAIL", "story mode never ends on a question")
    cite = re.findall(r"\b(?:really did this|really did that|shows exactly this|historians|records show|according to)\b", t, re.I)
    check(not cite, "WARN", f"spoken citation {cite}: say the real fact as a fact about the world, not a source")
    for b in BANNED:
        hit = re.search(b, t, re.I)
        check(not hit, "FAIL", f"banned device/phrase: '{hit.group(0) if hit else b}'")
    past_hook = re.search(r"\b(\w+ed|put|sold|cut|dug|bet|ran|built|hid|stole|told|paid|shot|threw|bought|gave|made|"
                          r"took|sent|drove|spent|wrote|dropped|left)\b", hook)
    if mode == "A":
        check(bool(past_hook), "WARN", "an oddball hook is usually past tense ('He sawed ...'), then the story "
              "switches to present tense")

    import hashlib, os
    ref = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "references", "ref_5grams.txt")
    if os.path.exists(ref):
        hs = {l.strip() for l in open(ref) if l.strip() and not l.startswith("#")}
        tk = re.findall(r"[a-z0-9']+", t.lower())
        nums = re.findall(r"\b\d[\d,]*\b|\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|hundred|thousand)\b", t.lower())
        if len(set(nums)) > 5:
            warns.append(f"{len(set(nums))} different numbers {sorted(set(nums))[:10]}: keep one that matters (and returns) plus 2-3 others")
        hits = []
        for i in range(len(tk) - 4):
            g = " ".join(tk[i:i + 5])
            if hashlib.sha1(g.encode()).hexdigest()[:12] in hs:
                hits.append(g)
        if hits:
            msg = f"{len(hits)} five-word runs match the reference transcripts: " + "; ".join(hits[:8])
            check(len(hits) < 3, "FAIL", msg + " (rewrite in your own words)")
            check(len(hits) >= 3, "WARN", msg + " (fine if it is a common phrase, else rewrite)")

    # shot plan rows that ask for a pose the engine cannot draw: each one cost 4-6 review rounds (Dec 2026: dented-ball
    # "seen from behind", zipper "leans in" / "looks down"), because no fix can make the pose appear
    if not text_mode:
        raw = open(paths[0], encoding="utf-8").read()
        at = raw.find("| # | Place")
        for row in (raw[at:].splitlines() if at >= 0 else []):
            if not row.startswith("|"): break
            cells = [c.strip() for c in row.strip().strip("|").split("|")]
            if not cells or not cells[0].isdigit(): continue
            for m in CANT_DRAW.finditer(row):
                check(False, "WARN", f"shot plan row {cells[0]} asks for \"{m.group(0)}\": the cards have no back view (facing away draws a "
                      "side view), no head that looks down and no lean. Stage it so it reads: a three-quarter toward the thing, a cut "
                      "to an insert of what they look at, people stepping in instead of leaning (or write why it is fine)")
    print("\n".join("  " + i for i in info))
    for f in fails:
        print("FAIL", f)
    for w in warns:
        print("WARN", w)
    print(f"{len(fails)} FAIL, {len(warns)} WARN")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
