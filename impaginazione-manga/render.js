/* Impaginazione manga: geometria delle vignette e disegno della tavola (a schermo e per l'immagine scaricata).
   La tavola misura sempre 1000 x 1414 unità. */
(function () {
  var W = 1000, H = 1414, M = 50, GAP = 16;

  function rect(x, y, w, h) { return { pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] }; }

  // Modelli: righe con altezza relativa e numero di vignette (nell'ordine di lettura occidentale)
  var ROWS = {
    one: [[1, 1]], two: [[1, 1], [1, 1]], three: [[1, 1], [1, 1], [1, 1]], four: [[1, 2], [1, 2]],
    five: [[1, 1], [1, 2], [1.2, 2]], six: [[1, 2], [1, 2], [1, 2]]
  };

  function template(name, rtl) {
    var w = W - M * 2, h = H - M * 2, out = [];
    if (name === "strip") {
      var c = (w - GAP * 2) / 3;
      for (var i = 0; i < 3; i++) out.push(rect(M + i * (c + GAP), M, c, h));
    } else if (name === "action") {
      var all = rect(M, M, w, h).pts;
      var a = split(all, [0, 560], [W, 360]);
      var b = split(a[1], [0, 900], [W, 1010]);
      var d = split(b[1], [560, 0], [500, H]);
      out = [a[0], b[0], d[1], d[0]].map(function (p) { return { pts: p }; });
      if (rtl) out.forEach(function (p) { p.pts = p.pts.map(function (q) { return [W - q[0], q[1]]; }); });
      return out;
    } else {
      var rows = ROWS[name], total = rows.reduce(function (s, r) { return s + r[0]; }, 0);
      var free = h - GAP * (rows.length - 1), y = M;
      rows.forEach(function (r) {
        var rh = free * r[0] / total, cw = (w - GAP * (r[1] - 1)) / r[1];
        for (var i = 0; i < r[1]; i++) out.push(rect(M + i * (cw + GAP), y, cw, rh));
        y += rh + GAP;
      });
      return out;
    }
    if (rtl) out.reverse();
    return out;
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

  // o: { mode: "storyboard"|"manga", images: {id: Image}, under: bool }
  function page(g, pg, o) {
    var sketch = o.mode === "storyboard";
    g.fillStyle = "#fff";
    g.fillRect(0, 0, W, H);
    pg.panels.forEach(function (p) {
      var im = p.img && o.images[p.img.id];
      if (!im || !im.complete || !im.naturalWidth) return;
      g.save();
      path(g, p.pts);
      g.clip();
      if (sketch) g.globalAlpha = 0.25; // nello storyboard le immagini restano in trasparenza, come riferimento
      g.translate(p.img.x, p.img.y);
      g.scale(p.img.flip ? -p.img.s : p.img.s, p.img.s);
      g.drawImage(im, -im.naturalWidth / 2, -im.naturalHeight / 2);
      g.restore();
    });
    strokes(g, pg.strokes, function (c) { return sketch || c === "ink"; });
    g.lineWidth = 5;
    g.lineJoin = "miter";
    g.strokeStyle = "#000";
    pg.panels.forEach(function (p) { path(g, p.pts); g.stroke(); });
    if (!sketch && o.under) {
      g.save();
      g.globalAlpha = 0.4;
      strokes(g, pg.strokes, function (c) { return c !== "ink"; });
      g.restore();
    }
    pg.balloons.forEach(function (b) { balloon(g, b); });
  }

  window.TFS_MANGA = { W: W, H: H, template: template, split: split, path: path, bounds: bounds, page: page, COLORS: COLORS };
})();
