# /// script
# requires-python = ">=3.11"
# dependencies = ["fonttools==4.69.1", "brotli==1.2.1", "shapely==2.2.0"]
# ///
"""Rebuild the hand-lettered Garage Ink webfont with uv run tools/garage_ink.py."""

import random
from math import pi, sin
from pathlib import Path

from fontTools.agl import UV2AGL
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.basePen import BasePen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from shapely import get_parts, union_all
from shapely.geometry import LineString, Polygon
from shapely.geometry.polygon import orient

# Each path follows a marker stroke, with a 100-unit cap height.
# Coordinates start in the top left. Lowercase maps to the same capitals.
letters = {
    "A": "M4 98 Q11 53 25 7 Q28 -3 32 24 L54 103 M-1 70 Q22 66 53 60",
    "B": "M6 7 Q5 35 8 98 M-2 13 C49 -11 73 9 22 47 Q11 54 7 54 C70 22 65 84 5 98",
    "C": "M51 18 Q56 -3 35 4 C11 13 -5 78 11 94 Q26 106 52 76",
    "D": "M6 6 Q7 45 5 97 M1 3 C53 1 80 66 5 96",
    "E": "M10 10 Q8 52 5 94 M2 11 Q32 8 47 2 M6 52 L39 46 M0 97 Q19 91 47 90",
    "F": "M8 12 Q4 64 7 104 M1 12 Q18 8 50 6 M2 51 L39 43",
    "G": "M52 15 C48 -12 13 4 5 55 C-3 105 27 112 50 72 L55 98 M25 57 L54 51 L50 77",
    "H": "M5 5 Q0 51 6 98 M52 1 Q44 41 49 96 M0 58 Q25 51 55 47",
    "I": "M18 9 Q16 45 21 94 M2 10 L34 5 M0 98 L34 92",
    "J": "M3 73 Q3 95 21 97 C47 98 45 40 46 8 M17 10 L52 7",
    "K": "M6 7 L4 99 M53 1 Q45 16 5 56 M19 47 Q32 72 56 100",
    "L": "M8 0 Q8 62 5 96 Q23 93 51 86",
    "M": "M4 98 L11 3 Q18 43 32 68 Q49 31 59 3 Q62 65 71 100",
    "N": "M3 98 Q5 26 10 5 Q22 53 51 95 L54 -2",
    "O": "M29 4 C7 3 -7 84 14 96 C42 115 66 39 47 11 Q38 -2 23 10",
    "P": "M9 9 Q5 57 9 101 M0 14 C56 -16 75 25 12 55",
    "Q": "M26 5 C-5 20 -2 106 23 97 C57 94 70 -6 30 4 L21 10 M31 66 Q46 91 61 101",
    "R": "M6 10 Q6 58 9 99 M0 12 C51 -12 69 24 8 51 Q35 70 56 96",
    "S": "M48 10 C37 -7 1 9 6 32 C9 47 59 47 46 76 Q34 102 1 94",
    "T": "M28 11 Q26 52 27 103 M0 12 Q23 8 56 5",
    "U": "M7 6 C1 35 -2 102 18 95 Q49 92 55 4 L51 96",
    "V": "M5 6 L20 98 Q40 46 54 -1",
    "W": "M4 3 Q6 45 13 99 L35 37 Q43 69 51 96 Q67 52 74 1",
    "X": "M5 6 Q29 51 57 96 M56 2 Q29 43 3 99",
    "Y": "M2 2 Q14 38 29 55 M56 2 Q26 52 14 104",
    "Z": "M1 10 L55 3 Q32 48 1 97 Q32 92 57 91",
    "0": "M26 4 C8 2 -6 82 12 94 C33 107 54 25 37 7 Q31 2 20 10",
    "1": "M0 25 L25 4 L20 99",
    "2": "M2 21 C18 -3 48 -6 43 22 Q40 37 3 93 L49 91",
    "3": "M3 12 Q63 -12 17 44 C69 34 45 99 2 92",
    "4": "M34 101 L38 0 M14 5 L0 67 L53 63",
    "5": "M49 3 L10 7 L5 48 C52 28 65 84 7 97",
    "6": "M39 1 C3 22 -7 106 26 94 C55 84 55 38 9 51",
    "7": "M0 13 L48 3 L13 100 M12 46 L41 42",
    "8": "M36 6 C11 -7 -23 31 40 60 C64 87 17 112 5 86 Q-1 66 29 41 Q59 11 29 4",
    "9": "M36 12 C26 -17 -21 69 25 48 Q35 43 41 6 L28 99",
    "&": "M67 92 Q34 72 19 27 C10 -2 51 -11 41 16 C35 35 -13 74 10 91 Q27 106 64 43",
    "!": "M14 0 Q5 42 6 66 M4 93 L3 98",
    "?": "M1 19 C26 -17 71 10 20 50 L17 67 M16 96 L15 99",
    ",": "M14 90 Q12 108 1 120",
    ".": "M6 89 L3 97",
    "’": "M9 2 Q9 14 1 27",
    "/": "M44 -1 L2 105",
    "+": "M3 54 L52 51 M28 26 L24 79",
    "-": "M2 53 L37 48",
    ":": "M5 29 L6 32 M3 78 L1 83",
}


