r"""Draws the share images (1200x630): public/og-protu.png for protu.lv and
public/og-pakalpojumi.png for /pakalpojumi/ and the service pages.

Facebook, WhatsApp and LinkedIn do not show SVG share images, so this one is a PNG.
Dark studio: #121318 ground, warm white ink, one amber line. The fonts come from the site's
own woff2 files; Latvian letters live in the latin-ext subset, so text() switches files per run.

Run with a Python that has Pillow (protu-lapas's venv does), from the protu.lv root:
    ..\protu-lapas\.venv\Scripts\python.exe scripts\make-og.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / "node_modules" / "@fontsource-variable"
INTER = "inter-tight"
MONO = "jetbrains-mono"

GROUND, INK, AMBER, QUIET = "#121318", "#f3eee6", "#f5a04a", "#9a968f"
W, H, LEFT = 1200, 630, 84


def font(family, size, weight):
    """(basic Latin, latin-ext) pair of the same face."""
    pair = []
    for subset in ("latin", "latin-ext"):
        f = ImageFont.truetype(str(FONTS / family / "files" / f"{family}-{subset}-wght-normal.woff2"), size)
        f.set_variation_by_axes([weight])
        pair.append(f)
    return pair


def text(d, xy, value, fonts, fill):
    """Draws runs of basic Latin and of everything else with the subset file that has them."""
    x, y = xy
    run, ext = "", False
    for ch in value + "\0":
        ch_ext = ord(ch) > 0x17F if ch == "\0" else ord(ch) > 0xFF and ch != "€"
        if ch == "\0" or (run and ch_ext != ext):
            f = fonts[1 if ext else 0]
            d.text((x, y), run, font=f, fill=fill)
            x += d.textlength(run, font=f)
            run = ""
        ext = ch_ext
        run += ch


def card(name, lines, foot):
    """lines: (text, colour) rows of the headline; foot: the quiet mono line."""
    img = Image.new("RGB", (W, H), GROUND)
    d = ImageDraw.Draw(img)
    # Top bar: the wordmark, then the lit line under it.
    text(d, (LEFT, 58), "protu.lv", font(INTER, 34, 700), INK)
    d.line([(0, 128), (W, 128)], fill=AMBER, width=2)
    head = font(INTER, 82, 700)
    for i, (value, colour) in enumerate(lines):
        text(d, (LEFT, 218 + 94 * i), value, head, colour)
    text(d, (LEFT, 540), foot, font(MONO, 30, 500), QUIET)
    out = ROOT / "public" / name
    img.save(out, optimize=True)
    print("wrote", out, out.stat().st_size, "bytes")


card(
    "og-protu.png",
    [("Portfolio lapa un", INK), ("pieteikuma PDF.", INK), ("Bez maksas.", AMBER)],
    "vards.protu.lv",
)
card(
    "og-pakalpojumi.png",
    [("Mājaslapas maziem", INK), ("uzņēmumiem.", INK), ("No €400.", AMBER)],
    "Valdis Viška · Jelgava · protu.lv/pakalpojumi",
)
card(
    "og-viesu-namam.png",
    [("Mājaslapa viesu", INK), ("namam ar tiešo", INK), ("rezervāciju.", AMBER)],
    "No €690 · protu.lv/majaslapa-viesu-namam",
)
card(
    "og-speles-muzejiem.png",
    [("Muzeja darba", INK), ("lapa kļūst par", INK), ("spēli telefonā.", AMBER)],
    "No €900 · protu.lv/speles-muzejiem",
)
card(
    "og-kartes.png",
    [("Interaktīva karte", INK), ("un maršrutu", INK), ("plānotājs.", AMBER)],
    "No €900 · protu.lv/interaktivas-kartes",
)
