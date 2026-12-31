/* Generatore di mappe: i pennelli della tipologia "A colori". Materiali (roccia, muratura, tegole, chiome, legno) e la
   finitura uguale per tutti gli elementi: ombra portata verso sud est, contorno sottile, grana e luce da nord ovest.
   Va caricato dopo painted-stamps.js (che prepara M.kit e M.DRAW) e prima dei disegni veri. */

window.TFS_MAP = window.TFS_MAP || {};

(function (M) {
  var K = M.kit, path = K.path, fill = K.fill, stroke = K.stroke, oval = K.oval;
  var TAU = Math.PI * 2;
  var INK = "rgba(44,27,14,0.82)";

  function ink(g, pts, width, color) {
    path(g, pts);
    g.closePath();
    g.strokeStyle = color || INK;
    g.lineWidth = width || 0.6;
    g.stroke();
  }
  function box(pts) {
    var b = [1e9, 1e9, -1e9, -1e9];
    pts.forEach(function (p) {
      b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]);
      b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]);
    });
    return b;
  }
  function linear(g, x0, y0, x1, y1, colors) {
    var grad = g.createLinearGradient(x0, y0, x1, y1);
    colors.forEach(function (c, i) { grad.addColorStop(i / (colors.length - 1), c); });
    return grad;
  }
  function inside(g, pts, fn) {
    g.save();
    path(g, pts);
    g.closePath();
    g.clip();
    fn(box(pts));
    g.restore();
  }
  // pennellate corte dentro una sagoma, tutte con la stessa inclinazione
  function dabs(g, pts, r, n, colors, len, width, angle) {
    inside(g, pts, function (b) {
      for (var i = 0; i < n; i++) {
        var x = b[0] + r() * (b[2] - b[0]), y = b[1] + r() * (b[3] - b[1]);
        var a = (angle || 0) + (r() - 0.5) * 0.5, l = len * (0.5 + r());
        stroke(g, [[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]], colors[Math.floor(r() * colors.length)], width * (0.6 + r() * 0.8));
      }
    });
  }
  // sagoma tonda e irregolare
  function blob(r, x, y, rx, ry, rough, n) {
    var pts = [];
    n = n || 14;
    for (var i = 0; i < n; i++) {
      var a = i / n * TAU, d = 1 + (r() - 0.5) * (rough === undefined ? 0.25 : rough);
      pts.push([x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d]);
    }
    return pts;
  }
  // ombra di contatto, morbida: ancora l'oggetto al terreno
  function ground(g, x, y, rx, ry, a) {
    g.save();
    g.translate(x, y);
    g.scale(1, ry / rx);
    var grad = g.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    grad.addColorStop(0, "rgba(34,22,8," + a + ")");
    grad.addColorStop(0.7, "rgba(34,22,8," + a * 0.55 + ")");
    grad.addColorStop(1, "rgba(34,22,8,0)");
    oval(g, 0, 0, rx, rx, grad);
    g.restore();
  }
  // un masso sfaccettato: faccia in luce, faccia in ombra, cima chiara
  function boulder(g, r, x, y, w, h, tone) {
    tone = tone || ["#d8c59c", "#a38a64", "#66513a"];
    var a = [x - w / 2, y], b = [x - w * 0.34 + (r() - 0.5) * w * 0.15, y - h * (0.75 + r() * 0.2)], c = [x + w * 0.1 + (r() - 0.5) * w * 0.2, y - h],
      d = [x + w * 0.42, y - h * (0.55 + r() * 0.25)], e = [x + w / 2, y], m = [x + (r() - 0.5) * w * 0.2, y - h * 0.45];
    var all = [a, b, c, d, e, [x, y + h * 0.12]];
    fill(g, all, tone[1]);
    fill(g, [a, b, c, m, [x, y + h * 0.12]], tone[0]);
    fill(g, [m, d, e, [x, y + h * 0.12]], tone[2]);
    stroke(g, [b, m, c], "rgba(255,244,214,0.45)", 0.45);
    ink(g, all, 0.5);
  }
  function stones(g, r, x, y, rx, ry, n, size, tone) {
    for (var i = 0; i < n; i++) {
      var a = r() * TAU, d = Math.sqrt(r()), s = size * (0.5 + r());
      boulder(g, r, x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, s * 2, s * 1.25, tone);
    }
  }
  function tufts(g, r, x, y, rx, ry, n, colors) {
    colors = colors || ["#4d6328", "#6f8434", "#9aa84c"];
    for (var i = 0; i < n; i++) {
      var px = x + (r() - 0.5) * rx * 2, py = y + (r() - 0.5) * ry * 2, c = colors[Math.floor(r() * colors.length)];
      stroke(g, [[px - 1.3, py - 2], [px, py], [px + 0.3, py - 2.8]], c, 0.55);
      stroke(g, [[px, py], [px + 1.6, py - 1.8]], c, 0.55);
    }
  }
  // chioma: massa scura, poi ciuffi di foglie sempre più chiari salendo verso la luce. tone = [scuro, medio, chiaro, punta]
  function foliage(g, r, x, y, rx, ry, tone) {
    var mass = blob(r, x, y, rx, ry, 0.3, 18);
    fill(g, mass, tone[0]);
    var n = Math.round(rx * ry * 0.55) + 14;
    for (var layer = 1; layer < 4; layer++) {
      var count = Math.round(n / layer), spread = 1.02 - layer * 0.2;
      for (var i = 0; i < count; i++) {
        var a = r() * TAU, d = Math.sqrt(r()) * spread;
        var lx = x - rx * 0.17 * layer + Math.cos(a) * rx * d, ly = y - ry * 0.18 * layer + Math.sin(a) * ry * d, s = 0.75 + r() * 0.85;
        g.fillStyle = tone[layer];
        g.beginPath();
        g.ellipse(lx, ly, s * 1.25, s * 0.8, -0.6 + (r() - 0.5), 0, TAU);
        g.fill();
      }
    }
    for (var j = 0; j < n / 3; j++) { // foglie sciolte sul bordo
      var q = mass[Math.floor(r() * mass.length)];
      oval(g, q[0] + (r() - 0.5) * 2, q[1] + (r() - 0.5) * 2, 0.9, 0.65, r() < 0.5 ? tone[1] : tone[0]);
    }
  }
  // muratura: corsi di pietre di tinte diverse dentro una sagoma; bend incurva i corsi (muri tondi)
  function masonry(g, r, pts, course, bend) {
    inside(g, pts, function (b) {
      var w = b[2] - b[0];
      for (var y = b[1] + course; y < b[3] + course; y += course) {
        var x = b[0] - r() * course * 2;
        while (x < b[2]) {
          var len = course * (1.4 + r() * 1.3), t = (x + len / 2 - b[0]) / (w || 1), dip = (bend || 0) * 4 * t * (1 - t);
          if (r() < 0.5) fill(g, [[x, y - course + dip], [x + len, y - course + dip], [x + len, y + dip], [x, y + dip]], r() < 0.5 ? "rgba(255,240,205,0.2)" : "rgba(80,56,30,0.18)");
          stroke(g, [[x, y - course + dip], [x, y + dip]], "rgba(70,48,26,0.45)", 0.3);
          stroke(g, [[x, y + dip], [x + len, y + dip]], "rgba(70,48,26,0.45)", 0.3);
          x += len;
        }
      }
    });
  }
  // falda di tetto: file di tegole (o scandole) parallele alla gronda. a-b è la gronda, c-d il colmo
  function tiles(g, r, a, b, c, d, color, rows) {
    var quad = [a, b, c, d];
    fill(g, quad, color);
    inside(g, quad, function () {
      function mix(p, q, t) { return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }
      var n = rows || 4;
      for (var i = 0; i < n; i++) {
        var l0 = mix(a, d, i / n), r0 = mix(b, c, i / n), l1 = mix(a, d, (i + 1) / n), r1 = mix(b, c, (i + 1) / n);
        var cols = Math.max(2, Math.round(Math.hypot(r0[0] - l0[0], r0[1] - l0[1]) / 2.1));
        for (var j = 0; j < cols; j++) {
          var t0 = (j + (i % 2) * 0.5) / cols, t1 = (j + 1 + (i % 2) * 0.5) / cols;
          if (r() < 0.55) fill(g, [mix(l0, r0, t0), mix(l0, r0, t1), mix(l1, r1, t1), mix(l1, r1, t0)], r() < 0.5 ? "rgba(255,214,160,0.22)" : "rgba(40,10,0,0.2)");
          stroke(g, [mix(l0, r0, t0), mix(l1, r1, t0)], "rgba(52,20,8,0.4)", 0.28);
        }
        stroke(g, [l0, r0], "rgba(52,20,8,0.6)", 0.45);
        stroke(g, [mix(l0, l1, 0.2), mix(r0, r1, 0.2)], "rgba(255,210,160,0.28)", 0.35);
      }
    });
    ink(g, quad, 0.55);
    stroke(g, [d, c], "rgba(255,224,180,0.65)", 0.7);
  }
  // assi di legno verticali dentro una sagoma
  function planks(g, r, pts, color, step) {
    fill(g, pts, color);
    inside(g, pts, function (b) {
      for (var x = b[0]; x < b[2]; x += step) {
        if (r() < 0.6) fill(g, [[x, b[1]], [x + step, b[1]], [x + step, b[3]], [x, b[3]]], r() < 0.5 ? "rgba(255,226,170,0.18)" : "rgba(40,20,4,0.22)");
        stroke(g, [[x, b[1]], [x, b[3]]], "rgba(48,28,10,0.6)", 0.35);
      }
    });
    ink(g, pts, 0.5);
  }
  function window_(g, x, y, w, h, arched) {
    g.beginPath();
    g.moveTo(x - w / 2, y);
    g.lineTo(x - w / 2, y - h);
    if (arched) g.quadraticCurveTo(x, y - h - w, x + w / 2, y - h);
    else g.lineTo(x + w / 2, y - h);
    g.lineTo(x + w / 2, y);
    g.closePath();
    g.fillStyle = "#2a1a10";
    g.fill();
    g.strokeStyle = "rgba(255,238,200,0.75)";
    g.lineWidth = 0.4;
    g.stroke();
    stroke(g, [[x - w / 2 - 0.3, y + 0.3], [x + w / 2 + 0.3, y + 0.3]], "rgba(58,36,19,0.8)", 0.6);
  }
  function flag(g, x, y, h, color) {
    stroke(g, [[x, y], [x, y - h]], "#3a2413", 0.7);
    var cloth = [[x, y - h], [x + 3.5, y - h - 0.6], [x + 7, y - h + 1.2], [x + 4.8, y - h + 2], [x + 6.6, y - h + 3.8], [x + 3, y - h + 3], [x, y - h + 3.6]];
    fill(g, cloth, color || "#a32f24");
    ink(g, cloth, 0.35);
    stroke(g, [[x + 0.5, y - h + 1], [x + 4, y - h + 1.2]], "rgba(255,210,150,0.6)", 0.5);
  }

  // ---------- finitura comune ----------
  // nessuna ombra portata per ciò che è piatto, sta nell'acqua o ha già la sua
  var FLAT = { dunes: 1, swamp: 1, seavolcano: 1, serpent: 1, ship: 1, crater: 1, flydrake: 1, whirlpool: 1, reef: 1, marker: 1 };
  // ciò che è fatto del terreno stesso: niente contorno d'inchiostro, che lo farebbe sembrare appoggiato sopra
  var SOIL = { dunes: 1, swamp: 1, crater: 1, whirlpool: 1 };
  var grainTile = null;
  function grain() {
    if (grainTile) return grainTile;
    var c = document.createElement("canvas");
    c.width = c.height = 256;
    var g = c.getContext("2d"), r = M.rng(9137);
    g.lineCap = "round";
    for (var i = 0; i < 2600; i++) {
      var x = 8 + r() * 240, y = 8 + r() * 240, l = 2 + r() * 6, a = -0.9 + (r() - 0.5) * 0.9;
      g.strokeStyle = r() < 0.5 ? "rgba(255,240,208," + (0.05 + r() * 0.13) + ")" : "rgba(38,22,8," + (0.05 + r() * 0.13) + ")";
      g.lineWidth = 0.8 + r() * 2.2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
    return (grainTile = c);
  }
  function canvas(w, h) {
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  // la sagoma di un disegno in un solo colore
  function silhouette(src, w, h, color) {
    var c = canvas(w, h), g = c.getContext("2d");
    g.drawImage(src, 0, 0, w, h);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    return c;
  }

  function free(c) { if (c) c.width = c.height = 0; }
  var sprites = new Map(), held = 0; // pixel tenuti in memoria
  // l'elemento dipinto una volta sola alla scala k, con la finitura; torna { canvas, x, y, w, h } in unità di mappa
  function render(t, v, snow, kind, k, turn, flip) {
    var side = turn ? [-110, -110, 110, 110] : [-80, -100, 100, 50];
    var x = side[0], y = side[1], w = side[2] - x, h = side[3] - y, W = Math.ceil(w * k), H = Math.ceil(h * k);
    var body = canvas(W, H), b = body.getContext("2d");
    b.lineCap = b.lineJoin = "round";
    b.setTransform(k, 0, 0, k, -x * k, -y * k);
    b.save();
    if (turn) b.rotate(turn);
    if (flip) b.scale(-1, 1);
    M.DRAW[t](b, v, snow, kind);
    b.restore();
    // grana e luce, solo dove c'è già colore
    b.globalCompositeOperation = "source-atop";
    b.setTransform(k / 5, 0, 0, k / 5, 0, 0);
    b.fillStyle = b.createPattern(grain(), "repeat");
    b.fillRect(0, 0, W * 5 / k, H * 5 / k);
    b.setTransform(k, 0, 0, k, -x * k, -y * k);
    b.fillStyle = linear(b, -35, -45, 40, 20, ["rgba(255,228,168,0.16)", "rgba(255,228,168,0)", "rgba(32,26,58,0.2)"]);
    b.fillRect(x, y, w, h);

    var out = canvas(W, H), g = out.getContext("2d");
    if (!FLAT[t] && kind !== "icon") { // l'ombra portata: la sagoma coricata verso sud est, morbida perché fatta in piccolo
      var sw = Math.ceil(W / 3), sh = Math.ceil(H / 3), dark = silhouette(body, sw, sh, "#24180a");
      var soft = canvas(sw, sh), s = soft.getContext("2d"), oy = -y * k / 3;
      s.setTransform(1, 0, -0.55, -0.3, 0.55 * oy, 1.3 * oy); // il punto d'appoggio resta dov'è
      s.drawImage(dark, 0, 0);
      g.globalAlpha = 0.27;
      g.imageSmoothingQuality = "high";
      g.drawImage(soft, 0, 0, W, H);
    }
    if (!SOIL[t] || kind === "icon") {
      var line = silhouette(body, W, H, "#2a190b"), d = Math.max(0.6, k * 0.55);
      g.globalAlpha = 0.28;
      [[d, 0], [-d, 0], [0, d], [0, -d]].forEach(function (o) { g.drawImage(line, o[0], o[1]); });
    }
    g.globalAlpha = 1;
    g.drawImage(body, 0, 0);
    [body, dark, soft, line].forEach(free); // le tele di passaggio si liberano subito (iPhone ne regge poche)
    return { canvas: out, x: x, y: y, w: W / k, h: H / k };
  }

  // lo stesso disegno si riusa: sulla mappa si ricopia soltanto
  function sprite(t, v, snow, kind, k, turn, flip, fall) {
    var key = [t, v, snow, kind || "", k, turn, flip, fall].join();
    var got = sprites.get(key);
    if (got) return got;
    got = render(t, v, snow, kind, k, turn, flip);
    sprites.set(key, got);
    held += got.canvas.width * got.canvas.height;
    var old = sprites.keys();
    var limit = M.light ? 8e6 : 24e6;
    while (held > limit && sprites.size > 1) {
      var first = old.next().value, gone = sprites.get(first);
      held -= gone.canvas.width * gone.canvas.height;
      sprites.delete(first);
      free(gone.canvas);
    }
    return got;
  }

  Object.assign(K, { ink: ink, INK: INK, linear: linear, inside: inside, dabs: dabs, blob: blob, ground: ground, boulder: boulder,
    stones: stones, tufts: tufts, foliage: foliage, masonry: masonry, tiles: tiles, planks: planks, window: window_, flag: flag });
  M.sprite = sprite;
})(window.TFS_MAP);
