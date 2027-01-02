/* La casella in cui si scrive dentro nuvolette, linee e nomi degli insiemi. */

(function () {
  "use strict";
  var E = window.TFS_CM;
  if (!E) return; // sul telefono il banco non c'è

  var D = window.TFS_CM_DRAW;
  var editBox = document.getElementById("cm-edit");

  // ---------- scrittura ----------
  function edit(what) {
    closeEdit(true);
    E.editing = what;
    var item = what.node ? E.node(what.node) : what.edge ? E.edge(what.edge) : E.group(what.group);
    editBox.value = what.node ? item.text : what.edge ? item.label : item.name;
    editBox.placeholder = what.node ? E.t(item.main ? "cm.topic" : "cm.idea") : E.t(what.edge ? "cm.verb" : "cm.groupName");
    editBox.maxLength = what.node ? 500 : what.edge ? 120 : 60;
    editBox.hidden = false;
    // se quello che si sta per scrivere è fuori dalla lavagna, la vista si sposta lì
    var at = anchor(), p = E.toScreen(at.x, at.y), area = E.size();
    E.view.x += (p.x - Math.max(60, Math.min(area.w - 60, p.x))) / E.scale();
    E.view.y += (p.y - Math.max(30, Math.min(area.h - 50, p.y))) / E.scale();
    editStyle();
    placeEdit();
    E.redraw();
    editBox.focus({ preventScroll: true });
    editBox.select();
    E.paintGuide(); // mentre si scrive nella nuvoletta le domande si tolgono
  }
  E.edit = edit;
  function anchor() {
    var sc = E.scene();
    if (E.editing.node) { var n = sc.targets[E.editing.node]; return { x: n.x, y: n.y + (n.b ? n.b.dy : 0) }; }
    if (E.editing.edge) {
      var geo = D.edgeGeo(sc, E.edge(E.editing.edge));
      return geo ? D.at(geo.pts, D.length(geo.pts) / 2) : { x: E.view.x, y: E.view.y };
    }
    var f = sc.frames.filter(function (q) { return q.id === E.editing.group; })[0];
    if (f) { var pl = D.namePlace(f); return { x: pl.x + (pl.align === "left" ? 80 : pl.align === "right" ? -80 : 0), y: pl.y }; }
    var c = sc.closed.filter(function (q) { return q.id === E.editing.group; })[0];
    return c || { x: E.view.x, y: E.view.y };
  }
  function editStyle() {
    var n = E.editing.node && E.node(E.editing.node);
    var CF = window.TFS_CM_FONTS;
    // il riquadro scrive con il carattere della nuvoletta (linee e insiemi restano in EB Garamond)
    editBox.style.fontFamily = CF.css(n ? n.f : CF.DEFAULT);
    editBox.style.fontWeight = n ? (CF.bold(n.f, n.b) ? "700" : "400") : "700";
    editBox.style.fontStyle = n ? (CF.italic(n.f, n.i) ? "italic" : "normal") : E.editing.edge ? "italic" : "normal";
  }
  E.editStyle = editStyle;
  function placeEdit() {
    if (!E.editing) return;
    var k = E.scale(), at = anchor(), p = E.toScreen(at.x, at.y), w = 200, h = 36, fs = 20;
    if (E.editing.node) {
      var n = E.node(E.editing.node), b = D.box(n, E.placeholder(n));
      fs = b.fs; w = Math.max(n.auto ? 240 : b.w * b.fx, 90); h = b.lines.length * b.lh;
    }
    editBox.style.fontSize = Math.max(13, fs * k) + "px";
    editBox.style.width = Math.max(120, w * k) + "px";
    editBox.style.height = "0px";
    editBox.style.height = Math.max(h * k + 4, editBox.scrollHeight + 4) + "px";
    editBox.style.left = (p.x - editBox.offsetWidth / 2) + "px";
    editBox.style.top = (p.y - editBox.offsetHeight / 2) + "px";
  }
  E.placeEdit = placeEdit;
  function closeEdit(keep) {
    if (!E.editing) return;
    var now = E.editing, value = editBox.value.trim();
    E.editing = null;
    editBox.hidden = true;
    var item = now.node ? E.node(now.node) : now.edge ? E.edge(now.edge) : E.group(now.group);
    if (item) {
      var prop = now.node ? "text" : now.edge ? "label" : "name";
      if (keep && value !== item[prop]) {
        E.remember();
        item[prop] = value;
      }
    }
    E.changed();
  }
  E.closeEdit = closeEdit;
  editBox.addEventListener("keydown", function (e) {
    e.stopPropagation();
    if (e.isComposing) return;
    var mod = e.ctrlKey || e.metaKey, key = e.key.toLowerCase();
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); closeEdit(true); }
    else if (e.key === "Escape") { e.preventDefault(); closeEdit(false); }
    else if (mod && (key === "b" || key === "i") && E.editing.node) { e.preventDefault(); E.setText(key, !E.node(E.editing.node)[key]); }
    else if (mod && key === "h") { e.preventDefault(); if (E.editing.node) E.setPlain(); }
    else if (e.key === "Tab") {
      e.preventDefault();
      var n = E.editing && E.editing.node && E.node(E.editing.node);
      closeEdit(true);
      if (n) E.addChild(n);
    }
  });
  editBox.addEventListener("input", placeEdit);
  function aboveKeyboard() {
    var view = window.visualViewport;
    if (!E.editing || !window.TFS_DEVICE.isTablet || !view) return;
    var over = editBox.getBoundingClientRect().bottom + 10 - (view.offsetTop + view.height);
    if (over <= 0) return;
    E.view.y += over / E.scale();
    placeEdit();
    E.redraw();
  }
  if (window.visualViewport) window.visualViewport.addEventListener("resize", aboveKeyboard);
  editBox.addEventListener("blur", function () { closeEdit(true); });
})();
