/* Generatore di mappe: i cinque tipi di strada (mura e canyon, che si tracciano allo stesso modo, sono in barriers.js). Il tipo sta scritto in ogni punto ([x, y, tipo]), così resta attaccato
   alla strada quando la si sposta, la si taglia con la gomma o la si salva; senza tipo è il sentiero di sempre. */

(function (M) {
  var KINDS = ["path", "cobble", "setts", "cart", "trail", "wall", "canyon", "drywall", "palisade", "greatwall", "ruinwall", "darkwall"];
  M.ROAD_KINDS = KINDS;
  M.roadMark = function (pts, kind) {
    var k = KINDS.indexOf(kind);
    pts.forEach(function (p) { if (k > 0) p[2] = k; else p.length = 2; });
  };

  // lo spessore di un fiume o di una strada: quarto valore di ogni punto ([x, y, tipo, spessore]); 1 non si scrive.
  // I punti si copiano: quelli presi da un altro percorso non devono cambiare
  M.widthMark = function (pts, k) {
    pts.forEach(function (p, i) { if (k > 1) pts[i] = [p[0], p[1], p[2] || 0, k]; });
  };
  M.widthOf = function (pts) { return Math.min(4, Math.max(1, +(pts[0] && pts[0][3]) || 1)); };

  function trace(g, pts) {
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length - 1; i++) {
      g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    }
    g.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
  }
  function line(g, pts, color, width, dash) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.setLineDash(dash || []);
    trace(g, pts);
    g.stroke();
    g.setLineDash([]);
  }
  // passa lungo la strada a passo regolare: fn(x, y, direzione, numero)
  function along(pts, step, fn) {
    var left = step / 2, n = 0;
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = left;
      if (!l) continue;
      var dir = Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (; at <= l; at += step) fn(a[0] + (b[0] - a[0]) * at / l, a[1] + (b[1] - a[1]) * at / l, dir, n++);
      left = at - l;
    }
  }
  // la stessa strada spostata di lato di d
  function aside(pts, d) {
    return pts.map(function (q, i) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [q[0] - (b[1] - a[1]) / l * d, q[1] + (b[0] - a[0]) / l * d];
    });
  }
  function jitter(n, s) { var v = Math.sin(n * 12.9898 + s) * 43758.5453; return v - Math.floor(v) - 0.5; }

  // a colori: un sentiero di terra battuta, con il bordo che si perde nell'erba e qualche sasso
  function earth(g, pts) {
    line(g, pts, "rgba(108,90,42,0.14)", 6.4);
    line(g, pts, "rgba(106,78,40,0.3)", 4.2);
    line(g, pts, "rgba(196,164,108,0.82)", 2.6);
    line(g, pts, "rgba(224,198,142,0.5)", 1.1, [9, 3, 4, 2]);
    along(pts, 4.6, function (x, y, dir, n) {
      var side = (n % 2 ? 1 : -1) * (1.6 + jitter(n, 2)), px = x - Math.sin(dir) * side, py = y + Math.cos(dir) * side;
      g.beginPath();
      g.arc(px, py, 0.45 + (jitter(n, 4) + 0.5) * 0.45, 0, Math.PI * 2);
      g.fillStyle = jitter(n, 6) > 0 ? "rgba(214,196,150,0.85)" : "rgba(92,70,40,0.6)";
      g.fill();
    });
  }

  // color: l'inchiostro della tipologia; painted: a colori, con il fondo di terra sotto
  M.drawRoad = function (g, pts, color, painted) {
    if (pts.length < 2) return;
    var kind = KINDS[pts[0][2]] || "path";
    g.save();
    var w = M.widthOf(pts);
    if (w > 1) { // si disegna in piccolo e si ingrandisce tutto: tratto, sassi e solchi insieme
      g.scale(w, w);
      pts = pts.map(function (q) { return [q[0] / w, q[1] / w, q[2]]; });
    }
    g.lineCap = "round";
    g.lineJoin = "round";
    if (M.isBarrier(kind)) M.drawBarrier(g, kind, pts, color, painted);
    else if (kind === "cobble") {
      if (painted) line(g, pts, "rgba(232,210,158,0.85)", 7);
      along(pts, 3.4, function (x, y, dir, n) {
        [-1.7, 1.7].forEach(function (side, j) {
          var d = side + jitter(n, j) * 1.2, r = 1.25 + jitter(n, j + 3) * 0.6, px = x - Math.sin(dir) * d, py = y + Math.cos(dir) * d;
          g.beginPath();
          g.arc(px + jitter(n, j + 7), py, r, 0, Math.PI * 2);
          g.fillStyle = painted ? (jitter(n, j + 5) > 0 ? "#8a6d4b" : "#a9906c") : color;
          g.fill();
        });
      });
    } else if (kind === "setts") {
      line(g, pts, painted ? "#3d332b" : color, 9);
      if (!painted) line(g, pts, "rgba(255,255,255,0.75)", 7);
      along(pts, 2.9, function (x, y, dir, n) {
        g.save();
        g.translate(x, y);
        g.rotate(dir);
        for (var j = -1; j <= 1; j++) {
          g.fillStyle = painted ? (jitter(n * 3 + j, 1) > 0 ? "#b9b0a4" : "#948b80") : color;
          g.fillRect(-1.1 + (j ? 0 : 1.2), j * 2.7 - 1.1, 2.2, 2.2);
        }
        g.restore();
      });
    } else if (kind === "cart") {
      if (painted) earth(g, pts);
      [-1.5, 1.5].forEach(function (d) { line(g, aside(pts, d), painted ? "rgba(104,72,38,0.6)" : color, painted ? 0.9 : 1.4, [14, 2]); });
    } else if (kind === "trail") { // il sentierino: terra battuta al centro, sassolini sui due bordi
      line(g, pts, painted ? "rgba(122,88,52,0.9)" : color, painted ? 4.2 : 1.2);
      if (painted) line(g, pts, "rgba(176,138,90,0.9)", 2.2);
      along(pts, 3.8, function (x, y, dir, n) {
        [-3, 3].forEach(function (side, j) {
          var d = side + jitter(n, j) * 0.9, px = x - Math.sin(dir) * d + jitter(n, j + 7), py = y + Math.cos(dir) * d;
          g.beginPath();
          g.arc(px, py, 0.95 + jitter(n, j + 3) * 0.6, 0, Math.PI * 2);
          g.fillStyle = painted ? (jitter(n, j + 5) > 0 ? "#c9c0b0" : "#8d8272") : color;
          g.fill();
        });
      });
    } else {
      if (painted) earth(g, pts);
      else line(g, pts, color, 2.4, [7, 7]);
    }
    g.restore();
  };
})(window.TFS_MAP);
