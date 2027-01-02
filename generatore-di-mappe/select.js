/* Lo strumento Seleziona del banco di lavoro: si scelgono elementi, nomi, fiumi e strade (uno o a riquadro) e si spostano solo quelli.
   La costa non si seleziona: è il terreno. editor.js passa il controllo qui quando lo strumento è "select". */

(function () {
  "use strict";
  if (window.TFS_DEVICE.isMobile && !window.TFS_DEVICE.isPhone) return; // PC e versione verticale (phone.js)

  var M = window.TFS_MAP, E = window.TFS_MAP_ED;
  var canvas = E.canvas;
  var chosen = []; // le cose scelte: gli oggetti stessi della mappa (elementi, nomi, o i punti di un fiume o di una strada)
  var drag = null;
  var measure = document.createElement("canvas").getContext("2d");
  var sizes = {};

  function world() { return E.world(); }
  function isLabel(o) { return typeof o.text === "string"; }
  function isPath(o) { return Array.isArray(o); }
  function isOrn(o) { return !!o.orn; } // rosa dei venti, cartiglio, legenda, scala
  function ornaments(w) { return M.ornShown(w).map(function (n) { return M.orn(w, n); }); }
  // dopo un annulla, una gomma o una mappa nuova quello che non c'è più esce dalla scelta
  function prune() {
    var w = world();
    chosen = chosen.filter(function (o) { return (isOrn(o) ? ornaments(w).indexOf(o) >= 0 : isPath(o) ? w.rivers.indexOf(o) >= 0 || w.roads.indexOf(o) >= 0 : isLabel(o) ? w.labels.indexOf(o) >= 0 : w.stamps.indexOf(o) >= 0); });
  }

  var probe = null;
  // quanto è grande davvero il disegno di un elemento: si disegna una volta da parte e si guardano i pixel
  function shape(s) {
    var key = s.t + ":" + (s.k || "") + ":" + s.v % 15;
    if (sizes[key]) return sizes[key];
    if (!probe) { probe = document.createElement("canvas"); probe.width = probe.height = 200; }
    var g = probe.getContext("2d", { willReadFrequently: true }); // si legge subito: resta in memoria, senza passare dalla scheda grafica
    g.clearRect(0, 0, 200, 200);
    var one = { t: s.t, x: 100, y: 120, s: 1, v: s.v, k: s.k };
    if (!M.drawThing(g, one)) M.drawStamp(g, M.STYLES.ink, one);
    var d = g.getImageData(0, 0, 200, 200).data, x1 = 200, y1 = 200, x2 = 0, y2 = 0;
    for (var y = 0; y < 200; y++) for (var x = 0; x < 200; x++) {
      if (d[(y * 200 + x) * 4 + 3] < 150) continue; // le ombre non contano
      x1 = Math.min(x1, x); x2 = Math.max(x2, x + 1); y1 = Math.min(y1, y); y2 = Math.max(y2, y + 1);
    }
    return (sizes[key] = { x1: x1 - 100, y1: y1 - 120, x2: x2 - 100, y2: y2 - 120 });
  }
  // il riquadro di un riquadro girato di `a` attorno a (x, y)
  function turned(x, y, x1, y1, x2, y2, a) {
    var cos = Math.cos(a || 0), sin = Math.sin(a || 0), xs = [], ys = [];
    [[x1, y1], [x2, y1], [x1, y2], [x2, y2]].forEach(function (p) {
      xs.push(x + p[0] * cos - p[1] * sin);
      ys.push(y + p[0] * sin + p[1] * cos);
    });
    return { x1: Math.min.apply(null, xs), y1: Math.min.apply(null, ys), x2: Math.max.apply(null, xs), y2: Math.max.apply(null, ys) };
  }

  function bounds(o) {
    if (isOrn(o)) return M.ornBox(world(), o.orn);
    if (isPath(o)) {
      var xs = o.map(function (p) { return p[0]; }), ys = o.map(function (p) { return p[1]; });
      return { x1: Math.min.apply(null, xs), y1: Math.min.apply(null, ys), x2: Math.max.apply(null, xs), y2: Math.max.apply(null, ys) };
    }
    if (isLabel(o)) {
      measure.font = window.TFS_MAP_FONTS.font(o.f, o.s);
      var half = measure.measureText(o.text).width / 2;
      return turned(o.x, o.y, -half, -o.s * 0.55, half, o.s * 0.55, o.r);
    }
    if (o.dx !== undefined) { // ponte tirato
      var m = 10 * o.s, ax = Math.abs(o.dx) + m, ay = Math.abs(o.dy) + m;
      return { x1: o.x - ax, y1: o.y - ay, x2: o.x + ax, y2: o.y + ay };
    }
    var b = shape(o);
    return turned(o.x, o.y, (o.f ? -b.x2 : b.x1) * o.s, b.y1 * o.s, (o.f ? -b.x1 : b.x2) * o.s, b.y2 * o.s, o.r);
  }

  function nearPath(path, p) {
    return path.some(function (b, i) {
      if (!i) return false;
      var a = path[i - 1], dx = b[0] - a[0], dy = b[1] - a[1];
      var t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(a[0] + dx * t - p.x, a[1] + dy * t - p.y) < 10;
    });
  }
  function inside(b, p) { return p.x >= b.x1 - 3 && p.x <= b.x2 + 3 && p.y >= b.y1 - 3 && p.y <= b.y2 + 3; }

  // che cosa c'è sotto il puntatore: prima i nomi (stanno sopra), poi gli elementi dal più vicino a chi guarda, poi strade e fiumi
  // si scelgono solo le cose dei livelli liberi
  function free(w) {
    return { labels: M.can(w, "names") ? w.labels : [], stamps: M.can(w, "stamps") ? w.stamps : [],
      rivers: M.can(w, "rivers") ? w.rivers : [], roads: M.can(w, "roads") ? w.roads : [] };
  }

  function at(p) {
    var w = free(world()), i;
    var top = ornaments(world()).filter(function (o) { return inside(bounds(o), p); })[0]; // stanno sopra a tutto
    if (top) return top;
    for (i = w.labels.length - 1; i >= 0; i--) if (inside(bounds(w.labels[i]), p)) return w.labels[i];
    var stamps = w.stamps.slice().sort(function (a, b) { return a.y - b.y; });
    for (i = stamps.length - 1; i >= 0; i--) {
      var s = stamps[i]; // un ponte lungo in diagonale si prende toccandolo, non in tutto il suo riquadro
      if (s.dx === undefined ? inside(bounds(s), p) : M.bridgeDist(s, p) < 10 * s.s) return s;
    }
    return w.roads.concat(w.rivers).filter(function (path) { return nearPath(path, p); })[0] ||
      (window.TFS_MAP_ED.opts().style === "color" ? M.partOf(world(), stamps, p) : null);
  }

  function inBox(o, r) {
    if (isPath(o)) return o.every(function (p) { return p[0] >= r.x1 && p[0] <= r.x2 && p[1] >= r.y1 && p[1] <= r.y2; });
    var b = bounds(o), x = (b.x1 + b.x2) / 2, y = (b.y1 + b.y2) / 2;
    return x >= r.x1 && x <= r.x2 && y >= r.y1 && y <= r.y2;
  }
  function rect(a, b) { return { x1: Math.min(a.x, b.x), y1: Math.min(a.y, b.y), x2: Math.max(a.x, b.x), y2: Math.max(a.y, b.y) }; }

  function move(dx, dy) {
    chosen.forEach(function (o) {
      if (isPath(o)) o.forEach(function (p) { p[0] += dx; p[1] += dy; });
      else { o.x += dx; o.y += dy; }
    });
  }

  // draghi e vermi spostati dove non possono stare tornano indietro
  function misplaced() {
    var bad = chosen.some(function (o) { return M.DRY_ONLY[o.t] && !M.fits(world(), o.t, o.x, o.y); });
    if (bad) M.say(chosen.some(function (o) { return o.t === "sandworm"; }) ? "mg.onlySand" : "mg.onlyLand");
    return bad;
  }

  // cancella la scelta; un ornamento si spegne (la rosa dei venti si riaccende dal suo pallino)
  function remove() {
    var w = world(), keep = function (o) { return chosen.indexOf(o) < 0; };
    var gone = chosen.filter(isOrn);
    w.stamps = w.stamps.filter(keep);
    w.labels = w.labels.filter(keep);
    w.rivers = w.rivers.filter(keep);
    w.roads = w.roads.filter(keep);
    gone.forEach(function (o) { E.hideOrnament(o.orn); });
    chosen = [];
  }

  function down(e, p) {
    if (drag) return;
    prune();
    var hit = at(p), add = e.shiftKey; // Ctrl + clic sposta la mappa (editor.js)
    canvas.setPointerCapture(e.pointerId);
    if (!hit) {
      if (!add) chosen = [];
      drag = { id: e.pointerId, box: true, from: p, to: p, before: chosen.slice() };
    } else if (add && chosen.indexOf(hit) >= 0) {
      chosen.splice(chosen.indexOf(hit), 1);
    } else {
      if (chosen.indexOf(hit) < 0) chosen = add ? chosen.concat([hit]) : [hit];
      drag = { id: e.pointerId, at: p, from: p, x: e.clientX, y: e.clientY, moved: false };
    }
    E.redraw();
  }

  canvas.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var p = E.point(e);
    if (drag.box) {
      var w = free(world()), r = rect(drag.from, p);
      drag.to = p;
      chosen = drag.before.concat(w.stamps.concat(w.labels, w.rivers, w.roads, ornaments(world())).filter(function (o) { return drag.before.indexOf(o) < 0 && inBox(o, r); }));
    } else {
      if (!drag.moved) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return; // un clic non sposta niente
        E.snapshot();
        drag.moved = true;
      }
      var dx = Math.round(p.x - drag.at.x), dy = Math.round(p.y - drag.at.y);
      move(dx, dy);
      drag.at = { x: drag.at.x + dx, y: drag.at.y + dy };
    }
    E.redraw();
  });
  function end(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.moved && misplaced()) move(Math.round(drag.from.x - drag.at.x), Math.round(drag.from.y - drag.at.y));
    if (drag.moved) E.save();
    drag = null;
    E.redraw();
  }
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  // due dita sulla mappa (gestures.js): lo spostamento o il riquadro in corso si lasciano
  E.abortSelect = function () {
    if (!drag) return;
    if (drag.box) chosen = drag.before;
    else if (drag.moved) move(Math.round(drag.from.x - drag.at.x), Math.round(drag.from.y - drag.at.y));
    drag = null;
    E.redraw();
  };

  // doppio clic su un nome: lo si riscrive o gli si cambia grandezza
  canvas.addEventListener("dblclick", function (e) {
    if (!E.selecting()) return;
    var hit = at(E.point(e));
    if (hit && isLabel(hit)) E.editLabel(hit, e);
  });

  // Canc cancella la scelta, le frecce la spostano di 15 (di 25 con Maiusc)
  document.addEventListener("keydown", function (e) {
    if (!E.selecting() || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    prune();
    if (!chosen.length) return;
    var step = e.shiftKey ? 25 : 15;
    var d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d && e.key !== "Delete" && e.key !== "Backspace") return;
    e.preventDefault();
    E.snapshot();
    if (d) {
      move(d[0], d[1]);
      if (misplaced()) move(-d[0], -d[1]);
    } else remove();
    E.redraw();
    E.save();
  });

  // i riquadri tratteggiati sopra la mappa (non finiscono nell'immagine scaricata); px = quanto vale un pixel dello schermo
  function draw(g, px) {
    if (!E.selecting()) { watcher(0, false); return; }
    prune();
    watcher(chosen.length, true);
    document.dispatchEvent(new CustomEvent("mg:picked"));
    function frame(r, pad) {
      [["#14100a", 3, []], ["#f2cf6b", 1.5, [6, 4]]].forEach(function (s) {
        g.strokeStyle = s[0];
        g.lineWidth = s[1] * px;
        g.setLineDash(s[2].map(function (n) { return n * px; }));
        g.strokeRect(r.x1 - pad * px, r.y1 - pad * px, r.x2 - r.x1 + 2 * pad * px, r.y2 - r.y1 + 2 * pad * px);
      });
      g.setLineDash([]);
    }
    chosen.forEach(function (o) { frame(bounds(o), 5); });
    if (drag && drag.box) frame(rect(drag.from, drag.to), 0);
  }

  var watcher = function () {};
  window.TFS_MAP_SEL = {
    down: down, draw: draw, bounds: bounds, remove: function () { prune(); remove(); }, clear: function () { chosen = []; drag = null; }, count: function () { return chosen.length; },
    list: function () { prune(); return chosen.slice(); },
    set: function (list) { chosen = list; },
    watch: function (fn) { watcher = fn; }
  };
})();
