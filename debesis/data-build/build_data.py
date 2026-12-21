"""houses.tsv + gone.tsv (made by pull.py from the State Address Register, VZD, CC BY 4.0) -> public/dati/*
Usage: python build_data.py <dir with tsv> <out dir>"""
import sys, re, json, math, collections, struct, array, os
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
GRID = 300  # metres: positions are rounded on purpose, so a star never points at a doorstep

def tm(lat, lon):  # LKS-92 / Latvia TM (EPSG:3059), GRS80
    a, f, k0, lon0, fn, fe = 6378137.0, 1/298.257222101, .9996, math.radians(24), -6000000, 500000
    e2 = f*(2-f); ep = e2/(1-e2); p = math.radians(lat); l = math.radians(lon)-lon0
    N = a/math.sqrt(1-e2*math.sin(p)**2); T = math.tan(p)**2; C = ep*math.cos(p)**2; A = l*math.cos(p)
    M = a*((1-e2/4-3*e2**2/64-5*e2**3/256)*p-(3*e2/8+3*e2**2/32+45*e2**3/1024)*math.sin(2*p)+(15*e2**2/256+45*e2**3/1024)*math.sin(4*p)-(35*e2**3/3072)*math.sin(6*p))
    x = fe+k0*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep)*A**5/120)
    y = fn+k0*(M+N*math.tan(p)*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep)*A**6/720))
    return x, y

# Not a name of a house: technical objects, sheds, garages, stations, public buildings.
TECH = re.compile(r'\b(TP|FP|SP|OL|ABR|VAS|SIA|AS|CED|GRS|DUS|ēka|ēkas|garāž\w*|boks\w*|noliktav\w*|konteiner\w*|katlu\s?māj\w*|apakšstacij\w*|stacija|sūkņ\w*|sūkņu|notekūdeņ\w*|attīrīšan\w*|iekārt\w*|ceļa posms|dzelzceļ\w*|kūt\w*|šķūn\w*|ferma|angār\w*|darbnīc\w*|cehs|kapliča|kaps\w*|kapi|kapu|kapličas|baznīca|draudz\w*|skola|bērnudārz\w*|tornis|masts|artēzisk\w*|urbum\w*|transformator\w*|pārsūknēšan\w*|karjers|veikals|kiosks|degviel\w*|pagrabs|pagrabi|dārziņš|augļu dārzs|bāzes stacija|robežkontrol\w*|poligons|līnija|nams|pirts|kalte|klēts|aptieka|centrs|galdniecīb\w*|kompleks\w*|korpuss|telpas|mājiņa|LMT|Tele2|Bite)\b', re.I)
NUM = re.compile(r'\b(viens|divi|trīs|četri|pieci|seši|septiņi|astoņi|deviņi|ceļš|īpašum\w*)$', re.I)
def plain(n):  # long names and names ending in a lone letter are descriptions, not names
    w = n.split()
    return len(w) <= 3 and not NUM.search(n) and all(len(x) > 1 for x in w) and (len(w) < 3 or all(x[0].isupper() for x in w))
def ok(n):
    return not re.search(r'[\d"/(),.:+&]', n) and re.fullmatch(r"[^\W\d_][\w'’\- ]+", n) and not TECH.search(n) and n[0].isupper() and not re.search(r'[A-ZĀČĒĢĪĶĻŅŠŪŽ]{2}', n) and plain(n)

rows = [l.rstrip('\n').split('\t') for l in open(f'{src}/houses.tsv', encoding='utf-8')]
seen, H, dropped = set(), collections.defaultdict(list), collections.Counter()
allnames = {r[0] for r in rows}
for n, pag, la, lo, y, b in rows:
    n = re.sub(r'\s+', ' ', n)
    if not ok(n): dropped[n] += 1; continue
    x, yy = tm(float(la), float(lo)); gx, gy = round(x/GRID), round(yy/GRID)
    if (n, gx, gy) in seen: continue
    seen.add((n, gx, gy)); H[n].append((gx, gy, pag))
G = []
near = collections.defaultdict(list)
for n, v in H.items(): near[n] = v
cut = 0
for l in open(f'{src}/gone.tsv', encoding='utf-8'):
    n, addr, north, east, d = l.rstrip('\n').split('\t')
    n = re.sub(r'\s+', ' ', n)
    if not ok(n): continue
    gx, gy = round(float(east)/GRID), round(float(north)/GRID)
    if any(math.hypot(a-gx, b-gy) <= 7 for a, b, _ in near.get(n, ())): cut += 1; continue  # only re-addressed
    m = re.search(r'([^,]+ pag\.)', addr) or re.match(r'([^,]+)', addr)
    G.append((n, gx, gy, m.group(1).strip(), int(d[:4]), n not in allnames))
xs = [h[0] for v in H.values() for h in v]; ys = [h[1] for v in H.values() for h in v]
x0, y0, x1, y1 = min(xs), min(ys), max(xs), max(ys)
# locale-free order: common names first, so brightness order = draw order and index 0.. are the bright ones
names = sorted(H, key=lambda n: (-len(H[n]), n))
pags = sorted({h[2] for v in H.values() for h in v}); pi = {p: i for i, p in enumerate(pags)}
X, Y, P = array.array('H'), array.array('H'), array.array('H')
for n in names:
    for gx, gy, p in sorted(H[n]): X.append(gx-x0); Y.append(gy-y0); P.append(pi[p])
open(f'{out}/majas.bin', 'wb').write(X.tobytes()+Y.tobytes()+P.tobytes())
CITIES = [('Rīga',56.95,24.11),('Daugavpils',55.87,26.53),('Liepāja',56.51,21.01),('Ventspils',57.39,21.57),('Valmiera',57.54,25.42),('Rēzekne',56.51,27.33),('Jelgava',56.65,23.72),('Jēkabpils',56.5,25.87),('Kuldīga',56.97,21.97),('Gulbene',57.18,26.75)]
cit = [[c, round(tm(a, b)[0]/GRID-x0), round(tm(a, b)[1]/GRID-y0)] for c, a, b in CITIES]
json.dump({'pilsetas': cit, 'grid': GRID, 'x0': x0, 'y0': y0, 'w': x1-x0, 'h': y1-y0, 'n': len(X), 'pagasti': pags,
  'skaits': [len(H[n]) for n in names if len(H[n]) > 1], 'vardi': '|'.join(names)}, open(f'{out}/vardi.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
G.sort(key=lambda g: g[4])
json.dump([[n, gx-x0, gy-y0, p, y, int(last)] for n, gx, gy, p, y, last in G], open(f'{out}/dzestie.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('houses', len(X), 'names', len(names), 'box', x0, y0, x1-x0, y1-y0, 'gone', len(G), 'readdressed', cut, 'last of name', sum(g[5] for g in G))
if '-v' in sys.argv:
    import random; random.seed(1)
    print('DROPPED', random.sample([d for d in dropped if not re.search(r'\d', d)], 120))
    print('KEPT 3+', random.sample([n for n in names if len(n.split()) > 2], 100))
    print('LAST', random.sample([g[0] for g in G if g[5]], 80))
