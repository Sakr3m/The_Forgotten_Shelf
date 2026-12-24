/* Il segnalibro: forme, colori, opacità e il ventaglio per sceglierli (i tre pallini a metà del nastro).
   I disegni sono in px di progetto (schermo di 1920): largo 20, con la punta che sporge in alto (y = 0). */

window.TFS_RIBBONS = function (book) {
  var KEY = "tfs.bk.markStyle";
  var SHAPES = ["tail", "point", "lines", "cord", "stitch", "clasp", "twin"];
  var COLOURS = { cover: "var(--cover)", red: "#7a1420", green: "#1f4d34", blue: "#1d3266", purple: "#46245f", gold: "#8a6a1f" };
  var OPACITIES = ["100", "80", "60", "40"];
  var choice = { shape: "tail", colour: "cover", opacity: "100" };
  try {
    var saved = JSON.parse(window.localStorage.getItem(KEY)) || {};
    if (SHAPES.indexOf(saved.shape) >= 0) choice.shape = saved.shape;
    if (COLOURS[saved.colour]) choice.colour = saved.colour;
    if (OPACITIES.indexOf(saved.opacity) >= 0) choice.opacity = saved.opacity;
  } catch (e) { /* restano quelli di partenza */ }

  function tr(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }

  /* ---------- disegno ---------- */

  function path(d, extra) { return '<path class="bk__cloth" d="' + d + '"' + (extra || "") + "/>"; }
  function line(d, extra) { return '<path class="bk__thread" d="' + d + '"' + (extra || "") + "/>"; }
  function rhomb(y, r, cls) {
    var w = Math.round(r * 0.8);
    return '<path class="' + cls + '" d="M10 ' + (y - r) + "L" + (10 + w) + " " + y + "L10 " + (y + r) + "L" + (10 - w) + " " + y + 'Z"/>';
  }

  var DRAW = {
    tail: function (n) { return path("M1 1L10 11L19 1V" + (n - 1) + "H1Z"); },
    point: function (n) { return path("M10 1L19 15V" + (n - 11) + "L10 " + (n - 1) + "L1 " + (n - 11) + "V15Z") + rhomb(30, 9, "bk__metal"); },
    lines: function (n) { return path("M1 10A9 9 0 0 1 19 10V" + (n - 1) + "H1Z") + line("M6 12V" + (n - 8) + "M14 12V" + (n - 8)); },
    cord: function (n) {
      var a = "M10 20", b = "M10 20";
      for (var y = 20; y < n - 20; y += 20) { a += "Q20 " + (y + 10) + " 10 " + (y + 20); b += "Q0 " + (y + 10) + " 10 " + (y + 20); }
      return [a, b].map(function (d) { return '<path class="bk__cord-edge" d="' + d + '"/><path class="bk__cord" d="' + d + '"/>'; }).join("") +
        rhomb(12, 11, "bk__cloth") + rhomb(12, 4, "bk__metal") + rhomb(Math.min(y + 9, n - 10), 8, "bk__cloth");
    },
    stitch: function (n) { return path("M1 10L19 1V" + (n - 1) + "H1Z") + line("M6 13L14 9V" + (n - 6) + "H6Z", ' stroke-dasharray="5 5"'); },
    clasp: function (n) {
      return path("M5 45H15V" + (n - 1) + "L10 " + (n - 6) + "L5 " + (n - 1) + "Z") + path("M1 10L10 1L19 10V40L10 49L1 40Z") +
        '<circle class="bk__hole" cx="10" cy="25" r="4"/>' + line("M5 13H15M5 37H15");
    },
    twin: function (n) { return path("M1 5L5 10L9 5V" + (n - 1) + "H1Z") + path("M11 1L15 6L19 1V" + (n - 41) + "H11Z"); }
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

  /* ---------- i tre pallini, la X e il ventaglio ---------- */

  function dot(kind, left) { // kind: "shape", "colour", "opacity" o "remove" (la X)
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bk__knob bk__knob--" + kind + (left ? " bk__knob--left" : "");
    var key = { shape: "bk.markShape", colour: "bk.markColour", opacity: "bk.markOpacity", remove: "bk.markRemove" }[kind];
    b.setAttribute("data-i18n-label", key);
    b.setAttribute("aria-label", tr(key));
    b.setAttribute("data-kind", kind);
    if (kind === "remove") b.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 6l8 8M14 6l-8 8"/></svg>';
    return b;
  }

  var pick = document.createElement("dialog"); // non è modale: si chiude cliccando fuori o con Esc
  pick.className = "bk__pick";
  pick.id = "bk-pick";
  document.body.appendChild(pick);
  var redraw = function () {};

  function items(kind) {
    var list = { shape: SHAPES, colour: Object.keys(COLOURS), opacity: OPACITIES }[kind];
    pick.textContent = "";
    list.forEach(function (name) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "bk__choice";
      var key = "bk." + kind + "." + name;
      if (kind === "opacity") {
        b.setAttribute("aria-label", name + "%");
        b.textContent = name + "%";
      } else {
        b.setAttribute("data-i18n-label", key);
        b.setAttribute("aria-label", tr(key));
        b.title = tr(key);
      }
      b.setAttribute("aria-pressed", String(choice[kind] === name));
      if (kind === "colour") {
        b.innerHTML = '<span class="bk__chip"></span>';
        b.firstChild.style.background = ink(name);
      } else if (kind === "shape") {
        // la punta del modello, nel colore scelto
        var keep = choice.shape;
        choice.shape = name;
        b.innerHTML = svg(40, "up", true);
        choice.shape = keep;
      }
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        choice[kind] = name;
        try { window.localStorage.setItem(KEY, JSON.stringify(choice)); } catch (err) { /* ignora */ }
        apply();
        Array.prototype.forEach.call(pick.children, function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        redraw();
      });
      pick.appendChild(b);
    });
  }

  function close() { if (pick.open) pick.close(); }

  // il ventaglio: le scelte su un arco di 140 px attorno al pallino, una ogni 25 gradi (così non coprono il nastro), verso la pagina
  // (di lato se il nastro è in piedi, in basso se è sdraiato)
  function spread(facing) {
    var count = pick.children.length;
    Array.prototype.forEach.call(pick.children, function (b, i) {
      var angle = (facing + 25 * (i - (count - 1) / 2) * (facing === 180 || facing === 90 ? -1 : 1)) * Math.PI / 180;
      b.style.setProperty("--x", (Math.cos(angle) * 140 / 19.2).toFixed(4) + "vw");
      b.style.setProperty("--y", (Math.sin(angle) * 140 / 19.2).toFixed(4) + "vw");
    });
  }

  function open(from) {
    var kind = from.getAttribute("data-kind");
    var same = pick.open && pick.getAttribute("data-kind") === kind;
    close();
    if (same) return;
    pick.setAttribute("data-kind", kind);
    apply();
    items(kind);
    var r = from.getBoundingClientRect();
    pick.style.left = r.left + r.width / 2 + "px"; // il perno del ventaglio è il centro del pallino
    pick.style.top = r.top + r.height / 2 + "px";
    spread(book.classList.contains("is-zoom") ? 90 : from.classList.contains("bk__knob--left") ? 180 : 0);
    pick.show();
  }

  // un clic fuori chiude soltanto: non volta pagina e non esce dalla Modalità lettura
  document.addEventListener("click", function (e) {
    if (!pick.open || pick.contains(e.target) || (e.target.closest && e.target.closest(".bk__knob"))) return;
    close();
    e.stopPropagation();
  }, true);
  document.addEventListener("keydown", function (e) {
    if (!pick.open) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); close(); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight") close(); // si sfoglia
  }, true);
  window.addEventListener("resize", close);

  // il riquadro sta fuori dal libro: il colore della copertina va letto e passato come valore
  function ink(name) { return name === "cover" ? getComputedStyle(book).getPropertyValue("--cover").trim() : COLOURS[name]; }
  function apply() {
    book.style.setProperty("--bm", COLOURS[choice.colour]);
    book.style.setProperty("--bm-op", choice.opacity / 100);
    pick.style.setProperty("--bm", ink(choice.colour));
    ["--cover", "--tool"].forEach(function (v) { pick.style.setProperty(v, getComputedStyle(book).getPropertyValue(v)); });
  }
  apply();

  return { paint: paint, stubs: stubs, dot: dot, open: open, close: close, onChange: function (fn) { redraw = fn; } };
};
