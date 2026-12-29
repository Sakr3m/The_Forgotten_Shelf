/* Editor di immagini: regolazioni, filtri, effetti del livello e le finestrelle con le barre (anteprima dal vivo). */
(function () {
  "use strict";
  var IE = window.IE;
  if (!IE) return;
  var clamp = IE.clamp;

  /* ---------- regolazioni pixel per pixel ---------- */
  function each(d, fn) {
    var p = [0, 0, 0];
    for (var i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      p[0] = d[i]; p[1] = d[i + 1]; p[2] = d[i + 2];
      fn(p);
      d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2];
    }
  }
  function table(d, r, g, b) {
    for (var i = 0; i < d.length; i += 4) { d[i] = r[d[i]]; d[i + 1] = g[d[i + 1]]; d[i + 2] = b[d[i + 2]]; }
  }
  function lut(fn) {
    var t = new Uint8ClampedArray(256);
    for (var i = 0; i < 256; i++) t[i] = fn(i);
    return t;
  }
  function lum(p) { return p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11; }

  // la curva: passa per i punti scelti senza fare onde (spline monotona)
  function curve(pts) {
    var n = pts.length, dx = [], m = [], t = [];
    for (var i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0] || 1; m[i] = (pts[i + 1][1] - pts[i][1]) / dx[i]; }
    t[0] = m[0];
    for (i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
    t[n - 1] = m[n - 2];
    return lut(function (x) {
      if (x <= pts[0][0]) return pts[0][1];
      if (x >= pts[n - 1][0]) return pts[n - 1][1];
      var k = 0;
      while (x > pts[k + 1][0]) k++;
      var h = dx[k], s = (x - pts[k][0]) / h, s2 = s * s, s3 = s2 * s;
      return (2 * s3 - 3 * s2 + 1) * pts[k][1] + (s3 - 2 * s2 + s) * h * t[k] + (-2 * s3 + 3 * s2) * pts[k + 1][1] + (s3 - s2) * h * t[k + 1];
    });
  }

  // controlli: [nome, minimo, massimo, partenza]
  var A = IE.ADJUST = {
    brightness: { c: [["brightness", -100, 100, 0], ["contrast", -100, 100, 0]], f: function (d, v) {
      var k = (100 + v.contrast) / 100; k = v.contrast > 0 ? 1 / (1 - v.contrast / 101) : k;
      var t = lut(function (x) { return (x + v.brightness * 1.27 - 128) * k + 128; });
      table(d, t, t, t);
    } },
    levels: { c: [["inBlack", 0, 253, 0], ["gamma", 10, 300, 100], ["inWhite", 2, 255, 255], ["outBlack", 0, 255, 0], ["outWhite", 0, 255, 255]], f: function (d, v) {
      var t = lut(function (x) {
        var y = clamp((x - v.inBlack) / Math.max(1, v.inWhite - v.inBlack), 0, 1);
        return v.outBlack + Math.pow(y, 100 / v.gamma) * (v.outWhite - v.outBlack);
      });
      table(d, t, t, t);
    } },
    curves: { curves: true, c: [], f: function (d, v) {
      var all = curve(v.curves.rgb), ch = ["r", "g", "b"].map(function (k) { var one = curve(v.curves[k]); return lut(function (x) { return all[one[x]]; }); });
      table(d, ch[0], ch[1], ch[2]);
    } },
    exposure: { c: [["exposure", -300, 300, 0], ["gamma", 10, 300, 100]], f: function (d, v) {
      var t = lut(function (x) { return Math.pow(clamp(x / 255 * Math.pow(2, v.exposure / 100), 0, 1), 100 / v.gamma) * 255; });
      table(d, t, t, t);
    } },
    hue: { c: [["hue", -180, 180, 0], ["saturation", -100, 100, 0], ["lightness", -100, 100, 0]], f: function (d, v) {
      var a = v.hue * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), sat = 1 + v.saturation / 100, L = v.lightness / 100;
      var m = [0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928,
        0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283,
        0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072];
      each(d, function (p) {
        var r = p[0] * m[0] + p[1] * m[1] + p[2] * m[2], g = p[0] * m[3] + p[1] * m[4] + p[2] * m[5], b = p[0] * m[6] + p[1] * m[7] + p[2] * m[8];
        var y = r * 0.3 + g * 0.59 + b * 0.11;
        r = y + (r - y) * sat; g = y + (g - y) * sat; b = y + (b - y) * sat;
        p[0] = L > 0 ? r + (255 - r) * L : r * (1 + L);
        p[1] = L > 0 ? g + (255 - g) * L : g * (1 + L);
        p[2] = L > 0 ? b + (255 - b) * L : b * (1 + L);
      });
    } },
    vibrance: { c: [["vibrance", -100, 100, 0]], f: function (d, v) {
      each(d, function (p) {
        var max = Math.max(p[0], p[1], p[2]), min = Math.min(p[0], p[1], p[2]), k = v.vibrance / 100 * (1 - (max - min) / 255), y = lum(p);
        for (var i = 0; i < 3; i++) p[i] = y + (p[i] - y) * (1 + k);
      });
    } },
    balance: { c: [["cyanRed", -100, 100, 0], ["magentaGreen", -100, 100, 0], ["yellowBlue", -100, 100, 0]], f: function (d, v) {
      function t(k) { return lut(function (x) { return x + k * 0.7 * (1 - Math.abs(x - 128) / 160); }); }
      table(d, t(v.cyanRed), t(v.magentaGreen), t(v.yellowBlue));
    } },
    temperature: { c: [["temperature", -100, 100, 0], ["tint", -100, 100, 0]], f: function (d, v) {
      function t(k) { return lut(function (x) { return x * (1 + k / 300); }); }
      table(d, t(v.temperature + v.tint / 2), t(-v.tint), t(-v.temperature + v.tint / 2));
    } },
    bw: { c: [["red", 0, 100, 30], ["green", 0, 100, 59], ["blue", 0, 100, 11]], f: function (d, v) {
      var s = v.red + v.green + v.blue || 1;
      each(d, function (p) { p[0] = p[1] = p[2] = (p[0] * v.red + p[1] * v.green + p[2] * v.blue) / s; });
    } },
    sepia: { c: [["amount", 0, 100, 100]], f: function (d, v) {
      var k = v.amount / 100;
      each(d, function (p) {
        var y = lum(p);
        p[0] += (y * 1.07 + 20 - p[0]) * k;
        p[1] += (y * 0.95 + 8 - p[1]) * k;
        p[2] += (y * 0.74 - p[2]) * k;
      });
    } },
    invert: { now: true, c: [], f: function (d) { var t = lut(function (x) { return 255 - x; }); table(d, t, t, t); } },
    auto: { now: true, c: [], f: function (d) { // livelli automatici: scarta lo 0,5% più scuro e più chiaro di ogni colore
      var luts = [0, 1, 2].map(function (k) {
        var h = new Uint32Array(256), n = 0;
        for (var i = 0; i < d.length; i += 4) if (d[i + 3]) { h[d[i + k]]++; n++; }
        var lo = 0, hi = 255, sum = 0;
        while (lo < 255 && (sum += h[lo]) <= n * 0.005) lo++;
        sum = 0;
        while (hi > 0 && (sum += h[hi]) <= n * 0.005) hi--;
        return lut(function (x) { return hi > lo ? (x - lo) * 255 / (hi - lo) : x; });
      });
      table(d, luts[0], luts[1], luts[2]);
    } },
    threshold: { c: [["level", 1, 255, 128]], f: function (d, v) { each(d, function (p) { p[0] = p[1] = p[2] = lum(p) >= v.level ? 255 : 0; }); } },
    posterize: { c: [["steps", 2, 32, 4]], f: function (d, v) {
      var t = lut(function (x) { return Math.round(Math.round(x / 255 * (v.steps - 1)) * 255 / (v.steps - 1)); });
      table(d, t, t, t);
    } }
  };

  /* ---------- filtri: ricevono il canvas e ne restituiscono uno nuovo ---------- */
  function withData(src, fn) {
    var c = IE.copy(src), g = c.getContext("2d"), img = g.getImageData(0, 0, c.width, c.height);
    fn(img.data, c.width, c.height);
    g.putImageData(img, 0, 0);
    return c;
  }
  // sfocatura che non schiarisce i bordi: si allargano i pixel del bordo prima di sfocare
  function blurred(src, r) {
    var p = Math.ceil(r * 2), w = src.width, h = src.height, big = IE.canvas(w + p * 2, h + p * 2), g = big.getContext("2d");
    g.drawImage(src, p, p);
    g.drawImage(src, 0, 0, w, 1, p, 0, w, p);
    g.drawImage(src, 0, h - 1, w, 1, p, h + p, w, p);
    g.drawImage(src, 0, 0, 1, h, 0, p, p, h);
    g.drawImage(src, w - 1, 0, 1, h, w + p, p, p, h);
    var c = IE.canvas(w, h), x = c.getContext("2d");
    x.filter = "blur(" + r + "px)";
    x.drawImage(big, -p, -p);
    return c;
  }
  function kernel(d, w, h, k, bias, amount) {
    var s = new Uint8ClampedArray(d);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var i = (y * w + x) * 4;
      for (var c = 0; c < 3; c++) {
        var v = 0;
        for (var j = -1; j <= 1; j++) for (var n = -1; n <= 1; n++) {
          var m = k[(j + 1) * 3 + n + 1];
          if (m) v += s[(clamp(y + j, 0, h - 1) * w + clamp(x + n, 0, w - 1)) * 4 + c] * m;
        }
        d[i + c] = s[i + c] + (v + bias - s[i + c]) * amount;
      }
    }
  }
  var F = IE.FILTERS = {
    blur: { c: [["radius", 1, 100, 8]], f: function (src, v) { return blurred(src, v.radius); } },
    motion: { c: [["distance", 2, 200, 30], ["angle", -180, 180, 0]], f: function (src, v) {
      var c = IE.canvas(src.width, src.height), g = c.getContext("2d"), a = v.angle * Math.PI / 180, n = Math.min(60, v.distance);
      g.globalCompositeOperation = "lighter";
      g.globalAlpha = 1 / n;
      for (var i = 0; i < n; i++) {
        var t = (i / (n - 1) - 0.5) * v.distance;
        g.drawImage(src, Math.cos(a) * t, Math.sin(a) * t);
      }
      return c;
    } },
    sharpen: { c: [["amount", 0, 300, 100], ["radius", 1, 20, 2]], f: function (src, v) {
      var soft = blurred(src, v.radius).getContext("2d").getImageData(0, 0, src.width, src.height).data, k = v.amount / 100;
      return withData(src, function (d) {
        for (var i = 0; i < d.length; i += 4) for (var c = 0; c < 3; c++) d[i + c] += (d[i + c] - soft[i + c]) * k;
      });
    } },
    denoise: { c: [["amount", 0, 100, 50]], f: function (src, v) {
      return withData(src, function (d, w, h) {
        var s = new Uint8ClampedArray(d), k = v.amount / 100, a = new Array(9);
        for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) for (var c = 0; c < 3; c++) {
          var i = (y * w + x) * 4 + c, n = 0;
          for (var j = -1; j <= 1; j++) for (var m = -1; m <= 1; m++) a[n++] = s[i + (j * w + m) * 4];
          a.sort(function (p, q) { return p - q; });
          d[i] = s[i] + (a[4] - s[i]) * k;
        }
      });
    } },
    noise: { c: [["amount", 0, 100, 20]], f: function (src, v) {
      return withData(src, function (d) {
        var seed = 1;
        for (var i = 0; i < d.length; i += 4) {
          seed = (seed * 16807) % 2147483647;
          var n = (seed / 2147483647 - 0.5) * v.amount * 2.55;
          d[i] += n; d[i + 1] += n; d[i + 2] += n;
        }
      });
    } },
    pixelate: { c: [["block", 2, 100, 12]], f: function (src, v) {
      var small = IE.canvas(src.width / v.block, src.height / v.block), c = IE.canvas(src.width, src.height), g = c.getContext("2d");
      small.getContext("2d").drawImage(src, 0, 0, small.width, small.height);
      g.imageSmoothingEnabled = false;
      g.drawImage(small, 0, 0, c.width, c.height);
      return c;
    } },
    emboss: { c: [["amount", 0, 100, 100]], f: function (src, v) {
      return withData(src, function (d, w, h) { kernel(d, w, h, [-2, -1, 0, -1, 1, 1, 0, 1, 2], 0, v.amount / 100); });
    } },
    edges: { c: [["amount", 0, 100, 100]], f: function (src, v) {
      return withData(src, function (d, w, h) { kernel(d, w, h, [-1, -1, -1, -1, 8, -1, -1, -1, -1], 0, v.amount / 100); });
    } },
    vignette: { c: [["amount", 0, 100, 60], ["extent", 10, 100, 60]], f: function (src, v) {
      var c = IE.copy(src), g = c.getContext("2d"), r = Math.hypot(c.width, c.height) / 2;
      var grad = g.createRadialGradient(c.width / 2, c.height / 2, r * (1 - v.extent / 100), c.width / 2, c.height / 2, r);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, "rgba(0,0,0," + v.amount / 100 + ")");
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = grad;
      g.fillRect(0, 0, c.width, c.height);
      return c;
    } }
  };

  // applica al livello, solo dentro la selezione
  function process(l, def, v, filter) {
    var out = filter ? def.f(l.canvas, v) : withData(l.canvas, function (d) { def.f(d, v); });
    if (IE.sel) {
      var g = out.getContext("2d");
      g.globalCompositeOperation = "destination-in";
      g.drawImage(IE.sel, -l.x, -l.y);
      var rest = IE.copy(l.canvas), r = rest.getContext("2d");
      r.globalCompositeOperation = "destination-out";
      r.drawImage(IE.sel, -l.x, -l.y);
      r.globalCompositeOperation = "lighter";
      r.drawImage(out, 0, 0);
      return rest;
    }
    return out;
  }

  /* ---------- la finestrella ---------- */
  var box = document.getElementById("ie-dialog");
  var title = document.getElementById("ie-dialog-title");
  var body = document.getElementById("ie-dialog-body");
  var current = null, pending = 0;

  function close(accepted) {
    window.clearTimeout(pending);
    if (current && current.cancel && accepted !== true) current.cancel(); // annullando, tutto torna com'era
    box.hidden = true;
    current = null;
    IE.busy = false;
    IE.preview = null;
    IE.redraw();
    IE.changed("dialog");
  }
  // spec: { title, controls, values, preview(v), ok(v) }
  function open(spec) {
    IE.textDone();
    IE.cancel();
    close();
    current = spec;
    IE.busy = true;
    title.textContent = IE.t(spec.title);
    body.textContent = "";
    box.hidden = false;
    spec.build(body);
    document.getElementById("ie-dialog-ok").focus({ preventScroll: true });
  }
  function refresh() {
    window.clearTimeout(pending);
    pending = window.setTimeout(function () {
      if (current && current.preview) { current.preview(); IE.redraw(); }
    }, 60);
  }
  IE.dialog = { open: open, close: close, refresh: refresh, isOpen: function () { return !box.hidden; } };
  document.getElementById("ie-dialog-ok").addEventListener("click", function () {
    var s = current;
    if (!s) return;
    close(true);
    s.ok();
  });
  document.getElementById("ie-dialog-no").addEventListener("click", function () { close(); });
  box.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
  });
  // la finestrella si trascina dal titolo
  title.addEventListener("pointerdown", function (e) {
    var x = e.clientX - box.offsetLeft, y = e.clientY - box.offsetTop;
    function move(ev) { box.style.left = ev.clientX - x + "px"; box.style.top = ev.clientY - y + "px"; box.style.transform = "none"; }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", function () { window.removeEventListener("pointermove", move); }, { once: true });
  });

  // una riga con nome, barra e numero
  IE.slider = function (parent, key, min, max, value, onInput) {
    var row = parent.appendChild(document.createElement("label"));
    row.className = "ie__slider";
    var name = row.appendChild(document.createElement("span"));
    name.setAttribute("data-i18n", "ie.p." + key);
    name.textContent = IE.t("ie.p." + key);
    var num = row.appendChild(document.createElement("output"));
    var input = row.appendChild(document.createElement("input"));
    input.type = "range";
    input.className = "sizebar__range";
    input.min = min;
    input.max = max;
    input.value = value;
    num.textContent = value;
    input.addEventListener("input", function () { num.textContent = input.value; onInput(+input.value); });
    return input;
  };

  function curveEditor(parent, curves) {
    var channel = "rgb";
    var row = parent.appendChild(document.createElement("div"));
    row.className = "ie__row";
    var colors = { rgb: "#ffffff", r: "#ff6b6b", g: "#6bdc7a", b: "#6ba8ff" };
    ["rgb", "r", "g", "b"].forEach(function (k) {
      var b = row.appendChild(document.createElement("button"));
      b.type = "button";
      b.className = "ie__chip";
      b.textContent = k.toUpperCase();
      b.setAttribute("aria-pressed", k === channel ? "true" : "false");
      b.addEventListener("click", function () {
        channel = k;
        Array.prototype.forEach.call(row.children, function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        draw();
      });
    });
    var c = parent.appendChild(document.createElement("canvas"));
    c.className = "ie__curve";
    c.width = c.height = 256;
    var g = c.getContext("2d");
    function draw() {
      var pts = curves[channel], t = curve(pts);
      g.clearRect(0, 0, 256, 256);
      g.strokeStyle = "rgba(255,255,255,0.15)";
      g.lineWidth = 1;
      g.beginPath();
      for (var i = 0; i <= 4; i++) { g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.moveTo(0, i * 64); g.lineTo(256, i * 64); }
      g.stroke();
      g.strokeStyle = colors[channel];
      g.lineWidth = 2;
      g.beginPath();
      for (var x = 0; x < 256; x++) g.lineTo(x, 255 - t[x]);
      g.stroke();
      g.fillStyle = colors[channel];
      pts.forEach(function (p) { g.beginPath(); g.arc(p[0], 255 - p[1], 5, 0, 6.2832); g.fill(); });
    }
    function at(e) {
      var r = c.getBoundingClientRect();
      return [clamp(Math.round((e.clientX - r.left) / r.width * 255), 0, 255), clamp(Math.round(255 - (e.clientY - r.top) / r.height * 255), 0, 255)];
    }
    // si trascina un punto (o se ne crea uno); portandolo fuori dal quadrato si toglie
    c.addEventListener("pointerdown", function (e) {
      c.setPointerCapture(e.pointerId);
      var p = at(e), pts = curves[channel], i = -1;
      pts.forEach(function (q, j) { if (Math.abs(q[0] - p[0]) < 10 && Math.abs(q[1] - p[1]) < 20) i = j; });
      if (i < 0) { pts.push(p); pts.sort(function (a, b) { return a[0] - b[0]; }); i = pts.indexOf(p); }
      var end = i === 0 || i === pts.length - 1, point = pts[i];
      function move(ev) {
        var q = at(ev), r = c.getBoundingClientRect(), j = pts.indexOf(point);
        var out = ev.clientY < r.top - 30 || ev.clientY > r.bottom + 30;
        if (out && !end) { if (j >= 0) pts.splice(j, 1); }
        else {
          if (j < 0) { pts.push(point); pts.sort(function (a, b) { return a[0] - b[0]; }); j = pts.indexOf(point); }
          point[0] = clamp(q[0], j ? pts[j - 1][0] + 1 : 0, j < pts.length - 1 ? pts[j + 1][0] - 1 : 255);
          point[1] = q[1];
        }
        draw();
        refresh();
      }
      c.onpointermove = move;
      c.onpointerup = function () { c.onpointermove = null; };
      move(e);
    });
    draw();
  }

  // regolazione o filtro dal menu
  IE.run = function (kind, name) {
    var def = kind === "filter" ? F[name] : A[name], l = IE.editable();
    if (!l) return;
    var v = {};
    def.c.forEach(function (c) { v[c[0]] = c[3]; });
    if (def.curves) v.curves = { rgb: [[0, 0], [255, 255]], r: [[0, 0], [255, 255]], g: [[0, 0], [255, 255]], b: [[0, 0], [255, 255]] };
    function apply() {
      IE.remember();
      l.text = null;
      l.canvas = process(l, def, v, kind === "filter");
      IE.commit();
    }
    if (def.now) return apply();
    open({
      title: "ie." + (kind === "filter" ? "f." : "a.") + name,
      build: function (body) {
        if (def.curves) curveEditor(body, v.curves);
        def.c.forEach(function (c) { IE.slider(body, c[0], c[1], c[2], c[3], function (x) { v[c[0]] = x; refresh(); }); });
        refresh();
      },
      preview: function () { IE.preview = { id: l.id, canvas: process(l, def, v, kind === "filter"), x: l.x, y: l.y }; },
      ok: apply
    });
  };

  /* ---------- effetti del livello: ombra, bagliore, contorno ---------- */
  IE.effect = function (name) {
    var l = IE.active();
    var DEF = { shadow: { dx: 10, dy: 10, blur: 10, color: "#000000" }, glow: { blur: 15, color: "#ffe27a" }, stroke: { size: 5, color: "#000000" } };
    if (name === "none") {
      if (!l.fx) return;
      IE.remember();
      l.fx = null;
      return IE.commit();
    }
    var before = l.fx, v = Object.assign({}, DEF[name], before && before[name]);
    function fx() { var o = Object.assign({}, before); o[name] = Object.assign({}, v); return o; }
    open({
      title: "ie.fx." + name,
      build: function (body) {
        Object.keys(v).forEach(function (k) {
          if (k === "color") {
            var row = body.appendChild(document.createElement("label"));
            row.className = "ie__slider ie__slider--color";
            var s = row.appendChild(document.createElement("span"));
            s.textContent = IE.t("ie.p.color");
            var input = row.appendChild(document.createElement("input"));
            input.type = "color";
            input.value = v.color;
            input.addEventListener("input", function () { v.color = input.value; refresh(); });
          } else IE.slider(body, k, k === "dx" || k === "dy" ? -100 : 1, k === "size" ? 50 : 100, v[k], function (x) { v[k] = x; refresh(); });
        });
        refresh();
      },
      preview: function () { l.fx = fx(); },
      cancel: function () { l.fx = before; },
      ok: function () {
        var next = fx();
        l.fx = before;
        IE.remember();
        l.fx = next;
        IE.commit();
      }
    });
  };
})();
