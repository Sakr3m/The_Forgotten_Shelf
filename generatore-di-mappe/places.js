/* Generatore di mappe: le schede dei luoghi. Doppio clic su un luogo (o il pulsante nella colonna di chi è scelto):
   nome, appunti, la mappa concettuale, e l'ingresso nella sua regione o nella sua pianta. */

(function () {
  "use strict";
  if (window.TFS_DEVICE.isMobile && !window.TFS_DEVICE.isPhone) return; // PC e versione verticale (phone.js)

  var M = window.TFS_MAP, E = window.TFS_MAP_ED, S = window.TFS_MAP_SEL;
  var frame = document.getElementById("mg-frame"), canvas = E.canvas;
  M.PLACES = ["city", "village", "castle", "tower", "belltower", "port", "temple", "lighthouse", "ruins", "cave", "mine", "camp", "stones", "mill", "tumulus", "obelisk", "colossus", "sacredtree", "dragon", "crater", "waterfall", "oasis", "portal", "cemetery", "battlefield", "monastery", "fort", "marker"];
  function isPlace(o) { return o && typeof o.t === "string" && M.PLACES.indexOf(o.t) >= 0; }

  function el(tag, cls, parent) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (parent) parent.appendChild(n);
    return n;
  }
  function button(parent, key, paths, fn) {
    var b = el("button", "mg__pal", parent);
    b.type = "button";
    b.setAttribute("data-i18n-label", key);
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + paths + '</svg><span class="mg__lbl" aria-hidden="true"></span>';
    b.addEventListener("click", function (e) { e.stopPropagation(); fn(); });
    return b;
  }
  function labels(box) {
    Array.prototype.forEach.call(box.querySelectorAll(".mg__pal"), function (b) { b.querySelector(".mg__lbl").textContent = E.text(b.getAttribute("data-i18n-label")).replace(/ (\d+ × \d+)$/, "\n$1"); });
  }

  // ---------- la scheda ----------
  var card = el("div", "mg__card", frame);
  card.hidden = true;
  var name = el("input", "mg__name", card);
  name.id = "mg-placename";
  name.type = "text";
  name.maxLength = 40;
  var note = el("textarea", "mg__notes", card);
  note.id = "mg-placenote";
  note.maxLength = 600;
  note.rows = 5;
  var row = el("div", "mg__cardrow", card);
  var place = null, was = "";

  var toRegion = button(row, "mg.toRegion", '<circle cx="10" cy="10" r="6"/><path d="M15 15l6 6M10 7v6M7 10h6"/>', function () {
    var p = place;
    close(true);
    E.enter(p);
  });
  button(row, "mg.toTown", '<path d="M3 21V10l5-4 5 4v11zM13 21V6l4-3 4 3v15zM7 21v-4h2v4"/>', function () {
    var p = place;
    close(true);
    showTown(p);
  });
  button(row, "mg.toConcept", '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M9 11l6-4M9 13l6 4"/>', function () {
    var p = place;
    close(true);
    toConcept(p);
  });
  button(row, "mg.cardOk", '<path d="M4 13l5 5L20 7"/>', function () { close(true); });

  function open(s) {
    place = s;
    name.value = s.name || "";
    note.value = s.note || "";
    was = name.value + "\n" + note.value;
    name.placeholder = E.text("mg.placeName");
    note.placeholder = E.text("mg.placeNote");
    toRegion.hidden = !!E.world().level; // dentro una regione non se ne apre un'altra
    labels(card);
    card.hidden = false;
    name.focus();
  }
  function close(keep) {
    if (card.hidden) return;
    card.hidden = true;
    var s = place;
    place = null;
    if (!keep || was === name.value + "\n" + note.value || E.world().stamps.indexOf(s) < 0) return;
    E.snapshot();
    if (name.value.trim()) s.name = name.value.trim(); else delete s.name;
    if (note.value.trim()) s.note = note.value.trim(); else delete s.note;
    E.redraw();
    E.save();
  }
  card.addEventListener("keydown", function (e) {
    e.stopPropagation();
    if (e.key === "Escape") close(false);
    if (e.key === "Enter" && e.target === name) close(true);
  });
  card.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
  document.addEventListener("pointerdown", function (e) { if (!card.hidden && !card.contains(e.target)) close(true); });

  function find(p) {
    var list = E.world().stamps.filter(function (s) { return isPlace(s) && Math.hypot(s.x - p.x, s.y - 10 * s.s - p.y) < 24 * s.s; });
    return list[list.length - 1];
  }
  canvas.addEventListener("dblclick", function (e) {
    var tool = E.opts().tool;
    if (!E.editing() || (tool !== "select" && tool !== "move") || !M.can(E.world(), "stamps")) return;
    var s = find(E.point(e));
    if (s) open(s);
  });
  // nella scheda di Seleziona: il pulsante del luogo si accende quando si è scelto un luogo solo
  var panel = document.getElementById("mg-xform");
  var cardBtn = button(panel, "mg.card", '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>', function () {
    var list = S.list();
    if (list.length === 1 && isPlace(list[0])) open(list[0]);
  });
  cardBtn.id = "mg-cardbtn";
  cardBtn.disabled = true;
  panel.insertBefore(cardBtn, panel.querySelector('[data-do="delete"]')); // Cancella resta per ultimo
  document.addEventListener("mg:picked", function () {
    var list = S.list();
    cardBtn.disabled = !(list.length === 1 && isPlace(list[0]));
    labels(panel);
  });

  // ---------- verso la mappa concettuale ----------
  function toConcept(s) {
    var title = s.name || E.text("mg." + s.t);
    var text = title + (s.note ? "\n" + s.note : "");
    try {
      var state = JSON.parse(localStorage.getItem("tfs.cm")) || { docs: {} };
      var doc = state.docs.concept;
      if (!doc || !Array.isArray(doc.nodes) || doc.v !== 2 || doc.ex >= 0) doc = { v: 2, nodes: [], edges: [], groups: [], next: 1 };
      var next = doc.nodes.concat(doc.edges || [], doc.groups || []).reduce(function (m, n) { return Math.max(m, n.id || 0); }, 0) + 1;
      var same = doc.nodes.filter(function (n) { return n.text === text || n.text === title; })[0];
      if (same) same.text = text;
      else {
        var k = doc.nodes.length, a = k * 2.4, d = 120 + k * 22;
        doc.nodes.push({ id: next++, x: Math.round(Math.cos(a) * d * 1.6), y: Math.round(Math.sin(a) * d), w: 100, h: 0, shape: "rect", text: text, b: true, i: false, s: 21, auto: true, main: false, g: 0 });
      }
      doc.next = next;
      doc.made = true;
      state.docs.concept = doc;
      state.mode = "concept";
      localStorage.setItem("tfs.cm", JSON.stringify(state));
    } catch (e) { M.say("mg.conceptFail"); return; }
    E.flush();
    window.setTimeout(function () { window.location.href = "../schemi/#concettuale"; }, 150);
  }

  // ---------- la pianta ----------
  var town = el("div", "mg__town", frame);
  town.hidden = true;
  var sheet = el("canvas", "mg__townsheet", town);
  var bar = el("div", "mg__townbar", town);
  var shownPlace = null;
  button(bar, "mg.townBack", '<path d="M19 12H5M11 6l-6 6 6 6"/>', function () { town.hidden = true; });
  button(bar, "mg.townSave", '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>', function () {
    var out = el("canvas");
    out.width = 3000;
    out.height = 2000;
    var g = out.getContext("2d");
    g.scale(2, 2);
    M.drawTown(g, E.world(), shownPlace);
    out.toBlob(function (blob) {
      if (!blob) return;
      var a = el("a");
      a.href = URL.createObjectURL(blob);
      a.download = "the-forgotten-shelf-town-3000x2000.png";
      a.click();
      window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
    }, "image/png");
  });
  function showTown(s) {
    shownPlace = s;
    sheet.width = 1500;
    sheet.height = 1000;
    M.drawTown(sheet.getContext("2d"), E.world(), s);
    labels(bar);
    town.hidden = false;
  }
  town.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
  town.addEventListener("wheel", function (e) { e.preventDefault(); e.stopPropagation(); }, { passive: false });

  // ---------- il sentiero: dove si è, e come tornare ----------
  var trail = el("div", "mg__trail", frame);
  trail.hidden = true;
  var back = el("button", "mg__trailback", trail);
  back.type = "button";
  back.addEventListener("click", function () { close(true); town.hidden = true; E.back(); });
  back.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
  function crumbs() {
    var w = E.world();
    trail.hidden = !(w && E.depth());
    if (!trail.hidden) back.textContent = "‹ " + E.text("mg.mainMap") + (w.deco && w.deco.name ? "  ·  " + w.deco.name : "");
  }
  document.addEventListener("mg:map", function () { close(false); town.hidden = true; crumbs(); });
  document.addEventListener("tfs:lang", function () { window.setTimeout(function () { crumbs(); labels(card); labels(bar); }, 0); });
})();
