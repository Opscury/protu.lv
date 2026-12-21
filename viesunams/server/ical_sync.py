#!/usr/bin/env python3
"""Booking.com, Airbnb un Google kalendāru (iCal) sinhronizācija viesu nama lapai. Tikai standarta bibliotēka.

    ical_sync.py config.json          (cron: ik pēc 30 minūtēm)

Nolasa katras istabas kalendārus un mapē "out" uzraksta:
  brivs.json                aizņemtie datumi lapas kalendāram; bez vārdiem un bez avota
  ical/<istaba>-<avots>.ics kalendārs, ko pievieno šim portālam: visu PĀRĒJO avotu rezervācijas
                            (paša portāla datumus tam atpakaļ nesūta, citādi tie nekad neatbrīvotos)

Ja kādu kalendāru nevar nolasīt, paliek tā pēdējā zināmā versija: labāk lieks aizņemts datums nekā dubulta rezervācija.
Ja pēdējās versijas nav, nekas netiek rakstīts un skripts beidzas ar kļūdu.

config.json: {"out": "/var/www/<vietne>/ical-out", "state": "/var/lib/<vietne>/ical.json", "timezone": "Europe/Riga",
              "rooms": {"darza": {"booking": "https://…", "airbnb": "https://…", "tiesi": "https://calendar.google.com/…"}}}
"""
import json
import os
import re
import sys
import urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo


def parse_date(value, params, tz):
    """DTSTART/DTEND vērtība → vietējais datums."""
    if len(value) == 8:
        return date(int(value[:4]), int(value[4:6]), int(value[6:]))
    moment = datetime.strptime(value.rstrip("Z"), "%Y%m%dT%H%M%S")
    if value.endswith("Z"):
        moment = moment.replace(tzinfo=timezone.utc)
    else:
        match = re.search(r"TZID=\"?([^;\":]+)", params)
        try:
            moment = moment.replace(tzinfo=ZoneInfo(match.group(1)) if match else tz)
        except Exception:  # nepazīstams TZID nosaukums
            moment = moment.replace(tzinfo=tz)
    return moment.astimezone(tz).date()


def parse_ics(text, tz, today):
    """iCal teksts → [(no, līdz)], līdz = izbraukšanas diena. Pagājušo un atcelto izlaiž."""
    if "BEGIN:VCALENDAR" not in text or "END:VCALENDAR" not in text:
        raise ValueError("nav pilns iCal kalendārs")
    ranges, event = [], None
    for line in re.sub(r"\r?\n[ \t]", "", text).splitlines():
        if line == "BEGIN:VEVENT":
            event = {}
        elif line == "END:VEVENT" and event is not None:
            if "DTSTART" in event and event.get("STATUS", ("", ""))[1] != "CANCELLED":
                if "RRULE" in event:
                    raise ValueError("atkārtoti notikumi (RRULE) netiek atbalstīti")
                start = parse_date(event["DTSTART"][1], event["DTSTART"][0], tz)
                end = parse_date(event["DTEND"][1], event["DTEND"][0], tz) if "DTEND" in event else start
                end = max(end, start + timedelta(days=1))
                if end > today:
                    ranges.append((start.isoformat(), end.isoformat()))
            event = None
        elif event is not None and ":" in line:
            # Vērtību atdala pirmais kols ārpus pēdiņām.
            match = re.match(r'((?:[^":]|"[^"]*")+):(.*)', line)
            if match:
                key, _, params = match.group(1).partition(";")
                event.setdefault(key.upper(), (params, match.group(2).strip()))
    return sorted(set(ranges))


def merge(ranges):
    merged = []
    for start, end in sorted(ranges):
        if merged and start <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    return merged


def render_ics(room, ranges, now):
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//protu.lv//viesunams//LV", "CALSCALE:GREGORIAN"]
    for start, end in ranges:
        s, e = start.replace("-", ""), end.replace("-", "")
        lines += ["BEGIN:VEVENT", f"UID:{room}-{s}-{e}@protu.lv", f"DTSTAMP:{now:%Y%m%dT%H%M%SZ}",
                  f"DTSTART;VALUE=DATE:{s}", f"DTEND;VALUE=DATE:{e}", "SUMMARY:Aiznemts", "END:VEVENT"]
    return "\r\n".join(lines + ["END:VCALENDAR", ""])


def write(path, text):
    """Vispirms blakus, tad pārsauc: lapa nekad neredz pusi faila."""
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_name(path.name + ".tmp")
    temp.write_text(text, encoding="utf-8", newline="")
    os.replace(temp, path)


def fetch(url):
    request = urllib.request.Request(url, headers={"User-Agent": "viesunams-ical/1"})
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.read(5_000_000).decode("utf-8", "replace")


def sync(config, fetch=fetch, now=None):
    """Atgriež brīdinājumus par kalendāriem, kam lietota pēdējā zināmā versija."""
    now = now or datetime.now(timezone.utc)
    tz = ZoneInfo(config.get("timezone", "Europe/Riga"))
    today = now.astimezone(tz).date()
    state_path = Path(config["state"])
    state = json.loads(state_path.read_text(encoding="utf-8")) if state_path.exists() else {}
    fresh, warnings = {}, []
    for room, sources in config["rooms"].items():
        fresh[room] = {}
        for source, url in sources.items():
            try:
                fresh[room][source] = parse_ics(fetch(url), tz, today)
            except Exception as error:
                old = state.get(room, {}).get(source)
                if old is None:
                    raise RuntimeError(f"{room}/{source}: {error}; pēdējās zināmās versijas nav") from error
                fresh[room][source] = [tuple(r) for r in old]
                warnings.append(f"{room}/{source}: {error}; lietota pēdējā zināmā versija")
    out = Path(config["out"])
    rooms = {}
    for room, sources in fresh.items():
        rooms[room] = [{"from": a, "to": b} for a, b in merge(r for ranges in sources.values() for r in ranges)]
        for target in sources:
            others = merge(r for source, ranges in sources.items() if source != target for r in ranges)
            write(out / "ical" / f"{room}-{target}.ics", render_ics(room, others, now))
    write(state_path, json.dumps(fresh))
    write(out / "brivs.json", json.dumps({"updated": now.isoformat(timespec="seconds"), "rooms": rooms}))
    return warnings


if __name__ == "__main__":
    problems = sync(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")))
    for problem in problems:
        print(problem, file=sys.stderr)
    sys.exit(1 if problems else 0)
