/* Il segnalibro: forme, colori, opacità. Il pallino col segnalibro è un interruttore: acceso, mostra le scelte
   dalla parte opposta, al posto della lista dei libri (#bk-mk).
   I disegni sono in px di progetto (schermo di 1920): largo 20, con la punta che sporge in alto (y = 0). */

window.TFS_RIBBONS = function (book) {
  var KEY = "tfs.bk.markStyle";
  var OPEN_KEY = "tfs.bk.markOpen"; // l'interruttore resta com'era anche ricaricando la pagina
  var SHAPES = ["plain", "tail", "tip", "waves", "arch", "chamfer", "slant", "battle", "lines", "film", "stitch", "calendar",
    "flame", "three", "corner", "studs", "eye", "portal", "fold", "point", "pen", "cross", "voidstar", "heart", "twin", "chain", "blade", "cord"];
  // "cover" è il colore del libro (quello di partenza), poi le tinte del sito; ogni altro colore si prende dalla barra
  var COLOURS = { cover: "#2b1a4a", gold: "#c9a227", bronze: "#8c5a2b", ivory: "#e4d3a8" };
  // le tappe della barra, dal bianco al nero; ogni tratto è lungo 100
  var STOPS = ["#ffffff", "#ff0000", "#ffff00", "#00ff00", "#00ffff", "#0000ff", "#ff00ff", "#000000"];
  var BOOK_COLOUR = { custode: "void" }; // il nome del colore di ogni libro (data-cover)
  function colourKey(name) { return "bk.colour." + (name === "cover" ? BOOK_COLOUR[book.getAttribute("data-cover")] : name); }
  // choice.colour è il nome di una tinta qui sopra oppure un "#rrggbb" preso dalla barra
  function isFree(value) { return /^#[0-9a-f]{6}$/.test(value); }
  function ink(value) { return isFree(value) ? value : COLOURS[value]; }
  function parts(hex) { return [1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16); }); }
  // il colore in un punto della barra, e il punto della barra più vicino a un colore
  function barColour(at) {
    var i = Math.min(Math.floor(at / 100), STOPS.length - 2), t = at / 100 - i, a = parts(STOPS[i]), b = parts(STOPS[i + 1]);
    return "#" + a.map(function (x, k) { var v = Math.round(x + (b[k] - x) * t); return (v < 16 ? "0" : "") + v.toString(16); }).join("");
  }
  function barAt(value) {
    var want = parts(value), best = 0, gap = Infinity;
    for (var at = 0; at <= (STOPS.length - 1) * 100; at++) {
      var d = parts(barColour(at)).reduce(function (sum, x, k) { return sum + (x - want[k]) * (x - want[k]); }, 0);
      if (d < gap) { gap = d; best = at; }
    }
    return best;
  }
  var choice = { shape: "plain", colour: "cover", opacity: "100" };
  try {
    var saved = JSON.parse(window.localStorage.getItem(KEY)) || {};
    if (SHAPES.indexOf(saved.shape) >= 0) choice.shape = saved.shape;
    if (COLOURS[saved.colour] || isFree(saved.colour)) choice.colour = saved.colour;
    var op = Math.round(Number(saved.opacity));
    if (op >= 10 && op <= 100) choice.opacity = String(op);
  } catch (e) { /* restano quelli di partenza */ }

  function tr(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }

  /* ---------- disegno ---------- */

  function path(d, extra) { return '<path class="bk__cloth" d="' + d + '"' + (extra || "") + "/>"; }
  function line(d, extra) { return '<path class="bk__thread" d="' + d + '"' + (extra || "") + "/>"; }
  // un nastro a onde: i due lati vanno su e giù insieme, a tratti di 24
  function waves(n) {
    var d = "M3 1H17", y, k = 0;
    for (y = 1; y + 24 <= n - 1; y += 24, k++) d += "Q" + (k % 2 ? 13 : 21) + " " + (y + 12) + " 17 " + (y + 24);
    d += "V" + (n - 1) + "H3V" + y;
    for (; k > 0; k--, y -= 24) d += "Q" + (k % 2 ? 7 : -1) + " " + (y - 12) + " 3 " + (y - 24);
    return path(d + "Z");
  }
  function thick(d, width, dash) { return line(d, ' style="stroke-width:' + width + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : "")); }
  function band(n) { return path("M2 1H18V" + (n - 1) + "H2Z"); }

  function metal(d) { return '<path class="bk__metal" d="' + d + '"/>'; }
  function hole(x, y, rx, ry) { return '<ellipse class="bk__hole" cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + (ry || rx) + '"/>'; }
  function dot(x, y, r) { return '<circle class="bk__metal" cx="' + x + '" cy="' + y + '" r="' + r + '"/>'; }
  function rhomb(y, r, cls) {
    var w = Math.round(r * 0.8);
    return '<path class="' + cls + '" d="M10 ' + (y - r) + "L" + (10 + w) + " " + y + "L10 " + (y + r) + "L" + (10 - w) + " " + y + 'Z"/>';
  }
  function stem(top, n) { return path("M5 " + top + "H15V" + (n - 1) + "H5Z"); } // il nastro stretto sotto un fregio

  var DRAW = {
    plain: function (n) { return path("M1 1H19V" + (n - 1) + "H1Z"); },
    tail: function (n) { return path("M1 1L10 11L19 1V" + (n - 1) + "H1Z"); },
    tip: function (n) { return path("M10 1L19 14V" + (n - 1) + "H1V14Z"); },
    waves: waves,
    arch: function (n) { return path("M1 10A9 9 0 0 1 19 10V" + (n - 1) + "H1Z"); },
    chamfer: function (n) { return path("M6 1H14L19 7V" + (n - 1) + "H1V7Z"); },
    slant: function (n) { return path("M1 14L19 1V" + (n - 1) + "H1Z"); },
    battle: function (n) { return path("M1 1H6V8H8V1H12V8H14V1H19V" + (n - 1) + "H1Z"); },
    lines: function (n) { return path("M1 10A9 9 0 0 1 19 10V" + (n - 1) + "H1Z") + line("M6 12V" + (n - 8) + "M14 12V" + (n - 8)); },
    film: function (n) { return band(n) + thick("M6 5V" + (n - 5) + "M14 5V" + (n - 5), 3, "4 5"); },
    stitch: function (n) { return path("M1 10L19 1V" + (n - 1) + "H1Z") + line("M6 13L14 9V" + (n - 6) + "H6Z", ' stroke-dasharray="5 5"'); },
    calendar: function (n) {
      return band(n) + line("M2 13H18M6 4V10M14 4V10") + thick("M5 20H15M5 27H15M5 34H15", 3, "3 1");
    },
    flame: function (n) { return path("M10 1C16 9 8 12 15 18C18 14 17 11 17 10C21 20 19 27 18 30V" + (n - 1) + "H2V28C-1 18 7 17 10 1Z"); },
    three: function (n) { return path("M1 1L5.5 11L10 1L14.5 11L19 1V" + (n - 1) + "H1Z"); },
    corner: function (n) { return band(n) + metal("M2 1H18V8L10 18L2 8Z") + hole(10, 7, 2); },
    studs: function (n) {
      var out = path("M2 8Q10 -3 18 8V" + (n - 1) + "H2Z");
      for (var y = 12; y < n - 6; y += 18) out += dot(10, y, 2);
      return out;
    },
    eye: function (n) { return band(n) + line("M3 20Q10 8 17 20Q10 32 3 20Z") + dot(10, 20, 2); },
    portal: function (n) { return path("M1 14A9 13 0 0 1 19 14V" + (n - 1) + "H1Z") + hole(10, 20, 5, 10); },
    fold: function (n) { return path("M1 1H12L19 10V" + (n - 1) + "H1Z") + metal("M12 1V10H19Z") + line("M5 18H15M5 25H15M5 32H11"); },
    point: function (n) { return path("M10 1L19 15V" + (n - 11) + "L10 " + (n - 1) + "L1 " + (n - 11) + "V15Z") + rhomb(30, 9, "bk__metal"); },
    pen: function (n) {
      return path("M6 30H14V" + (n - 1) + "H6Z") + path("M10 1L17 22L13 30H7L3 22Z") + line("M10 1V16M6 36H14") + dot(10, 19, 2);
    },
    cross: function (n) { return stem(26, n) + path("M7 4H13V11H19V19H13V26H7V19H1V11H7Z") + dot(10, 15, 1); },
    voidstar: function (n) { return stem(26, n) + metal("M10 1L12 12L19 15L12 18L10 30L8 18L1 15L8 12Z") + hole(10, 15, 2); },
    heart: function (n) { return stem(24, n) + metal("M3 4H8V8H12V4H17V8H19V15H16V19H13V23H11V26H9V23H7V19H4V15H1V8H3Z"); },
    twin: function (n) { return path("M1 5L5 10L9 5V" + (n - 1) + "H1Z") + path("M11 1L15 6L19 1V" + (n - 41) + "H11Z"); },
    chain: function (n) {
      var out = stem(56, n);
      for (var y = 9; y < 56; y += 10) out += '<ellipse class="bk__thread" cx="10" cy="' + y + '" rx="4" ry="6"/>';
      return out;
    },
    blade: function (n) {
      return path("M7 36H13V" + (n - 1) + "H7Z") + path("M10 1L15 12V31H5V12Z") + line("M10 8V30") + metal("M2 31H18V36H2Z");
    },
    cord: function (n) {
      var a = "M10 20", b = "M10 20";
      for (var y = 20; y < n - 20; y += 20) { a += "Q20 " + (y + 10) + " 10 " + (y + 20); b += "Q0 " + (y + 10) + " 10 " + (y + 20); }
      return [a, b].map(function (d) { return '<path class="bk__cord-edge" d="' + d + '"/><path class="bk__cord" d="' + d + '"/>'; }).join("") +
        rhomb(12, 11, "bk__cloth") + rhomb(12, 4, "bk__metal") + rhomb(Math.min(y + 9, n - 10), 8, "bk__cloth");
    }
  };

  // un nastro lungo `length`; `cut`: se ne vede solo la punta (il resto continua dentro il libro). `dir`: "up", "right", "left"
  function svg(length, dir, cut) {
    var turn = { up: "", right: "translate(" + length + " 0) rotate(90)", left: "translate(0 20) rotate(-90)" }[dir];
    var box = dir === "up" ? "0 0 20 " + length : "0 0 " + length + " 20";
    return '<svg class="bk__shape bk__shape--' + (dir === "up" ? "v" : "h") + '" viewBox="' + box + '" aria-hidden="true"><g transform="' + turn + '">' +
      DRAW[choice.shape](cut ? length + 60 : length) + "</g></svg>";
  }

  // il segnalibro dentro la pagina: in piedi e sdraiato (il CSS mostra quello giusto)
  function paint(button, left) {
    var tall = Math.round(book.offsetHeight * 1920 / window.innerWidth) - 35; // 735 px col libro alto 770
    button.innerHTML = svg(Math.max(200, tall), "up") + svg(460, left ? "left" : "right");
  }
  // le punte che sporgono quando la pagina è altrove
  function stubs(mark, tab, left) {
    mark.innerHTML = svg(60, "up", true);
    tab.innerHTML = svg(60, left ? "left" : "right", true);
  }

  /* ---------- la X alla base: si vede solo col mouse sopra il nastro ---------- */

  // il nastro nella pagina sta sotto il pulsante che la volta, quindi :hover non lo raggiunge: si guarda dove sta il mouse
  function hovering(e) {
    return Array.prototype.some.call(book.querySelectorAll(".bk__ribbon, .bk__mark, .bk__tab"), function (n) {
      var r = n.getBoundingClientRect();
      return r.width > 0 && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    });
  }
  book.addEventListener("pointermove", function (e) { book.classList.toggle("is-on-mark", e.pointerType === "mouse" && hovering(e)); });
  book.addEventListener("pointerleave", function () { book.classList.remove("is-on-mark"); });

  function removeButton(left) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bk__knob" + (left ? " bk__knob--left" : "");
    b.setAttribute("data-i18n-label", "bk.markRemove");
    b.setAttribute("aria-label", tr("bk.markRemove"));
    b.innerHTML = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2l6 6M8 2l-6 6"/></svg>';
    return b;
  }

  /* ---------- le opzioni del segnalibro al posto della lista ---------- */

  var redraw = function () {};
  var list = [document.getElementById("bk-head"), document.getElementById("bk-panel")]; // titolo "Libri" e lista
  var panel = document.getElementById("bk-mk");  // le opzioni del segnalibro, al loro posto
  var marker = document.getElementById("bk-marker");
  var range = document.getElementById("bk-mk-range");
  var hue = document.getElementById("bk-mk-hue");
  var preview = document.getElementById("bk-mk-preview"); // il pallino con la forma in uso
  var box = document.getElementById("bk-shapes");         // la lista con tutte le forme
  var big = document.getElementById("bk-big");            // il nastro ingrandito, al posto del libro
  var shapes = document.getElementById("bk-shapes-grid");
  var picked = "";  // la forma scelta, mentre il mouse ne fa provare un'altra
  var shapesOpen = false, shapesFade = []; // lista aperta; le sue dissolvenze in corso
  var marked = false, step = 0;            // interruttore acceso; a ogni cambio le dissolvenze di prima si fermano
  var fades = [];
  var FADE = 250;
  var grids = { colour: document.getElementById("bk-mk-colour") };

  function save() { try { window.localStorage.setItem(KEY, JSON.stringify(choice)); } catch (e) { /* ignora */ } }

  // il nome sotto la griglia: la scelta toccata oppure, a riposo, quella in uso
  function caption(kind, name) {
    var node = document.getElementById("bk-mk-" + kind + "-name");
    var value = name || choice[kind];
    var key = kind === "colour" ? colourKey(isFree(value) ? "custom" : value) : "bk." + kind + "." + value;
    node.setAttribute("data-i18n", key);
    node.textContent = tr(key);
  }

  function fillColours() {
    Object.keys(COLOURS).forEach(function (name) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "bk__pal bk__choice";
      b.setAttribute("role", "radio");
      b.setAttribute("data-name", name);
      b.setAttribute("data-i18n-label", colourKey(name));
      b.setAttribute("aria-label", tr(colourKey(name)));
      b.innerHTML = '<span class="bk__chip"></span>';
      b.addEventListener("click", function () {
        choice.colour = name;
        save();
        apply();
        redraw(); // le punte e il nastro nella pagina cambiano subito
      });
      ["pointerenter", "focus"].forEach(function (type) { b.addEventListener(type, function () { caption("colour", name); }); });
      ["pointerleave", "blur"].forEach(function (type) { b.addEventListener(type, function () { caption("colour"); }); });
      grids.colour.appendChild(b);
    });
  }

  function fillShapes() {
    SHAPES.forEach(function (name) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "bk__pal bk__choice";
      b.setAttribute("role", "radio");
      b.setAttribute("data-name", name);
      b.setAttribute("data-i18n-label", "bk.shape." + name);
      b.setAttribute("aria-label", tr("bk.shape." + name));
      // premuta: è la scelta, e la lista si chiude
      b.addEventListener("click", function () {
        picked = choice.shape = name;
        save();
        openShapes(false, true);
        apply();
        redraw();
        preview.focus({ preventScroll: true });
      });
      // toccata: pallino e nastro la mostrano subito, senza salvarla
      ["pointerenter", "focus"].forEach(function (type) { b.addEventListener(type, function () { tryShape(name); }); });
      ["pointerleave", "blur"].forEach(function (type) { b.addEventListener(type, function () { tryShape(picked); }); });
      shapes.appendChild(b);
    });
  }

  // il nastro da solo, grande 1,2 volte quello nella pagina e centrato sull'altezza del libro
  function paintBig() {
    var unit = window.innerWidth / 1920;
    var long = Math.max(200, Math.round(book.offsetHeight / unit) - 35), tall = Math.round(long * 1.2);
    var r = book.getBoundingClientRect(), top = (r.top + r.height / 2 - panel.getBoundingClientRect().top) / unit - tall / 2;
    big.style.top = (top / 19.2) + "vw";
    big.style.height = (tall / 19.2) + "vw";
    big.innerHTML = svg(long, "up");
  }

  // le iconcine della lista: disegnate solo all'apertura (rifarle sotto il mouse farebbe perdere il click)
  function paintIcons() {
    Array.prototype.forEach.call(shapes.querySelectorAll("button"), function (b) {
      var name = b.getAttribute("data-name");
      b.setAttribute("aria-checked", String(picked === name));
      choice.shape = name;
      b.innerHTML = svg(40, "up", true);
    });
    choice.shape = picked;
  }

  function tryShape(name) {
    if (!shapesOpen) return;
    choice.shape = name;
    paintPanel();
  }

  // una dissolvenza da 0,25 secondi; senza animazioni (o se chi guarda le ha ridotte) si passa subito alla fine
  function fade(node, from, to, list) {
    if (!node.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return Promise.resolve();
    var a = node.animate([{ opacity: from }, { opacity: to }], { duration: FADE, easing: "ease", fill: "forwards" });
    list.push(a);
    return new Promise(function (done) { a.onfinish = done; });
  }
  function stop(list) { list.splice(0).forEach(function (a) { a.cancel(); }); }

  // chiusa del tutto: tornano colore, opacità e libro
  function hideShapes() {
    stop(shapesFade);
    box.hidden = big.hidden = true;
    panel.classList.remove("is-picking");
    book.classList.remove("is-shaping");
    book.inert = false;
  }

  // soft: chiusura in dissolvenza (forma scelta, Esc). Senza, sparisce subito (un altro comando del sito)
  function openShapes(open, soft) {
    if (open) {
      if (shapesOpen) return;
      shapesOpen = true;
      hideShapes(); // se stava ancora svanendo
      picked = choice.shape;
      paintIcons();
      box.hidden = big.hidden = false;
      panel.classList.add("is-picking");  // colore e opacità lasciano il posto
      book.classList.add("is-shaping");   // il libro si fa da parte
      book.inert = true;                  // e intanto non si preme
      preview.setAttribute("aria-expanded", "true");
      paintBig();
      fade(box, 0, 1, shapesFade);
      fade(big, 0, choice.opacity / 100, shapesFade).then(function () { if (shapesOpen) stop(shapesFade); });
      return;
    }
    if (!shapesOpen) { if (!soft && !box.hidden) hideShapes(); return; }
    shapesOpen = false;
    choice.shape = picked; // chiusa senza scegliere: torna quella di prima
    preview.setAttribute("aria-expanded", "false");
    paintPanel();
    if (!soft) { hideShapes(); return; }
    stop(shapesFade);
    Promise.all([fade(box, 1, 0, shapesFade), fade(big, choice.opacity / 100, 0, shapesFade)]).then(function () {
      if (!shapesOpen) hideShapes();
    });
  }

  // le tinte chiare hanno il filetto scuro, se no sulla carta spariscono
  function edge(value) {
    var c = parts(ink(value));
    return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] > 170 ? "#8a6a1f" : "var(--tool)";
  }

  function paintPanel() {
    // il riquadro sta fuori dal libro: il colore dei fregi va letto e passato come valore
    panel.style.setProperty("--tool", getComputedStyle(book).getPropertyValue("--tool"));
    panel.style.setProperty("--bm", ink(choice.colour));
    panel.style.setProperty("--bm-edge", edge(choice.colour));
    panel.style.setProperty("--bm-op", choice.opacity / 100);
    Array.prototype.forEach.call(grids.colour.children, function (b) {
      var name = b.getAttribute("data-name");
      b.setAttribute("aria-checked", String(choice.colour === name));
      b.firstChild.style.background = COLOURS[name];
    });
    caption("colour");
    caption("shape");
    preview.innerHTML = svg(40, "up", true); // la punta, nel colore scelto
    if (shapesOpen) paintBig();
    var now = ink(choice.colour);
    if (barColour(Number(hue.value)) !== now) hue.value = String(barAt(now));
    hue.setAttribute("aria-valuetext", now.toUpperCase());
    range.value = choice.opacity;
    range.setAttribute("aria-valuetext", choice.opacity + "%");
    document.getElementById("bk-mk-value").textContent = choice.opacity + "%";
  }

  function apply() {
    book.style.setProperty("--bm", ink(choice.colour));
    book.style.setProperty("--bm-edge", edge(choice.colour));
    book.style.setProperty("--bm-op", choice.opacity / 100);
    if (!panel.hidden) paintPanel();
  }

  // la colonna di prima svanisce in 0,25 secondi, poi la nuova compare in 0,25. `now`: senza dissolvenze (pagina appena caricata)
  function toggle(open, now) {
    marked = open;
    marker.setAttribute("aria-pressed", String(open));
    try { window.localStorage.setItem(OPEN_KEY, open ? "1" : "0"); } catch (e) { /* ignora */ }
    if (!open) openShapes(false);
    var mine = ++step;
    var next = open ? [panel] : list, prev = open ? list : [panel];
    function swap() {
      if (mine !== step) return;
      stop(fades);
      prev.forEach(function (n) { n.hidden = true; });
      next.forEach(function (n) { n.hidden = false; });
      if (open) paintPanel();
      if (!now) Promise.all(next.map(function (n) { return fade(n, 0, 1, fades); })).then(function () { if (mine === step) stop(fades); });
    }
    stop(fades);
    var shown = prev.filter(function (n) { return !n.hidden; });
    if (now || !shown.length) swap();
    else Promise.all(shown.map(function (n) { return fade(n, 1, 0, fades); })).then(swap);
  }

  fillColours();
  fillShapes();
  // qualunque altro comando (modalità lettura, lingua, pallini a destra...) chiude subito la lista, prima di fare il suo
  document.addEventListener("click", function (e) {
    if (!box.hidden && !box.contains(e.target) && !panel.contains(e.target)) openShapes(false);
  }, true);
  preview.addEventListener("click", function () { openShapes(true); });
  window.addEventListener("resize", function () { openShapes(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || !shapesOpen) return;
    e.preventDefault();
    openShapes(false, true);
    preview.focus({ preventScroll: true });
  });
  marker.addEventListener("click", function () { toggle(!marked); });
  panel.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !shapesOpen) { e.preventDefault(); e.stopPropagation(); toggle(false); marker.focus({ preventScroll: true }); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight") e.stopPropagation(); // sulla riga dell'opacità non sfogliano
  });
  hue.addEventListener("input", function () {
    choice.colour = barColour(Number(hue.value));
    save();
    apply();
    redraw();
  });
  range.addEventListener("input", function () {
    choice.opacity = range.value;
    save();
    apply();
  });
  apply();
  try { if (window.localStorage.getItem(OPEN_KEY) === "1") toggle(true, true); } catch (e) { /* resta spento */ }

  return { paint: paint, stubs: stubs, removeButton: removeButton, onChange: function (fn) { redraw = fn; } };
};
