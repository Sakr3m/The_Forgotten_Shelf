/* Turista per caso: il mappamondo (proiezione ortografica di d3-geo), i puntini dei luoghi e la loro scheda.
   I luoghi stanno in luoghi.json: coordinate, foto (percorso nel bucket, per ora vuoto) e testi per lingua.
   Le terre vengono da world-atlas (Natural Earth, pubblico dominio): 110m mentre si gira, 50m da fermi. */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  function el(id) { return document.getElementById(id); }
  var page = el("page"), globe = el("tp-globe"), canvas = el("tp-canvas"), dotsBox = el("tp-dots");
  var card = el("tp-card"), photo = el("tp-photo");
  var g = canvas.getContext("2d");
  var projection = d3.geoOrthographic().clipAngle(90).precision(0.5);
  var path = d3.geoPath(projection, g);
  var graticule = d3.geoGraticule10();

  var rot = [-15, -30], zoom = 1;       // si parte sull'Europa
  var size = 0, radius = 0;
  var worlds = {}, places = [];
  var spinning = !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var drag = null, moving = 0, shown = null, closing = 0, queued = false, last = 0;
  var entered = false;

  // ---------- disegno ----------
  function load(name) {
    return fetch("terre-" + name + ".json").then(function (r) { return r.json(); }).then(function (t) {
      worlds[name] = {
        land: topojson.feature(t, t.objects.land),
        borders: topojson.mesh(t, t.objects.countries, function (a, b) { return a !== b; })
      };
      redraw();
    });
  }
  function resize() {
    var ratio = window.devicePixelRatio || 1;
    size = globe.clientWidth;
    radius = size / 2 - 1;
    canvas.width = canvas.height = Math.round(size * ratio);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    redraw();
  }
  function redraw() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(draw);
  }
  function colour(alpha) { return "rgba(" + getComputedStyle(page).getPropertyValue("--t-main-rgb") + "," + alpha + ")"; }
  function stroke(shape, alpha, width) {
    g.beginPath(); path(shape);
    g.strokeStyle = colour(alpha); g.lineWidth = width; g.stroke();
  }
  function draw() {
    queued = false;
    if (!size) return;
    var c = size / 2, world = (drag || moving) ? worlds["110m"] : worlds["50m"] || worlds["110m"];
    projection.rotate([rot[0], rot[1]]).scale(radius * zoom).translate([c, c]).clipExtent([[0, 0], [size, size]]);
    g.clearRect(0, 0, size, size);
    g.save();
    // ingrandendo si guarda dentro lo stesso tondo, come con una lente
    g.beginPath(); g.arc(c, c, radius, 0, 2 * Math.PI);
    g.fillStyle = "#0b0b10"; g.fill();
    g.clip();
    stroke(graticule, 0.12, 1);
    if (world) {
      g.beginPath(); path(world.land);
      g.fillStyle = colour(0.22); g.fill();
      stroke(world.land, 0.85, 1);
      stroke(world.borders, 0.35, 1);
    }
    g.restore();
    g.beginPath(); g.arc(c, c, radius, 0, 2 * Math.PI);
    g.strokeStyle = colour(1); g.lineWidth = 2; g.stroke();
    place();
  }
  // i puntini seguono il mondo: si nascondono sull'altra faccia e fuori dal tondo
  function place() {
    var c = size / 2, front = [-rot[0], -rot[1]], near = size / 34, seenList = [];
    places.forEach(function (p) {
      var xy = projection([p.lon, p.lat]);
      var seen = xy && d3.geoDistance([p.lon, p.lat], front) < 1.5 && Math.hypot(xy[0] - c, xy[1] - c) < radius - 5;
      p.dot.hidden = !seen;
      if (seen) seenList.push({ dot: p.dot, x: xy[0], y: xy[1] });
    });
    // due luoghi troppo vicini (a Roma, o l'Italia vista da lontano) si scostano quel tanto da poterli prendere entrambi
    for (var turn = 0; turn < 8; turn++) {
      seenList.forEach(function (a, i) {
        seenList.slice(i + 1).forEach(function (b) {
          var dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
          if (d >= near) return;
          if (d < 0.01) { dx = 1; dy = 0; d = 1; }
          var k = (near - d) / 2 / d;
          a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k;
        });
      });
    }
    seenList.forEach(function (q) { q.dot.style.left = q.x + "px"; q.dot.style.top = q.y + "px"; });
    if (shown && shown.dot.hidden) close();
  }

  // ---------- la scheda ----------
  function texts(p) {
    var lang = document.documentElement.lang || "en-US";
    return p.testi[lang] || p.testi[lang.split("-")[0]] || p.testi["en-US"];
  }
  function fill(p) {
    var t = texts(p);
    el("tp-name").textContent = t[0];
    el("tp-where").textContent = t[1];
    el("tp-text").textContent = t[2];
    p.dot.setAttribute("aria-label", t[0]);
    photo.classList.toggle("has-photo", !!p.foto);
    photo.style.backgroundImage = p.foto ? 'url("' + window.TFS_MEDIA(p.foto) + '")' : "";
  }
  function open(p) {
    window.clearTimeout(closing);
    if (drag) return;
    spinning = false;
    if (shown && shown !== p) shown.dot.classList.remove("is-on");
    shown = p;
    p.dot.classList.add("is-on");
    fill(p);
    card.hidden = false;
    // di fianco al puntino, dalla parte dove c'è spazio, e sempre dentro la finestra
    var d = p.dot.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight, gap = 10;
    var x = d.left + d.width / 2 < window.TFS_DEVICE.box().x + window.TFS_DEVICE.box().w / 2 ? d.right + gap : d.left - gap - w;
    var y = Math.max(gap, Math.min(window.innerHeight - h - gap, d.top + d.height / 2 - h / 2));
    var step = 5 * size / 750; // a passi di 5 px del disegno
    var from = card.offsetParent ? card.offsetParent.getBoundingClientRect() : { left: 0, top: 0 }; // il riquadro dei comandi comincia dopo il margine in più
    card.style.left = Math.round((x - from.left) / step) * step + "px";
    card.style.top = Math.round((y - from.top) / step) * step + "px";
    void card.offsetWidth;
    card.classList.add("is-on");
  }
  function close() {
    window.clearTimeout(closing);
    if (!shown) return;
    shown.dot.classList.remove("is-on");
    shown = null;
    card.classList.remove("is-on");
    closing = window.setTimeout(function () { card.hidden = true; }, 250);
  }
  function leave() { // il tempo di passare dal puntino alla scheda
    window.clearTimeout(closing);
    closing = window.setTimeout(close, 250);
  }
  card.addEventListener("mouseenter", function () { window.clearTimeout(closing); });
  card.addEventListener("mouseleave", leave);

  function build(list) {
    places = list;
    places.forEach(function (p) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "tp__dot";
      b.setAttribute("aria-label", texts(p)[0]);
      b.addEventListener("mouseenter", function () { open(p); });
      b.addEventListener("focus", function () { open(p); });
      b.addEventListener("mouseleave", leave);
      b.addEventListener("blur", leave);
      p.dot = b;
      dotsBox.appendChild(b);
    });
    redraw();
  }

  // ---------- girare e avvicinarsi ----------
  function still() { // finito di muoversi si torna al disegno fine
    window.clearTimeout(moving);
    moving = window.setTimeout(function () { moving = 0; redraw(); }, 200);
  }
  canvas.addEventListener("pointerdown", function (e) {
    if (e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY };
    spinning = false;
    close();
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add("is-dragging");
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!drag) return;
    var k = 57.3 / (radius * zoom); // il punto preso resta sotto il mouse
    rot[0] += (e.clientX - drag.x) * k;
    rot[1] = Math.max(-90, Math.min(90, rot[1] - (e.clientY - drag.y) * k));
    drag = { x: e.clientX, y: e.clientY };
    redraw();
  });
  function drop() {
    if (!drag) return;
    drag = null;
    canvas.classList.remove("is-dragging");
    redraw();
  }
  canvas.addEventListener("pointerup", drop);
  canvas.addEventListener("pointercancel", drop);
  globe.addEventListener("wheel", function (e) {
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    spinning = false;
    close();
    zoom = Math.max(1, Math.min(8, zoom * Math.pow(1.0015, -e.deltaY * (e.deltaMode ? 40 : 1))));
    still();
    redraw();
  }, { passive: false });

  function spin(now) { // finché nessuno lo tocca, il mondo gira piano
    if (!spinning) return;
    if (last) rot[0] += Math.min(now - last, 100) * 0.003;
    last = now;
    moving = 1;
    redraw();
    window.requestAnimationFrame(spin);
  }

  // ---------- ingresso ----------
  function enter() {
    if (entered) return;
    entered = true;
    page.classList.add("is-entered");
    document.body.classList.add("is-entered");
    resize();
    if (spinning) window.requestAnimationFrame(spin);
  }
  page.addEventListener("click", enter);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { close(); return; }
    if (e.key !== "Enter" || entered) return;
    if (e.target.closest && e.target.closest(".lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]")) return;
    e.preventDefault();
    enter();
  });
  window.addEventListener("resize", function () { close(); if (entered) resize(); });
  new MutationObserver(function () { if (shown) fill(shown); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  // fermando il giro il disegno torna fine
  dotsBox.addEventListener("mouseover", function () { moving = 0; redraw(); });
  canvas.addEventListener("pointerdown", function () { moving = 0; });

  load("110m");
  load("50m");
  fetch("luoghi.json").then(function (r) { return r.json(); }).then(build);
})();
