/* Editor di immagini, gli strumenti: cosa succede quando si usa il mouse o la penna sull'immagine. */
(function () {
  "use strict";
  var IE = window.IE;
  if (!IE) return;

  var canvas = IE.canvasEl;
  var page = document.getElementById("page");

  // le scelte di tutti gli strumenti (le cambia la colonna di destra, ui.js)
  var o = IE.opts = {
    tool: "brush", fg: "#000000", bg: "#ffffff",
    size: 30, hardness: 80, opacity: 100, flow: 100, tolerance: 30, contiguous: true, allLayers: false, strength: 50, feather: 0,
    selMode: "new", gradient: "linear", gradTo: "bg", shape: "rect", shapeFill: true, strokeWidth: 0, boolean: "new",
    retouch: "blur", tone: "dodge", font: "serif", textSize: 80, bold: false, italic: false, onMask: false
  };
  var FONTS = IE.FONTS = {
    serif: '"Cormorant Garamond", serif', book: '"EB Garamond", serif', display: '"Cinzel", serif',
    script: '"Great Vibes", cursive', sans: "Arial, Helvetica, sans-serif", mono: '"Courier New", monospace'
  };

  IE.toast = function (key) {
    var t = document.getElementById("ie-toast");
    t.textContent = IE.t(key);
    t.hidden = false;
    window.clearTimeout(IE.toastTimer);
    IE.toastTimer = window.setTimeout(function () { t.hidden = true; }, 2500);
  };
  // il livello su cui si può lavorare coi pixel, altrimenti null (con l'avviso)
  IE.editable = function () {
    var l = IE.active();
    if (l.locked) { IE.toast("ie.isLocked"); return null; }
    if (!l.visible) { IE.toast("ie.isHidden"); return null; }
    return l;
  };
  function commit() { IE.changed("all"); IE.save(); }
  IE.commit = commit;

  function rgb(hex) { return [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16); }); }
  function hex(a) { return "#" + [0, 1, 2].map(function (i) { return ("0" + Math.round(a[i]).toString(16)).slice(-2); }).join(""); }

  /* ---------- punta morbida ---------- */
  function tip(size, hardness, color) {
    var d = Math.max(1, Math.ceil(size)), c = IE.canvas(d + 2, d + 2), g = c.getContext("2d"), r = size / 2, m = (d + 2) / 2;
    var grad = g.createRadialGradient(m, m, 0, m, m, Math.max(0.5, r));
    var c3 = rgb(color).join(",");
    grad.addColorStop(0, "rgba(" + c3 + ",1)");
    grad.addColorStop(Math.min(0.98, hardness / 100), "rgba(" + c3 + ",1)");
    grad.addColorStop(1, "rgba(" + c3 + ",0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(m, m, Math.max(0.5, r), 0, 6.2832);
    g.fill();
    return c;
  }
  // richiama fn per ogni "timbro" lungo il tratto, a distanza regolare
  function walk(s, p, size, fn) {
    var step = Math.max(1, size * s.spacing), dx = p.x - s.last.x, dy = p.y - s.last.y, len = Math.hypot(dx, dy);
    var at = step - s.rest;
    while (at <= len) {
      fn(s.last.x + dx * at / len, s.last.y + dy * at / len);
      at += step;
    }
    s.rest = len - (at - step);
    s.last = p;
  }

  /* ---------- pennello, matita, gomma, clone: disegnano in un foglio a parte, fuso alla fine del tratto ---------- */
  var cloneSource = null, cloneOffset = null;
  function startPaint(kind, p, e) {
    var l = IE.editable();
    if (!l) return null;
    var onMask = o.onMask && !!l.mask;
    IE.remember();
    if (l.text && !onMask) { l.text = null; }
    IE.cover(l);
    IE.own(l, onMask ? "mask" : "canvas");
    var color = o.fg, erase = kind === "eraser";
    if (onMask) {
      // sulla maschera: chiaro mostra, scuro nasconde
      var lum = rgb(o.fg);
      erase = kind === "eraser" || lum[0] * 0.3 + lum[1] * 0.59 + lum[2] * 0.11 < 128;
      color = "#ffffff";
    }
    IE.buffer = { id: l.id, canvas: IE.canvas(IE.doc.w, IE.doc.h), opacity: o.opacity / 100, erase: erase, onMask: onMask };
    var bg = IE.buffer.canvas.getContext("2d");
    var src = null;
    if (kind === "clone") {
      if (!cloneSource) { IE.buffer = null; IE.undoList.pop(); IE.toast("ie.cloneHint"); return null; }
      if (!cloneOffset) cloneOffset = { x: p.x - cloneSource.x, y: p.y - cloneSource.y };
      src = IE.renderLayer(l, IE.canvas(IE.doc.w, IE.doc.h), true);
    }
    var s = { last: p, rest: 0, spacing: kind === "pencil" ? 0.05 : 0.08 };
    var sprite = tip(o.size, kind === "clone" || kind === "brush" || kind === "eraser" ? o.hardness : 100, color);
    var stampC = kind === "clone" ? IE.canvas(sprite.width, sprite.height) : null;
    function dab(x, y, pressure) {
      var k = pressure || 1;
      bg.globalAlpha = o.flow / 100;
      if (kind === "pencil") {
        var n = Math.max(1, Math.round(o.size * k));
        bg.fillStyle = color;
        bg.fillRect(Math.round(x - n / 2), Math.round(y - n / 2), n, n);
      } else if (kind === "clone") {
        var cg = stampC.getContext("2d"), half = stampC.width / 2;
        cg.globalCompositeOperation = "source-over";
        cg.clearRect(0, 0, stampC.width, stampC.height);
        cg.drawImage(sprite, 0, 0);
        cg.globalCompositeOperation = "source-in";
        cg.drawImage(src, -(x - half - cloneOffset.x), -(y - half - cloneOffset.y));
        bg.drawImage(stampC, x - half, y - half);
      } else {
        var w = sprite.width * k;
        bg.drawImage(sprite, x - w / 2, y - w / 2, w, w);
      }
    }
    function force(ev) { return ev.pointerType === "pen" && ev.pressure > 0 ? 0.2 + 0.8 * ev.pressure : 1; }
    dab(p.x, p.y, force(e));
    IE.redraw();
    return {
      move: function (q, ev) { var k = force(ev); walk(s, q, o.size * k, function (x, y) { dab(x, y, k); }); IE.redraw(); },
      end: function () {
        var b = IE.buffer, target = onMask ? l.mask : l.canvas, g = target.getContext("2d");
        g.save();
        g.globalAlpha = b.opacity;
        g.globalCompositeOperation = b.erase ? "destination-out" : "source-over";
        g.drawImage(IE.clipped(b.canvas), -l.x, -l.y);
        g.restore();
        IE.buffer = null;
        commit();
      }
    };
  }

  /* ---------- ritocco: sfoca, nitidezza, sfumino, schiarisci, scurisci, saturazione ---------- */
  function startRetouch(mode, p) {
    var l = IE.editable();
    if (!l) return null;
    IE.remember();
    l.text = null;
    IE.cover(l);
    var c = IE.own(l), g = c.getContext("2d", { willReadFrequently: true });
    var size = Math.max(3, Math.round(Math.min(o.size, 400))), r = size / 2, k = o.strength / 100;
    var sel = IE.sel ? IE.sel.getContext("2d").getImageData(0, 0, IE.doc.w, IE.doc.h).data : null;
    var carried = null;
    var s = { last: p, rest: 0, spacing: mode === "smudge" ? 0.06 : 0.2 };
    function dab(x, y) {
      var x0 = Math.round(x - r - l.x), y0 = Math.round(y - r - l.y);
      var img = g.getImageData(x0, y0, size, size), d = img.data, src = new Uint8ClampedArray(d);
      if (mode === "smudge" && !carried) { carried = src; return; }
      for (var j = 0; j < size; j++) for (var i = 0; i < size; i++) {
        var q = (j * size + i) * 4, dist = Math.hypot(i - r + 0.5, j - r + 0.5) / r;
        if (dist >= 1) continue;
        var w = k * Math.min(1, (1 - dist) * 2.5);
        if (sel) {
          var sx = x0 + l.x + i, sy = y0 + l.y + j;
          w *= sx < 0 || sy < 0 || sx >= IE.doc.w || sy >= IE.doc.h ? 0 : sel[(sy * IE.doc.w + sx) * 4 + 3] / 255;
        }
        if (mode === "smudge") {
          for (var a = 0; a < 4; a++) d[q + a] = src[q + a] + (carried[q + a] - src[q + a]) * w;
        } else if (mode === "blur" || mode === "sharpen") {
          if (i < 2 || j < 2 || i >= size - 2 || j >= size - 2) continue;
          for (var b = 0; b < 4; b++) {
            var m = (src[q + b] + src[q - 8 + b] + src[q + 8 + b] + src[q - size * 8 + b] + src[q + size * 8 + b] +
              src[q - 4 - size * 4 + b] + src[q + 4 - size * 4 + b] + src[q - 4 + size * 4 + b] + src[q + 4 + size * 4 + b]) / 9;
            if (mode === "blur") d[q + b] = src[q + b] + (m - src[q + b]) * w;
            else if (b < 3) d[q + b] = src[q + b] + (src[q + b] - m) * w * 0.5;
          }
        } else if (mode === "dodge" || mode === "burn") {
          for (var c3 = 0; c3 < 3; c3++) d[q + c3] = mode === "dodge" ? src[q + c3] + (255 - src[q + c3]) * w * 0.12 : src[q + c3] * (1 - w * 0.12);
        } else { // saturate / desaturate
          var gray = src[q] * 0.3 + src[q + 1] * 0.59 + src[q + 2] * 0.11, f = mode === "saturate" ? 1 + w * 0.2 : 1 - w * 0.25;
          for (var c4 = 0; c4 < 3; c4++) d[q + c4] = gray + (src[q + c4] - gray) * f;
        }
      }
      if (mode === "smudge") carried = new Uint8ClampedArray(d);
      g.putImageData(img, x0, y0);
    }
    dab(p.x, p.y);
    IE.redraw();
    return {
      move: function (q) { walk(s, q, size, dab); IE.redraw(); },
      end: commit
    };
  }

  /* ---------- zona dello stesso colore (secchiello e bacchetta) ---------- */
  function region(p) {
    var d = IE.doc, x = Math.floor(p.x), y = Math.floor(p.y);
    if (x < 0 || y < 0 || x >= d.w || y >= d.h) return null;
    var src = o.allLayers ? IE.flat() : IE.renderLayer(IE.active(), IE.canvas(d.w, d.h), true);
    var a = src.getContext("2d").getImageData(0, 0, d.w, d.h).data;
    var out = IE.canvas(d.w, d.h), og = out.getContext("2d"), img = og.createImageData(d.w, d.h), m = img.data;
    var i0 = (y * d.w + x) * 4, ref = [a[i0], a[i0 + 1], a[i0 + 2], a[i0 + 3]], tol = o.tolerance * 2.55;
    function near(i) {
      return Math.abs(a[i] - ref[0]) <= tol && Math.abs(a[i + 1] - ref[1]) <= tol && Math.abs(a[i + 2] - ref[2]) <= tol && Math.abs(a[i + 3] - ref[3]) <= tol;
    }
    function put(n) { m[n * 4] = m[n * 4 + 1] = m[n * 4 + 2] = m[n * 4 + 3] = 255; }
    if (!o.contiguous) {
      for (var n = 0; n < d.w * d.h; n++) if (near(n * 4)) put(n);
    } else {
      var stack = [y * d.w + x], seen = new Uint8Array(d.w * d.h);
      seen[stack[0]] = 1;
      while (stack.length) {
        var c = stack.pop(), cx = c % d.w;
        put(c);
        [cx > 0 ? c - 1 : -1, cx < d.w - 1 ? c + 1 : -1, c - d.w, c + d.w].forEach(function (v) {
          if (v >= 0 && v < d.w * d.h && !seen[v] && near(v * 4)) { seen[v] = 1; stack.push(v); }
        });
      }
    }
    og.putImageData(img, 0, 0);
    return out;
  }

  // mette un disegno grande quanto l'immagine sul livello attivo (o sulla sua maschera), dentro la selezione
  IE.stamp = function (img, erase) {
    var l = IE.editable();
    if (!l) return false;
    var onMask = o.onMask && !!l.mask;
    IE.remember();
    if (!onMask) l.text = null;
    IE.cover(l);
    var g = IE.own(l, onMask ? "mask" : "canvas").getContext("2d");
    g.save();
    g.globalAlpha = o.opacity / 100;
    if (erase) g.globalCompositeOperation = "destination-out";
    g.drawImage(IE.clipped(img), -l.x, -l.y);
    g.restore();
    commit();
    return true;
  };

  /* ---------- selezioni ---------- */
  function modeOf(e) { return e.shiftKey && e.altKey ? "and" : e.shiftKey ? "add" : e.altKey ? "sub" : o.selMode; }
  function softly(g) { if (o.feather) g.filter = "blur(" + o.feather + "px)"; }
  function startMarquee(kind, p, e) {
    var mode = modeOf(e), pts = [p], cur = p;
    function box() { return { x: Math.min(p.x, cur.x), y: Math.min(p.y, cur.y), w: Math.abs(cur.x - p.x), h: Math.abs(cur.y - p.y) }; }
    function shape(g) {
      g.beginPath();
      if (kind === "lasso") pts.forEach(function (q, i) { if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); });
      else {
        var b = box();
        if (kind === "ellipse") g.ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2, 0, 0, 6.2832);
        else g.rect(Math.round(b.x), Math.round(b.y), Math.round(b.w), Math.round(b.h));
      }
      g.closePath();
    }
    IE.overlay = function (g) { preview(g, shape); };
    return {
      move: function (q) { cur = q; pts.push(q); IE.paint(); },
      end: function () {
        IE.overlay = null;
        var b = box(), tiny = kind === "lasso" ? pts.length < 3 : b.w < 2 || b.h < 2;
        if (tiny) { if (mode === "new" && IE.sel) { IE.remember(); IE.setSel(null); } IE.paint(); return; }
        IE.select(function (g) { softly(g); shape(g); g.fill(); }, mode);
        IE.save();
      }
    };
  }
  // disegna una forma in coordinate dell'immagine sopra la vista, visibile su chiaro e su scuro
  function preview(g, shape) {
    var s = IE.scale(), og = IE.origin();
    g.translate(og.x, og.y);
    g.scale(s, s);
    shape(g);
    g.lineWidth = 3 / s;
    g.strokeStyle = "#000";
    g.stroke();
    g.lineWidth = 1 / s;
    g.strokeStyle = "#fff";
    g.stroke();
  }

  var poly = null;
  function polyPath(g, hover) {
    g.beginPath();
    poly.pts.forEach(function (q, i) { if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); });
    if (hover) g.lineTo(hover.x, hover.y);
  }
  function polyClick(p, e) {
    if (!poly) poly = { pts: [], mode: modeOf(e), hover: p };
    var first = poly.pts[0];
    if (first && poly.pts.length > 2 && Math.hypot(p.x - first.x, p.y - first.y) * IE.scale() < 10) return polyEnd();
    poly.pts.push(p);
    IE.overlay = function (g) { preview(g, function (x) { polyPath(x, poly && poly.hover); }); };
    IE.paint();
  }
  function polyEnd() {
    if (!poly) return;
    var keep = poly;
    if (keep.pts.length > 2) IE.select(function (g) { softly(g); polyPath(g); g.closePath(); g.fill(); }, keep.mode);
    poly = null;
    IE.overlay = null;
    IE.paint();
  }

  /* ---------- sposta ---------- */
  function startMove(p) {
    var l = IE.editable();
    if (!l) return null;
    // con una selezione si sposta solo quello che è scelto
    if (IE.sel && !(o.onMask && l.mask)) {
      startTransform();
      if (float) return dragFloat(p, "move");
    }
    IE.remember();
    var x = l.x, y = l.y, sel = IE.sel, t = l.text;
    return {
      move: function (q) {
        l.x = x + Math.round(q.x - p.x);
        l.y = y + Math.round(q.y - p.y);
        if (t) l.text = Object.assign({}, t, { x: t.x + l.x - x, y: t.y + l.y - y });
        IE.redraw();
      },
      end: function () { IE.sel = sel; commit(); }
    };
  }

  /* ---------- trasforma: sposta, ridimensiona e ruota il livello o la parte scelta ---------- */
  var float = null;
  IE.floating = function () { return !!float; };
  function startTransform() {
    if (float) return;
    var l = IE.editable();
    if (!l) return;
    var d = IE.doc, sel = IE.sel, base, img, mask = null, box;
    if (sel) {
      var b = IE.bounds(sel);
      var lifted = IE.renderLayer(l, IE.canvas(d.w, d.h), true), lg = lifted.getContext("2d");
      lg.globalCompositeOperation = "destination-in";
      lg.drawImage(sel, 0, 0);
      img = IE.canvas(b.w, b.h);
      img.getContext("2d").drawImage(lifted, -b.x, -b.y);
      IE.remember();
      IE.cover(l);
      base = IE.copy(l.canvas);
      var bg = base.getContext("2d");
      bg.globalCompositeOperation = "destination-out";
      bg.drawImage(sel, -l.x, -l.y);
      box = b;
    } else {
      var lb = IE.bounds(l.canvas);
      if (!lb) return;
      img = IE.canvas(lb.w, lb.h);
      img.getContext("2d").drawImage(l.canvas, -lb.x, -lb.y);
      if (l.mask) {
        mask = IE.canvas(lb.w, lb.h);
        mask.getContext("2d").drawImage(l.mask, -lb.x, -lb.y);
      }
      IE.remember();
      box = { x: l.x + lb.x, y: l.y + lb.y, w: lb.w, h: lb.h };
      base = null;
    }
    float = { l: l, base: base, img: img, mask: mask, cx: box.x + box.w / 2, cy: box.y + box.h / 2, cx0: box.x + box.w / 2, cy0: box.y + box.h / 2, w: box.w, h: box.h, sx: 1, sy: 1, a: 0 };
    l.text = null;
    IE.sel = null;
    IE.overlay = frame;
    render();
    IE.changed("transform");
  }
  // il rettangolo che contiene la parte trasformata (e il resto del livello, se c'è)
  function extent() {
    var f = float, xs = [], ys = [];
    corners().forEach(function (c) { xs.push(c.x); ys.push(c.y); });
    if (f.base) { xs.push(f.l.x, f.l.x + f.base.width); ys.push(f.l.y, f.l.y + f.base.height); }
    var x = Math.floor(Math.min.apply(null, xs)), y = Math.floor(Math.min.apply(null, ys));
    return { x: x, y: y, w: IE.clamp(Math.ceil(Math.max.apply(null, xs)) - x, 1, 12000), h: IE.clamp(Math.ceil(Math.max.apply(null, ys)) - y, 1, 12000) };
  }
  function put(g, img, ox, oy) {
    var f = float;
    g.save();
    g.translate(f.cx - ox, f.cy - oy);
    g.rotate(f.a);
    g.scale(f.sx, f.sy);
    g.drawImage(img, -f.w / 2, -f.h / 2);
    g.restore();
  }
  function render() {
    var f = float, e = extent(), c = IE.canvas(e.w, e.h), g = c.getContext("2d");
    if (f.base) g.drawImage(f.base, f.l.x - e.x, f.l.y - e.y);
    put(g, f.img, e.x, e.y);
    var mask;
    if (f.mask) {
      mask = IE.canvas(e.w, e.h);
      put(mask.getContext("2d"), f.mask, e.x, e.y);
    } else if (f.l.mask) {
      mask = IE.canvas(e.w, e.h);
      var mg = mask.getContext("2d");
      mg.fillStyle = "#fff";
      mg.fillRect(0, 0, e.w, e.h);
      mg.clearRect(f.l.x - e.x, f.l.y - e.y, f.l.mask.width, f.l.mask.height);
      mg.drawImage(f.l.mask, f.l.x - e.x, f.l.y - e.y);
    }
    IE.preview = { id: f.l.id, canvas: c, x: e.x, y: e.y, mask: mask || null };
    IE.redraw();
  }
  function local(dx, dy) { // da coordinate del riquadro a coordinate dell'immagine
    var f = float, c = Math.cos(f.a), s = Math.sin(f.a);
    return { x: f.cx + dx * c - dy * s, y: f.cy + dx * s + dy * c };
  }
  function corners() {
    var f = float, w = f.w * f.sx / 2, h = f.h * f.sy / 2;
    return [local(-w, -h), local(w, -h), local(w, h), local(-w, h)];
  }
  function handles() {
    var f = float, w = f.w * f.sx / 2, h = f.h * f.sy / 2, out = [];
    [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].forEach(function (k) {
      var p = IE.toScreen(local(k[0] * w, k[1] * h));
      out.push({ x: p.x, y: p.y, k: k });
    });
    return out;
  }
  function square(g, p) {
    g.fillStyle = "#fff";
    g.strokeStyle = "#000";
    g.lineWidth = 1;
    g.fillRect(p.x - 5, p.y - 5, 10, 10);
    g.strokeRect(p.x - 5, p.y - 5, 10, 10);
  }
  function frame(g) {
    if (!float) return;
    var pts = corners().map(IE.toScreen);
    g.beginPath();
    pts.forEach(function (q, i) { if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); });
    g.closePath();
    g.lineWidth = 3;
    g.strokeStyle = "#000";
    g.stroke();
    g.lineWidth = 1;
    g.strokeStyle = "#fff";
    g.stroke();
    handles().forEach(function (h) { square(g, h); });
  }
  function dragFloat(p, kind, handle, e) {
    var f = float, cx = f.cx, cy = f.cy, sx = f.sx, sy = f.sy, a = f.a;
    return {
      move: function (q, ev) {
        if (kind === "move") { f.cx = cx + q.x - p.x; f.cy = cy + q.y - p.y; }
        else if (kind === "rotate") {
          f.a = a + Math.atan2(q.y - cy, q.x - cx) - Math.atan2(p.y - cy, p.x - cx);
          if (ev.shiftKey) f.a = Math.round(f.a / 0.261799) * 0.261799; // a scatti di 15 gradi
        } else {
          var c = Math.cos(-a), s = Math.sin(-a), dx = (q.x - cx) * c - (q.y - cy) * s, dy = (q.x - cx) * s + (q.y - cy) * c;
          var k = handle.k;
          if (k[0]) f.sx = dx / (k[0] * f.w / 2) || 0.01;
          if (k[1]) f.sy = dy / (k[1] * f.h / 2) || 0.01;
          if (k[0] && k[1] && !ev.shiftKey) { // dagli angoli le proporzioni restano (Maiusc per deformare)
            var m = Math.max(Math.abs(f.sx / sx), Math.abs(f.sy / sy));
            f.sx = sx * m * (f.sx * sx < 0 ? -1 : 1);
            f.sy = sy * m * (f.sy * sy < 0 ? -1 : 1);
          }
        }
        render();
      },
      end: function () {}
    };
  }
  function transformDown(p, e) {
    if (!float) startTransform();
    if (!float) return null;
    var r = canvas.getBoundingClientRect(), m = { x: e.clientX - r.left, y: e.clientY - r.top };
    var h = handles().filter(function (q) { return Math.hypot(q.x - m.x, q.y - m.y) < 12; })[0];
    if (h) return dragFloat(p, "scale", h, e);
    var f = float, c = Math.cos(-f.a), s = Math.sin(-f.a), dx = (p.x - f.cx) * c - (p.y - f.cy) * s, dy = (p.x - f.cx) * s + (p.y - f.cy) * c;
    var inside = Math.abs(dx) <= Math.abs(f.w * f.sx / 2) && Math.abs(dy) <= Math.abs(f.h * f.sy / 2);
    return dragFloat(p, inside ? "move" : "rotate");
  }
  function endFloat(keep) {
    if (!float) return;
    var f = float;
    float = null;
    IE.overlay = null;
    // niente di spostato, ridimensionato o ruotato: non resta traccia nella cronologia (e il testo resta testo)
    var moved = f.sx !== 1 || f.sy !== 1 || f.a !== 0 || f.cx !== f.cx0 || f.cy !== f.cy0;
    if (keep && moved) {
      var p = IE.preview;
      f.l.canvas = p.canvas;
      f.l.mask = p.mask;
      f.l.x = p.x;
      f.l.y = p.y;
      IE.preview = null;
      commit();
    } else {
      IE.preview = null;
      IE.undo();
      IE.redoList = [];
    }
    IE.changed("transform");
  }

  /* ---------- ritaglia ---------- */
  var crop = null;
  IE.cropping = function () { return !!crop; };
  function cropOverlay(g) {
    if (!crop) return;
    var a = IE.toScreen({ x: crop.x, y: crop.y }), b = IE.toScreen({ x: crop.x + crop.w, y: crop.y + crop.h });
    var r = canvas.getBoundingClientRect();
    g.fillStyle = "rgba(0,0,0,0.6)";
    g.beginPath();
    g.rect(0, 0, r.width, r.height);
    g.rect(a.x, a.y, b.x - a.x, b.y - a.y);
    g.fill("evenodd");
    g.strokeStyle = "#fff";
    g.lineWidth = 1;
    g.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
    for (var i = 1; i < 3; i++) { // la regola dei terzi
      g.globalAlpha = 0.4;
      g.strokeRect(a.x + (b.x - a.x) * i / 3, a.y, 0, b.y - a.y);
      g.strokeRect(a.x, a.y + (b.y - a.y) * i / 3, b.x - a.x, 0);
    }
    g.globalAlpha = 1;
  }
  function cropDown(p) {
    var start = p;
    crop = { x: p.x, y: p.y, w: 0, h: 0 };
    IE.overlay = cropOverlay;
    return {
      move: function (q, e) {
        var w = q.x - start.x, h = q.y - start.y;
        if (e.shiftKey) { var m = Math.max(Math.abs(w), Math.abs(h)); w = w < 0 ? -m : m; h = h < 0 ? -m : m; }
        var x0 = IE.clamp(Math.round(Math.min(start.x, start.x + w)), 0, IE.doc.w), y0 = IE.clamp(Math.round(Math.min(start.y, start.y + h)), 0, IE.doc.h);
        crop = { x: x0, y: y0, w: IE.clamp(Math.round(Math.max(start.x, start.x + w)), 0, IE.doc.w) - x0, h: IE.clamp(Math.round(Math.max(start.y, start.y + h)), 0, IE.doc.h) - y0 };
        IE.paint();
      },
      end: function () {
        if (crop.w < 2 || crop.h < 2) { crop = null; IE.overlay = null; }
        IE.changed("transform");
        IE.paint();
      }
    };
  }
  IE.cropTo = function (b) {
    IE.remember();
    IE.doc.w = b.w;
    IE.doc.h = b.h;
    IE.doc.layers.forEach(function (l) {
      l.x -= b.x;
      l.y -= b.y;
      if (l.text) l.text = Object.assign({}, l.text, { x: l.text.x - b.x, y: l.text.y - b.y });
    });
    IE.sel = null;
    IE.fit();
    commit();
  };

  // Invio / Esc (e i due pulsanti "Applica" e "Annulla" a destra)
  IE.apply = function () {
    if (float) endFloat(true);
    else if (crop) { var b = crop; crop = null; IE.overlay = null; IE.cropTo(b); IE.changed("transform"); }
    else if (poly) polyEnd();
    else return false;
    return true;
  };
  IE.cancel = function () {
    if (float) endFloat(false);
    else if (crop || poly) { crop = poly = null; IE.overlay = null; IE.changed("transform"); IE.paint(); }
    else return false;
    return true;
  };

  /* ---------- sfumatura ---------- */
  function startGradient(p) {
    var q = p;
    IE.overlay = function (g) { preview(g, function (x) { x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(q.x, q.y); }); };
    return {
      move: function (v) { q = v; IE.paint(); },
      end: function () {
        IE.overlay = null;
        var len = Math.hypot(q.x - p.x, q.y - p.y);
        if (len < 2) return IE.paint();
        var c = IE.canvas(IE.doc.w, IE.doc.h), g = c.getContext("2d");
        var grad = o.gradient === "radial" ? g.createRadialGradient(p.x, p.y, 0, p.x, p.y, len) : g.createLinearGradient(p.x, p.y, q.x, q.y);
        var l = IE.active(), onMask = o.onMask && l.mask;
        if (onMask) { // sulla maschera sfuma da visibile a nascosto
          grad.addColorStop(0, "rgba(255,255,255,1)");
          grad.addColorStop(1, "rgba(255,255,255,0)");
          IE.remember();
          IE.cover(l);
          var m = IE.own(l, "mask").getContext("2d");
          g.fillStyle = grad;
          g.fillRect(0, 0, c.width, c.height);
          if (!IE.sel) m.clearRect(0, 0, l.mask.width, l.mask.height);
          else { m.globalCompositeOperation = "destination-out"; m.drawImage(IE.sel, -l.x, -l.y); m.globalCompositeOperation = "source-over"; }
          m.drawImage(IE.clipped(c), -l.x, -l.y);
          return commit();
        }
        grad.addColorStop(0, o.fg);
        grad.addColorStop(1, o.gradTo === "bg" ? o.bg : "rgba(" + rgb(o.fg).join(",") + ",0)");
        g.fillStyle = grad;
        g.fillRect(0, 0, c.width, c.height);
        IE.stamp(c);
      }
    };
  }

  /* ---------- forme: un livello nuovo, oppure unite, sottratte, intersecate con quello attivo ---------- */
  function startShape(p) {
    var q = p, shift = false;
    function path(g) {
      var w = q.x - p.x, h = q.y - p.y;
      if (shift && o.shape !== "line") { var m = Math.max(Math.abs(w), Math.abs(h)); w = w < 0 ? -m : m; h = h < 0 ? -m : m; }
      var cx = p.x + w / 2, cy = p.y + h / 2, rx = Math.abs(w) / 2, ry = Math.abs(h) / 2;
      g.beginPath();
      if (o.shape === "line") { g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); }
      else if (o.shape === "ellipse") g.ellipse(cx, cy, rx, ry, 0, 0, 6.2832);
      else if (o.shape === "rect") g.rect(p.x, p.y, w, h);
      else {
        var n = o.shape === "star" ? 10 : 3;
        for (var i = 0; i < n; i++) {
          var a = -Math.PI / 2 + i * 6.2832 / n, k = n === 10 && i % 2 ? 0.45 : 1;
          if (i) g.lineTo(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k);
          else g.moveTo(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k);
        }
        g.closePath();
      }
    }
    IE.overlay = function (g) { preview(g, path); };
    return {
      move: function (v, e) { q = v; shift = e.shiftKey; IE.paint(); },
      end: function () {
        IE.overlay = null;
        if (Math.hypot(q.x - p.x, q.y - p.y) < 3) return IE.paint();
        var c = IE.canvas(IE.doc.w, IE.doc.h), g = c.getContext("2d");
        path(g);
        if (o.shape === "line") {
          g.strokeStyle = o.fg;
          g.lineWidth = Math.max(1, o.strokeWidth || 5);
          g.lineCap = "round";
          g.stroke();
        } else {
          if (o.shapeFill) { g.fillStyle = o.fg; g.fill(); }
          if (o.strokeWidth || !o.shapeFill) {
            g.strokeStyle = o.shapeFill ? o.bg : o.fg;
            g.lineWidth = o.strokeWidth || 5;
            g.stroke();
          }
        }
        if (o.boolean === "new") {
          IE.addLayer(IE.layer(IE.t("ie.shape." + o.shape), c));
          return;
        }
        var l = IE.editable();
        if (!l) return IE.paint();
        IE.remember();
        l.text = null;
        IE.cover(l);
        var t = IE.own(l).getContext("2d");
        t.save();
        t.globalCompositeOperation = IE.BOOL[o.boolean];
        t.drawImage(c, -l.x, -l.y);
        t.restore();
        commit();
      }
    };
  }
  // le operazioni booleane, per le forme e per unire due livelli
  IE.BOOL = { union: "source-over", subtract: "destination-out", intersect: "destination-in", exclude: "xor" };

  IE.addLayer = function (layer) {
    IE.remember();
    IE.doc.layers.splice(IE.index() + 1, 0, layer);
    IE.doc.active = layer.id;
    IE.opts.onMask = false;
    commit();
  };

  /* ---------- testo ---------- */
  IE.drawText = function (t) {
    var c = IE.canvas(IE.doc.w, IE.doc.h), g = c.getContext("2d");
    var lines = t.str.split("\n"), lh = t.size * 1.2;
    g.font = (t.italic ? "italic " : "") + (t.bold ? "700 " : "400 ") + t.size + "px " + FONTS[t.font];
    var w = Math.max.apply(null, lines.map(function (s) { return g.measureText(s).width; }));
    // il foglio si allarga se il testo esce dall'immagine, così spostandolo non manca niente
    var W = Math.max(IE.doc.w, Math.ceil(t.x + w + t.size)), H = Math.max(IE.doc.h, Math.ceil(t.y + lines.length * lh + t.size));
    if (W > c.width || H > c.height) { c = IE.canvas(W, H); g = c.getContext("2d"); }
    g.font = (t.italic ? "italic " : "") + (t.bold ? "700 " : "400 ") + t.size + "px " + FONTS[t.font];
    g.fillStyle = t.color;
    g.textBaseline = "top";
    lines.forEach(function (s, i) { g.fillText(s, t.x, t.y + i * lh); });
    return c;
  };
  var writing = null; // { id, fresh }
  var box = document.getElementById("ie-textbox"), area = document.getElementById("ie-text");
  function textSync() {
    if (!writing) return;
    var l = IE.doc.layers.filter(function (x) { return x.id === writing.id; })[0];
    if (!l) return;
    l.text = Object.assign({}, l.text, { str: area.value, font: o.font, size: o.textSize, bold: o.bold, italic: o.italic, color: o.fg });
    var show = function () { l.canvas = IE.drawText(l.text); l.x = l.y = 0; l.name = area.value.split("\n")[0].slice(0, 30) || IE.t("ie.tool.text"); IE.redraw(); };
    show();
    if (document.fonts) document.fonts.load((o.bold ? "700 " : "") + o.textSize + "px " + FONTS[o.font], area.value).then(show);
  }
  IE.textSync = textSync;
  IE.textDone = function () {
    if (!writing) return;
    var w = writing;
    writing = null;
    box.hidden = true;
    if (!area.value.trim() && w.fresh) { IE.undo(); IE.redoList = []; return; }
    commit();
  };
  function textDown(p, e) {
    if (writing) { IE.textDone(); return null; }
    var hit = null;
    for (var i = IE.doc.layers.length - 1; i >= 0 && !hit; i--) {
      var l = IE.doc.layers[i];
      if (!l.text || !l.visible || l.locked) continue;
      var x = Math.floor(p.x - l.x), y = Math.floor(p.y - l.y);
      var b = IE.bounds(l.canvas);
      if (b && x >= b.x && y >= b.y && x <= b.x + b.w && y <= b.y + b.h) hit = l;
    }
    if (hit) {
      IE.remember();
      IE.doc.active = hit.id;
      o.font = hit.text.font;
      o.textSize = hit.text.size;
      o.bold = hit.text.bold;
      o.italic = hit.text.italic;
      o.fg = hit.text.color;
      writing = { id: hit.id };
      area.value = hit.text.str;
    } else {
      var nl = IE.layer(IE.t("ie.tool.text"), IE.canvas(IE.doc.w, IE.doc.h), { text: { str: "", x: Math.round(p.x), y: Math.round(p.y - o.textSize / 2) } });
      IE.addLayer(nl);
      writing = { id: nl.id, fresh: true };
      area.value = "";
    }
    box.hidden = false;
    var page = window.TFS_DEVICE.box();
    box.style.left = IE.clamp(e.clientX - page.x, 0, page.w - box.offsetWidth - 10) + "px";
    box.style.top = IE.clamp(e.clientY + 40, 0, window.innerHeight - box.offsetHeight - 10) + "px";
    IE.changed("layers");
    window.setTimeout(function () { area.focus(); }, 0);
    textSync();
    return null;
  }
  area.addEventListener("input", textSync);
  area.addEventListener("keydown", function (e) {
    if (e.key === "Escape" || (e.key === "Enter" && e.ctrlKey)) { e.preventDefault(); e.stopPropagation(); IE.textDone(); }
  });
  document.getElementById("ie-text-ok").addEventListener("click", IE.textDone);

  /* ---------- contagocce ---------- */
  function startPick(p, e) {
    var flat = IE.flat().getContext("2d");
    function pick(q, ev) {
      var x = IE.clamp(Math.floor(q.x), 0, IE.doc.w - 1), y = IE.clamp(Math.floor(q.y), 0, IE.doc.h - 1);
      var d = flat.getImageData(x, y, 1, 1).data;
      if (!d[3]) return;
      o[ev.altKey ? "bg" : "fg"] = hex(d);
      IE.changed("color");
    }
    pick(p, e);
    return { move: pick, end: function () {} };
  }

  /* ---------- mouse, penna, rotella ---------- */
  var drag = null, hover = null, spacePan = false;
  var SIZED = { brush: 1, pencil: 1, eraser: 1, clone: 1, retouch: 1, tone: 1 };

  function ring(g) {
    if (!hover || drag && drag.pan) return;
    var p = IE.toScreen(hover), r = Math.max(1, o.size * IE.scale() / 2);
    g.lineWidth = 1;
    g.beginPath();
    if (o.tool === "pencil") g.rect(p.x - r, p.y - r, r * 2, r * 2);
    else g.arc(p.x, p.y, r, 0, 6.2832);
    g.strokeStyle = "#000";
    g.stroke();
    g.beginPath();
    if (o.tool === "pencil") g.rect(p.x - r - 1, p.y - r - 1, r * 2 + 2, r * 2 + 2);
    else g.arc(p.x, p.y, r + 1, 0, 6.2832);
    g.strokeStyle = "#fff";
    g.stroke();
  }

  IE.setTool = function (tool) {
    IE.textDone();
    if (float && tool !== "transform") endFloat(true);
    crop = poly = null;
    IE.overlay = null;
    o.tool = tool;
    if (tool === "transform") startTransform();
    canvas.setAttribute("data-tool", tool);
    IE.changed("tool");
    IE.paint();
  };

  function down(p, e) {
    var t = o.tool;
    if (t === "move") return startMove(p);
    if (t === "transform") return transformDown(p, e);
    if (t === "crop") return cropDown(p);
    if (t === "rect" || t === "ellipse" || t === "lasso") return startMarquee(t, p, e);
    if (t === "polygon") { polyClick(p, e); return null; }
    if (t === "wand") {
      var r = region(p);
      if (r) { IE.select(function (g) { softly(g); g.drawImage(r, 0, 0); }, modeOf(e)); IE.save(); }
      return null;
    }
    if (t === "clone" && e.altKey) { cloneSource = p; cloneOffset = null; IE.toast("ie.cloneSet"); return null; }
    if (t === "brush" || t === "pencil" || t === "eraser" || t === "clone") return startPaint(t, p, e);
    if (t === "retouch") return startRetouch(o.retouch, p);
    if (t === "tone") return startRetouch(o.tone, p);
    if (t === "fill") {
      var z = region(p);
      if (z) {
        var zg = z.getContext("2d");
        zg.globalCompositeOperation = "source-in";
        zg.fillStyle = o.fg;
        zg.fillRect(0, 0, z.width, z.height);
        IE.stamp(z);
      }
      return null;
    }
    if (t === "gradient") return startGradient(p);
    if (t === "shape") return startShape(p);
    if (t === "text") return textDown(p, e);
    if (t === "picker") return startPick(p, e);
    if (t === "zoom") { IE.zoomAt(e.altKey ? 1 / 1.5 : 1.5, e); return null; }
    return null;
  }

  canvas.addEventListener("pointerdown", function (e) {
    if (!page.classList.contains("is-editing") || e.button === 2 || IE.busy) return;
    e.preventDefault();
    if (document.activeElement && document.activeElement !== document.body && document.activeElement !== area) document.activeElement.blur();
    canvas.setPointerCapture(e.pointerId);
    // si sposta la vista con lo strumento Mano, il tasto centrale o Ctrl + trascina
    if (o.tool === "hand" || e.button === 1 || e.ctrlKey || e.metaKey) {
      var x = e.clientX - IE.view.x, y = e.clientY - IE.view.y;
      drag = { pan: true, move: function (q, ev) { IE.view.x = ev.clientX - x; IE.view.y = ev.clientY - y; IE.paint(); }, end: function () {} };
      return;
    }
    drag = down(IE.toDoc(e), e);
  });
  canvas.addEventListener("pointermove", function (e) {
    hover = IE.toDoc(e);
    var pos = document.getElementById("ie-pos");
    pos.textContent = Math.floor(hover.x) + " × " + Math.floor(hover.y) + "  ·  " + IE.doc.w + " × " + IE.doc.h + "  ·  " + Math.round(IE.scale() * 100) + "%";
    if (drag) {
      var list = !drag.pan && e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      (list.length ? list : [e]).forEach(function (ev) { drag.move(IE.toDoc(ev), ev.pointerType ? ev : e); });
    }
    if (poly) { poly.hover = hover; IE.paint(); }
    if (page.classList.contains("is-editing") && SIZED[o.tool] && !float && !crop) { IE.overlay = ring; IE.paint(); }
  });
  canvas.addEventListener("pointerleave", function () { hover = null; if (IE.overlay === ring) { IE.overlay = null; IE.paint(); } });
  ["pointerup", "pointercancel"].forEach(function (type) {
    canvas.addEventListener(type, function () {
      var d = drag;
      drag = null;
      if (d) d.end();
    });
  });
  canvas.addEventListener("dblclick", function () { if (poly) polyEnd(); else if (float || crop) IE.apply(); });
  canvas.addEventListener("wheel", function (e) {
    if (!page.classList.contains("is-editing")) return;
    e.preventDefault();
    var up = e.deltaY + e.deltaX < 0;
    if (e.ctrlKey || e.metaKey) { IE.bumpSize(up ? 1 : -1); return; }
    if (e.shiftKey) { o.opacity = IE.clamp(o.opacity + (up ? 5 : -5), 1, 100); IE.changed("tool"); return; }
    IE.zoomAt(up ? 1.15 : 1 / 1.15, e);
  }, { passive: false });
  IE.bumpSize = function (dir) {
    o.size = IE.clamp(Math.round(o.size + dir * Math.max(1, o.size * 0.15)), 1, 500);
    IE.changed("tool");
    IE.paint();
  };
})();
