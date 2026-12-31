/* Turista per caso: la cartina di un paese, con i filtri per tipo, i pallini dei luoghi e la loro scheda.
   La usano il computer (script.js) e la versione verticale (phone.js): cambia solo il foglio di stile.
   TFS_PAESE(dove, luoghi) costruisce la finestra e restituisce { open(paese, nome), back(), close(), render(), shown() }. */

window.TFS_PAESE = function (holder, places) {
  var TYPES = [
    ["tutti", '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/>'],
    ["rovine", '<path d="M4 21h16M6 21V8M18 21V8M4 8h16L12 3zM12 21v-9"/>'],
    ["chiesa", '<path d="M12 2v6M9 5h6M5 21v-9l7-5 7 5v9zM10 21v-5h4v5"/>'],
    ["museo", '<path d="M3 9l9-6 9 6zM5 11v8M10 11v8M14 11v8M19 11v8M3 21h18"/>'],
    ["castello", '<path d="M4 21V6h3v3h3V6h4v3h3V6h3v15zM10 21v-5h4v5"/>'],
    ["natura", '<path d="M3 20l6-10 4 6 3-5 5 9z"/>'],
    ["borgo", '<path d="M3 21v-9l5-5 5 5v9zM13 21v-6l4-4 4 4v6"/>']
  ];
  function tr(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }
  function el(tag, cls, parent) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (parent) parent.appendChild(n);
    return n;
  }
  function texts(p) {
    var lang = document.documentElement.lang || "en-US";
    return p.testi[lang] || p.testi[lang.split("-")[0]] || p.testi["en-US"] || p.testi.it;
  }
  function cross(parent) {
    var b = el("button", "tp-x", parent);
    b.type = "button";
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
    b.setAttribute("data-i18n-label", "tp.close");
    b.setAttribute("aria-label", tr("tp.close"));
    return b;
  }

  var box = el("section", "tp-country", holder);
  box.hidden = true;
  box.setAttribute("role", "dialog");
  var title = el("h2", "tp-country__name", box);
  var x = cross(box);
  x.classList.add("tp-country__x");
  var filters = el("div", "tp-filters", box);
  var area = el("div", "tp-map", box);
  var canvas = el("canvas", "", area);
  var dots = el("div", "tp-map__dots", area);
  var none = el("p", "tp-country__none", box);
  var tip = el("div", "tp-tip", box);
  var card = el("article", "tp-sheet", box);
  tip.hidden = card.hidden = true;

  var g = canvas.getContext("2d"), projection = d3.geoMercator(), path = d3.geoPath(projection, g);
  var country = null, type = "tutti", here = [], open = null;
  var zoom = 1, pan = [0, 0], base = 0, origin = [0, 0], W = 0, H = 0, fingers = {};

  // per inquadrare si guardano il pezzo più grande e quelli vicini (Sicilia, Sardegna): i territori lontani
  // (Guyana francese, Hawaii) non rimpiccioliscono tutto
  function main(f) {
    if (f.geometry.type !== "MultiPolygon") return f;
    var pieces = f.geometry.coordinates.map(function (c) { return { type: "Polygon", coordinates: c }; });
    var best = pieces.reduce(function (a, b) { return d3.geoArea(b) > d3.geoArea(a) ? b : a; });
    var middle = d3.geoCentroid(best);
    var close = pieces.filter(function (p) { return d3.geoDistance(d3.geoCentroid(p), middle) < 0.2; });
    return { type: "Feature", geometry: { type: "MultiPolygon", coordinates: close.map(function (p) { return p.coordinates; }) } };
  }
  function fit() {
    W = area.clientWidth;
    H = area.clientHeight;
    var ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    var m = main(country);
    projection.rotate([-d3.geoCentroid(m)[0], 0]).fitExtent([[W * 0.03, H * 0.03], [W * 0.97, H * 0.97]], m);
    base = projection.scale();
    origin = projection.translate();
  }
  function draw() {
    projection.scale(base * zoom).translate([W / 2 + (origin[0] - W / 2) * zoom + pan[0], H / 2 + (origin[1] - H / 2) * zoom + pan[1]]);
    var rgb = getComputedStyle(box).getPropertyValue("--t-main-rgb");
    g.clearRect(0, 0, W, H);
    g.beginPath(); path(country);
    g.fillStyle = "rgba(" + rgb + ",0.14)"; g.fill();
    g.strokeStyle = "rgba(" + rgb + ",0.85)"; g.lineWidth = 1.5; g.stroke();
    var seen = [], near = 20;
    here.forEach(function (p) {
      var on = type === "tutti" || p.tipo === type;
      p.pin.hidden = !on;
      if (!on) return;
      var xy = projection([p.lon, p.lat]);
      seen.push({ pin: p.pin, x: xy[0], y: xy[1] });
    });
    // due luoghi troppo vicini si scostano quel tanto da poterli prendere entrambi
    for (var turn = 0; turn < 8; turn++) {
      seen.forEach(function (a, i) {
        seen.slice(i + 1).forEach(function (b) {
          var dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
          if (d >= near) return;
          var k = (near - d) / 2 / d;
          a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k;
        });
      });
    }
    seen.forEach(function (s) { s.pin.style.left = s.x + "px"; s.pin.style.top = s.y + "px"; });
  }

  // ---------- nome e disegno sotto il mouse ----------
  function hint(p) {
    tip.innerHTML = window.TFS_DISEGNO(p.disegno);
    el("b", "", tip).textContent = texts(p).n;
    tip.hidden = false;
    var d = p.pin.getBoundingClientRect(), o = box.getBoundingClientRect();
    var left = d.right - o.left + 5;
    if (left + tip.offsetWidth > o.width - 10) left = d.left - o.left - 5 - tip.offsetWidth;
    tip.style.left = Math.round(Math.max(10, left) / 5) * 5 + "px";
    tip.style.top = Math.round(Math.max(10, Math.min(o.height - tip.offsetHeight - 10, d.top - o.top - tip.offsetHeight / 2)) / 5) * 5 + "px";
  }

  // ---------- la scheda ----------
  function sheet(p) {
    var t = texts(p);
    open = p;
    tip.hidden = true;
    card.textContent = "";
    var picture = el("div", "tp-sheet__art", card);
    if (p.foto) picture.style.backgroundImage = 'url("' + window.TFS_MEDIA(p.foto) + '")';
    else picture.innerHTML = window.TFS_DISEGNO(p.disegno);
    var shut = cross(card);
    shut.addEventListener("click", closeSheet);
    el("h3", "", card).textContent = t.n;
    el("p", "tp-sheet__where", card).textContent = t.w;
    var scroll = el("div", "tp-sheet__text", card);
    t.p.forEach(function (line) { el("p", "", scroll).textContent = line; });
    var list = el("dl", "", scroll);
    [["tp.when", t.q], ["tp.see", t.v], ["tp.time", t.t]].forEach(function (row) {
      if (!row[1]) return;
      el("dt", "", list).textContent = tr(row[0]);
      el("dd", "", list).textContent = row[1];
    });
    card.hidden = false;
  }
  function closeSheet() { card.hidden = true; open = null; }

  // ---------- filtri ----------
  TYPES.forEach(function (t) {
    var b = el("button", "tp-filter", filters);
    b.type = "button";
    b.innerHTML = '<i><svg viewBox="0 0 24 24" aria-hidden="true">' + t[1] + "</svg></i><span></span>";
    b.setAttribute("data-type", t[0]);
    b.addEventListener("click", function () {
      type = t[0];
      closeSheet();
      paint();
      draw();
    });
  });
  function paint() {
    Array.prototype.forEach.call(filters.children, function (b) {
      var key = b.getAttribute("data-type");
      b.setAttribute("aria-pressed", String(key === type));
      b.lastChild.textContent = tr("tp.type." + key);
    });
    none.textContent = tr("tp.none");
    here.forEach(function (p) { p.pin.setAttribute("aria-label", texts(p).n); });
  }

  // ---------- trascinare e avvicinarsi (rotella o due dita) ----------
  function at(e) { var r = area.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function scaleAt(point, factor) {
    var z = Math.max(1, Math.min(12, zoom * factor)), k = z / zoom;
    pan = [point[0] - W / 2 - (point[0] - W / 2 - pan[0]) * k, point[1] - H / 2 - (point[1] - H / 2 - pan[1]) * k];
    zoom = z;
    if (z === 1) pan = [0, 0];
    tip.hidden = true;
    draw();
  }
  canvas.addEventListener("pointerdown", function (e) {
    fingers[e.pointerId] = at(e);
    canvas.setPointerCapture(e.pointerId);
    closeSheet();
  });
  canvas.addEventListener("pointermove", function (e) {
    var was = fingers[e.pointerId];
    if (!was) return;
    var now = at(e), other = Object.keys(fingers).filter(function (id) { return id !== String(e.pointerId); })[0];
    fingers[e.pointerId] = now;
    if (other !== undefined) {
      var o = fingers[other], before = Math.hypot(was[0] - o[0], was[1] - o[1]);
      if (before) scaleAt([(now[0] + o[0]) / 2, (now[1] + o[1]) / 2], Math.hypot(now[0] - o[0], now[1] - o[1]) / before);
      return;
    }
    pan = [pan[0] + now[0] - was[0], pan[1] + now[1] - was[1]];
    draw();
  });
  function lift(e) { delete fingers[e.pointerId]; }
  canvas.addEventListener("pointerup", lift);
  canvas.addEventListener("pointercancel", lift);
  area.addEventListener("wheel", function (e) {
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    scaleAt(at(e), Math.pow(1.0015, -e.deltaY * (e.deltaMode ? 40 : 1)));
  }, { passive: false });

  function close() {
    closeSheet();
    tip.hidden = true;
    box.hidden = true;
    country = null;
    holder.classList.remove("has-country");
  }
  x.addEventListener("click", close);
  box.addEventListener("click", function (e) { e.stopPropagation(); });

  return {
    open: function (f, code, name) {
      country = f;
      type = "tutti";
      zoom = 1;
      pan = [0, 0];
      dots.textContent = "";
      here = places.filter(function (p) { return p.paese === code; });
      here.forEach(function (p) {
        var b = el("button", "tp-pin", dots);
        b.type = "button";
        p.pin = b;
        b.addEventListener("mouseenter", function () { if (window.matchMedia("(hover: hover)").matches) hint(p); });
        b.addEventListener("mouseleave", function () { tip.hidden = true; });
        b.addEventListener("click", function () { sheet(p); });
      });
      title.textContent = name;
      box.setAttribute("aria-label", name);
      filters.hidden = !here.length;
      none.hidden = !!here.length;
      box.hidden = false;
      holder.classList.add("has-country");
      paint();
      fit();
      draw();
    },
    back: function () { if (!card.hidden) closeSheet(); else close(); },
    close: close,
    render: function (name) {
      if (!country) return;
      title.textContent = name;
      paint();
      if (open) sheet(open);
    },
    shown: function () { return country; },
    resize: function () { if (country) { fit(); draw(); } }
  };
};
