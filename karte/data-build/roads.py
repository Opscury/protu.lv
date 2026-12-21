"""OSM izvilkums → tikai ceļi ap trim novadiem, lai Valhalla grafs top minūtē.

python roads.py latvia-latest.osm.pbf roads.osm.pbf
"""
import sys

import osmium

SRC, OUT = sys.argv[1:3]
WEST, SOUTH, EAST, NORTH = 25.2, 55.45, 27.9, 56.75
nodes, ways = set(), set()


class Pick(osmium.SimpleHandler):
    def way(self, w):
        if "highway" not in w.tags and w.tags.get("route") != "ferry":
            return
        if any(n.location.valid() and WEST < n.lon < EAST and SOUTH < n.lat < NORTH for n in w.nodes):
            ways.add(w.id)
            nodes.update(n.ref for n in w.nodes)


class Copy(osmium.SimpleHandler):
    def node(self, n):
        if n.id in nodes:
            writer.add_node(n)

    def way(self, w):
        if w.id in ways:
            writer.add_way(w)

    def relation(self, r):
        if r.tags.get("type") == "restriction" and all(m.type != "w" or m.ref in ways for m in r.members):
            writer.add_relation(r)


Pick().apply_file(SRC, locations=True)
writer = osmium.SimpleWriter(OUT)
Copy().apply_file(SRC)
writer.close()
print(len(ways), "ceļi")
