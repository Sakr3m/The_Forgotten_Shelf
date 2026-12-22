/* Le due mappe (mentale e concettuale): la vetrina degli esempi e il banco di lavoro di "Modifica".
   Nel banco si disegnano nuvolette di varie forme, si collegano con linee di vari tipi e si raccolgono in insiemi.
   Le forme e il disegno stanno in draw.js. Tutto resta nel browser del visitatore (localStorage) o in file che
   scarica lui: al sito non va niente. */

(function () {
  "use strict";
  if (window.TFS_DEVICE.isMobile) return;

  var D = window.TFS_CM_DRAW;
  var EXAMPLES = window.TFS_CM_EXAMPLES;
  var LAYOUTS = EXAMPLES.mind.map(function (x) { return x.layout; });
  var KEY = "tfs.cm";
  var MAX_NODES = 5000, GRID = 20;

  var page = document.getElementById("page");
  var canvas = document.getElementById("cm-canvas");
  var g = canvas.getContext("2d");
  var editBox = document.getElementById("cm-edit");
  var help = document.getElementById("cm-help");
  var fileInput = document.getElementById("cm-file");
  var ask = document.getElementById("cm-ask");

  function t(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }
  function isFull() { return page.classList.contains("is-full"); }

  // ---------- stato ----------
  var state = { mode: "mind", docs: {} };
  var doc;                        // { v: 2, nodes, edges, groups, next, made, ex?, layout? }
  var view = { x: 0, y: 0, z: 1 };
  var history = { mind: [], concept: [] }, future = { mind: [], concept: [] };
  var sel = { nodes: {}, groups: {}, edge: 0 };
  var tool = "select";            // select | move | shape | line
  var style = {                   // quello che avrà la prossima cosa disegnata
    shape: "pill", b: false, i: false, s: "m", n: 1, dash: 0, arrow: -1, route: -1
  };
  var grid = false;
  var panning = false;            // pulsante Sposta della vetrina
  var hoverGroup = 0, hoverNode = 0;
  var clipboard = null;
  var editing = null;             // { node } | { edge } | { group }
  var fresh = 0;                  // l'ultima cosa disegnata: scegliere forma, linea o testo per la prossima non la cambia
  var drag = null;

  try {
    var saved = JSON.parse(localStorage.getItem(KEY + ".style"));
    if (saved) {
      if (D.SHAPES.indexOf(saved.shape) >= 0) style.shape = saved.shape;
      style.b = !!saved.b; style.i = !!saved.i;
      if (D.FS[saved.s]) style.s = saved.s;
      if (saved.n >= 1 && saved.n <= 3) style.n = saved.n | 0;
      if (saved.dash >= 0 && saved.dash <= 3) style.dash = saved.dash | 0;
      if (saved.arrow >= -1 && saved.arrow <= 2) style.arrow = saved.arrow | 0;
      if (saved.route >= -1 && saved.route <= 2) style.route = saved.route | 0;
      grid = !!saved.grid;
    }
  } catch (e) { /* niente */ }
  function saveStyle() {
    try { localStorage.setItem(KEY + ".style", JSON.stringify(Object.assign({ grid: grid }, style))); } catch (e) { /* niente */ }
  }
  // punte e andamento, se non scelti, dipendono dal tipo di mappa
  function arrowNow() { return style.arrow >= 0 ? style.arrow : state.mode === "concept" ? 1 : 0; }
  function routeNow() { return style.route >= 0 ? style.route : state.mode === "concept" ? 1 : 0; }

  // ---------- documenti ----------
  function emptyDoc(mode) {
    var d = { v: 2, nodes: [], edges: [], groups: [], next: 1 };
    if (mode === "mind") d.nodes.push(newNode(d, 0, 0, { shape: "pill", main: true, s: "l", b: true, w: 170, h: 70 }));
    return d;
  }
  function newNode(d, x, y, more) {
    return Object.assign({ id: d.next++, x: x, y: y, w: 0, h: 0, shape: style.shape, text: "", b: style.b, i: style.i, s: style.s, auto: true, main: false, g: 0 }, more || {});
  }

  function num(v, min, max, def) { v = +v; return isFinite(v) ? Math.max(min, Math.min(max, v)) : def; }

  // controlla un documento letto da file o dalla memoria del browser (anche quelli di prima del banco: v1)
  function clean(d, mode) {
    if (!d || !Array.isArray(d.nodes) || d.nodes.length > MAX_NODES) throw new Error("bad");
    if (d.v !== 2) d = upgrade(d, mode);
    var ids = {}, gids = {}, out = { v: 2, nodes: [], edges: [], groups: [], next: 1, made: !!d.made };
    if (LAYOUTS.indexOf(d.layout) >= 0) out.layout = d.layout;
    if (d.ex >= 0 && d.ex < EXAMPLES[mode].length) out.ex = d.ex | 0; // esempio ancora intatto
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
        shape: D.SHAPES.indexOf(n.shape) >= 0 ? n.shape : "pill", text: n.text.slice(0, 500), b: !!n.b, i: !!n.i,
        s: D.FS[n.s] ? n.s : "m", auto: !!n.auto, main: !!n.main, g: gids[n.g] ? n.g | 0 : 0 });
    });
    (Array.isArray(d.edges) ? d.edges : []).forEach(function (e) {
      if (!e || !ids[e.a] || !ids[e.b] || e.a === e.b) return;
      out.edges.push({ id: 0, a: e.a | 0, b: e.b | 0, ap: e.ap >= 0 && e.ap < D.PORTS ? e.ap | 0 : -1, bp: e.bp >= 0 && e.bp < D.PORTS ? e.bp | 0 : -1,
        n: num(e.n, 1, 3, 1) | 0, dash: num(e.dash, 0, 3, 0) | 0, arrow: num(e.arrow, 0, 2, 0) | 0, route: num(e.route, 0, 2, 1) | 0,
        t: !!e.t, label: String(e.label || "").slice(0, 120) });
    });
    out.edges.forEach(function (e) { e.id = out.next++; });
    return out;
  }

  // le mappe di prima (concetti con "parent", frecce solo nelle concettuali) diventano nuvolette e linee
  function upgrade(d, mode) {
    var mind = mode === "mind", out = { v: 2, nodes: [], edges: [], groups: [], made: d.made, ex: d.ex, layout: d.layout };
    var byId = {};
    d.nodes.forEach(function (n) {
      if (!n) throw new Error("bad");
      var main = mind && !n.parent;
      byId[n.id] = n;
      out.nodes.push({ id: n.id, x: n.x, y: n.y, text: n.text, shape: mind ? "pill" : "rect", auto: true, b: true, i: false, s: main ? "l" : "m", main: main, w: main ? 150 : 100, h: 0 });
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

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.mode === "concept") state.mode = "concept";
      ["mind", "concept"].forEach(function (m) {
        try { state.docs[m] = clean(s.docs[m], m); } catch (e) { /* si riparte vuota */ }
      });
    } catch (e) { /* niente */ }
    ["mind", "concept"].forEach(function (m) { if (!state.docs[m]) state.docs[m] = emptyDoc(m); });
  }
  var saveTimer = 0, loaded = false;
  function flush() {
    window.clearTimeout(saveTimer);
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* memoria piena: resta finché la pagina è aperta */ }
  }
  function save() { window.clearTimeout(saveTimer); saveTimer = window.setTimeout(flush, 400); }
  window.addEventListener("pagehide", flush);

  // ---------- annulla e ripeti ----------
  function snapshot() { return JSON.stringify(doc); }
  function remember(before) {
    var h = history[state.mode];
    h.push(before || snapshot());
    if (h.length > 100) h.shift();
    future[state.mode] = [];
    delete doc.ex;
    doc.made = true;
  }
  function travel(from, to) {
    closeEdit(true);
    var s = from[state.mode].pop();
    if (!s) return;
    to[state.mode].push(snapshot());
    doc = state.docs[state.mode] = JSON.parse(s);
    clearSel();
    changed();
  }

  // ---------- ricerca e selezione ----------
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function node(id) { return byId(doc.nodes, id); }
  function edge(id) { return byId(doc.edges, id); }
  function group(id) { return byId(doc.groups, id); }
  function ids(map) { return Object.keys(map).map(Number); }
  function clearSel() { sel = { nodes: {}, groups: {}, edge: 0 }; }
  function selCount() { return ids(sel.nodes).length + ids(sel.groups).length; }
  // nuvolette di un insieme, anche quelle degli insiemi al suo interno
  function members(gid) {
    var inner = {}, more = true;
    inner[gid] = true;
    while (more) {
      more = false;
      doc.groups.forEach(function (q) { if (q.p && inner[q.p] && !inner[q.id]) { inner[q.id] = true; more = true; } });
    }
    return { groups: ids(inner), nodes: doc.nodes.filter(function (n) { return inner[n.g]; }) };
  }
  // tutte le nuvolette toccate dalla selezione (scelte o dentro un insieme scelto)
  function selectedNodes() {
    var map = {};
    ids(sel.nodes).forEach(function (id) { if (node(id)) map[id] = node(id); });
    ids(sel.groups).forEach(function (id) { members(id).nodes.forEach(function (n) { map[n.id] = n; }); });
    return Object.keys(map).map(function (k) { return map[k]; });
  }

  function placeholder(n) { return n.text ? "" : t(n.main ? "cm.topic" : "cm.idea"); }
  var scCache = null;
  function scene() { return scCache || (scCache = D.scene(doc, placeholder)); }
  function dirty() { scCache = null; }

  // ---------- operazioni ----------
  function snap(v) { return grid ? Math.round(v / GRID) * GRID : v; }

  function addNode(x, y, more) {
    var n = newNode(doc, snap(x), snap(y), more);
    doc.nodes.push(n);
    dirty();
    return n;
  }
  function addEdge(a, ap, b, bp) {
    var same = doc.edges.filter(function (e) { return (e.a === a && e.b === b && e.ap === ap && e.bp === bp) || (e.a === b && e.b === a && e.ap === bp && e.bp === ap); })[0];
    if (same) return same;
    var e = { id: doc.next++, a: a, b: b, ap: ap, bp: bp, n: style.n, dash: style.dash, arrow: arrowNow(), route: routeNow(), t: false, label: "" };
    doc.edges.push(e);
    dirty();
    return e;
  }

  // un punto libero vicino a quello chiesto
  function freeSpot(x, y) {
    for (var i = 0; i < 60; i++) {
      var hit = doc.nodes.some(function (n) { return Math.abs(n.x - x) < 190 && Math.abs(n.y - y) < 80; });
      if (!hit) break;
      y += 100;
    }
    return { x: x, y: y };
  }
  // nuova nuvoletta già collegata a quella scelta (tasto Tab)
  function addChild(parent) {
    remember();
    var side = 1;
    if (state.mode === "mind") {
      var main = doc.nodes.filter(function (n) { return n.main; })[0];
      if (main && parent !== main) side = parent.x < main.x ? -1 : 1;
      else if (doc.edges.filter(function (e) { return e.a === parent.id && node(e.b).x >= parent.x; }).length > doc.edges.filter(function (e) { return e.a === parent.id && node(e.b).x < parent.x; }).length) side = -1;
    }
    var spot = state.mode === "mind" ? freeSpot(parent.x + side * 240, parent.y) : freeSpot(parent.x, parent.y + 160);
    var n = addNode(spot.x, spot.y);
    n.g = parent.g;
    n.b = parent.b; n.i = parent.i; // il figlio scrive come il padre
    var vertical = state.mode !== "mind";
    addEdge(parent.id, vertical ? 4 : side > 0 ? 0 : 8, n.id, vertical ? 12 : side > 0 ? 8 : 0).t = !vertical && !!parent.main;
    clearSel();
    sel.nodes[n.id] = true;
    changed();
    edit({ node: n.id });
  }

  function removeSel() {
    closeEdit(true);
    if (sel.edge) {
      remember();
      doc.edges = doc.edges.filter(function (e) { return e.id !== sel.edge; });
    } else {
      var gone = {}, goneGroups = {};
      selectedNodes().forEach(function (n) { gone[n.id] = true; });
      ids(sel.groups).forEach(function (id) { members(id).groups.forEach(function (k) { goneGroups[k] = true; }); });
      if (!ids(gone).length && !ids(goneGroups).length) return;
      remember();
      doc.nodes = doc.nodes.filter(function (n) { return !gone[n.id]; });
      doc.edges = doc.edges.filter(function (e) { return !gone[e.a] && !gone[e.b]; });
      doc.groups = doc.groups.filter(function (q) { return !goneGroups[q.id]; });
      prune();
    }
    clearSel();
    changed();
  }
  // un insieme rimasto vuoto sparisce
  function prune() {
    var more = true;
    while (more) {
      more = false;
      doc.groups = doc.groups.filter(function (q) {
        var used = doc.nodes.some(function (n) { return n.g === q.id; }) || doc.groups.some(function (k) { return k.p === q.id; });
        if (!used) more = true;
        return used;
      });
    }
  }

  // l'insieme più esterno che ha tutte le sue nuvolette scelte: raggruppando, va dentro quello nuovo per intero
  function wholeGroups() {
    var chosen = {}, whole = {};
    selectedNodes().forEach(function (n) { chosen[n.id] = true; });
    doc.groups.forEach(function (q) {
      var m = members(q.id).nodes;
      if (m.length && m.every(function (n) { return chosen[n.id]; })) whole[q.id] = true;
    });
    ids(whole).forEach(function (id) { var q = group(id); if (q.p && whole[q.p]) delete whole[id]; });
    return { chosen: chosen, whole: whole };
  }
  function makeGroup() {
    closeEdit(true);
    if (!selectedNodes().length) return;
    var w = wholeGroups(), inside = {};
    ids(w.whole).forEach(function (id) { members(id).nodes.forEach(function (n) { inside[n.id] = true; }); });
    var loose = ids(w.chosen).map(node).filter(function (n) { return !inside[n.id]; });
    if (loose.length + ids(w.whole).length < 1) return;
    remember();
    // il nuovo insieme sta dove stavano le cose scelte, se stavano tutte nello stesso
    var homes = loose.map(function (n) { return n.g; }).concat(ids(w.whole).map(function (id) { return group(id).p; }));
    var parent = homes.every(function (h) { return h === homes[0]; }) ? homes[0] : 0;
    var q = { id: doc.next++, name: "", pos: "top", always: true, closed: false, p: parent };
    doc.groups.push(q);
    loose.forEach(function (n) { n.g = q.id; });
    ids(w.whole).forEach(function (id) { group(id).p = q.id; });
    prune();
    clearSel();
    sel.groups[q.id] = true;
    changed();
    edit({ group: q.id });
  }
  function ungroup() {
    closeEdit(true);
    if (!ids(sel.groups).length) return;
    remember();
    ids(sel.groups).forEach(function (id) {
      var q = group(id);
      if (!q) return;
      doc.nodes.forEach(function (n) { if (n.g === id) n.g = q.p; });
      doc.groups.forEach(function (k) { if (k.p === id) k.p = q.p; });
      doc.groups = doc.groups.filter(function (k) { return k.id !== id; });
    });
    clearSel();
    changed();
  }
  function toggleGroup(id) {
    closeEdit(true);
    remember();
    var q = group(id);
    q.closed = !q.closed;
    changed();
  }

  // ---------- copia, incolla, duplica ----------
  function copy() {
    var nodes = selectedNodes();
    if (!nodes.length) return false;
    var w = wholeGroups(), inside = {}, groups = [];
    ids(w.whole).forEach(function (id) { members(id).groups.forEach(function (k) { inside[k] = true; }); });
    doc.groups.forEach(function (q) { if (inside[q.id]) groups.push(q); });
    var chosen = {};
    nodes.forEach(function (n) { chosen[n.id] = true; });
    clipboard = JSON.stringify({ nodes: nodes, edges: doc.edges.filter(function (e) { return chosen[e.a] && chosen[e.b]; }), groups: groups });
    return true;
  }
  function paste() {
    if (!clipboard) return;
    closeEdit(true);
    var c = JSON.parse(clipboard), map = {}, gmap = {};
    if (doc.nodes.length + c.nodes.length > MAX_NODES) return;
    remember();
    c.groups.forEach(function (q) { gmap[q.id] = q.id = doc.next++; });
    c.groups.forEach(function (q) { q.p = gmap[q.p] || (group(q.p) ? q.p : 0); doc.groups.push(q); });
    clearSel();
    c.nodes.forEach(function (n) {
      var old = n.id;
      n.id = map[old] = doc.next++;
      n.x += 40; n.y += 40; n.main = false;
      n.g = gmap[n.g] || (group(n.g) ? n.g : 0);
      doc.nodes.push(n);
      if (!gmap[n.g]) sel.nodes[n.id] = true;
    });
    c.edges.forEach(function (e) { e.id = doc.next++; e.a = map[e.a]; e.b = map[e.b]; doc.edges.push(e); });
    c.groups.forEach(function (q) { if (!inList(c.groups, q.p)) sel.groups[q.id] = true; });
    clipboard = JSON.stringify({ nodes: c.nodes, edges: c.edges, groups: c.groups }); // il prossimo incolla si sposta ancora
    changed();
  }
  function inList(list, id) { return list.some(function (x) { return x.id === id; }); }
  function duplicate() {
    var keep = clipboard;
    if (copy()) paste();
    clipboard = keep;
  }

  // ---------- applicare forma, linea e testo alla selezione ----------
  function chosenNodes() {
    var list = selectedNodes();
    return list.length === 1 && list[0].id === fresh ? [] : list;
  }
  function apply(list, prop, value) {
    var targets = list.filter(function (x) { return x[prop] !== value; });
    if (!targets.length) return;
    remember();
    targets.forEach(function (x) { x[prop] = value; });
    dirty();
    changed();
    placeEdit();
  }
  function setShape(shape) {
    style.shape = shape;
    saveStyle();
    apply(chosenNodes(), "shape", shape);
  }
  function setLine(prop, value) {
    style[prop] = value;
    saveStyle();
    // le linee scelte, o quelle tra le nuvolette scelte
    var chosen = {};
    chosenNodes().forEach(function (n) { chosen[n.id] = true; });
    apply(sel.edge ? (sel.edge === fresh ? [] : [edge(sel.edge)]) : doc.edges.filter(function (e) { return chosen[e.a] && chosen[e.b]; }), prop, value);
  }
  function setText(prop, value) {
    style[prop] = value;
    saveStyle();
    var list = editing && editing.node ? [node(editing.node)] : chosenNodes();
    apply(list, prop, value);
    if (editing) editStyle();
  }

  // ---------- disposizione automatica ----------
  // albero che cresce di lato (horiz; dir = 1 destra, -1 sinistra) o verso il basso
  function layoutTree(nodes, kids, rootNode, kind) {
    function box(n) { return D.box(n, placeholder(n)); }
    function grow(parent, children, dir, horiz) {
      var gap = horiz ? 18 : 30;
      function span(n) {
        var own = (horiz ? box(n).h : box(n).w) + gap, sum = 0;
        kids(n).forEach(function (k) { sum += span(k); });
        return Math.max(own, sum);
      }
      var spans = children.map(span), total = 0;
      spans.forEach(function (v) { total += v; });
      var at = (horiz ? parent.y : parent.x) - total / 2;
      var from = horiz ? parent.x + dir * box(parent).w / 2 : parent.y + box(parent).h / 2;
      children.forEach(function (c, i) {
        if (horiz) { c.x = from + dir * (70 + box(c).w / 2); c.y = at + spans[i] / 2; }
        else { c.x = at + spans[i] / 2; c.y = from + 65 + box(c).h / 2; }
        at += spans[i];
        grow(c, kids(c), dir, horiz);
      });
    }
    var r = rootNode, branches = kids(r);
    var ox = r.x, oy = r.y;
    r.x = 0; r.y = 0;
    if (kind === "sides") {
      grow(r, branches.filter(function (k, i) { return i % 2 === 0; }), 1, true);
      grow(r, branches.filter(function (k, i) { return i % 2 === 1; }), -1, true);
    } else if (kind === "right") grow(r, branches, 1, true);
    else if (kind === "down") grow(r, branches, 1, false);
    else if (kind === "radial") {
      var leaves = function (n) { return kids(n).reduce(function (sum, k) { return sum + leaves(k); }, 0) || 1; };
      (function spread(n, from, to, depth) {
        var at = from, all = leaves(n);
        kids(n).forEach(function (c) {
          var part = (to - from) * leaves(c) / all, a = at + part / 2;
          c.x = Math.cos(a) * depth * 250;
          c.y = Math.sin(a) * depth * 170;
          spread(c, at, at + part, depth + 1);
          at += part;
        });
      })(r, -Math.PI / 2, Math.PI * 1.5, 1);
    } else { // elenco rientrato
      var y = box(r).h / 2 + 35;
      (function list(n) {
        kids(n).forEach(function (c) {
          c.x = n.x + 32 + box(c).w / 2; c.y = y + box(c).h / 2 - 20; y += box(c).h + 14;
          list(c);
        });
      })(r);
    }
    var moved = {};
    (function shift(n) { if (moved[n.id]) return; moved[n.id] = true; n.x += ox; n.y += oy; kids(n).forEach(shift); })(r);
  }

  // Riordinando, un insieme chiuso si sposta tutto intero: si lavora sui "pezzi" che si vedono
  // (ogni nuvoletta visibile o insieme chiuso), poi lo spostamento passa alle nuvolette dentro.
  function units() {
    var sc = scene(), map = {}, list = [];
    doc.nodes.forEach(function (n) {
      var key = sc.rep[n.id], v = sc.targets[n.id];
      if (!map[key]) {
        map[key] = { id: key, x: v.x, y: v.y, x0: v.x, y0: v.y, w: v.w, h: v.h, shape: "rect", text: "-", s: "s", auto: false, main: false, members: [] };
        list.push(map[key]);
      }
      map[key].members.push(n);
      if (n.main) map[key].main = true;
    });
    var links = [];
    doc.edges.forEach(function (e) {
      var a = map[sc.rep[e.a]], b = map[sc.rep[e.b]];
      if (a && b && a !== b) links.push({ e: e, a: a, b: b });
    });
    return { list: list, links: links };
  }
  function place(list) {
    list.forEach(function (u) { u.members.forEach(function (n) { n.x += u.x - u.x0; n.y += u.y - u.y0; }); });
    dirty();
  }
  // quelli non collegati che finirebbero sotto a quelli riordinati scendono in fondo, in fila
  function clearAway(done, rest) {
    var bottom = -1e9, x = 1e9;
    done.forEach(function (u) { bottom = Math.max(bottom, u.y + u.h / 2); x = Math.min(x, u.x - u.w / 2); });
    rest.forEach(function (u) {
      var covered = done.some(function (q) { return Math.abs(q.x - u.x) < (q.w + u.w) / 2 + 20 && Math.abs(q.y - u.y) < (q.h + u.h) / 2 + 20; });
      if (!covered) return;
      u.x = x + u.w / 2; u.y = bottom + 60 + u.h / 2;
      x += u.w + 50;
    });
  }

  // mentale: si segue la rete a partire dal tema, e i rami si ridispongono attorno
  function tidyMind() {
    var all = units(), main = all.list.filter(function (u) { return u.main; })[0] || all.list[0], children = {}, seen = {}, queue = [main], done = [main];
    seen[main.id] = true;
    while (queue.length) {
      var p = queue.shift();
      children[p.id] = [];
      all.links.forEach(function (l) {
        var other = l.a === p ? l.b : l.b === p ? l.a : null;
        if (!other || seen[other.id]) return;
        seen[other.id] = true;
        children[p.id].push(other);
        queue.push(other);
        done.push(other);
      });
    }
    var kind = doc.layout || "sides";
    layoutTree(all.list, function (u) { return children[u.id] || []; }, main, kind);
    clearAway(done, all.list.filter(function (u) { return !seen[u.id]; }));
    all.links.forEach(function (l) {
      var p = (children[l.a.id] || []).indexOf(l.b) >= 0 ? l.a : (children[l.b.id] || []).indexOf(l.a) >= 0 ? l.b : null;
      if (!p) return;
      var set = branchEdge({ id: 1, x: p.x, main: p.main }, { x: (p === l.a ? l.b : l.a).x }, kind);
      l.e.ap = p === l.a ? set.ap : set.bp;
      l.e.bp = p === l.a ? set.bp : set.ap;
    });
    place(all.list);
  }

  // concettuale: a livelli dall'alto in basso, seguendo le frecce
  function tidyConcept() {
    var all = units(), linked = {};
    all.links.forEach(function (l) { linked[l.a.id] = linked[l.b.id] = true; });
    var list = all.list.filter(function (u) { return linked[u.id]; });
    if (!list.length) return;
    var layer = {}, mark = {}, back = {}, incoming = {}, out = {};
    all.links.forEach(function (l) { incoming[l.b.id] = true; (out[l.a.id] = out[l.a.id] || []).push(l); });
    function visit(id) {
      mark[id] = 1;
      (out[id] || []).forEach(function (l) {
        if (mark[l.b.id] === 1) back[l.e.id] = true;
        else if (!mark[l.b.id]) visit(l.b.id);
      });
      mark[id] = 2;
    }
    list.filter(function (u) { return !incoming[u.id]; }).concat(list).forEach(function (u) { if (!mark[u.id]) visit(u.id); });
    list.forEach(function (u) { layer[u.id] = 0; });
    for (var pass = 0; pass < list.length; pass++) {
      var moved = false;
      all.links.forEach(function (l) {
        if (!back[l.e.id] && layer[l.b.id] < layer[l.a.id] + 1) { layer[l.b.id] = layer[l.a.id] + 1; moved = true; }
      });
      if (!moved) break;
    }
    var rows = [], xs0 = list.map(function (u) { return u.x; });
    var left = Math.min.apply(null, xs0), right = Math.max.apply(null, xs0), y = Math.min.apply(null, list.map(function (u) { return u.y - u.h / 2; }));
    list.slice().sort(function (a, b) { return a.x - b.x; }).forEach(function (u) { (rows[layer[u.id]] = rows[layer[u.id]] || []).push(u); });
    rows.forEach(function (row, r) {
      // ognuno sotto la media di chi lo precede, per incrociare meno frecce
      var want = {};
      row.forEach(function (u) {
        var xs = all.links.filter(function (l) { return l.b === u && layer[l.a.id] < layer[u.id]; }).map(function (l) { return l.a.x; });
        want[u.id] = xs.length ? xs.reduce(function (a, b) { return a + b; }) / xs.length : u.x;
      });
      row.sort(function (a, b) { return want[a.id] - want[b.id]; });
      var total = -60, mean = 0, h = 0;
      row.forEach(function (u) { total += u.w + 60; h = Math.max(h, u.h); mean += want[u.id] / row.length; });
      var x = (r ? mean : (left + right) / 2) - total / 2;
      row.forEach(function (u) { u.x = x + u.w / 2; u.y = y + h / 2; x += u.w + 60; });
      y += h + 100;
    });
    clearAway(list, all.list.filter(function (u) { return !linked[u.id]; }));
    all.links.forEach(function (l) { l.e.ap = l.e.bp = -1; });
    place(all.list);
  }
  function tidy() {
    closeEdit(true);
    if (!doc.nodes.length) return;
    remember();
    if (state.mode === "mind") tidyMind(); else tidyConcept();
    changed();
    center();
  }

  // ---------- scrittura ----------
  function edit(what) {
    closeEdit(true);
    editing = what;
    var item = what.node ? node(what.node) : what.edge ? edge(what.edge) : group(what.group);
    editBox.value = what.node ? item.text : what.edge ? item.label : item.name;
    editBox.placeholder = what.node ? t(item.main ? "cm.topic" : "cm.idea") : t(what.edge ? "cm.verb" : "cm.groupName");
    editBox.maxLength = what.node ? 500 : what.edge ? 120 : 60;
    editBox.hidden = false;
    // se quello che si sta per scrivere è fuori dalla lavagna, la vista si sposta lì
    var at = anchor(), p = toScreen(at.x, at.y), area = size();
    view.x += (p.x - Math.max(60, Math.min(area.w - 60, p.x))) / scale();
    view.y += (p.y - Math.max(30, Math.min(area.h - 50, p.y))) / scale();
    editStyle();
    placeEdit();
    redraw();
    editBox.focus({ preventScroll: true });
    editBox.select();
  }
  function anchor() {
    var sc = scene();
    if (editing.node) { var n = sc.targets[editing.node]; return { x: n.x, y: n.y + (n.b ? n.b.dy : 0) }; }
    if (editing.edge) {
      var geo = D.edgeGeo(sc, edge(editing.edge));
      return geo ? D.at(geo.pts, D.length(geo.pts) / 2) : { x: view.x, y: view.y };
    }
    var f = sc.frames.filter(function (q) { return q.id === editing.group; })[0];
    if (f) { var pl = D.namePlace(f); return { x: pl.x + (pl.align === "left" ? 80 : pl.align === "right" ? -80 : 0), y: pl.y }; }
    var c = sc.closed.filter(function (q) { return q.id === editing.group; })[0];
    return c || { x: view.x, y: view.y };
  }
  function editStyle() {
    var n = editing.node && node(editing.node);
    editBox.style.fontWeight = n ? (n.b ? "700" : "400") : "700";
    editBox.style.fontStyle = n ? (n.i ? "italic" : "normal") : editing.edge ? "italic" : "normal";
  }
  function placeEdit() {
    if (!editing) return;
    var k = scale(), at = anchor(), p = toScreen(at.x, at.y), w = 200, h = 36, fs = 20;
    if (editing.node) {
      var n = node(editing.node), b = D.box(n, placeholder(n));
      fs = b.fs; w = Math.max(n.auto ? 240 : b.w * b.fx, 90); h = b.lines.length * b.lh;
    }
    editBox.style.fontSize = Math.max(13, fs * k) + "px";
    editBox.style.width = Math.max(120, w * k) + "px";
    editBox.style.height = "0px";
    editBox.style.height = Math.max(h * k + 4, editBox.scrollHeight + 4) + "px";
    editBox.style.left = (p.x - editBox.offsetWidth / 2) + "px";
    editBox.style.top = (p.y - editBox.offsetHeight / 2) + "px";
  }
  function closeEdit(keep) {
    if (!editing) return;
    var now = editing, value = editBox.value.trim();
    editing = null;
    editBox.hidden = true;
    var item = now.node ? node(now.node) : now.edge ? edge(now.edge) : group(now.group);
    if (item) {
      var prop = now.node ? "text" : now.edge ? "label" : "name";
      if (keep && value !== item[prop]) {
        remember();
        item[prop] = value;
      }
    }
    changed();
  }
  editBox.addEventListener("keydown", function (e) {
    e.stopPropagation();
    if (e.isComposing) return;
    var mod = e.ctrlKey || e.metaKey, key = e.key.toLowerCase();
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); closeEdit(true); }
    else if (e.key === "Escape") { e.preventDefault(); closeEdit(false); }
    else if (mod && (key === "b" || key === "i") && editing.node) { e.preventDefault(); setText(key, !node(editing.node)[key]); }
    else if (e.key === "Tab") {
      e.preventDefault();
      var n = editing && editing.node && node(editing.node);
      closeEdit(true);
      if (n) addChild(n);
    }
  });
  editBox.addEventListener("input", placeEdit);
  editBox.addEventListener("blur", function () { closeEdit(true); });

  // ---------- vista ----------
  function size() { return { w: canvas.clientWidth, h: canvas.clientHeight }; }
  function unit() { return window.innerWidth / 1920; }
  function scale() { return view.z * unit(); }
  function toScreen(x, y) { var s = size(), k = scale(); return { x: (x - view.x) * k + s.w / 2, y: (y - view.y) * k + s.h / 2 }; }
  function toWorld(px, py) { var s = size(), k = scale(); return { x: (px - s.w / 2) / k + view.x, y: (py - s.h / 2) / k + view.y }; }

  function bounds() {
    var sc = scene(), r = { x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9 };
    function add(x1, y1, x2, y2) { r.x1 = Math.min(r.x1, x1); r.y1 = Math.min(r.y1, y1); r.x2 = Math.max(r.x2, x2); r.y2 = Math.max(r.y2, y2); }
    sc.nodes.concat(sc.closed).forEach(function (n) { add(n.x - n.w / 2, n.y - n.h / 2, n.x + n.w / 2, n.y + n.h / 2); });
    sc.frames.forEach(function (f) {
      add(f.x1, f.y1, f.x2, f.y2);
      if (f.g.name) { var p = D.namePlace(f); add(p.x - (p.align === "right" ? 160 : 0), p.y - 14, p.x + (p.align === "left" ? 160 : 0), p.y + 14); }
    });
    return r.x1 > r.x2 ? { x1: -100, y1: -100, x2: 100, y2: 100 } : r;
  }
  function center() {
    var r = bounds(), s = size(), u = unit(), full = isFull();
    view.x = (r.x1 + r.x2) / 2;
    view.y = (r.y1 + r.y2) / 2;
    // nel banco si lascia posto alle due colonne di pulsanti
    view.z = Math.min(1.2, (s.w - (full ? 560 : 80) * u) / u / (r.x2 - r.x1), (s.h - (full ? 180 : 100) * u) / u / (r.y2 - r.y1));
    view.z = Math.max(0.1, view.z);
    redraw();
    placeEdit();
  }
  function zoom(factor, px, py) {
    var before = toWorld(px, py);
    view.z = Math.max(0.08, Math.min(4, view.z * factor));
    var after = toWorld(px, py);
    view.x += before.x - after.x;
    view.y += before.y - after.y;
    redraw();
    placeEdit();
  }

  // ---------- disegno ----------
  function label(c, text, x, y, align, size_, italic) {
    c.font = (italic ? "italic " : "") + "700 " + size_ + "px " + D.FONT;
    var w = c.measureText(text).width + 16, left = align === "left" ? x - 8 : align === "right" ? x - w + 8 : x - w / 2;
    c.fillStyle = D.BG;
    c.fillRect(left, y - size_ * 0.72, w, size_ * 1.45);
    c.fillStyle = D.INK;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillText(text, x, y);
  }
  // ui: si disegnano anche selezione, maniglie e punti di aggancio; area: quello che si vede (il resto si salta)
  function paint(c, ui, area) {
    var sc = scene();
    function seen(x1, y1, x2, y2) { return !area || (x2 >= area.x1 && x1 <= area.x2 && y2 >= area.y1 && y1 <= area.y2); }
    // riquadri degli insiemi aperti
    sc.frames.forEach(function (f) {
      var on = ui && sel.groups[f.id];
      c.strokeStyle = D.INK;
      c.globalAlpha = on ? 1 : 0.6;
      c.lineWidth = on ? 3 : 1.6;
      c.setLineDash(on ? [] : [4, 6]);
      D.shapePath(c, { shape: "rect", x: (f.x1 + f.x2) / 2, y: (f.y1 + f.y2) / 2, w: f.x2 - f.x1, h: f.y2 - f.y1 });
      c.stroke();
      c.setLineDash([]);
      c.globalAlpha = 1;
    });
    // linee
    var labels = [];
    doc.edges.forEach(function (e) {
      var geo = D.edgeGeo(sc, e);
      if (!geo) return;
      var xs = geo.pts.map(function (p) { return p[0]; }), ys = geo.pts.map(function (p) { return p[1]; });
      if (!seen(Math.min.apply(null, xs) - 20, Math.min.apply(null, ys) - 20, Math.max.apply(null, xs) + 20, Math.max.apply(null, ys) + 20)) return;
      var on = ui && sel.edge === e.id;
      if (on) {
        c.strokeStyle = D.INK; c.globalAlpha = 0.25; c.lineWidth = (e.n - 1) * 6 + 14; c.lineCap = "round";
        D.trace(c, geo.pts); c.stroke(); c.globalAlpha = 1;
      }
      D.stroke(c, geo.pts, e);
      if (e.label || on) labels.push({ text: e.label || "…", at: D.at(geo.pts, D.length(geo.pts) / 2) });
    });
    labels.forEach(function (l) { label(c, l.text, l.at.x, l.at.y, "center", 19, true); });
    // nuvolette
    sc.nodes.forEach(function (v) {
      if (!seen(v.x - v.w / 2 - 20, v.y - v.h / 2 - 20, v.x + v.w / 2 + 20, v.y + v.h / 2 + 20)) return;
      D.node(c, v, ui && editing && editing.node === v.id, !v.n.text);
      if (ui && sel.nodes[v.id]) {
        c.strokeStyle = D.INK; c.lineWidth = 1.5; c.setLineDash([6, 5]);
        c.strokeRect(v.x - v.w / 2 - 8, v.y - v.h / 2 - 8, v.w + 16, v.h + 16);
        c.setLineDash([]);
      }
    });
    // insiemi chiusi
    sc.closed.forEach(function (b) {
      var on = ui && sel.groups[b.id];
      D.shapePath(c, b);
      c.fillStyle = D.BG; c.fill();
      c.strokeStyle = D.INK; c.lineWidth = on ? 5 : 3; c.stroke();
      D.shapePath(c, { shape: "rect", x: b.x, y: b.y, w: b.w - 12, h: b.h - 12 });
      c.lineWidth = 1.2; c.stroke();
      c.fillStyle = D.INK; c.font = "700 21px " + D.FONT; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(b.g.name || t("cm.group"), b.x, b.y);
      if (ui && isFull()) toggle(c, { x: b.x + b.w / 2, y: b.y - b.h / 2 }, "+");
    });
    // nomi dei riquadri e bottoncino per chiuderli
    sc.frames.forEach(function (f) {
      var show = !ui || f.g.always || hoverGroup === f.id || sel.groups[f.id];
      if (show && f.g.name && !(ui && editing && editing.group === f.id)) {
        var p = D.namePlace(f);
        label(c, f.g.name, p.x, p.y, p.align, 21, false);
      }
      if (ui && isFull()) toggle(c, D.toggleAt(f), "−");
    });
    if (ui && isFull()) paintTools(c, sc);
  }
  function toggle(c, p, sign) {
    c.beginPath(); c.arc(p.x, p.y, 11, 0, Math.PI * 2);
    c.fillStyle = D.BG; c.fill();
    c.strokeStyle = D.INK; c.lineWidth = 1.5; c.stroke();
    c.beginPath();
    c.moveTo(p.x - 5, p.y); c.lineTo(p.x + 5, p.y);
    if (sign === "+") { c.moveTo(p.x, p.y - 5); c.lineTo(p.x, p.y + 5); }
    c.stroke();
  }
  function dot(c, x, y, r, full) {
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = full ? D.INK : D.BG; c.fill();
    c.strokeStyle = D.INK; c.lineWidth = 1.5 / Math.max(1, scale()); c.stroke();
  }
  // la nuvoletta di cui si vedono i punti di aggancio
  function portNode() {
    if (editing || drag && drag.kind !== "link" && drag.kind !== "end") return 0;
    if (drag) return drag.over || 0;
    if (tool === "move") return 0;
    var one = ids(sel.nodes);
    return hoverNode || (one.length === 1 && !ids(sel.groups).length ? one[0] : 0);
  }
  // quadratini per ridimensionare l'unica nuvoletta scelta
  function handles(sc) {
    var one = ids(sel.nodes);
    if (one.length !== 1 || ids(sel.groups).length || tool === "move") return [];
    var v = sc.targets[one[0]];
    if (!v || sc.rep[one[0]] !== "n" + one[0]) return [];
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (s) { return { x: v.x + s[0] * (v.w / 2 + 8), y: v.y + s[1] * (v.h / 2 + 8), sx: s[0], sy: s[1], id: one[0] }; });
  }
  function paintTools(c, sc) {
    var r = 4.5 / Math.min(1.4, Math.max(0.6, scale()));
    var id = portNode(), v = id && sc.targets[id];
    if (v && sc.rep[id] === "n" + id) D.ports(v).forEach(function (p, k) { dot(c, p.x, p.y, drag && drag.overPort === k ? r * 1.8 : r, drag && drag.overPort === k); });
    if (!editing) handles(sc).forEach(function (h) {
      c.fillStyle = D.INK;
      c.fillRect(h.x - r, h.y - r, r * 2, r * 2);
    });
    var e = sel.edge && edge(sel.edge), geo = e && !editing && D.edgeGeo(sc, e);
    if (geo) { dot(c, geo.a.x, geo.a.y, r * 1.6, true); dot(c, geo.b.x, geo.b.y, r * 1.6, true); }
    if (!drag || !drag.moved) return;
    if (drag.kind === "link" || drag.kind === "end") {
      c.setLineDash([8, 6]); c.strokeStyle = D.INK; c.lineWidth = 2;
      D.trace(c, [[drag.from.x, drag.from.y], [drag.to.x, drag.to.y]]); c.stroke(); c.setLineDash([]);
    } else if (drag.kind === "draw") {
      var b = drawBox(drag);
      c.strokeStyle = D.INK; c.lineWidth = 2; c.setLineDash([7, 6]);
      D.shapePath(c, { shape: style.shape, x: b.x, y: b.y, w: b.w, h: b.h }); c.stroke(); c.setLineDash([]);
    } else if (drag.kind === "rubber") {
      var x = Math.min(drag.at.x, drag.to.x), y = Math.min(drag.at.y, drag.to.y), w = Math.abs(drag.to.x - drag.at.x), h = Math.abs(drag.to.y - drag.at.y);
      c.fillStyle = D.INK; c.globalAlpha = 0.08; c.fillRect(x, y, w, h); c.globalAlpha = 1;
      c.strokeStyle = D.INK; c.lineWidth = 1 / scale(); c.strokeRect(x, y, w, h);
    }
  }

  // ---------- miniatura (solo nel banco, quando la mappa esce dallo schermo) ----------
  var mini = null;
  function paintMini(c, dpr) {
    mini = null;
    if (!isFull() || !doc.nodes.length) return;
    var r = bounds(), s = size(), u = unit(), a = toWorld(0, 0), b = toWorld(s.w, s.h);
    if (r.x1 >= a.x && r.y1 >= a.y && r.x2 <= b.x && r.y2 <= b.y && !(drag && drag.kind === "mini")) return;
    var w = 230 * u, h = 150 * u, x = s.w - w - 250 * u, y = s.h - h - 20 * u;
    var x1 = Math.min(r.x1, a.x), y1 = Math.min(r.y1, a.y), x2 = Math.max(r.x2, b.x), y2 = Math.max(r.y2, b.y);
    var k = Math.min((w - 10) / (x2 - x1), (h - 10) / (y2 - y1));
    var ox = x + (w - (x2 - x1) * k) / 2 - x1 * k, oy = y + (h - (y2 - y1) * k) / 2 - y1 * k;
    mini = { x: x, y: y, w: w, h: h, k: k, ox: ox, oy: oy };
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = "rgba(10,9,13,0.92)"; c.fillRect(x, y, w, h);
    c.strokeStyle = "rgba(255,255,255,0.6)"; c.lineWidth = 1; c.strokeRect(x, y, w, h);
    c.fillStyle = "rgba(255,255,255,0.75)";
    var sc = scene();
    sc.nodes.concat(sc.closed).forEach(function (n) { c.fillRect(ox + (n.x - n.w / 2) * k, oy + (n.y - n.h / 2) * k, Math.max(2, n.w * k), Math.max(2, n.h * k)); });
    c.strokeStyle = "#ffffff"; c.lineWidth = 2;
    c.strokeRect(ox + a.x * k, oy + a.y * k, (b.x - a.x) * k, (b.y - a.y) * k);
  }
  function inMini(px, py) { return mini && px >= mini.x && px <= mini.x + mini.w && py >= mini.y && py <= mini.y + mini.h; }

  var pending = false;
  function redraw() {
    if (pending) return;
    pending = true;
    window.requestAnimationFrame(function () {
      pending = false;
      var s = size(), dpr = window.devicePixelRatio || 1, W = Math.round(s.w * dpr), H = Math.round(s.h * dpr);
      if (!W || !H) return;
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = D.BG;
      g.fillRect(0, 0, W, H);
      var k = scale() * dpr;
      g.setTransform(k, 0, 0, k, W / 2 - view.x * k, H / 2 - view.y * k);
      var a = toWorld(0, 0), b = toWorld(s.w, s.h);
      if (grid && isFull() && scale() * GRID > 7) {
        g.fillStyle = "rgba(255,255,255,0.22)";
        var d = 1.6 / scale();
        for (var x = Math.ceil(a.x / GRID) * GRID; x < b.x; x += GRID)
          for (var y = Math.ceil(a.y / GRID) * GRID; y < b.y; y += GRID) g.fillRect(x - d / 2, y - d / 2, d, d);
      }
      paint(g, true, { x1: a.x, y1: a.y, x2: b.x, y2: b.y });
      paintMini(g, dpr);
    });
  }

  function changed() { dirty(); refresh(); redraw(); save(); }

  // ---------- che cosa c'è sotto il puntatore ----------
  function px(v) { return v / scale(); } // v pixel dello schermo in misure della mappa
  function hitNode(p, sc) {
    for (var i = sc.nodes.length - 1; i >= 0; i--) {
      var v = sc.nodes[i];
      if (Math.abs(p.x - v.x) <= v.w / 2 && Math.abs(p.y - v.y) <= v.h / 2 && D.inside(D.outline(v.shape, v.w, v.h), p.x - v.x, p.y - v.y)) return v;
    }
    return null;
  }
  function hitPort(p, sc, id, tol) {
    var v = id && sc.targets[id];
    if (!v || sc.rep[id] !== "n" + id) return -1;
    var best = -1, dist = tol;
    D.ports(v).forEach(function (q, k) { var d = Math.hypot(q.x - p.x, q.y - p.y); if (d < dist) { dist = d; best = k; } });
    return best;
  }
  function hitEdge(p, sc, tol) {
    for (var i = doc.edges.length - 1; i >= 0; i--) {
      var e = doc.edges[i], geo = D.edgeGeo(sc, e);
      if (!geo) continue;
      var reach = tol + (e.n - 1) * 3;
      var mid = D.at(geo.pts, D.length(geo.pts) / 2);
      if (e.label && Math.abs(p.x - mid.x) < 4.5 * e.label.length + 8 && Math.abs(p.y - mid.y) < 14) return e;
      for (var j = 1; j < geo.pts.length; j++) {
        var a = geo.pts[j - 1], b = geo.pts[j], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
        var k = l ? Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.y - a[1]) * dy) / l)) : 0;
        if (Math.hypot(p.x - a[0] - dx * k, p.y - a[1] - dy * k) < reach) return e;
      }
    }
    return null;
  }
  // un insieme si prende dal bordo del riquadro o dal nome, così dentro si può ancora disegnare e selezionare
  function hitFrame(p, sc, tol) {
    for (var i = sc.frames.length - 1; i >= 0; i--) {
      var f = sc.frames[i];
      var near = p.x >= f.x1 - tol && p.x <= f.x2 + tol && p.y >= f.y1 - tol && p.y <= f.y2 + tol;
      if (near && !(p.x > f.x1 + tol && p.x < f.x2 - tol && p.y > f.y1 + tol && p.y < f.y2 - tol)) return f;
      if (f.g.name && (f.g.always || hoverGroup === f.id || sel.groups[f.id])) {
        var n = D.namePlace(f), w = 10 * f.g.name.length + 16, x = n.align === "left" ? n.x : n.align === "right" ? n.x - w : n.x - w / 2;
        if (p.x >= x && p.x <= x + w && Math.abs(p.y - n.y) < 16) return f;
      }
    }
    return null;
  }
  function hitClosed(p, sc) {
    for (var i = sc.closed.length - 1; i >= 0; i--) {
      var b = sc.closed[i];
      if (Math.abs(p.x - b.x) <= b.w / 2 && Math.abs(p.y - b.y) <= b.h / 2) return b;
    }
    return null;
  }
  function hitToggle(p, sc, tol) {
    var i;
    for (i = 0; i < sc.frames.length; i++) { var q = D.toggleAt(sc.frames[i]); if (Math.hypot(p.x - q.x, p.y - q.y) < tol) return sc.frames[i].id; }
    for (i = 0; i < sc.closed.length; i++) { var b = sc.closed[i]; if (Math.hypot(p.x - b.x - b.w / 2, p.y - b.y + b.h / 2) < tol) return b.id; }
    return 0;
  }

  // ---------- mouse, penna e dito ----------
  var pointers = {}, penDown = false, pinch = null, space = false, lastTap = null;

  function local(ev) { var r = canvas.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
  function drawBox(d) {
    var w = Math.abs(d.to.x - d.at.x), h = Math.abs(d.to.y - d.at.y);
    if (D.REGULAR[style.shape]) w = h = Math.max(w, h);
    w = Math.max(40, snap(w)); h = Math.max(40, snap(h));
    return { x: snap(d.at.x) + (d.to.x < d.at.x ? -w : w) / 2, y: snap(d.at.y) + (d.to.y < d.at.y ? -h : h) / 2, w: w, h: h };
  }

  canvas.addEventListener("contextmenu", function (e) { if (isFull()) e.preventDefault(); });

  canvas.addEventListener("pointerdown", function (ev) {
    var at = local(ev);
    if (!isFull()) { // nella vetrina si trascina soltanto, e solo col pulsante Sposta acceso
      if (!panning || ev.button > 1) return;
      ev.preventDefault();
      canvas.setPointerCapture(ev.pointerId);
      drag = { kind: "pan", id: ev.pointerId, x: ev.clientX, y: ev.clientY, moved: false, vx: view.x, vy: view.y };
      return;
    }
    ev.preventDefault();
    if (ev.pointerType === "pen") penDown = true;
    else if (ev.pointerType === "touch" && penDown) return; // il palmo appoggiato mentre si scrive con la penna non conta
    pointers[ev.pointerId] = at;
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* niente */ }
    var down = Object.keys(pointers);
    if (ev.pointerType === "touch" && down.length === 2) { // due dita: si sposta e si ingrandisce
      drag = null;
      var a = pointers[down[0]], b = pointers[down[1]];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      return;
    }
    if (pinch) return;
    var wasEditing = !!editing;
    if (editing) closeEdit(true);
    closeFlys();
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    fresh = 0; // toccare la lavagna vuol dire scegliere di proposito
    var p = toWorld(at.x, at.y), sc = scene();
    var base = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, moved: false, at: p, to: p, touch: ev.pointerType !== "mouse", edited: wasEditing };
    var tol = px(base.touch ? 18 : 10);

    if (inMini(at.x, at.y)) { drag = Object.assign(base, { kind: "mini" }); goMini(at); return; }
    if (ev.button === 1 || ev.button === 2 || space || tool === "move") { drag = Object.assign(base, { kind: "pan", vx: view.x, vy: view.y }); return; }
    var hit = hitNode(p, sc), block = !hit && hitClosed(p, sc);
    if (ev.button === 5 || ev.buttons === 32) { // la gomma della penna
      clearSel();
      var victim = hit ? null : hitEdge(p, sc, tol);
      if (hit) sel.nodes[hit.id] = true; else if (victim) sel.edge = victim.id; else if (block) sel.groups[block.id] = true;
      removeSel();
      return;
    }
    if (ev.button !== 0) return;

    var fold = hitToggle(p, sc, px(base.touch ? 18 : 13));
    if (fold) { toggleGroup(fold); return; }

    var h = handles(sc).filter(function (q) { return Math.hypot(q.x - p.x, q.y - p.y) < tol; })[0];
    if (h) { drag = Object.assign(base, { kind: "size", node: h.id, before: snapshot() }); return; }

    var e = sel.edge && edge(sel.edge), geo = e && D.edgeGeo(sc, e);
    if (geo) {
      var end = Math.hypot(geo.a.x - p.x, geo.a.y - p.y) < tol ? "a" : Math.hypot(geo.b.x - p.x, geo.b.y - p.y) < tol ? "b" : "";
      if (end) { drag = Object.assign(base, { kind: "end", end: end, edge: e.id, from: end === "a" ? geo.b : geo.a, fixed: end === "a" ? e.b : e.a }); return; }
    }

    // una linea parte da un punto di aggancio (o, con lo strumento Linee, da qualunque punto della nuvoletta)
    var pid = portNode(), port = hitPort(p, sc, pid, tol);
    if (port >= 0) { drag = Object.assign(base, { kind: "link", node: pid, port: port, from: D.portOf(sc.targets[pid], port) }); return; }
    if (tool === "line" && hit) {
      port = hitPort(p, sc, hit.id, 1e9);
      drag = Object.assign(base, { kind: "link", node: hit.id, port: port, from: D.portOf(hit, port) });
      return;
    }

    if (hit || block) {
      var key = hit ? "nodes" : "groups", id = hit ? hit.id : block.id;
      if (ev.shiftKey || ev.ctrlKey || ev.metaKey) {
        if (sel[key][id]) delete sel[key][id]; else sel[key][id] = true;
        sel.edge = 0;
      } else if (!sel[key][id]) { clearSel(); sel[key][id] = true; }
      drag = Object.assign(base, { kind: "move", before: snapshot(), start: selectedNodes().map(function (n) { return { n: n, x: n.x, y: n.y }; }) });
    } else {
      var line = hitEdge(p, sc, tol), frame = !line && hitFrame(p, sc, tol);
      if (line) { clearSel(); sel.edge = line.id; drag = Object.assign(base, { kind: "tap" }); }
      else if (frame) {
        if (!ev.shiftKey && !sel.groups[frame.id]) clearSel();
        sel.groups[frame.id] = true;
        drag = Object.assign(base, { kind: "move", before: snapshot(), start: selectedNodes().map(function (n) { return { n: n, x: n.x, y: n.y }; }) });
      } else if (tool === "shape") {
        clearSel();
        drag = Object.assign(base, { kind: "draw" });
      } else if (tool === "line") {
        clearSel();
        drag = Object.assign(base, { kind: "pan", vx: view.x, vy: view.y });
      } else {
        if (!ev.shiftKey) clearSel();
        drag = Object.assign(base, { kind: "rubber", keep: { nodes: Object.assign({}, sel.nodes), groups: Object.assign({}, sel.groups) } });
      }
    }
    refresh();
    redraw();
  });

  canvas.addEventListener("pointermove", function (ev) {
    var at = local(ev);
    if (!isFull() && !drag) { // vetrina: il nome di un insieme compare passandoci sopra
      canvas.style.cursor = panning ? "grab" : "default";
      hover(toWorld(at.x, at.y));
      return;
    }
    if (pointers[ev.pointerId]) pointers[ev.pointerId] = at;
    if (pinch) {
      var down = Object.keys(pointers);
      if (down.length < 2) return;
      var a = pointers[down[0]], b = pointers[down[1]], d = Math.hypot(a.x - b.x, a.y - b.y), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
      view.x -= (x - pinch.x) / scale();
      view.y -= (y - pinch.y) / scale();
      zoom(pinch.d ? d / pinch.d : 1, x, y);
      pinch = { d: d, x: x, y: y };
      return;
    }
    var p = toWorld(at.x, at.y);
    if (!drag) { hover(p); return; }
    if (drag.id !== ev.pointerId) return;
    if (drag.kind === "mini") { goMini(at); return; }
    if (!drag.moved && Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) < (drag.touch ? 8 : 4)) return;
    drag.moved = true;
    drag.to = p;
    if (drag.kind === "move") {
      // si muovono insieme; con la griglia accesa si aggancia la prima
      var dx = p.x - drag.at.x, dy = p.y - drag.at.y;
      if (grid && drag.start.length) { dx = snap(drag.start[0].x + dx) - drag.start[0].x; dy = snap(drag.start[0].y + dy) - drag.start[0].y; }
      drag.start.forEach(function (s) { s.n.x = s.x + dx; s.n.y = s.y + dy; });
      dirty();
    } else if (drag.kind === "size") {
      var n = node(drag.node), w = Math.max(40, snap(Math.abs(p.x - n.x) * 2 - 16)), hh = Math.max(40, snap(Math.abs(p.y - n.y) * 2 - 16));
      if (D.REGULAR[n.shape]) w = hh = Math.max(w, hh);
      n.w = w; n.h = hh; n.auto = false;
      dirty();
    } else if (drag.kind === "pan") {
      var k = scale();
      view.x = drag.vx - (ev.clientX - drag.x) / k;
      view.y = drag.vy - (ev.clientY - drag.y) / k;
      canvas.style.cursor = "grabbing";
      placeEdit();
    } else if (drag.kind === "rubber") {
      var x1 = Math.min(drag.at.x, p.x), x2 = Math.max(drag.at.x, p.x), y1 = Math.min(drag.at.y, p.y), y2 = Math.max(drag.at.y, p.y), sc = scene();
      sel.nodes = Object.assign({}, drag.keep.nodes);
      sel.groups = Object.assign({}, drag.keep.groups);
      sc.nodes.forEach(function (v) { if (v.x >= x1 && v.x <= x2 && v.y >= y1 && v.y <= y2) sel.nodes[v.id] = true; });
      sc.closed.forEach(function (v) { if (v.x >= x1 && v.x <= x2 && v.y >= y1 && v.y <= y2) sel.groups[v.id] = true; });
      sc.frames.forEach(function (f) { if (f.x1 >= x1 && f.x2 <= x2 && f.y1 >= y1 && f.y2 <= y2) sel.groups[f.id] = true; });
    } else if (drag.kind === "link" || drag.kind === "end") {
      var over = hitNode(p, scene()), from = drag.kind === "link" ? drag.node : drag.fixed;
      drag.over = over && over.id !== from ? over.id : 0;
      drag.overPort = drag.over ? hitPort(p, scene(), drag.over, 1e9) : -1;
    }
    redraw();
  });

  function hover(p) {
    var sc = scene(), v = isFull() ? hitNode(p, sc) : null, tol = px(10);
    // restando vicino a una nuvoletta i suoi punti di aggancio non spariscono
    if (!v && hoverNode && isFull()) {
      var old = sc.targets[hoverNode];
      if (old && Math.abs(p.x - old.x) < old.w / 2 + px(14) && Math.abs(p.y - old.y) < old.h / 2 + px(14)) v = old;
    }
    var id = v ? v.id : 0, gid = 0;
    for (var i = sc.frames.length - 1; i >= 0; i--) {
      var f = sc.frames[i];
      if (p.x >= f.x1 - tol && p.x <= f.x2 + tol && p.y >= f.y1 - tol && p.y <= f.y2 + tol) { gid = f.id; break; }
    }
    if (isFull()) {
      var cursor = "default";
      var h = handles(sc).filter(function (q) { return Math.hypot(q.x - p.x, q.y - p.y) < tol; })[0];
      if (tool === "move" || space) cursor = "grab";
      else if (h) cursor = h.sx === h.sy ? "nwse-resize" : "nesw-resize";
      else if (hitToggle(p, sc, px(13))) cursor = "pointer";
      else if (hitPort(p, sc, portNode() || id, tol) >= 0) cursor = "crosshair";
      else if (id) cursor = tool === "line" ? "crosshair" : "move";
      else if (hitClosed(p, sc) || hitFrame(p, sc, tol)) cursor = "move";
      else if (hitEdge(p, sc, tol)) cursor = "pointer";
      else if (tool === "shape") cursor = "crosshair";
      canvas.style.cursor = cursor;
    }
    if (id !== hoverNode || gid !== hoverGroup) { hoverNode = id; hoverGroup = gid; redraw(); }
  }

  function release(ev) {
    delete pointers[ev.pointerId];
    if (ev.pointerType === "pen") penDown = false;
    if (pinch) { if (Object.keys(pointers).length < 2) pinch = null; return; }
    if (!drag || drag.id !== ev.pointerId) return;
    var d = drag;
    drag = null;
    if (ev.type === "pointercancel") { dirty(); redraw(); return; }
    if (d.kind === "move" || d.kind === "size") {
      if (d.moved) { remember(d.before); changed(); }
    } else if (d.kind === "draw") {
      if (d.moved) {
        remember();
        var b = drawBox(d), n = addNode(b.x, b.y, { w: b.w, h: b.h, auto: false });
        finishNode(n);
      } else if (!d.edited) { // il clic che chiude la scrittura non mette un'altra nuvoletta
        remember();
        var size_ = D.DEFAULT[style.shape] || [130, 130];
        finishNode(addNode(d.at.x, d.at.y, { w: size_[0], h: size_[1] }));
      }
    } else if (d.kind === "link" && d.moved) {
      if (d.over) {
        remember();
        var e = addEdge(d.node, d.port, d.over, d.overPort);
        clearSel();
        sel.edge = e.id;
        fresh = e.id;
        changed();
      } else { // lasciata nel vuoto: nasce la nuvoletta d'arrivo, già collegata
        remember();
        var m = addNode(d.to.x, d.to.y);
        m.g = node(d.node).g;
        addEdge(d.node, d.port, m.id, -1);
        finishNode(m);
      }
    } else if (d.kind === "end" && d.moved && d.over) {
      remember();
      var moved = edge(d.edge);
      if (d.end === "a") { moved.a = d.over; moved.ap = d.overPort; } else { moved.b = d.over; moved.bp = d.overPort; }
      changed();
    }
    // due tocchi vicini e rapidi valgono un doppio clic, anche con la penna o il dito
    if (!d.moved) {
      var now = Date.now();
      if (lastTap && now - lastTap.t < 400 && Math.hypot(ev.clientX - lastTap.x, ev.clientY - lastTap.y) < 14) { lastTap = null; doubleTap(d.at); }
      else lastTap = { t: now, x: ev.clientX, y: ev.clientY };
    }
    refresh();
    redraw();
  }
  function finishNode(n) {
    clearSel();
    sel.nodes[n.id] = true;
    fresh = n.id;
    changed();
    edit({ node: n.id });
  }
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("pointerleave", function () { if (!drag && (hoverNode || hoverGroup)) { hoverNode = hoverGroup = 0; redraw(); } });

  function doubleTap(p) {
    if (!isFull() || tool === "move") return;
    var sc = scene(), v = hitNode(p, sc);
    if (v) return edit({ node: v.id });
    var b = hitClosed(p, sc);
    if (b) return toggleGroup(b.id);
    var e = hitEdge(p, sc, px(10));
    if (e) return edit({ edge: e.id });
    var f = hitFrame(p, sc, px(10));
    if (f) return edit({ group: f.id });
    if (tool === "select") {
      remember();
      var size_ = D.DEFAULT[style.shape] || [130, 130];
      finishNode(addNode(p.x, p.y, { w: size_[0], h: size_[1] }));
    }
  }

  function goMini(at) {
    if (!mini) return;
    view.x = (at.x - mini.ox) / mini.k;
    view.y = (at.y - mini.oy) / mini.k;
    redraw();
    placeEdit();
  }

  canvas.addEventListener("wheel", function (ev) {
    if (!isFull() && !panning) return;
    ev.preventDefault();
    var at = local(ev);
    zoom(Math.exp(-ev.deltaY * 0.0012), at.x, at.y);
  }, { passive: false });

  // ---------- pulsanti e menu ----------
  var buttons = Array.prototype.slice.call(page.querySelectorAll("[data-act], [data-mode]")).filter(function (b) { return b.tagName === "BUTTON"; });
  var flyBtns = Array.prototype.slice.call(page.querySelectorAll("[data-fly]"));
  var styleBtns = Array.prototype.slice.call(page.querySelectorAll("[data-set]"));

  function closeFlys(but) {
    flyBtns.forEach(function (b) {
      var fly = document.getElementById(b.getAttribute("data-fly"));
      if (fly === but) return;
      fly.hidden = true;
      b.setAttribute("aria-expanded", "false");
    });
  }
  function flyOpen() { return flyBtns.some(function (b) { return b.getAttribute("aria-expanded") === "true"; }); }
  flyBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      var fly = document.getElementById(b.getAttribute("data-fly")), open = fly.hidden;
      closeFlys(fly);
      fly.hidden = !open;
      b.setAttribute("aria-expanded", open ? "true" : "false");
      if (b.getAttribute("data-fly") === "cm-fly-line") setTool("line");
      else if (b.getAttribute("data-fly") === "cm-fly-shape") setTool("shape");
      // il menu si apre accanto al suo pulsante, senza uscire dallo schermo
      if (open) {
        var r = b.getBoundingClientRect(), h = fly.offsetHeight;
        fly.style.top = Math.max(8, Math.min(window.innerHeight - h - 8, r.top + r.height / 2 - h / 2)) + "px";
      }
    });
  });
  styleBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      var prop = b.getAttribute("data-set"), v = b.getAttribute("data-value");
      if (prop === "shape") { setShape(v); setTool("shape"); closeFlys(); }
      else if (prop === "s") setText("s", v);
      else if (prop === "b" || prop === "i") setText(prop, b.getAttribute("aria-pressed") !== "true");
      else if (prop === "pos" || prop === "always") {
        var list = ids(sel.groups).map(group).filter(Boolean);
        apply(list, prop, prop === "always" ? v === "1" : v);
      } else setLine(prop, +v);
      refresh();
    });
  });

  function setTool(v) {
    tool = v;
    refresh();
    redraw();
  }

  // il valore comune alle cose scelte, altrimenti quello che avrà la prossima
  function current(list, prop, fallback) {
    if (!list.length) return fallback;
    return list.every(function (x) { return x[prop] === list[0][prop]; }) ? list[0][prop] : null;
  }

  function refresh() {
    var nodes = selectedNodes(), edges = sel.edge && edge(sel.edge) ? [edge(sel.edge)] : [], groups = ids(sel.groups).map(group).filter(Boolean);
    buttons.forEach(function (b) {
      var act = b.getAttribute("data-act"), off = false;
      if (b.hasAttribute("data-mode")) return b.setAttribute("aria-checked", b.getAttribute("data-mode") === state.mode);
      if (act === "move") b.setAttribute("aria-pressed", panning);
      if (act === "tool-select" || act === "tool-move") b.setAttribute("aria-pressed", tool === act.slice(5));
      if (act === "grid") b.setAttribute("aria-pressed", grid);
      if (act === "undo") off = !history[state.mode].length;
      if (act === "redo") off = !future[state.mode].length;
      if (act === "delete") off = !edges.length && !nodes.length && !groups.length;
      if (act === "dup" || act === "group") off = !nodes.length;
      if (act === "ungroup" || act === "fold" || act === "rename") off = !groups.length;
      b.disabled = off;
    });
    flyBtns.forEach(function (b) {
      var fly = b.getAttribute("data-fly");
      if (fly === "cm-fly-shape") b.classList.toggle("is-on", tool === "shape");
      if (fly === "cm-fly-line") b.classList.toggle("is-on", tool === "line");
    });
    var now = {
      shape: current(nodes, "shape", style.shape), b: current(nodes, "b", style.b), i: current(nodes, "i", style.i), s: current(nodes, "s", style.s),
      n: current(edges, "n", style.n), dash: current(edges, "dash", style.dash), arrow: current(edges, "arrow", arrowNow()), route: current(edges, "route", routeNow()),
      pos: current(groups, "pos", null), always: current(groups, "always", null)
    };
    styleBtns.forEach(function (b) {
      var prop = b.getAttribute("data-set"), v = b.getAttribute("data-value");
      if (prop === "b" || prop === "i") b.setAttribute("aria-pressed", now[prop] === true);
      else b.setAttribute("aria-checked", prop === "always" ? now.always === (v === "1") : String(now[prop]) === v);
      if (prop === "pos" || prop === "always") b.disabled = !groups.length;
    });
    var fold = document.getElementById("cm-fold-name");
    if (fold) fold.textContent = t(groups.length && groups.every(function (q) { return q.closed; }) ? "cm.open" : "cm.close");
    Array.prototype.forEach.call(exBox.children, function (b, i) { b.setAttribute("aria-checked", doc.ex === i); });
    nameRow(exBox);
    help.textContent = !isFull() ? t("cm.helpView") : t(tool === "shape" ? "cm.helpShape" : tool === "line" ? "cm.helpDrawLine" : tool === "move" ? "cm.helpMove" : "cm.helpSelect");
  }

  // ---------- vetrina degli esempi ----------
  var exBox = document.getElementById("cm-examples");

  // costruisce la mappa di un esempio nella lingua di adesso
  function build(mode, i) {
    var ex = EXAMPLES[mode][i], w = t("cm.words").split("|"), d = { nodes: [], edges: [], made: true, ex: i }, next = 1;
    function add(k, x, y, parent) {
      var n = { id: next++, x: x, y: y, text: w[k] || "", parent: parent };
      d.nodes.push(n);
      return n;
    }
    if (mode === "concept") {
      ex.nodes.forEach(function (n) { add(n[0], n[1], n[2], 0); });
      ex.edges.forEach(function (e) { d.edges.push({ a: e[0] + 1, b: e[1] + 1, label: w[e[2]] || "" }); });
      return clean(d, mode);
    }
    d.layout = ex.layout;
    var top = add(ex.tree[0], 0, 0, 0);
    ex.tree.slice(1).forEach(function (part) {
      var c = add(part[0], 0, 0, top.id);
      part.slice(1).forEach(function (k) { add(k, 0, 0, c.id); });
    });
    var out = clean(d, mode), parents = {};
    d.nodes.forEach(function (n) { parents[n.id] = n.parent; });
    function kids(p) { return out.nodes.filter(function (n) { return parents[n.id] === p.id; }); }
    layoutTree(out.nodes, kids, out.nodes[0], ex.layout);
    out.edges.forEach(function (e) {
      var a = byId(out.nodes, e.a), b = byId(out.nodes, e.b), set = branchEdge(a, b, ex.layout);
      e.ap = set.ap; e.bp = set.bp; e.t = !!a.main;
    });
    return out;
  }

  function showExamples() {
    var mode = state.mode, names = t(mode === "mind" ? "cm.namesMind" : "cm.namesConcept").split("|");
    document.getElementById("cm-extitle").textContent = t(mode === "mind" ? "cm.exMind" : "cm.exConcept");
    exBox.textContent = "";
    EXAMPLES[mode].forEach(function (ex, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "cm__pal";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", doc.ex === i);
      b.setAttribute("aria-label", names[i] || "");
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + EXAMPLES.icons[mode][i] + '"/></svg>';
      b.addEventListener("click", function () {
        confirmLoss(function () {
          remember();
          doc = state.docs[mode] = build(mode, i);
          clearSel();
          changed();
          center();
          nameRows();
        });
      });
      exBox.appendChild(b);
    });
  }

  function setMode(mode) {
    closeEdit(true);
    state.mode = mode;
    doc = state.docs[mode];
    clearSel();
    dirty();
    // la prima volta si vede il primo esempio; se un esempio è intatto, segue la lingua
    if (t("cm.words")) {
      if (!doc.made && !used()) doc = state.docs[mode] = build(mode, 0);
      else if (doc.ex >= 0) doc = state.docs[mode] = build(mode, doc.ex);
    }
    dirty();
    showExamples();
    refresh();
    center();
    save();
  }

  // ---------- file ----------
  function download(blob, name) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  function exportPng() {
    var r = bounds(), pad = 60;
    var w = r.x2 - r.x1 + pad * 2, h = r.y2 - r.y1 + pad * 2;
    var k = Math.min(2, 12000 / w, 12000 / h, Math.sqrt(60e6 / (w * h)));
    var c = document.createElement("canvas");
    c.width = Math.round(w * k);
    c.height = Math.round(h * k);
    var cg = c.getContext("2d");
    cg.fillStyle = D.BG;
    cg.fillRect(0, 0, c.width, c.height);
    cg.setTransform(k, 0, 0, k, (pad - r.x1) * k, (pad - r.y1) * k);
    paint(cg, false, null);
    c.toBlob(function (blob) { if (blob) download(blob, state.mode === "mind" ? "mind-map.png" : "concept-map.png"); });
  }

  var ACTIONS = {
    "tool-select": function () { setTool("select"); },
    "tool-move": function () { setTool("move"); },
    "delete": removeSel,
    dup: duplicate,
    group: makeGroup,
    ungroup: ungroup,
    fold: function () {
      var list = ids(sel.groups).map(group).filter(Boolean);
      if (list.length) apply(list, "closed", !list.every(function (q) { return q.closed; }));
    },
    rename: function () { var id = ids(sel.groups)[0]; if (id) { closeFlys(); edit({ group: id }); } },
    grid: function () { grid = !grid; saveStyle(); refresh(); redraw(); },
    tidy: tidy,
    center: center,
    move: function () { panning = !panning; canvas.style.cursor = "default"; refresh(); },
    undo: function () { travel(history, future); },
    redo: function () { travel(future, history); },
    save: function () {
      download(new Blob([JSON.stringify({ app: "tfs-cm", v: 2, mode: state.mode, doc: doc })], { type: "application/json" }), state.mode === "mind" ? "mind-map.json" : "concept-map.json");
    },
    png: exportPng,
    open: function () { fileInput.click(); },
    done: function () { setFull(false); }
  };

  buttons.forEach(function (b) {
    // premendo un pulsante il riquadro di testo aperto si chiude e tiene quello che c'è scritto
    b.addEventListener("click", function () {
      closeEdit(true);
      if (b.disabled) return;
      if (b.hasAttribute("data-mode")) return setMode(b.getAttribute("data-mode"));
      var act = b.getAttribute("data-act");
      if (!b.closest(".cm__fly")) closeFlys();
      ACTIONS[act]();
      refresh();
    });
  });

  // sotto ogni fila si legge il nome del pulsante sotto il mouse (altrimenti quello scelto)
  var rows = Array.prototype.slice.call(page.querySelectorAll(".cm__opts .cm__pals"));
  function nameRow(row, over) {
    var b = over || row.querySelector('[aria-checked="true"]');
    row.nextElementSibling.textContent = b ? t(b.getAttribute("data-i18n-label")) || b.getAttribute("aria-label") : "";
  }
  function nameRows() {
    rows.forEach(function (row) { nameRow(row); });
  }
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
      remember();
      doc = state.docs[state.mode] = emptyDoc(state.mode);
      doc.made = true;
      clearSel();
      changed();
      nameRows();
      setFull(true);
    });
  });

  function used() { return doc.nodes.some(function (n) { return n.text; }) || doc.nodes.length > 1 || doc.groups.length > 0; }
  var onYes = null;
  function confirmLoss(run) {
    if (doc.ex >= 0 || !used()) return run(); // un esempio intatto si può sempre riprendere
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
      var mode = d.mode === "concept" ? "concept" : "mind", next = clean(d.doc, mode);
      if (mode !== state.mode) setMode(mode);
      confirmLoss(function () {
        remember();
        doc = state.docs[mode] = next;
        clearSel();
        changed();
        center();
      });
    }).catch(function () {
      help.textContent = t("mg.badFile");
      window.setTimeout(refresh, 4000);
    });
  });

  // tutto schermo: mezzo secondo di dissolvenza in uscita e mezzo in entrata
  var swapping = false;
  function applyFull(v) {
    page.classList.toggle("is-full", v);
    clearSel();
    closeFlys();
    tool = "select";
    hoverNode = hoverGroup = 0;
    refresh();
    center();
  }
  function setFull(v) {
    if (swapping || v === page.classList.contains("is-full")) return;
    closeEdit(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return applyFull(v);
    swapping = true;
    page.classList.add("is-swapping", "is-out");
    window.setTimeout(function () {
      applyFull(v);
      page.classList.remove("is-out");
      window.setTimeout(function () { page.classList.remove("is-swapping"); swapping = false; }, 500);
    }, 500);
  }
  document.getElementById("cm-full").addEventListener("click", function () { setFull(true); });

  // ---------- tastiera ----------
  document.addEventListener("keydown", function (e) {
    if (!page.classList.contains("is-entered") || editing) return;
    if (!ask.hidden) { if (e.key === "Escape") ask.hidden = true; return; }
    if (!isFull()) return;
    if (e.target.closest && e.target.closest(".lang, .music, .wall, input, textarea")) return;
    var onButton = e.target.closest && e.target.closest("button, a");
    var mod = e.ctrlKey || e.metaKey, key = e.key.toLowerCase(), one = selectedNodes();
    var arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (mod && key === "z") { e.preventDefault(); travel(e.shiftKey ? future : history, e.shiftKey ? history : future); }
    else if (mod && key === "y") { e.preventDefault(); travel(future, history); }
    else if (mod && key === "c") { if (copy()) e.preventDefault(); }
    else if (mod && key === "x") { if (copy()) { e.preventDefault(); removeSel(); } }
    else if (mod && key === "v") { e.preventDefault(); paste(); }
    else if (mod && key === "d") { e.preventDefault(); duplicate(); }
    else if (mod && key === "g") { e.preventDefault(); if (e.shiftKey) ungroup(); else makeGroup(); }
    else if (mod && key === "a") {
      e.preventDefault();
      clearSel();
      var sc = scene();
      sc.nodes.forEach(function (v) { sel.nodes[v.id] = true; });
      sc.closed.concat(sc.frames).forEach(function (v) { sel.groups[v.id] = true; });
      refresh(); redraw();
    }
    else if (mod && (key === "b" || key === "i") && one.length) { e.preventDefault(); setText(key, !one.every(function (n) { return n[key]; })); }
    else if (mod) return;
    else if (e.key === " " && !onButton) { e.preventDefault(); space = true; canvas.style.cursor = "grab"; }
    else if (e.key === "Escape") {
      if (flyOpen()) closeFlys();
      else if (tool !== "select") setTool("select");
      else if (selCount() || sel.edge) { clearSel(); refresh(); redraw(); }
      else setFull(false);
    }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); removeSel(); }
    else if (arrows[e.key] && one.length && !onButton) {
      e.preventDefault();
      var step = grid ? GRID : e.shiftKey ? 20 : 4;
      if (!e.repeat) remember();
      one.forEach(function (n) { n.x += arrows[e.key][0] * step; n.y += arrows[e.key][1] * step; });
      changed();
    }
    else if (e.key === "Tab" && one.length === 1 && !onButton) { e.preventDefault(); addChild(one[0]); }
    else if ((e.key === "Enter" || e.key === "F2") && !onButton) {
      e.preventDefault();
      if (one.length === 1 && !ids(sel.groups).length) edit({ node: one[0].id });
      else if (ids(sel.groups).length) edit({ group: ids(sel.groups)[0] });
      else if (sel.edge) edit({ edge: sel.edge });
    }
    else if (key === "v") setTool("select");
    else if (key === "h") setTool("move");
    else if (key === "n") setTool("shape");
    else if (key === "l") setTool("line");
  });
  document.addEventListener("keyup", function (e) { if (e.key === " ") space = false; });
  window.addEventListener("blur", function () { space = false; pointers = {}; penDown = false; pinch = null; });

  // ---------- avvio ----------
  document.addEventListener("cm:enter", function (e) {
    setMode(e.detail);
    window.setTimeout(nameRows, 0);
  });
  document.addEventListener("tfs:lang", function () { window.setTimeout(function () {
    if (page.classList.contains("is-entered")) setMode(state.mode);
    nameRows();
  }, 0); });
  window.addEventListener("resize", function () { closeFlys(); if (page.classList.contains("is-entered")) center(); });

  load();
  loaded = true;
  doc = state.docs[state.mode];
  refresh();
  window.setTimeout(nameRows, 300);
  if (document.fonts && document.fonts.load) {
    Promise.all(["400", "700", "italic 400", "italic 700"].map(function (f) { return document.fonts.load(f + " 21px " + D.FONT, "Aаł"); })).then(function () {
      D.fontsChanged();
      // gli esempi si rimisurano col font giusto
      if (page.classList.contains("is-entered")) { if (doc.ex >= 0) doc = state.docs[state.mode] = build(state.mode, doc.ex); changed(); center(); }
    });
    document.fonts.addEventListener("loadingdone", function () { D.fontsChanged(); dirty(); redraw(); });
  }
  page.addEventListener("transitionend", function (e) { if (e.propertyName === "opacity" && e.target.id === "cm-stage") redraw(); });
})();
