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

  function solid(g, pts, color, edge, width) {
    fill(g, pts, color);
    path(g, pts);
    g.closePath();
    g.strokeStyle = edge;
    g.lineWidth = width;
    g.stroke();
  }
  // una torre tonda delle mura: fusto in muratura, ballatoio e tetto a cono con lo stendardo
  function turret(g, x, y, painted, ink, flag) {
    var w = painted ? 0.65 : 1.3, i;
    if (painted) {
      g.fillStyle = "rgba(30,20,8,0.3)";
      g.beginPath();
      g.ellipse(x + 4.5, y + 1.6, 9, 3.2, 0, 0, Math.PI * 2);
      g.fill();
    }
    var body = [[x - 5.4, y], [x - 4.7, y - 17], [x + 4.7, y - 17], [x + 5.4, y], [x + 2.6, y + 2.2], [x - 2.6, y + 2.2]];
    var paint = "#ffffff";
    if (painted) {
      paint = g.createLinearGradient(x - 5.4, 0, x + 5.4, 0);
      paint.addColorStop(0, "#f1e3bd");
      paint.addColorStop(0.45, "#cdb489");
      paint.addColorStop(1, "#77603f");
    }
    solid(g, body, paint, ink, w);
    if (painted) for (var c = 0; c < 5; c++) {
      var yy = y - 2.5 - c * 3;
      line(g, [[x - 5.1, yy - 0.6], [x, yy + 0.6], [x + 5.1, yy - 0.6]], "rgba(70,48,26,0.5)", 0.35);
      for (i = 0; i < 3; i++) line(g, [[x - 3.4 + i * 3 + (c % 2) * 1.4, yy], [x - 3.4 + i * 3 + (c % 2) * 1.4, yy - 2.6]], "rgba(70,48,26,0.45)", 0.3);
    }
    solid(g, [[x - 5.9, y - 16], [x - 5.9, y - 19.4], [x + 5.9, y - 19.4], [x + 5.9, y - 16]], painted ? "#bda47a" : "#ffffff", ink, w);
    if (painted) line(g, [[x - 5.6, y - 19], [x + 5.6, y - 19]], "rgba(255,244,214,0.8)", 0.6);
    var roof = [[x - 6.6, y - 19.4], [x, y - 30], [x + 6.6, y - 19.4], [x, y - 18.2]];
    solid(g, roof, painted ? "#9a3f2a" : "#ffffff", ink, w);
    if (painted) {
      fill(g, [[x - 6.6, y - 19.4], [x, y - 30], [x - 1.5, y - 18.4]], "#c0603c");
      fill(g, [[x + 6.6, y - 19.4], [x, y - 30], [x + 2, y - 18.4]], "#642417");
      line(g, [[x - 4.4, y - 22], [x, y - 21.2], [x + 4.4, y - 22]], "rgba(52,20,8,0.55)", 0.4);
      line(g, [[x - 2.3, y - 25.4], [x, y - 25], [x + 2.3, y - 25.4]], "rgba(52,20,8,0.55)", 0.4);
    }
    if (flag) {
      line(g, [[x, y - 30], [x, y - 35.5]], ink, 0.8);
      solid(g, [[x, y - 35.5], [x + 6.4, y - 34.4], [x + 4.4, y - 33.2], [x + 6.2, y - 31.8], [x, y - 32.4]], painted ? "#a32f24" : "#ffffff", ink, painted ? 0.35 : 0.9);
    }
    g.fillStyle = painted ? "#2a1a10" : ink;
    g.fillRect(x - 0.7, y - 12.4, 1.4, 3.6);
    g.fillRect(x - 0.6, y - 6.4, 1.2, 2.6);
  }

  function wall(g, pts, color, painted) {
    var p = dense(pts, 4), ink = painted ? "rgba(44,27,14,0.88)" : color, h = 11.5, i;
    var towers = [0, p.length - 1];
    for (i = 15; i < p.length - 9; i += 15) towers.push(i);
    if (painted) {
      line(g, p.map(function (q) { return [q[0] + 6, q[1] + 3.6]; }), "rgba(30,20,8,0.22)", 9);
      line(g, p, "rgba(96,76,48,0.55)", 6); // il basamento
    }
    var order = [];
    for (i = 1; i < p.length; i++) order.push({ y: (p[i][1] + p[i - 1][1]) / 2, i: i });
    order = order.concat(towers.map(function (t) { return { y: p[t][1] + 1, t: t }; })).sort(function (a, b) { return a.y - b.y; });
    order.forEach(function (o) {
      if (o.t !== undefined) return turret(g, p[o.t][0], p[o.t][1], painted, ink, o.t === 0 || o.t === p.length - 1);
      var a = p[o.i - 1], b = p[o.i], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      var lean = dy / len * (dx >= 0 ? 1 : -1);
      var face = [[a[0], a[1]], [b[0], b[1]], [b[0], b[1] - h], [a[0], a[1] - h]];
      fill(g, face, painted ? (lean > 0.35 ? "#dcc79a" : lean < -0.35 ? "#8c7150" : "#c2a87c") : "#ffffff");
      line(g, face.concat([face[0]]), painted ? (lean > 0.35 ? "#dcc79a" : lean < -0.35 ? "#8c7150" : "#c2a87c") : "#ffffff", 0.5);
      if (painted) {
        for (var c = 1; c < 4; c++) {
          line(g, [[a[0], a[1] - h * c / 4], [b[0], b[1] - h * c / 4]], "rgba(70,48,26,0.5)", 0.35);
          var u = ((o.i + c) % 2) ? 0.3 : 0.75, q = [a[0] + dx * u, a[1] + dy * u - h * (c - 1) / 4];
          line(g, [q, [q[0], q[1] - h / 4]], "rgba(70,48,26,0.45)", 0.3);
          if (rnd(o.i, c) < 0.35) fill(g, [[a[0], a[1] - h * (c - 1) / 4], [a[0] + dx * 0.6, a[1] + dy * 0.6 - h * (c - 1) / 4], [a[0] + dx * 0.6, a[1] + dy * 0.6 - h * c / 4], [a[0], a[1] - h * c / 4]], rnd(c, o.i) < 0.5 ? "rgba(255,240,205,0.3)" : "rgba(70,48,26,0.22)");
        }
        if (rnd(o.i, 9) < 0.25) fill(g, [[a[0], a[1]], [a[0] + 2.6, a[1] - 0.4], [a[0] + 1.4, a[1] - 2.4]], "#6d7e34");
      }
      line(g, [a, b], ink, painted ? 0.9 : 1.4);
      // il camminamento di ronda e i merli
      var top = [[a[0], a[1] - h], [b[0], b[1] - h], [b[0], b[1] - h - 2], [a[0], a[1] - h - 2]];
      fill(g, top, painted ? "#efe0b4" : "#ffffff");
      line(g, [top[0], top[1]], ink, painted ? 0.6 : 1.2);
      line(g, [top[3], top[2]], ink, painted ? 0.55 : 1.2);
      var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - h - 1.6;
      solid(g, [[mx - 1.25, my], [mx - 1.25, my - 2.8], [mx + 1.25, my - 2.8], [mx + 1.25, my]], painted ? "#e4d0a0" : "#ffffff", ink, painted ? 0.45 : 1);
      if (painted) line(g, [[mx - 1, my - 2.5], [mx + 1, my - 2.5]], "rgba(255,248,224,0.85)", 0.5);
    });
  }

  // il canyon: l'orlo spezzato, le pareti a strati che scendono, il torrente in fondo, le crepe e i massi attorno
  function canyon(g, pts, color, painted) {
    var p = dense(pts, 3.5), n = p.length - 1, left = [], right = [], mid = [], deep = [], i, k;
    function noise(i, s, step) { var u = i / step, a = Math.floor(u), f = u - a; return rnd(a, s) * (1 - f) + rnd(a + 1, s) * f; }
    for (i = 0; i <= n; i++) {
      var a = p[Math.max(0, i - 2)], b = p[Math.min(n, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      var nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
      var taper = Math.min(1, 0.06 + Math.min(i, n - i) / 12);
      var w1 = (4 + noise(i, 1, 5) * 9 + rnd(i, 7) * 2.6) * taper, w2 = (4 + noise(i, 2, 5) * 9 + rnd(i, 8) * 2.6) * taper;
      left.push([p[i][0] + nx * w1, p[i][1] + ny * w1]);
      right.push([p[i][0] - nx * w2, p[i][1] - ny * w2]);
      deep.push(17 * taper);
      mid.push([p[i][0] + nx * (noise(i, 3, 4) - 0.5) * 5, p[i][1] + nx * 0 + (noise(i, 4, 4) - 0.5) * 3]);
    }
    var hole = left.concat(right.slice().reverse()), closed = hole.concat([hole[0]]);
    // l'orlo sbrecciato: ogni punto sporge o rientra un poco
    for (i = 1; i < n; i++) {
      [left, right].forEach(function (s, k) {
        var dx = s[i][0] - p[i][0], dy = s[i][1] - p[i][1], d = Math.hypot(dx, dy) || 1, j = (rnd(i, 51 + k) - 0.5) * 3.4 * Math.min(1, deep[i] / 9);
        s[i] = [s[i][0] + dx / d * j, s[i][1] + dy / d * j];
      });
    }
    hole = left.concat(right.slice().reverse()); closed = hole.concat([hole[0]]);
    // le crepe che si aprono dall'orlo, larghe all'attacco e sottili in punta
    var cracks = [];
    for (i = 5; i < n - 4; i += 7) {
      var side = rnd(i, 11) < 0.5 ? left : right, q = side[i], dx = q[0] - p[i][0], dy = q[1] - p[i][1], d = Math.hypot(dx, dy) || 1;
      var len = 6 + rnd(i, 12) * 10, ux = dx / d, uy = dy / d, kink = (rnd(i, 13) - 0.5) * 6;
      var m = [q[0] + ux * len * 0.5 - uy * kink, q[1] + uy * len * 0.5 + ux * kink], tip = [q[0] + ux * len + uy * kink * 0.4, q[1] + uy * len - ux * kink * 0.4];
      cracks.push([side[i - 1], [m[0] - uy * 0.9, m[1] + ux * 0.9], tip, [m[0] + uy * 0.5, m[1] - ux * 0.5], side[i + 1]]);
    }
    if (!painted) {
      fill(g, hole, "rgba(120,110,95,0.3)");
      line(g, closed, color, 1.7);
      for (i = 2; i < n; i += 2) {
        var up = left[i][1] < right[i][1] ? left[i] : right[i];
        line(g, [up, [up[0] + (rnd(i, 61) - 0.5) * 2, up[1] + deep[i] * (0.3 + rnd(i, 62) * 0.35)]], color, 0.9);
      }
      cracks.forEach(function (c) { line(g, c.slice(0, 3), color, 1); });
      return;
    }
    // la terra spaccata e polverosa attorno
    for (i = 0; i <= n; i += 2) [left, right].forEach(function (s, k) {
      for (var t = 0; t < 4; t++) {
        var dx = s[i][0] - p[i][0], dy = s[i][1] - p[i][1], d = Math.hypot(dx, dy) || 1, o = rnd(i + t, 63 + k) * 8;
        dot(g, s[i][0] + dx / d * o + (rnd(i, 65 + t) - 0.5) * 6, s[i][1] + dy / d * o + (rnd(i, 70 + t) - 0.5) * 4, 0.5 + rnd(i, 75 + t) * 1.8, t % 2 ? "rgba(120,78,44,0.4)" : "rgba(236,200,146,0.45)");
      }
    });
    line(g, closed, "rgba(168,116,70,0.28)", 8);
    line(g, closed, "rgba(196,146,94,0.55)", 3.6);
    cracks.forEach(function (c) {
      fill(g, c, "#48260f");
      line(g, c.slice(0, 3), "rgba(48,22,8,0.95)", 0.6);
      line(g, c.slice(2).map(function (q) { return [q[0], q[1] + 0.8]; }), "rgba(255,226,176,0.7)", 0.6);
    });
    fill(g, hole, "#2a140a");
    g.save();
    path(g, hole);
    g.closePath();
    g.clip();
    // le pareti: contrafforti di roccia che scendono dall'orlo, ognuno con la faccia in luce e quella in ombra
    var walls = [];
    [left, right].forEach(function (s, k) {
      var i = 0;
      while (i < n) {
        var j = Math.min(n, i + 1 + Math.floor(rnd(i, 81 + k) * 2.6));
        walls.push({ pts: s.slice(i, j + 1), d: (deep[i] + deep[j]) / 2 * (0.62 + rnd(i, 83 + k) * 0.45), seed: i * 2 + k, y: (s[i][1] + s[j][1]) / 2 });
        i = j;
      }
    });
    walls.sort(function (a, b) { return a.y - b.y; });
    walls.forEach(function (w) {
      var a = w.pts[0], b = w.pts[w.pts.length - 1], d = w.d + 2, seed = w.seed;
      if (a[0] > b[0]) { var t = a; a = b; b = t; w.pts = w.pts.slice().reverse(); }
      var mx = a[0] + (b[0] - a[0]) * (0.35 + rnd(seed, 91) * 0.3);
      var foot = [[b[0] - 0.4, b[1] + d * 0.8], [mx + (rnd(seed, 92) - 0.5) * 2, Math.max(a[1], b[1]) + d * (0.95 + rnd(seed, 93) * 0.2)], [a[0] + 0.4, a[1] + d * 0.75]];
      var face = w.pts.concat(foot), tone = rnd(seed, 94);
      var lit = tone < 0.35 ? "#e0a466" : tone < 0.7 ? "#cc8a52" : "#b9764a", shade = tone < 0.35 ? "#9a5a32" : tone < 0.7 ? "#86492a" : "#743c24";
      fill(g, face, lit);
      fill(g, [[mx, (a[1] + b[1]) / 2 - 2], [b[0] + 0.5, b[1] - 2], foot[0], foot[1]], shade);
      g.save();
      path(g, face);
      g.closePath();
      g.clip();
      [[0.3 + rnd(seed, 95) * 0.1, "rgba(108,44,20,0.6)", 1.5], [0.56 + rnd(seed, 96) * 0.12, "rgba(255,212,150,0.4)", 1]].forEach(function (st) {
        line(g, [[a[0] - 1, a[1] + d * st[0]], [mx, (a[1] + b[1]) / 2 + d * st[0] + 0.8], [b[0] + 1, b[1] + d * st[0]]], st[1], st[2]);
      });
      // il buio che sale dal fondo
      var lo = Math.min(a[1], b[1]), grad = g.createLinearGradient(0, lo + d * 0.4, 0, lo + d * 1.15);
      grad.addColorStop(0, "rgba(34,14,6,0)");
      grad.addColorStop(1, "rgba(34,14,6,0.88)");
      g.fillStyle = grad;
      g.fillRect(a[0] - 3, lo - 4, b[0] - a[0] + 6, d * 2 + 12);
      g.restore();
      line(g, [a, foot[2]], "rgba(50,22,8,0.85)", 0.8);
      line(g, [[a[0] + 1, a[1] + 1], [a[0] + 1.3, a[1] + d * 0.45]], "rgba(255,230,188,0.65)", 0.6);
      line(g, [[mx, (a[1] + b[1]) / 2], foot[1]], "rgba(60,26,10,0.6)", 0.55);
    });
    // il torrente in fondo, dove si vede
    var floor = mid.map(function (q, i) { return [q[0], q[1] + deep[i] * 0.62 + (rnd(i, 97) - 0.5) * 1.6]; });
    line(g, floor, "rgba(30,14,6,0.6)", 3.6);
    line(g, floor, "#3c7c82", 1.5);
    line(g, floor.map(function (q) { return [q[0], q[1] - 0.3]; }), "rgba(196,240,236,0.7)", 0.45);
    for (i = 4; i < n - 3; i += 4) rock(g, floor[i][0] + (rnd(i, 31) - 0.5) * 8, floor[i][1] + (rnd(i, 33) - 0.3) * 3, 0.9 + rnd(i, 32) * 1.7, "#7c4c2e");
    g.restore();
    line(g, closed, "rgba(52,26,10,0.95)", 0.9);
    [left, right].forEach(function (s) { line(g, s.map(function (q) { return [q[0], q[1] - 0.9]; }), "rgba(255,230,184,0.85)", 0.8); });
    // massi e cespugli secchi lungo l'orlo
    for (i = 3; i < n - 2; i += 2) {
      var u2 = rnd(i, 41) < 0.5, e = (u2 ? left : right)[i], ex = e[0] - p[i][0], ey = e[1] - p[i][1], el = Math.hypot(ex, ey) || 1, out = 2.5 + rnd(i, 42) * 5.5;
      var x = e[0] + ex / el * out, y = e[1] + ey / el * out, pick = rnd(i, 43);
      if (pick < 0.4) rock(g, x, y, 0.9 + rnd(i, 44) * 2.4, "#c29260");
      else if (pick < 0.55) for (k = -2; k <= 2; k++) line(g, [[x, y], [x + k * 1.3, y - 2.6 - rnd(i + k, 45) * 2]], k % 2 ? "#6a5a28" : "#a08c42", 0.6);
    }
  }
  function dot(g, x, y, r, color) {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, r, r * 0.65, 0, 0, Math.PI * 2);
    g.fill();
  }
  function rock(g, x, y, s, color) {
    g.fillStyle = "rgba(30,16,6,0.35)";
    g.beginPath();
    g.ellipse(x + s * 0.6, y + s * 0.35, s * 1.3, s * 0.55, 0, 0, Math.PI * 2);
    g.fill();
    var pts = [[x - s, y + s * 0.3], [x - s * 0.6, y - s * 0.7], [x + s * 0.3, y - s], [x + s, y - s * 0.2], [x + s * 0.8, y + s * 0.4]];
    solid(g, pts, color, "rgba(52,26,10,0.9)", 0.5);
    fill(g, [pts[0], pts[1], pts[2], [x, y - s * 0.1]], "rgba(255,232,190,0.45)");
  }

  M.drawBarrier = function (g, kind, pts, color, painted) {
    var k = kind === "wall" ? 1 + (M.widthOf(pts) - 1) * 0.25 : 1; // le mura crescono con la grandezza scelta
    if (k === 1) return (kind === "wall" ? wall : canyon)(g, pts, color, painted);
    g.save();
    g.scale(k, k);
    wall(g, pts.map(function (p) { return [p[0] / k, p[1] / k]; }), color, painted);
    g.restore();
  };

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