class Marker(BasePen):
    """Sample the pen path of each stroke before applying the shape of the nib."""

    def __init__(self):
        super().__init__(None)
        self.strokes = []

    def _moveTo(self, pt):
        self.strokes.append([pt])

    def _lineTo(self, pt):
        self.strokes[-1].append(pt)

    def _qCurveToOne(self, p1, p2):
        p0 = self.strokes[-1][-1]
        for i in range(1, 21):
            t = i / 20
            self._lineTo(
                [a * (1 - t) ** 2 + 2 * b * t * (1 - t) + c * t * t for a, b, c in zip(p0, p1, p2)]
            )

    def _curveToOne(self, p1, p2, p3):
        p0 = self.strokes[-1][-1]
        for i in range(1, 37):
            t = i / 36
            self._lineTo(
                [
                    a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t**3
                    for a, b, c, d in zip(p0, p1, p2, p3)
                ]
            )

    def _endPath(self):
        pass

    def _closePath(self):
        pass


def draw(char, alt=False):
    """Use a separate seed for each glyph so a changed stroke only affects its own letter."""
    pen = Marker()
    parse_path(letters[char], pen)
    rng = random.Random(1369 + ord(char) + int(alt) * 119)
    rand = rng.uniform

    def rough():
        return rand(-1, 1)

    tilt = rand(-0.114, 0.085)
    rise = rand(-4.4, 4.4)
    height = rand(0.90, 1.08)
    stretch = rand(0.91, 1.05)
    if char in "!?.,:’":
        height = 1.0

    def transform(x, y):
        return (x * stretch + (y - 50) * tilt, (y - 55) * height + 55 + rise + x * tilt * -0.24)

    shapes = []
    # Short gaps imitate ink missing from the middle of a dry marker stroke.
    skip = []
    for s in pen.strokes:
        trail = LineString(s)
        steps = max(round(trail.length * 0.57), 3)
        r = rand(7.35, 9.4)
        if char in ".!":
            r *= 1.17
        taper = rand(-0.4, 0.4)
        phase = rand(-2, 2)
        previous = None
        for i in range(steps + 1):
            t = i / steps
            p = trail.interpolate(t, normalized=True)
            x, y = transform(p.x + 1.04 * sin(phase + t * 6), p.y + 0.94 * sin(phase + t * 8))
            b = r * (
                0.78
                + 0.17 * sin(t * pi)
                + 0.095 * sin(t * 11 + phase)
                + 0.065 * rough()
                + taper * (0.4 - t)
            )
            # The felt tip leaves a roughly rectangular mark with one rounded corner.
            dab = Polygon(
                [
                    (x + b * dx + 0.64 * rough(), y + b * dy + 0.64 * rough())
                    for dx, dy in [
                        (-1, -0.60),
                        (-0.47, -0.91),
                        (0.56, -1.14),
                        (1, -0.8),
                        (0.93, 0.58),
                        (0.44, 0.94),
                        (-0.81, 1.17),
                        (-1, 0.56),
                    ]
                ]
            )
            if previous is not None:
                shapes.append(union_all([dab, previous]).convex_hull)
            previous = dab
            if i > 1 and i < steps - 1 and rand(0, 1) < 0.092:
                v = trail.interpolate(t + 0.04, normalized=True)
                x += rough() * r * 0.75
                y += rough() * r * 0.75
                skip.append(
                    LineString(
                        [(x, y), (x + (v.x - p.x) * 0.81 + 0.32, y + (v.y - p.y) * 0.81 + 0.4)]
                    ).buffer(rand(0.26, 0.82), quad_segs=1)
                )
    outline = union_all(shapes).simplify(0.14)
    if skip:
        outline = outline.difference(union_all(skip))
    return outline


