"""Turns a painting into two noise files.

  python tools/build-works.py works.json <folder with originals>

For every work: crop, lift local contrast, reduce to a grid of grains, dither to
1 bit ("still" grain or "moving" grain), then split the result into two shares
with a one-time random key. Each share alone is uniform random noise; only
A xor B gives the still/moving map. The painting itself is never published.
"""
import json, os, secrets, sys
import numpy as np
from PIL import Image, ImageFilter, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "site", "zale")
SIZES = {"0": 30_000, "1": 62_000, "2": 90_000, "3": 125_000, "4": 170_000}  # grains per picture; the page picks what fits the wall


def tone(img, w):
    g = img.convert("L").filter(ImageFilter.GaussianBlur(max(img.size) * w.get("soft", 0)))
    g = ImageOps.autocontrast(g, cutoff=1)
    a = np.asarray(g, np.float32) / 255
    r = max(img.size) * w.get("radius", 0.08)
    base = np.asarray(g.filter(ImageFilter.GaussianBlur(r)), np.float32) / 255
    k = w.get("local", 0.6)
    a = a - k * (base - 0.5)                     # flatten big light areas
    lo, hi = np.percentile(a, [3, 97])
    a = np.clip((a - lo) / (hi - lo), 0, 1)
    return (1 - a if w.get("invert") else a) ** w.get("gamma", 1.0)


def dither(a):
    """Floyd-Steinberg, serpentine."""
    a = a.astype(np.float64).copy()
    h, w = a.shape
    out = np.zeros((h, w), np.uint8)
    for y in range(h):
        xs = range(w) if y % 2 == 0 else range(w - 1, -1, -1)
        d = 1 if y % 2 == 0 else -1
        for x in xs:
            v = a[y, x]
            o = 1 if v > 0.5 else 0
            out[y, x] = o
            e = v - o
            if 0 <= x + d < w:
                a[y, x + d] += e * 7 / 16
            if y + 1 < h:
                if 0 <= x - d < w:
                    a[y + 1, x - d] += e * 3 / 16
                a[y + 1, x] += e * 5 / 16
                if 0 <= x + d < w:
                    a[y + 1, x + d] += e * 1 / 16
    return out


def main(cfg, src):
    os.makedirs(OUT, exist_ok=True)
    dims = {}
    for w in json.load(open(cfg, encoding="utf-8")):
        img = Image.open(os.path.join(src, w["file"])).convert("RGB")
        if "crop" in w:
            l, t, r, b = w["crop"]
            W, H = img.size
            img = img.crop((int(l * W), int(t * H), int(r * W), int(b * H)))
        t = Image.fromarray((tone(img, w) * 255).astype(np.uint8))
        for s, n in SIZES.items():
            W, H = img.size
            k = (n / (W * H)) ** 0.5
            size = (round(W * k), round(H * k))
            m = t.resize(size, Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 90, 0))
            bits = dither(np.asarray(m, np.float32) / 255)
            raw = np.frombuffer(secrets.token_bytes(bits.size // 8 + 1), np.uint8)
            a = np.unpackbits(raw)[: bits.size].reshape(bits.shape)
            for name, arr in (("a", a), ("b", a ^ bits)):
                Image.fromarray(arr.astype(bool)).save(f"{OUT}/{w['id']}-{s}-{name}.png")
            dims.setdefault(w["id"], {})[s] = size
            print(w["id"], s, size, "still", round(float(bits.mean()), 3))

    json.dump(dims, open(f"{OUT}/izmeri.json", "w"))


if __name__ == "__main__":
    main(*sys.argv[1:3])
