/* Impaginatore Manga: il disegno degli extra da professionisti (al vivo, retini stesi, linee cinetiche,
   foto in grigio o in retino, testo verticale). render.js chiama queste funzioni mentre compone la tavola. */
(function () {
  var H = 1414;
  var TONES = ["dots", "lines", "cross", "grad", "black"], FX = ["focus", "speed", "flash"], PHOTO = ["gray", "tone", "bw"];

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () {
      a = (a * 16807) % 2147483647;
      return (a - 1) / 2147483646;
    };
  }

  // al vivo: i punti sul margine vanno fino al bordo del foglio (la vignetta salvata non cambia)
  function bleed(panel, width) {
    if (!panel.bleed) return panel.pts;
    return panel.pts.map(function (p) {
      return [p[0] <= 56 ? -4 : p[0] >= width - 56 ? width + 4 : p[0], p[1] <= 56 ? -4 : p[1] >= H - 56 ? H + 4 : p[1]];
    });
  }

  // d va da 0 a 4 a mezzi passi: nove livelli, uno per voce (i progetti di prima hanno 1, 2, 3)
  function byLevel(list, d) { return list[Math.round(d * 2)]; }

  // ---------- retini stesi su tutta la vignetta ----------
  function tone(g, t, r) {
    var cell = byLevel([24, 20, 16, 13.5, 11, 9, 7, 6, 5], t.d), x, y;
    g.fillStyle = g.strokeStyle = "#000";
    if (t.k === "black") {
      g.globalAlpha = byLevel([0.15, 0.25, 0.35, 0.5, 0.65, 0.75, 0.85, 0.93, 1], t.d);
      g.fillRect(r.x, r.y, r.w, r.h);
      g.globalAlpha = 1;
    } else if (t.k === "dots" || t.k === "grad") {
      var row = 0;
      for (y = r.y; y < r.y + r.h + cell; y += cell / 2, row++) {
        var k = t.k === "grad" ? Math.max(0, Math.min(1, (y - r.y) / r.h)) * 1.9 : 1;
        var size = cell * 0.19 * k;
        if (size < 0.25) continue;
        g.beginPath();
        for (x = r.x + (row % 2) * cell / 2; x < r.x + r.w + cell; x += cell) {
          g.moveTo(x + size, y);
          g.arc(x, y, size, 0, 7);
        }
        g.fill();
      }
    } else { // righe oblique, incrociate per il tratteggio doppio
      g.lineWidth = 1.6;
      var step = cell * 0.9, far = r.w + r.h;
      g.beginPath();
      for (x = -far; x < far; x += step) {
        g.moveTo(r.x + x, r.y);
        g.lineTo(r.x + x + r.h, r.y + r.h);
        if (t.k === "cross") {
          g.moveTo(r.x + x + r.h, r.y);
          g.lineTo(r.x + x, r.y + r.h);
        }
      }
      g.stroke();
    }
  }

  // ---------- linee cinetiche ----------
  // fx: { k, x, y (punto focale), a (direzione in gradi, per la velocità), d (livello, 0-4), s (seme) }
  function effect(g, fx, r) {
    var random = rng(fx.s), far = Math.hypot(r.w, r.h), i;
    g.fillStyle = "#000";
    if (fx.k === "speed") {
      var a = fx.a * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), mx = r.x + r.w / 2, my = r.y + r.h / 2;
      var lines = byLevel([25, 35, 50, 75, 100, 140, 180, 230, 290], fx.d);
      for (i = 0; i < lines; i++) {
        var off = (random() - 0.5) * far, at = (random() - 0.5) * far, len = far * (0.25 + random() * 0.6), w = 0.6 + random() * 2.4;
        var px = mx - uy * off + ux * at, py = my + ux * off + uy * at;
        g.beginPath();
        g.moveTo(px - ux * len / 2, py - uy * len / 2);
        g.lineTo(px - uy * w, py + ux * w);
        g.lineTo(px + ux * len / 2, py + uy * len / 2);
        g.lineTo(px + uy * w, py - ux * w);
        g.fill();
      }
      return;
    }
    // concentrazione e lampo: aghi dal bordo verso il punto focale
    var n = byLevel([45, 65, 90, 125, 160, 210, 260, 320, 390], fx.d), flash = fx.k === "flash", clear = Math.min(r.w, r.h) * (flash ? 0.26 : 0.3);
    if (flash) { // il lampo: fondo nero con il centro chiaro e frastagliato
      g.beginPath();
      g.rect(r.x - 10, r.y - 10, r.w + 20, r.h + 20);
      var spikes = byLevel([30, 40, 50, 60, 70, 85, 100, 115, 130], fx.d);
      for (i = 0; i <= spikes * 2; i++) {
        var t = i / (spikes * 2) * Math.PI * 2, k = i % 2 ? clear * (1.6 + random() * 0.9) : clear * (0.8 + random() * 0.25);
        var qx = fx.x + Math.cos(t) * k, qy = fx.y + Math.sin(t) * k;
        if (i) g.lineTo(qx, qy);
        else g.moveTo(qx, qy);
      }
      g.fill("evenodd");
      return;
    }
    for (i = 0; i < n; i++) {
      var ang = (i + random()) / n * Math.PI * 2, near = clear * (0.9 + random() * 0.8), wide = (0.004 + random() * 0.012);
      var out = far * 1.6;
      g.beginPath();
      g.moveTo(fx.x + Math.cos(ang) * near, fx.y + Math.sin(ang) * near);
      g.lineTo(fx.x + Math.cos(ang - wide) * out, fx.y + Math.sin(ang - wide) * out);
      g.lineTo(fx.x + Math.cos(ang + wide) * out, fx.y + Math.sin(ang + wide) * out);
      g.fill();
    }
  }

  // ---------- foto in grigio, in retino o in bianco e nero ----------
  var cache = new Map();
  function photo(im, id, mode, scale) {
    var cell = mode === "tone" ? Math.max(3, Math.min(24, Math.round(6 / scale))) : 0;
    var key = id + ":" + mode + ":" + cell;
    if (cache.has(key)) return cache.get(key);
    var c = document.createElement("canvas");
    c.width = im.naturalWidth;
    c.height = im.naturalHeight;
    var g = c.getContext("2d");
    g.drawImage(im, 0, 0);
    var data = g.getImageData(0, 0, c.width, c.height), p = data.data, i;
    for (i = 0; i < p.length; i += 4) {
      var v = p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11;
      if (mode === "bw") v = v > 128 ? 255 : 0;
      p[i] = p[i + 1] = p[i + 2] = v;
    }
    g.putImageData(data, 0, 0);
    if (mode === "tone") { // punti più grossi dove la foto è più scura, su una griglia a 45 gradi
      var out = document.createElement("canvas");
      out.width = c.width;
      out.height = c.height;
      var o = out.getContext("2d");
      o.fillStyle = "#000";
      var row = 0;
      for (var y = 0; y < c.height + cell; y += cell / 2, row++) {
        for (var x = (row % 2) * cell / 2; x < c.width + cell; x += cell) {
          i = (Math.min(c.height - 1, Math.round(y)) * c.width + Math.min(c.width - 1, Math.round(x))) * 4;
          var dark = (1 - p[i] / 255) * (p[i + 3] / 255);
          if (dark < 0.04) continue;
          o.beginPath();
          o.arc(x, y, cell * 0.5 * Math.sqrt(dark), 0, 7);
          o.fill();
        }
      }
      // sotto i punti il bianco, con la trasparenza della foto
      g.globalCompositeOperation = "source-in";
      g.fillStyle = "#fff";
      g.fillRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = "source-over";
      g.drawImage(out, 0, 0);
    }
    if (cache.size > 30) cache.clear();
    cache.set(key, c);
    return c;
  }

  // testo in colonne da destra a sinistra, una lettera sotto l'altra
  function vertical(g, b, lh, paint) {
    var step = b.size * 1.08, max = Math.max(1, Math.floor(b.h * 0.82 / step)), cols = [];
    String(b.text).split("\n").forEach(function (par) {
      var letters = Array.from(par);
      do { cols.push(letters.splice(0, max)); } while (letters.length);
    });
    cols.forEach(function (col, c) {
      var x = b.x + ((cols.length - 1) / 2 - c) * b.size * lh;
      col.forEach(function (ch, n) { paint(ch, x, b.y + (n - (col.length - 1) / 2) * step); });
    });
  }

  window.TFS_MANGA_PRO = { TONES: TONES, FX: FX, PHOTO: PHOTO, bleed: bleed, tone: tone, effect: effect, photo: photo, vertical: vertical };
})();
