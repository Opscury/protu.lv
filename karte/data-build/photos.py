"""Izvēlētās Commons bildes → public/data/img/<id>.webp un photos.json. python photos.py got.json im/

got.json: {"<id>-<n>": {t: faila nosaukums, by, lic, page}}; attēlus tikai samazina, neapgriež.
"""
import html
import json
import sys
from pathlib import Path

from PIL import Image

GOT, SRC = json.loads(Path(sys.argv[1]).read_text("utf-8")), Path(sys.argv[2])
HERE = Path(__file__).parent
OUT = HERE.parent / "public/data/img"
USE = {
    "aglonas-alpi": 1, "aglonas-bazilika": 1, "apsites": 0, "arendoles-muiza": 0, "bebrenes-parks": 0, "berkenele": 0,
    "dinaburga": 0, "dvietes-paliene": 0, "eglukalns": 2, "galenu-muiza": 0, "jersikas-baznica": 1, "jersikas-pilskalns": 0,
    "juzefovas-parks": 1, "kamenecas-muiza": 0, "kara-muzejs": 0, "kristus-karala-kalns": 0, "liksnas-baznica": 0,
    "livanu-centrs": 1, "livanu-katolu": 0, "livanu-luteranu": 0, "maizes-muzejs": 0, "nicgales-akmens": 0,
    "pilskalnes-siguldina": 0, "preilu-parks": 1, "preilu-pils": 1, "riebinu-muiza": 0, "rudzatu-baznica": 0, "slutiski": 1,
    "slutisku-krauja": 0, "subates-baznica": 0, "sventes-muiza": 0, "tanku-muzejs": 1, "varkavas-muiza": 1, "vasargeliski": 1,
    "vecsalienas-muiza": 0, "visku-tornis": 0,
}
# Commons lauku mūsu skripts nogrieza ar «…»; šie ir pilnie autoru vārdi.
BY = {"Laima Gūtmane (simka": "Laima Gūtmane", "Aleksandrs Timofejev": "Aleksandrs Timofejevs"}
OUT.mkdir(parents=True, exist_ok=True)
photos = {}
for id, n in USE.items():
    meta = GOT[f"{id}-{n}"]
    img = Image.open(SRC / f"{id}-{n}.jpg").convert("RGB")
    img.thumbnail((800, 640), Image.LANCZOS)
    img.save(OUT / f"{id}.webp", quality=78, method=6)
    by = html.unescape(meta["by"]).split("\n")[0].rstrip("… ")
    photos[id] = {
        "src": f"/data/img/{id}.webp", "w": img.width, "h": img.height,
        "by": BY.get(by, by), "license": meta["lic"], "href": meta["page"].split("?")[0],
    }
(HERE / "photos.json").write_text(json.dumps(photos, ensure_ascii=False, indent=1), "utf-8")
print(len(photos), {p["license"] for p in photos.values()})
