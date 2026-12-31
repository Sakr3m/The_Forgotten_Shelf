/* Il disegno delle mappe: forme delle nuvolette, testo, punti di aggancio, linee e insiemi.
   Qui non c'è nulla dell'interfaccia: editor.js tiene i dati e i comandi, questo file li misura e li disegna
   (a video, nell'immagine da scaricare e nella miniatura). */

window.TFS_CM_DRAW = (function () {
  "use strict";
  var FONT = '"EB Garamond", Georgia, serif';
  var BG = "#000000", INK = "#ffffff"; // la lavagna è sempre nera; il disegno ha il colore di Personalizzazione
  var SHAPES = ["circle", "pill", "square", "rect", "triangle", "diamond", "pentagon", "hexagon", "heptagon", "octagon", "decagon", "dodecagon"];
  var SIDES = { pentagon: 5, hexagon: 6, heptagon: 7, octagon: 8, decagon: 10, dodecagon: 12 };
  var REGULAR = { circle: 1, square: 1, pentagon: 1, hexagon: 1, heptagon: 1, octagon: 1, decagon: 1, dodecagon: 1 };
  // misure di partenza di una nuvoletta disegnata con un clic
  var DEFAULT = { circle: [120, 120], pill: [180, 64], square: [110, 110], rect: [180, 80], triangle: [160, 130], diamond: [180, 110] };
  // quanta parte della forma è buona per il testo (larghezza, altezza) e di quanto il testo scende
  var TEXT = { circle: [0.78, 0.7, 0], pill: [0.82, 0.86, 0], square: [0.86, 0.86, 0], rect: [0.9, 0.86, 0], triangle: [0.55, 0.45, 0.17],
    diamond: [0.6, 0.55, 0], pentagon: [0.7, 0.66, 0.05], hexagon: [0.74, 0.76, 0], heptagon: [0.74, 0.72, 0.02], octagon: [0.8, 0.78, 0],
    decagon: [0.8, 0.76, 0], dodecagon: [0.8, 0.76, 0] };
  var FS = { s: 16, m: 21, l: 28, xl: 40 }; // le misure di prima, per le mappe già salvate
  // la grandezza del testo è in pixel
  function textSize(v) { v = FS[v] || +v; return v >= 10 ? Math.min(250, Math.round(v)) : FS.m; }
  var PORTS = 16;
  var DASHES = [[], [12, 9], [0.1, 8], [13, 8, 0.1, 8]]; // continua, tratteggiata, puntinata, tratto e punto

  var measure = document.createElement("canvas").getContext("2d");
  function font(n, fs) { return window.TFS_CM_FONTS.font(n.f, n.b, n.i, fs); } // il carattere scelto per quella nuvoletta (senza scelta: EB Garamond)

  function wrap(text, max) {
    var lines = [];
    text.split("\n").forEach(function (part) {
      var line = "";
      part.split(/(\s+)/).forEach(function (word) {
        if (measure.measureText(line + word).width <= max) { line += word; return; }
        if (line.trim()) lines.push(line.trim());
        line = "";
        // parole più lunghe della riga (o lingue senza spazi): si spezzano a caratteri
        Array.from(word.trim()).forEach(function (ch) {
          if (line && measure.measureText(line + ch).width > max) { lines.push(line); line = ""; }
          line += ch;
        });
      });
      lines.push(line.trim());
    });
    return lines;
  }

  // ---------- misure ----------
  var cache = new WeakMap();
  function box(n, placeholder) {
    var text = n.text || placeholder || "";
    var key = [text, n.w, n.h, n.shape, n.b, n.i, n.f, n.s, n.auto, fontsVersion].join("\u0001");
    var hit = cache.get(n);
    if (hit && hit.key === key) return hit;
    var fs = textSize(n.s), f = TEXT[n.shape] || TEXT.rect, lh = fs * 1.2;
    measure.font = font(n, fs);
    var base = DEFAULT[n.shape] || [130, 130], w = n.w || base[0], h = n.h || base[1];
    var lines, tw = 0;
    if (n.auto) {
      // la nuvoletta segue il testo (esempi, nuvolette messe con un clic)
      lines = wrap(text, Math.max(220, fs * 10));
      lines.forEach(function (l) { tw = Math.max(tw, measure.measureText(l).width); });
      var needW = (tw + 20) / f[0], needH = (lines.length * lh + 10) / f[1];
      w = Math.max(n.w || 100, needW);
      h = Math.max(n.h || 50, needH);
    } else {
      lines = wrap(text, Math.max(fs, w * f[0] - 8));
      h = Math.max(h, (lines.length * lh + 6) / f[1]);
    }
    if (REGULAR[n.shape]) w = h = Math.max(w, h);
    var out = { key: key, w: w, h: h, lines: lines, fs: fs, lh: lh, dy: f[2] * h, fx: f[0] };
    cache.set(n, out);
    return out;
  }
  var fontsVersion = 0;
  function fontsChanged() { fontsVersion++; }

  // contorno della forma, attorno al centro (0, 0)
  function outline(shape, w, h) {
    var pts = [], i, a, n;
    if (shape === "circle") {
      for (i = 0; i < 72; i++) { a = i / 72 * Math.PI * 2; pts.push([Math.cos(a) * w / 2, Math.sin(a) * h / 2]); }
    } else if (shape === "pill") {
      var r = Math.min(w, h) / 2, cx = w / 2 - r, cy = h / 2 - r;
      [[cx, -cy, -90], [cx, cy, 0], [-cx, cy, 90], [-cx, -cy, 180]].forEach(function (c) {
        for (var j = 0; j <= 12; j++) { var t = (c[2] + j * 7.5) * Math.PI / 180; pts.push([c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r]); }
      });
    } else if (shape === "triangle") {
      pts = [[0, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
    } else if (shape === "diamond") {
      pts = [[0, -h / 2], [w / 2, 0], [0, h / 2], [-w / 2, 0]];
    } else if (SIDES[shape]) {
      n = SIDES[shape];
      var start = n % 2 ? -Math.PI / 2 : n === 6 ? 0 : Math.PI / n, x1 = 9, x2 = -9, y1 = 9, y2 = -9;
      for (i = 0; i < n; i++) {
        a = start + i / n * Math.PI * 2;
        var p = [Math.cos(a), Math.sin(a)];
        x1 = Math.min(x1, p[0]); x2 = Math.max(x2, p[0]); y1 = Math.min(y1, p[1]); y2 = Math.max(y2, p[1]);
        pts.push(p);
      }
      pts = pts.map(function (p) { return [((p[0] - x1) / (x2 - x1) - 0.5) * w, ((p[1] - y1) / (y2 - y1) - 0.5) * h]; });
    } else {
      pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
    }
    return pts;
  }

  // punto del contorno colpito dal raggio che parte dal centro
  function hitOutline(pts, dx, dy) {
    var best = null;
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length], ex = b[0] - a[0], ey = b[1] - a[1], den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue;
      var t = (a[0] * ey - a[1] * ex) / den, u = (a[0] * dy - a[1] * dx) / den;
      if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6 && (best === null || t < best)) best = t;
    }
    return best === null ? { x: 0, y: 0 } : { x: dx * best, y: dy * best };
  }

  function inside(pts, x, y) {
    var hit = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var a = pts[i], b = pts[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit;
    }
    return hit;
  }

  // una "cosa" a cui si attaccano le linee: nuvoletta o insieme chiuso -> {x, y, w, h, shape}
  function portOf(t, k) {
    var a = k / PORTS * Math.PI * 2, dx = Math.cos(a) * t.w / 2, dy = Math.sin(a) * t.h / 2;
    var p = hitOutline(outline(t.shape, t.w, t.h), dx, dy);
    return { x: t.x + p.x, y: t.y + p.y, nx: Math.cos(a), ny: Math.sin(a) };
  }
  function ports(t) { var out = []; for (var k = 0; k < PORTS; k++) out.push(portOf(t, k)); return out; }
  function autoPort(t, x, y) {
    var dx = x - t.x, dy = y - t.y;
    if (!dx && !dy) dx = 1;
    var p = hitOutline(outline(t.shape, t.w, t.h), dx, dy), horiz = Math.abs(dx) / t.w > Math.abs(dy) / t.h;
    return { x: t.x + p.x, y: t.y + p.y, nx: horiz ? Math.sign(dx) : 0, ny: horiz ? 0 : Math.sign(dy) };
  }

  // ---------- insiemi ----------
  // Calcola che cosa si vede: nuvolette, riquadri degli insiemi aperti e blocchi di quelli chiusi.
  function scene(doc, placeholder) {
    var groups = {}, nodes = {}, out = { targets: {}, frames: [], closed: [], nodes: [], rep: {}, groups: groups };
    (doc.groups || []).forEach(function (g) { groups[g.id] = { g: g, nodes: [], kids: [] }; });
    (doc.groups || []).forEach(function (g) { if (g.p && groups[g.p]) groups[g.p].kids.push(g.id); });
    doc.nodes.forEach(function (n) {
      var b = box(n, placeholder && placeholder(n));
      nodes[n.id] = { id: n.id, n: n, x: n.x, y: n.y, w: b.w, h: b.h, shape: n.shape, b: b };
      if (n.g && groups[n.g]) groups[n.g].nodes.push(n.id);
    });
    // l'insieme chiuso più esterno nasconde tutto quello che contiene
    function closedOver(gid) {
      var found = 0, seen = 0;
      while (gid && groups[gid] && seen++ < 100) { if (groups[gid].g.closed) found = gid; gid = groups[gid].g.p; }
      return found;
    }
    function extent(gid, depth) {
      var o = groups[gid], x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9;
      function add(a, b, c, d) { x1 = Math.min(x1, a); y1 = Math.min(y1, b); x2 = Math.max(x2, c); y2 = Math.max(y2, d); }
      o.nodes.forEach(function (id) { var t = nodes[id]; add(t.x - t.w / 2, t.y - t.h / 2, t.x + t.w / 2, t.y + t.h / 2); });
      if (depth < 50) o.kids.forEach(function (k) { // chi contiene un altro insieme gli lascia anche il posto per il nome
        var e = extent(k, depth + 1), q = groups[k].g;
        if (e) add(e.x1, e.y1 - (q.name && (q.pos || "top") === "top" ? 30 : 0), e.x2, e.y2 + (q.name && q.pos === "bottom" ? 30 : 0));
      });
      if (x1 > x2) return null;
      return o.ext = { x1: x1 - 24, y1: y1 - 24, x2: x2 + 24, y2: y2 + 24 };
    }
    Object.keys(groups).forEach(function (id) { extent(+id, 0); });
    Object.keys(groups).forEach(function (key) {
      var o = groups[key], id = +key, e = o.ext;
      if (!e) return;
      var by = closedOver(id);
      if (by && by !== id) return; // dentro un insieme chiuso: non si vede
      var depth = 0, p = o.g.p;
      while (p && groups[p] && depth < 50) { depth++; p = groups[p].g.p; }
      if (by === id) {
        measure.font = "700 21px " + FONT;
        var w = Math.max(170, measure.measureText(o.g.name || "").width + 70);
        out.closed.push({ id: id, g: o.g, x: (e.x1 + e.x2) / 2, y: (e.y1 + e.y2) / 2, w: w, h: 72, shape: "rect", depth: depth });
      } else out.frames.push({ id: id, g: o.g, x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2, depth: depth });
    });
    out.frames.sort(function (a, b) { return a.depth - b.depth; });
    var blocks = {};
    out.closed.forEach(function (c) { blocks[c.id] = c; });
    doc.nodes.forEach(function (n) {
      var by = closedOver(n.g);
      if (by && blocks[by]) { out.targets[n.id] = blocks[by]; out.rep[n.id] = "g" + by; }
      else { out.targets[n.id] = nodes[n.id]; out.rep[n.id] = "n" + n.id; out.nodes.push(nodes[n.id]); }
    });
    return out;
  }

  // ---------- linee ----------
  function bezier(p0, c1, c2, p1) {
    var pts = [];
    for (var i = 0; i <= 40; i++) {
      var t = i / 40, u = 1 - t;
      pts.push([u * u * u * p0.x + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1.x,
        u * u * u * p0.y + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1.y]);
    }
    return pts;
  }
  function path(a, b, route) {
    if (route === 2) { // a squadra
      var n0 = Math.abs(a.nx) >= Math.abs(a.ny), n1 = Math.abs(b.nx) >= Math.abs(b.ny);
      var s = [a.x + (n0 ? Math.sign(a.nx) * 22 : 0), a.y + (n0 ? 0 : Math.sign(a.ny) * 22)];
      var e = [b.x + (n1 ? Math.sign(b.nx) * 22 : 0), b.y + (n1 ? 0 : Math.sign(b.ny) * 22)];
      var mid;
      if (n0 && n1) { var mx = (s[0] + e[0]) / 2; mid = [[mx, s[1]], [mx, e[1]]]; }
      else if (!n0 && !n1) { var my = (s[1] + e[1]) / 2; mid = [[s[0], my], [e[0], my]]; }
      else mid = n0 ? [[e[0], s[1]]] : [[s[0], e[1]]];
      return [[a.x, a.y], s].concat(mid, [e, [b.x, b.y]]).filter(function (p, i, all) { return !i || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 0.5; });
    }
    if (route === 0) {
      // quanto "tira" la curva da ogni capo: la metà della strada che c'è davanti a quel punto
      var dist = Math.hypot(b.x - a.x, b.y - a.y);
      var reach = function (p, q) { var ahead = (q.x - p.x) * p.nx + (q.y - p.y) * p.ny; return Math.max(20, Math.min(160, ahead > 30 ? ahead * 0.5 : dist * 0.45)); };
      var da = reach(a, b), db = reach(b, a);
      return bezier(a, [a.x + a.nx * da, a.y + a.ny * da], [b.x + b.nx * db, b.y + b.ny * db], b);
    }
    return [[a.x, a.y], [b.x, b.y]];
  }
  // estremi e percorso di una linea (null se sta tutta dentro un insieme chiuso)
  // il risultato resta nella scena: si rifà solo quando la mappa cambia (editor: dirty)
  function edgeGeo(sc, e) {
    var known = sc.geo || (sc.geo = new Map());
    var geo = known.get(e);
    if (geo === undefined) known.set(e, geo = measureEdge(sc, e));
    return geo;
  }
  function measureEdge(sc, e) {
    var A = sc.targets[e.a], B = sc.targets[e.b];
    if (!A || !B || sc.rep[e.a] === sc.rep[e.b]) return null;
    var p = e.ap >= 0 && sc.rep[e.a].charAt(0) === "n" ? portOf(A, e.ap) : null;
    var q = e.bp >= 0 && sc.rep[e.b].charAt(0) === "n" ? portOf(B, e.bp) : null;
    if (!p) p = autoPort(A, q ? q.x : B.x, q ? q.y : B.y);
    if (!q) q = autoPort(B, p.x, p.y);
    return { a: p, b: q, pts: path(p, q, e.route) };
  }
  function length(pts) { var l = 0; for (var i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return l; }
  function at(pts, d) {
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d <= l && l) return { x: a[0] + (b[0] - a[0]) * d / l, y: a[1] + (b[1] - a[1]) * d / l, i: i };
      d -= l;
    }
    var z = pts[pts.length - 1];
    return { x: z[0], y: z[1], i: pts.length - 1 };
  }
  function cut(pts, from, to) {
    var total = length(pts);
    if (total <= from + to) return pts;
    var a = at(pts, from), b = at(pts, total - to);
    return [[a.x, a.y]].concat(pts.slice(a.i, b.i), [[b.x, b.y]]);
  }
  // copia parallela del percorso, spostata di d
  function offset(pts, d) {
    return pts.map(function (p, i) {
      var a = pts[i - 1], b = pts[i + 1];
      function normal(u, v) { var l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [-(v[1] - u[1]) / l, (v[0] - u[0]) / l]; }
      var n1 = a ? normal(a, p) : normal(p, b), n2 = b ? normal(p, b) : n1;
      var mx = n1[0] + n2[0], my = n1[1] + n2[1], k = 1 + n1[0] * n2[0] + n1[1] * n2[1];
      if (k < 0.3) return [p[0] + n1[0] * d, p[1] + n1[1] * d];
      return [p[0] + mx / k * d, p[1] + my / k * d];
    });
  }
  function trace(c, pts) {
    c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
  }
  function stroke(c, pts, style, extra) {
    var count = style.n || 1, offs = count === 3 ? [-6, 0, 6] : count === 2 ? [-3.5, 3.5] : [0];
    var head = 13 + (count - 1) * 4, atEnd = style.arrow >= 1, atStart = style.arrow === 2;
    var body = cut(pts, atStart ? head * 0.8 : 0, atEnd ? head * 0.8 : 0);
    c.strokeStyle = c.fillStyle = INK;
    c.lineWidth = (style.dash === 2 ? 3.2 : style.t && count === 1 ? 3.5 : 2) + (extra || 0);
    c.lineCap = style.dash === 2 || style.dash === 3 ? "round" : "butt";
    c.setLineDash(DASHES[style.dash || 0]);
    offs.forEach(function (d) { trace(c, d ? offset(body, d) : body); c.stroke(); });
    c.setLineDash([]);
    function arrow(tip, from) {
      var a = Math.atan2(tip[1] - from.y, tip[0] - from.x);
      c.beginPath();
      c.moveTo(tip[0], tip[1]);
      c.lineTo(tip[0] - head * Math.cos(a - 0.45), tip[1] - head * Math.sin(a - 0.45));
      c.lineTo(tip[0] - head * Math.cos(a + 0.45), tip[1] - head * Math.sin(a + 0.45));
      c.closePath();
      c.fill();
    }
    var total = length(pts);
    if (atEnd) arrow(pts[pts.length - 1], at(pts, Math.max(0, total - head)));
    if (atStart) arrow(pts[0], at(pts, Math.min(total, head)));
  }

  // ---------- nuvolette ----------
  function shapePath(c, t) {
    c.beginPath();
    if (t.shape === "rect" || t.shape === "square") {
      var x = t.x - t.w / 2, y = t.y - t.h / 2, r = 9;
      c.moveTo(x + r, y);
      c.arcTo(x + t.w, y, x + t.w, y + t.h, r);
      c.arcTo(x + t.w, y + t.h, x, y + t.h, r);
      c.arcTo(x, y + t.h, x, y, r);
      c.arcTo(x, y, x + t.w, y, r);
    } else {
      outline(t.shape, t.w, t.h).forEach(function (p, i) { if (i) c.lineTo(t.x + p[0], t.y + p[1]); else c.moveTo(t.x + p[0], t.y + p[1]); });
    }
    c.closePath();
  }
  function node(c, t, hidden, faint) {
    var n = t.n, b = t.b;
    shapePath(c, t);
    c.fillStyle = BG;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = n.main ? 4 : 2.5;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.stroke();
    if (hidden) return; // si sta scrivendo: il testo lo mostra il riquadro
    c.fillStyle = INK;
    c.globalAlpha = faint ? 0.4 : 1;
    c.font = font(n, b.fs);
    c.textAlign = "center";
    c.textBaseline = "middle";
    b.lines.forEach(function (line, i) { c.fillText(line, t.x, t.y + b.dy + (i - (b.lines.length - 1) / 2) * b.lh); });
    c.globalAlpha = 1;
  }

  // ---------- nomi degli insiemi ----------
  function namePlace(f) {
    var pos = f.g.pos || "top", cx = (f.x1 + f.x2) / 2, cy = (f.y1 + f.y2) / 2;
    if (pos === "bottom") return { x: cx, y: f.y2 + 18, align: "center" };
    if (pos === "left") return { x: f.x1 - 12, y: cy, align: "right" };
    if (pos === "right") return { x: f.x2 + 12, y: cy, align: "left" };
    if (pos === "inside") return { x: f.x1 + 14, y: f.y1 + 16, align: "left" };
    return { x: cx, y: f.y1 - 18, align: "center" };
  }
  function toggleAt(f) { return { x: f.x2, y: f.y1 }; } // il bottoncino chiudi/apri nell'angolo

  return {
    setInk: function (color) { INK = color; this.INK = color; },
    FONT: FONT, BG: BG, INK: INK, SHAPES: SHAPES, REGULAR: REGULAR, DEFAULT: DEFAULT, textSize: textSize, PORTS: PORTS,
    box: box, font: font, fontsChanged: fontsChanged, outline: outline, inside: inside, portOf: portOf, ports: ports,
    scene: scene, edgeGeo: edgeGeo, stroke: stroke, trace: trace, at: at, length: length,
    shapePath: shapePath, node: node, namePlace: namePlace, toggleAt: toggleAt
  };
})();
