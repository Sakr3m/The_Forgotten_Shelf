/* Modalità lettura: il libro si maneggia tenendo premuto un tasto.
   Alt + trascinamento: si sposta di lato, restando a 25 px dai bordi (in altezza riempie già lo schermo).
   Ctrl (Cmd sul Mac) + trascinamento: si evidenzia il testo di una pagina sola, per farne uno screenshot: sotto
   l'evidenziato compare la fonte. Il testo del libro non si copia.
   Con uno dei due tasti premuto il clic non volta pagina. */
(function () {
  var book = document.getElementById("bk-book") || document.querySelector(".bk__book");
  var EDGE = 25;
  var dx = 0;
  var drag = null;    // { from, start }: spostamento in corso
  var mark = null;    // { text, anchor }: evidenziazione in corso
  var swallow = false; // il clic che segue non deve fare altro
  var usedAlt = false;
  var source = null;  // la riga con la fonte, sotto l'evidenziato

  function zoomed() { return book.classList.contains("is-zoom"); }

  // quanto ci si può spostare di lato: chiuso il libro è largo una pagina, aperto due
  function place(x) {
    var r = book.offsetWidth * (parseFloat(book.style.getPropertyValue("--bk-z")) || 1);
    var half = book.classList.contains("is-open") ? r : r / 2;
    var most = Math.max(0, document.documentElement.clientWidth / 2 - EDGE - half);
    dx = zoomed() ? Math.max(-most, Math.min(most, x)) : 0;
    var value = dx + "px";
    if (book.style.getPropertyValue("--bk-dx") !== value) book.style.setProperty("--bk-dx", value);
  }
  // si apre il libro, o si esce dalla lettura: si rientra nei margini
  new MutationObserver(function () { place(dx); }).observe(book, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", function () { window.setTimeout(function () { place(dx); }, 0); });

  /* ---------- evidenziare ---------- */

  function textUnder(x, y) {
    return Array.prototype.filter.call(book.querySelectorAll("#bk-left .bk__text, #bk-right .bk__text"), function (n) {
      var r = n.parentNode.getBoundingClientRect(); // vale tutto il foglio, margini compresi
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    })[0];
  }
  // il punto del testo sotto il mouse; fuori dalla pagina si ferma all'inizio o alla fine: mai nell'altra
  function caret(text, x, y) {
    var r = text.getBoundingClientRect();
    var last = text.lastElementChild;
    var end = last ? last.getBoundingClientRect().bottom : r.bottom;
    if (y < r.top) return [text, 0];
    if (y >= Math.min(end, r.bottom)) return [text, text.childNodes.length];
    x = Math.max(r.left + 1, Math.min(r.right - 1, x));
    var at = null;
    if (document.caretPositionFromPoint) {
      var p = document.caretPositionFromPoint(x, y);
      if (p) at = [p.offsetNode, p.offset];
    } else if (document.caretRangeFromPoint) {
      var range = document.caretRangeFromPoint(x, y);
      if (range) at = [range.startContainer, range.startOffset];
    }
    return at && text.contains(at[0]) ? at : null;
  }

  function unsign() {
    if (source) source.remove();
    source = null;
  }
  // la fonte sta appena sotto le righe evidenziate (sopra, se in fondo non c'è posto): chi ritaglia se la porta dietro.
  // È dentro la pagina, quindi si sposta e gira con lei
  function sign(text) {
    unsign();
    var chosen = window.getSelection();
    if (chosen.isCollapsed || !chosen.rangeCount) return;
    var lines = chosen.getRangeAt(0).getClientRects();
    if (!lines.length) return;
    var page = text.parentNode;
    var box = page.getBoundingClientRect();
    var scale = box.width / page.offsetWidth || 1;
    var title = document.querySelector('[aria-current="true"][data-key^="menu."]');
    var name = title && window.TFS_T && window.TFS_T(title.getAttribute("data-key"));
    source = document.createElement("p");
    source.className = "bk__source";
    source.textContent = ["\u00a9 Sakrem", name, "The Forgotten Shelf"].filter(Boolean).join(" \u00b7 ");
    page.appendChild(source);
    var top = (lines[lines.length - 1].bottom - box.top) / scale + 2;
    if (top + source.offsetHeight > page.offsetHeight) top = (lines[0].top - box.top) / scale - source.offsetHeight - 2;
    source.style.top = top + "px";
  }
  // un'evidenziazione tolta (clic, Esc, pagina voltata) porta via la sua fonte
  document.addEventListener("selectionchange", function () { if (window.getSelection().isCollapsed) unsign(); });
  // il primo Esc toglie l'evidenziato, senza uscire dalla Modalità lettura
  window.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || !source) return;
    e.stopImmediatePropagation();
    window.getSelection().removeAllRanges();
    unsign();
  }, true);
  // il testo del libro non si copia e non si trascina via
  function inBook(node) { return !!node && book.contains(node); }
  document.addEventListener("copy", function (e) { if (inBook(window.getSelection().anchorNode)) e.preventDefault(); });
  book.addEventListener("dragstart", function (e) { e.preventDefault(); });

  /* ---------- tasti e mouse ---------- */

  function keys(e) {
    var move = e.altKey && !e.ctrlKey && !e.metaKey, pick = (e.ctrlKey || e.metaKey) && !e.altKey;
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
    if (source && e.button === 0) { window.getSelection().removeAllRanges(); unsign(); }
    if (!zoomed() || e.button !== 0) return;
    var pick = e.ctrlKey || e.metaKey;
    if (!pick && !e.altKey) return;
    e.preventDefault();
    swallow = true;
    keys(e);
    if (e.altKey && !pick) {
      usedAlt = true;
      drag = { from: e.clientX, start: dx };
      book.classList.remove("is-grab");
      book.classList.add("is-dragging");
    } else if (pick && !e.altKey) {
      book.classList.add("is-marking"); // prima di cercare la parola: i pulsanti si tolgono di mezzo
      window.getSelection().removeAllRanges();
      var text = textUnder(e.clientX, e.clientY);
      var at = text && caret(text, e.clientX, e.clientY);
      if (at) mark = { text: text, anchor: at };
    }
  });
  window.addEventListener("pointermove", function (e) {
    if (drag) place(drag.start + e.clientX - drag.from);
    if (!mark) return;
    var at = caret(mark.text, e.clientX, e.clientY);
    if (at) window.getSelection().setBaseAndExtent(mark.anchor[0], mark.anchor[1], at[0], at[1]);
  });
  function release(e) {
    drag = null;
    book.classList.remove("is-dragging");
    if (mark) {
      sign(mark.text);
      mark = null;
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
