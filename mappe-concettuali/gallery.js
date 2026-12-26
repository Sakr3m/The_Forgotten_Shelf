/* Vetrina: esempi, file, foglio vuoto e passaggio a tutto schermo. */

(function () {
  "use strict";
  var E = window.TFS_CM;
  if (!E) return; // sul telefono il banco non c'è

  var D = window.TFS_CM_DRAW;
  var EXAMPLES = window.TFS_CM_EXAMPLES;
  var page = document.getElementById("page");
  var canvas = document.getElementById("cm-canvas");
  var help = document.getElementById("cm-help");
  var fileInput = document.getElementById("cm-file");
  var ask = document.getElementById("cm-ask");

  // ---------- vetrina degli esempi ----------
  E.exBox = document.getElementById("cm-examples");

  // costruisce la mappa di un esempio nella lingua di adesso
  function build(mode, i) {
    var ex = EXAMPLES[mode][i], w = E.t("cm.words").split("|"), d = { nodes: [], edges: [], made: true, ex: i }, next = 1;
    function add(k, x, y, parent) {
      var n = { id: next++, x: x, y: y, text: w[k] || "", parent: parent };
      d.nodes.push(n);
      return n;
    }
    if (mode === "concept") {
      ex.nodes.forEach(function (n) { add(n[0], n[1], n[2], 0); });
      ex.edges.forEach(function (e) { d.edges.push({ a: e[0] + 1, b: e[1] + 1, label: w[e[2]] || "" }); });
      return E.clean(d, mode);
    }
    d.layout = ex.layout;
    var top = add(ex.tree[0], 0, 0, 0);
    ex.tree.slice(1).forEach(function (part) {
      var c = add(part[0], 0, 0, top.id);
      part.slice(1).forEach(function (k) { add(k, 0, 0, c.id); });
    });
    var out = E.clean(d, mode), parents = {};
    d.nodes.forEach(function (n) { parents[n.id] = n.parent; });
    function kids(p) { return out.nodes.filter(function (n) { return parents[n.id] === p.id; }); }
    E.layoutTree(out.nodes, kids, out.nodes[0], ex.layout);
    out.edges.forEach(function (e) {
      var a = E.byId(out.nodes, e.a), b = E.byId(out.nodes, e.b), set = E.branchEdge(a, b, ex.layout);
      e.ap = set.ap; e.bp = set.bp; e.t = !!a.main;
    });
    return out;
  }
  E.build = build;

  function showExamples() {
    var mode = E.state.mode, names = E.t(mode === "mind" ? "cm.namesMind" : "cm.namesConcept").split("|");
    document.getElementById("cm-extitle").textContent = E.t(mode === "mind" ? "cm.exMind" : "cm.exConcept");
    E.exBox.textContent = "";
    EXAMPLES[mode].forEach(function (ex, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "cm__pal";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", E.doc.ex === i);
      b.setAttribute("aria-label", names[i] || "");
      b.setAttribute("data-tip", mode + i); // per la sua spiegazione (info-tips.js)
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + EXAMPLES.icons[mode][i] + '"/></svg>';
      b.addEventListener("click", function () {
        confirmLoss(function () {
          E.remember();
          E.doc = E.state.docs[mode] = build(mode, i);
          E.clearSel();
          E.changed();
          E.center();
          nameRows();
        });
      });
      E.exBox.appendChild(b);
    });
  }

  function setMode(mode) {
    E.closeEdit(true);
    E.state.mode = mode;
    E.doc = E.state.docs[mode];
    E.clearSel();
    E.dirty();
    // la prima volta si vede il primo esempio; se un esempio è intatto, segue la lingua
    if (E.t("cm.words")) {
      if (!E.doc.made && !used()) E.doc = E.state.docs[mode] = build(mode, 0);
      else if (E.doc.ex >= 0) E.doc = E.state.docs[mode] = build(mode, E.doc.ex);
    }
    E.dirty();
    showExamples();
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
    window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  // quanto verrà grande l'immagine: il doppio della mappa, ma con il lato lungo di almeno 3000 pixel (entro i limiti del browser)
  function exportSize() {
    var r = E.bounds(), pad = 60;
    var w = r.x2 - r.x1 + pad * 2, h = r.y2 - r.y1 + pad * 2;
    var k = Math.min(Math.max(2, 3000 / Math.max(w, h)), 12000 / w, 12000 / h, Math.sqrt(60e6 / (w * h)));
    return { r: r, pad: pad, k: k, w: Math.round(w * k), h: Math.round(h * k) };
  }
  function exportPng() {
    var size = exportSize(), r = size.r, pad = size.pad, k = size.k;
    var c = document.createElement("canvas");
    c.width = size.w;
    c.height = size.h;
    var cg = c.getContext("2d");
    cg.fillStyle = D.BG;
    cg.fillRect(0, 0, c.width, c.height);
    cg.setTransform(k, 0, 0, k, (pad - r.x1) * k, (pad - r.y1) * k);
    E.paint(cg, false, null);
    c.toBlob(function (blob) { if (blob) download(blob, E.state.mode === "mind" ? "mind-map.png" : "concept-map.png"); });
  }

  var ACTIONS = {
    "tool-select": function () { E.setTool("select"); },
    "tool-move": function () { E.setTool("move"); },
    "delete": E.removeSel,
    dup: E.duplicate,
    group: E.makeGroup,
    ungroup: E.ungroup,
    fold: function () {
      var list = E.ids(E.sel.groups).map(E.group).filter(Boolean);
      if (list.length) E.apply(list, "closed", !list.every(function (q) { return q.closed; }));
    },
    rename: function () { var id = E.ids(E.sel.groups)[0]; if (id) E.edit({ group: id }); },
    tidy: E.tidy,
    center: E.center,
    zoomin: function () { zoomBy(1.25); },
    zoomout: function () { zoomBy(1 / 1.25); },
    branch: E.selectBranch,
    move: function () { E.panning = !E.panning; canvas.style.cursor = "default"; E.refresh(); },
    undo: function () { E.travel(E.history, E.future); },
    redo: function () { E.travel(E.future, E.history); },
    save: function () {
      download(new Blob([JSON.stringify({ app: "tfs-cm", v: 2, mode: E.state.mode, doc: E.doc })], { type: "application/json" }), E.state.mode === "mind" ? "mind-map.json" : "concept-map.json");
    },
    png: exportPng,
    open: function () { fileInput.click(); },
    done: function () { setFull(false); }
  };

  // lo zoom dei pulsanti tiene fermo il centro della lavagna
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
    });
  });

  // sotto ogni fila si legge il nome del pulsante sotto il mouse (altrimenti quello scelto)
  var rows = Array.prototype.slice.call(page.querySelectorAll(".cm__opts .cm__pals"));
  function nameRow(row, over) {
    var b = over || row.querySelector('[aria-checked="true"]');
    var text = b ? E.t(b.getAttribute("data-i18n-label")) || b.getAttribute("aria-label") : "";
    if (b && b.getAttribute("data-act") === "png") {
      var size = exportSize();
      text += " (" + size.w + " \u00d7 " + size.h + ")";
    }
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

  // prima di sostituire una mappa propria con un esempio o un file si chiede
  // foglio vuoto, per partire da zero: si apre subito in Modifica, perché è lì che si scrive
  document.getElementById("cm-blank").addEventListener("click", function () {
    confirmLoss(function () {
      E.remember();
      E.doc = E.state.docs[E.state.mode] = E.emptyDoc(E.state.mode);
      E.doc.made = true;
      E.clearSel();
      E.changed();
      nameRows();
      setFull(true);
    });
  });

  function used() { return E.doc.nodes.some(function (n) { return n.text; }) || E.doc.nodes.length > 1 || E.doc.groups.length > 0; }
  var onYes = null;
  function confirmLoss(run) {
    if (E.doc.ex >= 0 || !used()) return run(); // un esempio intatto si può sempre riprendere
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
    E.refresh();
    E.center();
  }
  function setFull(v) {
    if (swapping || v === page.classList.contains("is-full")) return;
    E.closeEdit(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return applyFull(v);
    swapping = true;
    page.classList.add("is-swapping", "is-out");
    window.setTimeout(function () {
      applyFull(v);
      page.classList.remove("is-out");
      window.setTimeout(function () { page.classList.remove("is-swapping"); swapping = false; }, 500);
    }, 500);
  }
  E.setFull = setFull;
  document.getElementById("cm-full").addEventListener("click", function () { setFull(true); });
})();
