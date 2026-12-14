#!/usr/bin/env python3
"""Incide i tagli stencil nel cirillico russo di Cormorant Garamond 700 (SIL OFL).
Uso: python3 tools/build-stencil-cyrillic.py
Richiede: fonttools, brotli, skia-pathops, numpy, scipy, pillow"""
import io
from pathlib import Path
import numpy as np, pathops
from scipy import ndimage as nd
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools import subset

FONTS = Path(__file__).resolve().parent.parent / "assets" / "fonts"
SRC = FONTS / "cormorant-garamond-cyrillic-700-normal.woff2"
OUT = FONTS / "tfs-stencil-cyrillic.woff2"
TEXT = "".join(map(chr, range(0x410, 0x450))) + "Ёё"
GAP = 0.042   # larghezza del taglio, in em

def runs(line):
    d = np.diff(np.r_[0, line.astype(np.int8), 0])
    return list(zip(np.where(d == 1)[0], np.where(d == -1)[0]))

# Tagli scelti lettera per lettera, sul modello di Stardos. Coordinate in frazioni del riquadro della lettera.
#   ("asta", n, lato, y0, y1)  taglio accanto all'asta verticale n (da sinistra), lato +1 destra, -1 sinistra
#   ("linea", x0, y0, x1, y1)  taglio obliquo, a sinistra del segmento
#   ("ponte", x)               taglio verticale in alto e in basso (С, Э, З)
# Le lettere non elencate qui né in OCCHIELLI restano intere.
OCCHIELLI = "БбВвОоРрФфЪъЫыЬьЮюе"
PONTE = [("ponte", .52)]
def aste(*c): return [("asta",) + x for x in c]
MANI = {
    "А": [("linea", .355, 0, .455, .25), ("linea", .53, .56, .595, .68)],
    "а": aste((0, -1, .43, .63), (0, -1, .73, .97)),
    "Л": [("linea", .355, 0, .455, .26)], "л": [("linea", .28, .08, .43, .42)],
    "Д": [("linea", .365, 0, .455, .23)], "д": [("linea", .32, .03, .45, .33)],
    "Г": aste((0, 1, -.02, .13)), "г": aste((0, 1, -.02, .14)),
    "Е": aste((0, 1, .43, .57)),
    "И": aste((0, 1, .62, .98), (1, -1, .02, .36)), "и": aste((0, 1, .55, .97), (1, -1, .03, .45)),
    "М": [("linea", .095, -.02, .26, .39)],
    "м": [("linea", .035, .02, .29, .57)],
    "Н": aste((0, 1, .42, .58)), "н": aste((0, 1, .42, .58)),
    "К": aste((0, 1, .36, .64)), "к": aste((0, 1, .36, .66)),
    "Ж": aste((0, -1, .3, .66), (0, 1, .3, .66)), "ж": aste((0, -1, .3, .7), (0, 1, .3, .7)),
    "П": aste((0, 1, -.02, .09)), "п": aste((0, 1, -.02, .1)),
    "Я": aste((0, -1, -.02, .1), (0, -1, .42, .56)), "я": aste((0, -1, -.02, .12), (0, -1, .43, .6)),
    "У": [("linea", .625, .53, .5, .82)], "у": [("linea", .63, .41, .49, .68)],
    "Ц": aste((0, 1, .68, .8)), "ц": aste((0, 1, .65, .77)),
    "Ш": aste((0, 1, .9, 1.02), (2, -1, .9, 1.02)), "ш": aste((0, 1, .9, 1.02), (2, -1, .9, 1.02)),
    "Щ": aste((0, 1, .68, .8), (2, -1, .68, .8)), "щ": aste((0, 1, .65, .77), (2, -1, .65, .77)),
    "Ч": aste((-1, -1, .38, .68)), "ч": aste((-1, -1, .38, .72)),
    "С": PONTE, "с": PONTE, "Э": PONTE, "э": PONTE, "З": PONTE, "з": PONTE,
}

