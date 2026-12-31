/* Turista per caso: il mappamondo (proiezione ortografica di d3-geo) con i confini dei paesi, comune a computer e
   versione verticale. Le terre vengono da world-atlas (Natural Earth, pubblico dominio): 110m mentre si gira, 50m da fermi.
   TFS_GLOBO(dove) restituisce { start(), resize(), name(paese) } e apre la cartina (paese.js) del paese toccato. */

window.TFS_GLOBO = function (o) {
  var globe = o.globe, canvas = o.canvas, label = o.label;
  var g = canvas.getContext("2d");
  var projection = d3.geoOrthographic().clipAngle(90).precision(0.5);
  var path = d3.geoPath(projection, g);
  var rot = [-15, -30], zoom = 1; // si parte sull'Europa
  var size = 0, radius = 0;
  var worlds = {}, codes = {}, filled = {}, country = null;
  var spinning = !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var fingers = {}, travel = 0, moving = 0, over = null, queued = false, last = 0;

  function json(url) { return fetch(url).then(function (r) { return r.json(); }); }
  function load(name) {
    return json("terre-" + name + ".json").then(function (t) {
      worlds[name] = topojson.feature(t, t.objects.countries).features;
      redraw();
    });
  }
  function code(f) { return String(f.id); }
  function name(f) {
    var lang = document.documentElement.lang || "en-US", two = codes[code(f)];
    try {
      if (two) return new Intl.DisplayNames([lang], { type: "region" }).of(two);
    } catch (e) { /* browser senza Intl.DisplayNames: nome in inglese */ }
    return f.properties.name;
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
  function draw() {
    queued = false;
    if (!size) return;
    var c = size / 2, fingersDown = Object.keys(fingers).length;
    var world = (fingersDown || moving) ? worlds["110m"] || worlds["50m"] : worlds["50m"] || worlds["110m"];
    var rgb = getComputedStyle(globe).getPropertyValue("--t-main-rgb");
    function colour(alpha) { return "rgba(" + rgb + "," + alpha + ")"; }
    projection.rotate(rot).scale(radius * zoom).translate([c, c]).clipExtent([[0, 0], [size, size]]);
    g.clearRect(0, 0, size, size);
    g.save();
    // ingrandendo si guarda dentro lo stesso tondo, come con una lente
    g.beginPath(); g.arc(c, c, radius, 0, 2 * Math.PI);
    g.fillStyle = "#0b0b10"; g.fill();
    g.clip();
    (world || []).forEach(function (f) {
      var on = over && code(over) === code(f) && over.properties.name === f.properties.name;
      g.beginPath(); path(f);
      // i paesi che hanno già dei luoghi sono un po' più chiari
      g.fillStyle = colour(on ? 0.6 : filled[code(f)] ? 0.4 : 0.18); g.fill();
      g.strokeStyle = colour(0.6); g.lineWidth = 1; g.stroke();
    });
    g.restore();
    g.beginPath(); g.arc(c, c, radius, 0, 2 * Math.PI);
    g.strokeStyle = colour(1); g.lineWidth = 2; g.stroke();
  }
  function at(e) { var r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function pick(p) {
    if (Math.hypot(p[0] - size / 2, p[1] - size / 2) > radius) return null;
    var ll = projection.invert(p), list = worlds["50m"] || worlds["110m"] || [];
    for (var i = 0; i < list.length; i++) if (d3.geoContains(list[i], ll)) return list[i];
    return null;
  }
  function point(f, p) { // il paese sotto il mouse, con il suo nome accanto
    over = f;
    canvas.style.cursor = f ? "pointer" : "";
    label.hidden = !f;
    if (f) {
      label.textContent = name(f);
      label.style.left = Math.round(p[0] / 5) * 5 + "px";
      label.style.top = Math.round(p[1] / 5) * 5 + "px";
    }
    redraw();
  }
  function still() { // finito di muoversi si torna al disegno fine
    window.clearTimeout(moving);
    moving = window.setTimeout(function () { moving = 0; redraw(); }, 200);
  }
  function near(factor) {
    zoom = Math.max(1, Math.min(8, zoom * factor));
    still();
    redraw();
  }
  function stop() { spinning = false; window.clearTimeout(moving); moving = 0; }

  canvas.addEventListener("pointerdown", function (e) {
    if (e.button !== 0) return;
    if (!Object.keys(fingers).length) travel = 0;
    fingers[e.pointerId] = at(e);
    stop();
    label.hidden = true;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", function (e) {
    var was = fingers[e.pointerId], now = at(e);
    if (!was) {
      if (e.pointerType !== "mouse") return;
      if (spinning) stop();
      point(pick(now), now);
      return;
    }
    var other = Object.keys(fingers).filter(function (id) { return id !== String(e.pointerId); })[0];
    fingers[e.pointerId] = now;
    travel += Math.abs(now[0] - was[0]) + Math.abs(now[1] - was[1]);
    if (other !== undefined) {
      var o2 = fingers[other], before = Math.hypot(was[0] - o2[0], was[1] - o2[1]);
      travel += 100;
      if (before) near(Math.hypot(now[0] - o2[0], now[1] - o2[1]) / before);
      return;
    }
    var k = 57.3 / (radius * zoom); // il punto preso resta sotto il mouse
    rot = [rot[0] + (now[0] - was[0]) * k, Math.max(-90, Math.min(90, rot[1] - (now[1] - was[1]) * k))];
    over = null;
    redraw();
  });
  canvas.addEventListener("pointerup", function (e) {
    var p = fingers[e.pointerId];
    delete fingers[e.pointerId];
    redraw();
    if (!p || travel >= 10) return; // era un trascinamento
    var f = pick(at(e));
    if (!f) return;
    over = null;
    label.hidden = true;
    country.open(f, code(f), name(f));
  });
  canvas.addEventListener("pointercancel", function (e) { delete fingers[e.pointerId]; redraw(); });
  canvas.addEventListener("pointerleave", function () { if (over) point(null); });
  globe.addEventListener("wheel", function (e) {
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    spinning = false;
    label.hidden = true;
    near(Math.pow(1.0015, -e.deltaY * (e.deltaMode ? 40 : 1)));
  }, { passive: false });

  function spin(now) { // finché nessuno lo tocca, il mondo gira piano
    if (!spinning) { moving = 0; redraw(); return; }
    if (last) rot[0] += Math.min(now - last, 100) * 0.003;
    last = now;
    moving = 1;
    redraw();
    window.requestAnimationFrame(spin);
  }

  load("110m");
  load("50m");
  // i paesi già lavorati hanno un file per uno, in luoghi/; gli altri stanno ancora insieme in luoghi.json
  var LISTS = ["italia", "francia", "spagna", "germania", "regno-unito", "grecia",
    "portogallo", "austria", "svizzera", "paesi-bassi", "croazia"].map(function (n) { return json("luoghi/" + n + ".json"); });
  Promise.all([json("luoghi.json"), json("paesi.json")].concat(LISTS)).then(function (list) {
    Object.keys(list[1]).forEach(function (n) { codes[n] = list[1][n]; });
    var places = list[0].concat.apply(list[0], list.slice(2));
    places.forEach(function (p) { filled[p.paese] = true; });
    country = window.TFS_PAESE(o.holder, places);
    redraw();
  });
  new MutationObserver(function () {
    if (country && country.shown()) country.render(name(country.shown()));
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  return {
    start: function () {
      resize();
      if (spinning) window.requestAnimationFrame(spin);
    },
    resize: function () {
      resize();
      if (country) country.resize();
    },
    back: function () { if (country && country.shown()) country.back(); },
    close: function () { if (country && country.shown()) country.close(); }
  };
};
