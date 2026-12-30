/* Generatore di mappe: dove "Genera" mette cascate, canyon, oasi, portali, mura, forti, monasteri, cimiteri, campi di battaglia
   e quello che sta in mare (scogli, gorghi, relitti). Lo chiama terrain.js quando il resto è già al suo posto.
   I segnaposto no: li mette solo chi disegna. */

(function (M) {
  "use strict";
  var WILD = { mountain: 1, hill: 1, forest: 1, tree: 1, swamp: 1, dunes: 1 };

  M.genExtras = function (w, t) {
    var r = t.r, C = M.CELL;
    function sure(px, py) { return M.heightAt(w, px, py) >= M.SEA + 0.015; }
    function ground(px, py, pad) { return sure(px, py) && sure(px - pad, py) && sure(px + pad, py) && sure(px, py - pad) && sure(px, py + pad); }
    function inMap(x, y) { return x > 45 && y > 60 && x < w.W - 45 && y < w.H - 35 && !(x > w.W - 180 && y > w.H - 180); }
    // via monti, boschi e dune da sotto il nuovo arrivato
    function room(x, y, d) {
      w.stamps = w.stamps.filter(function (s) { return !WILD[s.t] || Math.hypot(s.x - x, (s.y - y) * (s.y > y ? 0.85 : 1.3)) >= d; });
    }
    // due canyon non si incrociano né si sfiorano
    function cracked(x, y) {
      return w.roads.some(function (p) { return M.barrierOf(p) === "canyon" && p.some(function (q) { return Math.hypot(q[0] - x, q[1] - y) < 90; }); });
    }
    function place(type, score, gap, clear, tries) {
      var at = t.best(function (x, y, d, k) { return t.riverAt(x, y) < 48 ? 0 : score(x, y, d, k); }, gap, tries || 500);
      if (!at) return null;
      room(at[0], at[1], clear);
      return t.put(type, at[0], at[1], 1);
    }

    if (t.nature) {
      // cascate: dove un fiume scende ancora dalle alture
      var falls = t.many(2);
      w.rivers.slice(0, 6).forEach(function (rv) {
        if (falls <= 0 || rv.length < 6 || r() < 0.1) return;
        var q = rv[Math.floor(rv.length * (0.15 + r() * 0.2))];
        if (!inMap(q[0], q[1]) || t.cellDist(q[0], q[1]) < 7 || !t.lone(q[0], q[1], 70)) return;
        room(q[0], q[1] - 8, 38);
        t.put("waterfall", q[0], q[1] - 6, 1);
        falls--;
      });
      // canyon: spaccature nelle terre aride, lontane dall'acqua
      var canyons = t.drySh > 0.04 ? (t.drySh > 0.18 ? 2 : 1) : 0;
      for (var i = 0; i < 700 && canyons; i++) {
        var x = 60 + r() * (w.W - 120), y = 70 + r() * (w.H - 130), a = r() * Math.PI * 2, path = [];
        var steps = 7 + Math.floor(r() * 6);
        for (var n = 0; n < steps; n++) {
          var k = t.kindAt(x, y);
          if (!inMap(x, y) || !t.dry(k) || !ground(x, y, 24) || t.riverAt(x, y) < 55 || !t.lone(x, y, 55) || cracked(x, y)) break;
          path.push([Math.round(x), Math.round(y)]);
          a += (r() - 0.5) * 0.9;
          x += Math.cos(a) * 22;
          y += Math.sin(a) * 16;
        }
        if (path.length < 7) continue;
        path.forEach(function (p) { room(p[0], p[1], 24); });
        M.roadMark(path, "canyon");
        w.roads.push(path);
        canyons--;
      }
      // oasi: nel cuore del deserto
      if (t.share(3) > 0.06) for (var o = t.many(2); o > 0; o--) {
        place("oasis", function (px, py, d, k) {
          return k === 3 && d >= 7 && t.count({ oasis: 1 }, px, py, 220) === 0 && t.kindAt(px - 30, py) === 3 && t.kindAt(px + 30, py) === 3 ? 1 : 0; }, 70, 45, 900);
      }
    }

    if (t.built) {
      if (r() < 0.12 + t.big * 0.14) place("portal", function (px, py, d) { return d >= 6 && t.home(px, py) > 140 ? 1 : 0; }, 75, 45);
      // le mura di frontiera: un tratto solo, tutto all'asciutto, meglio se chiude il passo tra le alture
      if (t.big > 0.55 && r() < 0.6) wall();
      // il forte sta dietro alle mura; senza mura, di guardia in una terra lontana dalle città
      var line = w.roads.filter(function (p) { return M.barrierOf(p) === "wall"; })[0];
      if (line || r() < 0.55) {
        place("fort", function (px, py, d) {
          if (d < 5) return 0;
          if (line) return line.some(function (p) { var h = Math.hypot(p[0] - px, p[1] - py); return h > 50 && h < 90; }) &&
            !line.some(function (p) { return Math.hypot(p[0] - px, p[1] - py) <= 50; }) ? 1 : 0;
          return t.home(px, py) > 150 ? 1 : 0;
        }, 75, 48, 1200);
      }
      if (r() < 0.35 + t.big * 0.4) place("monastery", function (px, py, d, k) {
        var high = t.count({ mountain: 1, hill: 1 }, px, py, 130);
        return d >= 6 && !t.dry(k) && t.home(px, py) > 110 ? 1 + Math.min(2, high / 4) : 0; }, 80, 48, 800);
      for (var c = t.many(1.4); c > 0; c--) {
        place("cemetery", function (px, py, d, k) {
          var h = t.home(px, py);
          return d >= 4 && k !== 3 && h > 62 && h < 115 && t.count({ cemetery: 1 }, px, py, 250) === 0 ? 1 : 0; }, 60, 40);
      }
      if (r() < 0.3 + t.big * 0.3) place("battlefield", function (px, py, d, k) {
        return d >= 7 && k !== 3 && k !== 2 && t.home(px, py) > 105 && t.count({ mountain: 1, forest: 1 }, px, py, 70) === 0 ? 1 : 0; }, 75, 42, 800);
    }

    function wall() {
      var best = null, top = 0;
      for (var i = 0; i < 500; i++) {
        var x = 90 + r() * (w.W - 180), y = 100 + r() * (w.H - 180), a = r() * Math.PI, len = 170 + r() * 130, bend = (r() - 0.5) * 60;
        var pts = [], ok = true;
        for (var n = 0; n <= 16 && ok; n++) {
          var u = n / 16 - 0.5, off = bend * (0.25 - u * u) * 4;
          var px = x + Math.cos(a) * len * u - Math.sin(a) * off, py = y + Math.sin(a) * len * u * 0.7 + Math.cos(a) * off;
          ok = inMap(px, py) && ground(px, py, 14) && t.riverAt(px, py) >= 30 && t.lone(px, py, 52) && t.cellDist(px, py) >= 3;
          pts.push([Math.round(px), Math.round(py)]);
        }
        if (!ok) continue;
        var ends = t.count({ mountain: 1, hill: 1 }, pts[0][0], pts[0][1], 60) + t.count({ mountain: 1, hill: 1 }, pts[16][0], pts[16][1], 60);
        var score = 1 + Math.min(4, ends / 2) + (t.home(x, y) < 220 ? 1 : 0) + r();
        if (score > top) { top = score; best = pts; }
      }
      if (!best) return;
      best.forEach(function (p) { room(p[0], p[1], 20); });
      var style = r();
      M.roadMark(best, style < 0.2 ? "ruinwall" : style < 0.4 ? "palisade" : style < 0.5 ? "drywall" : "wall");
      w.roads.push(best);
    }
  };

  // ---------- in mare: scogli sotto costa, un relitto accanto, i gorghi al largo ----------
  M.genSea = function (w, r, nature, built, big) {
    var mouths = M.mouths(w);
    function sea(x, y) { return M.heightAt(w, x, y) < M.SEA - 0.004; }
    function floats(s) {
      var q = M.footBox(s, 3);
      if (q[0] < 25 || q[1] < 25 || q[2] > w.W - 25 || q[3] > w.H - 25 || (q[2] > w.W - 170 && q[3] > w.H - 170)) return false;
      for (var i = 0; i <= 3; i++) for (var j = 0; j <= 3; j++) if (!sea(q[0] + (q[2] - q[0]) * i / 3, q[1] + (q[3] - q[1]) * j / 3)) return false;
      return true;
    }
    function landNear(x, y, d) {
      for (var a = 0; a < 16; a++) if (!sea(x + Math.cos(a * Math.PI / 8) * d, y + Math.sin(a * Math.PI / 8) * d)) return true;
      return false;
    }
    function launch(t, kind, gap, size, where) {
      for (var i = 0; i < 2500; i++) {
        var s = { t: t, x: Math.round(40 + r() * (w.W - 80)), y: Math.round(40 + r() * (w.H - 80)), s: size, v: Math.floor(r() * 1000) };
        if (kind) s.k = kind;
        if (!floats(s) || !where(s.x, s.y)) continue;
        if (w.stamps.some(function (o) { return Math.hypot(o.x - s.x, o.y - s.y) < (o.t === t ? gap : 62); })) continue;
        if (mouths.some(function (m) { return Math.hypot(m.at[0] - s.x, m.at[1] - s.y) < 60; })) continue;
        w.stamps.push(s);
        return s;
      }
      return null;
    }
    if (nature) {
      for (var n = Math.max(1, Math.round(3 * (big || 1))); n > 0; n--) launch("reef", "", 150, 0.8 + r() * 0.3, function (x, y) { return landNear(x, y, 85); });
      if (r() < (w.type === "archipelago" ? 0.7 : 0.35)) launch("whirlpool", "", 260, 1, function (x, y) { return !landNear(x, y, 80); });
    }
    if (built && r() < 0.65) {
      var reefs = w.stamps.filter(function (s) { return s.t === "reef"; });
      var by = function (x, y) { return reefs.some(function (s) { var d = Math.hypot(s.x - x, s.y - y); return d > 45 && d < 110; }); };
      if (!reefs.length || !launch("ship", "wreck", 100, 0.9, by)) launch("ship", "wreck", 100, 0.9, function (x, y) { return landNear(x, y, 90); });
    }
  };
})(window.TFS_MAP);
