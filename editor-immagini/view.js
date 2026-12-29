/* Editor di immagini, quello che si vede: l'immagine con lo zoom, la scacchiera della trasparenza,
   il contorno tratteggiato della selezione, le maniglie di Trasforma e Ritaglia, il cerchio del pennello. */
(function () {
  "use strict";
  var IE = window.IE;
  if (!IE) return;

  var canvas = document.getElementById("ie-canvas");
  var g = canvas.getContext("2d");
  var view = IE.view = { z: 1, x: 0, y: 0 }; // z = ingrandimento rispetto a "tutta dentro"
  IE.overlay = null; // funzione dello strumento in mano che disegna sopra
  IE.canvasEl = canvas;

  var shown = null, stale = true, queued = false, ants = null, antsFor = null, pattern = null, dash = 0;

  IE.scale = function () {
    var r = canvas.getBoundingClientRect(), m = document.getElementById("page").classList.contains("is-editing") ? 40 : 4;
    return Math.max(0.01, Math.min((r.width - m) / IE.doc.w, (r.height - m) / IE.doc.h)) * view.z;
  };
  IE.origin = function () {
    var r = canvas.getBoundingClientRect(), s = IE.scale();
    return { x: (r.width - IE.doc.w * s) / 2 + view.x, y: (r.height - IE.doc.h * s) / 2 + view.y };
  };
  IE.toDoc = function (e) {
    var r = canvas.getBoundingClientRect(), s = IE.scale(), o = IE.origin();
    return { x: (e.clientX - r.left - o.x) / s, y: (e.clientY - r.top - o.y) / s };
  };
  IE.toScreen = function (p) {
    var s = IE.scale(), o = IE.origin();
    return { x: o.x + p.x * s, y: o.y + p.y * s };
  };
  IE.fit = function () { view.z = 1; view.x = view.y = 0; IE.paint(); };
  IE.zoomAt = function (factor, e) {
    var r = canvas.getBoundingClientRect();
    var mx = e ? e.clientX - r.left : r.width / 2, my = e ? e.clientY - r.top : r.height / 2;
    var p = IE.toDoc({ clientX: r.left + mx, clientY: r.top + my });
    view.z = IE.clamp(view.z * factor, 0.1, 40);
    var s = IE.scale();
    view.x = mx - p.x * s - (r.width - IE.doc.w * s) / 2;
    view.y = my - p.y * s - (r.height - IE.doc.h * s) / 2;
    IE.paint();
  };

  // redraw: l'immagine è cambiata; paint: è cambiato solo il modo di vederla
  IE.redraw = function () { stale = true; IE.paint(); };
  IE.paint = function () {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(draw);
  };

  function checker() {
    if (pattern) return pattern;
    var c = IE.canvas(20, 20), x = c.getContext("2d");
    x.fillStyle = "#cfcfcf";
    x.fillRect(0, 0, 20, 20);
    x.fillStyle = "#8f8f8f";
    x.fillRect(0, 0, 10, 10);
    x.fillRect(10, 10, 10, 10);
    pattern = g.createPattern(c, "repeat");
    return pattern;
  }

  // il contorno della selezione: i lati tra un punto scelto e uno no (su una copia ridotta, per essere veloci)
  function outline() {
    if (antsFor === IE.sel) return ants;
    antsFor = IE.sel;
    ants = null;
    if (!IE.sel) return null;
    var k = Math.min(1, 1200 / Math.max(IE.sel.width, IE.sel.height));
    var c = IE.canvas(IE.sel.width * k, IE.sel.height * k), x = c.getContext("2d");
    x.drawImage(IE.sel, 0, 0, c.width, c.height);
    var w = c.width, h = c.height, a = x.getImageData(0, 0, w, h).data, p = new Path2D();
    function on(i, j) { return i >= 0 && j >= 0 && i < w && j < h && a[(j * w + i) * 4 + 3] > 127; }
    var i, j, start;
    for (j = 0; j <= h; j++) {
      for (start = -1, i = 0; i <= w; i++) {
        if (i < w && on(i, j) !== on(i, j - 1)) { if (start < 0) start = i; }
        else if (start >= 0) { p.moveTo(start / k, j / k); p.lineTo(i / k, j / k); start = -1; }
      }
    }
    for (i = 0; i <= w; i++) {
      for (start = -1, j = 0; j <= h; j++) {
        if (j < h && on(i, j) !== on(i - 1, j)) { if (start < 0) start = j; }
        else if (start >= 0) { p.moveTo(i / k, start / k); p.lineTo(i / k, j / k); start = -1; }
      }
    }
    ants = p;
    return p;
  }

  function draw() {
    queued = false;
    if (!IE.doc) return;
    var r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    var W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
    if (!W || !H) return;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; pattern = null; }
    if (stale || !shown || shown.width !== IE.doc.w || shown.height !== IE.doc.h) {
      if (!shown || shown.width !== IE.doc.w || shown.height !== IE.doc.h) shown = IE.canvas(IE.doc.w, IE.doc.h);
      IE.composite(shown);
      stale = false;
    }
    var s = IE.scale(), o = IE.origin(), w = IE.doc.w * s, h = IE.doc.h * s;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, r.width, r.height);
    g.fillStyle = checker();
    g.fillRect(o.x, o.y, w, h);
    g.imageSmoothingEnabled = s < 3;
    g.drawImage(shown, o.x, o.y, w, h);
    g.strokeStyle = "rgba(128,128,128,0.8)";
    g.lineWidth = 2;
    g.strokeRect(o.x - 1, o.y - 1, w + 2, h + 2);
    var path = outline();
    if (path) {
      g.save();
      g.translate(o.x, o.y);
      g.scale(s, s);
      g.lineWidth = 1 / s;
      g.strokeStyle = "#000";
      g.stroke(path);
      g.strokeStyle = "#fff";
      g.setLineDash([4 / s, 4 / s]);
      g.lineDashOffset = -dash / s;
      g.stroke(path);
      g.restore();
    }
    if (IE.overlay) {
      g.save();
      IE.overlay(g);
      g.restore();
    }
  }

  window.setInterval(function () { if (IE.sel && !document.hidden) { dash = (dash + 1) % 8; IE.paint(); } }, 120);
  if (window.ResizeObserver) new ResizeObserver(function () { IE.paint(); }).observe(canvas);
})();
