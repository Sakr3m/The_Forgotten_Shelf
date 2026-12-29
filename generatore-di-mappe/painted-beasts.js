/* Generatore di mappe: luoghi speciali, mostri e barche della tipologia "A colori". Stessa mano del resto della mappa
   (painted-stamps.js): colori di terra, luce da nord ovest, sagome un po' irregolari, inchiostro sottile e piede che si
   fonde con il terreno. Va caricato dopo painted-stamps.js, che gli passa gli attrezzi (M.kit) e l'elenco dei disegni (M.DRAW). */

window.TFS_MAP = window.TFS_MAP || {};

(function (M) {
  var K = M.kit, path = K.path, fill = K.fill, stroke = K.stroke, jag = K.jag, oval = K.oval;
  var INK = "rgba(48,30,16,0.85)";
  var TAU = Math.PI * 2;

  // curva morbida che passa per i punti (Catmull-Rom)
  function curve(pts, steps) {
    var out = [], n = steps || 8;
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i - 1] || pts[i], b = pts[i], c = pts[i + 1], d = pts[i + 2] || c;
      for (var s = 0; s < n; s++) {
        var t = s / n, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map(function (k) {
          return 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3);
        }));
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  // un corpo che segue una linea (collo, coda, tentacolo, verme): larghezze date lungo il percorso
  function tube(spine, widths) {
    var line = curve(spine, 10), left = [], right = [], side = [];
    for (var i = 0; i < line.length; i++) {
      var a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
      var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      var f = i / (line.length - 1) * (widths.length - 1), j = Math.min(widths.length - 2, Math.floor(f));
      var w = (widths[j] + (widths[j + 1] - widths[j]) * (f - j)) / 2;
      var nx = -dy / len, ny = dx / len;
      side.push([nx, ny, w]);
      left.push([line[i][0] + nx * w, line[i][1] + ny * w]);
      right.push([line[i][0] - nx * w, line[i][1] - ny * w]);
    }
    return { line: line, side: side, left: left, right: right, shape: left.concat(right.slice().reverse()) };
  }
  // il punto del corpo a una certa frazione del percorso, spostato di k mezze larghezze dal centro
  function at(t, f, k) {
    var i = Math.round(f * (t.line.length - 1)), s = t.side[i], p = t.line[i];
    return [p[0] + s[0] * s[2] * k, p[1] + s[1] * s[2] * k];
  }

  function bounds(pts) {
    var b = [1e9, 1e9, -1e9, -1e9];
    pts.forEach(function (p) {
      b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]);
      b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]);
    });
    return b;
  }
  // campitura sfumata dalla luce (in alto a sinistra) all'ombra
  function wash(g, pts, tone) {
    var b = bounds(pts), grad = g.createLinearGradient(b[0], b[1], b[0] + (b[2] - b[0]) * 0.75, b[3]);
    grad.addColorStop(0, tone[0]);
    grad.addColorStop(0.45, tone[1]);
    grad.addColorStop(1, tone[2]);
    fill(g, pts, grad);
  }
  // la grana del pennello: tocchi chiari in alto e scuri in basso, solo dentro la sagoma
  function grain(g, pts, r, n, light, dark, size) {
    var b = bounds(pts);
    g.save();
    path(g, pts);
    g.closePath();
    g.clip();
    for (var i = 0; i < n; i++) {
      var x = b[0] + r() * (b[2] - b[0]), y = b[1] + r() * (b[3] - b[1]);
      var high = (x - b[0]) / (b[2] - b[0] + 1) * 0.4 + (y - b[1]) / (b[3] - b[1] + 1) * 0.6;
      var s = (size || 1.6) * (0.5 + r());
      stroke(g, [[x - s, y + s * 0.3], [x, y - s * 0.4], [x + s, y + s * 0.2]], r() > high ? light : dark, 0.55);
    }
    g.restore();
  }
  function ink(g, pts, width, color) {
    path(g, pts);
    g.closePath();
    g.strokeStyle = color || INK;
    g.lineWidth = width || 0.75;
    g.stroke();
  }
  // forma completa: campitura, grana e contorno
  function body(g, pts, tone, r, n, size) {
    wash(g, pts, tone);
    if (n) grain(g, pts, r, n, "rgba(255,238,205,0.34)", "rgba(35,18,8,0.34)", size);
    ink(g, pts);
  }
  // ombra morbida a terra, senza bordo netto
  function soft(g, x, y, rx, ry, a, rgb) {
    g.save();
    g.translate(x, y);
    g.scale(1, ry / rx);
    var grad = g.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx);
    var c = "rgba(" + (rgb || "30,20,8") + ",";
    grad.addColorStop(0, c + a + ")");
    grad.addColorStop(0.65, c + a * 0.65 + ")");
    grad.addColorStop(1, c + "0)");
    oval(g, 0, 0, rx, rx, grad);
    g.restore();
  }
  // sassolini sparsi attorno al piede
  function pebbles(g, r, n, rx, ry, color, y) {
    for (var i = 0; i < n; i++) {
      var a = r() * TAU, d = 0.7 + r() * 0.4, x = Math.cos(a) * rx * d, yy = (y || 0) + Math.sin(a) * ry * d, s = 0.7 + r() * 1.5;
      oval(g, x + 0.7, yy + 0.5, s, s * 0.6, "rgba(40,24,10,0.35)");
      oval(g, x, yy, s, s * 0.65, color);
    }
  }
  function tufts(g, r, n, rx, ry, color, y) {
    for (var i = 0; i < n; i++) {
      var x = (r() - 0.5) * rx * 2, yy = (y || 0) + (r() - 0.5) * ry * 2;
      stroke(g, [[x - 1.6, yy - 2.6], [x, yy], [x + 0.4, yy - 3.4]], color, 0.6);
      stroke(g, [[x, yy], [x + 2, yy - 2.2]], color, 0.6);
    }
  }
  // un masso squadrato e scheggiato
  function boulder(g, r, x, y, w, h, tone) {
    var pts = jag(r, [x - w / 2, y], [x - w * 0.38, y - h], 2, 1.6)
      .concat(jag(r, [x - w * 0.38, y - h], [x + w * 0.36, y - h * 0.92], 2, 1.6).slice(1), jag(r, [x + w * 0.36, y - h * 0.92], [x + w / 2, y], 2, 1.6).slice(1));
    wash(g, pts, tone || ["#e2d2ac", "#b29a74", "#6a543a"]);
    ink(g, pts, 0.6);
  }

  // ---------- mare ----------
  // l'acqua smossa: un'ombra scura sotto la creatura e creste di spuma irregolari attorno
  function deep(g, rx, y) {
    soft(g, 0, y + 1, rx * 1.15, rx * 0.34, 0.42, "6,24,34");
  }
  function foam(g, r, x, y, w) {
    var pts = jag(r, [x - w, y], [x + w, y + (r() - 0.5) * 1.5], 3, 3.2);
    stroke(g, pts, "rgba(228,242,236,0.85)", 1.1);
    stroke(g, pts.map(function (p) { return [p[0] + 1.5, p[1] + 2]; }), "rgba(190,224,220,0.4)", 0.7);
    for (var i = 0; i < 7; i++) oval(g, x + (r() - 0.5) * w * 2.3, y + (r() - 0.35) * 4, 0.5 + r() * 0.9, 0.4 + r() * 0.5, "rgba(236,248,242,0.8)");
  }
  function spines(g, t, k, from, to, n, h, color) {
    for (var i = 0; i < n; i++) {
      var f = from + (to - from) * i / (n - 1), a = at(t, f, k), b = at(t, Math.min(1, f + 0.05), k), c = at(t, f, k * (1 + h));
      var tri = [a, [c[0] - 1.5, c[1]], b];
      fill(g, tri, color);
      ink(g, tri, 0.55);
    }
  }

  // il volume di un corpo tondo: il fianco rivolto a nord ovest prende luce, l'altro va in ombra
  function volume(g, t) {
    var lit = [], dark = [];
    for (var i = 0; i < t.line.length; i++) {
      var side = t.side[i][0] * -0.5 + t.side[i][1] * -0.85 > 0 ? 1 : -1;
      var f = Math.round(i / (t.line.length - 1) * 1000) / 1000;
      lit.push(at(t, f, side * 0.45));
      dark.push(at(t, f, -side * 0.72));
    }
    var w = 0;
    t.side.forEach(function (p) { w = Math.max(w, p[2] * 2); });
    g.save();
    path(g, t.shape);
    g.closePath();
    g.clip();
    [1, 0.66, 0.36].forEach(function (k) {
      stroke(g, dark, "rgba(18,8,10,0.2)", w * 0.75 * k);
      stroke(g, lit, "rgba(255,236,196,0.11)", w * 0.55 * k);
    });
    stroke(g, lit.slice(3, -3), "rgba(255,244,214,0.3)", w * 0.07);
    g.restore();
  }
  // squame embricate: file fitte, ognuna con il bordo scuro e un filo di luce
  function armor(g, t, size) {
    var len = 0, i;
    for (i = 1; i < t.line.length; i++) len += Math.hypot(t.line[i][0] - t.line[i - 1][0], t.line[i][1] - t.line[i - 1][1]);
    var rows = Math.round(len / (size * 1.35));
    g.save();
    path(g, t.shape);
    g.closePath();
    g.clip();
    for (var row = 1; row < rows; row++) {
      var f = row / rows, a = at(t, f, 0), b = at(t, Math.min(1, f + 0.03), 0), dir = Math.atan2(a[1] - b[1], a[0] - b[0]);
      var half = t.side[Math.round(f * (t.line.length - 1))][2], n = Math.max(1, Math.floor(half * 2 / (size * 1.7)));
      for (var j = 0; j < n; j++) {
        var p = at(t, f, -0.82 + 1.64 * (j + 0.5 + (row % 2 ? 0.25 : -0.25)) / n);
        g.beginPath();
        g.arc(p[0], p[1], size, dir - 1.25, dir + 1.25);
        g.strokeStyle = "rgba(20,8,6,0.5)";
        g.lineWidth = 0.45;
        g.stroke();
        g.beginPath();
        g.arc(p[0], p[1], size * 0.62, dir - 1, dir + 1);
        g.strokeStyle = "rgba(255,226,180,0.28)";
        g.lineWidth = 0.4;
        g.stroke();
      }
    }
    g.restore();
  }
  // un artiglio ricurvo, scuro alla base e chiaro in punta
  function claw(g, x, y, len) {
    var pts = curve([[x - 0.9, y - 0.6], [x + len * 0.55, y - 0.5], [x + len * 0.85, y + len * 0.75], [x + len * 0.3, y + len * 0.2], [x - 0.9, y + 0.8]], 4);
    wash(g, pts, ["#f0e4c0", "#c4ad7a", "#5e4a2e"]);
    ink(g, pts, 0.4);
  }

  var SEA = ["#93ac86", "#4f7563", "#1c332e"];
  function serpentine(g, r) {
    deep(g, 32, 2);
    function coil(x, w, h, thick) {
      var t = tube([[x - w, 6], [x - w * 0.7, -h * 0.7], [x, -h], [x + w * 0.7, -h * 0.7], [x + w, 6]], [thick, thick, thick * 0.95, thick, thick]);
      g.save();
      g.beginPath();
      g.rect(-60, -70, 120, 72);
      g.clip();
      spines(g, t, 1, 0.3, 0.7, 4, 0.9, "#b59a58");
      body(g, t.shape, SEA, r, 40, 1.2);
      volume(g, t);
      armor(g, t, 1.2);
      stroke(g, t.right.slice(8, -8), "rgba(214,206,150,0.6)", 1.6);
      g.restore();
      foam(g, r, x - w * 0.8, 2, 5);
      foam(g, r, x + w * 0.8, 2.5, 5);
    }
    coil(29, 7, 8, 4);
    coil(10, 9, 13, 6);
    var neck = tube([[-13, 7], [-20, -5], [-21, -17], [-15, -28], [-7, -28]], [10, 9, 7.5, 6, 6]);
    g.save();
    g.beginPath();
    g.rect(-60, -70, 120, 73);
    g.clip();
    spines(g, neck, 1, 0.15, 0.85, 7, 0.95, "#b59a58");
    body(g, neck.shape, SEA, r, 45, 1.2);
    volume(g, neck);
    armor(g, neck, 1.3);
    stroke(g, neck.right.slice(4, -6), "rgba(214,206,150,0.65)", 1.8);
    g.restore();
    var jaw = [[-9, -27], [-2, -25], [5, -23], [3, -21], [-4, -22], [-10, -24]];
    body(g, jaw, SEA, r, 6, 0.8);
    var head = [[-13, -30], [-9, -35], [-3, -34], [3, -31], [9, -29], [8, -27], [1, -27], [-7, -26], [-12, -26]];
    body(g, head, SEA, r, 18, 0.9);
    [[-1, -27], [2, -27], [5, -27.5]].forEach(function (p) { fill(g, [[p[0], p[1]], [p[0] + 0.8, p[1] + 2.6], [p[0] + 1.8, p[1]]], "#e8e0c4"); });
    [[[-11, -32], [-18, -39], [-9, -35]], [[-7, -34], [-11, -42], [-4, -35]]].forEach(function (h) { fill(g, h, "#c9b272"); ink(g, h, 0.55); });
    oval(g, -5, -31, 1.5, 1.1, "#e8c95a");
    oval(g, -4.8, -31, 0.4, 1, "#1c1008");
    stroke(g, curve([[4, -24], [9, -23], [11, -20], [14, -20]]), "#9c3b2c", 0.8);
    foam(g, r, -14, 3, 11);
  }

  function kraken(g, r) {
    var skin = ["#b07a6a", "#7c4650", "#341b28"];
    deep(g, 34, 1);
    function arm(spine, thick, under) {
      var t = tube(spine, [thick, thick * 0.75, thick * 0.45, 0.8]);
      body(g, t.shape, skin, r, 22, 1);
      volume(g, t);
      for (var f = 0.18; f < 0.92; f += 0.09) {
        var p = at(t, f, under * 0.55), s = 1.5 * (1 - f * 0.65);
        oval(g, p[0], p[1], s, s * 0.85, "#d7b2a0");
        oval(g, p[0], p[1], s * 0.4, s * 0.35, "#5d3038");
      }
    }
    arm([[-7, -9], [-20, -10], [-27, -22], [-22, -31], [-17, -28]], 7, -1);
    arm([[7, -9], [19, -12], [27, -24], [25, -33], [20, -31]], 7, 1);
    var mantle = curve([[-10, 0], [-12, -12], [-9, -24], [-2, -32], [3, -33], [9, -24], [11, -12], [9, 0]], 6);
    body(g, mantle, skin, r, 90, 1.3);
    volume(g, tube([[0, 3], [-1, -12], [1, -24], [1, -31]], [24, 24, 18, 6]));
    for (var w = 0; w < 7; w++) stroke(g, curve([[-8 + w * 2.6, -3], [-9 + w * 3 + r() * 2, -15], [-3 + w * 1.1, -28 + r() * 3]]), "rgba(40,12,26,0.3)", 0.5);
    for (w = 0; w < 26; w++) { var wx = -8 + r() * 16, wy = -30 + r() * 18, ws = 0.35 + r() * 0.6; oval(g, wx + 0.3, wy + 0.3, ws, ws * 0.8, "rgba(30,8,20,0.6)"); oval(g, wx, wy, ws * 0.8, ws * 0.6, "rgba(226,176,160,0.6)"); }
    for (var i = 0; i < 9; i++) oval(g, -6 + r() * 12, -29 + r() * 13, 0.8 + r() * 1.3, 0.6 + r(), "rgba(52,20,32,0.5)");
    stroke(g, curve([[-6, -26], [-3, -30], [1, -31]]), "rgba(255,226,208,0.55)", 1.6);
    [-5, 5].forEach(function (x) {
      oval(g, x, -9, 4.4, 3.5, "rgba(30,8,20,0.45)");
      oval(g, x, -9, 3.4, 2.6, "#2e141f");
      oval(g, x, -9, 2.3, 1.8, "#d9b354");
      oval(g, x, -9, 0.6, 1.6, "#1c0c10");
      var q = x < 0 ? 1 : -1;
      var lid = curve([[x - 4.6 * q, -13.5], [x, -12.6], [x + 4 * q, -8.6], [x + 0.5 * q, -10.4], [x - 4 * q, -11]], 5);
      wash(g, lid, ["#8e525a", "#5c2f3c", "#341b28"]);
      ink(g, lid, 0.5);
    });
    arm([[-7, -1], [-14, 8], [-24, 5], [-32, -4], [-29, -9]], 6.5, 1);
    arm([[7, -1], [15, 8], [25, 6], [33, -3], [30, -8]], 6.5, -1);
    foam(g, r, -19, 6, 8);
    foam(g, r, 19, 7, 8);
    foam(g, r, 0, 2, 10);
  }

  function whale(g, r) {
    var skin = ["#8aa0ad", "#44607a", "#1a2c42"];
    deep(g, 34, 2);
    var tail = tube([[9, 0], [18, -4], [23, -11], [24, -17]], [11, 7, 4, 3]);
    body(g, tail.shape, skin, r, 14, 1);
    var fluke = curve([[24, -16], [19, -18], [13, -24], [21, -23], [25, -20], [29, -26], [37, -27], [32, -20], [26, -16], [24, -16]], 5);
    body(g, fluke, skin, r, 10, 0.9);
    var back = curve([[-32, 2], [-31, -9], [-24, -17], [-12, -20], [1, -17], [10, -10], [17, -3], [20, 3]], 6)
      .concat(jag(r, [20, 3], [-32, 2], 2, 2).slice(1, -1));
    body(g, back, skin, r, 110, 1.4);
    g.save();
    path(g, back);
    g.closePath();
    g.clip();
    volume(g, tube([[-33, -3], [-20, -10], [-4, -10], [12, -3], [21, 2]], [16, 22, 19, 12, 6]));
    g.restore();
    var belly = curve([[-31, -2], [-22, -6], [-10, -5], [0, -2], [8, 1]], 6).concat([[10, 3], [-31, 3]]);
    wash(g, belly, ["#d9dccb", "#a8b4ae", "#6f8288"]);
    for (var k = 0; k < 4; k++) stroke(g, curve([[-29, -0.5 + k], [-20, -3 + k * 1.6], [-9, -2 + k * 1.4], [-1, k * 0.8]]), "rgba(34,58,74,0.55)", 0.6);
    stroke(g, curve([[-31, -4], [-24, -6.5], [-15, -6], [-9, -8]]), INK, 1);
    oval(g, -13, -10.5, 2, 1.5, "#dfe2d2");
    oval(g, -13, -10.5, 1.1, 1.1, "#141c26");
    for (var i = 0; i < 14; i++) { // cirripedi
      var x = -26 + r() * 30, y = -16 + r() * 5;
      oval(g, x, y, 0.5 + r() * 0.8, 0.4 + r() * 0.6, "rgba(208,204,178,0.85)");
    }
    var fin = [[-5, -4], [1, 4], [9, 5], [3, -3]];
    body(g, fin, skin, r, 6, 0.8);
    [[[-16, -20], [-18, -29], [-24, -32], [-27, -28]], [[-16, -20], [-14, -30], [-9, -34], [-4, -31]], [[-16, -20], [-16, -31], [-15, -37]]].forEach(function (s) {
      stroke(g, curve(s), "rgba(222,240,240,0.75)", 1.3);
    });
    for (i = 0; i < 16; i++) oval(g, -16 + (r() - 0.5) * 22, -32 + (r() - 0.5) * 12, 0.5 + r(), 0.5 + r(), "rgba(234,246,244,0.75)");
    foam(g, r, -22, 3, 13);
    foam(g, r, 9, 4, 13);
  }
  function serpent(g, v, snow, kind) {
    var r = M.rng(v + 71);
    if (kind === "kraken") return kraken(g, r);
    if (kind === "whale") return whale(g, r);
    serpentine(g, r);
  }

  // ---------- draghi e verme ----------
  // un'ala di pipistrello: ossa dalla spalla alle punte e membrana smerlata tra una punta e l'altra
  function wing(g, r, root, wrist, tips, tail, tone) {
    var pts = curve([root, [(root[0] + wrist[0]) / 2, (root[1] + wrist[1]) / 2 - 3], wrist], 6);
    var prev = wrist;
    tips.concat([tail]).forEach(function (tip, i) {
      if (i) {
        var mid = [(prev[0] + tip[0]) / 2 * 0.82 + wrist[0] * 0.18, (prev[1] + tip[1]) / 2 * 0.82 + wrist[1] * 0.18];
        pts = pts.concat(curve([prev, mid, tip], 6).slice(1));
      } else pts = pts.concat(curve([wrist, [(wrist[0] + tip[0]) / 2, (wrist[1] + tip[1]) / 2 - 2], tip], 6).slice(1));
      prev = tip;
    });
    body(g, pts, tone, r, 55, 1.5);
    g.save();
    path(g, pts);
    g.closePath();
    g.clip();
    oval(g, (wrist[0] + tail[0]) / 2, (wrist[1] + tail[1]) / 2 + 2, 9, 7, "rgba(226,132,72,0.14)"); // la luce che trapela
    tips.concat([tail]).forEach(function (tip) {
      var mid = [(wrist[0] + tip[0]) / 2, (wrist[1] + tip[1]) / 2];
      [7, 4.5, 2.2].forEach(function (w) { stroke(g, [wrist, [mid[0] - 1, mid[1] + 2.5], [tip[0] - 1.5, tip[1] + 2]], "rgba(16,6,4,0.14)", w); });
      stroke(g, curve([wrist, [mid[0] + 2, mid[1] - 2], tip], 6), "rgba(255,232,188,0.3)", 1.8);
    });
    for (var v = 0; v < 9; v++) { // venature
      var e = pts[Math.floor(r() * pts.length)];
      stroke(g, curve([wrist, [(wrist[0] + e[0]) / 2 + (r() - 0.5) * 6, (wrist[1] + e[1]) / 2 + (r() - 0.5) * 6], e], 6), "rgba(30,10,6,0.28)", 0.35);
    }
    g.restore();
    tips.forEach(function (tip) {
      var bone = curve([wrist, [(wrist[0] + tip[0]) / 2 + 1, (wrist[1] + tip[1]) / 2 - 1], tip], 6);
      stroke(g, bone, INK, 1.9);
      stroke(g, bone, tone[0], 0.8);
    });
    var arm = tube([root, [(root[0] + wrist[0]) / 2, (root[1] + wrist[1]) / 2 - 3], wrist], [4.5, 3, 2.2]);
    body(g, arm.shape, tone, r, 0);
    fill(g, [wrist, [wrist[0] - 1.5, wrist[1] - 5], [wrist[0] + 2, wrist[1] - 0.5]], "#d8caa2");
  }
  // il muso di un drago, di profilo verso destra, con la nuca in (0, 0)
  function dragonHead(g, r, x, y, tone, angle) {
    g.save();
    g.translate(x, y);
    g.rotate(angle || 0);
    [[[-1, -3], [-12, -10], [2, -5]], [[3, -4], [-5, -15], [7, -5]]].forEach(function (h) {
      wash(g, h, ["#eee2be", "#bfa878", "#7a6444"]);
      ink(g, h, 0.55);
    });
    var jaw = [[0, 3], [7, 4], [16, 5], [13, 8], [5, 8], [-1, 6]];
    body(g, jaw, tone, r, 8, 0.8);
    fill(g, [[5, 2], [16, 1], [15, 5], [6, 4]], "#3a140e");
    var skull = [[-4, -2], [1, -6], [8, -5], [11, -2], [17, -1], [19, 2], [15, 3], [8, 2], [3, 4], [-3, 4]];
    body(g, skull, tone, r, 22, 0.9);
    fill(g, [[-3, 2], [3, 1], [8, 0.5], [19, 2], [15, 3], [8, 2], [3, 4], [-3, 4]], "rgba(20,8,6,0.3)");
    stroke(g, curve([[-2, -3], [2, -5], [8, -4], [11, -1.2], [17, -0.6]]), "rgba(255,232,190,0.45)", 0.9);
    stroke(g, curve([[2.5, -3.6], [5.5, -3.8], [9, -2]]), "rgba(30,12,8,0.8)", 1.3);
    [[-3, 1], [-2.5, 4]].forEach(function (p) { var spur = [[p[0], p[1] - 1], [p[0] - 6, p[1] + 1.5], [p[0], p[1] + 1]]; wash(g, spur, ["#eee2be", "#bfa878", "#7a6444"]); ink(g, spur, 0.4); });
    [[9, 2.2], [12, 2.6], [15.5, 3]].forEach(function (p) { fill(g, [[p[0] - 0.9, p[1]], [p[0], p[1] + 2.4], [p[0] + 0.9, p[1]]], "#eee6cc"); });
    stroke(g, [[2, -4], [7, -3], [9, -1.5]], INK, 1);
    oval(g, 5.5, -1.6, 1.7, 1.2, "#e8b93e");
    oval(g, 5.8, -1.6, 0.4, 1, "#1c1008");
    oval(g, 16, 0.2, 0.7, 0.6, "#2a1008");
    g.restore();
  }
  function leg(g, r, spine, widths, tone) {
    var t = tube(spine, widths), foot = spine[spine.length - 1];
    body(g, t.shape, tone, r, 10, 0.9);
    volume(g, t);
    armor(g, t, 1);
    [-3.4, -0.4, 2.6].forEach(function (dx) {
      var toe = tube([[foot[0], foot[1] - 0.8], [foot[0] + dx, foot[1] + 0.8]], [2.6, 1.9]);
      body(g, toe.shape, tone, r, 0);
      claw(g, foot[0] + dx, foot[1] + 0.9, 2.6);
    });
  }
  function drake(g, v) {
    var r = M.rng(v + 83);
    var tone = ["#c98a5c", "#93472f", "#46190f"], dim = ["#8e5038", "#66301f", "#321209"];
    soft(g, 1, 6, 40, 10, 0.45);
    wing(g, r, [-2, -16], [-6, -41], [[8, -47], [1, -31]], [6, -18], dim);
    leg(g, r, [[-9, -9], [-5, -1], [-9, 5]], [8, 5, 3.5], dim);
    leg(g, r, [[8, -9], [13, -2], [11, 5]], [7, 4.5, 3.5], dim);
    var t = tube([[-43, -11], [-40, -2], [-30, 1], [-20, -5], [-9, -10], [3, -11], [10, -17], [13, -26], [18, -32], [24, -33]], [0.8, 3, 5, 9, 17, 16, 11, 8, 7, 7]);
    spines(g, t, -1, 0.14, 0.9, 13, 0.6, "#c9a15c");
    body(g, t.shape, tone, r, 150, 1.2);
    volume(g, t);
    armor(g, t, 1.7);
    var belly = [];
    for (var f = 0.3; f <= 0.95; f += 0.05) belly.push(at(t, f, 0.68));
    stroke(g, belly, "rgba(226,188,120,0.9)", 2.6);
    for (var i = 1; i < belly.length; i += 1) stroke(g, [[belly[i][0] - 1, belly[i][1] - 1.3], [belly[i][0] + 1, belly[i][1] + 1.3]], "rgba(110,64,34,0.75)", 0.55);
    fill(g, [[-43, -11], [-47, -18], [-40, -15], [-39, -9]], "#66301f");
    ink(g, [[-43, -11], [-47, -18], [-40, -15], [-39, -9]], 0.6);
    dragonHead(g, r, 24, -33, tone, 0.12);
    wing(g, r, [-6, -15], [-22, -34], [[-37, -35], [-30, -20]], [-13, -9], ["#b0684a", "#7f3a27", "#4a1e13"]);
    leg(g, r, [[-12, -10], [-18, -2], [-13, 6]], [11, 6, 4], tone);
    leg(g, r, [[4, -9], [3, -1], [6, 7]], [8, 5, 3.8], tone);
    pebbles(g, r, 9, 30, 6, "#b59d74", 5);
  }
  function flydrake(g, v) {
    var r = M.rng(v + 89);
    var tone = ["#d2b45a", "#8a6a28", "#3a2a0e"], dim = ["#a2863c", "#66501e", "#2c200a"];
    soft(g, 4, 4, 25, 6, 0.36); // l'ombra resta a terra: il drago è in aria
    wing(g, r, [1, -34], [6, -57], [[30, -62], [31, -46]], [10, -32], dim);
    var t = tube([[-37, -18], [-31, -24], [-21, -23], [-10, -29], [1, -33], [10, -35], [17, -41], [23, -42]], [0.8, 2.5, 4.5, 9, 14, 9, 7, 6]);
    spines(g, t, -1, 0.15, 0.85, 10, 0.65, "#c3b063");
    body(g, t.shape, tone, r, 90, 1.1);
    volume(g, t);
    armor(g, t, 1.45);
    var belly = [];
    for (var f = 0.3; f <= 0.92; f += 0.06) belly.push(at(t, f, 0.62));
    stroke(g, belly, "rgba(220,206,140,0.9)", 2);
    fill(g, [[-36, -18], [-43, -20], [-40, -14], [-34, -17]], "#66501e");
    ink(g, [[-36, -18], [-43, -20], [-40, -14], [-34, -17]], 0.6);
    leg(g, r, [[-8, -27], [-11, -20], [-17, -17]], [6, 3.5, 2.6], dim);
    leg(g, r, [[3, -29], [4, -23], [0, -18]], [6, 3.5, 2.6], tone);
    dragonHead(g, r, 23, -43, tone, 0.18);
    wing(g, r, [-3, -33], [-18, -51], [[-41, -51], [-36, -37], [-25, -29]], [-10, -27], ["#c97a48", "#8c4426", "#4a2012"]);
  }

  function sandworm(g, v) {
    var r = M.rng(v + 97), tone = ["#e3bd84", "#a8744a", "#55321c"];
    soft(g, 2, 4, 40, 11, 0.42, "84,54,20");
    var back = tube([[-36, 6], [-31, -5], [-24, -7], [-18, 4]], [7, 9, 9, 8]); // una seconda ansa che affiora
    body(g, back.shape, tone, r, 25, 1);
    volume(g, back);
    var t = tube([[-7, 8], [-14, -10], [-12, -28], [-2, -40], [11, -40], [18, -34]], [24, 21, 18, 17, 17, 18]);
    body(g, t.shape, tone, r, 190, 1.5);
    volume(g, t);
    [back, t].forEach(function (w, n) { // gli anelli del corpo
      var step = n ? 0.078 : 0.18;
      for (var f = step; f < 0.93; f += step) {
        var seam = [at(w, f, -0.97), at(w, Math.min(1, f + 0.028), -0.4), at(w, Math.min(1, f + 0.034), 0.25), at(w, f, 0.97)];
        stroke(g, curve(seam), "rgba(66,34,14,0.75)", 1.1);
        stroke(g, curve(seam.map(function (p) { return [p[0] - 0.6, p[1] - 1.3]; })), "rgba(255,230,188,0.5)", 0.8);
      }
    });
    g.save();
    g.translate(18.5, -33.5);
    g.rotate(-0.72);
    function ring(rx, ry, color) { oval(g, 0, 0, rx, ry, color); }
    ring(7.6, 10, "#7a3a2c");
    g.strokeStyle = INK;
    g.lineWidth = 0.8;
    g.stroke();
    ring(5.6, 7.8, "#2e0e0a");
    ring(2.6, 4, "#120503");
    [[7, 9.2, 13, 2.6], [4.4, 6.2, 9, 1.8]].forEach(function (c) {
      for (var i = 0; i < c[2]; i++) {
        var a = i / c[2] * TAU + c[3] * 0.1, x = Math.cos(a), y = Math.sin(a);
        fill(g, [[x * c[0] - y * 0.9, y * c[1] + x * 0.9], [x * (c[0] - c[3]), y * (c[1] - c[3])], [x * c[0] + y * 0.9, y * c[1] - x * 0.9]], "#efe4c4");
      }
    });
    g.restore();
    // la sabbia che ribolle ai piedi e quella sollevata in aria
    [[-30, 5, 8], [-18, 5, 7], [-8, 8, 13], [6, 7, 9]].forEach(function (m) {
      var heap = curve([[m[0] - m[2], m[1] + 1], [m[0] - m[2] * 0.5, m[1] - 3], [m[0], m[1] - 2], [m[0] + m[2] * 0.5, m[1] - 4], [m[0] + m[2], m[1] + 1]], 5);
      wash(g, heap, ["#efd79f", "#d3ae6c", "#a57c44"]);
      stroke(g, heap, "rgba(110,76,34,0.55)", 0.7);
    });
    for (var i = 0; i < 26; i++) oval(g, (r() - 0.5) * 62, -r() * 13 + 7, 0.4 + r() * 1.1, 0.4 + r() * 0.8, r() < 0.5 ? "#f0d9a4" : "#9c733e");
    pebbles(g, r, 8, 34, 8, "#c9a56a", 5);
  }

  // ---------- meraviglie ----------
  var BONE = ["#f4ead0", "#d3c29a", "#8f7a55"];
  function bone(g, r, pts, widths) {
    var t = tube(pts, widths);
    wash(g, t.shape, BONE);
    ink(g, t.shape, 0.6);
  }
  function dragon(g, v) {
    var r = M.rng(v + 101);
    soft(g, -2, 4, 44, 14, 0.4);
    [[-22, -10, 7], [-13, -15, 9], [-4, -17, 10], [5, -16, 8]].forEach(function (p) { // le costole lontane
      bone(g, r, [[p[0], p[1]], [p[0] + 5, p[1] - 5], [p[0] + 10, p[1] - 2]], [2.2, 1.6, 0.6]);
    });
    wing(g, r, [-4, -17], [-20, -35], [[-38, -35], [-34, -24]], [-22, -14], ["rgba(150,120,84,0.25)", "rgba(120,92,62,0.2)", "rgba(90,66,44,0.15)"]);
    var spine = curve([[-44, 6], [-36, -1], [-27, -9], [-16, -15], [-4, -18], [7, -15], [13, -9]], 6);
    for (var i = 1; i < spine.length; i += 2) {
      var s = 0.8 + Math.min(1, i / 14) * 1.7;
      oval(g, spine[i][0], spine[i][1], s, s * 0.85, "#e6d8b2");
      g.strokeStyle = INK;
      g.lineWidth = 0.55;
      g.stroke();
      if (i > 6 && i < 32) fill(g, [[spine[i][0] - 1.2, spine[i][1] - s], [spine[i][0] - 2.4, spine[i][1] - s - 3.4], [spine[i][0] + 1, spine[i][1] - s]], "#d3c29a");
    }
    [[-23, -11, 13], [-15, -15, 18], [-7, -17, 21], [1, -16, 19], [8, -14, 14]].forEach(function (p) { // le costole vicine
      var x = p[0], y = p[1], h = p[2];
      bone(g, r, [[x, y + 1], [x - 5, y + h * 0.3], [x - 5, y + h * 0.75], [x, y + h]], [2.8, 2.4, 1.8, 0.7]);
    });
    var jaw = curve([[14, 0], [20, 4], [30, 6], [40, 4], [41, 6], [31, 11], [19, 9], [12, 3]], 5);
    wash(g, jaw, BONE);
    ink(g, jaw);
    [[[15, -16], [4, -23], [-4, -34]], [[21, -18], [15, -29], [15, -39]]].forEach(function (h) { bone(g, r, h, [4.5, 2.6, 0.5]); });
    var skull = curve([[10, -8], [13, -17], [21, -20], [28, -15], [33, -9], [42, -6], [45, -1], [39, 0], [30, -2], [24, 2], [16, 0], [11, -3], [10, -8]], 5);
    wash(g, skull, BONE);
    grain(g, skull, r, 30, "rgba(255,248,224,0.4)", "rgba(80,56,30,0.3)", 1);
    ink(g, skull, 0.85);
    var eye = curve([[18, -12], [21, -15], [26, -12], [24, -8], [20, -8], [18, -12]], 4);
    fill(g, eye, "#2a1a0e");
    ink(g, eye, 0.6);
    oval(g, 38, -4.5, 2, 1.2, "#3a2614");
    for (i = 0; i < 6; i++) fill(g, [[24 + i * 3.3, -1.5 + i * 0.2], [25 + i * 3.3, 3.2 - i * 0.2], [26 + i * 3.3, -1.3 + i * 0.2]], "#efe4c4");
    stroke(g, jag(r, [22, -19], [29, -10], 2, 3), "rgba(90,66,40,0.7)", 0.6);
    [[-30, 2, 13], [-12, 6, 12], [30, 10, 13]].forEach(function (m) { // la terra che li ha mezzo sepolti
      var heap = curve([[m[0] - m[2], m[1] + 2], [m[0] - m[2] * 0.4, m[1] - 2.5], [m[0] + m[2] * 0.3, m[1] - 1.5], [m[0] + m[2], m[1] + 2]], 5);
      wash(g, heap, ["rgba(190,160,108,0.95)", "rgba(150,122,78,0.8)", "rgba(112,88,54,0.15)"]);
    });
    pebbles(g, r, 10, 40, 10, "#b9a57e", 3);
    tufts(g, r, 7, 40, 8, "#5b6430", 6);
  }

  function sacredtree(g, v, snow, kind) {
    var r = M.rng(v + 103), i;
    soft(g, 10, 5, 46, 14, 0.45);
    if (kind !== "icon") soft(g, 0, -26, 46, 40, 0.3, "255,222,130"); // nell'icona l'alone diventerebbe un riquadro
    var wood = ["#a9804f", "#6f4a2a", "#33200f"];
    [[[-4, -3], [-11, 2], [-20, 3], [-25, 8]], [[4, -3], [12, 2], [19, 2], [27, 7]], [[-1, 0], [-5, 7], [-10, 11]], [[2, 0], [6, 7], [13, 10]]].forEach(function (p) {
      var t = tube(p, [6, 4, 2.4, 0.6]);
      body(g, t.shape, wood, r, 8, 0.9);
    });
    var trunk = curve([[-11, 3], [-6, -4], [-6, -14], [-13, -24], [-7, -23], [-2, -18], [-1, -30], [4, -19], [12, -26], [7, -13], [7, -4], [12, 3], [1, 2]], 5);
    body(g, trunk, wood, r, 45, 1.2);
    [-3.5, 0, 3.5].forEach(function (x) { stroke(g, jag(r, [x, 0], [x * 0.6 + (r() - 0.5) * 3, -17], 3, 3), "rgba(40,22,8,0.65)", 0.7); });
    stroke(g, curve([[-6, 0], [-4.5, -9], [-5, -17]]), "rgba(232,196,140,0.6)", 1.1);
    function clump(x, y, rad) { // un ciuffo di fogliame: sagoma frastagliata, ombra sotto, foglie chiare sopra
      var edge = [], n = 26;
      for (var k = 0; k < n; k++) {
        var a = k / n * TAU, d = rad * (k % 2 ? 0.88 : 1.08) * (0.94 + r() * 0.12);
        edge.push([x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8]);
      }
      wash(g, edge, ["#8d9c48", "#4a6428", "#1b2d12"]);
      ink(g, edge, 0.6, "rgba(20,30,10,0.7)");
      for (k = 0; k < rad * 4.5; k++) {
        var b = r() * TAU, q = Math.sqrt(r()) * rad * 0.9, px = x + Math.cos(b) * q, py = y + Math.sin(b) * q * 0.8;
        var lit = (px - x) * 0.4 + (py - y) < -rad * 0.1;
        oval(g, px, py, 1.3, 0.85, lit ? (r() < 0.4 ? "#b9c161" : "#83953f") : (r() < 0.5 ? "#2c441b" : "#3d5a22"));
      }
    }
    [[-19, -24, 11], [18, -24, 11], [-12, -38, 12.5], [11, -39, 12.5], [0, -28, 12], [-1, -48, 10.5], [-25, -33, 7], [24, -34, 7.5]].forEach(function (c) { clump(c[0], c[1], c[2]); });
    [[-22, -20], [-8, -33], [14, -27], [23, -21], [3, -50], [-14, -45], [9, -18], [-3, -23]].forEach(function (p) {
      soft(g, p[0], p[1], 3.4, 3.4, 0.75, "255,226,130");
      oval(g, p[0], p[1], 0.9, 0.9, "#fff3c4");
    });
    for (i = 0; i < 7; i++) { // le pietre votive attorno
      var a = 0.12 * Math.PI + i / 6 * 0.76 * Math.PI;
      boulder(g, r, Math.cos(a) * 27, 3 + Math.sin(a) * 10, 4.5, 4 + r() * 2);
    }
    tufts(g, r, 10, 30, 8, "#3f5420", 6);
  }

  function crater(g, v) {
    var r = M.rng(v + 107), i;
    function ragged(cx, cy, rx, ry, rough) {
      var pts = [];
      for (var k = 0; k < 40; k++) {
        var a = k / 40 * TAU, d = 1 + (r() - 0.5) * rough;
        pts.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d]);
      }
      return pts;
    }
    soft(g, 3, -1, 48, 26, 0.34, "70,46,20");
    // la terra smossa si perde nel prato a chiazze, senza un bordo netto
    [[62, 34, 0.09], [52, 28, 0.13], [43, 23, 0.18]].forEach(function (p) {
      var halo = ragged(0, -4, p[0], p[1], 0.5);
      g.beginPath();
      halo.forEach(function (q, n) { g[n ? "lineTo" : "moveTo"](q[0], q[1]); });
      g.fillStyle = "rgba(112,88,48," + p[2] + ")";
      g.fill();
    });
    for (i = 0; i < 34; i++) { // zolle e sassolini sparsi sempre più lontano
      var fa = r() * TAU, fd = 1.15 + r() * 0.55;
      oval(g, Math.cos(fa) * 33 * fd, -4 + Math.sin(fa) * 18 * fd, 0.6 + r() * 1.4, 0.4 + r() * 0.8, r() < 0.5 ? "rgba(110,86,52,0.7)" : "rgba(190,166,118,0.7)");
    }
    for (i = 0; i < 22; i++) { // la terra scagliata tutto attorno
      var a = r() * TAU, c = Math.cos(a), s = Math.sin(a), d = 1.05 + r() * 0.35;
      stroke(g, [[c * 32, -4 + s * 17], [c * 32 * d, -4 + s * 17 * d]], r() < 0.5 ? "rgba(96,70,40,0.6)" : "rgba(214,190,142,0.6)", 0.9);
    }
    var rim = ragged(0, -4, 33, 18, 0.14);
    wash(g, rim, ["#dcc597", "#a8895c", "#5f4527"]);
    grain(g, rim, r, 90, "rgba(255,236,196,0.4)", "rgba(60,38,16,0.4)", 1.3);
    ink(g, rim, 0.6, "rgba(70,46,22,0.7)");
    var bowl = ragged(0, -5, 24, 12, 0.1);
    var grad = g.createLinearGradient(-18, -16, 16, 6); // dentro, la parete illuminata è quella opposta alla luce
    grad.addColorStop(0, "#241608");
    grad.addColorStop(0.55, "#4c3419");
    grad.addColorStop(1, "#b59566");
    fill(g, bowl, grad);
    ink(g, bowl, 0.8);
    for (i = 0; i < 18; i++) {
      var b = r() * TAU, x = Math.cos(b) * 23, y = -5 + Math.sin(b) * 11.5;
      stroke(g, jag(r, [x, y], [x * 0.55, -4 + (y + 5) * 0.45], 2, 3), "rgba(30,16,6,0.5)", 0.7);
    }
    soft(g, 0, -4, 18, 10, 0.7, "96,214,196");
    boulder(g, r, 0, 0, 15, 11, ["#77707a", "#46404a", "#1d1a22"]);
    stroke(g, jag(r, [-3, -10], [3, -1], 3, 4), "#9af0dc", 0.9);
    stroke(g, jag(r, [1, -6], [6, -4], 2, 2), "#9af0dc", 0.6);
    for (i = 0; i < 6; i++) oval(g, (r() - 0.5) * 16, -12 - r() * 13, 0.5 + r() * 0.6, 0.5 + r() * 0.6, "rgba(178,250,232,0.85)");
    [[-33, 6], [32, -13], [28, 11], [-29, -16], [14, 15], [-12, 15]].forEach(function (p) { boulder(g, r, p[0], p[1], 3 + r() * 3, 2 + r() * 2); });
    [[-31, 4], [-20, 13], [24, 13], [34, -6]].forEach(function (p) { // l'erba che ricresce sull'orlo
      for (var k = 0; k < 7; k++) {
        var x = p[0] + (r() - 0.5) * 10, y = p[1] + (r() - 0.5) * 4;
        stroke(g, [[x, y], [x + (r() - 0.5) * 2, y - 1.5 - r() * 2.5]], k % 2 ? "#5f6c2c" : "#96a04a", 0.7);
      }
    });
  }

  function tumulus(g, v) {
    var r = M.rng(v + 109);
    soft(g, 9, 5, 40, 12, 0.42);
    var mound = curve([[-33, 6], [-27, -7], [-15, -18], [-1, -22], [14, -18], [26, -8], [33, 6]], 7).concat(jag(r, [33, 6], [-33, 6], 3, 3).slice(1, -1));
    wash(g, mound, ["#aab45a", "#71813a", "#35441d"]);
    grain(g, mound, r, 170, "rgba(226,232,150,0.5)", "rgba(30,42,10,0.5)", 1.4);
    ink(g, mound, 0.6, "rgba(40,48,16,0.75)");
    var stone = ["#dccca6", "#a68f68", "#5f4a30"];
    fill(g, [[-9, 7], [-9, -7], [9, -7], [9, 7]], "#1a1008");
    boulder(g, r, -8.5, 7, 6, 15, stone);
    boulder(g, r, 8.5, 7, 6, 15, stone);
    boulder(g, r, 0, -6, 27, 7, stone);
    boulder(g, r, -18, 8, 5.5, 9, stone);
    boulder(g, r, 18, 8, 5.5, 8, stone);
    fill(g, [[-4, 7], [4, 7], [8, 14], [-7, 14]], "rgba(184,156,106,0.6)");
    [-6, -2, 2, 6].forEach(function (x, i) { stroke(g, [[x, -11], [x + (i % 2 ? 1.6 : -1.6), -9.4], [x, -7.8]], "#5a4428", 0.6); });
    for (var s = -4; s <= 4; s++) if (Math.abs(s) > 1) boulder(g, r, s * 8, 10 + (4 - Math.abs(s)) * 1.6, 4.6, 3.2, stone);
    [-13.5, 13.5].forEach(function (x) { // le fiaccole ai lati dell'ingresso
      stroke(g, [[x, 7], [x, -1]], "#4a2e14", 1.2);
      soft(g, x, -3, 7, 6, 0.6, "255,170,60");
      fill(g, [[x - 1.6, -1], [x - 0.6, -5.4], [x, -3.6], [x + 0.8, -6], [x + 1.6, -1]], "#f0801c");
      oval(g, x, -2, 0.7, 1.1, "#ffd860");
    });
    [[-12, -15], [11, -16], [1, -20]].forEach(function (p) { boulder(g, r, p[0], p[1], 4, 3, stone); });
    pebbles(g, r, 14, 33, 7, "#b59d74", 6);
    tufts(g, r, 14, 30, 6, "#48561f", 7);
    tufts(g, r, 8, 14, 5, "#48561f", -17);
  }

  function obelisk(g, v) {
    var r = M.rng(v + 113);
    soft(g, 12, 5, 30, 9, 0.45);
    var stone = ["#e6d6b0", "#ab946c", "#5d4830"];
    oval(g, 0, 7, 26, 9, "rgba(196,176,132,0.85)");
    for (var t = 0; t < 14; t++) boulder(g, r, Math.cos(t / 14 * TAU) * 22, 8 + Math.sin(t / 14 * TAU) * 7, 5, 2, stone);
    boulder(g, r, 0, 8, 27, 6, stone);
    boulder(g, r, 0, 3, 19, 5, stone);
    var lit = jag(r, [-6.5, -1], [-4, -37], 3, 1.2).concat([[0, -45], [1, -1]]);
    var dark = [[1, -1], [0, -45]].concat(jag(r, [4, -37], [7, -2], 3, 1.2));
    wash(g, lit, ["#f0e3c0", "#cdb98d", "#8f7a57"]);
    wash(g, dark, ["#a58d66", "#7a6448", "#453422"]);
    grain(g, lit.concat(dark), r, 55, "rgba(255,244,214,0.35)", "rgba(50,32,14,0.4)", 1);
    fill(g, [[-4, -37], [0, -45], [0, -36]], "#e9c878");
    fill(g, [[0, -45], [4, -37], [0, -36]], "#9a7430");
    stroke(g, lit.concat(dark.slice(2)), INK, 0.8);
    stroke(g, [[0, -36], [1, -1]], "rgba(60,42,22,0.6)", 0.6);
    [-31, -25, -19, -13, -8].forEach(function (y) { // i segni incisi
      stroke(g, [[-3.6, y], [-2, y - 1.6], [-1.2, y + 0.6]], "#6d573a", 0.8);
    });
    [-28, -22, -16, -10, -5].forEach(function (y, i) {
      oval(g, -2.6, y + 2, 0.9, 0.9, "#6d573a");
      stroke(g, i % 2 ? [[-4.2, y + 4], [-1, y + 4]] : [[-3.6, y + 3.4], [-2.4, y + 4.4], [-1.2, y + 3.4]], "#6d573a", 0.55);
    });
    [-30, -20, -10].forEach(function (y) { stroke(g, [[2, y], [4.6, y + 0.4], [2.6, y + 3], [4.8, y + 3.6]], "#3c2c18", 0.55); });
    stroke(g, jag(r, [3, -28], [1.5, -14], 3, 3), "rgba(60,42,22,0.75)", 0.6);
    boulder(g, r, 14, 9, 5, 3.5, stone);
    boulder(g, r, -15, 8, 4, 3, stone);
    pebbles(g, r, 10, 18, 6, "#b9a57e", 5);
    tufts(g, r, 9, 20, 5, "#55632a", 8);
  }

  // un guerriero di pietra consumato dal tempo: elmo, mantello, lancia e scudo, con crepe e muschio
  function colossus(g, v) {
    var r = M.rng(v + 127), i;
    soft(g, 14, 6, 36, 10, 0.45);
    var lit = ["#e0d5b6", "#a99b7c", "#5c5240"], shade = ["#aa9e80", "#786d55", "#3e372a"];
    function part(pts, tone) { body(g, pts, tone, r, 14, 1); }
    boulder(g, r, 0, 9, 34, 8, shade);
    boulder(g, r, 0, 2, 26, 7, lit);
    part(curve([[-7, -37], [-13, -30], [-16, -17], [-17, -5], [-10, -7], [-6, -4], [2, -9], [3, -36], [-7, -37]], 4), shade); // il mantello
    part([[-8, -5], [-7, -20], [-1, -20], [-1.5, -5]], lit);
    part([[1.5, -5], [1, -20], [7, -20], [9, -5]], shade);
    part([[-8, -19], [-6.5, -27], [6.5, -27], [8, -19], [3, -17], [0, -20], [-3, -17]], lit);
    part([[-6.5, -26], [-10, -37], [-4, -39], [4, -39], [10, -37], [6.5, -26]], lit);
    stroke(g, [[0, -38], [0, -27]], "rgba(70,58,38,0.6)", 0.8);
    stroke(g, curve([[-7, -33], [-4, -30.5], [0, -32], [4, -30.5], [7, -33]]), "rgba(70,58,38,0.6)", 0.8);
    var head = curve([[-4.5, -44], [-3.5, -38.5], [0, -37], [3.5, -38.5], [4.5, -44]], 5);
    part(head, lit);
    part([[-5.8, -42], [-5, -48], [0, -51], [5, -48], [5.8, -42], [2.5, -44], [1, -40.5], [-1, -40.5], [-2.5, -44]], shade);
    part(curve([[-2, -50], [-6, -57], [2, -59], [9, -53], [11, -46], [6, -49], [1, -49]], 4), shade);
    var arm = tube([[-8, -35], [-14, -28], [-16, -33]], [5.5, 4.5, 3.5]);
    part(arm.shape, lit);
    stroke(g, [[-16, -2], [-16, -58]], INK, 2.4);
    stroke(g, [[-16.3, -2], [-16.3, -58]], "#8f8266", 1);
    part([[-19.5, -56], [-16, -67], [-12.5, -56], [-16, -59]], lit);
    oval(g, -16, -33.5, 2.6, 2.4, "#bcae8c");
    var rim = [];
    for (i = 0; i < 20; i++) rim.push([11 + Math.cos(i / 20 * TAU) * 8.5, -24 + Math.sin(i / 20 * TAU) * 10.5]);
    part(rim, shade);
    var face = rim.map(function (p) { return [11 + (p[0] - 11) * 0.72 - 0.5, -24 + (p[1] + 24) * 0.72 - 0.5]; });
    part(face, lit);
    oval(g, 10.5, -24.5, 2, 2.4, "#8d7440");
    [[[4, -37], [1, -25]], [[9, -30], [14, -18]], [[-6, -18], [-4, -7]], [[-13, -24], [-11, -10]], [[6, 0], [10, 8]]].forEach(function (c) {
      stroke(g, jag(r, c[0], c[1], 3, 4), "rgba(58,46,28,0.7)", 0.6);
    });
    [[-13, 3], [-8, -4], [9, 7], [12, 0], [-14, -10], [5, -35], [6, -6]].forEach(function (p) { // muschio
      for (var k = 0; k < 7; k++) oval(g, p[0] + (r() - 0.5) * 6, p[1] + (r() - 0.5) * 3, 0.7 + r(), 0.5 + r() * 0.6, r() < 0.5 ? "rgba(108,128,52,0.85)" : "rgba(66,86,34,0.85)");
    });
    pebbles(g, r, 12, 24, 6, "#aea488", 8);
    tufts(g, r, 12, 24, 4, "#4e5f26", 10);
  }

  // ---------- barche ----------
  function wake(g, r, w, y) {
    soft(g, 0, y, w * 1.25, w * 0.3, 0.36, "6,24,34");
    foam(g, r, -w * 0.45, y + 2, w * 0.6);
    foam(g, r, w * 0.55, y + 1, w * 0.55);
  }
  var WOOD = ["#b98a56", "#7d5130", "#3c2313"];
  function planks(g, pts, lines) {
    wash(g, pts, WOOD);
    M.kit.inside(g, pts, function (b) {
      for (var y = b[1] + 2.4; y < b[3]; y += 2.4) { // le tavole del fasciame
        var seam = curve([[b[0], y - 2], [(b[0] + b[2]) / 2, y + 1], [b[2], y - 2]], 8);
        stroke(g, seam, "rgba(40,20,6,0.45)", 0.4);
        stroke(g, seam.map(function (p) { return [p[0], p[1] + 0.6]; }), "rgba(255,214,160,0.3)", 0.35);
        for (var x = b[0] + 3 + (y % 3); x < b[2]; x += 6) oval(g, x, y - 1, 0.3, 0.3, "#2c1a0a");
      }
      fill(g, [[b[0], b[3] - 2.6], [b[2], b[3] - 2.6], [b[2], b[3]], [b[0], b[3]]], "rgba(20,44,52,0.55)");
    });
    ink(g, pts);
    lines.forEach(function (l) { stroke(g, curve(l), "rgba(44,24,10,0.7)", 0.8); });
  }
  function rope(g, a, b) { stroke(g, [a, b], "rgba(52,34,16,0.85)", 0.4); }
  function sailor(g, x, y, shirt) {
    fill(g, [[x - 1.5, y], [x - 1.2, y - 3.6], [x + 1.2, y - 3.6], [x + 1.5, y]], shirt);
    oval(g, x, y - 4.8, 1.2, 1.3, "#e2b88c");
    oval(g, x, y - 5.7, 1.4, 0.7, "#3a2413");
  }
  function sail(g, r, x, top, w, h, stripes) {
    var pts = curve([[x - w, top], [x - w * 0.82, top + h * 0.55], [x - w * 0.92, top + h]], 6)
      .concat(curve([[x - w * 0.92, top + h], [x + w * 0.2, top + h * 1.12], [x + w * 1.02, top + h]], 6),
        curve([[x + w * 1.02, top + h], [x + w * 1.18, top + h * 0.5], [x + w, top]], 6));
    wash(g, pts, ["#f6ecd0", "#ddcba2", "#a58f68"]);
    if (stripes) {
      g.save();
      path(g, pts);
      g.clip();
      for (var s = -w * 0.6; s < w; s += w * 0.7) fill(g, [[x + s, top - 2], [x + s + w * 0.28, top - 2], [x + s + w * 0.42, top + h * 1.2], [x + s + w * 0.14, top + h * 1.2]], "rgba(146,52,34,0.88)");
      g.restore();
    }
    grain(g, pts, r, 20, "rgba(255,250,230,0.4)", "rgba(90,66,36,0.3)", 1.2);
    [-0.45, 0.05, 0.55].forEach(function (k) { // le pieghe del vento e le cuciture
      var fold = curve([[x + w * k, top + 0.5], [x + w * (k + 0.16), top + h * 0.55], [x + w * k, top + h * 1.02]], 8);
      stroke(g, fold, "rgba(110,80,44,0.4)", 0.9);
      stroke(g, fold.map(function (p) { return [p[0] - 1, p[1]]; }), "rgba(255,250,232,0.55)", 0.6);
    });
    ink(g, pts, 0.7);
    rope(g, [x - w * 0.92, top + h], [x - w * 1.35, top + h * 1.6]);
    rope(g, [x + w * 1.02, top + h], [x + w * 1.45, top + h * 1.6]);
    stroke(g, [[x - w - 2, top], [x + w + 2, top]], "#43290f", 1.5);
  }
  function mast(g, x, y, top) {
    stroke(g, [[x, y], [x, top]], "#43290f", 1.7);
    stroke(g, [[x - 0.4, y], [x - 0.4, top]], "#8d6436", 0.6);
    var flag = curve([[x, top], [x + 5, top - 0.5], [x + 10, top + 2]], 5).concat(curve([[x + 10, top + 2], [x + 5, top + 2.5], [x, top + 3.5]], 5));
    fill(g, flag, "#97382a");
    ink(g, flag, 0.5);
  }
  function oar(g, r, a, b) {
    stroke(g, [a, b], "#43290f", 1.6);
    stroke(g, [a, b], "#a87b48", 0.7);
    oval(g, b[0], b[1] + 0.8, 3, 1, "rgba(230,244,238,0.75)");
    oval(g, b[0] - 2 - r() * 2, b[1] + 1.5, 0.8, 0.5, "rgba(230,244,238,0.75)");
  }
  function ship(g, v, snow, kind) {
    var r = M.rng(v + 131);
    if (kind === "row") {
      wake(g, r, 17, 3);
      var shell = curve([[-17, -7], [-12, 1], [-3, 4], [7, 3], [14, -1], [18, -8], [8, -6], [-4, -5.5], [-17, -7]], 6);
      planks(g, shell, [[[-14, -3], [-2, -1], [14, -4]], [[-10, 1], [0, 2], [10, 0]]]);
      var inside = curve([[-14, -6.6], [-4, -8], [8, -8], [15, -7.6], [6, -5], [-5, -4.6], [-14, -6.6]], 6);
      fill(g, inside, "#3c2313");
      sailor(g, -1, -5.6, "#8a3a2a");
      stroke(g, [[9, -7], [12, -8.4]], "#d9c08c", 1.8);
      stroke(g, [[-6, -7.4], [-5, -5]], "#a87b48", 1.6);
      stroke(g, [[5, -7.6], [6, -5.4]], "#a87b48", 1.6);
      stroke(g, shell.slice(0, 1).concat(curve([[-17, -7], [-4, -5.5], [8, -6], [18, -8]], 6)), "#d8ad70", 1);
      oar(g, r, [-4, -6], [-21, 4]);
      oar(g, r, [4, -6], [20, 5]);
      return;
    }
    if (kind === "fishing") {
      wake(g, r, 22, 5);
      mast(g, 8, -7, -34);
      stroke(g, curve([[8, -31], [17, -20], [22, -8]]), "#43290f", 0.7);
      var shell2 = curve([[-20, -9], [-16, 0], [-8, 5], [8, 5], [17, 0], [23, -10], [8, -7], [-8, -7], [-20, -9]], 6);
      planks(g, shell2, [[[-17, -4], [0, -1], [18, -5]], [[-12, 2], [0, 3], [13, 1]]]);
      stroke(g, curve([[-20, -9], [-8, -7], [8, -7], [23, -10]], 6), "#e6d3a4", 1.6);
      body(g, [[-12, -8], [-12, -17], [0, -17], [0, -7.5]], ["#eadbb4", "#c6b086", "#8d774f"], r, 10, 0.8);
      body(g, [[-14, -17], [-6, -22], [2, -17]], ["#c97a50", "#9a4a30", "#5c2a1a"], r, 8, 0.8);
      fill(g, [[-9, -14], [-4, -14], [-4, -10.5], [-9, -10.5]], "#2e1c0e");
      rope(g, [8, -33], [-19, -9]);
      rope(g, [8, -33], [22, -10]);
      sailor(g, 4, -7.5, "#2f5a6e");
      [[13, -9], [16, -8.4]].forEach(function (p) { oval(g, p[0], p[1], 2, 1, "#b8c4c8"); oval(g, p[0] + 2, p[1], 0.7, 0.9, "#7d8c94"); });
      var net = curve([[9, -8], [16, -4], [22, -8]], 6);
      [0, 3, 6].forEach(function (d) { stroke(g, net.map(function (p) { return [p[0], p[1] + d]; }), "rgba(226,212,174,0.7)", 0.55); });
      [11, 15, 19].forEach(function (x) { stroke(g, [[x, -7], [x + 2, 2]], "rgba(226,212,174,0.7)", 0.55); });
      return;
    }
    if (kind === "galley") {
      wake(g, r, 32, 4);
      [-18, -10, -2, 6, 14].forEach(function (x) { oar(g, r, [x, -1], [x - 8, 9]); });
      mast(g, -1, -8, -40);
      var shell3 = curve([[-31, -14], [-28, -3], [-18, 3], [0, 4], [17, 2], [27, -4], [35, -5], [28, -10], [31, -19], [23, -9], [4, -7], [-16, -8], [-24, -10], [-31, -14]], 6);
      planks(g, shell3, [[[-28, -6], [-8, -3], [14, -3], [27, -7]], [[-22, -1], [-4, 1], [20, -1]]]);
      stroke(g, curve([[-31, -14], [-16, -8], [4, -7], [23, -9], [31, -19]], 6), "#d8ad70", 1.3);
      [-14, -7, 0, 7, 14].forEach(function (x) {
        oval(g, x - 1, -5.5, 2.6, 2.8, x % 2 ? "#97382a" : "#c9a85c");
        oval(g, x - 1, -5.5, 0.9, 1, "#43290f");
      });
      rope(g, [-1, -40], [-29, -15]);
      rope(g, [-1, -40], [29, -18]);
      sail(g, r, -1, -35, 13, 20, true);
      sailor(g, -20, -10, "#2f5a6e");
      stroke(g, [[31, -19], [33, -23], [30, -25]], "#d8ad70", 1.6);
      oval(g, 30, -25, 1.4, 1.2, "#c9a85c");
      return;
    }
    wake(g, r, 22, 3);
    mast(g, 0, -6, -40);
    var shell4 = curve([[-21, -11], [-16, -1], [-8, 4], [8, 4], [17, -1], [24, -12], [10, -7], [-10, -7], [-21, -11]], 6);
    planks(g, shell4, [[[-17, -5], [0, -2], [19, -6]], [[-12, 1], [0, 2], [13, 0]]]);
    stroke(g, curve([[-21, -11], [-10, -7], [10, -7], [24, -12]], 6), "#d8ad70", 1.3);
    stroke(g, [[24, -12], [32, -17]], "#43290f", 1.2);
    rope(g, [0, -40], [-20, -11]);
    rope(g, [0, -40], [-12, -8]);
    rope(g, [0, -40], [12, -8]);
    var stern = [[-21, -11], [-21, -15], [-12, -14.5], [-10, -7]];
    wash(g, stern, WOOD);
    ink(g, stern, 0.6);
    [-18.5, -14.5].forEach(function (x) { fill(g, [[x - 1, -13.4], [x + 1, -13.3], [x + 1, -11], [x - 1, -11.1]], "#ffd86a"); });
    stroke(g, [[-21, -10], [-24, 2]], "#43290f", 1.6);
    sail(g, r, 0, -34, 11, 11);
    sail(g, r, 0, -20, 13, 11);
    stroke(g, curve([[0, -40], [17, -26], [32, -17]]), "#43290f", 0.55);
  }

  var art = { serpent: serpent, drake: drake, flydrake: flydrake, sandworm: sandworm, dragon: dragon, sacredtree: sacredtree,
    crater: crater, tumulus: tumulus, obelisk: obelisk, colossus: colossus, ship: ship };
  Object.assign(M.kit, { soft: soft, foam: foam, wash: wash, curve: curve, hullPlanks: planks, rope: rope, sail: sail });
  Object.keys(art).forEach(function (k) { M.DRAW[k] = art[k]; });
  var boats = M.DRAW.ship; // il relitto sta tra le barche, disegnato in painted-places.js
  M.DRAW.ship = function (g, v, snow, kind) { if (kind === "wreck") M.kit.wreck(g, M.rng(v + 149)); else boats(g, v, snow, kind); };
  M.hull = function (g) { ship(g, 5); }; // la nave ormeggiata nel porto
})(window.TFS_MAP);
