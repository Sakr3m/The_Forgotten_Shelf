/* Generatore di mappe: dove finisce l'acqua. Le foci (il fiume sbocca in un piccolo estuario, dipinto come il resto del mare)
   e le strade, che in acqua non possono stare: si fermano alla riva e riprendono dall'altra parte, dove serve un ponte. */

(function (M) {
  "use strict";

  function wet(w, x, y) { return M.heightAt(w, x, y) < M.SEA; }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }

  // il punto della riva tra uno all'asciutto e uno in acqua
  function shore(w, dry, sea) {
    for (var i = 0; i < 8; i++) {
      var m = [(dry[0] + sea[0]) / 2, (dry[1] + sea[1]) / 2];
      if (wet(w, m[0], m[1])) sea = m;
      else dry = m;
    }
    return dry;
  }

  // la foce a un capo del fiume (end: true a valle, false alla sorgente, che può stare in un lago); null se è all'asciutto
  function mouth(w, pts, end) {
    var n = pts.length, step = end ? -1 : 1, i = end ? n - 1 : 0, sea = null;
    while (i >= 0 && i < n && wet(w, pts[i][0], pts[i][1])) { sea = pts[i]; i += step; }
    if (i < 0 || i >= n) return null;
    var dry = pts[i], back = i;
    while (back + step >= 0 && back + step < n && dist(pts[back], dry) < 30) back += step;
    var from = pts[back], l = dist(from, dry);
    if (!sea) { // si è fermato a un passo dall'acqua: la si cerca avanti
      if (!l) return null;
      for (var d = 3; d <= 18 && !sea; d += 3) {
        var q = [dry[0] + (dry[0] - from[0]) / l * d, dry[1] + (dry[1] - from[1]) / l * d];
        if (wet(w, q[0], q[1])) sea = q;
      }
      if (!sea) return null;
    }
    var at = shore(w, dry, sea);
    l = dist(from, at) || dist(dry, sea);
    var a = dist(from, at) ? from : dry, b = dist(from, at) ? at : sea;
    return { river: pts, end: end, i: i, at: at, dry: dry, dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], width: (end ? 1.6 + 4.8 * i / n : 1.6) * M.widthOf(pts) };
  }

  // il fiume com'è disegnato: la curva morbida (i punti fanno da guida), a passi piccoli
  function curve(pts) {
    var out = [pts[0]], n = pts.length;
    for (var i = 0; i < n - 1; i++) {
      var a = i ? [(pts[i - 1][0] + pts[i][0]) / 2, (pts[i - 1][1] + pts[i][1]) / 2] : pts[0], b = pts[i];
      var c = i === n - 2 ? pts[n - 1] : [(b[0] + pts[i + 1][0]) / 2, (b[1] + pts[i + 1][1]) / 2];
      for (var t = 0.2; t <= 1.001; t += 0.2) {
        out.push([(1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1]]);
      }
    }
    return out;
  }
  M.curve = curve;
  // il letto dell'estuario: l'ultimo tratto del fiume (seguendo le anse) e un poco oltre la riva
  function bed(m, back, ahead) {
    var line = curve(m.river), k = 0;
    if (!m.end) line.reverse();
    var best = Infinity;
    line.forEach(function (q, i) { var d = dist(q, m.at); if (d < best) { best = d; k = i; } });
    var path = [m.at], run = 0;
    for (var i = k - 1; i >= 0 && run < back; i--) {
      run += dist(path[0], line[i]);
      path.unshift(line[i]);
    }
    path.push([m.at[0] + m.dir[0] * ahead, m.at[1] + m.dir[1] * ahead]);
    return path;
  }

  M.mouths = function (w) {
    var out = [];
    M.shown(w).rivers.forEach(function (pts) {
      if (pts.length < 2) return;
      [true, false].forEach(function (end) {
        var m = mouth(w, pts, end);
        if (m) out.push(m);
      });
    });
    return out;
  };

  // il terreno come si dipinge: quello vero, con un estuario a imbuto scavato a ogni foce (i dati della mappa non cambiano)
  var seen = { world: null, rev: -1, key: "", view: null };
  M.visualGround = function (w, rev) {
    var mouths = M.mouths(w);
    var key = mouths.map(function (m) { return [m.at[0] | 0, m.at[1] | 0, m.dir[0].toFixed(2), m.dir[1].toFixed(2), m.width.toFixed(1)].join(); }).join(";");
    if (seen.world === w && seen.rev === rev && seen.key === key) return seen.view;
    var h = w.h, water = w.water, C = M.CELL;
    if (mouths.length) {
      h = Float32Array.from(w.h);
      water = w.water ? Uint8Array.from(w.water) : null;
      mouths.forEach(function (m) {
        var back = 16 + m.width * 2, ahead = 10, wide = m.width + 4, reach = wide + 8;
        var path = bed(m, back, ahead), B = path[path.length - 1], run = [0];
        for (var k = 1; k < path.length; k++) run.push(run[k - 1] + dist(path[k - 1], path[k]));
        var len = run[run.length - 1] || 1;
        var xs = path.map(function (q) { return q[0]; }), ys = path.map(function (q) { return q[1]; });
        // il tipo d'acqua (profonda, ghiacciata...) è quello che il fiume trova allo sbocco
        var bx = Math.max(0, Math.min(w.cols - 1, Math.round(B[0] / C))), by = Math.max(0, Math.min(w.rows - 1, Math.round(B[1] / C)));
        var kind = w.water ? w.water[by * w.cols + bx] : 0;
        for (var y = Math.max(0, Math.floor((Math.min.apply(null, ys) - reach) / C)); y <= Math.min(w.rows - 1, Math.ceil((Math.max.apply(null, ys) + reach) / C)); y++) {
          for (var x = Math.max(0, Math.floor((Math.min.apply(null, xs) - reach) / C)); x <= Math.min(w.cols - 1, Math.ceil((Math.max.apply(null, xs) + reach) / C)); x++) {
            var d = Infinity, t = 0, px = x * C, py = y * C;
            for (var k2 = 1; k2 < path.length; k2++) {
              var a = path[k2 - 1], c = path[k2], vx = c[0] - a[0], vy = c[1] - a[1], l2 = vx * vx + vy * vy || 1;
              var u = Math.max(0, Math.min(1, ((px - a[0]) * vx + (py - a[1]) * vy) / l2)), dd = Math.hypot(px - a[0] - vx * u, py - a[1] - vy * u);
              if (dd < d) { d = dd; t = (run[k2 - 1] + (run[k2] - run[k2 - 1]) * u) / len; }
            }
            var half = m.width * 0.4 + (wide - m.width * 0.4) * t * t; // stretto a monte, si apre verso il mare
            var i = y * w.cols + x, low = Math.max(M.SEA - 0.03, M.SEA + (d - half) * 0.012);
            if (low >= h[i]) continue;
            h[i] = low;
            if (water && low < M.SEA && w.h[i] >= M.SEA) water[i] = kind;
          }
        }
      });
    }
    seen = { world: w, rev: rev, key: key, view: { h: h, water: water, key: key, mouths: mouths } };
    return seen.view;
  };

  // ---------- le strade ----------
  function dry(w, q) {
    return !wet(w, q[0], q[1]) && !wet(w, q[0] - 3, q[1]) && !wet(w, q[0] + 3, q[1]) && !wet(w, q[0], q[1] - 3) && !wet(w, q[0], q[1] + 3);
  }
  function overRiver(w, q) {
    return M.shown(w).rivers.some(function (rv) {
      for (var i = 1; i < rv.length; i++) {
        var wide = ((1.6 + 4.8 * i / rv.length) * M.widthOf(rv) + 3) / 2;
        if (Math.abs(rv[i][0] - q[0]) < 80 && M.segDist(q[0], q[1], rv[i - 1], rv[i]) < wide) return true;
      }
      return false;
    });
  }
  function onBridge(w, q) {
    var p = { x: q[0], y: q[1] };
    return w.stamps.some(function (s) {
      if (s.t !== "bridge") return false;
      return s.dx !== undefined ? M.bridgeDist(s, p) < 9 * s.s + 3 : Math.hypot(s.x - q[0], s.y - q[1]) < 24 * s.s;
    });
  }

  // i pezzi di una strada che restano all'asciutto; rivers: si ferma anche davanti ai fiumi (quando la si disegna a mano)
  M.dryPath = function (w, path, rivers) {
    if (path.length < 2) return [];
    var mark = path[0].slice(2), pts = [[path[0][0], path[0][1]]];
    for (var i = 1; i < path.length; i++) {
      var a = path[i - 1], b = path[i], n = Math.max(1, Math.ceil(dist(a, b) / 4));
      for (var j = 1; j <= n; j++) pts.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]);
    }
    // il canyon è largo: si controllano anche i suoi orli, non solo la mezzeria
    var reach = M.barrierOf(path) === "canyon" ? 22 : 0;
    function wet(q) {
      if (!dry(w, q)) return true;
      for (var k = 0; reach && k < 32; k++) { // due giri, a metà e sull'orlo, per non saltare le insenature strette
        var far = k < 16 ? reach : reach / 2, ang = k * Math.PI / 8;
        if (!dry(w, [q[0] + Math.cos(ang) * far, q[1] + Math.sin(ang) * far])) return true;
      }
      return false;
    }
    function blocked(q) { return (wet(q) || (rivers && overRiver(w, q))) && (reach > 0 || !onBridge(w, q)); }
    var bad = pts.map(blocked);
    if (bad.indexOf(true) < 0) return [path];
    var out = [], run = [];
    pts.concat([null]).forEach(function (q, k) {
      if (q && !bad[k]) return run.push(q);
      if (run.length > 2) {
        var last = run.length - 1;
        out.push(run.filter(function (_, m) { return m % 3 === 0 || m === last; }).map(function (p) { return [Math.round(p[0]), Math.round(p[1])].concat(mark); }));
      }
      run = [];
    });
    return out;
  };

  // tutta la mappa: nessuna strada in mare o nei laghi (torna vero se qualcosa è cambiato)
  M.dryRoads = function (w) {
    var out = [], changed = false;
    w.roads.forEach(function (road) {
      var parts = M.dryPath(w, road, false);
      if (parts.length !== 1 || parts[0] !== road) changed = true;
      Array.prototype.push.apply(out, parts);
    });
    if (changed) w.roads = out;
    return changed;
  };
})(window.TFS_MAP);
