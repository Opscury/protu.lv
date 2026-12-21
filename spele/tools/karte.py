"""OpenStreetMap (Overpass, out geom) -> vienkārša SVG karte spēlei.
python3 karte.py osm.json img/karte.svg W S E N   Izdrukā arī izmēru quest.json laukam map."""
import json, math, sys
src, out = sys.argv[1:3]; W, S, E, N = map(float, sys.argv[3:7])
w = 1000; k = w / ((E - W) * math.cos(math.radians((S + N) / 2))); h = round((N - S) * k)
X = lambda lon: (lon - W) / (E - W) * w
Y = lambda lat: (N - lat) / (N - S) * h

def path(g, close=False, tol=.7):
    pts = [(X(p['lon']), Y(p['lat'])) for p in g if p]
    keep = pts[:1]
    for p in pts[1:-1]:
        if math.dist(p, keep[-1]) > tol: keep.append(p)
    keep += pts[-1:]
    xs, ys = [p[0] for p in keep], [p[1] for p in keep]
    if not keep or max(xs) < -20 or min(xs) > w + 20 or max(ys) < -20 or min(ys) > h + 20: return ''
    return 'M' + 'L'.join(f'{x:.0f} {y:.0f}' for x, y in keep) + ('Z' if close else '')

def rings(e):
    """Relācijas ārējās un iekšējās malas sastāv no gabaliem; te tos saliek slēgtās līnijās."""
    if e['type'] == 'way': return [e.get('geometry', [])]
    segs = [m['geometry'] for m in e.get('members', []) if m.get('geometry')]
    done = []
    while segs:
        r = list(segs.pop())
        go = True
        while go and r[0] != r[-1]:
            go = False
            for i, s in enumerate(segs):
                if s[0] == r[-1]: r += s[1:]
                elif s[-1] == r[-1]: r += s[-2::-1]
                elif s[-1] == r[0]: r = s[:-1] + r
                elif s[0] == r[0]: r = s[:0:-1] + r
                else: continue
                segs.pop(i); go = True; break
        done.append(r)
    return done

lay = {n: [] for n in ('green', 'water', 'path', 'street', 'main', 'house', 'mark')}
for e in json.load(open(src, encoding='utf8'))['elements']:
    t = e.get('tags', {}); hw = t.get('highway')
    if t.get('natural') == 'water': n = 'water'
    elif t.get('building'): n = 'mark' if t.get('amenity') == 'place_of_worship' or t.get('name') in ('Jelgavas Pils',) or t['building'] in ('tower', 'castle', 'palace') else 'house'
    elif t.get('leisure') in ('park', 'garden') or t.get('landuse') in ('grass', 'meadow', 'forest') or t.get('natural') in ('wood', 'grassland'): n = 'green'
    elif hw in ('primary', 'secondary'): n = 'main'
    elif hw in ('tertiary', 'residential', 'unclassified', 'pedestrian'): n = 'street'
    elif hw in ('footway', 'cycleway') and 'tilts' in t.get('name', ''): n = 'path'
    else: continue
    area = n in ('water', 'green', 'house', 'mark')
    d = ''.join(path(r, area) for r in rings(e))
    if d: lay[n].append(d)
j = lambda n: ''.join(lay[n])
line = lambda n, c, wd: f'<path d="{j(n)}" fill="none" stroke="{c}" stroke-width="{wd}" stroke-linecap="round" stroke-linejoin="round"/>'
fill = lambda n, c: f'<path d="{j(n)}" fill="{c}" fill-rule="evenodd"/>'
open(out, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><rect width="{w}" height="{h}" fill="#F7F7FA"/>'
  + fill('green', '#CFE4BF') + fill('water', '#7DB9E0') + fill('house', '#D8D5E0') + line('street', '#FFFFFF', 9) + line('main', '#FFFFFF', 15)
  + line('path', '#1D1226', 7) + fill('mark', '#7A1F4B') + '</svg>')
print(f'"width": {w}, "height": {h}, "bbox": [{W}, {S}, {E}, {N}]')
for a in sys.argv[7:]:
    la, lo = map(float, a.split(',')); print(a, f'{{ "x": {X(lo)/w*100:.1f}, "y": {Y(la)/h*100:.1f} }}')
