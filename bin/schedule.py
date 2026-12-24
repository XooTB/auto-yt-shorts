#!/usr/bin/env python3
"""When each short goes public: one every `every_days` days, at the hour in channel.json. Nothing has to be looked up on
YouTube: the dates live in schedule.txt (skill root, this machine only, not in git: the repository is public and the
titles are not out yet).

  python3 bin/schedule.py                          list the tracker and the next free date
  python3 bin/schedule.py reserve <upload.json>    right before the upload: takes the next free date for this short,
                                                   writes it into upload.json (publish_at) and prints what to set in Studio
  python3 bin/schedule.py done <slug> <link>       after Studio shows it scheduled: marks it, adds the uploads.log line
  python3 bin/schedule.py drop <slug>              gives a reserved date back (a short that will not be uploaded)

channel.json youtube.schedule: mode "auto" (dates from here) or "none" (no date: the video keeps `privacy`), every_days,
publish_hour_local, timezone. The next date is every_days after the last one in the tracker; when that is already past
(no short for a while) it is the next publish hour at least LEAD hours away. A run that was cut off keeps its date:
reserve again gives the same one while it is still ahead.
"""
import json, os, re, sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(os.environ.get("SCHEDULE_ROOT") or Path(__file__).resolve().parent.parent)   # SCHEDULE_ROOT: tests only
TRACK, LOG = ROOT / "schedule.txt", ROOT / "uploads.log"
LEAD = timedelta(hours=3)      # YouTube needs time to process the video before it goes public
HEAD = "# When each short goes public (bin/schedule.py writes this; dates in UTC): publish time | slug | reserved or scheduled | title | link\n"
FMT = "%Y-%m-%d %H:%M"

def now(): return datetime.fromisoformat(os.environ["SCHEDULE_NOW"]) if os.environ.get("SCHEDULE_NOW") else datetime.now(timezone.utc)
def stop(msg): sys.exit(f"schedule: {msg}")
def clean(t): return re.sub(r"\s+", " ", t.replace("|", "/")).strip()

def load():
    rows = []
    for n, line in enumerate(TRACK.read_text(encoding="utf-8").splitlines() if TRACK.exists() else [], 1):
        if not line.strip() or line.startswith("#"): continue
        p = [x.strip() for x in line.split("|")]
        try: at = datetime.strptime(p[0], FMT).replace(tzinfo=timezone.utc); slug, state = p[1], p[2]
        except (ValueError, IndexError): stop(f"{TRACK} line {n} is not readable, fix it by hand: {line}")
        if state not in ("reserved", "scheduled"): stop(f"{TRACK} line {n}: '{state}' is neither reserved nor scheduled")
        rows.append({"at": at, "slug": slug, "state": state, "title": p[3] if len(p) > 3 else "", "link": p[4] if len(p) > 4 else ""})
    return rows

def save(rows):
    tmp = TRACK.with_suffix(".tmp")
    tmp.write_text(HEAD + "".join(f"{r['at'].astimezone(timezone.utc):{FMT}} | {r['slug']} | {r['state']} | {r['title']} | {r['link']}\n" for r in sorted(rows, key=lambda r: r["at"])), encoding="utf-8")
    os.replace(tmp, TRACK)

def logged():
    """uploads.log: [(slug, publish time or None)] - also the fallback when schedule.txt is missing on a new machine"""
    out = []
    for line in LOG.read_text(encoding="utf-8").splitlines() if LOG.exists() else []:
        m = re.match(r"\d{4}-\d\d-\d\d (\S+) \|", line)
        if not m: continue
        t = re.search(r"\| (\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d)?)Z\s*$", line)
        out.append((m[1], datetime.fromisoformat(t[1]).replace(tzinfo=timezone.utc) if t else None))
    return out

def config():
    y = json.loads((ROOT / "channel.json").read_text(encoding="utf-8"))["youtube"]; s = y.get("schedule", {})
    mode = s.get("mode", "none")
    if mode not in ("auto", "none"): stop(f'channel.json schedule.mode is "{mode}": use "auto" or "none"')
    every, hour = s.get("every_days", 2), s.get("publish_hour_local", 17)
    if not (isinstance(every, int) and every >= 1 and isinstance(hour, int) and 0 <= hour <= 23): stop("channel.json: every_days must be 1 or more, publish_hour_local 0-23")
    return mode, every, hour, ZoneInfo(s.get("timezone", "UTC")), y.get("privacy", "private")

