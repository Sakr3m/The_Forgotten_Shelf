/* La lavagna: vista (sposta e ingrandisci), disegno sullo schermo, miniatura e che cosa c'è sotto il puntatore. */

(function () {
  "use strict";
  var E = window.TFS_CM;
  if (!E) return; // sul telefono il banco non c'è

  var D = window.TFS_CM_DRAW;
  var canvas = document.getElementById("cm-canvas");

  // ---------- vista ----------
  function size() { return { w: canvas.clientWidth, h: canvas.clientHeight }; }
  E.size = size;
  function unit() { return window.innerWidth / 1920; }
  E.unit = unit;
  function scale() { return E.view.z * unit(); }
  E.scale = scale;
  function toScreen(x, y) { var s = size(), k = scale(); return { x: (x - E.view.x) * k + s.w / 2, y: (y - E.view.y) * k + s.h / 2 }; }
  E.toScreen = toScreen;
  function toWorld(px, py) { var s = size(), k = scale(); return { x: (px - s.w / 2) / k + E.view.x, y: (py - s.h / 2) / k + E.view.y }; }
  E.toWorld = toWorld;

  function bounds() {
    var sc = E.scene(), r = { x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9 };
    function add(x1, y1, x2, y2) { r.x1 = Math.min(r.x1, x1); r.y1 = Math.min(r.y1, y1); r.x2 = Math.max(r.x2, x2); r.y2 = Math.max(r.y2, y2); }
    sc.nodes.concat(sc.closed).forEach(function (n) { add(n.x - n.w / 2, n.y - n.h / 2, n.x + n.w / 2, n.y + n.h / 2); });
    sc.frames.forEach(function (f) {
      add(f.x1, f.y1, f.x2, f.y2);
      if (f.g.name) { var p = D.namePlace(f); add(p.x - (p.align === "right" ? 160 : 0), p.y - 14, p.x + (p.align === "left" ? 160 : 0), p.y + 14); }
    });
    return r.x1 > r.x2 ? { x1: -100, y1: -100, x2: 100, y2: 100 } : r;
  }
  E.bounds = bounds;
  function center() {
    var r = bounds(), s = size(), u = unit(), full = E.isFull();
    E.view.x = (r.x1 + r.x2) / 2;
    E.view.y = (r.y1 + r.y2) / 2;
    // nel banco si lascia posto alle due colonne di pulsanti
    E.view.z = Math.min(1.2, (s.w - (full ? 560 : 80) * u) / u / (r.x2 - r.x1), (s.h - (full ? 180 : 100) * u) / u / (r.y2 - r.y1));
    E.view.z = Math.max(0.1, E.view.z);
    redraw();
    E.placeEdit();
  }
  E.center = center;
  function zoom(factor, px, py) {
    var before = toWorld(px, py);
    E.view.z = Math.max(0.08, Math.min(4, E.view.z * factor));
    var after = toWorld(px, py);
    E.view.x += before.x - after.x;
    E.view.y += before.y - after.y;
    redraw();
    E.placeEdit();
  }
  E.zoom = zoom;

  // ---------- disegno ----------
  function label(c, text, x, y, align, size_, italic) {
    c.font = (italic ? "italic " : "") + "700 " + size_ + "px " + D.FONT;
    var w = c.measureText(text).width + 16, left = align === "left" ? x - 8 : align === "right" ? x - w + 8 : x - w / 2;
    c.fillStyle = D.BG;
    c.fillRect(left, y - size_ * 0.72, w, size_ * 1.45);
    c.fillStyle = D.INK;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillText(text, x, y);
  }
  // ui: si disegnano anche selezione, maniglie e punti di aggancio; area: quello che si vede (il resto si salta)
  function paint(c, ui, area) {
    var sc = E.scene();
    function seen(x1, y1, x2, y2) { return !area || (x2 >= area.x1 && x1 <= area.x2 && y2 >= area.y1 && y1 <= area.y2); }
    // riquadri degli insiemi aperti
    sc.frames.forEach(function (f) {
      var on = ui && E.sel.groups[f.id];
      c.strokeStyle = D.INK;
      c.globalAlpha = on ? 1 : 0.6;
      c.lineWidth = on ? 3 : 1.6;
      c.setLineDash(on ? [] : [4, 6]);
      D.shapePath(c, { shape: "rect", x: (f.x1 + f.x2) / 2, y: (f.y1 + f.y2) / 2, w: f.x2 - f.x1, h: f.y2 - f.y1 });
      c.stroke();
      c.setLineDash([]);
      c.globalAlpha = 1;
    });
    // linee
    var labels = [];
    E.doc.edges.forEach(function (e) {
      var geo = D.edgeGeo(sc, e);
      if (!geo) return;
      var xs = geo.pts.map(function (p) { return p[0]; }), ys = geo.pts.map(function (p) { return p[1]; });
      if (!seen(Math.min.apply(null, xs) - 20, Math.min.apply(null, ys) - 20, Math.max.apply(null, xs) + 20, Math.max.apply(null, ys) + 20)) return;
      var on = ui && E.sel.edge === e.id;
      if (on) {
        c.strokeStyle = D.INK; c.globalAlpha = 0.25; c.lineWidth = (e.n - 1) * 6 + 14; c.lineCap = "round";
        D.trace(c, geo.pts); c.stroke(); c.globalAlpha = 1;
      }
      D.stroke(c, geo.pts, e);
      if (e.label || on) labels.push({ text: e.label || "…", at: D.at(geo.pts, D.length(geo.pts) / 2) });
    });
    labels.forEach(function (l) { label(c, l.text, l.at.x, l.at.y, "center", 19, true); });
    // nuvolette
    sc.nodes.forEach(function (v) {
      if (!seen(v.x - v.w / 2 - 20, v.y - v.h / 2 - 20, v.x + v.w / 2 + 20, v.y + v.h / 2 + 20)) return;
      D.node(c, v, ui && E.editing && E.editing.node === v.id, !v.n.text);
      if (ui && E.sel.nodes[v.id]) {
        c.strokeStyle = D.INK; c.lineWidth = 1.5; c.setLineDash([6, 5]);
        c.strokeRect(v.x - v.w / 2 - 8, v.y - v.h / 2 - 8, v.w + 16, v.h + 16);
        c.setLineDash([]);
      }
    });
    // insiemi chiusi
    sc.closed.forEach(function (b) {
      var on = ui && E.sel.groups[b.id];
      D.shapePath(c, b);
      c.fillStyle = D.BG; c.fill();
      c.strokeStyle = D.INK; c.lineWidth = on ? 5 : 3; c.stroke();
      D.shapePath(c, { shape: "rect", x: b.x, y: b.y, w: b.w - 12, h: b.h - 12 });
      c.lineWidth = 1.2; c.stroke();
      c.fillStyle = D.INK; c.font = "700 21px " + D.FONT; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(b.g.name || E.t("cm.group"), b.x, b.y);
      if (ui && E.isFull()) toggle(c, { x: b.x + b.w / 2, y: b.y - b.h / 2 }, "+");
    });
    // nomi dei riquadri e bottoncino per chiuderli
    sc.frames.forEach(function (f) {
      var show = !ui || f.g.always || E.hoverGroup === f.id || E.sel.groups[f.id];
      if (show && f.g.name && !(ui && E.editing && E.editing.group === f.id)) {
        var p = D.namePlace(f);
        label(c, f.g.name, p.x, p.y, p.align, 21, false);
      }
      if (ui && E.isFull()) toggle(c, D.toggleAt(f), "−");
    });
    // quello trovato con "Cerca": un doppio contorno
    var found = ui && E.found && E.foundBox(sc);
    if (found) {
      c.strokeStyle = D.INK;
      c.lineWidth = 3; c.strokeRect(found.x - found.w / 2 - 14, found.y - found.h / 2 - 14, found.w + 28, found.h + 28);
      c.globalAlpha = 0.4; c.lineWidth = 6; c.strokeRect(found.x - found.w / 2 - 22, found.y - found.h / 2 - 22, found.w + 44, found.h + 44);
      c.globalAlpha = 1;
    }
    if (ui && E.isFull()) paintTools(c, sc);
  }
  E.paint = paint;
  function toggle(c, p, sign) {
    c.beginPath(); c.arc(p.x, p.y, 11, 0, Math.PI * 2);
    c.fillStyle = D.BG; c.fill();
    c.strokeStyle = D.INK; c.lineWidth = 1.5; c.stroke();
    c.beginPath();
    c.moveTo(p.x - 5, p.y); c.lineTo(p.x + 5, p.y);
    if (sign === "+") { c.moveTo(p.x, p.y - 5); c.lineTo(p.x, p.y + 5); }
    c.stroke();
  }
  function dot(c, x, y, r, full) {
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = full ? D.INK : D.BG; c.fill();
    c.strokeStyle = D.INK; c.lineWidth = 1.5 / Math.max(1, scale()); c.stroke();
  }
  // la nuvoletta di cui si vedono i punti di aggancio
  function portNode() {
    if (E.editing || E.drag && E.drag.kind !== "link" && E.drag.kind !== "end") return 0;
    if (E.drag) return E.drag.over || 0;
    if (E.tool === "move") return 0;
    var one = E.ids(E.sel.nodes);
    return E.hoverNode || (one.length === 1 && !E.ids(E.sel.groups).length ? one[0] : 0);
  }
  E.portNode = portNode;
  // quadratini per ridimensionare l'unica nuvoletta scelta
  function handles(sc) {
    var one = E.ids(E.sel.nodes);
    if (one.length !== 1 || E.ids(E.sel.groups).length || E.tool === "move") return [];
    var v = sc.targets[one[0]];
    if (!v || sc.rep[one[0]] !== "n" + one[0]) return [];
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (s) { return { x: v.x + s[0] * (v.w / 2 + 8), y: v.y + s[1] * (v.h / 2 + 8), sx: s[0], sy: s[1], id: one[0] }; });
  }
  E.handles = handles;
  function paintTools(c, sc) {
    var r = 4.5 / Math.min(1.4, Math.max(0.6, scale()));
    var id = portNode(), v = id && sc.targets[id];
    if (v && sc.rep[id] === "n" + id) D.ports(v).forEach(function (p, k) { dot(c, p.x, p.y, E.drag && E.drag.overPort === k ? r * 1.8 : r, E.drag && E.drag.overPort === k); });
    if (!E.editing) handles(sc).forEach(function (h) {
      c.fillStyle = D.INK;
      c.fillRect(h.x - r, h.y - r, r * 2, r * 2);
    });
    var e = E.sel.edge && E.edge(E.sel.edge), geo = e && !E.editing && D.edgeGeo(sc, e);
    if (geo) { dot(c, geo.a.x, geo.a.y, r * 1.6, true); dot(c, geo.b.x, geo.b.y, r * 1.6, true); }
    if (!E.drag || !E.drag.moved) return;
    if (E.drag.kind === "link" || E.drag.kind === "end") {
      c.setLineDash([8, 6]); c.strokeStyle = D.INK; c.lineWidth = 2;
      D.trace(c, [[E.drag.from.x, E.drag.from.y], [E.drag.to.x, E.drag.to.y]]); c.stroke(); c.setLineDash([]);
    } else if (E.drag.kind === "draw") {
      var b = E.drawBox(E.drag);
      c.strokeStyle = D.INK; c.lineWidth = 2; c.setLineDash([7, 6]);
      D.shapePath(c, { shape: E.style.shape, x: b.x, y: b.y, w: b.w, h: b.h }); c.stroke(); c.setLineDash([]);
    } else if (E.drag.kind === "rubber") {
      var x = Math.min(E.drag.at.x, E.drag.to.x), y = Math.min(E.drag.at.y, E.drag.to.y), w = Math.abs(E.drag.to.x - E.drag.at.x), h = Math.abs(E.drag.to.y - E.drag.at.y);
      c.fillStyle = D.INK; c.globalAlpha = 0.08; c.fillRect(x, y, w, h); c.globalAlpha = 1;
      c.strokeStyle = D.INK; c.lineWidth = 1 / scale(); c.strokeRect(x, y, w, h);
    }
  }

  // ---------- miniatura (solo nel banco, quando la mappa esce dallo schermo) ----------
  E.mini = null;
  function paintMini(c, dpr) {
    E.mini = null;
    if (!E.isFull() || !E.doc.nodes.length) return;
    var r = bounds(), s = size(), u = unit(), a = toWorld(0, 0), b = toWorld(s.w, s.h);
    if (r.x1 >= a.x && r.y1 >= a.y && r.x2 <= b.x && r.y2 <= b.y && !(E.drag && E.drag.kind === "mini")) return;
    var w = 230 * u, h = 150 * u, edge = canvas.getBoundingClientRect(), five = 5 * u;
    var x = Math.round((edge.right - w - 250 * u) / five) * five - edge.left, y = Math.round((edge.bottom - h - 20 * u) / five) * five - edge.top;
    var x1 = Math.min(r.x1, a.x), y1 = Math.min(r.y1, a.y), x2 = Math.max(r.x2, b.x), y2 = Math.max(r.y2, b.y);
    var k = Math.min((w - 10) / (x2 - x1), (h - 10) / (y2 - y1));
    var ox = x + (w - (x2 - x1) * k) / 2 - x1 * k, oy = y + (h - (y2 - y1) * k) / 2 - y1 * k;
    E.mini = { x: x, y: y, w: w, h: h, k: k, ox: ox, oy: oy };
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = "rgba(10,9,13,0.92)"; c.fillRect(x, y, w, h);
    c.strokeStyle = D.INK; c.lineWidth = 1; c.globalAlpha = 0.6; c.strokeRect(x, y, w, h);
    c.fillStyle = D.INK; c.globalAlpha = 0.75;
    var sc = E.scene();
    sc.nodes.concat(sc.closed).forEach(function (n) { c.fillRect(ox + (n.x - n.w / 2) * k, oy + (n.y - n.h / 2) * k, Math.max(2, n.w * k), Math.max(2, n.h * k)); });
    c.globalAlpha = 1; c.strokeStyle = D.INK; c.lineWidth = 2;
    c.strokeRect(ox + a.x * k, oy + a.y * k, (b.x - a.x) * k, (b.y - a.y) * k);
  }
  function inMini(px, py) { return E.mini && px >= E.mini.x && px <= E.mini.x + E.mini.w && py >= E.mini.y && py <= E.mini.y + E.mini.h; }
  E.inMini = inMini;

  var pending = false;
  function redraw() {
    if (pending) return;
    pending = true;
    window.requestAnimationFrame(function () {
      pending = false;
      var s = size(), dpr = window.devicePixelRatio || 1, W = Math.round(s.w * dpr), H = Math.round(s.h * dpr);
      if (!W || !H) return;
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      E.g.setTransform(1, 0, 0, 1, 0, 0);
      E.g.fillStyle = D.BG;
      E.g.fillRect(0, 0, W, H);
      var k = scale() * dpr;
      E.g.setTransform(k, 0, 0, k, W / 2 - E.view.x * k, H / 2 - E.view.y * k);
      var a = toWorld(0, 0), b = toWorld(s.w, s.h);
      if (E.grid && E.isFull()) {
        // righe sottili, al 25 o al 50%; se si rimpicciolisce molto le maglie si allargano, così la griglia non sparisce mai
        var step = E.GRID, x, y;
        while (step * scale() < 15) step *= 2;
        E.g.strokeStyle = D.INK; E.g.globalAlpha = E.grid / 100; E.g.lineWidth = 1 / scale();
        E.g.beginPath();
        for (x = Math.ceil(a.x / step) * step; x < b.x; x += step) { E.g.moveTo(x, a.y); E.g.lineTo(x, b.y); }
        for (y = Math.ceil(a.y / step) * step; y < b.y; y += step) { E.g.moveTo(a.x, y); E.g.lineTo(b.x, y); }
        E.g.stroke();
        E.g.globalAlpha = 1;
      }
      paint(E.g, true, { x1: a.x, y1: a.y, x2: b.x, y2: b.y });
      paintMini(E.g, dpr);
    });
  }
  E.redraw = redraw;

  function changed() { E.dirty(); E.refresh(); redraw(); E.save(); }
  E.changed = changed;

  // ---------- che cosa c'è sotto il puntatore ----------
  function px(v) { return v / scale(); } // v pixel dello schermo in misure della mappa
  E.px = px;
  function hitNode(p, sc) {
    for (var i = sc.nodes.length - 1; i >= 0; i--) {
      var v = sc.nodes[i];
      if (Math.abs(p.x - v.x) <= v.w / 2 && Math.abs(p.y - v.y) <= v.h / 2 && D.inside(D.outline(v.shape, v.w, v.h), p.x - v.x, p.y - v.y)) return v;
    }
    return null;
  }
  E.hitNode = hitNode;
  function hitPort(p, sc, id, tol) {
    var v = id && sc.targets[id];
    if (!v || sc.rep[id] !== "n" + id) return -1;
    var best = -1, dist = tol;
    D.ports(v).forEach(function (q, k) { var d = Math.hypot(q.x - p.x, q.y - p.y); if (d < dist) { dist = d; best = k; } });
    return best;
  }
  E.hitPort = hitPort;
  function hitEdge(p, sc, tol) {
    for (var i = E.doc.edges.length - 1; i >= 0; i--) {
      var e = E.doc.edges[i], geo = D.edgeGeo(sc, e);
      if (!geo) continue;
      var reach = tol + (e.n - 1) * 3;
      var mid = D.at(geo.pts, D.length(geo.pts) / 2);
      if (e.label && Math.abs(p.x - mid.x) < 4.5 * e.label.length + 8 && Math.abs(p.y - mid.y) < 14) return e;
      for (var j = 1; j < geo.pts.length; j++) {
        var a = geo.pts[j - 1], b = geo.pts[j], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
        var k = l ? Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.y - a[1]) * dy) / l)) : 0;
        if (Math.hypot(p.x - a[0] - dx * k, p.y - a[1] - dy * k) < reach) return e;
      }
    }
    return null;
  }
  E.hitEdge = hitEdge;
  // un insieme si prende dal bordo del riquadro o dal nome, così dentro si può ancora disegnare e selezionare
  function hitFrame(p, sc, tol) {
    for (var i = sc.frames.length - 1; i >= 0; i--) {
      var f = sc.frames[i];
      var near = p.x >= f.x1 - tol && p.x <= f.x2 + tol && p.y >= f.y1 - tol && p.y <= f.y2 + tol;
      if (near && !(p.x > f.x1 + tol && p.x < f.x2 - tol && p.y > f.y1 + tol && p.y < f.y2 - tol)) return f;
      if (f.g.name && (f.g.always || E.hoverGroup === f.id || E.sel.groups[f.id])) {
        var n = D.namePlace(f), w = 10 * f.g.name.length + 16, x = n.align === "left" ? n.x : n.align === "right" ? n.x - w : n.x - w / 2;
        if (p.x >= x && p.x <= x + w && Math.abs(p.y - n.y) < 16) return f;
      }
    }
    return null;
  }
  E.hitFrame = hitFrame;
  function hitClosed(p, sc) {
    for (var i = sc.closed.length - 1; i >= 0; i--) {
      var b = sc.closed[i];
      if (Math.abs(p.x - b.x) <= b.w / 2 && Math.abs(p.y - b.y) <= b.h / 2) return b;
    }
    return null;
  }
  E.hitClosed = hitClosed;
  function hitToggle(p, sc, tol) {
    var i;
    for (i = 0; i < sc.frames.length; i++) { var q = D.toggleAt(sc.frames[i]); if (Math.hypot(p.x - q.x, p.y - q.y) < tol) return sc.frames[i].id; }
    for (i = 0; i < sc.closed.length; i++) { var b = sc.closed[i]; if (Math.hypot(p.x - b.x - b.w / 2, p.y - b.y + b.h / 2) < tol) return b.id; }
    return 0;
  }
  E.hitToggle = hitToggle;
})();
