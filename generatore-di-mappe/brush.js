/* Generatore di mappe: il pennello. Il cerchio sotto il mouse fa vedere quanto è grande il tocco prima di darlo;
   la semina sparge boschi, catene di monti e gruppi di dune a caso dentro quel cerchio. */

(function () {
  "use strict";
  var M = window.TFS_MAP;

  // di quanto si allarga o si stringe la distanza tra un elemento e l'altro
  var SPREAD = { low: 2.1, mid: 1.4, high: 0.95 };

  // mette elementi a caso nel cerchio senza ammucchiarli: place(punto) li aggiunge davvero
  M.scatter = function (stamps, type, p, R, gap, density, place) {
    var min = gap * (SPREAD[density] || 1);
    var tries = Math.max(6, Math.round(2.5 * R * R / (min * min)));
    for (var i = 0; i < tries; i++) {
      var a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * R;
      var q = { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d * 0.85 };
      var near = stamps.some(function (s) { return s.t === type && Math.hypot(s.x - q.x, (s.y - q.y) * 1.3) < min; });
      if (!near) place(q);
    }
  };

  // ---------- il cerchio ----------
  M.brushRing = function (canvas, frame, radius) {
    var ring = document.createElement("div");
    ring.className = "mg__ring";
    ring.hidden = true;
    ring.setAttribute("aria-hidden", "true");
    frame.appendChild(ring);
    function show(e) {
      var R = e.pointerType === "touch" ? 0 : radius(); // in pixel dello schermo
      ring.hidden = !R;
      if (!R) return;
      var box = frame.getBoundingClientRect();
      ring.style.width = ring.style.height = 2 * R + "px";
      ring.style.transform = "translate(" + (e.clientX - box.left - frame.clientLeft - R) + "px," + (e.clientY - box.top - frame.clientTop - R) + "px)";
    }
    canvas.addEventListener("pointermove", show);
    canvas.addEventListener("pointerdown", show);
    canvas.addEventListener("pointerleave", function () { ring.hidden = true; });
    canvas.addEventListener("wheel", show, { passive: true });
  };
})();
