"""OSM izvilkums → poi.json: nosauktas vietas trijos novados.

python extract.py latvia-latest.osm.pbf poi.json
"""
import json
import sys

import osmium
import shapely.wkb
from shapely.geometry import Point, box
from shapely.prepared import prep

SRC, OUT = sys.argv[1:3]
NOVADI = {"Preiļu novads": "preili", "Līvānu novads": "livani", "Augšdaugavas novads": "augsdaugava"}
KEYS = ("tourism", "historic", "amenity", "craft", "leisure", "man_made", "natural", "shop", "landuse", "building")
WEST, SOUTH, EAST, NORTH = 25.2, 55.5, 27.9, 56.75

wkb = osmium.geom.WKBFactory()
novadi, parishes, places = {}, [], []


def inside(lon, lat):
    return WEST < lon < EAST and SOUTH < lat < NORTH


class Reader(osmium.SimpleHandler):
    def node(self, n):
        t = n.tags
        if "name" in t and any(k in t for k in KEYS) and inside(n.location.lon, n.location.lat):
            places.append((f"node/{n.id}", dict(t), n.location.lon, n.location.lat))

    def area(self, a):
        t = a.tags
        boundary = t.get("boundary") == "administrative"
        if "name" not in t or not (boundary or any(k in t for k in KEYS)):
            return
        try:
            shape = shapely.wkb.loads(wkb.create_multipolygon(a), hex=True)
        except RuntimeError:
            return  # bojāta ģeometrija OSM datos
        if boundary:
            if t["name"] in NOVADI:
                novadi[NOVADI[t["name"]]] = prep(shape)
            elif t.get("admin_level") in ("6", "7", "8", "9", "10") and shape.intersects(box(WEST, SOUTH, EAST, NORTH)):
                parishes.append((t["admin_level"], t["name"], prep(shape)))
            return
        c = shape.representative_point() if shape.area > 1e-5 else shape.centroid
        if inside(c.x, c.y):
            kind = "way" if a.from_way() else "relation"
            places.append((f"{kind}/{a.orig_id()}", dict(t), c.x, c.y))


Reader().apply_file(SRC, locations=True)
out = []
for id, tags, lon, lat in places:
    p = Point(lon, lat)
    nov = next((k for k, shape in novadi.items() if shape.contains(p)), None)
    if nov:
        near = [name for _, name, shape in sorted(parishes, key=lambda x: x[:2], reverse=True) if shape.contains(p)]
        out.append({"id": id, "nov": nov, "near": near, "lon": round(lon, 5), "lat": round(lat, 5), "t": tags})
with open(OUT, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False)
print(len(out), "vietas")
