/* Disposizione automatica (tasto Riordina ed esempi). */

(function () {
  "use strict";
  var E = window.TFS_CM;
  if (!E) return; // sul telefono il banco non c'è

  var D = window.TFS_CM_DRAW;

  // ---------- disposizione automatica ----------
  // albero che cresce di lato (horiz; dir = 1 destra, -1 sinistra) o verso il basso
  function layoutTree(nodes, kids, rootNode, kind) {
    function box(n) { return D.box(n, E.placeholder(n)); }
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
  E.layoutTree = layoutTree;

  // Riordinando, un insieme chiuso si sposta tutto intero: si lavora sui "pezzi" che si vedono
  // (ogni nuvoletta visibile o insieme chiuso), poi lo spostamento passa alle nuvolette dentro.
  function units() {
    var sc = E.scene(), map = {}, list = [];
    E.doc.nodes.forEach(function (n) {
      var key = sc.rep[n.id], v = sc.targets[n.id];
      if (!map[key]) {
        map[key] = { id: key, x: v.x, y: v.y, x0: v.x, y0: v.y, w: v.w, h: v.h, shape: "rect", text: "-", s: "s", auto: false, main: false, members: [] };
        list.push(map[key]);
      }
      map[key].members.push(n);
      if (n.main) map[key].main = true;
    });
    var links = [];
    E.doc.edges.forEach(function (e) {
      var a = map[sc.rep[e.a]], b = map[sc.rep[e.b]];
      if (a && b && a !== b) links.push({ e: e, a: a, b: b });
    });
    return { list: list, links: links };
  }
  function place(list) {
    list.forEach(function (u) { u.members.forEach(function (n) { n.x += u.x - u.x0; n.y += u.y - u.y0; }); });
    E.dirty();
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
    var kind = E.doc.layout || "sides";
    layoutTree(all.list, function (u) { return children[u.id] || []; }, main, kind);
    clearAway(done, all.list.filter(function (u) { return !seen[u.id]; }));
    all.links.forEach(function (l) {
      var p = (children[l.a.id] || []).indexOf(l.b) >= 0 ? l.a : (children[l.b.id] || []).indexOf(l.a) >= 0 ? l.b : null;
      if (!p) return;
      var set = E.branchEdge({ id: 1, x: p.x, main: p.main }, { x: (p === l.a ? l.b : l.a).x }, kind);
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
    E.closeEdit(true);
    if (!E.doc.nodes.length) return;
    E.remember();
    if (E.state.mode === "mind") tidyMind(); else tidyConcept();
    E.changed(); // la vista resta dov'è: per inquadrare tutto c'è "Centra la vista"
    E.redraw();
  }
  E.tidy = tidy;
})();
