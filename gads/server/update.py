#!/usr/bin/env python3
"""Weather archive for gads.protu.lv, standard library only.

Usage: update.py OUT_DIR [--all] [place ...]
Every night: re-reads the daily record of each place (NOAA GHCN-Daily, CC0) if it changed, and this year's
hourly record (NOAA GHCNh, CC0) for places whose daily record is thin. --all also re-reads old hourly years.

OUT_DIR/<id>.json  {"start":"1931-01-01","lo":-9.1,"hi":21.3,"t":[tenths of a degree or null per day],
                     "borrowed":[[first index, days, place the readings came from]]}
OUT_DIR/places.json  what the page lists, with the first and last date of each place
OUT_DIR/.cache/  raw daily means, so that one failed download never loses history
"""
import csv, datetime as dt, io, json, os, sys, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor

DAILY = "https://www.ncei.noaa.gov/data/global-historical-climatology-network-daily/access/{}.csv"
HOURLY = "https://www.ncei.noaa.gov/oa/global-historical-climatology-network/hourly/access/by-year/{1}/psv/GHCNh_{0}_{1}.psv"
HERE = os.path.dirname(os.path.abspath(__file__))
UA = {"User-Agent": "weather-archive/1.0"}


def get(url, since=None):
    """Bytes and Last-Modified; (None, since) when unchanged; (b"", None) when there is no such file."""
    h = dict(UA)
    if since: h["If-Modified-Since"] = since
    for n in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=45) as r:
                return r.read(), r.headers.get("Last-Modified")
        except urllib.error.HTTPError as e:
            if e.code == 304: return None, since
            if e.code == 404: return b"", None
            err = e
        except OSError as e: err = e
        time.sleep(5 * (n + 1))
    raise err


def daily(raw):
    """{date: tenths}. The mean of max and min where both exist, else the station's own average: one method for the whole record as far as possible."""
    out = {}
    for r in csv.DictReader(io.StringIO(raw.decode("utf-8"))):
        def v(k):
            s = (r.get(k) or "").strip()
            flag = (r.get(k + "_ATTRIBUTES") or ",,").split(",")
            return int(s) if s and not (len(flag) > 1 and flag[1].strip()) else None
        hi, lo, av = v("TMAX"), v("TMIN"), v("TAVG")
        if hi is not None and lo is not None and hi >= lo: out[r["DATE"]] = round((hi + lo) / 2)
        elif av is not None: out[r["DATE"]] = av
    return out


BAD = set("2367")  # suspect and erroneous codes in the older sources


