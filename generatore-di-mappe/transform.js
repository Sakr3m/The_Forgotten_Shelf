/* Generatore di mappe: ridimensiona, ruota, specchia, duplica, ridisegna o cancella quello che è stato scelto con Seleziona.
   La scheda dei comandi compare prendendo Seleziona. */

(function () {
  "use strict";
  if (window.TFS_DEVICE.isMobile) return;

  var E = window.TFS_MAP_ED, S = window.TFS_MAP_SEL;
  var panel = document.getElementById("mg-xform");
  var TURN = Math.PI / 12; // 15 gradi

  function isLabel(o) { return typeof o.text === "string"; }
  function isPath(o) { return Array.isArray(o); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // fiumi e strade si trasformano punto per punto attorno al loro centro
  function around(path, fn) {
    var cx = 0, cy = 0;
    path.forEach(function (p) { cx += p[0] / path.length; cy += p[1] / path.length; });
    path.forEach(function (p) {
      var q = fn(p[0] - cx, p[1] - cy);
      p[0] = Math.round(cx + q[0]);
      p[1] = Math.round(cy + q[1]);
    });
  }
  function bridgeVec(o, fn) {
    var q = fn(o.dx, o.dy);
    o.dx = Math.round(q[0]);
    o.dy = Math.round(q[1]);
  }

  function scale(o, k) {
    var by = function (x, y) { return [x * k, y * k]; };
    if (isPath(o)) around(o, by);
    else if (isLabel(o)) o.s = Math.round(clamp(o.s * k, 12, 140));
    else {
      o.s = clamp(o.s * k, 0.35, 4);
      if (o.dx !== undefined) bridgeVec(o, by);
    }
  }
  function turn(o, a) {
    var cos = Math.cos(a), sin = Math.sin(a), by = function (x, y) { return [x * cos - y * sin, x * sin + y * cos]; };
    if (isPath(o)) around(o, by);
    else if (!isLabel(o) && o.dx !== undefined) bridgeVec(o, by);
    else o.r = (o.r || 0) + a;
  }
  function mirror(o) {
    var by = function (x, y) { return [-x, y]; };
    if (isPath(o)) around(o, by);
    else if (isLabel(o)) return; // le scritte non si specchiano
    else if (o.dx !== undefined) bridgeVec(o, by);
    else {
      o.f = o.f ? 0 : 1;
      if (o.r) o.r = -o.r;
    }
  }
  function copy(o) {
    var c = JSON.parse(JSON.stringify(o));
    if (isPath(c)) c.forEach(function (p) { p[0] += 25; p[1] += 15; });
    else { c.x += 25; c.y += 15; }
    return c;
  }
  function listOf(w, o) { return isPath(o) ? (w.rivers.indexOf(o) >= 0 ? w.rivers : w.roads) : isLabel(o) ? w.labels : w.stamps; }

  function run(what) {
    var w = E.world(), chosen = S.list();
    if (!chosen.length) return;
    E.snapshot();
    if (what === "delete") S.remove();
    chosen = chosen.filter(function (o) { return !o.orn; }); // gli ornamenti si spostano e si cancellano soltanto
    if (what === "bigger" || what === "smaller") chosen.forEach(function (o) { scale(o, what === "bigger" ? 1.15 : 1 / 1.15); });
    else if (what === "left" || what === "right") chosen.forEach(function (o) { turn(o, what === "left" ? -TURN : TURN); });
    else if (what === "mirror") chosen.forEach(mirror);
    else if (what === "again") chosen.forEach(function (o) { // un altro disegno dello stesso elemento
      if (!isPath(o) && !isLabel(o) && o.dx === undefined) o.v = (o.v + 1 + Math.floor(Math.random() * 3)) % 1000;
    });
    else if (what === "copy") {
      S.set(chosen.map(function (o) {
        var c = copy(o);
        listOf(w, o).push(c);
        return c;
      }));
    }
    E.redraw();
    E.save();
  }

  panel.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (b) run(b.getAttribute("data-do"));
  });
  // le stesse cose da tastiera: + e - grandezza, R ruota (con Maiusc all'indietro), M specchia, Ctrl+D duplica
  document.addEventListener("keydown", function (e) {
    if (!E.selecting() || !S.count() || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    var k = e.key.toLowerCase(), what = "";
    if (e.ctrlKey || e.metaKey) what = k === "d" ? "copy" : "";
    else what = k === "+" || k === "=" ? "bigger" : k === "-" ? "smaller" : k === "r" ? (e.shiftKey ? "left" : "right") : k === "m" ? "mirror" : "";
    if (!what) return;
    e.preventDefault();
    run(what);
  });

  // la scheda si apre con Seleziona; finché non è scelto niente i comandi restano in ombra
  S.watch(function (n, on) {
    panel.hidden = !on;
    Array.prototype.forEach.call(panel.querySelectorAll("[data-do]"), function (b) { b.disabled = !n; });
  });
})();