def next_free(rows, every, hour, tz):
    taken = [r["at"] for r in rows] + [t for _, t in logged() if t]
    first = now() + LEAD
    day = first.astimezone(tz).date()
    if taken: day = max(day, max(taken).astimezone(tz).date() + timedelta(days=every))
    while True:
        at = datetime(day.year, day.month, day.day, hour, tzinfo=tz)
        if at >= first: return at.astimezone(timezone.utc)
        day += timedelta(days=1)

def say(at):
    here = at.astimezone()
    off = here.strftime("%z"); off = f"GMT{off[:3]}:{off[3:]}"
    return f"{at:%Y-%m-%d %H:%M} UTC = {here:%a %d %b %Y, %I:%M %p} on this machine ({off})"

def main():
    a = sys.argv[1:]; cmd = a[0] if a else "list"
    mode, every, hour, tz, privacy = config(); rows = load()
    if cmd == "list" and len(a) <= 1:
        for r in rows: print(f"{'published' if r['state'] == 'scheduled' and r['at'] <= now() else r['state']:9}  {say(r['at'])}  {r['slug']}: {r['title']} {r['link']}")
        print("next free: " + say(next_free(rows, every, hour, tz)) if mode == "auto" else f"scheduling is off (channel.json): uploads stay {privacy}")
    elif cmd == "reserve" and len(a) == 2:
        path = Path(a[1]).resolve()
        if path.name != "upload.json" or not path.exists(): stop(f"no upload.json at {path}")
        slug, up = path.parent.name, json.loads(path.read_text(encoding="utf-8"))
        mine = next((r for r in rows if r["slug"] == slug), None)
        if any(s == slug for s, _ in logged()) or (mine and mine["state"] == "scheduled"): stop(f"{slug} is already uploaded (uploads.log / schedule.txt): do not upload it again")
        if mode == "none":
            up.pop("publish_at", None); print(f"scheduling is off (channel.json): upload it as {privacy}")
        else:
            if mine: print(f"an earlier try reserved {say(mine['at'])}: look for this title on Studio's Content page before uploading; if it is there, finish that one")
            if mine and mine["at"] < now() + LEAD: rows.remove(mine); mine = None      # its date went by before it was uploaded
            if not mine:
                mine = {"at": next_free(rows, every, hour, tz), "slug": slug, "state": "reserved", "title": clean(up["title"]), "link": ""}; rows.append(mine)
            mine["title"] = clean(up["title"]); save(rows)
            up["publish_at"] = f"{mine['at']:%Y-%m-%dT%H:%M:%SZ}"
            print(f"{slug} goes public at {say(mine['at'])}\nIn Studio: Visibility > Schedule, and set the date and time of the zone Studio shows there.")
        path.write_text(json.dumps(up, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    elif cmd == "done" and len(a) == 3:
        slug, link = a[1], a[2]
        if not re.fullmatch(r"https://(youtube\.com/shorts/|youtu\.be/)[\w-]{11}", link): stop(f"not a video link: {link}")
        if any(s == slug for s, _ in logged()): stop(f"{slug} is already in uploads.log")
        mine = next((r for r in rows if r["slug"] == slug), None)
        if mode == "auto" and not mine: stop(f"{slug} has no date: run reserve first")
        if mine: mine.update(state="scheduled", link=link); save(rows)
        title = mine["title"] if mine else slug
        old = LOG.read_text(encoding="utf-8") if LOG.exists() else ""
        LOG.write_text(old + ("" if not old or old.endswith("\n") else "\n") + f"{now().astimezone():%Y-%m-%d} {slug} | {title} | {link} | " + (f"{mine['at']:%Y-%m-%dT%H:%M:%SZ}" if mine else privacy) + "\n", encoding="utf-8")
        print(f"recorded {slug}" + (f": public at {say(mine['at'])}" if mine else ""))
    elif cmd == "drop" and len(a) == 2:
        mine = next((r for r in rows if r["slug"] == a[1]), None)
        if not mine: stop(f"{a[1]} is not in {TRACK}")
        if mine["state"] == "scheduled": stop(f"{a[1]} is already scheduled on YouTube: change it in Studio, then edit {TRACK} by hand")
        rows.remove(mine); save(rows); print(f"dropped {a[1]}: its date is free again")
    else: sys.exit(__doc__)

if __name__ == "__main__": main()
