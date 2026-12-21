"""One-off helper: list the best GHCN-Daily station near each world city.
Usage: python find_stations.py ghcnd-stations.txt ghcnd-inventory.txt"""
import math, sys
C = """london 51.5 -0.1|paris 48.85 2.35|berlin 52.52 13.4|hamburg 53.55 10|munich 48.14 11.58|stockholm 59.33 18.07|oslo 59.91 10.75|copenhagen 55.68 12.57|helsinki 60.17 24.94|tallinn 59.44 24.75|vilnius 54.69 25.28|kaunas 54.9 23.9|warsaw 52.23 21.01|prague 50.08 14.43|vienna 48.21 16.37|zurich 47.37 8.54|amsterdam 52.37 4.9|brussels 50.85 4.35|dublin 53.35 -6.26|edinburgh 55.95 -3.19|madrid 40.42 -3.7|lisbon 38.72 -9.14|rome 41.9 12.5|athens 37.98 23.73|reykjavik 64.15 -21.94|kyiv 50.45 30.52|newyork 40.71 -74.0|chicago 41.88 -87.63|boston 42.36 -71.06|losangeles 34.05 -118.24|sanfrancisco 37.77 -122.42|seattle 47.61 -122.33|minneapolis 44.98 -93.27|denver 39.74 -104.99|toronto 43.65 -79.38|montreal 45.5 -73.57|vancouver 49.28 -123.12|sydney -33.87 151.21|melbourne -37.81 144.96|adelaide -34.93 138.6|tokyo 35.68 139.69""".split("|")
st = {l[:11]: (float(l[12:20]), float(l[21:30]), l[41:71].strip()) for l in open(sys.argv[1], encoding="utf-8")}
inv = {}
for l in open(sys.argv[2]):
    p = l.split()
    if p[3] in ("TMAX", "TMIN", "TAVG"): inv.setdefault(p[0], {})[p[3]] = (int(p[4]), int(p[5]))
for c in C:
    n, la, lo = c.split(); la = float(la); lo = float(lo); out = []
    for k, e in inv.items():
        a, b, nm = st[k]
        d = math.hypot((a - la) * 111, (b - lo) * 111 * math.cos(math.radians(la)))
        if d > 45: continue
        r = e.get("TAVG") if "TMAX" not in e or "TMIN" not in e else (max(e["TMAX"][0], e["TMIN"][0]), min(e["TMAX"][1], e["TMIN"][1]))
        if r and r[1] >= 2026 and r[0] <= 1980: out.append((d + max(0, r[0] - 1945), k, nm, r, round(d)))
    out.sort()
    print(n, *[f"{k} {nm} {r[0]}-{r[1]} {d}km;" for _, k, nm, r, d in out[:3]])
