/* I tre pallini del frontespizio e quello che si fa col mouse sul libro. Valgono tutti solo in Modalità lettura
   (col libro piccolo i pallini non si vedono e il libro è quello normale). Sono tre interruttori:
   - Specchia (resta salvato): il libro si apre verso destra e si sfogliano le pagine di sinistra.
   - Sposta: i clic sul libro non voltano pagina, lo trascinano di lato. La posizione resta salvata.
   - Al centro (resta salvato, di base spento): acceso, il libro dimentica la posizione e riparte ogni volta dal centro.
   Ctrl (Cmd sul Mac) + trascinamento, in Modalità lettura: si evidenziano le parole di una pagina sola, per segnare
   dove si è arrivati. Il testo del libro non si copia. */
(function () {
  var book = document.getElementById("bk-book");
  var SHIFT_KEY = "tfs.bk.shift";
  var MIRROR_KEY = "tfs.bk.mirror";
  var CENTRE_KEY = "tfs.bk.centred";
  var EDGE = 25;
  var FADE = 250;
  var want = 0;        // dove lo si è messo, in px di progetto (schermo di 1920); resta anche fuori dalla lettura
  var dx = 0;          // dove sta adesso, in px dello schermo
  var moving = false;  // l'interruttore "sposta"
  var mirrored = false;
  var centred = false; // l'interruttore "al centro"
  var wasZoomed = false;
  var drag = null;     // { from, start }: spostamento in corso
  var mark = null;     // { text, anchor }: evidenziazione in corso
  var swallow = false; // il clic che segue non deve fare altro
  var flipping = false;

  try {
    want = Number(window.localStorage.getItem(SHIFT_KEY)) || 0;
    mirrored = window.localStorage.getItem(MIRROR_KEY) === "1";
    centred = window.localStorage.getItem(CENTRE_KEY) === "1";
  } catch (e) { /* al centro e dritto */ }

  function tr(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }
  function zoomed() { return book.classList.contains("is-zoom"); }
  function unit() { return window.innerWidth / 1920; }
  function save(key, value) { try { window.localStorage.setItem(key, value); } catch (e) { /* ignora */ } }

  /* ---------- i tre pallini ---------- */

  var TOOLS = [
    // nome, chiave, disegno
    ["mirror", "bk.flip", '<path d="M12 3v18" stroke-dasharray="2 3"/><path d="M9 7L3 12l6 5zM15 7l6 5-6 5z"/>'],
    ["move", "bk.move", '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>'],
    ["centre", "bk.resetPos", '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>']
  ];
  function isOn(name) { return name === "move" ? moving : name === "centre" ? centred : mirrored; }
  function paintTools() {
    Array.prototype.forEach.call(book.querySelectorAll(".bk__tool"), function (b) {
      b.setAttribute("aria-pressed", String(isOn(b.getAttribute("data-tool"))));
    });
  }
  // la riga dei pallini, rifatta ogni volta che si ridisegna il frontespizio (reader.js)
  function tools() {
    var row = document.createElement("div");
    row.className = "bk__tools";
    TOOLS.forEach(function (tool) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "bk__tool";
      b.setAttribute("data-tool", tool[0]);
      b.setAttribute("data-i18n-label", tool[1]);
      b.setAttribute("aria-label", tr(tool[1]));
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + tool[2] + "</svg>";
      b.setAttribute("aria-pressed", String(isOn(tool[0])));
      row.appendChild(b);
    });
    return row;
  }
  window.TFS_HANDLING = { tools: tools };

  book.addEventListener("click", function (e) {
    var b = e.target.closest(".bk__tool");
    if (!b) return;
    var name = b.getAttribute("data-tool");
    if (name === "move") {
      moving = !moving;
      book.classList.toggle("is-moving", moving);
      paintTools();
    } else if (name === "centre") {
      centred = !centred;
      save(CENTRE_KEY, centred ? "1" : "0");
      if (centred) recentre();
      paintTools();
      place();
    } else flip();
  });

  // in movimento le scritte si vedrebbero al rovescio: si gira da fermo, a libro spento, che poi si riaccende
  function turnAround() {
    book.classList.add("is-still");
    var on = mirrored && zoomed();
    book.classList.toggle("is-mirrored", on);
    book.style.setProperty("--bk-m", on ? "-1" : "1");
    place();
    void book.offsetWidth; // la nuova posizione vale subito, senza scorrerci
    book.classList.remove("is-still");
  }
  function canFade() { return book.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function fadeIn() {
    if (!canFade()) { flipping = false; return; }
    book.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE }).onfinish = function () { flipping = false; };
  }
  function flip() {
    if (flipping) return;
    mirrored = !mirrored;
    save(MIRROR_KEY, mirrored ? "1" : "0");
    paintTools();
    if (!canFade()) { turnAround(); return; }
    flipping = true;
    var out = book.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE, fill: "forwards" });
    out.onfinish = function () {
      turnAround();
      out.cancel();
      fadeIn();
    };
  }

  /* ---------- posizione ---------- */

  // fin dove si può andare, in px dal centro. Dalla parte in cui si apre il piatto, a libro chiuso si lascia anche
  // tutto il suo posto: così, aprendolo, ci sta e resta a 25 px dal bordo
  function bounds() {
    var page = book.offsetWidth * (parseFloat(book.style.getPropertyValue("--bk-z")) || 1);
    var half = document.documentElement.clientWidth / 2;
    var open = half - EDGE - page;            // libro aperto: due pagine attorno alla costola
    var closed = half - EDGE - page * 1.5;    // chiuso, dal lato del piatto: la costola a 25 px più una pagina
    var near = open, far = open;              // near: il lato verso cui il piatto si apre
    var shut = !book.classList.contains("is-open"), back = book.classList.contains("is-back");
    if (shut || back) near = closed;
    var leftward = back ? mirrored : !mirrored; // il piatto va (o è) a sinistra
    var min = leftward ? -near : -far, max = leftward ? far : near;
    if (min > max) min = max = (min + max) / 2; // schermo stretto
    return { min: min, max: max };
  }
  function clamp(x) {
    var b = bounds();
    return Math.max(b.min, Math.min(b.max, x));
  }
  function place() {
    dx = zoomed() ? clamp(want * unit()) : 0;
    var value = dx + "px";
    if (book.style.getPropertyValue("--bk-dx") !== value) book.style.setProperty("--bk-dx", value);
  }
  function keep() { save(SHIFT_KEY, String(Math.round(want))); }
  function recentre() {
    want = 0;
    keep();
  }
  // si apre il libro, si entra o si esce dalla lettura
  new MutationObserver(function () {
    if (zoomed() !== wasZoomed) {
      wasZoomed = zoomed();
      if (wasZoomed && centred) recentre();
      if (mirrored) { turnAround(); fadeIn(); } // specchiato solo in lettura
    }
    place();
  }).observe(book, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", function () { window.setTimeout(place, 0); });
  place();

  /* ---------- evidenziare ---------- */

  function textUnder(x, y) {
    return Array.prototype.filter.call(book.querySelectorAll("#bk-left .bk__text, #bk-right .bk__text"), function (n) {
      var r = n.parentNode.getBoundingClientRect(); // vale tutto il foglio, margini compresi
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    })[0];
  }
  // la parola attorno a un punto di un nodo di testo (su uno spazio: quella prima)
  function around(node, at) {
    var t = node.nodeValue, from = at, to;
    while (from > 0 && /\s/.test(t[from - 1]) && (from >= t.length || /\s/.test(t[from]))) from--;
    while (from > 0 && !/\s/.test(t[from - 1])) from--;
    to = from;
    while (to < t.length && !/\s/.test(t[to])) to++;
    return to > from ? { node: node, from: from, to: to } : null;
  }
  // la parola sotto il mouse. `strict`: solo se il mouse ci sta proprio sopra (così un clic nel vuoto non prende niente).
  // Se no, fuori dal testo vale la prima o l'ultima parola di questa pagina: mai l'altra
  function wordAt(text, x, y, strict) {
    var r = text.getBoundingClientRect();
    var last = text.lastElementChild;
    var end = Math.min(last ? last.getBoundingClientRect().bottom : r.bottom, r.bottom);
    var word = null;
    if (y < r.top || y > end) {
      if (strict) return null;
      var walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT), n, found = null;
      while ((n = walker.nextNode())) {
        if (!n.nodeValue.trim()) continue;
        found = n;
        if (y < r.top) break;
      }
      return found && around(found, y < r.top ? 0 : found.nodeValue.trimEnd().length - 1);
    }
    var px = Math.max(r.left + 1, Math.min(r.right - 1, x));
    if (document.caretPositionFromPoint) {
      var p = document.caretPositionFromPoint(px, y);
      if (p && p.offsetNode.nodeType === 3 && text.contains(p.offsetNode)) word = around(p.offsetNode, p.offset);
    } else if (document.caretRangeFromPoint) {
      var c = document.caretRangeFromPoint(px, y);
      if (c && c.startContainer.nodeType === 3 && text.contains(c.startContainer)) word = around(c.startContainer, c.startOffset);
    }
    if (!word || !strict) return word;
    var range = document.createRange();
    range.setStart(word.node, word.from);
    range.setEnd(word.node, word.to);
    var on = Array.prototype.some.call(range.getClientRects(), function (b) {
      return x >= b.left - 3 && x <= b.right + 3 && y >= b.top && y <= b.bottom;
    });
    return on ? word : null;
  }
  // sempre parole intere, dalla prima toccata a quella sotto il mouse
  function choose(to) {
    var a = mark.anchor;
    var back = to.node === a.node ? to.from < a.from : !!(to.node.compareDocumentPosition(a.node) & Node.DOCUMENT_POSITION_FOLLOWING);
    if (back) window.getSelection().setBaseAndExtent(a.node, a.to, to.node, to.from);
    else window.getSelection().setBaseAndExtent(a.node, a.from, to.node, to.to);
  }
  function clear() {
    window.getSelection().removeAllRanges();
    book.classList.remove("is-marked");
  }
  // il primo Esc toglie l'evidenziato, senza uscire dalla Modalità lettura
  window.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || !book.classList.contains("is-marked")) return;
    e.stopImmediatePropagation();
    clear();
  }, true);
  // è solo temporanea: se ne va voltando pagina, chiudendo il libro o uscendo dalla lettura (e non si salva)
  function forget() { if (book.classList.contains("is-marked")) clear(); }
  var slots = new MutationObserver(forget);
  ["bk-left", "bk-right"].forEach(function (id) { slots.observe(document.getElementById(id), { childList: true }); });
  new MutationObserver(function () {
    if (!zoomed() || !book.classList.contains("is-open")) forget();
  }).observe(book, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("selectionchange", function () {
    if (!mark && window.getSelection().isCollapsed) book.classList.remove("is-marked");
  });
  document.addEventListener("copy", function (e) {
    var node = window.getSelection().anchorNode;
    if (node && book.contains(node)) e.preventDefault();
  });
  book.addEventListener("dragstart", function (e) { e.preventDefault(); });

  /* ---------- tasti e mouse ---------- */

  function keys(e) {
    var pick = (e.ctrlKey || e.metaKey) && !e.altKey;
    // il pulsante di pagina appena premuto, con un tasto, si incornicerebbe: sembra la pagina intera evidenziata
    if (zoomed() && pick && book.contains(document.activeElement)) document.activeElement.blur();
    book.classList.toggle("is-marking", zoomed() && (pick || !!mark));
  }
  document.addEventListener("keydown", keys);
  document.addEventListener("keyup", keys);
  window.addEventListener("blur", function () { book.classList.remove("is-marking"); });

  book.addEventListener("pointerdown", function (e) {
    swallow = false;
    if (e.button !== 0 || e.target.closest(".bk__tool")) return;
    if (book.classList.contains("is-marked")) clear();
    var pick = (e.ctrlKey || e.metaKey) && !e.altKey;
    if (!zoomed() || (!pick && !moving)) return;
    e.preventDefault();
    swallow = true;
    window.getSelection().removeAllRanges();
    if (!pick) {
      drag = { from: e.clientX, start: dx };
      book.classList.add("is-dragging");
      return;
    }
    book.classList.add("is-marking"); // prima di cercare la parola: i pulsanti si tolgono di mezzo
    var text = textUnder(e.clientX, e.clientY);
    if (!text) return;
    mark = { text: text, anchor: wordAt(text, e.clientX, e.clientY, true) };
    if (mark.anchor) choose(mark.anchor);
  });
  // anche il mouse "vecchio stile" non deve selezionare per conto suo
  book.addEventListener("mousedown", function (e) { if (zoomed() && (e.ctrlKey || e.metaKey)) e.preventDefault(); });
  window.addEventListener("pointermove", function (e) {
    if (drag) {
      want = clamp(drag.start + e.clientX - drag.from) / unit();
      place();
    }
    if (!mark) return;
    if (!mark.anchor) {
      mark.anchor = wordAt(mark.text, e.clientX, e.clientY, true);
      if (!mark.anchor) return;
    }
    var to = wordAt(mark.text, e.clientX, e.clientY, false);
    if (to) choose(to);
  });
  function release(e) {
    if (drag) keep();
    drag = null;
    book.classList.remove("is-dragging");
    if (mark) {
      mark = null;
      book.classList.toggle("is-marked", !window.getSelection().isCollapsed);
    }
    keys(e);
  }
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  // prima di tutti gli altri: il clic di chi sposta o evidenzia non volta pagina e non esce dalla lettura
  window.addEventListener("click", function (e) {
    if (!swallow) return;
    swallow = false;
    e.stopPropagation();
    e.preventDefault();
  }, true);
  // sul Mac Ctrl+clic aprirebbe il menu
  book.addEventListener("contextmenu", function (e) { if (zoomed() && e.ctrlKey) e.preventDefault(); });
})();
