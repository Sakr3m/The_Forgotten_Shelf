/* Impaginatore Manga: ingrandimento del foglio in Modifica.
   La tela mostra il pezzo di tavola che si sta guardando: grande quanto la tavola, finché c'è posto, poi quanto il riquadro. */
(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var M = window.TFS_MANGA;
  var MAX = 6;
  var W = M.W; // larghezza della tavola che si sta guardando (doppia o singola)
  var z = 1, x = 0, y = 0, s = 1; // ingrandimento, angolo in alto a sinistra (in unità della tavola), pixel per unità

  function clamp(cw, ch) {
    x = Math.max(0, Math.min(W - cw / s, x));
    y = Math.max(0, Math.min(M.H - ch / s, y));
  }

  function fit(canvas, holder) {
    var w = holder.clientWidth, h = holder.clientHeight;
    var k = Math.min(w / W, h / M.H);
    if (!(k > 0)) return;
    s = k * z;
    var cw = Math.min(w, Math.floor(W * s)), ch = Math.min(h, Math.floor(M.H * s));
    canvas.style.width = cw + "px";
    canvas.style.height = ch + "px";
    var dpr = Math.min(window.TFS_DEVICE.isTablet ? 1.5 : 2, window.devicePixelRatio || 1); // sul tablet la tela pesa meno
    canvas.width = Math.floor(cw * dpr);
    canvas.height = Math.floor(ch * dpr);
    clamp(cw, ch);
  }

  // il contesto disegna in unità della tavola
  function apply(g, canvas) {
    var k = s * canvas.width / (parseFloat(canvas.style.width) || canvas.width);
    g.setTransform(k, 0, 0, k, -x * k, -y * k);
  }

  // dal punto dello schermo al punto della tavola
  function point(canvas, cx, cy) {
    var r = canvas.getBoundingClientRect(), f = (parseFloat(canvas.style.width) || r.width) / r.width / s;
    return [x + (cx - r.left) * f, y + (cy - r.top) * f];
  }

  // ingrandisce tenendo fermo il punto sotto (cx, cy); senza punto, il centro
  function zoomAt(canvas, holder, factor, cx, cy) {
    var r = canvas.getBoundingClientRect();
    if (cx === undefined) { cx = r.left + r.width / 2; cy = r.top + r.height / 2; }
    var p = point(canvas, cx, cy);
    z = Math.max(1, Math.min(MAX, z * factor));
    if (z < 1.001) z = 1;
    fit(canvas, holder);
    r = canvas.getBoundingClientRect();
    x = p[0] - (cx - r.left) / s;
    y = p[1] - (cy - r.top) / s;
    clamp(r.width, r.height);
  }

  function pan(canvas, dx, dy) { // dx, dy in pixel dello schermo
    x -= dx / s;
    y -= dy / s;
    clamp(parseFloat(canvas.style.width), parseFloat(canvas.style.height));
  }

  window.TFS_MANGA_VIEW = {
    fit: fit,
    width: function (v) { W = v; },
    apply: apply,
    point: point,
    zoomAt: zoomAt,
    pan: pan,
    // a una scala data (pixel per unità della tavola), tenendo fermo il centro
    scaleTo: function (canvas, holder, want) {
      var k = Math.min(holder.clientWidth / W, holder.clientHeight / M.H);
      if (k > 0) zoomAt(canvas, holder, Math.max(1, Math.min(MAX, want / k)) / z);
    },
    reset: function () { z = 1; x = 0; y = 0; },
    zoom: function () { return z; },
    atMax: function () { return z >= MAX; },
    // dove cade un punto della tavola dentro la tela, in pixel
    place: function (px, py) { return [(px - x) * s, (py - y) * s]; }
  };
})();
