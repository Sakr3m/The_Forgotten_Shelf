/* Mouse, penna e dito sulla lavagna. */

(function () {
  "use strict";
  var E = window.TFS_CM;
  if (!E) return; // sul telefono il banco non c'è

  var D = window.TFS_CM_DRAW;
  var canvas = document.getElementById("cm-canvas");

  // ---------- mouse, penna e dito ----------
  E.pointers = {};
  E.penDown = false;
  E.pinch = null;
  var lastTap = null;

  function local(ev) { var r = canvas.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
  function drawBox(d) {
    var w = Math.abs(d.to.x - d.at.x), h = Math.abs(d.to.y - d.at.y);
    if (D.REGULAR[E.style.shape]) w = h = Math.max(w, h);
    w = Math.max(40, E.snap(w)); h = Math.max(40, E.snap(h));
    return { x: E.snap(d.at.x) + (d.to.x < d.at.x ? -w : w) / 2, y: E.snap(d.at.y) + (d.to.y < d.at.y ? -h : h) / 2, w: w, h: h };
  }
  E.drawBox = drawBox;

  canvas.addEventListener("contextmenu", function (e) { if (E.isFull()) e.preventDefault(); });

  canvas.addEventListener("pointerdown", function (ev) {
    var at = local(ev);
    if (!E.isFull()) { // nella vetrina si trascina soltanto
      if (ev.button > 1) return;
      ev.preventDefault();
      canvas.setPointerCapture(ev.pointerId);
      E.drag = { kind: "pan", id: ev.pointerId, x: ev.clientX, y: ev.clientY, moved: false, vx: E.view.x, vy: E.view.y };
      return;
    }
    ev.preventDefault();
    if (ev.pointerType === "pen") E.penDown = true;
    else if (ev.pointerType === "touch" && E.penDown) return; // il palmo appoggiato mentre si scrive con la penna non conta
    E.pointers[ev.pointerId] = at;
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* niente */ }
    var down = Object.keys(E.pointers);
    if (ev.pointerType === "touch" && down.length === 2) { // due dita: si sposta e si ingrandisce
      E.drag = null;
      var a = E.pointers[down[0]], b = E.pointers[down[1]];
      E.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      return;
    }
    if (E.pinch) return;
    var wasEditing = !!E.editing;
    if (E.editing) E.closeEdit(true);
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    E.fresh = 0; // toccare la lavagna vuol dire scegliere di proposito
    var p = E.toWorld(at.x, at.y), sc = E.scene();
    var base = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, moved: false, at: p, to: p, touch: ev.pointerType !== "mouse", edited: wasEditing };
    var tol = E.px(base.touch ? 18 : 10);

    if (E.inMini(at.x, at.y)) { E.drag = Object.assign(base, { kind: "mini" }); goMini(at); return; }
    if (ev.button === 1 || ev.button === 2 || ev.ctrlKey || ev.metaKey) { E.drag = Object.assign(base, { kind: "pan", vx: E.view.x, vy: E.view.y }); return; }
    var hit = E.hitNode(p, sc), block = !hit && E.hitClosed(p, sc);
    if (ev.button === 5 || ev.buttons === 32) { // la gomma della penna
      E.clearSel();
      var victim = hit ? null : E.hitEdge(p, sc, tol);
      if (hit) E.sel.nodes[hit.id] = true; else if (victim) E.sel.edge = victim.id; else if (block) E.sel.groups[block.id] = true;
      E.removeSel();
      return;
    }
    if (ev.button !== 0) return;

    var fold = E.hitToggle(p, sc, E.px(base.touch ? 18 : 13));
    if (fold) { E.toggleGroup(fold); return; }

    var h = E.handles(sc).filter(function (q) { return Math.hypot(q.x - p.x, q.y - p.y) < tol; })[0];
    if (h) { E.drag = Object.assign(base, { kind: "size", node: h.id, before: E.snapshot() }); return; }

    var e = E.sel.edge && E.edge(E.sel.edge), geo = e && D.edgeGeo(sc, e);
    if (geo) {
      var end = Math.hypot(geo.a.x - p.x, geo.a.y - p.y) < tol ? "a" : Math.hypot(geo.b.x - p.x, geo.b.y - p.y) < tol ? "b" : "";
      if (end) { E.drag = Object.assign(base, { kind: "end", end: end, edge: e.id, from: end === "a" ? geo.b : geo.a, fixed: end === "a" ? e.b : e.a }); return; }
    }

    // una linea parte da un punto di aggancio (o, con lo strumento Linee, da qualunque punto della nuvoletta)
    var pid = E.portNode(), port = E.hitPort(p, sc, pid, tol);
    if (port >= 0) { E.drag = Object.assign(base, { kind: "link", node: pid, port: port, from: D.portOf(sc.targets[pid], port) }); return; }
    if (E.tool === "line" && hit) {
      port = E.hitPort(p, sc, hit.id, 1e9);
      E.drag = Object.assign(base, { kind: "link", node: hit.id, port: port, from: D.portOf(hit, port) });
      return;
    }

    if (hit || block) {
      var key = hit ? "nodes" : "groups", id = hit ? hit.id : block.id;
      if (ev.shiftKey) {
        if (E.sel[key][id]) delete E.sel[key][id]; else E.sel[key][id] = true;
        E.sel.edge = 0;
      } else if (!E.sel[key][id]) { E.clearSel(); E.sel[key][id] = true; }
      E.drag = Object.assign(base, { kind: "move", before: E.snapshot(), start: E.selectedNodes().map(function (n) { return { n: n, x: n.x, y: n.y }; }) });
    } else {
      var line = E.hitEdge(p, sc, tol), frame = !line && E.hitFrame(p, sc, tol);
      if (line) { E.clearSel(); E.sel.edge = line.id; E.drag = Object.assign(base, { kind: "tap" }); }
      else if (frame) {
        if (!ev.shiftKey && !E.sel.groups[frame.id]) E.clearSel();
        E.sel.groups[frame.id] = true;
        E.drag = Object.assign(base, { kind: "move", before: E.snapshot(), start: E.selectedNodes().map(function (n) { return { n: n, x: n.x, y: n.y }; }) });
      } else if (E.tool === "shape") {
        E.clearSel();
        E.drag = Object.assign(base, { kind: "draw" });
      } else if (E.tool === "line") {
        E.clearSel();
        E.drag = Object.assign(base, { kind: "pan", vx: E.view.x, vy: E.view.y });
      } else if (ev.pointerType === "mouse" && !ev.shiftKey) { // trascinando il vuoto si sposta il foglio; con Maiusc si sceglie a riquadro
        E.clearSel();
        E.drag = Object.assign(base, { kind: "pan", vx: E.view.x, vy: E.view.y });
      } else {
        if (!ev.shiftKey) E.clearSel();
        E.drag = Object.assign(base, { kind: "rubber", keep: { nodes: Object.assign({}, E.sel.nodes), groups: Object.assign({}, E.sel.groups) } });
      }
    }
    E.refresh();
    E.redraw();
  });

  canvas.addEventListener("pointermove", function (ev) {
    var at = local(ev);
    if (!E.isFull() && !E.drag) { // vetrina: il nome di un insieme compare passandoci sopra
      canvas.style.cursor = "grab";
      hover(E.toWorld(at.x, at.y));
      return;
    }
    if (E.pointers[ev.pointerId]) E.pointers[ev.pointerId] = at;
    if (E.pinch) {
      var down = Object.keys(E.pointers);
      if (down.length < 2) return;
      var a = E.pointers[down[0]], b = E.pointers[down[1]], d = Math.hypot(a.x - b.x, a.y - b.y), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
      E.view.x -= (x - E.pinch.x) / E.scale();
      E.view.y -= (y - E.pinch.y) / E.scale();
      E.zoom(E.pinch.d ? d / E.pinch.d : 1, x, y);
      E.pinch = { d: d, x: x, y: y };
      return;
    }
    var p = E.toWorld(at.x, at.y);
    if (!E.drag) { hover(p); return; }
    if (E.drag.id !== ev.pointerId) return;
    if (E.drag.kind === "mini") { goMini(at); return; }
    if (!E.drag.moved && Math.hypot(ev.clientX - E.drag.x, ev.clientY - E.drag.y) < (E.drag.touch ? 8 : 4)) return;
    E.drag.moved = true;
    E.drag.to = p;
    if (E.drag.kind === "move") {
      // si muovono insieme; con la griglia accesa si aggancia la prima
      var dx = p.x - E.drag.at.x, dy = p.y - E.drag.at.y;
      if (E.grid && E.drag.start.length) { dx = E.snap(E.drag.start[0].x + dx) - E.drag.start[0].x; dy = E.snap(E.drag.start[0].y + dy) - E.drag.start[0].y; }
      E.drag.start.forEach(function (s) { s.n.x = s.x + dx; s.n.y = s.y + dy; });
      E.dirty();
    } else if (E.drag.kind === "size") {
      var n = E.node(E.drag.node), w = Math.max(40, E.snap(Math.abs(p.x - n.x) * 2 - 16)), hh = Math.max(40, E.snap(Math.abs(p.y - n.y) * 2 - 16));
      if (D.REGULAR[n.shape]) w = hh = Math.max(w, hh);
      n.w = w; n.h = hh; n.auto = false;
      E.dirty();
    } else if (E.drag.kind === "pan") {
      var k = E.scale();
      E.view.x = E.drag.vx - (ev.clientX - E.drag.x) / k;
      E.view.y = E.drag.vy - (ev.clientY - E.drag.y) / k;
      canvas.style.cursor = "grabbing";
      E.placeEdit();
    } else if (E.drag.kind === "rubber") {
      var x1 = Math.min(E.drag.at.x, p.x), x2 = Math.max(E.drag.at.x, p.x), y1 = Math.min(E.drag.at.y, p.y), y2 = Math.max(E.drag.at.y, p.y), sc = E.scene();
      E.sel.nodes = Object.assign({}, E.drag.keep.nodes);
      E.sel.groups = Object.assign({}, E.drag.keep.groups);
      sc.nodes.forEach(function (v) { if (v.x >= x1 && v.x <= x2 && v.y >= y1 && v.y <= y2) E.sel.nodes[v.id] = true; });
      sc.closed.forEach(function (v) { if (v.x >= x1 && v.x <= x2 && v.y >= y1 && v.y <= y2) E.sel.groups[v.id] = true; });
      sc.frames.forEach(function (f) { if (f.x1 >= x1 && f.x2 <= x2 && f.y1 >= y1 && f.y2 <= y2) E.sel.groups[f.id] = true; });
    } else if (E.drag.kind === "link" || E.drag.kind === "end") {
      var over = E.hitNode(p, E.scene()), from = E.drag.kind === "link" ? E.drag.node : E.drag.fixed;
      E.drag.over = over && over.id !== from ? over.id : 0;
      E.drag.overPort = E.drag.over ? E.hitPort(p, E.scene(), E.drag.over, 1e9) : -1;
    }
    E.redraw();
  });

  function hover(p) {
    var sc = E.scene(), v = E.isFull() ? E.hitNode(p, sc) : null, tol = E.px(10);
    // restando vicino a una nuvoletta i suoi punti di aggancio non spariscono
    if (!v && E.hoverNode && E.isFull()) {
      var old = sc.targets[E.hoverNode];
      if (old && Math.abs(p.x - old.x) < old.w / 2 + E.px(14) && Math.abs(p.y - old.y) < old.h / 2 + E.px(14)) v = old;
    }
    var id = v ? v.id : 0, gid = 0;
    for (var i = sc.frames.length - 1; i >= 0; i--) {
      var f = sc.frames[i];
      if (p.x >= f.x1 - tol && p.x <= f.x2 + tol && p.y >= f.y1 - tol && p.y <= f.y2 + tol) { gid = f.id; break; }
    }
    if (E.isFull()) {
      var cursor = "default";
      var h = E.handles(sc).filter(function (q) { return Math.hypot(q.x - p.x, q.y - p.y) < tol; })[0];
      if (h) cursor = h.sx === h.sy ? "nwse-resize" : "nesw-resize";
      else if (E.hitToggle(p, sc, E.px(13))) cursor = "pointer";
      else if (E.hitPort(p, sc, E.portNode() || id, tol) >= 0) cursor = "crosshair";
      else if (id) cursor = E.tool === "line" ? "crosshair" : "move";
      else if (E.hitClosed(p, sc) || E.hitFrame(p, sc, tol)) cursor = "move";
      else if (E.hitEdge(p, sc, tol)) cursor = "pointer";
      else if (E.tool === "shape") cursor = "crosshair";
      canvas.style.cursor = cursor === "default" ? "grab" : cursor;
    }
    if (id !== E.hoverNode || gid !== E.hoverGroup) { E.hoverNode = id; E.hoverGroup = gid; E.redraw(); }
  }

  function release(ev) {
    delete E.pointers[ev.pointerId];
    if (ev.pointerType === "pen") E.penDown = false;
    if (E.pinch) { if (Object.keys(E.pointers).length < 2) E.pinch = null; return; }
    if (!E.drag || E.drag.id !== ev.pointerId) return;
    var d = E.drag;
    E.drag = null;
    if (ev.type === "pointercancel") { E.dirty(); E.redraw(); return; }
    if (d.kind === "move" || d.kind === "size") {
      if (d.moved) { E.remember(d.before); E.changed(); }
    } else if (d.kind === "draw") {
      if (d.moved) {
        E.remember();
        var b = drawBox(d), n = E.addNode(b.x, b.y, { w: b.w, h: b.h, auto: false });
        finishNode(n);
      } else if (!d.edited) { // il clic che chiude la scrittura non mette un'altra nuvoletta
        E.remember();
        var size_ = D.DEFAULT[E.style.shape] || [130, 130];
        finishNode(E.addNode(d.at.x, d.at.y, { w: size_[0], h: size_[1] }));
      }
    } else if (d.kind === "link" && d.moved) {
      if (d.over) {
        E.remember();
        var e = E.addEdge(d.node, d.port, d.over, d.overPort);
        E.clearSel();
        E.sel.edge = e.id;
        E.fresh = e.id;
        E.changed();
      } else { // lasciata nel vuoto: nasce la nuvoletta d'arrivo, già collegata
        E.remember();
        var m = E.addNode(d.to.x, d.to.y);
        m.g = E.node(d.node).g;
        E.addEdge(d.node, d.port, m.id, -1);
        finishNode(m);
      }
    } else if (d.kind === "end" && d.moved && d.over) {
      E.remember();
      var moved = E.edge(d.edge);
      if (d.end === "a") { moved.a = d.over; moved.ap = d.overPort; } else { moved.b = d.over; moved.bp = d.overPort; }
      E.changed();
    }
    // due tocchi vicini e rapidi valgono un doppio clic, anche con la penna o il dito
    if (!d.moved) {
      var now = Date.now();
      if (lastTap && now - lastTap.t < 400 && Math.hypot(ev.clientX - lastTap.x, ev.clientY - lastTap.y) < 14) { lastTap = null; doubleTap(d.at); }
      else lastTap = { t: now, x: ev.clientX, y: ev.clientY };
    }
    E.refresh();
    E.redraw();
  }
  function finishNode(n) {
    E.clearSel();
    E.sel.nodes[n.id] = true;
    E.fresh = n.id;
    E.changed();
    E.edit({ node: n.id });
  }
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("pointerleave", function () { if (!E.drag && (E.hoverNode || E.hoverGroup)) { E.hoverNode = E.hoverGroup = 0; E.redraw(); } });

  function doubleTap(p) {
    if (!E.isFull()) return;
    var sc = E.scene(), v = E.hitNode(p, sc);
    if (v) return E.edit({ node: v.id });
    var b = E.hitClosed(p, sc);
    if (b) return E.toggleGroup(b.id);
    var e = E.hitEdge(p, sc, E.px(10));
    if (e) return E.edit({ edge: e.id });
    var f = E.hitFrame(p, sc, E.px(10));
    if (f) return E.edit({ group: f.id });
    if (E.tool === "select") {
      E.remember();
      var size_ = D.DEFAULT[E.style.shape] || [130, 130];
      finishNode(E.addNode(p.x, p.y, { w: size_[0], h: size_[1] }));
    }
  }

  function goMini(at) {
    if (!E.mini) return;
    E.view.x = (at.x - E.mini.ox) / E.mini.k;
    E.view.y = (at.y - E.mini.oy) / E.mini.k;
    E.redraw();
    E.placeEdit();
  }

  canvas.addEventListener("wheel", function (ev) {
    ev.preventDefault();
    var at = local(ev);
    E.zoom(Math.exp(-ev.deltaY * 0.0012), at.x, at.y);
  }, { passive: false });
})();
