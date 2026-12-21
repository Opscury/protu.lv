"""places.py + poi.json → objects.json. python build.py poi.json photos.json ../public/data"""
import json
import sys
from pathlib import Path

from places import PLACES, READY

osm = {p["id"]: p for p in json.loads(Path(sys.argv[1]).read_text("utf-8"))}
photos = json.loads(Path(sys.argv[2]).read_text("utf-8")) if Path(sys.argv[2]).exists() else {}
out = Path(sys.argv[3])


def first(tags, *keys):
    return next((tags[k].split(";")[0].strip() for k in keys if tags.get(k)), None)


def phone(value):
    digits = "".join(c for c in value if c.isdigit()).removeprefix("371")
    return f"+371 {digits}"


places = []
for id, (ref, cat, lv, en, text_lv, text_en, extra) in PLACES.items():
    p = osm[ref]
    t = p["t"]
    www = extra["www"] if "www" in extra else first(t, "website", "contact:website")
    tel = extra["tel"] if "tel" in extra else first(t, "phone", "contact:phone")
    hours = extra["hours"] if "hours" in extra else t.get("opening_hours")
    # Pilskalnu katalogs un dabas liegumu saraksts nav vietas mājaslapa.
    if www and any(s in www for s in ("latvijas-pilskalni", "daba.gov.lv", "lelb.lv")):
        www = None
    if www and not www.startswith("http"):
        www = f"https://{www}"
    place = {
        "id": id, "novads": p["nov"], "cat": cat, "name": {"lv": lv, "en": en}, "text": {"lv": text_lv, "en": text_en},
        "lat": p["lat"], "lon": p["lon"], "near": p["near"][0] if p["near"] else None,
        "www": www, "tel": phone(tel) if tel else None, "hours": hours, "img": photos.get(id), "osm": ref,
    }
    places.append({k: v for k, v in place.items() if v})

ids = {p["id"] for p in places}
assert all(s in ids for r in READY for s in r["stops"])
out.mkdir(parents=True, exist_ok=True)
data = {"updated": "2026-12-21", "places": places, "ready": READY}
(out / "objects.json").write_text(json.dumps(data, ensure_ascii=False, indent=1), "utf-8")
print(len(places), {n: sum(p["novads"] == n for p in places) for n in ("preili", "livani", "augsdaugava")}, sum("img" in p for p in places), "foto")