def build():
    fb = FontBuilder(1400, isTTF=True)
    cmap = {ord(c): UV2AGL.get(ord(c), f"uni{ord(c):04X}") for c in letters}
    cmap[32] = "space"
    for c in "ABCDEFGHIJKLMNOPQRSTUVWXYZ":
        cmap[ord(c.lower())] = c
    cmap[39] = cmap[8217]
    order = [".notdef", "space"] + list(dict.fromkeys(v for v in cmap.values() if v != "space"))
    # Use a second drawing for double letters, such as LL and SS.
    variants = "ESLOA"
    fb.setupGlyphOrder(order + [c + ".alt" for c in variants])
    fb.setupCharacterMap(cmap)
    empty = TTGlyphPen(None).glyph()
    gl = {".notdef": empty, "space": empty}
    met = {".notdef": (700, 0), "space": (312, 0)}
    for q in list(letters) + [c + ".alt" for c in variants]:
        alt = q.endswith(".alt")
        art = draw(q[0], alt)
        pen = TTGlyphPen(None)
        left, _, right, _ = art.bounds
        pad = 36
        for piece in get_parts(art):
            if piece.area < 0.23:
                continue
            piece = orient(piece, sign=1.0)
            for ring in [piece.exterior, *piece.interiors]:
                pts = [
                    (round((x - left) * 10) + pad, round((100 - y) * 10))
                    for x, y in list(ring.coords)[:-1]
                ]
                pen.moveTo(pts[0])
                for p in pts[1:]:
                    pen.lineTo(p)
                pen.closePath()
        key = q if alt else cmap[ord(q)]
        gl[key] = pen.glyph()
        met[key] = (round((right - left) * 10) + pad * 2, pad)
    fb.setupGlyf(gl)
    fb.setupHorizontalMetrics(met)
    fb.setupHorizontalHeader(ascent=1190, descent=-210, lineGap=0)
    fb.setupNameTable(
        {
            "familyName": "Garage Ink",
            "styleName": "Regular",
            "uniqueFontIdentifier": "Fritz Seitz Garage Ink 1",
            "fullName": "Garage Ink",
            "psName": "GarageInk-Regular",
            "version": "Version 1.0",
            "description": "Drawn for the personal skate zine at fritzseitz.com.",
        }
    )
    fb.setupOS2(
        version=4,
        sTypoAscender=1190,
        sTypoDescender=-210,
        sTypoLineGap=0,
        usWinAscent=1230,
        usWinDescent=300,
        sCapHeight=1000,
        sxHeight=985,
        fsSelection=192,
    )
    fb.setupPost()
    fb.setupMaxp()
    rules = [f"sub {c} {c}' by {c}.alt;" for c in variants]
    addOpenTypeFeaturesFromString(fb.font, "feature calt { " + " ".join(rules) + " } calt;")
    fb.font.flavor = "woff2"
    fb.font["head"].created = fb.font["head"].modified = 3880000000
    fb.font.recalcTimestamp = False
    fb.font["head"].fontRevision = 1.0
    fb.save(Path(__file__).resolve().parents[1] / "assets" / "garage-ink.woff2")


if __name__ == "__main__":
    build()
