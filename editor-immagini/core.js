/* Editor di immagini, il documento: livelli, composizione, selezione, annulla/ripeti e salvataggio.
   Tutto resta nel browser del visitatore (IndexedDB): al sito non va niente.
   Regola dei disegni: un canvas già scritto non si ritocca mai sul posto, si copia e si modifica la copia (IE.own),
   così la cronologia può tenere i riferimenti senza duplicare ogni volta tutto. */
(function () {
  "use strict";
  if (window.TFS_DEVICE.isMobile) return;

  var IE = window.IE = { doc: null, sel: null, dirty: false, buffer: null, preview: null, hooks: [] };
  var KEY = "tfs-imageeditor-v1";
  var uid = 1;

  IE.t = function (key) { return (window.TFS_T && window.TFS_T(key)) || key; };
  IE.canvas = function (w, h) {
    var c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  };
  IE.copy = function (src) {
    var c = IE.canvas(src.width, src.height);
    c.getContext("2d").drawImage(src, 0, 0);
    return c;
  };
  IE.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  // avvisa chi disegna (vista, lista dei livelli) che qualcosa è cambiato
  IE.on = function (fn) { IE.hooks.push(fn); };
  IE.changed = function (what) { IE.hooks.forEach(function (fn) { fn(what || "all"); }); };

  /* ---------- livelli ---------- */
  IE.layer = function (name, canvas, extra) {
    var l = { id: uid++, name: name, canvas: canvas, x: 0, y: 0, visible: true, opacity: 1, blend: "source-over",
      locked: false, clip: false, mask: null, maskOn: true, fx: null, text: null };
    for (var k in extra) l[k] = extra[k];
    return l;
  };
  IE.index = function () {
    var d = IE.doc;
    for (var i = 0; i < d.layers.length; i++) if (d.layers[i].id === d.active) return i;
    return d.layers.length - 1;
  };
  IE.active = function () { return IE.doc.layers[IE.index()]; };
  IE.own = function (l, which) {
    which = which || "canvas";
    if (l[which]) l[which] = IE.copy(l[which]);
    return l[which];
  };
  // allarga il livello (e la sua maschera) finché copre tutta l'immagine: serve prima di dipingerci
  IE.cover = function (l) {
    var d = IE.doc, x0 = Math.min(0, l.x), y0 = Math.min(0, l.y);
    var x1 = Math.max(d.w, l.x + l.canvas.width), y1 = Math.max(d.h, l.y + l.canvas.height);
    if (x0 === l.x && y0 === l.y && x1 === l.x + l.canvas.width && y1 === l.y + l.canvas.height) return;
    var c = IE.canvas(x1 - x0, y1 - y0);
    c.getContext("2d").drawImage(l.canvas, l.x - x0, l.y - y0);
    if (l.mask) {
      var m = IE.canvas(x1 - x0, y1 - y0), g = m.getContext("2d");
      g.fillStyle = "#fff";
      g.fillRect(0, 0, m.width, m.height);
      g.clearRect(l.x - x0, l.y - y0, l.mask.width, l.mask.height);
      g.drawImage(l.mask, l.x - x0, l.y - y0);
      l.mask = m;
    }
    l.canvas = c;
    l.x = x0;
    l.y = y0;
  };

  IE.create = function (w, h, fill, name) {
    var c = IE.canvas(w, h);
    if (fill) {
      var g = c.getContext("2d");
      g.fillStyle = fill;
      g.fillRect(0, 0, w, h);
    }
    var l = IE.layer(name || IE.t("ie.background"), c);
    IE.doc = { w: c.width, h: c.height, layers: [l], active: l.id };
    reset();
  };
  function reset() {
    IE.sel = null;
    IE.buffer = null;
    IE.preview = null;
    IE.undoList = [];
    IE.redoList = [];
    IE.dirty = false;
    IE.changed("new");
  }
  IE.reset = reset;

  /* ---------- composizione ---------- */
  var pool = {};
  function temp(name, w, h) {
    var c = pool[name];
    if (!c || c.width !== w || c.height !== h) c = pool[name] = IE.canvas(w, h);
    var g = c.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    g.filter = "none";
    g.clearRect(0, 0, w, h);
    return c;
  }

  // il disegno di un livello nelle misure dell'immagine: anteprime, tratto in corso e maschera compresi
  IE.renderLayer = function (l, out, noMask) {
    var d = IE.doc, g = out.getContext("2d");
    var p = IE.preview && IE.preview.id === l.id ? IE.preview : null;
    var src = p ? p.canvas : l.canvas, x = p ? p.x : l.x, y = p ? p.y : l.y;
    g.drawImage(src, x, y);
    var b = IE.buffer && IE.buffer.id === l.id ? IE.buffer : null;
    if (b && !b.onMask) {
      g.globalAlpha = b.opacity;
      g.globalCompositeOperation = b.erase ? "destination-out" : "source-over";
      g.drawImage(IE.clipped(b.canvas), 0, 0);
      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
    }
    var mask = p && p.mask !== undefined ? p.mask : l.mask;
    if (mask && l.maskOn && !noMask) {
      if (b && b.onMask) {
        var m = temp("mask", d.w, d.h), mg = m.getContext("2d");
        mg.fillStyle = "#fff";
        mg.fillRect(0, 0, d.w, d.h);
        mg.clearRect(x, y, mask.width, mask.height);
        mg.drawImage(mask, x, y);
        mg.globalAlpha = b.opacity;
        mg.globalCompositeOperation = b.erase ? "destination-out" : "source-over";
        mg.drawImage(IE.clipped(b.canvas), 0, 0);
        g.globalCompositeOperation = "destination-in";
        g.drawImage(m, 0, 0);
      } else {
        g.globalCompositeOperation = "destination-in";
        g.drawImage(mask, x, y);
      }
      g.globalCompositeOperation = "source-over";
    }
    return out;
  };

  function tint(src, color, name) {
    var c = temp(name, src.width, src.height), g = c.getContext("2d");
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = color;
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }
  // effetti del livello: ombra, bagliore, contorno (non toccano i pixel, si possono togliere quando si vuole)
  function effects(l, img) {
    var f = l.fx, out = temp("fx", img.width, img.height), g = out.getContext("2d");
    if (f.shadow) {
      g.filter = "drop-shadow(" + f.shadow.dx + "px " + f.shadow.dy + "px " + f.shadow.blur + "px " + f.shadow.color + ")";
      g.drawImage(img, 0, 0);
      g.filter = "none";
    }
    if (f.glow) {
      g.filter = "drop-shadow(0 0 " + f.glow.blur + "px " + f.glow.color + ") drop-shadow(0 0 " + f.glow.blur + "px " + f.glow.color + ")";
      g.drawImage(img, 0, 0);
      g.filter = "none";
    }
    if (f.stroke) {
      var s = tint(img, f.stroke.color, "stroke"), r = f.stroke.size, n = Math.max(16, Math.round(r * 2));
      for (var i = 0; i < n; i++) g.drawImage(s, Math.cos(i / n * 6.2832) * r, Math.sin(i / n * 6.2832) * r);
    }
    g.drawImage(img, 0, 0);
    return out;
  }

  // Sottrai e Dividi il canvas non li ha: si calcolano pixel per pixel
  function arithmetic(g, img, mode, alpha, w, h) {
    var a = g.getImageData(0, 0, w, h), s = img.getContext("2d").getImageData(0, 0, w, h);
    var A = a.data, S = s.data;
    for (var i = 0; i < A.length; i += 4) {
      var sa = S[i + 3] / 255 * alpha;
      if (!sa) continue;
      var da = A[i + 3] / 255;
      for (var k = 0; k < 3; k++) {
        var b = A[i + k], f = S[i + k];
        var v = mode === "subtract" ? Math.max(0, b - f) : f ? Math.min(255, b * 255 / f) : b ? 255 : 0;
        v = f * (1 - da) + v * da; // dove sotto non c'è niente resta il colore di sopra
        A[i + k] = (v * sa + b * da * (1 - sa)) / (sa + da * (1 - sa));
      }
      A[i + 3] = (sa + da * (1 - sa)) * 255;
    }
    g.putImageData(a, 0, 0);
  }

  IE.composite = function (out, layers) {
    var d = IE.doc, g = out.getContext("2d");
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    g.clearRect(0, 0, out.width, out.height);
    var base = null, baseOn = true;
    (layers || d.layers).forEach(function (l) {
      if (!l.clip) baseOn = l.visible;
      if (!l.visible || (l.clip && !baseOn)) return;
      var img = IE.renderLayer(l, temp("layer", d.w, d.h));
      if (l.clip && base) {
        var ig = img.getContext("2d");
        ig.globalCompositeOperation = "destination-in";
        ig.drawImage(base, 0, 0);
        ig.globalCompositeOperation = "source-over";
      } else if (!l.clip) {
        base = temp("base", d.w, d.h);
        base.getContext("2d").drawImage(img, 0, 0);
      }
      if (l.fx) img = effects(l, img);
      if (l.blend === "subtract" || l.blend === "divide") arithmetic(g, img, l.blend, l.opacity, d.w, d.h);
      else {
        g.globalAlpha = l.opacity;
        g.globalCompositeOperation = l.blend;
        g.drawImage(img, 0, 0);
        g.globalAlpha = 1;
        g.globalCompositeOperation = "source-over";
      }
    });
    return out;
  };
  IE.flat = function () { return IE.composite(IE.canvas(IE.doc.w, IE.doc.h)); };

  /* ---------- selezione: un canvas grande quanto l'immagine, opaco dove si è scelto ---------- */
  IE.clipped = function (c) {
    if (!IE.sel) return c;
    var out = temp("clip", c.width, c.height), g = out.getContext("2d");
    g.drawImage(c, 0, 0);
    g.globalCompositeOperation = "destination-in";
    g.drawImage(IE.sel, 0, 0);
    return out;
  };
  // mode: new | add | sub | and
  IE.select = function (shape, mode) {
    IE.remember();
    var c = mode === "new" || !IE.sel ? IE.canvas(IE.doc.w, IE.doc.h) : IE.copy(IE.sel);
    var g = c.getContext("2d");
    g.globalCompositeOperation = mode === "sub" ? "destination-out" : mode === "and" && IE.sel ? "destination-in" : "source-over";
    g.fillStyle = "#fff";
    shape(g);
    IE.setSel(c);
  };
  IE.setSel = function (c) {
    IE.sel = c && IE.bounds(c) ? c : null;
    IE.changed("sel");
  };
  // il rettangolo che contiene ciò che non è trasparente (null se è tutto vuoto)
  IE.bounds = function (c) {
    var w = c.width, h = c.height, a = c.getContext("2d").getImageData(0, 0, w, h).data;
    var x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3] > 8) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      y1 = y;
    }
    return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  };

  /* ---------- annulla e ripeti ---------- */
  IE.undoList = [];
  IE.redoList = [];
  function snap() {
    var d = IE.doc;
    return { w: d.w, h: d.h, active: d.active, sel: IE.sel, layers: d.layers.map(function (l) { return Object.assign({}, l); }) };
  }
  // la memoria ha un limite: si buttano i passi più vecchi
  function trim() {
    var seen = new Set(), total = 0, max = 250e6;
    for (var i = IE.undoList.length - 1; i >= 0; i--) {
      IE.undoList[i].layers.forEach(function (l) {
        [l.canvas, l.mask].forEach(function (c) { if (c && !seen.has(c)) { seen.add(c); total += c.width * c.height; } });
      });
      if (total > max || IE.undoList.length - i > 40) { IE.undoList.splice(0, i + 1); return; }
    }
  }
  IE.remember = function () {
    IE.undoList.push(snap());
    IE.redoList = [];
    trim();
    IE.dirty = true;
  };
  function travel(from, to) {
    var s = from.pop();
    if (!s) return;
    to.push(snap());
    IE.doc = { w: s.w, h: s.h, active: s.active, layers: s.layers.map(function (l) { return Object.assign({}, l); }) };
    IE.sel = s.sel;
    IE.buffer = IE.preview = null;
    IE.changed("all");
    IE.save();
  }
  IE.undo = function () { travel(IE.undoList, IE.redoList); };
  IE.redo = function () { travel(IE.redoList, IE.undoList); };

  /* ---------- salvataggio (anche il file di progetto usa queste due funzioni) ---------- */
  IE.pack = function (encode) {
    var d = IE.doc;
    return Promise.all(d.layers.map(function (l) {
      var o = Object.assign({}, l);
      return Promise.all([encode(l.canvas), l.mask ? encode(l.mask) : null]).then(function (r) {
        o.canvas = r[0];
        o.mask = r[1];
        return o;
      });
    })).then(function (layers) { return { app: "tfs-image", v: 1, w: d.w, h: d.h, active: d.active, layers: layers }; });
  };
  IE.unpack = function (data, decode) {
    if (!data || data.app !== "tfs-image" || !(data.w > 0 && data.h > 0 && data.w <= 12000 && data.h <= 12000) || !data.layers.length) return Promise.reject(new Error("file"));
    return Promise.all(data.layers.map(function (l) {
      return Promise.all([decode(l.canvas), l.mask ? decode(l.mask) : null]).then(function (r) {
        var o = IE.layer(String(l.name).slice(0, 60), r[0], l);
        o.name = String(l.name).slice(0, 60);
        o.canvas = r[0];
        o.mask = r[1];
        return o;
      });
    })).then(function (layers) {
      layers.forEach(function (l) { uid = Math.max(uid, l.id + 1); });
      IE.doc = { w: data.w, h: data.h, active: data.active, layers: layers };
      reset();
    });
  };
  IE.blobOf = function (c, type, q) {
    return new Promise(function (ok, no) { c.toBlob(function (b) { if (b) ok(b); else no(new Error("blob")); }, type || "image/png", q); });
  };
  IE.canvasOf = function (blob) {
    return window.createImageBitmap(blob).then(function (bm) {
      var c = IE.canvas(bm.width, bm.height);
      c.getContext("2d").drawImage(bm, 0, 0);
      bm.close();
      return c;
    });
  };

  var timer = 0;
  function flush() {
    window.clearTimeout(timer);
    timer = 0;
    if (!IE.doc) return;
    IE.pack(IE.blobOf).then(function (data) {
      data.dirty = IE.dirty;
      return window.TFS_STORE.set(KEY, data);
    }).then(function () { window.TFS_SAVE_WARN(false); })
      .catch(function () { window.TFS_SAVE_WARN(true); /* il lavoro resta finché la pagina è aperta */ });
  }
  IE.save = function () {
    window.clearTimeout(timer);
    timer = window.setTimeout(flush, 800);
  };
  document.addEventListener("visibilitychange", function () { if (document.hidden && timer) flush(); });
  IE.load = function () {
    return window.TFS_STORE.get(KEY).then(function (d) {
      if (!d) throw new Error("vuoto");
      var dirty = d.dirty;
      return IE.unpack(d, IE.canvasOf).then(function () { IE.dirty = dirty; });
    }).catch(function () { IE.create(1920, 1080, "#ffffff"); });
  };
})();
