"""Attālumi, laiki un ceļa līnijas starp visām vietām (Valhalla, OpenStreetMap ceļi).

python routes.py val.json ../public/data
Lasa objects.json, raksta matrix.json un lines/<veids>/<id>.json.
"""
import json
import shutil
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import valhalla
from shapely.geometry import LineString

CONFIG, OUT = sys.argv[1], Path(sys.argv[2])
PLACES = json.loads((OUT / "objects.json").read_text("utf-8"))["places"]
MODES = {"car": "auto", "bike": "bicycle", "foot": "pedestrian"}
actor = None


def decode(s, scale=1e6):
    out, i, lat, lon = [], 0, 0, 0
    while i < len(s):
        for k in (0, 1):
            shift = value = 0
            while True:
                b = ord(s[i]) - 63
                i += 1
                value |= (b & 31) << shift
                shift += 5
                if b < 32:
                    break
            d = ~(value >> 1) if value & 1 else value >> 1
            if k == 0:
                lat += d
            else:
                lon += d
        out.append((lon / scale, lat / scale))
    return out


def encode(points):
    out, last = [], [0, 0]
    for lon, lat in points:
        for k, v in enumerate((round(lat * 1e5), round(lon * 1e5))):
            d, last[k] = v - last[k], v
            d = ~(d << 1) if d < 0 else d << 1
            while d >= 32:
                out.append(chr((32 | d & 31) + 63))
                d >>= 5
            out.append(chr(d + 63))
    return "".join(out)


def row(job):
    global actor
    actor = actor or valhalla.Actor(CONFIG)
    mode, i = job
    a = PLACES[i]
    lines, meters, seconds = {}, [], []
    for b in PLACES[i + 1:]:
        r = actor.route({
            "locations": [{"lat": p["lat"], "lon": p["lon"]} for p in (a, b)],
            "costing": MODES[mode], "directions_type": "none",
        })["trip"]
        # Vienkāršo līdz ~8 m: acij tas pats, fails vairākas reizes mazāks.
        shape = LineString(decode(r["legs"][0]["shape"])).simplify(0.0001)
        lines[b["id"]] = encode(shape.coords)
        meters.append(round(r["summary"]["length"] * 1000))
        seconds.append(round(r["summary"]["time"]))
    return mode, i, lines, meters, seconds


if __name__ == "__main__":
    shutil.rmtree(OUT / "lines", ignore_errors=True)
    matrix = {"ids": [p["id"] for p in PLACES], **{m: {"m": [], "s": []} for m in MODES}}
    jobs = [(m, i) for m in MODES for i in range(len(PLACES) - 1)]
    with ProcessPoolExecutor() as pool:
        for mode, i, lines, meters, seconds in pool.map(row, jobs):
            d = OUT / "lines" / mode
            d.mkdir(parents=True, exist_ok=True)
            (d / f"{PLACES[i]['id']}.json").write_text(json.dumps(lines, separators=(",", ":")), "utf-8")
            matrix[mode]["m"] += meters
            matrix[mode]["s"] += seconds
    (OUT / "matrix.json").write_text(json.dumps(matrix, separators=(",", ":")), "utf-8")
