/* Icone dei pallini tutte grandi uguali: il lato più lungo del disegno è di 20 px (a 1920), la linea resta spessa com'era;
   anche i tondi pieni di colore (biomi, acque, tipologie, colore del foglio) sono di 20 px.
   Se il disegno di un pallino cambia (ventagli che mostrano la scelta) la misura si rifà da capo.
   Vale per i pallini da 50 px indicati in data-fit sul tag <script> (senza data-fit: tutti quelli della pagina).
   Restano fuori i pallini delle grandezze, dove il tondo più o meno grande è l'informazione. */
(function () {
  var SIZE = 20, DOT = 20, BOX = 30;
  var only = document.currentScript.getAttribute("data-fit") || "button, a";
  var SKIP = "[data-px], [data-opt='size'] .mg__petal";
  var SHAPES = "path, circle, rect, line, polyline, polygon, ellipse, text";

  function fit(b) {
    if (b.matches(SKIP)) return;
    // il pallino che mostra la grandezza scelta: il suo punto resta piccolo, medio o grande
    if (b.querySelector('svg > circle[fill="currentColor"]:only-child') && b.closest("[role=radiogroup]")) return;
    var unit = window.TFS_DEVICE.box().w / 1920;
    if (Math.abs(b.offsetWidth - 50 * unit) > 2) return;
    Array.prototype.forEach.call(b.querySelectorAll("svg"), draw);
    Array.prototype.forEach.call(b.querySelectorAll("img"), picture);
  }
  // le miniature dipinte: si cerca quanta parte dell'immagine è disegnata e si porta quella a 20 px, al centro
  function picture(img) {
    if (!img.complete || !img.naturalWidth || img.getAttribute("data-fitted") === img.src) return;
    var w = img.naturalWidth, h = img.naturalHeight, c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    var g = c.getContext("2d"), a, x0 = w, y0 = h, x1 = 0, y1 = 0;
    g.drawImage(img, 0, 0);
    try { a = g.getImageData(0, 0, w, h).data; } catch (e) { return; }
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      if (a[(y * w + x) * 4 + 3] < 40) continue;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1);
    }
    if (x1 <= x0) return;
    var k = (img.classList.contains("mg__thumb--dot") ? DOT : SIZE) / Math.max(x1 - x0, y1 - y0) / 19.2; // vw per pixel dell'immagine
    img.style.width = w * k + "vw";
    img.style.height = h * k + "vw";
    img.style.flex = "none";
    img.style.transform = "translate(" + (50 - (x0 + x1) * 50 / w) + "%, " + (50 - (y0 + y1) * 50 / h) + "%)";
    img.setAttribute("data-fitted", img.src);
  }
  function draw(s) {
    if (s.tfsFitted && s.tfsFitted === s.firstElementChild) return; // già misurato e il disegno è quello di prima
    // disegno nuovo (o copiato da un pallino già misurato): si riparte dalle misure di partenza
    if (s.hasAttribute("data-vb")) {
      s.setAttribute("viewBox", s.getAttribute("data-vb"));
      s.style.width = s.style.height = "";
    }
    Array.prototype.forEach.call(s.querySelectorAll("[data-fitw]"), function (e) { e.style.strokeWidth = ""; e.removeAttribute("data-fitw"); });
    var unit = window.TFS_DEVICE.box().w / 1920;
    var vb = s.viewBox.baseVal, shown = parseFloat(getComputedStyle(s).width), ink;
    try { ink = s.getBBox(); } catch (e) { return; }
    if (!vb || !vb.width || !shown || !(ink.width || ink.height)) return; // non ancora disegnato: si riprova dopo

    var parts = Array.prototype.slice.call(s.querySelectorAll(SHAPES));
    var lines = parts.map(function (e) {
      var c = getComputedStyle(e);
      return c.stroke === "none" ? 0 : parseFloat(c.strokeWidth) * shown / vb.width / unit;
    });
    var thick = Math.max.apply(null, lines.concat(0));
    // un tondo colorato: si conta anche il suo bordo
    var dot = parts.length <= 2 && parts.every(function (e) { return e.tagName === "circle"; }) && !!parts[0] && getComputedStyle(parts[0]).fill !== "none";
    var side = Math.max(ink.width, ink.height) * BOX / (dot ? DOT - lines[0] : SIZE);

    parts.forEach(function (e, i) { if (lines[i]) { e.style.strokeWidth = lines[i] * side / BOX; e.setAttribute("data-fitw", ""); } });
    if (!s.hasAttribute("data-vb")) s.setAttribute("data-vb", s.getAttribute("viewBox"));
    s.setAttribute("viewBox", [ink.x + ink.width / 2 - side / 2, ink.y + ink.height / 2 - side / 2, side, side].join(" "));
    s.style.width = s.style.height = BOX / 19.2 + "vw"; // 30 px a 1920;
    s.style.flex = "none";
    s.style.overflow = "visible";
    s.tfsFitted = s.firstElementChild;
  }

  var waiting = false;
  function all() {
    waiting = false;
    Array.prototype.forEach.call(document.querySelectorAll(only), fit);
  }
  function later() {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(all);
  }
  // i pallini nati o mostrati dopo (ventagli, banco di lavoro, icone ridisegnate)
  new MutationObserver(later).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "hidden", "aria-hidden", "aria-expanded", "aria-pressed", "src"] });
  window.addEventListener("load", later);
  document.addEventListener("load", later, true); // una miniatura che finisce di caricarsi
  all();
})();
