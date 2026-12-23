/* Impaginazione manga: geometria delle vignette e disegno della tavola (a schermo e per l'immagine scaricata).
   La tavola misura sempre 1000 x 1414 unità. */
(function () {
  var W = 1000, H = 1414, M = 50, GAP = 16;

  function rect(x, y, w, h) { return { pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] }; }

  // Impaginazioni già pronte (quelle della schermata di base). Con il verso giapponese si specchiano.
  var NAMES = ["one", "two", "three", "four", "five", "six", "koma4", "strip", "opening", "climax", "action", "slant",
    "center", "side", "stagger", "inset"];

  // righe: [altezza relativa, numero di vignette]
  function rows(list, x, w) {
    var total = list.reduce(function (s, r) { return s + r[0]; }, 0);
    var free = H - M * 2 - GAP * (list.length - 1), y = M, out = [];
    list.forEach(function (r) {
      var rh = Math.round(free * r[0] / total), cw = Math.round((w - GAP * (r[1] - 1)) / r[1]);
      for (var i = 0; i < r[1]; i++) out.push(rect(x + i * (cw + GAP), y, cw, rh));
      y += rh + GAP;
    });
    return out;
  }

  function template(name, rtl) {
    var w = W - M * 2, out;
    var all = rect(M, M, w, H - M * 2).pts;
    function polys(list) { return list.map(function (p) { return { pts: p }; }); }
    if (name === "koma4") out = rows([[1, 1], [1, 1], [1, 1], [1, 1]], 220, 560); // le quattro strisce classiche giapponesi
    else if (name === "strip") out = rows([[1, 3]], M, w);
    else if (name === "opening") out = rows([[1.7, 1], [1, 2]], M, w);
    else if (name === "climax") out = rows([[1, 3], [2.2, 1]], M, w);
    else if (name === "action") {
      var a = split(all, [0, 560], [W, 360]);
      var b = split(a[1], [0, 900], [W, 1010]);
      var d = split(b[1], [560, 0], [500, H]);
      out = polys([a[0], b[0], d[0], d[1]]);
    } else if (name === "slant") {
      var s1 = split(all, [0, 380], [W, 520]);
      var s2 = split(s1[1], [0, 980], [W, 840]);
      var s3 = split(s2[0], [430, 0], [580, H]);
      out = polys([s1[0], s3[0], s3[1], s2[1]]);
    } else if (name === "center") out = rows([[1, 1], [2.2, 1], [1, 1]], M, w);
    else if (name === "side") { // una vignetta alta di fianco a tre
      var lw = 405;
      out = [rect(M, M, lw, H - M * 2)].concat(rows([[1, 1], [1, 1], [1, 1]], M + lw + GAP, w - lw - GAP));
    } else if (name === "stagger") { // due colonne con le altezze sfalsate
      var cw = (w - GAP) / 2, tall = 804, low = H - M * 2 - GAP - tall, x2 = M + cw + GAP;
      out = [rect(M, M, cw, tall), rect(x2, M, cw, low), rect(M, M + tall + GAP, cw, low), rect(x2, M + low + GAP, cw, tall)];
    } else if (name === "inset") { // tavola intera con un riquadro inserito sopra
      out = [rect(M, M, w, H - M * 2), rect(W - M - 430, H - M - 490, 400, 460)];
    } else {
      var R = { one: [[1, 1]], two: [[1, 1], [1, 1]], three: [[1, 1], [1, 1], [1, 1]], four: [[1, 2], [1, 2]],
        five: [[1, 1], [1, 2], [1.2, 2]], six: [[1, 2], [1, 2], [1, 2]] };
      out = rows(R[name] || R.four, M, w);
    }
    if (rtl) out.forEach(function (p) { p.pts = p.pts.map(function (q) { return [W - q[0], q[1]]; }).reverse(); });
    return out;
  }

  // ---------- la vignetta disegnata a mano diventa un riquadro dai lati dritti ----------
  function away(p, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    return len ? Math.abs(dy * (p[0] - a[0]) - dx * (p[1] - a[1])) / len : Math.hypot(p[0] - a[0], p[1] - a[1]);
  }
  function simplify(list) { // tiene solo i punti in cui il tratto cambia davvero direzione
    var far = 0, at = 0, a = list[0], b = list[list.length - 1];
    for (var i = 1; i < list.length - 1; i++) {
      var d = away(list[i], a, b);
      if (d > far) { far = d; at = i; }
    }
    if (far <= 24) return [a, b];
    return simplify(list.slice(0, at + 1)).slice(0, -1).concat(simplify(list.slice(at)));
  }
  function shape(trace) {
    if (trace.length < 3) return null;
    var turn = 0, best = 0;
    trace.forEach(function (p, i) {
      var d = Math.hypot(p[0] - trace[0][0], p[1] - trace[0][1]);
      if (d > best) { best = d; turn = i; }
    });
    var pts = simplify(trace.slice(0, turn + 1)).concat(simplify(trace.slice(turn).concat([trace[0]])).slice(1, -1));
    // via i punti quasi allineati o troppo vicini (per esempio dove il tratto si richiude)
    for (var i = 0; pts.length > 3 && i < pts.length; i++) {
      var p = pts[(i + pts.length - 1) % pts.length], q = pts[i], n = pts[(i + 1) % pts.length];
      if (away(q, p, n) < 30 || Math.hypot(q[0] - n[0], q[1] - n[1]) < 45) { pts.splice(i, 1); i = -1; }
    }
    pts = pts.map(function (p) { return [Math.max(0, Math.min(W, p[0])), Math.max(0, Math.min(H, p[1]))]; });
    // i lati quasi orizzontali o verticali si raddrizzano, quelli inclinati restano inclinati
    pts.forEach(function (p, i) {
      var q = pts[(i + 1) % pts.length], dx = Math.abs(q[0] - p[0]), dy = Math.abs(q[1] - p[1]);
      if (dy < dx * 0.09) p[1] = q[1] = Math.round((p[1] + q[1]) / 2);
      else if (dx < dy * 0.09) p[0] = q[0] = Math.round((p[0] + q[0]) / 2);
    });
    var area = 0, r = bounds(pts);
    pts.forEach(function (p, i) { var q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; });
    return pts.length >= 3 && r.w >= 60 && r.h >= 60 && Math.abs(area) / 2 >= 4000 ? pts : null;
  }

  // Taglia un poligono convesso con la retta a-b: restituisce le due parti, separate dal margine bianco
  function split(pts, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    var nx = -dy / len, ny = dx / len;
    if (ny < 0 || (ny === 0 && nx < 0)) { nx = -nx; ny = -ny; } // la prima parte è sempre quella sopra (o a sinistra)
    function half(sign) {
      var out = [];
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i], q = pts[(i + 1) % pts.length];
        var dp = sign * ((p[0] - a[0]) * nx + (p[1] - a[1]) * ny) - GAP / 2;
        var dq = sign * ((q[0] - a[0]) * nx + (q[1] - a[1]) * ny) - GAP / 2;
        if (dp >= 0) out.push(p);
        if ((dp >= 0) !== (dq >= 0)) {
          var k = dp / (dp - dq);
          out.push([Math.round(p[0] + (q[0] - p[0]) * k), Math.round(p[1] + (q[1] - p[1]) * k)]);
        }
      }
      return out;
    }
    return [half(-1), half(1)];
  }

  function path(g, pts) {
    g.beginPath();
    pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
    g.closePath();
  }

  function bounds(pts) {
    var x = pts.map(function (p) { return p[0]; }), y = pts.map(function (p) { return p[1]; });
    var x0 = Math.min.apply(null, x), y0 = Math.min.apply(null, y);
    return { x: x0, y: y0, w: Math.max.apply(null, x) - x0, h: Math.max.apply(null, y) - y0 };
  }

  // ---------- disegni a mano (su un foglio a parte, così la gomma cancella solo i disegni) ----------
  var COLORS = { pencil: "#55555c", blue: "#4a86d8", ink: "#000" };
  var layer = document.createElement("canvas");

  function strokes(g, list, keep) {
    var cw = g.canvas.width, ch = g.canvas.height;
    layer.width = cw;
    layer.height = ch;
    var l = layer.getContext("2d");
    l.setTransform(g.getTransform());
    l.lineCap = l.lineJoin = "round";
    list.forEach(function (s) {
      if (s.c !== "erase" && !keep(s.c)) return;
      l.globalCompositeOperation = s.c === "erase" ? "destination-out" : "source-over";
      l.strokeStyle = l.fillStyle = COLORS[s.c] || "#000";
      var p = s.p;
      if (p.length === 1) {
        l.beginPath();
        l.arc(p[0][0], p[0][1], s.w * p[0][2] / 2, 0, 7);
        l.fill();
      }
      for (var i = 1; i < p.length; i++) { // lo spessore segue la pressione del pennino
        l.lineWidth = s.w * p[i][2];
        l.beginPath();
        l.moveTo(p[i - 1][0], p[i - 1][1]);
        l.lineTo(p[i][0], p[i][1]);
        l.stroke();
      }
    });
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(layer, 0, 0);
    g.restore();
  }

  // ---------- balloon ----------
  function wrap(g, text, max) {
    var lines = [];
    text.split("\n").forEach(function (par) {
      var line = "";
      // le parole restano intere; ideogrammi (senza spazi) si possono spezzare tra un carattere e l'altro
      (par.match(/[\u3040-\u30ff\u3400-\u9fff]|[^\s\u3040-\u30ff\u3400-\u9fff]+|\s+/g) || []).forEach(function (word) {
        if (line.trim() && g.measureText(line + word).width > max) {
          lines.push(line.trim());
          line = word.trim();
        } else line += word;
      });
      lines.push(line.trim());
    });
    return lines;
  }

  function balloon(g, b) {
    var cx = b.x, cy = b.y, rx = b.w / 2, ry = b.h / 2, i, a;
    g.lineWidth = 4;
    g.strokeStyle = "#000";
    g.fillStyle = "#fff";
    g.lineJoin = "round";
    if (b.type === "speech" || b.type === "thought" || b.type === "shout") {
      var tx = b.tail[0], ty = b.tail[1], ang = Math.atan2((ty - cy) / ry, (tx - cx) / rx);
      var shape = new Path2D();
      if (b.type === "speech") {
        shape.ellipse(cx, cy, rx, ry, 0, ang + 0.22, ang - 0.22 + Math.PI * 2);
        shape.lineTo(tx, ty);
        shape.closePath();
      } else {
        var n = b.type === "shout" ? 28 : 14;
        for (i = 0; i <= n; i++) {
          a = i / n * Math.PI * 2;
          var k = b.type === "shout" ? (i % 2 ? 0.94 : 1.25) : 1;
          var x = cx + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k;
          if (!i) shape.moveTo(x, y);
          else if (b.type === "shout") shape.lineTo(x, y);
          else {
            var m = a - Math.PI / n;
            shape.quadraticCurveTo(cx + Math.cos(m) * rx * 1.28, cy + Math.sin(m) * ry * 1.28, x, y);
          }
        }
        shape.closePath();
      }
      g.fill(shape);
      g.stroke(shape);
      if (b.type === "thought") {
        [[0.3, 14], [0.65, 10], [0.95, 6]].forEach(function (d) {
          var ex = cx + Math.cos(ang) * rx * 1.15, ey = cy + Math.sin(ang) * ry * 1.15;
          g.beginPath();
          g.arc(ex + (tx - ex) * d[0], ey + (ty - ey) * d[0], d[1], 0, 7);
          g.fill();
          g.stroke();
        });
      }
    } else if (b.type === "box") {
      g.fillRect(cx - rx, cy - ry, b.w, b.h);
      g.strokeRect(cx - rx, cy - ry, b.w, b.h);
    }
    var sfx = b.type === "sfx";
    g.font = (sfx ? "900 italic " : "700 ") + b.size + "px " + (sfx ? "Impact, \"Arial Black\", sans-serif" : "\"Comic Sans MS\", \"Trebuchet MS\", sans-serif");
    g.textAlign = "center";
    g.textBaseline = "middle";
    var lines = wrap(g, b.text, b.w * (b.type === "box" || sfx ? 0.92 : 0.78));
    var lh = b.size * 1.15;
    lines.forEach(function (line, n) {
      var y = cy + (n - (lines.length - 1) / 2) * lh;
      if (sfx) {
        g.lineWidth = b.size / 7;
        g.strokeStyle = "#fff";
        g.strokeText(line, cx, y);
      }
      g.fillStyle = "#000";
      g.fillText(line, cx, y);
    });
  }

  // o: { images: {id: Image} }. Ogni vignetta copre quelle sotto; i disegni stanno sopra, i balloon sopra a tutto.
  function page(g, pg, o) {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, W, H);
    g.lineWidth = 5;
    g.lineJoin = "miter";
    g.strokeStyle = "#000";
    pg.panels.forEach(function (p) {
      var im = p.img && o.images[p.img.id];
      path(g, p.pts);
      g.fillStyle = "#fff";
      g.fill();
      if (im && im.complete && im.naturalWidth) {
        g.save();
        g.clip();
        g.translate(p.img.x, p.img.y);
        g.scale(p.img.flip ? -p.img.s : p.img.s, p.img.s);
        g.drawImage(im, -im.naturalWidth / 2, -im.naturalHeight / 2);
        g.restore();
        path(g, p.pts);
      }
      g.stroke();
    });
    strokes(g, pg.strokes, function () { return true; });
    pg.balloons.forEach(function (b) { balloon(g, b); });
  }

  window.TFS_MANGA = { W: W, H: H, NAMES: NAMES, template: template, shape: shape, split: split, path: path, bounds: bounds, page: page, COLORS: COLORS };
})();