def cuts(ch, ink, em):
    """Poligoni (in pixel) da togliere alla lettera."""
    g = round(em * GAP); polys = []
    ys, xs = np.where(ink)
    L, T, W, H = xs.min(), ys.min(), xs.max() - xs.min() + 1, ys.max() - ys.min() + 1
    def rect(x0, y0, x1, y1): polys.append([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
    def bridge(cx, col, start, step):
        y, k = start, 0
        while 0 <= y < ink.shape[0] and col[y] and k < em * .22: y += step; k += 1
        lo, hi = sorted((start, y)); rect(cx - g // 2, lo - 2, cx - g // 2 + g, hi + 3)
    if ch in OCCHIELLI:
        bg, n = nd.label(~ink)
        edge = set(bg[0]) | set(bg[-1]) | set(bg[:, 0]) | set(bg[:, -1])
        for i in range(1, n + 1):
            if i in edge or (bg == i).sum() <= (em * .06) ** 2: continue
            cx = int(round(np.where(bg == i)[1].mean())); col = np.where(bg[:, cx] == i)[0]
            if len(col):
                bridge(cx, ink[:, cx], col[0] - 1, -1); bridge(cx, ink[:, cx], col[-1] + 1, 1)
    tall = np.array([max((e - s for s, e in runs(ink[:, x])), default=0) > .6 * H for x in range(ink.shape[1])])
    stems = [(s, e) for s, e in runs(tall) if em * .03 < e - s < em * .2]
    for cut in MANI.get(ch, []):
        if cut[0] == "asta":
            _, n, side, y0, y1 = cut
            s, e = stems[n]; x0 = e if side > 0 else s - g
            rect(x0, int(T + y0 * H), x0 + g, int(T + y1 * H))
        elif cut[0] == "linea":
            p = np.array((L + cut[1] * W, T + cut[2] * H)); q = np.array((L + cut[3] * W, T + cut[4] * H))
            u = (q - p) / np.linalg.norm(q - p); left = np.array((-u[1], u[0])) * g
            if left[0] > 0: left = -left
            polys.append([tuple(p), tuple(q), tuple(q + left), tuple(p + left)])
        else:
            cx = int(L + cut[1] * W); col = np.where(ink[:, cx])[0]
            bridge(cx, ink[:, cx], col[0], 1); bridge(cx, ink[:, cx], col[-1], -1)
    return polys

def build():
    font = TTFont(SRC)
    opts = subset.Options(); opts.layout_features = ["kern", "mark", "mkmk", "ccmp"]; opts.name_IDs = ["*"]
    sub = subset.Subsetter(opts); sub.populate(text=TEXT); sub.subset(font)
    em = font["head"].unitsPerEm
    raw = io.BytesIO(); font.flavor = None; font.save(raw)
    pil = ImageFont.truetype(io.BytesIO(raw.getvalue()), em, layout_engine=ImageFont.Layout.BASIC)
    cmap = font.getBestCmap(); glyphs = font.getGlyphSet(); new = {}
    ox, base = em // 2, int(em * 1.3)
    for ch in TEXT:
        name = cmap[ord(ch)]
        im = Image.new("L", (em * 2, int(em * 1.8)), 0)
        ImageDraw.Draw(im).text((ox, base), ch, font=pil, fill=255, anchor="ls")
        base_ch = {"Ё": "Е", "ё": "е", "Й": "И", "й": "и"}.get(ch, ch)   # stessi tagli della lettera base
        if base_ch != ch:
            im = Image.new("L", im.size, 0)
            ImageDraw.Draw(im).text((ox, base), base_ch, font=pil, fill=255, anchor="ls")
        polys = cuts(base_ch, np.array(im) > 127, em)
        letter = pathops.Path(); glyphs[name].draw(letter.getPen(glyphSet=glyphs)); letter.simplify()
        for poly in polys:                  # un coltello alla volta, così non si annullano a vicenda
            knife = pathops.Path(); pen = knife.getPen()
            pts = [(int(round(x - ox)), int(round(base - y))) for x, y in poly]
            pen.moveTo(pts[0])
            for pt in pts[1:]: pen.lineTo(pt)
            pen.closePath(); knife.simplify()
            letter = pathops.op(letter, knife, pathops.PathOp.DIFFERENCE)
        clean = pathops.Path()              # via le schegge lasciate dai tagli
        for contour in letter.contours:
            if abs(contour.area) > (em * .025) ** 2: contour.draw(clean.getPen())
        letter = clean
        tt = TTGlyphPen(None); letter.draw(tt); new[name] = tt.glyph()
    for name, glyph in new.items():
        font["glyf"][name] = glyph
        glyph.recalcBounds(font["glyf"])
        font["hmtx"][name] = (font["hmtx"][name][0], getattr(glyph, "xMin", 0))
    for rec in font["name"].names:
        if rec.nameID in (1, 3, 4, 6, 16):
            rec.string = "TFSStencilCyrillic" if rec.nameID == 6 else "TFS Stencil Cyrillic"
    font.flavor = "woff2"; font.save(OUT)
    print(OUT.name, OUT.stat().st_size, "byte")

if __name__ == "__main__":
    build()
