/* Impaginatore Manga: geometria delle vignette e disegno della tavola (a schermo e per l'immagine scaricata).
   La tavola misura 1000 x 1414 unità (2000 di larghezza se è doppia). */
(function () {
  var W = 1000, H = 1414, M = 50;
  var GX = 16, GY = 16; // lo spazio bianco tra vignette affiancate (GX) e tra vignette una sopra l'altra (GY)
  function gaps(x, y) { GX = x; GY = y; }
  function width(pg) { return pg && pg.wide ? W * 2 : W; }

  function rect(x, y, w, h) { return { pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] }; }

  // Impaginazioni già pronte (quelle della schermata di base). Con il verso giapponese si specchiano.
  var NAMES = ["one", "two", "three", "four", "five", "six", "koma4", "strip", "opening", "climax", "action", "slant",
    "center", "side", "stagger", "inset"];

  // righe: [altezza relativa, numero di vignette]
  function rows(list, x, w) {
    var total = list.reduce(function (s, r) { return s + r[0]; }, 0);
    var free = H - M * 2 - GY * (list.length - 1), y = M, out = [];
    list.forEach(function (r) {
      var rh = Math.round(free * r[0] / total), cw = Math.round((w - GX * (r[1] - 1)) / r[1]);
      for (var i = 0; i < r[1]; i++) out.push(rect(x + i * (cw + GX), y, cw, rh));
      y += rh + GY;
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
      out = [rect(M, M, lw, H - M * 2)].concat(rows([[1, 1], [1, 1], [1, 1]], M + lw + GX, w - lw - GX));
    } else if (name === "stagger") { // due colonne con le altezze sfalsate
      var cw = (w - GX) / 2, tall = 804, low = H - M * 2 - GY - tall, x2 = M + cw + GX;
      out = [rect(M, M, cw, tall), rect(x2, M, cw, low), rect(M, M + tall + GY, cw, low), rect(x2, M + low + GY, cw, tall)];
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
  // le forme di base, iscritte nel riquadro trascinato
  function basic(kind, x, y, w, h) {
    var sides = { pentagon: 5, hexagon: 6, ellipse: 32 }[kind];
    if (kind === "rect") return rect(x, y, w, h).pts;
    if (kind === "triangle") return [[x + w / 2, y], [x + w, y + h], [x, y + h]];
    if (kind === "diamond") return [[x + w / 2, y], [x + w, y + h / 2], [x + w / 2, y + h], [x, y + h / 2]];
    if (kind === "parallelogram") return [[x + w * 0.25, y], [x + w, y], [x + w * 0.75, y + h], [x, y + h]];
    if (kind === "burst") { sides = 16; }
    if (kind === "trapezoid") return [[x + w * 0.2, y], [x + w * 0.8, y], [x + w, y + h], [x, y + h]];
    var turn = kind === "hexagon" ? 0 : -Math.PI / 2, raw = [];
    for (var i = 0; i < sides; i++) {
      var far = kind === "burst" && i % 2 ? 0.68 : 1; // l'esplosione: punte e rientranze alternate
      raw.push([Math.cos(turn + i * 2 * Math.PI / sides) * far, Math.sin(turn + i * 2 * Math.PI / sides) * far]);
    }
    var r = bounds(raw);
    return raw.map(function (p) { return [Math.round(x + (p[0] - r.x) / r.w * w), Math.round(y + (p[1] - r.y) / r.h * h)]; });
  }
  function shape(trace, limit) {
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
    pts = pts.map(function (p) { return [Math.max(0, Math.min(limit || W, p[0])), Math.max(0, Math.min(H, p[1]))]; });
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
    var gap = Math.abs(nx) * GX + Math.abs(ny) * GY;
    function half(sign) {
      var out = [];
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i], q = pts[(i + 1) % pts.length];
        var dp = sign * ((p[0] - a[0]) * nx + (p[1] - a[1]) * ny) - gap / 2;
        var dq = sign * ((q[0] - a[0]) * nx + (q[1] - a[1]) * ny) - gap / 2;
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

  // quanto un punto sta dentro il poligono: la distanza dal lato più vicino (negativa se è fuori)
  function depth(pts, x, y) {
    var inside = false, near = Infinity;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var a = pts[j], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1];
      if ((b[1] > y) !== (a[1] > y) && x < a[0] + (y - a[1]) / dy * dx) inside = !inside;
      var t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      near = Math.min(near, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t));
    }
    return inside ? near : -near;
  }
  // il centro "vero" di una forma qualsiasi, per il "+": il baricentro, se è ben dentro; altrimenti il punto più lontano dai lati
  // "sopra" sono le vignette disegnate dopo: quello che coprono non conta, il "+" va nella parte che si vede
  function center(pts, over) {
    var area = 0, cx = 0, cy = 0, r = bounds(pts);
    var hide = (over || []).filter(function (o) {
      var q = bounds(o);
      return q.x < r.x + r.w && q.x + q.w > r.x && q.y < r.y + r.h && q.y + q.h > r.y;
    });
    function room(x, y) { return hide.reduce(function (d, o) { return Math.min(d, -depth(o, x, y)); }, depth(pts, x, y)); }
    pts.forEach(function (p, i) {
      var q = pts[(i + 1) % pts.length], k = p[0] * q[1] - q[0] * p[1];
      area += k; cx += (p[0] + q[0]) * k; cy += (p[1] + q[1]) * k;
    });
    cx = area ? cx / area / 3 : r.x + r.w / 2;
    cy = area ? cy / area / 3 : r.y + r.h / 2;
    var best = { x: cx, y: cy, d: room(cx, cy) }, mid = best.d, score = mid;
    function look(x0, y0, x1, y1) {
      for (var i = 0; i <= 20; i++) for (var j = 0; j <= 20; j++) {
        var x = x0 + (x1 - x0) * i / 20, y = y0 + (y1 - y0) * j / 20, d = room(x, y);
        var s = d - Math.hypot(x - cx, y - cy) * 0.02; // a parità di spazio, il più vicino al baricentro
        if (s > score) { score = s; best = { x: x, y: y, d: d }; }
      }
    }
    look(r.x, r.y, r.x + r.w, r.y + r.h);
    look(best.x - r.w / 20, best.y - r.h / 20, best.x + r.w / 20, best.y + r.h / 20);
    return mid > 0 && mid >= best.d * 0.85 ? { x: cx, y: cy, d: mid } : best;
  }

  // ---------- disegni a mano (su un foglio a parte, così la gomma cancella solo i disegni) ----------
  // "blue" è la matita blu dei progetti salvati con la prima versione
  var BRUSHES = ["pencil", "pen", "ink", "brush", "marker", "tone", "white", "erase", "blue"];
  var layer = document.createElement("canvas");

  function tonePattern(l, color) { // il retino: puntini regolari del colore scelto
    var c = document.createElement("canvas");
    c.width = c.height = 12;
    var x = c.getContext("2d");
    x.fillStyle = color;
    [[3, 3], [9, 9]].forEach(function (d) { x.beginPath(); x.arc(d[0], d[1], 2.2, 0, 7); x.fill(); });
    return l.createPattern(c, "repeat");
  }

  function strokes(g, list) {
    layer.width = g.canvas.width;
    layer.height = g.canvas.height;
    var l = layer.getContext("2d");
    l.setTransform(g.getTransform());
    l.lineCap = l.lineJoin = "round";
    list.forEach(function (s) {
      var color = s.k || (s.c === "blue" ? "#4a86d8" : s.c === "pencil" ? "#55555c" : "#000000");
      if (s.c === "white") color = "#ffffff";
      l.globalCompositeOperation = s.c === "erase" ? "destination-out" : "source-over";
      l.globalAlpha = s.c === "marker" ? 0.45 : 1;
      l.strokeStyle = l.fillStyle = s.c === "erase" ? "#000000" : s.c === "tone" ? tonePattern(l, color) : color;
      var p = s.p, i;
      if (p.length === 1) {
        l.beginPath();
        l.arc(p[0][0], p[0][1], s.w * p[0][2] / 2, 0, 7);
        l.fill();
      } else if (s.c === "marker" || s.c === "tone" || s.c === "pen" || s.c === "white") {
        // spessore fisso: un tratto solo, così la trasparenza non si somma nei punti di giunzione
        l.lineWidth = s.w;
        l.beginPath();
        p.forEach(function (q, n) { if (n) l.lineTo(q[0], q[1]); else l.moveTo(q[0], q[1]); });
        l.stroke();
      } else {
        for (i = 1; i < p.length; i++) { // lo spessore segue la pressione del pennino; il pennello si assottiglia alle estremità
          var k = s.c === "brush" ? p[i][2] * p[i][2] * Math.min(1, Math.min(i, p.length - i) / 8 + 0.15) : p[i][2];
          l.lineWidth = Math.max(0.5, s.w * k);
          l.beginPath();
          l.moveTo(p[i - 1][0], p[i - 1][1]);
          l.lineTo(p[i][0], p[i][1]);
          l.stroke();
        }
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

  var BALLOONS = ["speech", "whisper", "shout", "wave", "thought", "radio", "square", "double", "box", "dark", "sfx", "impact"];
  var TAILED = ["speech", "whisper", "shout", "wave", "thought", "radio", "square", "double"];

  function ellipse(cx, cy, rx, ry) { var s = new Path2D(); s.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); return s; }
  function poly(pts) {
    var s = new Path2D();
    pts.forEach(function (p, i) { if (i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); });
    s.closePath();
    return s;
  }
  function star(cx, cy, rx, ry, spikes, inner, outer) {
    var pts = [];
    for (var i = 0; i < spikes * 2; i++) {
      var a = i / (spikes * 2) * Math.PI * 2, k = i % 2 ? inner : outer;
      pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
    }
    return poly(pts);
  }
  // unisce più forme con un solo contorno: prima tutti i bordi spessi il doppio, poi tutti i riempimenti
  function union(g, parts) {
    g.lineWidth = 8;
    parts.forEach(function (s) { g.stroke(s); });
    parts.forEach(function (s) { g.fill(s); });
  }

  function balloonShape(g, b) {
    var cx = b.x, cy = b.y, rx = b.w / 2, ry = b.h / 2, type = b.type, i, a, k;
    if (type === "box" || type === "dark") {
      if (type === "dark") g.fillStyle = "#000";
      g.fillRect(cx - rx, cy - ry, b.w, b.h);
      g.strokeRect(cx - rx, cy - ry, b.w, b.h);
      return;
    }
    if (type === "impact") {
      var burst = star(cx, cy, rx, ry, 16, 0.95, 1.4);
      g.fill(burst);
      g.stroke(burst);
      return;
    }
    if (TAILED.indexOf(type) < 0) return; // l'onomatopea è solo testo
    var tx = b.tail[0], ty = b.tail[1], ang = Math.atan2((ty - cy) / ry, (tx - cx) / rx);
    var shape = new Path2D();
    if (type === "speech" || type === "whisper") {
      shape.ellipse(cx, cy, rx, ry, 0, ang + 0.22, ang - 0.22 + Math.PI * 2);
      shape.lineTo(tx, ty);
      shape.closePath();
      if (type === "whisper") g.setLineDash([14, 10]);
    } else if (type === "wave") { // contorno tremolante: paura, voce rotta
      var pts = [];
      for (i = 0; i <= 160; i++) {
        a = ang + 0.22 + i / 160 * (Math.PI * 2 - 0.44);
        k = 1 + 0.05 * Math.sin(i / 160 * Math.PI * 2 * 18);
        pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
      }
      pts.push([tx, ty]);
      shape = poly(pts);
    } else if (type === "square" || type === "double" || type === "radio") {
      var len = Math.hypot(tx - cx, ty - cy) || 1, nx = -(ty - cy) / len * 28, ny = (tx - cx) / len * 28;
      var tail = poly([[cx + nx, cy + ny], [tx, ty], [cx - nx, cy - ny]]);
      if (type === "double") {
        union(g, [tail, ellipse(cx - rx * 0.18, cy - ry * 0.25, rx * 0.82, ry * 0.75), ellipse(cx + rx * 0.18, cy + ry * 0.25, rx * 0.82, ry * 0.75)]);
        return;
      }
      if (type === "square") {
        var round = new Path2D(), x0 = cx - rx, y0 = cy - ry, x1 = cx + rx, y1 = cy + ry, c = Math.min(30, rx / 2, ry / 2);
        round.moveTo(x0 + c, y0);
        round.arcTo(x1, y0, x1, y1, c);
        round.arcTo(x1, y1, x0, y1, c);
        round.arcTo(x0, y1, x0, y0, c);
        round.arcTo(x0, y0, x1, y0, c);
        round.closePath();
        union(g, [tail, round]);
        return;
      }
      // voce da telefono o radio: riquadro smussato e coda a fulmine
      var mx = (cx + tx) / 2, my = (cy + ty) / 2;
      var bolt = poly([[cx + nx, cy + ny], [mx + nx * 0.9, my + ny * 0.9], [mx + nx * 0.2, my + ny * 0.2], [tx, ty], [mx - nx * 0.9, my - ny * 0.9], [mx - nx * 0.2, my - ny * 0.2], [cx - nx, cy - ny]]);
      var cut = Math.min(rx, ry) * 0.45;
      union(g, [bolt, poly([[cx - rx + cut, cy - ry], [cx + rx - cut, cy - ry], [cx + rx, cy - ry + cut], [cx + rx, cy + ry - cut], [cx + rx - cut, cy + ry], [cx - rx + cut, cy + ry], [cx - rx, cy + ry - cut], [cx - rx, cy - ry + cut]])]);
      return;
    } else if (type === "shout") {
      var d = Math.hypot(tx - cx, ty - cy) || 1, sx = -(ty - cy) / d * 30, sy = (tx - cx) / d * 30;
      union(g, [poly([[cx + sx, cy + sy], [tx, ty], [cx - sx, cy - sy]]), star(cx, cy, rx, ry, 14, 0.94, 1.25)]);
      return;
    } else { // pensiero: nuvola
      var n = 14;
      for (i = 0; i <= n; i++) {
        a = i / n * Math.PI * 2;
        var x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry, m = a - Math.PI / n;
        if (!i) shape.moveTo(x, y);
        else shape.quadraticCurveTo(cx + Math.cos(m) * rx * 1.28, cy + Math.sin(m) * ry * 1.28, x, y);
      }
      shape.closePath();
    }
    g.fill(shape);
    g.stroke(shape);
    g.setLineDash([]);
    if (type === "thought") {
      [[0.3, 14], [0.65, 10], [0.95, 6]].forEach(function (d) {
        var ex = cx + Math.cos(ang) * rx * 1.15, ey = cy + Math.sin(ang) * ry * 1.15;
        g.beginPath();
        g.arc(ex + (tx - ex) * d[0], ey + (ty - ey) * d[0], d[1], 0, 7);
        g.fill();
        g.stroke();
      });
    }
  }

  // le coordinate di un punto della tavola viste da un balloon ruotato
  function unturn(b, p) {
    if (!b.r) return p;
    var a = -b.r * Math.PI / 180, c = Math.cos(a), n = Math.sin(a), dx = p[0] - b.x, dy = p[1] - b.y;
    return [b.x + dx * c - dy * n, b.y + dx * n + dy * c];
  }
  function turned(g, b) {
    if (!b.r) return;
    g.translate(b.x, b.y);
    g.rotate(b.r * Math.PI / 180);
    g.translate(-b.x, -b.y);
  }
  // la sagoma, con le eventuali codette in più (ognuna è la stessa sagoma ridisegnata fusa)
  function outline(g, b, pass) {
    g.save();
    turned(g, b);
    g.lineWidth = 4;
    g.strokeStyle = "#000";
    g.fillStyle = "#fff";
    g.lineJoin = "round";
    var tails = b.tail ? [b.tail].concat(b.tails || []) : [null];
    var fused = tails.length > 1 || b.join, passes = fused ? (pass ? [pass] : [1, 2]) : [0];
    passes.forEach(function (n) {
      tails.forEach(function (tail) {
        var copy = tail ? Object.assign({}, b, { tail: unturn(b, tail) }) : b;
        g.save();
        // fusione: prima tutti i contorni spessi il doppio, poi tutti i riempimenti che coprono le linee interne
        if (n === 1) { g.lineWidth = 8; g.fillStyle = "rgba(0,0,0,0)"; }
        if (n === 2) g.strokeStyle = "rgba(0,0,0,0)";
        balloonShape(g, copy);
        g.restore();
      });
    });
    g.restore();
  }
  function lettering(g, b) {
    g.save();
    turned(g, b);
    g.lineJoin = "round";
    var sfx = b.type === "sfx" || b.type === "impact", box = b.type === "box" || b.type === "dark";
    var dark = b.type === "dark", edge = b.out !== undefined ? b.out : b.type === "sfx" ? 7 : 0;
    g.font = window.TFS_MANGA_FONTS.font(b);
    g.textAlign = "center";
    g.textBaseline = "middle";
    function paint(line, x, y) {
      if (edge) {
        g.lineWidth = b.size * edge / 50;
        g.strokeStyle = dark ? "#000" : "#fff";
        g.strokeText(line, x, y);
      }
      g.fillStyle = dark ? "#fff" : "#000";
      g.fillText(line, x, y);
    }
    var lh = b.lh || 1.15;
    if (b.vert) window.TFS_MANGA_PRO.vertical(g, b, lh, paint);
    else {
      var lines = wrap(g, b.text, b.w * (box || sfx ? 0.92 : 0.78));
      lines.forEach(function (line, n) { paint(line, b.x, b.y + (n - (lines.length - 1) / 2) * b.size * lh); });
    }
    g.restore();
  }
  function balloons(g, list) {
    // i balloon "fusi" fanno un corpo solo: contorni di tutti, poi riempimenti di tutti, poi i testi
    var joined = list.filter(function (b) { return b.join; });
    [1, 2].forEach(function (pass) { joined.forEach(function (b) { outline(g, b, pass); }); });
    joined.forEach(function (b) { lettering(g, b); });
    list.forEach(function (b) {
      if (b.join) return;
      outline(g, b);
      lettering(g, b);
    });
  }

  // o: { images: {id: Image}, bw: spessore dei bordi, layers: {strato: 1 nascosto, 2 bloccato} }.
  // Ogni vignetta copre quelle sotto; i disegni stanno sopra, i balloon sopra a tutto.
  function page(g, pg, o) {
    var P = window.TFS_MANGA_PRO, wide = width(pg), hide = o.layers || {}, border = o.bw === undefined ? 5 : o.bw;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, wide, H);
    g.lineJoin = "miter";
    g.strokeStyle = "#000";
    var out = [];
    function photo(p, im) {
      g.save();
      g.translate(p.img.x, p.img.y);
      if (p.img.r) g.rotate(p.img.r * Math.PI / 180);
      g.scale(p.img.flip ? -p.img.s : p.img.s, p.img.s);
      var src = p.img.mode ? P.photo(im, p.img.id, p.img.mode, p.img.s) : im;
      g.drawImage(src, -im.naturalWidth / 2, -im.naturalHeight / 2);
      g.restore();
    }
    pg.panels.forEach(function (p) {
      var im = hide.img !== 1 && p.img && o.images[p.img.id], pts = P.bleed(p, wide), r = bounds(pts);
      path(g, pts);
      g.fillStyle = "#fff";
      g.fill();
      var ready = im && im.complete && im.naturalWidth;
      g.save();
      g.clip();
      if (ready) photo(p, im);
      if (hide.tone !== 1) {
        if (p.tone) P.tone(g, p.tone, r);
        if (p.fx) P.effect(g, p.fx, r);
      }
      g.restore();
      if (ready && p.img.out) out.push([p, im]);
      if (!p.nb && border) {
        path(g, pts);
        g.lineWidth = border;
        g.strokeStyle = "#000";
        g.stroke();
      }
    });
    out.forEach(function (q) { photo(q[0], q[1]); }); // fuori dalla vignetta: l'immagine passa sopra i bordi
    if (hide.ink !== 1) strokes(g, pg.strokes);
    if (hide.text !== 1) balloons(g, pg.balloons);
  }

  window.TFS_MANGA = { W: W, H: H, gaps: gaps, width: width, unturn: unturn, NAMES: NAMES, template: template, basic: basic, shape: shape, split: split, path: path, bounds: bounds, center: center, page: page, BRUSHES: BRUSHES, BALLOONS: BALLOONS, TAILED: TAILED, wrap: wrap };
})();
