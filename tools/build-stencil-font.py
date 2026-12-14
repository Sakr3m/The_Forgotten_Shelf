"""Crea assets/fonts/tfs-stencil.woff2: Stardos Stencil (SIL OFL, Vernon Adams) piu' le maiuscole polacche e turche
che gli mancano. La licenza riserva il nome "Stardos", quindi la versione modificata si chiama "TFS Stencil".
Uso: python3 tools/build-stencil-font.py stardos-stencil-latin-400-normal.woff2"""
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.reverseContourPen import ReverseContourPen
from fontTools.pens.boundsPen import BoundsPen

f = TTFont(sys.argv[1])
cmap = f.getBestCmap()
gs = f.getGlyphSet()

def bounds(ch):
    p = BoundsPen(gs); gs[cmap[ord(ch)]].draw(p); return p.bounds

def mid(ch):
    b = bounds(ch); return (b[0] + b[2]) / 2

def put(pen, ch, dx=0, dy=0):
    gs[cmap[ord(ch)]].draw(TransformPen(pen, (1, 0, 0, 1, dx, dy)))

def acute(pen, base):      # stessa altezza dell'accento della O accentata
    put(pen, "´", mid(base) - mid("´"), bounds("Ó")[3] - bounds("´")[3])

def dot(pen, base):
    put(pen, ".", mid(base) - mid("."), 1560 - bounds(".")[1])

def cedilla(pen, base):
    put(pen, "¸", mid(base) - mid("¸"), 0)

def ogonek(pen, base, x):  # cediglia specchiata, appesa in basso a destra
    b = bounds("¸")
    gs[cmap[0xb8]].draw(TransformPen(ReverseContourPen(pen), (-1, 0, 0, 1, x + (b[0] + b[2]) / 2, 0)))

def breve(pen, base):
    x = mid(base)
    pen.moveTo((x - 300, 1880)); pen.lineTo((x - 170, 1880))
    pen.qCurveTo((x - 150, 1690), (x, 1690)); pen.qCurveTo((x + 150, 1690), (x + 170, 1880))
    pen.lineTo((x + 300, 1880)); pen.qCurveTo((x + 280, 1560), (x, 1560)); pen.qCurveTo((x - 280, 1560), (x - 300, 1880))
    pen.closePath()

def slash(pen, base):
    pen.moveTo((-20, 520)); pen.lineTo((-20, 690)); pen.lineTo((640, 990)); pen.lineTo((640, 820)); pen.closePath()

NEW = {
    "Ć": ("C", acute), "Ń": ("N", acute), "Ś": ("S", acute), "Ź": ("Z", acute),
    "Ż": ("Z", dot), "İ": ("I", dot), "Ş": ("S", cedilla), "Ğ": ("G", breve),
    "Ł": ("L", slash),
    "Ą": ("A", lambda p, b: ogonek(p, b, bounds("A")[2] - 200)),
    "Ę": ("E", lambda p, b: ogonek(p, b, bounds("E")[2] - 220)),
}

order = f.getGlyphOrder()
for ch, (base, mark) in NEW.items():
    name = "uni%04X" % ord(ch)
    pen = TTGlyphPen(None)
    put(pen, base); mark(pen, base)
    glyph = pen.glyph(); glyph.recalcBounds(f["glyf"])
    order.append(name)
    f["glyf"].glyphs[name] = glyph
    f["hmtx"][name] = (gs[cmap[ord(base)]].width, getattr(glyph, "xMin", 0))
    for table in f["cmap"].tables:
        if table.isUnicode():
            table.cmap[ord(ch)] = name
f.setGlyphOrder(order); f["glyf"].glyphOrder = order

for rec in f["name"].names:
    s = rec.toUnicode()
    if rec.nameID in (1, 3, 4, 6, 16):
        rec.string = s.replace("Stardos Stencil", "TFS Stencil").replace("StardosStencil", "TFSStencil").replace("Stardos", "TFS")
for t in ("DSIG", "kern") if False else ("DSIG",):
    if t in f: del f[t]
f.flavor = "woff2"
f.save("assets/fonts/tfs-stencil.woff2")
print("ok")
