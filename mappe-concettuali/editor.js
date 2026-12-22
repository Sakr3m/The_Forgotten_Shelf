/* Le due mappe: mentale (un albero attorno a un tema) e concettuale (una rete con una parola su ogni freccia).
   Tutto resta nel browser del visitatore (localStorage) o in file che scarica lui: al sito non va niente. */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var KEY = "tfs.cm";
  var page = document.getElementById("page");
  var board = document.getElementById("cm-board");
  var canvas = document.getElementById("cm-canvas");
  var g = canvas.getContext("2d");
  var editBox = document.getElementById("cm-edit");
  var help = document.getElementById("cm-help");
  var fileInput = document.getElementById("cm-file");
  var ask = document.getElementById("cm-ask");

  var ST = { bg: "#000000", line: "#ffffff" }; // la lavagna è sempre nera; riquadri, linee e scritte bianchi
  var FONT = '"Cormorant Garamond", Georgia, serif';

  var EXAMPLES = window.TFS_CM_EXAMPLES;
  var LAYOUTS = EXAMPLES.mind.map(function (x) { return x.layout; });
  function isFull() { return page.classList.contains("is-full"); }

  function t(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }

  // ---------- dati ----------
  var state = { mode: "mind", docs: {} };
  var doc;                       // mappa in uso: { nodes: [{id,x,y,text,parent,side}], edges: [{id,a,b,label}], next, manual }
  var sel = null;                // { type: "node" | "edge", id }
  var view = { x: 0, y: 0, z: 1 };
  var history = { mind: [], concept: [] }, future = { mind: [], concept: [] };
  var linking = false;           // pulsante Collega acceso: il prossimo trascinamento (o clic) collega

  function emptyDoc(mode) {
    var d = { nodes: [], edges: [], next: 1, manual: false };
    if (mode === "mind") d.nodes.push({ id: d.next++, x: 0, y: 0, text: "", parent: 0, side: 0 });
    return d;
  }

  // controlla un documento letto da file o dalla memoria del browser
  function clean(d, mode) {
    if (!d || !Array.isArray(d.nodes) || d.nodes.length > 600) throw new Error("bad");
    var ids = {}, out = { nodes: [], edges: [], next: 1, manual: !!d.manual, made: !!d.made };
    if (LAYOUTS.indexOf(d.layout) >= 0) out.layout = d.layout;
    if (d.ex >= 0 && d.ex < EXAMPLES[mode].length) out.ex = d.ex | 0; // esempio ancora intatto
    d.nodes.forEach(function (n) {
      if (!n || typeof n.text !== "string" || !isFinite(n.x) || !isFinite(n.y) || !(n.id > 0) || ids[n.id]) throw new Error("bad");
      ids[n.id] = true;
      out.nodes.push({ id: n.id | 0, x: +n.x, y: +n.y, text: n.text.slice(0, 120), parent: n.parent | 0, side: n.side < 0 ? -1 : n.side > 0 ? 1 : 0 });
      out.next = Math.max(out.next, (n.id | 0) + 1);
    });
    (Array.isArray(d.edges) ? d.edges : []).forEach(function (e) {
      if (e && ids[e.a] && ids[e.b] && e.a !== e.b) out.edges.push({ id: out.next++, a: e.a | 0, b: e.b | 0, label: String(e.label || "").slice(0, 60) });
    });
    if (mode === "mind") {
      // un solo tema, e ogni concetto deve risalire fino a lui
      var roots = out.nodes.filter(function (n) { return !n.parent; });
      if (roots.length !== 1) throw new Error("bad");
      out.nodes.forEach(function (n) {
        var seen = 0, p = n;
        while (p && p.parent && seen++ <= out.nodes.length) p = out.nodes.filter(function (q) { return q.id === p.parent; })[0];
        if (!p || p.parent) throw new Error("bad");
      });
      out.edges = [];
    }
    return out;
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
  var saveTimer = 0;
  function flush() {
    window.clearTimeout(saveTimer);
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* memoria piena: resta finché la pagina è aperta */ }
  }
  function save() { window.clearTimeout(saveTimer); saveTimer = window.setTimeout(flush, 400); }
  window.addEventListener("pagehide", flush);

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
    var s = from[state.mode].pop();
    if (!s) return;
    to[state.mode].push(snapshot());
    doc = state.docs[state.mode] = JSON.parse(s);
    sel = null;
    changed();
  }

  // ---------- nodi ----------
  function node(id) { for (var i = 0; i < doc.nodes.length; i++) if (doc.nodes[i].id === id) return doc.nodes[i]; return null; }
  function edge(id) { for (var i = 0; i < doc.edges.length; i++) if (doc.edges[i].id === id) return doc.edges[i]; return null; }
  function root() { return doc.nodes.filter(function (n) { return !n.parent; })[0]; }
  function kids(id) { return doc.nodes.filter(function (n) { return n.parent === id; }); }
  function isRoot(n) { return state.mode === "mind" && !n.parent; }
  function selNode() { return sel && sel.type === "node" ? node(sel.id) : null; }

  function label(n) { return n.text || t(isRoot(n) ? "cm.topic" : "cm.idea"); }
  function fontSize(n) { return isRoot(n) ? 30 : 21; }

  // misure del riquadro di un concetto, con il testo mandato a capo
  function box(n) {
    var fs = fontSize(n), max = isRoot(n) ? 260 : 210;
    g.save();
    g.font = "700 " + fs + "px " + FONT;
    var lines = [];
    label(n).split("\n").forEach(function (part) {
      var line = "";
      part.split(/(\s+)/).forEach(function (word) {
        if (g.measureText(line + word).width <= max) { line += word; return; }
        if (line.trim()) lines.push(line.trim());
        line = "";
        // parole più lunghe della riga (o lingue senza spazi): si spezzano a caratteri
        Array.from(word.trim()).forEach(function (ch) {
          if (g.measureText(line + ch).width > max) { lines.push(line); line = ""; }
          line += ch;
        });
      });
      lines.push(line.trim());
    });
    var w = 0;
    lines.forEach(function (l) { w = Math.max(w, g.measureText(l).width); });
    g.restore();
    return { w: Math.max(isRoot(n) ? 150 : 100, w + 36), h: lines.length * fs * 1.2 + 22, lines: lines, fs: fs };
  }

  // ---------- disposizione ----------
  // albero che cresce di lato (horiz) o in su/giù; dir = 1 destra o basso, -1 sinistra o alto
  function grow(parent, children, dir, horiz) {
    var gap = horiz ? 18 : 30;
    function span(n) {
      var own = (horiz ? box(n).h : box(n).w) + gap, sum = 0;
      kids(n.id).forEach(function (k) { sum += span(k); });
      return Math.max(own, sum);
    }
    var spans = children.map(span), total = 0;
    spans.forEach(function (v) { total += v; });
    var at = (horiz ? parent.y : parent.x) - total / 2;
    var from = horiz ? parent.x + dir * box(parent).w / 2 : parent.y + dir * box(parent).h / 2;
    children.forEach(function (c, i) {
      if (horiz) { c.side = dir; c.x = from + dir * (70 + box(c).w / 2); c.y = at + spans[i] / 2; }
      else { c.side = 1; c.x = at + spans[i] / 2; c.y = from + dir * (65 + box(c).h / 2); }
      at += spans[i];
      grow(c, kids(c.id), dir, horiz);
    });
  }

  function layoutMind() {
    var r = root(), kind = doc.layout || "sides", branches = kids(r.id);
    r.x = 0; r.y = 0;
    if (kind === "sides" || kind === "right" || kind === "left") {
      if (kind !== "sides") branches.forEach(function (k) { k.side = kind === "right" ? 1 : -1; });
      [1, -1].forEach(function (side) { grow(r, branches.filter(function (k) { return k.side === side; }), side, true); });
    } else if (kind === "down" || kind === "up") {
      grow(r, branches, kind === "down" ? 1 : -1, false);
    } else if (kind === "cross") {
      for (var d = 0; d < 4; d++) grow(r, branches.filter(function (k, i) { return i % 4 === d; }), d % 2 ? -1 : 1, d < 2);
    } else if (kind === "radial") {
      var leaves = function (n) { return kids(n.id).reduce(function (sum, k) { return sum + leaves(k); }, 0) || 1; };
      (function spread(n, from, to, depth) {
        var at = from, all = leaves(n);
        kids(n.id).forEach(function (c) {
          var part = (to - from) * leaves(c) / all, a = at + part / 2;
          c.x = Math.cos(a) * depth * 250;
          c.y = Math.sin(a) * depth * 170;
          c.side = c.x < 0 ? -1 : 1;
          spread(c, at, at + part, depth + 1);
          at += part;
        });
      })(r, -Math.PI / 2, Math.PI * 1.5, 1);
    } else if (kind === "timeline") {
      var x = box(r).w / 2 + 40;
      branches.forEach(function (c, i) {
        var dir = i % 2 ? 1 : -1, sub = kids(c.id), w = box(c).w;
        sub.forEach(function (k) { w = Math.max(w, box(k).w); });
        c.side = 1; c.x = x + w / 2; c.y = dir * 90;
        sub.forEach(function (k, j) { k.side = 1; k.x = c.x; k.y = c.y + dir * 70 * (j + 1); });
        x += w * 0.6 + 60;
      });
    } else { // elenco rientrato
      var y = box(r).h / 2 + 35, left = -box(r).w / 2;
      (function list(n, depth) {
        kids(n.id).forEach(function (c) {
          c.side = 1; c.x = left + depth * 55 + box(c).w / 2; c.y = y; y += box(c).h + 14;
          list(c, depth + 1);
        });
      })(r, 1);
    }
    doc.manual = false;
  }

  // concettuale: a livelli dall'alto in basso, seguendo le frecce
  function layoutConcept() {
    if (!doc.nodes.length) return;
    var layer = {}, state_ = {}, back = {};
    function visit(id) {
      state_[id] = 1;
      doc.edges.forEach(function (e) {
        if (e.a !== id) return;
        if (state_[e.b] === 1) back[e.id] = true;
        else if (!state_[e.b]) visit(e.b);
      });
      state_[id] = 2;
    }
    var incoming = {};
    doc.edges.forEach(function (e) { incoming[e.b] = true; });
    doc.nodes.filter(function (n) { return !incoming[n.id]; }).concat(doc.nodes).forEach(function (n) { if (!state_[n.id]) visit(n.id); });
    doc.nodes.forEach(function (n) { layer[n.id] = 0; });
    for (var pass = 0; pass < doc.nodes.length; pass++) {
      var moved = false;
      doc.edges.forEach(function (e) {
        if (!back[e.id] && layer[e.b] < layer[e.a] + 1) { layer[e.b] = layer[e.a] + 1; moved = true; }
      });
      if (!moved) break;
    }
    var rows = [];
    doc.nodes.slice().sort(function (a, b) { return a.x - b.x; }).forEach(function (n) { (rows[layer[n.id]] = rows[layer[n.id]] || []).push(n); });
    var y = 0;
    rows.forEach(function (row) {
      // ognuno sotto la media di chi lo precede, per incrociare meno frecce
      var want = {};
      row.forEach(function (n) {
        var xs = doc.edges.filter(function (e) { return e.b === n.id && layer[e.a] < layer[n.id]; }).map(function (e) { return node(e.a).x; });
        want[n.id] = xs.length ? xs.reduce(function (a, b) { return a + b; }) / xs.length : n.x;
      });
      row.sort(function (a, b) { return want[a.id] - want[b.id]; });
      var sizes = row.map(box), total = -60, mean = 0, h = 0;
      sizes.forEach(function (s) { total += s.w + 60; h = Math.max(h, s.h); });
      row.forEach(function (n) { mean += want[n.id] / row.length; });
      var x = (y ? mean : 0) - total / 2;
      row.forEach(function (n, i) { n.x = x + sizes[i].w / 2; n.y = y + h / 2; x += sizes[i].w + 60; });
      y += h + 100;
    });
    doc.manual = false;
  }

  function relayout() { if (state.mode === "mind" && !doc.manual) layoutMind(); }

  // ---------- operazioni ----------
  function addChild(parent) {
    remember();
    var side = parent.side;
    if (!parent.parent) {
      var count = { "1": 0, "-1": 0 };
      kids(parent.id).forEach(function (k) { count[k.side || 1]++; });
      side = count["1"] <= count["-1"] ? 1 : -1;
    }
    var sib = kids(parent.id).filter(function (k) { return k.side === side; });
    var n = { id: doc.next++, x: parent.x + side * 220, y: sib.length ? Math.max.apply(null, sib.map(function (k) { return k.y; })) + 70 : parent.y, text: "", parent: parent.id, side: side };
    doc.nodes.push(n);
    relayout();
    sel = { type: "node", id: n.id };
    changed();
    edit(n);
  }

  function addConcept(x, y, from) {
    remember();
    var n = { id: doc.next++, x: x, y: y, text: "", parent: 0, side: 0 };
    doc.nodes.push(n);
    var e = null;
    if (from) { e = { id: doc.next++, a: from, b: n.id, label: "" }; doc.edges.push(e); }
    sel = { type: "node", id: n.id };
    changed();
    edit(n, e);
  }

  // un punto libero vicino a quello chiesto
  function freeSpot(x, y) {
    for (var i = 0; i < 40; i++) {
      var hit = doc.nodes.some(function (n) { return Math.abs(n.x - x) < 190 && Math.abs(n.y - y) < 80; });
      if (!hit) break;
      x += i % 4 === 3 ? -600 : 200;
      if (i % 4 === 3) y += 100;
    }
    return { x: x, y: y };
  }

  function link(a, b) {
    var old = doc.edges.filter(function (e) { return (e.a === a && e.b === b) || (e.a === b && e.b === a); })[0];
    if (old) { sel = { type: "edge", id: old.id }; refresh(); redraw(); return; }
    remember();
    var e = { id: doc.next++, a: a, b: b, label: "" };
    doc.edges.push(e);
    sel = { type: "edge", id: e.id };
    changed();
    edit(null, e);
  }

  function removeSel() {
    if (!sel) return;
    if (sel.type === "edge") {
      remember();
      doc.edges = doc.edges.filter(function (e) { return e.id !== sel.id; });
    } else {
      var n = node(sel.id);
      if (!n || isRoot(n)) return;
      remember();
      var gone = {};
      (function mark(id) { gone[id] = true; if (state.mode === "mind") kids(id).forEach(function (k) { mark(k.id); }); })(n.id);
      doc.nodes = doc.nodes.filter(function (m) { return !gone[m.id]; });
      doc.edges = doc.edges.filter(function (e) { return !gone[e.a] && !gone[e.b]; });
      relayout();
    }
    sel = null;
    changed();
  }

  // ---------- scrittura nei riquadri ----------
  var editing = null; // { node } oppure { edge }; "then" è la freccia da nominare dopo il concetto

  function edit(n, e) {
    closeEdit(true);
    editing = n ? { node: n.id, then: e && e.id } : { edge: e.id };
    editBox.value = n ? n.text : e.label;
    editBox.placeholder = n ? t(isRoot(n) ? "cm.topic" : "cm.idea") : t("cm.verb");
    editBox.hidden = false;
    // se quello che si sta per scrivere è fuori dalla lavagna, la vista si ricentra
    var at = n ? toScreen(n.x, n.y) : toScreen(middle(e).x, middle(e).y), area = size();
    if (at.x < 60 || at.y < 30 || at.x > area.w - 60 || at.y > area.h - 30) center();
    placeEdit();
    redraw();
    editBox.focus();
    editBox.select();
  }
  function placeEdit() {
    if (!editing) return;
    var x, y, w, h, fs, radius;
    if (editing.node) {
      var n = node(editing.node), b = box(n);
      x = n.x; y = n.y; w = b.w; h = b.h; fs = b.fs; radius = state.mode === "mind" ? Math.min(b.h / 2, 24) : 8;
    } else {
      var m = middle(edge(editing.edge));
      x = m.x; y = m.y; w = 180; h = 36; fs = 19; radius = 8;
    }
    var k = scale(), p = toScreen(x, y);
    editBox.style.fontSize = Math.max(13, fs * k) + "px";
    editBox.style.width = Math.max(120, w * k) + "px";
    editBox.style.borderRadius = radius * k + "px";
    // alto come il riquadro sotto, con il testo al centro
    editBox.style.padding = "0 6px";
    editBox.style.height = "0px";
    var text = editBox.scrollHeight, height = Math.max(h * k, text + 4);
    editBox.style.height = height + "px";
    editBox.style.paddingTop = Math.max(0, (height - 4 - text) / 2) + "px";
    editBox.style.left = (p.x - editBox.offsetWidth / 2) + "px";
    editBox.style.top = (p.y - editBox.offsetHeight / 2) + "px";
  }
  function closeEdit(keep) {
    if (!editing) return;
    var now = editing, value = editBox.value.trim();
    editing = null;
    editBox.hidden = true;
    var item = now.node ? node(now.node) : edge(now.edge);
    if (item) {
      var prop = now.node ? "text" : "label";
      if (keep && value !== item[prop]) {
        remember();
        item[prop] = value;
        relayout();
      }
    }
    changed();
    // dopo il nuovo concetto collegato si scrive la parola sulla freccia
    if (keep && now.then && edge(now.then)) edit(null, edge(now.then));
  }
  editBox.addEventListener("keydown", function (e) {
    e.stopPropagation();
    if (e.isComposing) return;
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); closeEdit(true); }
    else if (e.key === "Escape") { e.preventDefault(); closeEdit(false); }
    else if (e.key === "Tab") {
      e.preventDefault();
      var n = editing && editing.node && node(editing.node);
      closeEdit(true);
      if (n && state.mode === "mind") addChild(n);
    }
  });
  editBox.addEventListener("input", placeEdit);
  editBox.addEventListener("blur", function () { closeEdit(true); });

  // ---------- disegno ----------
  function size() { return { w: canvas.clientWidth, h: canvas.clientHeight }; }
  function scale() { return view.z * (window.innerWidth / 1920); }
  function toScreen(x, y) { var s = size(), k = scale(); return { x: (x - view.x) * k + s.w / 2, y: (y - view.y) * k + s.h / 2 }; }
  function toWorld(px, py) { var s = size(), k = scale(); return { x: (px - s.w / 2) / k + view.x, y: (py - s.h / 2) / k + view.y }; }

  function bounds() {
    var r = { x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9 };
    doc.nodes.forEach(function (n) {
      var b = box(n);
      r.x1 = Math.min(r.x1, n.x - b.w / 2); r.x2 = Math.max(r.x2, n.x + b.w / 2);
      r.y1 = Math.min(r.y1, n.y - b.h / 2); r.y2 = Math.max(r.y2, n.y + b.h / 2);
    });
    return doc.nodes.length ? r : { x1: -100, y1: -100, x2: 100, y2: 100 };
  }
  function center() {
    var r = bounds(), s = size(), base = window.innerWidth / 1920;
    view.x = (r.x1 + r.x2) / 2;
    view.y = (r.y1 + r.y2) / 2;
    view.z = Math.min(1.2, (s.w - 80) / base / (r.x2 - r.x1), (s.h - (page.classList.contains("is-full") ? 240 : 100) * base) / base / (r.y2 - r.y1));
    view.z = Math.max(0.2, view.z);
    redraw();
    placeEdit();
  }

  // punto dove la linea verso (x, y) esce dal riquadro di n
  function border(n, x, y) {
    var b = box(n), dx = x - n.x, dy = y - n.y;
    if (!dx && !dy) return { x: n.x, y: n.y };
    var k = Math.min(b.w / 2 / Math.abs(dx || 1e-6), b.h / 2 / Math.abs(dy || 1e-6));
    return { x: n.x + dx * k, y: n.y + dy * k };
  }
  function ends(e) {
    var a = node(e.a), b = node(e.b);
    return [border(a, b.x, b.y), border(b, a.x, a.y)];
  }
  function middle(e) { var p = ends(e); return { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 }; }

  function handlePos(n) {
    var b = box(n), side = state.mode === "mind" && n.side < 0 ? -1 : 1;
    return { x: n.x + side * (b.w / 2 + 16), y: n.y };
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function branch(c, p, n) {
    var kind = doc.layout || "sides", pb = box(p), nb = box(n), horiz = true;
    if (kind === "down" || kind === "up" || kind === "timeline") horiz = false;
    if (kind === "cross") {
      var top = n;
      while (node(top.parent) && node(top.parent).parent) top = node(top.parent);
      horiz = kids(top.parent).indexOf(top) % 4 < 2;
    }
    c.strokeStyle = ST.line;
    c.lineWidth = p.parent ? 3 : 4;
    c.beginPath();
    if (kind === "list") {
      var x0 = p.x - pb.w / 2 + 22;
      c.moveTo(x0, p.y + pb.h / 2);
      c.lineTo(x0, n.y);
      c.lineTo(n.x - nb.w / 2, n.y);
    } else if (kind === "radial") {
      var a = border(p, n.x, n.y), b = border(n, p.x, p.y);
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
    } else if (horiz) {
      var side = n.x < p.x ? -1 : 1;
      var x1 = p.x + side * (p.parent ? pb.w / 2 : 0), x2 = n.x - side * nb.w / 2, mx = (x1 + x2) / 2;
      c.moveTo(x1, p.y);
      c.bezierCurveTo(mx, p.y, mx, n.y, x2, n.y);
    } else {
      var up = n.y < p.y ? -1 : 1;
      var x3 = kind === "timeline" && !p.parent ? p.x + pb.w / 2 : p.x;
      var y1 = kind === "timeline" && !p.parent ? p.y : p.y + up * pb.h / 2, y2 = n.y - up * nb.h / 2, my = (y1 + y2) / 2;
      c.moveTo(x3, y1);
      if (kind === "timeline" && !p.parent) c.quadraticCurveTo(n.x, y1, n.x, y2);
      else c.bezierCurveTo(x3, my, n.x, my, n.x, y2);
    }
    c.stroke();
  }

  // disegna la mappa (usata sia a video sia per l'immagine da scaricare); ui = selezione e maniglie
  function paint(c, ui) {
    c.lineCap = "round";
    c.lineJoin = "round";
    c.textAlign = "center";
    c.textBaseline = "middle";
    if (state.mode === "mind") {
      doc.nodes.forEach(function (n) {
        var p = n.parent && node(n.parent);
        if (!p) return;
        branch(c, p, n);
      });
    }
    doc.edges.forEach(function (e) {
      var p = ends(e), on = ui && sel && sel.type === "edge" && sel.id === e.id;
      var a = Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x);
      c.strokeStyle = c.fillStyle = ST.line;
      c.lineWidth = on ? 4 : 2;
      c.beginPath();
      c.moveTo(p[0].x, p[0].y);
      c.lineTo(p[1].x, p[1].y);
      c.stroke();
      c.beginPath();
      c.moveTo(p[1].x, p[1].y);
      c.lineTo(p[1].x - 14 * Math.cos(a - 0.45), p[1].y - 14 * Math.sin(a - 0.45));
      c.lineTo(p[1].x - 14 * Math.cos(a + 0.45), p[1].y - 14 * Math.sin(a + 0.45));
      c.closePath();
      c.fill();
      if (e.label || on) {
        var m = middle(e), text = e.label || "…";
        c.font = "italic 700 19px " + FONT;
        var w = c.measureText(text).width + 14;
        c.fillStyle = ST.bg;
        c.fillRect(m.x - w / 2, m.y - 13, w, 26);
        c.fillStyle = ST.line;
        c.fillText(text, m.x, m.y);
      }
    });
    doc.nodes.forEach(function (n) {
      var b = box(n), on = ui && sel && sel.type === "node" && sel.id === n.id;
      var x = n.x - b.w / 2, y = n.y - b.h / 2;
      roundRect(c, x, y, b.w, b.h, state.mode === "mind" ? Math.min(b.h / 2, 24) : 8);
      c.fillStyle = ST.bg;
      c.fill();
      c.strokeStyle = ST.line;
      c.lineWidth = isRoot(n) ? 4 : 2.5;
      c.stroke();
      if (on) {
        roundRect(c, x - 7, y - 7, b.w + 14, b.h + 14, 14);
        c.setLineDash([6, 6]);
        c.lineWidth = 2;
        c.stroke();
        c.setLineDash([]);
      }
      c.fillStyle = ST.line;
      c.globalAlpha = n.text ? 1 : 0.45;
      c.font = "700 " + b.fs + "px " + FONT;
      b.lines.forEach(function (line, i) { c.fillText(line, n.x, n.y + (i - (b.lines.length - 1) / 2) * b.fs * 1.2); });
      c.globalAlpha = 1;
    });
    // maniglia sul concetto scelto: + (mentale) o freccia da trascinare (concettuale)
    var s = ui && !editing && selNode();
    if (s) {
      var h = handlePos(s);
      c.beginPath();
      c.arc(h.x, h.y, 12, 0, Math.PI * 2);
      c.fillStyle = ST.line;
      c.fill();
      c.strokeStyle = ST.bg;
      c.lineWidth = 2.5;
      c.beginPath();
      if (state.mode === "mind") { c.moveTo(h.x - 6, h.y); c.lineTo(h.x + 6, h.y); c.moveTo(h.x, h.y - 6); c.lineTo(h.x, h.y + 6); }
      else { c.moveTo(h.x - 5, h.y); c.lineTo(h.x + 5, h.y); c.moveTo(h.x + 1, h.y - 4); c.lineTo(h.x + 5, h.y); c.lineTo(h.x + 1, h.y + 4); }
      c.stroke();
    }
    if (ui && drag && drag.kind === "link" && drag.moved) {
      var from = node(drag.id), start = border(from, drag.to.x, drag.to.y);
      c.strokeStyle = ST.line;
      c.lineWidth = 2;
      c.setLineDash([8, 6]);
      c.beginPath();
      c.moveTo(start.x, start.y);
      c.lineTo(drag.to.x, drag.to.y);
      c.stroke();
      c.setLineDash([]);
    }
  }

  var pending = false;
  function redraw() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () {
      pending = false;
      var s = size(), dpr = window.devicePixelRatio || 1, W = Math.round(s.w * dpr), H = Math.round(s.h * dpr);
      if (!W || !H) return;
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = ST.bg;
      g.fillRect(0, 0, W, H);
      var k = scale() * dpr;
      g.setTransform(k, 0, 0, k, W / 2 - view.x * k, H / 2 - view.y * k);
      paint(g, true);
    });
  }

  function changed() { refresh(); redraw(); save(); }

  // ---------- mouse, penna e dito ----------
  var drag = null;

  function hitNode(p) {
    for (var i = doc.nodes.length - 1; i >= 0; i--) {
      var n = doc.nodes[i], b = box(n);
      if (Math.abs(p.x - n.x) <= b.w / 2 && Math.abs(p.y - n.y) <= b.h / 2) return n;
    }
    return null;
  }
  function hitEdge(p) {
    var tol = 9 / scale();
    for (var i = doc.edges.length - 1; i >= 0; i--) {
      var e = doc.edges[i], q = ends(e), m = middle(e);
      if (Math.abs(p.x - m.x) < 40 && Math.abs(p.y - m.y) < 15) return e;
      var dx = q[1].x - q[0].x, dy = q[1].y - q[0].y, l = dx * dx + dy * dy;
      var k = l ? Math.max(0, Math.min(1, ((p.x - q[0].x) * dx + (p.y - q[0].y) * dy) / l)) : 0;
      if (Math.hypot(p.x - q[0].x - dx * k, p.y - q[0].y - dy * k) < tol) return e;
    }
    return null;
  }
  function point(ev) {
    var r = canvas.getBoundingClientRect();
    return toWorld(ev.clientX - r.left, ev.clientY - r.top);
  }

  canvas.addEventListener("pointerdown", function (ev) {
    if (!isFull()) return;
    if (ev.button > 1) return;
    // il mouse sulla lavagna non deve spostare il fuoco: il riquadro di testo appena aperto resta aperto
    ev.preventDefault();
    if (editing) closeEdit(true);
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    canvas.setPointerCapture(ev.pointerId);
    var p = point(ev), s = selNode();
    var base = { x: ev.clientX, y: ev.clientY, moved: false, at: p, to: p };
    if (s && Math.hypot(p.x - handlePos(s).x, p.y - handlePos(s).y) <= Math.max(14, 14 / scale())) {
      drag = Object.assign(base, { kind: state.mode === "mind" ? "plus" : "link", id: s.id, handle: true });
      return;
    }
    var n = ev.button === 0 && hitNode(p);
    if (n) {
      if (linking && state.mode === "concept") {
        if (s && s.id !== n.id) { setLinking(false); link(s.id, n.id); drag = null; return; }
        sel = { type: "node", id: n.id };
        drag = Object.assign(base, { kind: "link", id: n.id });
      } else {
        sel = { type: "node", id: n.id };
        // nella mappa mentale si sposta il concetto con tutti i suoi rami
        var ids = [n.id];
        if (state.mode === "mind") (function add(id) { kids(id).forEach(function (k) { ids.push(k.id); add(k.id); }); })(n.id);
        drag = Object.assign(base, { kind: "move", ids: ids, before: snapshot() });
      }
    } else {
      var e = ev.button === 0 && hitEdge(p);
      sel = e ? { type: "edge", id: e.id } : null;
      drag = Object.assign(base, { kind: "pan", vx: view.x, vy: view.y });
    }
    refresh();
    redraw();
  });

  canvas.addEventListener("pointermove", function (ev) {
    if (!isFull()) { canvas.style.cursor = "default"; return; }
    var p = point(ev);
    if (!drag) {
      var s = selNode();
      canvas.style.cursor = s && Math.hypot(p.x - handlePos(s).x, p.y - handlePos(s).y) <= 14 ? "pointer" : hitNode(p) ? "move" : hitEdge(p) ? "pointer" : "grab";
      return;
    }
    if (!drag.moved && Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) < 5) return;
    drag.moved = true;
    drag.to = p;
    if (drag.kind === "move") {
      var dx = p.x - drag.at.x, dy = p.y - drag.at.y;
      drag.at = p;
      drag.ids.forEach(function (id) { var n = node(id); n.x += dx; n.y += dy; });
      doc.manual = true;
    } else if (drag.kind === "pan") {
      var k = scale();
      view.x = drag.vx - (ev.clientX - drag.x) / k;
      view.y = drag.vy - (ev.clientY - drag.y) / k;
    }
    redraw();
  });

  function release(ev) {
    if (!drag) return;
    var d = drag;
    drag = null;
    if (ev.type === "pointercancel") { redraw(); return; }
    if (d.kind === "move" && d.moved) { remember(d.before); save(); refresh(); }
    else if (d.kind === "plus") addChild(node(d.id));
    else if (d.kind === "link") {
      var target = d.moved && hitNode(d.to);
      if (target && target.id !== d.id) { setLinking(false); link(d.id, target.id); }
      else if (d.moved && !target) { setLinking(false); addConcept(d.to.x, d.to.y, d.id); }
      else if (!d.moved && d.handle) { var spot = freeSpot(node(d.id).x, node(d.id).y + 140); addConcept(spot.x, spot.y, d.id); }
    }
    redraw();
  }
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);

  canvas.addEventListener("dblclick", function (ev) {
    if (!isFull()) return;
    var p = point(ev), n = hitNode(p);
    if (n) return edit(n);
    var e = hitEdge(p);
    if (e) return edit(null, e);
    if (state.mode === "concept") addConcept(p.x, p.y);
  });

  canvas.addEventListener("wheel", function (ev) {
    if (!isFull()) return;
    ev.preventDefault();
    var before = point(ev);
    view.z = Math.max(0.2, Math.min(3, view.z * Math.exp(-ev.deltaY * 0.0012)));
    var after = point(ev);
    view.x += before.x - after.x;
    view.y += before.y - after.y;
    redraw();
    placeEdit();
  }, { passive: false });

  // ---------- comandi ----------
  var buttons = Array.prototype.slice.call(page.querySelectorAll(".cm__pal"));

  function setLinking(v) { linking = v; refresh(); }

  function refresh() {
    var n = selNode(), mind = state.mode === "mind";
    buttons.forEach(function (b) {
      var act = b.getAttribute("data-act");
      if (b.hasAttribute("data-mode")) b.setAttribute("aria-checked", b.getAttribute("data-mode") === state.mode);
      if (act === "sibling") { b.hidden = !mind; b.disabled = !n || !n.parent; }
      if (act === "link") { b.hidden = mind; b.disabled = doc.nodes.length < 1; b.setAttribute("aria-pressed", linking); }
      if (act === "delete") b.disabled = !sel || !!(n && isRoot(n));
      if (act === "undo") b.disabled = !history[state.mode].length;
    });
    Array.prototype.forEach.call(exBox.children, function (b, i) { b.setAttribute("aria-checked", doc.ex === i); });
    help.textContent = !isFull() ? t("cm.helpView") : linking ? t("cm.helpLink") : t(mind ? "cm.helpMind" : doc.nodes.length ? "cm.helpConcept" : "cm.helpEmpty");
  }

  // ---------- vetrina degli esempi ----------
  var exBox = document.getElementById("cm-examples");

  function words() { return t("cm.words").split("|"); }

  // costruisce la mappa di un esempio nella lingua di adesso
  function build(mode, i) {
    var ex = EXAMPLES[mode][i], w = words(), d = { nodes: [], edges: [], next: 1, manual: false, made: true, ex: i };
    function add(k, x, y, parent, side) {
      var n = { id: d.next++, x: x, y: y, text: w[k] || "", parent: parent, side: side };
      d.nodes.push(n);
      return n;
    }
    if (mode === "concept") {
      ex.nodes.forEach(function (n) { add(n[0], n[1], n[2], 0, 0); });
      ex.edges.forEach(function (e) { d.edges.push({ id: d.next++, a: e[0] + 1, b: e[1] + 1, label: w[e[2]] || "" }); });
    } else {
      d.layout = ex.layout;
      var top = add(ex.tree[0], 0, 0, 0, 0);
      ex.tree.slice(1).forEach(function (part, j) {
        var c = add(part[0], 0, 0, top.id, j % 2 ? -1 : 1);
        part.slice(1).forEach(function (k) { add(k, 0, 0, c.id, c.side); });
      });
      var keep = doc;
      doc = d;
      layoutMind();
      doc = keep;
    }
    return d;
  }

  // disegnino sul pulsante: le stesse posizioni dell'esempio, in piccolo
  function thumb(mode, d) {
    var at = {}, xs = [], ys = [];
    d.nodes.forEach(function (n) { at[n.id] = n; xs.push(n.x); ys.push(n.y); });
    var x1 = Math.min.apply(null, xs), y1 = Math.min.apply(null, ys), w = Math.max.apply(null, xs) - x1, h = Math.max.apply(null, ys) - y1;
    function px(n) { return (w ? 3 + (n.x - x1) / w * 18 : 12).toFixed(1); }
    function py(n) { return (h ? 3 + (n.y - y1) / h * 18 : 12).toFixed(1); }
    var lines = (mode === "mind" ? d.nodes.filter(function (n) { return n.parent; }).map(function (n) { return [at[n.parent], n]; }) : d.edges.map(function (e) { return [at[e.a], at[e.b]]; }))
      .map(function (p) { return "M" + px(p[0]) + " " + py(p[0]) + "L" + px(p[1]) + " " + py(p[1]); }).join("");
    var dots = d.nodes.map(function (n) {
      return mode === "mind"
        ? '<circle cx="' + px(n) + '" cy="' + py(n) + '" r="' + (n.parent ? 1.3 : 2.6) + '" style="fill:currentColor;stroke:none"/>'
        : '<rect x="' + (px(n) - 1.8) + '" y="' + (py(n) - 1.3) + '" width="3.6" height="2.6" style="fill:currentColor;stroke:none"/>';
    }).join("");
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + lines + '" style="stroke-width:0.9"/>' + dots + "</svg>";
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
      b.innerHTML = thumb(mode, build(mode, i));
      b.addEventListener("click", function () {
        confirmLoss(function () {
          remember();
          doc = state.docs[mode] = build(mode, i);
          sel = null;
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
    sel = null;
    linking = false;
    // la prima volta si vede il primo esempio; se un esempio è intatto, segue la lingua
    if (!doc.made && !used()) doc = state.docs[mode] = build(mode, 0);
    else if (doc.ex >= 0) doc = state.docs[mode] = build(mode, doc.ex);
    relayout();
    showExamples();
    refresh();
    center();
    save();
  }

  function download(blob, name) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  function exportPng() {
    var r = bounds(), pad = 60, k = 2;
    var w = r.x2 - r.x1 + pad * 2, h = r.y2 - r.y1 + pad * 2;
    k = Math.min(k, 8000 / w, 8000 / h);
    var c = document.createElement("canvas");
    c.width = Math.round(w * k);
    c.height = Math.round(h * k);
    var cg = c.getContext("2d");
    cg.fillStyle = ST.bg;
    cg.fillRect(0, 0, c.width, c.height);
    cg.setTransform(k, 0, 0, k, (pad - r.x1) * k, (pad - r.y1) * k);
    paint(cg, false);
    c.toBlob(function (blob) { download(blob, state.mode === "mind" ? "mind-map.png" : "concept-map.png"); });
  }

  // i concetti si cambiano solo in Modifica: dalla vista piccola il pulsante prima ci entra
  function inEdit(run) { if (isFull()) run(); else setFull(true, run); }

  var ACTIONS = {
    add: function () {
      if (state.mode === "mind") return addChild(selNode() || root());
      var spot = freeSpot(view.x, view.y);
      addConcept(spot.x, spot.y);
    },
    sibling: function () { var n = selNode(); if (n && n.parent) addChild(node(n.parent)); },
    link: function () { setLinking(!linking); redraw(); },
    "delete": removeSel,
    tidy: function () {
      if (!doc.nodes.length) return;
      remember();
      if (state.mode === "mind") layoutMind(); else layoutConcept();
      changed();
      center();
    },
    center: center,
    undo: function () { travel(history, future); },
    save: function () {
      download(new Blob([JSON.stringify({ app: "tfs-cm", v: 1, mode: state.mode, doc: doc })], { type: "application/json" }), state.mode === "mind" ? "mind-map.json" : "concept-map.json");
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
      if (act === "add" || act === "link") inEdit(ACTIONS[act]);
      else ACTIONS[act]();
    });
  });

  // sotto ogni fila si legge il nome del pulsante sotto il mouse (altrimenti quello scelto)
  var rows = Array.prototype.slice.call(page.querySelectorAll(".cm__opts .cm__pals"));
  function nameRow(row, over) {
    var b = over || row.querySelector('[aria-checked="true"]');
    row.nextElementSibling.textContent = b ? t(b.getAttribute("data-i18n-label")) : "";
  }
  function nameRows() {
    rows.forEach(function (row) { nameRow(row); });
    Array.prototype.forEach.call(page.querySelectorAll(".cm__bar .cm__pal"), function (b) { b.title = t(b.getAttribute("data-i18n-label")); });
  }
  rows.forEach(function (row) {
    row.addEventListener("mouseover", function (e) { nameRow(row, e.target.closest("button")); });
    row.addEventListener("mouseleave", function () { nameRow(row); });
    row.addEventListener("focusin", function (e) { nameRow(row, e.target.closest("button")); });
    row.addEventListener("click", function () { window.setTimeout(function () { nameRow(row); }, 0); });
  });

  // nuova mappa: se c'è già qualcosa si chiede prima
  function fresh() {
    remember();
    doc = state.docs[state.mode] = emptyDoc(state.mode);
    doc.made = true;
    sel = null;
    changed();
    center();
  }
  function used() { return doc.nodes.some(function (n) { return n.text; }) || doc.nodes.length > 1; }
  var onYes = null;
  function confirmLoss(run) {
    if (doc.ex >= 0 || !used()) return run(); // un esempio intatto si può sempre riprendere
    onYes = run;
    ask.hidden = false;
    document.getElementById("cm-no").focus();
  }
  document.getElementById("cm-new").addEventListener("click", function () { closeEdit(true); confirmLoss(fresh); });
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
        sel = null;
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
    sel = null;
    linking = false;
    refresh();
    center();
  }
  function setFull(v, then) {
    if (swapping || v === page.classList.contains("is-full")) return;
    closeEdit(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { applyFull(v); if (then) then(); return; }
    swapping = true;
    page.classList.add("is-swapping", "is-out");
    window.setTimeout(function () {
      applyFull(v);
      page.classList.remove("is-out");
      window.setTimeout(function () { page.classList.remove("is-swapping"); swapping = false; if (then) then(); }, 500);
    }, 500);
  }
  document.getElementById("cm-full").addEventListener("click", function () { setFull(true); });

  document.addEventListener("keydown", function (e) {
    if (!page.classList.contains("is-entered") || editing) return;
    if (!ask.hidden) { if (e.key === "Escape") ask.hidden = true; return; }
    if (!isFull()) return;
    if (e.target.closest && e.target.closest(".lang, .music, .wall, input, textarea")) return;
    var onButton = e.target.closest && e.target.closest("button, a");
    var mod = e.ctrlKey || e.metaKey, n = selNode(), mind = state.mode === "mind";
    if (mod && e.key.toLowerCase() === "z") { e.preventDefault(); travel(e.shiftKey ? future : history, e.shiftKey ? history : future); }
    else if (mod && e.key.toLowerCase() === "y") { e.preventDefault(); travel(future, history); }
    else if (e.key === "Escape") { if (linking || sel) { linking = false; sel = null; refresh(); redraw(); } else setFull(false); }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); removeSel(); }
    else if (e.key === "Tab" && n && mind && !onButton) { e.preventDefault(); addChild(n); }
    else if (e.key === "Enter" && n && !onButton) { e.preventDefault(); if (mind && n.parent) addChild(node(n.parent)); else edit(n); }
    else if (e.key === "F2" && n) edit(n);
  });

  document.addEventListener("cm:enter", function (e) {
    setMode(e.detail);
  });
  document.addEventListener("tfs:lang", function () { window.setTimeout(function () {
    if (page.classList.contains("is-entered")) setMode(state.mode);
    nameRows();
  }, 0); });
  window.addEventListener("resize", function () { if (page.classList.contains("is-entered")) center(); });

  load();
  doc = state.docs[state.mode];
  refresh();
  window.setTimeout(nameRows, 300);
  if (document.fonts && document.fonts.load) document.fonts.load("700 21px " + FONT).then(function () { relayout(); redraw(); });
  page.addEventListener("transitionend", function (e) { if (e.propertyName === "opacity" && e.target.id === "cm-stage") redraw(); });
  document.addEventListener("cm:enter", function () { window.setTimeout(nameRows, 0); });
})();
