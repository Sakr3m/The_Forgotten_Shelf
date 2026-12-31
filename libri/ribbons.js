/* Il segnalibro: forme, colori, opacità. Il pallino col segnalibro è un interruttore: acceso, mostra le scelte
   dalla parte opposta, al posto della lista dei libri (#bk-mk).
   I disegni sono in px di progetto (schermo di 1920): il nastro è largo 20, con la cima in alto (y = 0); il bordo del libro
   sta a y = 50. Sopra il bordo c'è solo la testa di ogni forma: alta 50 px giusti (da y = 0 a 50) e larga fino a 40. */

window.TFS_RIBBONS = function (book) {
  var KEY = "tfs.bk.markStyle";
  var OPEN_KEY = "tfs.bk.markOpen"; // l'interruttore resta com'era anche ricaricando la pagina
  // in ordine di lista, a file di quattro: essenziali, tagli, nastri lavorati, motivi, bottega, oggetti, fantasia
  var SHAPES = ["plain", "tip", "tail", "arch",
    "chamfer", "slant", "three", "battle",
    "twin", "lines", "stitch", "waves",
    "fold", "calendar", "film", "eye",
    "point", "corner", "studs", "cord",
    "pen", "chain", "blade", "cross",
    "heart", "flame", "portal", "voidstar"];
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
  // Il nastro è largo 20 (lati a 1 e 19, col filetto) e comincia a y = 50, sul bordo del libro. Sopra c'è la testa:
  // da y = 1 (col filetto arriva a 0) a 50, larga da -10 a 30
  function thick(d, width, dash) { return line(d, ' style="stroke-width:' + width + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : "")); }
  function metal(d) { return '<path class="bk__metal" d="' + d + '"/>'; }
  function hole(x, y, rx, ry) { return '<ellipse class="bk__hole" cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + (ry || rx) + '"/>'; }
  function dot(x, y, r) { return '<circle class="bk__metal" cx="' + x + '" cy="' + y + '" r="' + r + '"/>'; }
  function rhomb(y, r, cls) {
    var w = Math.round(r * 0.8);
    return '<path class="' + cls + '" d="M10 ' + (y - r) + "L" + (10 + w) + " " + y + "L10 " + (y + r) + "L" + (10 - w) + " " + y + 'Z"/>';
  }
  function stem(n) { return path("M1 50H19V" + (n - 1) + "H1Z"); } // il nastro sotto una testa staccata
  // testa e nastro in un pezzo solo: `d` va dall'angolo (1, 50) all'angolo (19, 50)
  function head(d, n) { return path("M1 50" + d + "V" + (n - 1) + "H1Z"); }

  // il corpo a onde: i due lati vanno su e giù insieme, a tratti di 24
  function waves(n) {
    var d = "M1 50C-12 40 -10 26 2 22C12 18 14 10 6 1C24 1 30 12 30 22C30 34 16 38 19 50", y, k = 0;
    for (y = 50; y + 24 <= n - 1; y += 24, k++) d += "Q" + (k % 2 ? 14 : 24) + " " + (y + 12) + " 19 " + (y + 24);
    d += "V" + (n - 1) + "H1V" + y;
    for (; k > 0; k--, y -= 24) d += "Q" + (k % 2 ? 6 : -4) + " " + (y - 12) + " 1 " + (y - 24);
    return path(d + "Z");
  }

  var DRAW = {
    plain: function (n) { return path("M1 1H19V" + (n - 1) + "H1Z"); },
    tip: function (n) { return head("H-10L10 1L30 50H19", n); },
    tail: function (n) { return head("L-10 1L10 24L30 1L19 50", n); },
    arch: function (n) { return head("H-10V22C-10 9 -1 1 10 1C21 1 30 9 30 22V50H19", n); },
    chamfer: function (n) { return head("H-10V13L2 1H18L30 13V50H19", n); },
    slant: function (n) { return head("H-10V1L30 30V50H19", n); },
    three: function (n) { return head("H-10V1L0 20L10 1L20 20L30 1V50H19", n); },
    battle: function (n) { return head("H-10V1H-2V13H6V1H14V13H22V1H30V50H19", n); },
    twin: function (n) { return head("L-10 1L-4 9L2 1L10 38L16 14L23 22L30 14L19 50", n); },
    lines: function (n) {
      return head("L-10 12Q-10 1 1 1H19Q30 1 30 12L19 50", n) + line("M1 9L6 44M19 9L14 44M6 56V" + (n - 8) + "M14 56V" + (n - 8));
    },
    stitch: function (n) {
      return head("H-10V22L30 1V50H19", n) + line("M-5 26L25 10V45H-5Z", ' stroke-dasharray="5 5"') +
        line("M6 56H14V" + (n - 6) + "H6Z", ' stroke-dasharray="5 5"');
    },
    waves: waves,
    fold: function (n) {
      return head("H-10V1H16L30 15V50H19", n) + metal("M16 1V15H30Z") + line("M-3 16H9M-3 25H23M-3 34H23M-3 43H12");
    },
    calendar: function (n) {
      return head("H-10V7H30V50H19", n) + metal("M-10 7H30V17H-10Z") + thick("M0 1V11M20 1V11", 4) +
        thick("M-4 26H24M-4 34H24M-4 42H16", 4, "5 2");
    },
    film: function (n) {
      var holes = "";
      [5, 14, 23, 32, 41].forEach(function (y) { holes += "M-7 " + y + "h4v4h-4zM23 " + y + "h4v4h-4z"; });
      return head("H-10V1H30V50H19", n) + metal(holes) + line("M1 7H19V22H1ZM1 29H19V44H1Z") +
        thick("M6 56V" + (n - 5) + "M14 56V" + (n - 5), 3, "4 5");
    },
    eye: function (n) {
      return head("C-2 46 -10 36 -10 25C-5 14 2 7 10 1C18 7 25 14 30 25C30 36 22 46 19 50", n) +
        hole(10, 25, 9) + dot(10, 25, 3) + line("M-4 25Q10 8 24 25Q10 42 -4 25");
    },
    point: function (n) { return head("H-7V23L10 1L27 23V50H19", n) + rhomb(31, 13, "bk__metal"); },
    corner: function (n) {
      return head("H-10V1H30V50H19", n) + metal("M-9 2H6L-9 17ZM29 2H14L29 17ZM-9 49H6L-9 34ZM29 49H14L29 34Z") +
        rhomb(25, 10, "bk__metal") + hole(10, 25, 2);
    },
    studs: function (n) {
      var out = head("C-6 44 -10 34 -10 20V5Q0 10 10 1Q20 10 30 5V20C30 34 26 44 19 50", n) +
        dot(-2, 17, 3) + dot(22, 17, 3) + dot(10, 12, 3) + dot(10, 26, 4) + dot(10, 40, 3);
      for (var y = 62; y < n - 6; y += 18) out += dot(10, y, 2);
      return out;
    },
    cord: function (n) {
      var a = "M10 50", b = "M10 50", end = n - 40; // il rombo in fondo è centrato dove sta la X (25 dalla fine)
      for (var y = 50; y < end; y += 20) { a += "Q22 " + (y + 10) + " 10 " + (y + 20); b += "Q-2 " + (y + 10) + " 10 " + (y + 20); }
      return [a, b].map(function (d) { return '<path class="bk__cord-edge" d="' + d + '"/><path class="bk__cord" d="' + d + '"/>'; }).join("") +
        path("M10 1L30 25L10 49L-10 25Z") + line("M10 10L23 25L10 40L-3 25Z") + rhomb(25, 8, "bk__metal") +
        path("M10 " + (n - 43) + "L19 " + (n - 25) + "L10 " + (n - 7) + "L1 " + (n - 25) + "Z");
    },
    pen: function (n) {
      return stem(n) + metal("M10 1C11 11 26 21 22 32L17 42H3L-2 32C-6 21 9 11 10 1Z") + path("M-1 42H21V49H-1Z") +
        '<path class="bk__slit" d="M10 6V25"/>' + hole(10, 28, 3.5);
    },
    chain: function (n) { // un anello solo, grande
      var ring = "M10 1C21 1 30 12 30 25C30 38 21 49 10 49C-1 49 -10 38 -10 25C-10 12 -1 1 10 1Z" +
        "M10 11C5 11 0 17 0 25C0 33 5 39 10 39C15 39 20 33 20 25C20 17 15 11 10 11Z";
      return stem(n) + path(ring, ' fill-rule="evenodd"');
    },
    blade: function (n) { // fuori dal libro l'impugnatura (pomolo, presa, guardia), dentro tutta la lama
      return path("M1 49H19V" + (n - 17) + "L10 " + (n - 1) + "L1 " + (n - 17) + "Z") + line("M10 56V" + (n - 22)) +
        path("M7 12H13V42H7Z") + line("M7 18L13 15M7 25L13 22M7 32L13 29M7 39L13 36") +
        metal("M10 1L15 6L10 12L5 6Z") + metal("M-6 41Q10 46 26 41L27 45Q10 52 -7 45Z");
    },
    cross: function (n) { return head("H4V26H-10V12H4V1H16V12H30V26H16V50H19", n); },
    heart: function (n) { // a quadretti
      return stem(n) + metal("M5 49V42H0V34H-5V26H-10V8H-5V1H5V8H15V1H25V8H30V26H25V34H20V42H15V49Z") +
        '<path class="bk__shine" d="M-5 9H0V15H-5Z"/>';
    },
    flame: function (n) {
      return head("C-10 44 -12 30 -6 18C-5 27 -1 30 2 29C-3 18 8 12 10 1C19 10 14 19 18 23C22 22 23 17 22 12C32 22 33 42 19 50", n) +
        metal("M10 22C13 30 19 32 17 39C15 46 4 45 3 39C3 32 9 31 10 22Z");
    },
    portal: function (n) {
      return head("H-10V22C-10 9 -1 1 10 1C21 1 30 9 30 22V50H19", n) + hole(10, 27, 11, 18) + line("M10 16C17 21 16 35 10 38C6 35 6 29 10 27");
    },
    voidstar: function (n) { // una stella di quattro raggi, coi raggi piccoli in diagonale
      return stem(n) + metal("M10 1Q12 22 30 25Q12 28 10 49Q8 28 -10 25Q8 22 10 1Z") +
        line("M-4 11L3 18M24 11L17 18M-4 39L3 32M24 39L17 32") + hole(10, 25, 3);
    }
  };

  // un nastro lungo `length`; `cut`: se ne vede solo la testa (il resto continua dentro il libro)
  function svg(length, cut) {
    var art = DRAW[choice.shape](cut ? length + 60 : length);
    return '<svg class="bk__shape" viewBox="0 0 20 ' + length + '" aria-hidden="true">' + art + "</svg>";
  }

  // il segnalibro dentro la pagina
  function paint(button) {
    var tall = Math.round(book.offsetHeight * 1920 / window.TFS_DEVICE.box().w) - 35; // 735 px col libro alto 770
    button.innerHTML = svg(Math.max(200, tall));
  }
  // la punta che sporge quando la pagina è altrove
  function stubs(mark) { mark.innerHTML = svg(60, true); }

  /* ---------- la X alla base: si vede solo col mouse sopra il nastro ---------- */

  // il nastro nella pagina sta sotto il pulsante che la volta, quindi :hover non lo raggiunge: si guarda dove sta il mouse
  function hovering(e) {
    return Array.prototype.some.call(book.querySelectorAll(".bk__ribbon, .bk__mark"), function (n) {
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

  // il nastro da solo, grande una volta e mezza quello nella pagina e centrato sull'altezza del libro
  function paintBig() {
    var unit = window.TFS_DEVICE.box().w / 1920;
    var long = 400, tall = long * 1.5; // 30 x 600 px: alta quanto il libro, 50 px e più dal lettore e dalla barra in basso
    var r = book.getBoundingClientRect(), top = (r.top + r.height / 2 - panel.getBoundingClientRect().top) / unit - tall / 2;
    big.style.top = (top / 19.2) + "vw";
    big.style.height = (tall / 19.2) + "vw";
    big.innerHTML = svg(long);
  }

  // le iconcine della lista: disegnate solo all'apertura (rifarle sotto il mouse farebbe perdere il click)
  function paintIcons() {
    Array.prototype.forEach.call(shapes.querySelectorAll("button"), function (b) {
      var name = b.getAttribute("data-name");
      b.setAttribute("aria-checked", String(picked === name));
      choice.shape = name;
      b.innerHTML = svg(54, true);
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
    window.TFS_VEIL.close(preview);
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
      // come per i ventagli: il resto della colonna si scurisce (js/fan-veil.js)
      window.TFS_VEIL.open(preview, { keep: [box, big], close: function () { openShapes(false, true); } });
      return;
    }
    if (!shapesOpen) { if (!soft && !box.hidden) hideShapes(); return; }
    shapesOpen = false;
    choice.shape = picked; // chiusa senza scegliere: torna quella di prima
    preview.setAttribute("aria-expanded", "false");
    window.TFS_VEIL.close(preview);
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
    preview.innerHTML = svg(54, true); // la punta, nel colore scelto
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

  /* ----- numero di pagina accanto al segnalibro: sempre, solo al passaggio (di base) o mai; si ricorda nel browser.
     Il modo sta sul libro (data-page-number) e lo applica reader.css ----- */
  var PN_KEY = "tfs.bk.pageNumber";
  var PN_MODES = ["always", "hover", "never"];
  var pn = document.getElementById("bk-pn");
  var pnFan = document.getElementById("bk-pn-fan");
  var pnItems = Array.prototype.slice.call(pn.querySelectorAll(".bk__pn-item"));
  var pnMode = "hover";
  try { var kept = window.localStorage.getItem(PN_KEY); if (PN_MODES.indexOf(kept) >= 0) pnMode = kept; } catch (e) { /* ignora */ }

  function paintPageNumber() {
    book.setAttribute("data-page-number", pnMode);
    pnItems.forEach(function (b) {
      var on = b.getAttribute("data-mode") === pnMode;
      b.setAttribute("aria-checked", String(on));
      if (on) pnFan.innerHTML = b.innerHTML; // il pallino mostra il modo in uso
    });
  }
  // sotto la forma: il nome del modo toccato; poi torna quello della forma
  pnItems.forEach(function (b) {
    ["pointerenter", "focus"].forEach(function (type) {
      b.addEventListener(type, function () {
        var node = document.getElementById("bk-mk-shape-name");
        var key = "bk.pn." + b.getAttribute("data-mode");
        node.setAttribute("data-i18n", key);
        node.textContent = tr(key);
      });
    });
    ["pointerleave", "blur"].forEach(function (type) { b.addEventListener(type, function () { caption("shape"); }); });
  });
  // premuto, il ventaglio chiude anche la lista delle forme, come un clic sul nero
  pn.addEventListener("click", function (e) {
    openShapes(false);
    var item = e.target.closest(".bk__pn-item");
    if (!item) return;
    pnMode = item.getAttribute("data-mode");
    paintPageNumber();
    try { window.localStorage.setItem(PN_KEY, pnMode); } catch (err) { /* ignora */ }
  });
  paintPageNumber();

  fillColours();
  fillShapes();
  // qualunque altro comando (modalità lettura, lingua, pallini a destra...) chiude subito la lista, prima di fare il suo
  document.addEventListener("click", function (e) {
    if (!box.hidden && !box.contains(e.target) && !panel.contains(e.target)) openShapes(false);
  }, true);
  preview.addEventListener("click", function () { openShapes(!shapesOpen, true); }); // ripremuto: richiude senza cambiare forma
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