def hourly(raw):
    """Same mean of max and min, only for days with readings spread over the whole day."""
    days = {}
    f = io.StringIO(raw.decode("utf-8", "replace"))
    head = f.readline().rstrip("\n").split("|")
    ix = {k: i for i, k in enumerate(head)}
    d, h, t, q = ix["DATE"], ix["Hour"], ix["temperature"], ix["temperature_Quality_Code"]
    for line in f:
        p = line.rstrip("\n").split("|")
        if len(p) <= q or not p[t] or p[q].strip() in BAD or p[q].strip().isalpha(): continue
        x = float(p[t])
        if -60 < x < 55: days.setdefault(p[d][:10], {}).setdefault(int(p[h]), []).append(x)
    out = {}
    for k, hs in days.items():
        if len({x // 6 for x in hs}) == 4 or (len(hs) >= 4 and max(hs) - min(hs) >= 15):
            v = [sum(x) / len(x) for x in hs.values()]
            out[k] = round((max(v) + min(v)) * 5)
    return out


def write(path, obj):
    with open(path + ".tmp", "w", encoding="utf-8") as f: json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
    os.replace(path + ".tmp", path)


def load(path):
    try:
        with open(path, encoding="utf-8") as f: return json.load(f)
    except (OSError, ValueError): return {}


def own(place, out, full):
    """Everything this place measured itself: {date: tenths}."""
    pid, dailies = place[0], place[4]
    cpath = os.path.join(out, ".cache", pid + ".json")
    c = load(cpath); c.setdefault("seen", {}); c.setdefault("daily", {}); c.setdefault("hourly", {})
    for s in dailies:
        raw, seen = get(DAILY.format(s), c["seen"].get(s))
        if raw: c["daily"][s] = daily(raw); c["seen"][s] = seen
    if len(place) > 5:
        s, first = place[5]; now = dt.date.today()

        def year(y):
            k = f"{s}-{y}"
            if c["hourly"].get(k) is not None and y < now.year - (now.month == 1) and not full: return
            raw, seen = get(HOURLY.format(s, y), c["seen"].get(k))
            if raw is None: return
            new = hourly(raw) if raw else {}
            if len(new) >= len(c["hourly"].get(k) or {}): c["hourly"][k] = new
            c["seen"][k] = seen
        with ThreadPoolExecutor(6) as ex: list(ex.map(year, range(first, now.year + 1)))
    write(cpath, c)
    days = {}
    for part in [c["daily"].get(s, {}) for s in dailies] + list(c["hourly"].values()): days.update(part)
    if not days: raise ValueError("no data")
    return days


def build(place, out, record):
    """Fill holes of a week and more from the nearest station that measured then; shorter ones are left to the page."""
    days = record[place[0]]; near = place[6] if len(place) > 6 else []
    # Start at the first year that has at least 330 days; earlier scraps can't make a whole sweater.
    per = {}
    for k in days: per[k[:4]] = per.get(k[:4], 0) + 1
    a = dt.date(int(min(y for y, n in per.items() if n >= 330)), 1, 1)
    b = dt.date.fromisoformat(max(days))
    dates = [(a + dt.timedelta(i)).isoformat() for i in range((b - a).days + 1)]
    t = [days.get(d) for d in dates]
    s = sorted(x for x in t if x is not None)
    res = {"start": a.isoformat(), "lo": s[int(len(s) * .02)] / 10, "hi": s[int(len(s) * .98)] / 10, "borrowed": [], "t": t}
    i = 0
    while i < len(t):
        if t[i] is not None: i += 1; continue
        j = i
        while j < len(t) and t[j] is None: j += 1
        if j - i >= 7:
            best = max(near, key=lambda n: sum(d in record.get(n, {}) for d in dates[i:j]), default=None)
            if best and best in record:
                for k in range(i, j): t[k] = record[best].get(dates[k])
                res["borrowed"].append([i, j - i, best])
        i = j
    write(os.path.join(out, place[0] + ".json"), res)
    return a.isoformat(), b.isoformat(), f"own {100 * len(s) / len(t):.1f}%, with neighbours {100 * sum(x is not None for x in t) / len(t):.1f}%"


def main():
    args = [a for a in sys.argv[1:] if a != "--all"]
    out, only = args[0], set(args[1:])
    os.makedirs(os.path.join(out, ".cache"), exist_ok=True)
    with open(os.path.join(HERE, "places.json"), encoding="utf-8") as f: places = json.load(f)
    old = {p["id"]: p for p in load(os.path.join(out, "places.json")) or []}
    bad = 0; record = {}
    for p in places:
        if only and p[0] not in only: continue
        try: record[p[0]] = own(p, out, "--all" in sys.argv); print(p[0], len(record[p[0]]), "days", flush=True)
        except Exception as e:  # one broken station must not stop the others; its old file stays
            bad += 1; print(p[0], "FAILED", repr(e), flush=True)
    for p in places:
        if p[0] not in record: continue
        try:
            a, b, note = build(p, out, record)
            old[p[0]] = {"id": p[0], "lv": p[1], "en": p[2], "group": p[3], "from": a, "to": b, "near": p[6][0] if len(p) > 6 else None}
            print(p[0], a, b, note, flush=True)
        except Exception as e: bad += 1; print(p[0], "FAILED", repr(e), flush=True)
    write(os.path.join(out, "places.json"), [old[q[0]] for q in places if q[0] in old])
    sys.exit(1 if bad else 0)


if __name__ == "__main__": main()
