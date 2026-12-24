/* Generatore di mappe: i nomi, dritti, girati, ad arco o distesi lungo un fiume. */

(function (M) {
  "use strict";

  // la via su cui scorrono le lettere: un arco (l.c, da -100 a 100) o il percorso preso da un fiume (l.p, rispetto al nome)
  function track(l, width) {
    if (l.p && l.p.length > 1) return l.p.map(function (q) { return [l.x + q[0], l.y + q[1]]; });
    var bend = l.c / 100 * 1.7, R = width / bend, pts = [], cos = Math.cos(l.r || 0), sin = Math.sin(l.r || 0);
    for (var i = 0; i <= 24; i++) {
      var a = (i / 24 - 0.5) * bend * 1.15;
      var x = Math.sin(a) * R, y = (1 - Math.cos(a)) * R;
      pts.push([l.x + x * cos - y * sin, l.y + x * sin + y * cos]);
    }
    return pts;
  }
  function along(pts, d) {
    for (var i = 1; i < pts.length; i++) {
      var len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (d <= len || i === pts.length - 1) {
        var t = len ? d / len : 0;
        return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t,
          Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0])];
      }
      d -= len;
    }
  }

  M.drawLabel = function (g, l, c) {
    g.font = window.TFS_MAP_FONTS.font(l.f, l.s);
    g.lineWidth = l.s / 4.5;
    g.strokeStyle = c.halo;
    g.fillStyle = c.text;
    if (!l.c && !l.p) {
      g.save();
      g.translate(l.x, l.y);
      if (l.r) g.rotate(l.r);
      g.strokeText(l.text, 0, 0);
      g.fillText(l.text, 0, 0);
      g.restore();
      return;
    }
    var chars = Array.from(l.text), gap = l.s * 0.08;
    var widths = chars.map(function (ch) { return g.measureText(ch).width + gap; });
    var total = widths.reduce(function (a, b) { return a + b; }, 0), pts = track(l, total);
    var long = 0;
    for (var i = 1; i < pts.length; i++) long += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    var from = (long - total) / 2;
    [true, false].forEach(function (halo) {
      var d = from;
      chars.forEach(function (ch, k) {
        var q = along(pts, d + widths[k] / 2);
        g.save();
        g.translate(q[0], q[1]);
        g.rotate(q[2]);
        if (halo) g.strokeText(ch, 0, 0);
        else g.fillText(ch, 0, 0);
        g.restore();
        d += widths[k];
      });
    });
  };

  // il pezzo di fiume accanto a un punto, da sinistra verso destra, rispetto al punto: per distendervi il nome
  M.riverPath = function (w, p, span) {
    var best = null, at = 0, min = 18;
    w.rivers.forEach(function (rv) {
      rv.forEach(function (q, i) {
        var d = Math.hypot(q[0] - p.x, q[1] - p.y);
        if (d < min) { min = d; best = rv; at = i; }
      });
    });
    if (!best) return null;
    var from = at, to = at, have = 0;
    while (have < span && (from > 0 || to < best.length - 1)) {
      if (from > 0) { have += Math.hypot(best[from][0] - best[from - 1][0], best[from][1] - best[from - 1][1]); from--; }
      if (to < best.length - 1) { have += Math.hypot(best[to + 1][0] - best[to][0], best[to + 1][1] - best[to][1]); to++; }
    }
    var pts = best.slice(from, to + 1);
    if (pts.length < 2) return null;
    if (pts[0][0] > pts[pts.length - 1][0]) pts.reverse();
    // le anse si spianano e il nome sta appena sopra l'acqua
    for (var n = 0; n < 5; n++) {
      pts = pts.map(function (q, i) {
        if (!i || i === pts.length - 1) return q;
        return [(pts[i - 1][0] + q[0] + pts[i + 1][0]) / 3, (pts[i - 1][1] + q[1] + pts[i + 1][1]) / 3];
      });
    }
    return pts.map(function (q) { return [Math.round(q[0] - p.x), Math.round(q[1] - p.y - 16)]; });
  };
})(window.TFS_MAP);
