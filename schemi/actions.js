/* Le operazioni sulla mappa: aggiungere, collegare, eliminare, insiemi, copia e incolla, stile della selezione. */

(function () {
  "use strict";
  var E = window.TFS_CM;
  if (!E) return; // sul telefono il banco non c'è


  // ---------- operazioni ----------
  function snap(v) { return E.grid ? Math.round(v / E.GRID) * E.GRID : v; }
  E.snap = snap;

  function addNode(x, y, more) {
    var n = E.newNode(E.doc, snap(x), snap(y), more);
    E.doc.nodes.push(n);
    E.dirty();
    return n;
  }
  E.addNode = addNode;
  function addEdge(a, ap, b, bp) {
    var same = E.doc.edges.filter(function (e) { return (e.a === a && e.b === b && e.ap === ap && e.bp === bp) || (e.a === b && e.b === a && e.ap === bp && e.bp === ap); })[0];
    if (same) return same;
    var e = { id: E.doc.next++, a: a, b: b, ap: ap, bp: bp, n: E.style.n, dash: E.style.dash, arrow: E.arrowNow(), route: E.routeNow(), t: false, label: "" };
    E.doc.edges.push(e);
    E.dirty();
    return e;
  }
  E.addEdge = addEdge;

  // allarga la selezione a tutto ciò che parte dalle forme scelte, seguendo le linee
  function selectBranch() {
    var todo = E.selectedNodes().map(function (n) { return n.id; }), isNode = {};
    E.doc.nodes.forEach(function (n) { isNode[n.id] = true; });
    while (todo.length) {
      var id = todo.shift();
      E.doc.edges.forEach(function (e) {
        if (e.a === id && isNode[e.b] && !E.sel.nodes[e.b]) { E.sel.nodes[e.b] = true; todo.push(e.b); }
      });
    }
    E.sel.edge = null;
    E.redraw();
  }
  E.selectBranch = selectBranch;

  // un punto libero vicino a quello chiesto
  function freeSpot(x, y) {
    for (var i = 0; i < 60; i++) {
      var hit = E.doc.nodes.some(function (n) { return Math.abs(n.x - x) < 190 && Math.abs(n.y - y) < 80; });
      if (!hit) break;
      y += 100;
    }
    return { x: x, y: y };
  }
  // nuova nuvoletta già collegata a quella scelta (tasto Tab)
  function addChild(parent, quiet) {
    E.remember();
    var side = 1;
    if (E.state.mode === "mind") {
      var main = E.doc.nodes.filter(function (n) { return n.main; })[0];
      if (main && parent !== main) side = parent.x < main.x ? -1 : 1;
      else if (E.doc.edges.filter(function (e) { return e.a === parent.id && E.node(e.b).x >= parent.x; }).length > E.doc.edges.filter(function (e) { return e.a === parent.id && E.node(e.b).x < parent.x; }).length) side = -1;
    }
    var spot = E.state.mode === "mind" ? freeSpot(parent.x + side * 240, parent.y) : freeSpot(parent.x, parent.y + 160);
    var n = addNode(spot.x, spot.y);
    n.g = parent.g;
    n.f = parent.f; n.b = parent.b; n.i = parent.i; // il figlio scrive come il padre
    var vertical = E.state.mode !== "mind";
    addEdge(parent.id, vertical ? 4 : side > 0 ? 0 : 8, n.id, vertical ? 12 : side > 0 ? 8 : 0).t = !vertical && !!parent.main;
    E.clearSel();
    E.sel.nodes[n.id] = true;
    E.changed();
    if (!quiet) E.edit({ node: n.id });
  }
  E.addChild = addChild;
  // il pulsante "Nuova nuvoletta": collegata a quella scelta, o libera al centro; con le domande accese il nome lo chiedono loro
  function addNew() {
    var one = E.selectedNodes(), guided = E.cardOn();
    if (E.doc.nodes.length >= E.MAX_NODES) return;
    if (guided) E.guideHot();
    if (one.length === 1) return addChild(one[0], guided);
    E.remember();
    var at = freeSpot(E.view.x, E.view.y), n = addNode(at.x, at.y, E.doc.nodes.length ? {} : { main: true });
    E.clearSel();
    E.sel.nodes[n.id] = true;
    E.changed();
    if (!guided) E.edit({ node: n.id });
  }
  E.addNew = addNew;

  function removeSel() {
    E.closeEdit(true);
    if (E.sel.edge) {
      E.remember();
      E.doc.edges = E.doc.edges.filter(function (e) { return e.id !== E.sel.edge; });
    } else {
      var gone = {}, goneGroups = {};
      E.selectedNodes().forEach(function (n) { gone[n.id] = true; });
      E.ids(E.sel.groups).forEach(function (id) { E.members(id).groups.forEach(function (k) { goneGroups[k] = true; }); });
      if (!E.ids(gone).length && !E.ids(goneGroups).length) return;
      E.remember();
      E.doc.nodes = E.doc.nodes.filter(function (n) { return !gone[n.id]; });
      E.doc.edges = E.doc.edges.filter(function (e) { return !gone[e.a] && !gone[e.b]; });
      E.doc.groups = E.doc.groups.filter(function (q) { return !goneGroups[q.id]; });
      prune();
    }
    E.clearSel();
    E.changed();
  }
  E.removeSel = removeSel;
  // un insieme rimasto vuoto sparisce
  function prune() {
    var more = true;
    while (more) {
      more = false;
      E.doc.groups = E.doc.groups.filter(function (q) {
        var used = E.doc.nodes.some(function (n) { return n.g === q.id; }) || E.doc.groups.some(function (k) { return k.p === q.id; });
        if (!used) more = true;
        return used;
      });
    }
  }

  // l'insieme più esterno che ha tutte le sue nuvolette scelte: raggruppando, va dentro quello nuovo per intero
  function wholeGroups() {
    var chosen = {}, whole = {};
    E.selectedNodes().forEach(function (n) { chosen[n.id] = true; });
    E.doc.groups.forEach(function (q) {
      var m = E.members(q.id).nodes;
      if (m.length && m.every(function (n) { return chosen[n.id]; })) whole[q.id] = true;
    });
    E.ids(whole).forEach(function (id) { var q = E.group(id); if (q.p && whole[q.p]) delete whole[id]; });
    return { chosen: chosen, whole: whole };
  }
  function makeGroup() {
    E.closeEdit(true);
    if (!E.selectedNodes().length) return;
    var w = wholeGroups(), inside = {};
    E.ids(w.whole).forEach(function (id) { E.members(id).nodes.forEach(function (n) { inside[n.id] = true; }); });
    var loose = E.ids(w.chosen).map(E.node).filter(function (n) { return !inside[n.id]; });
    if (loose.length + E.ids(w.whole).length < 1) return;
    E.remember();
    // il nuovo insieme sta dove stavano le cose scelte, se stavano tutte nello stesso
    var homes = loose.map(function (n) { return n.g; }).concat(E.ids(w.whole).map(function (id) { return E.group(id).p; }));
    var parent = homes.every(function (h) { return h === homes[0]; }) ? homes[0] : 0;
    var q = { id: E.doc.next++, name: "", pos: "top", always: true, closed: false, p: parent };
    E.doc.groups.push(q);
    loose.forEach(function (n) { n.g = q.id; });
    E.ids(w.whole).forEach(function (id) { E.group(id).p = q.id; });
    prune();
    E.clearSel();
    E.sel.groups[q.id] = true;
    E.changed();
    E.edit({ group: q.id });
  }
  E.makeGroup = makeGroup;
  function ungroup() {
    E.closeEdit(true);
    if (!E.ids(E.sel.groups).length) return;
    E.remember();
    E.ids(E.sel.groups).forEach(function (id) {
      var q = E.group(id);
      if (!q) return;
      E.doc.nodes.forEach(function (n) { if (n.g === id) n.g = q.p; });
      E.doc.groups.forEach(function (k) { if (k.p === id) k.p = q.p; });
      E.doc.groups = E.doc.groups.filter(function (k) { return k.id !== id; });
    });
    E.clearSel();
    E.changed();
  }
  E.ungroup = ungroup;
  function toggleGroup(id) {
    E.closeEdit(true);
    E.remember();
    var q = E.group(id);
    q.closed = !q.closed;
    E.changed();
  }
  E.toggleGroup = toggleGroup;

  // ---------- copia, incolla, duplica ----------
  function copy() {
    var nodes = E.selectedNodes();
    if (!nodes.length) return false;
    var w = wholeGroups(), inside = {}, groups = [];
    E.ids(w.whole).forEach(function (id) { E.members(id).groups.forEach(function (k) { inside[k] = true; }); });
    E.doc.groups.forEach(function (q) { if (inside[q.id]) groups.push(q); });
    var chosen = {};
    nodes.forEach(function (n) { chosen[n.id] = true; });
    E.clipboard = JSON.stringify({ nodes: nodes, edges: E.doc.edges.filter(function (e) { return chosen[e.a] && chosen[e.b]; }), groups: groups });
    return true;
  }
  E.copy = copy;
  function paste() {
    if (!E.clipboard) return;
    E.closeEdit(true);
    var c = JSON.parse(E.clipboard), map = {}, gmap = {};
    if (E.doc.nodes.length + c.nodes.length > E.MAX_NODES) return;
    E.remember();
    c.groups.forEach(function (q) { gmap[q.id] = q.id = E.doc.next++; });
    c.groups.forEach(function (q) { q.p = gmap[q.p] || (E.group(q.p) ? q.p : 0); E.doc.groups.push(q); });
    E.clearSel();
    c.nodes.forEach(function (n) {
      var old = n.id;
      n.id = map[old] = E.doc.next++;
      n.x += 40; n.y += 40; n.main = false;
      n.g = gmap[n.g] || (E.group(n.g) ? n.g : 0);
      E.doc.nodes.push(n);
      if (!gmap[n.g]) E.sel.nodes[n.id] = true;
    });
    c.edges.forEach(function (e) { e.id = E.doc.next++; e.a = map[e.a]; e.b = map[e.b]; E.doc.edges.push(e); });
    c.groups.forEach(function (q) { if (!inList(c.groups, q.p)) E.sel.groups[q.id] = true; });
    E.clipboard = JSON.stringify({ nodes: c.nodes, edges: c.edges, groups: c.groups }); // il prossimo incolla si sposta ancora
    E.changed();
  }
  E.paste = paste;
  function inList(list, id) { return list.some(function (x) { return x.id === id; }); }
  function duplicate() {
    var keep = E.clipboard;
    if (copy()) paste();
    E.clipboard = keep;
  }
  E.duplicate = duplicate;

  // ---------- applicare forma, linea e testo alla selezione ----------
  function chosenNodes() {
    var list = E.selectedNodes();
    return list.length === 1 && list[0].id === E.fresh ? [] : list;
  }
  function apply(list, prop, value) {
    var targets = list.filter(function (x) { return x[prop] !== value; });
    if (!targets.length) return;
    E.remember();
    targets.forEach(function (x) { x[prop] = value; });
    E.dirty();
    E.changed();
    E.placeEdit();
  }
  E.apply = apply;
  function setShape(shape) {
    E.style.shape = shape;
    E.saveStyle();
    apply(chosenNodes(), "shape", shape);
  }
  E.setShape = setShape;
  function setLine(prop, value) {
    E.style[prop] = value;
    E.saveStyle();
    // le linee scelte, o quelle tra le nuvolette scelte
    var chosen = {};
    chosenNodes().forEach(function (n) { chosen[n.id] = true; });
    apply(E.sel.edge ? (E.sel.edge === E.fresh ? [] : [E.edge(E.sel.edge)]) : E.doc.edges.filter(function (e) { return chosen[e.a] && chosen[e.b]; }), prop, value);
  }
  E.setLine = setLine;
  function setText(prop, value) {
    var list = E.editing && E.editing.node ? [E.node(E.editing.node)] : chosenNodes();
    // grassetto e corsivo solo dove il carattere li ha (il pulsante è spento, e le scorciatoie Ctrl+B e Ctrl+I non fanno nulla)
    if ((prop === "b" || prop === "i") && value) {
      var CF = window.TFS_CM_FONTS;
      if (!(list.length ? list.map(function (n) { return n.f; }) : [E.style.f]).every(function (f) { return prop === "b" ? CF.bold(f, true) : CF.italic(f, true); })) return;
    }
    E.style[prop] = value;
    E.saveStyle();
    apply(list, prop, value);
    if (E.editing) E.editStyle();
  }
  E.setText = setText;
  // Ctrl+H: via grassetto e corsivo, con un solo passo di Annulla
  E.setPlain = function () {
    var list = E.editing && E.editing.node ? [E.node(E.editing.node)] : chosenNodes();
    E.style.b = false;
    E.style.i = false;
    E.saveStyle();
    var targets = list.filter(function (x) { return x.b || x.i; });
    if (targets.length) {
      E.remember();
      targets.forEach(function (x) { x.b = false; x.i = false; });
      E.dirty();
      E.changed();
    }
    if (E.editing) { E.editStyle(); E.placeEdit(); }
  };
})();
