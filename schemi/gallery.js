/* Vetrina: tipo di mappa e scopo, file, Inizia e foglio vuoto, passaggio a tutto schermo. */

(function () {
  "use strict";
  var E = window.TFS_CM;
  if (!E) return; // sul telefono il banco non c'è

  var D = window.TFS_CM_DRAW;
  var page = document.getElementById("page");
  var canvas = document.getElementById("cm-canvas");
  var help = document.getElementById("cm-help");
  var fileInput = document.getElementById("cm-file");
  var ask = document.getElementById("cm-ask");

  // ---------- vetrina: tipo di mappa e scopo ----------
  var startBtn = document.getElementById("cm-blank"), editBtn = document.getElementById("cm-full");
  var ghost = document.getElementById("cm-ghost");
  var useBtns = Array.prototype.slice.call(page.querySelectorAll("[data-use]"));

  // prima di iniziare: "Inizia", Modifica spento e al centro il disegno di come si allarga il tipo di mappa scelto
  function paintHome() {
    var started = E.started(E.doc), key = started ? "cm.blank" : "cm.start";
    startBtn.setAttribute("data-i18n", key);
    startBtn.textContent = E.t(key);
    editBtn.disabled = !started;
    ghost.style.display = !started && !E.isFull() ? "" : "none";
    ghost.setAttribute("data-mode", E.state.mode);
    useBtns.forEach(function (b) { b.setAttribute("aria-checked", b.getAttribute("data-use") === E.use()); });
  }
  E.paintHome = paintHome;
  useBtns.forEach(function (b) {
    b.addEventListener("click", function () { E.setUse(b.getAttribute("data-use")); E.refresh(); });
  });

  function setMode(mode) {
    E.closeEdit(true);
    E.state.mode = mode;
    E.doc = E.state.docs[mode];
    E.clearSel();
    E.dirty();
    E.refresh();
    E.center();
    E.save();
  }
  E.setMode = setMode;

  // ---------- file ----------
  function download(blob, name) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
  }
  E.download = download;
  var ACTIONS = {
    "tool-select": function () { E.setTool("select"); },
    "tool-move": function () { E.setTool("move"); },
    "delete": E.removeSel,
    dup: E.duplicate,
    group: E.makeGroup,
    ungroup: E.ungroup,
    rename: function () { var id = E.ids(E.sel.groups)[0]; if (id) E.edit({ group: id }); },
    tidy: E.tidy,
    center: E.center,
    branch: E.selectBranch,
    move: function () { E.panning = !E.panning; canvas.style.cursor = "default"; E.refresh(); },
    undo: function () { E.travel(E.history, E.future); },
    redo: function () { E.travel(E.future, E.history); },
    save: function () {
      download(new Blob([JSON.stringify({ app: "tfs-cm", v: 2, mode: E.state.mode, doc: E.doc })], { type: "application/json" }), E.state.mode === "mind" ? "mind-map.json" : "concept-map.json");
    },
    png: function () { E.toggleExport(); },
    open: function () { fileInput.click(); },
    card: function () { E.setCardOn(!E.cardOn()); E.closeFlys(); if (E.cardOn()) E.setTool("select"); },
    done: function () { setFull(false); }
  };

  // lo zoom da tastiera (+ e −) tiene fermo il centro della lavagna
  function zoomBy(k) { var s = E.size(); E.zoom(k, s.w / 2, s.h / 2); }
  E.zoomBy = zoomBy;

  E.buttons.forEach(function (b) {
    // premendo un pulsante il riquadro di testo aperto si chiude e tiene quello che c'è scritto
    b.addEventListener("click", function () {
      E.closeEdit(true);
      if (b.disabled) return;
      if (b.hasAttribute("data-mode")) return setMode(b.getAttribute("data-mode"));
      var act = b.getAttribute("data-act");
      ACTIONS[act]();
      E.refresh();
      nameRows();
    });
  });

  // sotto ogni fila si legge il nome del pulsante sotto il mouse (altrimenti quello scelto)
  var rows = Array.prototype.slice.call(page.querySelectorAll(".cm__opts .cm__pals"));
  function nameRow(row, over) {
    var b = over || row.querySelector('[aria-checked="true"]');
    var text = b ? E.t(b.getAttribute("data-i18n-label")) || b.getAttribute("aria-label") : "";
    // per la risoluzione si legge la grandezza in pixel; dove non c'è niente da dire resta l'avviso di export.js
    if (b && E.exportLabel) text = E.exportLabel(b) || text;
    row.nextElementSibling.textContent = text;
  }
  E.nameRow = nameRow;
  function nameRows() {
    rows.forEach(function (row) { nameRow(row); });
  }
  E.nameRows = nameRows;
  rows.forEach(function (row) {
    row.addEventListener("mouseover", function (e) { nameRow(row, e.target.closest("button")); });
    row.addEventListener("mouseleave", function () { nameRow(row); });
    row.addEventListener("focusin", function (e) { nameRow(row, e.target.closest("button")); });
    row.addEventListener("click", function () { window.setTimeout(function () { nameRow(row); }, 0); });
  });

  // prima di sostituire la mappa si chiede. "Inizia" (o "Foglio vuoto", per ricominciare) apre subito il banco,
  // con la prima nuvoletta scelta: è lì che si scrive
  startBtn.addEventListener("click", function () {
    startBtn.blur(); // nel banco Invio deve scrivere nella nuvoletta, non ripremere il pulsante
    confirmLoss(function () {
      var mode = E.state.mode;
      if (E.started(E.doc)) E.remember();
      else { E.history[mode] = []; E.future[mode] = []; }
      E.doc = E.state.docs[mode] = E.firstDoc();
      E.clearSel();
      E.changed();
      nameRows();
      setFull(true);
    });
  });

  function used() { return E.doc.nodes.some(function (n) { return n.text; }) || E.doc.nodes.length > 1 || E.doc.groups.length > 0; }
  var onYes = null;
  function confirmLoss(run) {
    if (!used()) return run();
    onYes = run;
    ask.hidden = false;
    document.getElementById("cm-no").focus();
  }
  document.getElementById("cm-yes").addEventListener("click", function () { ask.hidden = true; if (onYes) onYes(); onYes = null; });
  document.getElementById("cm-no").addEventListener("click", function () { ask.hidden = true; onYes = null; });

  fileInput.addEventListener("change", function () {
    var f = fileInput.files[0];
    fileInput.value = "";
    if (!f) return;
    f.text().then(function (text) {
      var d = JSON.parse(text);
      if (d.app !== "tfs-cm") throw new Error("bad");
      var mode = d.mode === "concept" ? "concept" : "mind", next = E.clean(d.doc, mode);
      if (mode !== E.state.mode) setMode(mode);
      confirmLoss(function () {
        E.remember();
        E.doc = E.state.docs[mode] = next;
        E.clearSel();
        E.changed();
        E.center();
      });
    }).catch(function () {
      help.textContent = E.t("mg.badFile");
      window.setTimeout(E.refresh, 4000);
    });
  });

  // tutto schermo: mezzo secondo di dissolvenza in uscita e mezzo in entrata
  var swapping = false;
  function applyFull(v) {
    page.classList.toggle("is-full", v);
    E.clearSel();
    E.closeFlys();
    E.tool = "select";
    E.hoverNode = E.hoverGroup = 0;
    // appena iniziato, la prima nuvoletta è già scelta
    if (v && E.doc.nodes.length === 1 && !E.doc.nodes[0].text) E.sel.nodes[E.doc.nodes[0].id] = true;
    E.refresh();
    E.center();
    nameRows();
  }
  function setFull(v) {
    if (swapping || v === page.classList.contains("is-full")) return;
    E.closeEdit(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return applyFull(v);
    swapping = true;
    window.TFS_SWAP(page, function () { applyFull(v); }, function () { swapping = false; });
  }
  E.setFull = setFull;
  editBtn.addEventListener("click", function () { editBtn.blur(); setFull(true); });
})();
