/* Cerca un concetto: nel testo delle nuvolette, nei nomi degli insiemi e nelle scritte sulle linee.
   La mappa si centra su quello trovato; se sta in un insieme chiuso, l'insieme si apre (si può annullare). */
(function () {
  "use strict";
  var E = window.TFS_CM;
  if (!E) return; // sul telefono il banco non c'è

  var D = window.TFS_CM_DRAW;
  var page = document.getElementById("page");
  var button = document.getElementById("cm-find"), panel = document.getElementById("cm-search");
  var input = document.getElementById("cm-query"), count = document.getElementById("cm-hits");
  var hits = [], at = 0;
  E.found = null; // { kind: "node" | "group" | "edge", id }

  // maiuscole, minuscole e accenti non contano
  function plain(s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }

  function search() {
    var q = plain(input.value.trim()), out = [];
    if (q) {
      E.doc.nodes.forEach(function (n) { if (plain(n.text).indexOf(q) >= 0) out.push({ kind: "node", id: n.id }); });
      E.doc.groups.forEach(function (g) { if (plain(g.name).indexOf(q) >= 0) out.push({ kind: "group", id: g.id }); });
      E.doc.edges.forEach(function (e) { if (plain(e.label).indexOf(q) >= 0) out.push({ kind: "edge", id: e.id }); });
    }
    return out;
  }

  // il riquadro attorno a quello trovato, in misure della mappa
  E.foundBox = function (sc) {
    var f = E.found;
    if (f.kind === "node") return E.node(f.id) ? sc.targets[f.id] : null;
    if (f.kind === "edge") {
      var e = E.edge(f.id), geo = e && D.edgeGeo(sc, e);
      if (!geo) return null;
      var mid = D.at(geo.pts, D.length(geo.pts) / 2);
      return { x: mid.x, y: mid.y, w: 11 * e.label.length + 16, h: 28 };
    }
    var i;
    for (i = 0; i < sc.closed.length; i++) if (sc.closed[i].id === f.id) return sc.closed[i];
    for (i = 0; i < sc.frames.length; i++) {
      var r = sc.frames[i];
      if (r.id === f.id) return { x: (r.x1 + r.x2) / 2, y: (r.y1 + r.y2) / 2, w: r.x2 - r.x1, h: r.y2 - r.y1 };
    }
    return null;
  };

  // apre gli insiemi chiusi che nascondono quello trovato
  function reveal(f) {
    var gid = 0;
    if (f.kind === "node") gid = E.node(f.id).g;
    else if (f.kind === "group") gid = E.group(f.id).p;
    else {
      var e = E.edge(f.id), sc = E.scene();
      if (!D.edgeGeo(sc, e)) gid = E.node(e.a).g || E.node(e.b).g;
    }
    var shut = [], seen = 0;
    while (gid && E.group(gid) && seen++ < 100) {
      if (E.group(gid).closed) shut.push(E.group(gid));
      gid = E.group(gid).p;
    }
    if (!shut.length) return;
    E.remember();
    shut.forEach(function (q) { q.closed = false; });
    E.changed();
  }

  function show() {
    E.found = hits[at] || null;
    count.textContent = !input.value.trim() ? "" : (hits.length ? at + 1 : 0) + " / " + hits.length;
    if (E.found) {
      E.closeEdit(true);
      reveal(E.found);
      var box = E.foundBox(E.scene());
      if (box) {
        E.view.x = box.x;
        E.view.y = box.y;
        E.view.z = Math.max(1, E.view.z);
      }
    }
    E.redraw();
  }

  // si rifà la ricerca ogni volta: la mappa nel frattempo può essere cambiata
  function step(dir) {
    var old = hits[at];
    hits = search();
    var i = -1;
    hits.forEach(function (h, n) { if (old && h.kind === old.kind && h.id === old.id) i = n; });
    at = hits.length ? ((i < 0 ? (dir < 0 ? 0 : -1) : i) + dir + hits.length) % hits.length : 0;
    show();
  }

  function open() {
    E.closeFlys();
    panel.hidden = false;
    button.setAttribute("aria-expanded", "true");
    input.focus({ preventScroll: true });
    input.select();
    hits = search(); at = 0;
    show();
  }
  function close() {
    if (panel.hidden) return;
    panel.hidden = true;
    button.setAttribute("aria-expanded", "false");
    E.found = null;
    E.redraw();
  }

  button.addEventListener("click", function () { if (panel.hidden) open(); else close(); });
  input.addEventListener("input", function () { hits = search(); at = 0; show(); });
  document.getElementById("cm-find-prev").addEventListener("click", function () { step(-1); });
  document.getElementById("cm-find-next").addEventListener("click", function () { step(1); });
  input.addEventListener("keydown", function (e) {
    if (e.isComposing) return;
    if (e.key === "Enter") { e.preventDefault(); step(e.shiftKey ? -1 : 1); }
  });
  // Ctrl+F apre la ricerca, Esc la chiude (prima degli altri comandi, così non esce anche da Modifica)
  document.addEventListener("keydown", function (e) {
    if (!page.classList.contains("is-full")) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") { e.preventDefault(); open(); }
    else if (e.key === "Escape" && !panel.hidden) { e.stopPropagation(); close(); button.focus({ preventScroll: true }); }
  }, true);
  // uscendo da Modifica si chiude
  new MutationObserver(function () { if (!page.classList.contains("is-full")) close(); }).observe(page, { attributes: true, attributeFilter: ["class"] });
})();
