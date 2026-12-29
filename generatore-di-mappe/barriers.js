/* Generatore di mappe: mura e canyon. Si tracciano come le strade (stanno in world.roads, il tipo scritto in ogni punto),
   così si spostano, si cancellano con la gomma, si salvano e non finiscono mai in acqua. */

(function (M) {
  var BARRIERS = { wall: 1, canyon: 1 };
  M.isBarrier = function (kind) { return !!BARRIERS[kind]; };
  M.barrierOf = function (path) { var k = path[0] && M.ROAD_KINDS[path[0][2]]; return BARRIERS[k] ? k : ""; };

  // il tracciato a passi fitti e regolari
  function dense(pts, step) {
    var out = [[pts[0][0], pts[0][1]]];
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
      for (var k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    }
    return out;
  }
  function path(g, pts) {
    g.beginPath();
    pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
  }
  function line(g, pts, color, width) {
    path(g, pts);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }
  function fill(g, pts, color) {
    path(g, pts);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  function rnd(i, s) { var v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); }

  function turret(g, x, y, painted, ink) {
    var body = [[x - 4.6, y + 1], [x - 4, y - 17], [x + 4, y - 17], [x + 4.6, y + 1]];
    fill(g, body, painted ? "#cdb489" : "#ffffff");
    if (painted) fill(g, [[x + 0.8, y - 17], [x + 4, y - 17], [x + 4.6, y + 1], [x + 0.8, y + 2]], "#8a6f4c");
    path(g, body);
    g.closePath();
    g.strokeStyle = ink;
    g.lineWidth = painted ? 0.6 : 1.3;
    g.stroke();
    for (var i = -1; i <= 1; i++) {
      var m = [[x + i * 3.6 - 1.3, y - 16.6], [x + i * 3.6 - 1.3, y - 20], [x + i * 3.6 + 1.3, y - 20], [x + i * 3.6 + 1.3, y - 16.6]];
      fill(g, m, painted ? (i > 0 ? "#8a6f4c" : "#f0e2bd") : "#ffffff");
      path(g, m);
      g.stroke();
    }
    g.fillStyle = painted ? "#2a1a10" : ink;
    g.fillRect(x - 0.7, y - 11, 1.4, 3.4);
  }

  function wall(g, pts, color, painted) {
    var p = dense(pts, 4), ink = painted ? "rgba(44,27,14,0.85)" : color, h = 9, i;
    if (painted) line(g, p.map(function (q) { return [q[0] + 5, q[1] + 3]; }), "rgba(30,20,8,0.25)", 7);
    // i tratti più lontani si disegnano per primi
    var parts = [];
    for (i = 1; i < p.length; i++) parts.push(i);
    parts.sort(function (a, b) { return (p[a][1] + p[a - 1][1]) - (p[b][1] + p[b - 1][1]); });
    var towers = [0, p.length - 1];
    for (i = 14; i < p.length - 8; i += 14) towers.push(i);
    var order = parts.map(function (i) { return { y: (p[i][1] + p[i - 1][1]) / 2, i: i }; })
      .concat(towers.map(function (t) { return { y: p[t][1] + 0.5, t: t }; }))
      .sort(function (a, b) { return a.y - b.y; });
    order.forEach(function (o) {
      if (o.t !== undefined) return turret(g, p[o.t][0], p[o.t][1], painted, ink);
      var a = p[o.i - 1], b = p[o.i], lean = (b[1] - a[1]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1) * (b[0] >= a[0] ? 1 : -1);
      var face = [[a[0], a[1]], [b[0], b[1]], [b[0], b[1] - h], [a[0], a[1] - h]];
      fill(g, face, painted ? (lean > 0.3 ? "#e6d4a8" : lean < -0.3 ? "#8a6f4c" : "#c4aa7e") : "#ffffff");
      line(g, face, painted ? "rgba(196,170,126,0.6)" : "#ffffff", 0.6);
      line(g, [a, b], ink, painted ? 0.8 : 1.4);
      line(g, [[a[0], a[1] - h], [b[0], b[1] - h]], ink, painted ? 0.6 : 1.4);
      if (painted) {
        line(g, [[a[0], a[1] - h * 0.5], [b[0], b[1] - h * 0.5]], "rgba(70,48,26,0.45)", 0.4);
        if (o.i % 2) line(g, [[a[0], a[1]], [a[0], a[1] - h * 0.5]], "rgba(70,48,26,0.45)", 0.4);
      }
      var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - h;
      var m = [[mx - 1.2, my], [mx - 1.2, my - 2.6], [mx + 1.2, my - 2.6], [mx + 1.2, my]];
      fill(g, m, painted ? "#efe0b6" : "#ffffff");
      path(g, m);
      g.strokeStyle = ink;
      g.lineWidth = painted ? 0.4 : 1;
      g.stroke();
    });
  }

  function canyon(g, pts, color, painted) {
    var p = dense(pts, 5), n = p.length - 1, left = [], right = [], low = [];
    for (var i = 0; i <= n; i++) {
      var a = p[Math.max(0, i - 1)], b = p[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      var nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
      // largo al centro, a punta ai due capi, con i bordi spezzati
      var taper = Math.min(1, 0.12 + Math.min(i, n - i) / 7), w = (4.5 + rnd(i, 1) * 8.5) * taper, w2 = (4.5 + rnd(i, 2) * 8.5) * taper;
      left.push([p[i][0] + nx * w, p[i][1] + ny * w]);
      right.push([p[i][0] - nx * w2, p[i][1] - ny * w2]);
      low.push([p[i][0] + nx * (rnd(i, 3) - 0.5) * 2.5, p[i][1] + 2.4 * taper]);
    }
    var hole = left.concat(right.slice().reverse());
    var closed = hole.concat([hole[0]]);
    if (painted) {
      line(g, closed, "rgba(176,122,70,0.45)", 7);
      fill(g, hole, "#8a5432");
      g.save();
      path(g, hole);
      g.closePath();
      g.clip();
      // le pareti a strati e il fondo in ombra
      [[2, "#b47446", 5], [5, "#7a4428", 4], [8, "#5a301c", 4]].forEach(function (s) {
        line(g, closed.map(function (q) { return [q[0], q[1] + s[0]]; }), s[1], s[2]);
      });
      for (i = 1; i < n; i += 2) line(g, [left[i], [left[i][0] * 0.55 + low[i][0] * 0.45, left[i][1] * 0.55 + low[i][1] * 0.45 + 2]], "rgba(40,18,8,0.6)", 0.7);
      line(g, low, "rgba(34,14,8,0.9)", 4.6);
      line(g, low, "rgba(108,150,150,0.55)", 0.9);
      g.restore();
      line(g, closed, "rgba(52,26,10,0.9)", 1);
      line(g, left, "rgba(255,226,176,0.75)", 0.7);
      // i massi franati lungo i due bordi
      for (i = 2; i < n - 1; i += 2) {
        var up = rnd(i, 4) < 0.5, q = [(up ? left : right)[i][0], (up ? left : right)[i][1] + (up ? 3 : -3) * (rnd(i, 6) < 0.5 ? 1 : -1.3)], k = 1 + rnd(i, 5) * 2.2;
        var rock = [[q[0] - k, q[1] + k * 0.4], [q[0] - k * 0.4, q[1] - k * 0.8], [q[0] + k * 0.7, q[1] - k * 0.5], [q[0] + k, q[1] + k * 0.4]];
        fill(g, rock, "#b98a5a");
        line(g, rock.concat([rock[0]]), "rgba(52,26,10,0.85)", 0.5);
      }
    } else {
      fill(g, hole, "rgba(120,110,95,0.35)");
      line(g, closed, color, 1.6);
      for (i = 1; i < n; i += 2) {
        line(g, [left[i], [(left[i][0] + p[i][0]) / 2, (left[i][1] + p[i][1]) / 2 + 1.5]], color, 0.9);
        line(g, [right[i], [(right[i][0] + p[i][0]) / 2, (right[i][1] + p[i][1]) / 2 + 1.5]], color, 0.9);
      }
    }
  }

  M.byDepth = function (paths) {
    var rank = { canyon: 0, "": 1, wall: 2 };
    return paths.slice().sort(function (a, b) { return rank[M.barrierOf(a)] - rank[M.barrierOf(b)]; });
  };
  M.drawBarrier = function (g, kind, pts, color, painted) {
    (kind === "wall" ? wall : canyon)(g, pts, color, painted);
  };

  // dove una strada attraversa le mura si apre una porta
  function cross(a, b, c, d) {
    var rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], den = rx * sy - ry * sx;
    if (!den) return null;
    var t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + rx * t, a[1] + ry * t] : null;
  }
  M.drawGates = function (g, paths, painted, color) {
    var walls = paths.filter(function (p) { return M.barrierOf(p) === "wall"; }), roads = paths.filter(function (p) { return !M.barrierOf(p); });
    var done = [];
    walls.forEach(function (w) {
      var k = M.widthOf(w);
      roads.forEach(function (road) {
        for (var i = 1; i < w.length; i++) for (var j = 1; j < road.length; j++) {
          var q = cross(w[i - 1], w[i], road[j - 1], road[j]);
          if (!q || done.some(function (d) { return Math.hypot(d[0] - q[0], d[1] - q[1]) < 18 * k; })) continue;
          done.push(q);
          g.save();
          g.translate(q[0], q[1]);
          g.scale(k, k);
          turret(g, -6.5, 0, painted, painted ? "rgba(44,27,14,0.85)" : color);
          turret(g, 6.5, 0, painted, painted ? "rgba(44,27,14,0.85)" : color);
          fill(g, [[-3.4, 1], [-3.4, -6], [-2, -8.4], [0, -9.4], [2, -8.4], [3.4, -6], [3.4, 1]], painted ? "#2a190e" : color);
          g.restore();
        }
      });
    });
  };
})(window.TFS_MAP);
