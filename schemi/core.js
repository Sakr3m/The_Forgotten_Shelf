/* Banco di lavoro delle mappe: stato, documenti (con le mappe salvate da prima), memoria del browser, annulla/ripeti e selezione. */

(function () {
  "use strict";
  if (window.TFS_DEVICE.isMobile) return;

  var E = window.TFS_CM = {};
  var D = window.TFS_CM_DRAW;
  var page = document.getElementById("page");
  var canvas = document.getElementById("cm-canvas");
  var LAYOUTS = ["sides", "right", "down", "radial", "list"];
  var KEY = "tfs.cm";
  E.MAX_NODES = 5000;
  E.GRID = 20;
  E.g = canvas.getContext("2d");

  function t(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }
  E.t = t;
  function isFull() { return page.classList.contains("is-full"); }
  E.isFull = isFull;

  // ---------- stato ----------
  E.state = { mode: "mind", docs: {} };
  E.doc = null;                        // { v: 2, nodes, edges, groups, next, made, layout? }
  E.view = { x: 0, y: 0, z: 1 };
  E.history = { mind: [], concept: [] };
  E.future = { mind: [], concept: [] };
  E.sel = { nodes: {}, groups: {}, edge: 0 };
  E.tool = "select";            // select | move | shape | line
  E.style = {                   // quello che avrà la prossima cosa disegnata
    shape: "pill", f: window.TFS_CM_FONTS.DEFAULT, b: false, i: false, s: 25, n: 1, dash: 0, arrow: -1, route: -1
  };
  E.grid = 0;                   // 0 spenta, altrimenti quanto si vede: 25 o 50 per cento
  E.panning = false;            // pulsante Sposta della vetrina
  E.hoverGroup = 0;
  E.hoverNode = 0;
  E.clipboard = null;
  E.editing = null;             // { node } | { edge } | { group }
  E.fresh = 0;                  // l'ultima cosa disegnata: scegliere forma, linea o testo per la prossima non la cambia
  E.drag = null;

  try {
    var saved = JSON.parse(localStorage.getItem(KEY + ".style"));
    if (saved) {
      if (D.SHAPES.indexOf(saved.shape) >= 0) E.style.shape = saved.shape;
      E.style.b = !!saved.b; E.style.i = !!saved.i;
      if (window.TFS_CM_FONTS.valid(saved.f)) E.style.f = saved.f;
      if (saved.s) E.style.s = D.textSize(saved.s);
      if (saved.n >= 1 && saved.n <= 3) E.style.n = saved.n | 0;
      if (saved.dash >= 0 && saved.dash <= 3) E.style.dash = saved.dash | 0;
      if (saved.arrow >= -1 && saved.arrow <= 2) E.style.arrow = saved.arrow | 0;
      if (saved.route >= -1 && saved.route <= 2) E.style.route = saved.route | 0;
      E.grid = saved.grid === true || saved.grid === 50 ? 50 : saved.grid === 25 ? 25 : 0;
    }
  } catch (e) { /* niente */ }
  function saveStyle() {
    try { localStorage.setItem(KEY + ".style", JSON.stringify(Object.assign({ grid: E.grid }, E.style))); } catch (e) { /* niente */ }
  }
  E.saveStyle = saveStyle;
  // punte e andamento, se non scelti, dipendono dal tipo di mappa
  function arrowNow() { return E.style.arrow >= 0 ? E.style.arrow : E.state.mode === "concept" ? 1 : 0; }
  E.arrowNow = arrowNow;
  function routeNow() { return E.style.route >= 0 ? E.style.route : E.state.mode === "concept" ? 1 : 0; }
  E.routeNow = routeNow;

  // ---------- documenti ----------
  // vuoto: finché non si preme "Inizia" non c'è niente
  function emptyDoc() { return { v: 2, nodes: [], edges: [], groups: [], next: 1 }; }
  E.emptyDoc = emptyDoc;
  // appena iniziato: una prima nuvoletta al centro
  E.firstDoc = function () {
    var d = emptyDoc();
    d.nodes.push(newNode(d, 0, 0, { shape: "pill", main: true, s: 28, b: true, w: 170, h: 70 }));
    d.made = true;
    return d;
  };
  E.started = function (d) { return !!d && d.nodes.length > 0; };
  function newNode(d, x, y, more) {
    return Object.assign({ id: d.next++, x: x, y: y, w: 0, h: 0, shape: E.style.shape, text: "", f: E.style.f, b: E.style.b, i: E.style.i, s: E.style.s, auto: true, main: false, g: 0 }, more || {});
  }
  E.newNode = newNode;

  function num(v, min, max, def) { v = +v; return isFinite(v) ? Math.max(min, Math.min(max, v)) : def; }

  // controlla un documento letto da file o dalla memoria del browser (anche quelli di prima del banco: v1)
  function clean(d, mode) {
    if (!d || !Array.isArray(d.nodes) || d.nodes.length > E.MAX_NODES) throw new Error("bad");
    if (d.v !== 2) d = upgrade(d, mode);
    var ids = {}, gids = {}, out = { v: 2, nodes: [], edges: [], groups: [], next: 1, made: !!d.made };
    if (LAYOUTS.indexOf(d.layout) >= 0) out.layout = d.layout;
    function id(v) { out.next = Math.max(out.next, (v | 0) + 1); return v | 0; }
    (Array.isArray(d.groups) ? d.groups : []).forEach(function (q) {
      if (!q || !(q.id > 0) || gids[q.id]) return;
      gids[q.id] = { id: id(q.id), name: String(q.name || "").slice(0, 60), pos: ["top", "bottom", "left", "right", "inside"].indexOf(q.pos) >= 0 ? q.pos : "top",
        always: !!q.always, closed: !!q.closed, p: q.p | 0 };
      out.groups.push(gids[q.id]);
    });
    out.groups.forEach(function (q) { // niente anelli tra gli insiemi
      var seen = {}, p = q;
      while (p.p) {
        if (!gids[p.p] || seen[p.p] || p.p === q.id) { p.p = 0; break; }
        seen[p.p] = true; p = gids[p.p];
      }
    });
    d.nodes.forEach(function (n) {
      if (!n || typeof n.text !== "string" || !isFinite(n.x) || !isFinite(n.y) || !(n.id > 0) || ids[n.id]) throw new Error("bad");
      ids[n.id] = true;
      out.nodes.push({ id: id(n.id), x: +n.x, y: +n.y, w: num(n.w, 0, 4000, 0), h: num(n.h, 0, 4000, 0),
        shape: D.SHAPES.indexOf(n.shape) >= 0 ? n.shape : "pill", text: n.text.slice(0, 500), f: window.TFS_CM_FONTS.valid(n.f) ? n.f : window.TFS_CM_FONTS.DEFAULT, b: !!n.b, i: !!n.i,
        s: D.textSize(n.s), auto: !!n.auto, main: !!n.main, g: gids[n.g] ? n.g | 0 : 0 });
      E.cleanNode(n, out.nodes[out.nodes.length - 1]);
    });
    (Array.isArray(d.edges) ? d.edges : []).forEach(function (e) {
      if (!e || !ids[e.a] || !ids[e.b] || e.a === e.b) return;
      out.edges.push({ id: 0, a: e.a | 0, b: e.b | 0, ap: e.ap >= 0 && e.ap < D.PORTS ? e.ap | 0 : -1, bp: e.bp >= 0 && e.bp < D.PORTS ? e.bp | 0 : -1,
        n: num(e.n, 1, 3, 1) | 0, dash: num(e.dash, 0, 3, 0) | 0, arrow: num(e.arrow, 0, 2, 0) | 0, route: num(e.route, 0, 2, 1) | 0,
        t: !!e.t, label: String(e.label || "").slice(0, 120) });
      E.cleanRel(e, out.edges[out.edges.length - 1]);
    });
    out.edges.forEach(function (e) { e.id = out.next++; });
    return out;
  }
  E.clean = clean;

  // le mappe di prima (concetti con "parent", frecce solo nelle concettuali) diventano nuvolette e linee
  function upgrade(d, mode) {
    var mind = mode === "mind", out = { v: 2, nodes: [], edges: [], groups: [], made: d.made, layout: d.layout };
    var byId = {};
    d.nodes.forEach(function (n) {
      if (!n) throw new Error("bad");
      var main = mind && !n.parent;
      byId[n.id] = n;
      out.nodes.push({ id: n.id, x: n.x, y: n.y, text: n.text, shape: mind ? "pill" : "rect", auto: true, b: true, i: false, s: main ? 28 : 21, main: main, w: main ? 150 : 100, h: 0 });
    });
    if (mind) d.nodes.forEach(function (n) {
      var p = byId[n.parent];
      if (p) out.edges.push(branchEdge(p, n, d.layout || "sides"));
    });
    else (Array.isArray(d.edges) ? d.edges : []).forEach(function (e) {
      out.edges.push({ a: e.a, b: e.b, label: e.label, ap: -1, bp: -1, route: 1, arrow: 1 });
    });
    return out;
  }
  // il ramo di una mappa mentale: da che punto parte e dove arriva dipende dalla disposizione
  function branchEdge(p, c, layout) {
    var e = { a: p.id, b: c.id, ap: 0, bp: 8, n: 1, dash: 0, arrow: 0, route: 0, t: !!p.main || !p.parent, label: "" };
    if (layout === "down") { e.ap = 4; e.bp = 12; }
    else if (layout === "radial") { e.ap = -1; e.bp = -1; e.route = 1; }
    else if (layout === "list") { e.ap = 4; e.bp = 8; e.route = 2; }
    else if (c.x < p.x) { e.ap = 8; e.bp = 0; }
    return e;
  }
  E.branchEdge = branchEdge;

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.mode === "concept") E.state.mode = "concept";
      ["mind", "concept"].forEach(function (m) {
        try {
          var d = s.docs[m];
          // gli esempi di prima (e il foglio mai toccato) non sono una mappa propria: si riparte da "Inizia"
          if (d.ex >= 0 || (!d.made && d.nodes.length < 2 && !(d.nodes[0] && d.nodes[0].text))) return;
          E.state.docs[m] = clean(d, m);
        } catch (e) { /* si riparte vuota */ }
      });
    } catch (e) { /* niente */ }
    ["mind", "concept"].forEach(function (m) { if (!E.state.docs[m]) E.state.docs[m] = emptyDoc(); });
  }
  E.load = load;
  var saveTimer = 0;
  E.loaded = false;
  function flush() {
    window.clearTimeout(saveTimer);
    if (!E.loaded) return;
    var failed = false;
    try { localStorage.setItem(KEY, JSON.stringify(E.state)); } catch (e) { failed = true; /* memoria piena: resta finché la pagina è aperta */ }
    window.TFS_SAVE_WARN(failed);
  }
  function save() { window.clearTimeout(saveTimer); saveTimer = window.setTimeout(flush, 400); }
  E.save = save;
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", function () { if (document.hidden) flush(); });

  // ---------- annulla e ripeti ----------
  function snapshot() { return JSON.stringify(E.doc); }
  E.snapshot = snapshot;
  function remember(before) {
    var h = E.history[E.state.mode];
    h.push(before || snapshot());
    if (h.length > (window.TFS_DEVICE.isTablet ? 30 : 100)) h.shift(); // sul tablet la memoria è poca
    E.future[E.state.mode] = [];
    E.doc.made = true;
  }
  E.remember = remember;
  function travel(from, to) {
    E.closeEdit(true);
    var s = from[E.state.mode].pop();
    if (!s) return;
    to[E.state.mode].push(snapshot());
    E.doc = E.state.docs[E.state.mode] = JSON.parse(s);
    clearSel();
    E.changed();
  }
  E.travel = travel;

  // ---------- ricerca e selezione ----------
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  E.byId = byId;
  function node(id) { return byId(E.doc.nodes, id); }
  E.node = node;
  function edge(id) { return byId(E.doc.edges, id); }
  E.edge = edge;
  function group(id) { return byId(E.doc.groups, id); }
  E.group = group;
  function ids(map) { return Object.keys(map).map(Number); }
  E.ids = ids;
  function clearSel() { E.sel = { nodes: {}, groups: {}, edge: 0 }; }
  E.clearSel = clearSel;
  function selCount() { return ids(E.sel.nodes).length + ids(E.sel.groups).length; }
  E.selCount = selCount;
  // nuvolette di un insieme, anche quelle degli insiemi al suo interno
  function members(gid) {
    var inner = {}, more = true;
    inner[gid] = true;
    while (more) {
      more = false;
      E.doc.groups.forEach(function (q) { if (q.p && inner[q.p] && !inner[q.id]) { inner[q.id] = true; more = true; } });
    }
    return { groups: ids(inner), nodes: E.doc.nodes.filter(function (n) { return inner[n.g]; }) };
  }
  E.members = members;
  // tutte le nuvolette toccate dalla selezione (scelte o dentro un insieme scelto)
  function selectedNodes() {
    var map = {};
    ids(E.sel.nodes).forEach(function (id) { if (node(id)) map[id] = node(id); });
    ids(E.sel.groups).forEach(function (id) { members(id).nodes.forEach(function (n) { map[n.id] = n; }); });
    return Object.keys(map).map(function (k) { return map[k]; });
  }
  E.selectedNodes = selectedNodes;

  function placeholder(n) { return n.text ? "" : t(n.main ? "cm.topic" : "cm.idea"); }
  E.placeholder = placeholder;
  var scCache = null;
  function scene() { return scCache || (scCache = D.scene(E.doc, placeholder)); }
  E.scene = scene;
  function dirty() { scCache = null; }
  E.dirty = dirty;
})();
