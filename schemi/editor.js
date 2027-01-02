/* Tastiera e avvio. Per ultimo: gli altri file devono essere già caricati. */

(function () {
  "use strict";
  var E = window.TFS_CM;
  if (!E) return; // sul telefono il banco non c'è

  var D = window.TFS_CM_DRAW;
  var page = document.getElementById("page");
  var canvas = document.getElementById("cm-canvas");
  var ask = document.getElementById("cm-ask");

  document.addEventListener("cm:ink", function () { E.redraw(); });

  // Due frasi a turno sotto la lavagna, 5 secondi l'una (la dissolvenza è in style.css): prima quella sul dispositivo, poi condivisione e sostegno
  var note = document.getElementById("cm-note");
  var NOTES = ["mg.note", "cm.noteUse"], noteAt = 0;
  function caption() {
    note.style.width = "";
    note.textContent = (window.TFS_T && window.TFS_T(NOTES[noteAt])) || NOTES[noteAt];
  }
  // al cambio di frase il riquadro si allarga o si restringe piano, così rombi e righe non saltano
  function nextNote() {
    var from = window.getComputedStyle(note).width;
    noteAt = (noteAt + 1) % NOTES.length;
    caption();
    var to = window.getComputedStyle(note).width;
    if (from === "auto" || from === to) return;
    note.style.transition = "none";
    note.style.width = from;
    void note.offsetWidth; // fissa il punto di partenza
    note.style.transition = "";
    note.style.width = to;
  }
  note.addEventListener("transitionend", function () { note.style.width = ""; });
  note.addEventListener("animationiteration", nextNote);
  note.addEventListener("animationstart", function () { noteAt = 0; caption(); });
  document.addEventListener("tfs:lang", caption);
  caption();

  // ---------- tastiera ----------
  document.addEventListener("keydown", function (e) {
    if (!page.classList.contains("is-entered") || E.editing) return;
    if (!ask.hidden) { if (e.key === "Escape") ask.hidden = true; return; }
    if (!E.isFull()) return;
    if (e.target.closest && e.target.closest(".lang, .music, .wall, input:not([type=range]), textarea, select")) return;
    // sulla barra della grandezza le frecce muovono il pallino; le altre scorciatoie valgono lo stesso
    if (e.target.type === "range" && /^(Arrow|Home|End|Page)/.test(e.key)) return;
    var onButton = e.target.closest && e.target.closest("button, a");
    var mod = e.ctrlKey || e.metaKey, key = e.key.toLowerCase(), one = E.selectedNodes();
    var arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (mod && key === "z") { e.preventDefault(); E.travel(e.shiftKey ? E.future : E.history, e.shiftKey ? E.history : E.future); }
    else if (mod && key === "c") { if (E.copy()) e.preventDefault(); }
    else if (mod && key === "x") { if (E.copy()) { e.preventDefault(); E.removeSel(); } }
    else if (mod && key === "v") { e.preventDefault(); E.paste(); }
    else if (mod && key === "d") { e.preventDefault(); E.duplicate(); }
    else if (mod && key === "g") { e.preventDefault(); if (e.shiftKey) E.ungroup(); else E.makeGroup(); }
    else if (mod && key === "a") {
      e.preventDefault();
      E.clearSel();
      var sc = E.scene();
      sc.nodes.forEach(function (v) { E.sel.nodes[v.id] = true; });
      sc.closed.concat(sc.frames).forEach(function (v) { E.sel.groups[v.id] = true; });
      E.refresh(); E.redraw();
    }
    else if (mod && (key === "b" || key === "i") && one.length) { e.preventDefault(); E.setText(key, !one.every(function (n) { return n[key]; })); }
    else if (mod && key === "h") { e.preventDefault(); E.setPlain(); } // sempre fermato: nel browser apre la cronologia
    else if (mod) return;
    else if (e.shiftKey && key === "z") { e.preventDefault(); E.travel(E.future, E.history); }
    else if (e.key === "Escape") {
      if (E.flyOpen()) E.closeFlys();
      else if (E.tool !== "select") E.setTool("select");
      else if (E.selCount() || E.sel.edge) { E.clearSel(); E.refresh(); E.redraw(); }
      else E.setFull(false);
    }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); E.removeSel(); }
    else if (arrows[e.key] && one.length && !onButton) {
      e.preventDefault();
      var step = E.grid ? E.GRID : e.shiftKey ? 20 : e.repeat ? 10 : 4; // un tocco poco, tenendo premuto di più, con Maiusc ancora di più
      if (!e.repeat) E.remember();
      one.forEach(function (n) { n.x += arrows[e.key][0] * step; n.y += arrows[e.key][1] * step; });
      E.changed();
    }
    else if (e.key === "Tab" && one.length === 1 && !onButton) { e.preventDefault(); E.addChild(one[0]); }
    else if (e.key === "Enter" && !onButton) {
      e.preventDefault();
      if (one.length === 1 && !E.ids(E.sel.groups).length) E.edit({ node: one[0].id });
      else if (E.ids(E.sel.groups).length) E.edit({ group: E.ids(E.sel.groups)[0] });
      else if (E.sel.edge) E.edit({ edge: E.sel.edge });
    }
    else if (key === "+" || key === "-") {
      if (one.length) stepSize(key === "+" ? 1 : -1);
      else E.zoomBy(key === "+" ? 1.25 : 1 / 1.25);
    }
  });
  // uno scatto della barra della grandezza del testo
  function stepSize(by) {
    var bar = document.getElementById("cm-textsize");
    var next = Math.max(+bar.min, Math.min(+bar.max, +bar.value + by));
    if (next === +bar.value) return;
    bar.value = String(next);
    bar.dispatchEvent(new Event("input", { bubbles: true }));
    bar.dispatchEvent(new Event("change", { bubbles: true }));
  }
  window.addEventListener("blur", function () { E.pointers = {}; E.penDown = false; E.pinch = null; });

  // Ctrl (o Cmd) + rotella: la barra della grandezza, come negli altri banchi
  var turned = 0;
  window.addEventListener("wheel", function (e) {
    var bar = document.getElementById("cm-textsize");
    if (!(e.ctrlKey || e.metaKey) || !E.isFull() || !ask.hidden || !bar.getClientRects().length) return;
    e.preventDefault(); // niente zoom del foglio o del browser
    e.stopPropagation();
    turned += (e.deltaY || e.deltaX) * (e.deltaMode ? 40 : 1);
    if (Math.abs(turned) < 40) return; // i trackpad mandano tanti scatti piccoli
    var by = turned < 0 ? 1 : -1;
    turned = 0;
    stepSize(by);
  }, { passive: false, capture: true });

  // ---------- avvio ----------
  document.addEventListener("cm:enter", function (e) {
    E.setMode(e.detail);
    window.setTimeout(E.nameRows, 0);
  });
  document.addEventListener("tfs:lang", function () { window.setTimeout(function () {
    if (page.classList.contains("is-entered")) E.setMode(E.state.mode);
    E.nameRows();
  }, 0); });
  window.addEventListener("resize", function () { if (page.classList.contains("is-entered")) E.center(); });

  E.load();
  E.loaded = true;
  E.doc = E.state.docs[E.state.mode];
  E.refresh();
  window.setTimeout(E.nameRows, 300);
  // chi arriva dal generatore di mappe (un luogo portato qui) entra direttamente nella mappa concettuale
  if (window.location.hash === "#concettuale") (function go() {
    // finché la pagina carica non si entra (js/preload.js): si aspetta
    if (document.documentElement.classList.contains("is-loading")) return window.setTimeout(go, 200);
    window.setTimeout(function () {
      var medal = document.querySelector('.cm__medal[data-mode="concept"]');
      if (medal) medal.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      window.history.replaceState(null, "", window.location.pathname);
    }, 200);
  })();
  if (document.fonts && document.fonts.load) {
    Promise.all(["400", "700", "italic 400", "italic 700"].map(function (f) { return document.fonts.load(f + " 21px " + D.FONT, "Aаł"); })).then(function () {
      D.fontsChanged();
      // le nuvolette si rimisurano col font giusto
      if (page.classList.contains("is-entered")) { E.changed(); E.center(); }
    });
    document.fonts.addEventListener("loadingdone", function () { D.fontsChanged(); E.dirty(); E.redraw(); });
  }
  page.addEventListener("transitionend", function (e) { if (e.propertyName === "opacity" && e.target.id === "cm-stage") E.redraw(); });
})();
