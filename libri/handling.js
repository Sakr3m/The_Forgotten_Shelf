/* Modalità lettura: con Alt + trascinamento il libro si sposta di lato, entro i margini che avrebbe da aperto.
   La posizione resta salvata; il pallino accanto a quello della Modalità lettura la riporta al centro.
   Ctrl (Cmd sul Mac) + trascinamento: si evidenziano le parole di una pagina sola, per segnare dove si è arrivati.
   Il testo del libro non si copia. Con uno dei due tasti premuto il clic non volta pagina. */
(function () {
  var book = document.getElementById("bk-book");
  var reset = document.getElementById("bk-recentre");
  var KEY = "tfs.bk.shift";
  var EDGE = 25;
  var want = 0;        // dove lo si è messo, in px di progetto (schermo di 1920); resta anche fuori dalla lettura
  var dx = 0;          // dove sta adesso, in px dello schermo
  var drag = null;     // { from, start }: spostamento in corso
  var mark = null;     // { text, anchor }: evidenziazione in corso
  var swallow = false; // il clic che segue non deve fare altro
  var usedAlt = false;

  try { want = Number(window.localStorage.getItem(KEY)) || 0; } catch (e) { /* resta al centro */ }

  function zoomed() { return book.classList.contains("is-zoom"); }
  function unit() { return window.innerWidth / 1920; }

  // quanto ci si può allontanare dal centro. Vale la misura da aperto anche a libro chiuso: aprendosi, il piatto di
  // sinistra prende posto da quella parte e il libro non deve uscire dallo schermo
  function most() {
    var page = book.offsetWidth * (parseFloat(book.style.getPropertyValue("--bk-z")) || 1);
    return Math.max(0, document.documentElement.clientWidth / 2 - EDGE - page);
  }
  function place() {
    var limit = zoomed() ? most() : 0;
    dx = Math.max(-limit, Math.min(limit, want * unit()));
    var value = dx + "px";
    if (book.style.getPropertyValue("--bk-dx") !== value) book.style.setProperty("--bk-dx", value);
  }
  function keep() {
    try { window.localStorage.setItem(KEY, String(Math.round(want))); } catch (e) { /* ignora */ }
    reset.setAttribute("aria-disabled", String(!Math.round(want)));
  }
  reset.addEventListener("click", function () {
    want = 0;
    keep();
    place();
  });
  // si apre il libro, si entra o si esce dalla lettura
  new MutationObserver(place).observe(book, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", function () { window.setTimeout(place, 0); });
  keep();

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
    var move = e.altKey && !e.ctrlKey && !e.metaKey, pick = (e.ctrlKey || e.metaKey) && !e.altKey;
    // il pulsante di pagina appena premuto, con un tasto, si incornicerebbe: sembra la pagina intera evidenziata
    if (zoomed() && (move || pick) && book.contains(document.activeElement)) document.activeElement.blur();
    book.classList.toggle("is-grab", zoomed() && move && !drag);
    book.classList.toggle("is-marking", zoomed() && (pick || !!mark));
  }
  document.addEventListener("keydown", keys);
  document.addEventListener("keyup", function (e) {
    keys(e);
    // dopo uno spostamento, lasciare Alt non deve aprire il menu del browser
    if (e.key === "Alt" && usedAlt) { e.preventDefault(); usedAlt = false; }
  });
  window.addEventListener("blur", function () { book.classList.remove("is-grab", "is-marking"); });

  book.addEventListener("pointerdown", function (e) {
    swallow = false;
    if (e.button !== 0) return;
    if (book.classList.contains("is-marked")) clear();
    var pick = e.ctrlKey || e.metaKey;
    if (!zoomed() || (!pick && !e.altKey) || (pick && e.altKey)) return;
    e.preventDefault();
    swallow = true;
    keys(e);
    window.getSelection().removeAllRanges();
    if (!pick) {
      usedAlt = true;
      drag = { from: e.clientX, start: dx };
      book.classList.remove("is-grab");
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
  book.addEventListener("mousedown", function (e) { if (zoomed() && (e.ctrlKey || e.metaKey || e.altKey)) e.preventDefault(); });
  window.addEventListener("pointermove", function (e) {
    if (drag) {
      var limit = most();
      want = Math.max(-limit, Math.min(limit, drag.start + e.clientX - drag.from)) / unit();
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
