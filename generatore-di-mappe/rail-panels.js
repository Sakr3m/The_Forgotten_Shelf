/* Banco di lavoro: le scelte dello strumento in mano stanno nella colonna opposta, dove non ci sono altri pallini.
   Ogni pannello è fatto di livelli (.mg__level, con data-for che dice per quali strumenti); qui si decide quali mostrare. */

(function () {
  "use strict";
  if (window.TFS_DEVICE.isMobile) return;

  var M = window.TFS_MAP, E = window.TFS_MAP_ED, page = document.querySelector(".mg");
  var panel = document.getElementById("mg-panel");
  var levels = Array.prototype.slice.call(panel.querySelectorAll(".mg__level"));
  var GROUNDS = ["meadow", "woodland", "snow", "sand", "beach", "arid", "tundra", "savanna", "steppe", "volcanic", "corrupt"];
  var THREE = [[35, 55], [65, 0], [35, -55]]; // l'arco dei ventagli da tre: il primo, il più semplice, in basso
  var SHAPE_ICONS = {
    land: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9l5-5 8 2 3 7-6 7-8-2zM12 9v6M9 12h6"/></svg>',
    sea: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9c3-3 4-3 6 0s3 3 6 0 3-3 6 0M3 15c3-3 4-3 6 0s3 3 6 0 3-3 6 0"/></svg>'
  };
  var OPENERS = { "mg-build": "built", "mg-nature": "nature", "mg-paint": "paint", "mg-shape": "shape", "mg-decor": "decor", "mg-links": "links", "mg-time": "time", "mg-layers": "layers" };
  var section = "", shown = "", tool = "", fading = 0;

  function sectionOf(t) {
    if (GROUNDS.indexOf(t) >= 0 || t.indexOf("w_") === 0) return "paint"; // terra e mare nello stesso pannello, terra sopra
    if (t === "land" || t === "sea") return "shape";
    if (t === "river" || t === "road" || t === "bridge") return "links";
    if (M.STAMPS.indexOf(t) >= 0) return M.NATURAL[t] ? "nature" : "built";
    return t === "realm" || t === "erase" ? t : "";
  }

  function swap() {
    shown = section;
    var any = false;
    levels.forEach(function (l) {
      var on = l.getAttribute("data-for").split(" ").indexOf(shown) >= 0;
      l.classList.toggle("is-shown", on);
      any = any || on;
    });
    page.classList.toggle("has-panel", any);
  }
  // cambiando pannello quello vecchio svanisce (0,25 s) e il nuovo compare (0,25 s)
  var MENUS = ["decor", "time", "layers"]; // sezioni che non cambiano lo strumento in mano
  var rail = document.getElementById("mg-rail");
  // con Ornamenti, Stagione o Livelli aperti lo strumento di prima è spento davvero: sulla mappa si sposta soltanto
  var canvas = E.canvas;
  function muteTool(v) {
    var t = E.opts().tool;
    rail.classList.toggle("has-menu", v);
    M.toolOff = v;
    canvas.setAttribute("data-tool", v ? "move" : GROUNDS.indexOf(t) >= 0 || t.indexOf("w_") === 0 ? "land" : t);
    if (v && window.TFS_MAP_SEL && window.TFS_MAP_SEL.count()) window.TFS_MAP_SEL.clear();
  }
  function show() {
    muteTool(MENUS.indexOf(section) >= 0);
    Object.keys(OPENERS).forEach(function (id) {
      document.getElementById(id).setAttribute("aria-expanded", OPENERS[id] === section ? "true" : "false");
    });
    if (E.world()) M.docked.forEach(function (paint) { paint(); });
    window.clearTimeout(fading);
    if (section === shown) { panel.classList.remove("is-fading"); return; }
    if (!shown) { // non c'era niente: basta far comparire
      panel.classList.add("is-fading");
      swap();
      void panel.offsetWidth;
      panel.classList.remove("is-fading");
      return;
    }
    panel.classList.add("is-fading");
    fading = window.setTimeout(function () { swap(); panel.classList.remove("is-fading"); }, 250);
  }

  M.railSync = function (opts) {
    if (opts.tool !== tool) {
      tool = opts.tool;
      section = sectionOf(tool);
    }
    show();
  };

  function takeLine(t) {
    E.opts().tool = t;
    E.refresh();
    E.save();
  }

  // il clic sulla colonna degli strumenti apre il pannello di quel pulsante (anche se lo strumento era già in mano)
  document.getElementById("mg-rail").addEventListener("click", function (e) {
    var b = e.target.closest(".mg__set > button, .mg__group > button");
    if (!b) return;
    var own = OPENERS[b.id];
    if (own === "links") {
      takeLine(E.opts().lastLink); // si riprende l'ultima usata: fiume, strada o ponte
      section = own;
    } else if (own === "built" || own === "nature") {
      M.pickElem(own); // si riprende l'ultimo elemento usato
      section = own;
    } else if (own === "paint") {
      // si riprende l'ultimo colore usato (di terra o di mare) e si è subito pronti a dipingere
      pickPaint(E.opts().lastPaint);
      section = own;
    } else if (own === "shape") {
      takeLine(E.opts().lastShape);
      section = own;
    } else if (own) section = own;
    else section = sectionOf(b.getAttribute("data-value") || "");
    show();
  });
  ["mg-edit", "mg-done"].forEach(function (id) {
    document.getElementById(id).addEventListener("click", function () { section = ""; muteTool(false); });
  });

  // ---------- il bioma: un pallino che apre a ventaglio le colorazioni (terra nuova, terra dipinta, acqua dipinta) ----------
  // dove si fermano i petali (px a 1920), dall'alto in basso; x cresce verso la mappa. Come in Racconti brevi e Libri il primo
  // giro sta a 65 px dal centro (15 di nero); con più petali si allarga quanto basta perché non si tocchino
  var SPOTS = { 5: [[-15, 65], [40, 50], [65, 0], [40, -50], [-15, -65]], 6: [[-25, 70], [30, 70], [70, 30], [70, -30], [30, -70], [-25, -70]], // dal basso in su
    10: [[45, -115], [-45, -45], [95, -85], [5, -65], [120, -30], [120, 30], [55, -30], [95, 85], [55, 30], [45, 115]] };
  // Dipingi terra e mare, e il bioma di Aggiungi terra e mare: i biomi non stanno a ventaglio ma liberi, due per fila nelle colonne dei pallini (15 px di nero tra le
  // file, 50 tra i due). La terra si apre verso il basso, l'acqua verso l'alto; i più comuni vicino al pallino che li apre.
  // Posti nell'ordine dei pulsanti in index.html (x cresce verso la mappa, come nei ventagli)
  var LANDS = [[0, 105], [-100, 105], [0, 170], [-100, 170], [0, 235], [-100, 235], [0, 300], [-100, 300], [0, 365], [-100, 365], [0, 430]];
  var SEAS = [[0, -70], [-100, -70], [0, -135], [-100, -135], [0, -200], [-100, -200]];
  // in "Aggiungi terra" il nome sta sotto la grandezza, seconda fila: la tabella parte più giù (95 px) per lasciarlo libero
  var ADDED = LANDS.map(function (p) { return [p[0], p[1] + 95]; });
  var SHEET = { "mg-biome-ground": LANDS, "mg-biome-water": SEAS, "mg-biome": ADDED, "mg-biome-sea": SEAS };
  // la fascia di colonna che i pallini liberi occupano: lì sotto non deve trasparire niente
  function band(head) {
    var at = SHEET[head.id];
    if (!at) return null;
    var r = head.getBoundingClientRect(), v = r.width / 50, ys = at.map(function (p) { return p[1]; });
    // verso l'alto si svuota tutta la metà di sopra (pallino della terra e nome compresi)
    var up = Math.min.apply(null, ys) < 0;
    return [r.top + (up ? -350 : Math.min.apply(null, ys)) * v, r.bottom + Math.max.apply(null, ys) * v];
  }
  function opens(wrap, head, petals) {
    function fan(v) {
      if (v) {
        document.dispatchEvent(new CustomEvent("mg:fan", { detail: wrap }));
      }
      wrap.classList.toggle("is-open", v);
      head.setAttribute("aria-expanded", v ? "true" : "false");
      if (SHEET[head.id]) panel.classList.toggle("has-sheet", v);
      // il resto della colonna si scurisce finché il ventaglio è aperto (js/fan-veil.js)
      if (v) window.TFS_VEIL.open(head, { keep: [wrap], clear: band(head), close: function () { fan(false); } });
      else window.TFS_VEIL.close(head);
    }
    // si apre un altro ventaglio: questo comincia subito a chiudersi, con la sua animazione
    document.addEventListener("mg:fan", function (e) {
      if (e.detail === wrap || !wrap.classList.contains("is-open")) return;
      fan(false);
    });
    head.addEventListener("click", function (e) { e.stopPropagation(); if (head.getAttribute("aria-disabled") === "true") return; fan(!wrap.classList.contains("is-open")); });
    petals.forEach(function (b) { b.addEventListener("click", function () { if (!b.hasAttribute("data-more")) fan(false); }); });
  }
  function makeFan(id, level, petals, before, chosen, iconOf, title) {
    title = title || "mg.biome";
    var wrap = document.createElement("div");
    wrap.className = "mg__bwrap";
    var head = wrap.appendChild(document.createElement("button"));
    head.type = "button";
    head.className = "mg__pal";
    head.id = id;
    head.setAttribute("data-i18n-label", title);
    head.setAttribute("aria-expanded", "false");
    level.insertBefore(wrap, before);
    petals.forEach(function (b, i) {
      var at = (SHEET[id] || SPOTS[petals.length])[i];
      b.classList.add("mg__petal");
      b.style.setProperty("--x", at[0]);
      b.style.setProperty("--y", at[1]);
      wrap.appendChild(b);
    });
    // pallini liberi: il fumetto Info sta sul singolo pallino, dalla parte opposta a quella in cui si aprono (js/info.js)
    if (SHEET[id]) wrap.setAttribute("data-sheet", SHEET[id][0][1] < 0 ? "up" : "down");

    opens(wrap, head, petals);

    // il pallino chiuso mostra la colorazione scelta
    var had = "";
    M.docked.push(function () {
      var key = chosen();
      var one = petals.filter(function (b) { return iconOf(b) === key; })[0] || petals[0];
      if (had !== iconOf(one)) {
        had = iconOf(one);
        head.innerHTML = one.firstElementChild.outerHTML + '<span class="mg__lbl" aria-hidden="true"></span>';
      }
      head.querySelector(".mg__lbl").textContent = window.TFS_T(title);
    });
  }
  function all(root, sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }
  function kind(b) { return b.getAttribute("data-kind"); }
  function value(b) { return b.getAttribute("data-value"); }

  var land = document.getElementById("mg-v-land");
  // sta nella colonna verso la mappa, così il ventaglio non copre gli altri pallini
  var sea = document.getElementById("mg-v-sea");
  // "Aggiungi terra" e "Aggiungi mare": un pallino che prende lo strumento e apre le sue coste, poi il bioma e la grandezza
  var shapes = ["land", "sea"].map(function (t) {
    var level = t === "land" ? land : sea, icon = document.createElement("template");
    icon.innerHTML = SHAPE_ICONS[t];
    var petals = all(level, '[data-set="' + t + '"]');
    var wrap = level.appendChild(document.createElement("div")), head = wrap.appendChild(document.createElement("button"));
    wrap.className = "mg__bwrap";
    head.type = "button";
    head.className = "mg__pal";
    head.id = "mg-add-" + t;
    head.setAttribute("data-i18n-label", "mg." + t);
    head.setAttribute("aria-expanded", "false");
    head.appendChild(icon.content);
    petals.forEach(function (b, i) {
      var at = THREE[i];
      b.classList.add("mg__petal");
      b.style.setProperty("--x", at[0]);
      b.style.setProperty("--y", at[1]);
      wrap.appendChild(b);
    });
    head.addEventListener("click", function () { takeLine(t); });
    opens(wrap, head, petals);
    return { tool: t, head: head };
  });
  // in ogni metà, in ordine: bioma, forma, grandezza
  makeFan("mg-biome", land, all(land, '[data-set="biome"]'), land.firstChild, function () { return E.opts().biome; }, kind);
  makeFan("mg-biome-sea", sea, all(sea, '[data-set="water"]'), sea.firstChild, function () { return E.opts().seaBiome; }, kind);
  var grounds = document.getElementById("mg-grounds"), waters = document.getElementById("mg-waters");
  makeFan("mg-biome-ground", grounds, all(grounds, "[data-value]"), null, function () { return E.opts().lastGround; }, value);
  makeFan("mg-biome-water", waters, all(waters, "[data-value]"), null, function () { return E.opts().lastWater; }, value);

  // le grandezze delle quattro metà: ognuna la sua; sceglierla prende in mano il suo strumento
  function pickPaint(half) {
    var o = E.opts(), last = o[half === "water" ? "lastWater" : "lastGround"];
    document.querySelector('#mg-panel [data-value="' + last + '"]').click();
  }
  var model = all(document.getElementById("mg-psizes"), "button");
  [["ground", grounds, function () { pickPaint("ground"); }], ["water", waters, function () { pickPaint("water"); }],
    ["land", land, function () { takeLine("land"); }], ["sea", sea, function () { takeLine("sea"); }]].forEach(function (q) {
    var group = q[0], wrap = q[1].appendChild(document.createElement("div"));
    wrap.className = "mg__bwrap";
    wrap.setAttribute("role", "radiogroup");
    var parts = model.map(function (m) { return wrap.appendChild(m.cloneNode(true)); });
    var head = parts[0], petals = parts.slice(1), plain = head.firstElementChild.outerHTML;
    head.id = "mg-size-" + group;
    petals.forEach(function (b) {
      b.setAttribute("data-px", b.getAttribute("data-value"));
      b.removeAttribute("data-value");
      b.addEventListener("click", function (e) {
        e.stopPropagation(); // non è una scelta del colore: la griglia degli strumenti non deve leggerla
        q[2]();
        var o = E.opts();
        o["size_" + group] = o.size = b.getAttribute("data-px");
        E.refresh();
        E.save();
      });
    });
    opens(wrap, head, petals);
    var had = "";
    M.docked.push(function () {
      var size = E.opts()["size_" + group];
      petals.forEach(function (b) { b.setAttribute("aria-checked", b.getAttribute("data-px") === size ? "true" : "false"); });
      var on = petals.filter(function (b) { return b.getAttribute("data-px") === size; })[0];
      var icon = on ? on.firstElementChild.outerHTML : plain;
      if (had !== icon) {
        had = icon;
        head.innerHTML = icon + '<span class="mg__lbl" aria-hidden="true"></span>';
      }
      head.querySelector(".mg__lbl").textContent = window.TFS_T("mg.size");
    });
  });

  // acceso solo quello che si ha in mano: l'altra metà resta spenta
  var shapeButton = document.getElementById("mg-shape");
  M.docked.push(function () {
    var tool = E.opts().tool;
    shapes.forEach(function (l) {
      l.head.classList.toggle("is-on", l.tool === tool);
      l.head.setAttribute("aria-pressed", l.tool === tool ? "true" : "false");
    });
    var half = GROUNDS.indexOf(tool) >= 0 ? "ground" : tool.indexOf("w_") === 0 ? "water" : "";
    document.getElementById("mg-biome-ground").classList.toggle("is-on", half === "ground");
    document.getElementById("mg-biome-water").classList.toggle("is-on", half === "water");
    shapeButton.classList.toggle("is-on", tool === "land" || tool === "sea");
  });

  // il colore del regno: dieci, su due archi
  var realm = document.getElementById("mg-v-realm"), box = realm.querySelector(".mg__realmcolors");
  var colors = all(box, "[data-realm]");
  makeFan("mg-realm-color", realm, colors, box, function () { return E.opts().v_realm.slice(1); },
    function (b) { return b.getAttribute("data-realm"); }, "mg.realmColor");
  colors[0].parentNode.classList.add("mg__bwrap--ten");
  box.remove();
  var smart = document.getElementById("mg-realm-smart"), off = document.getElementById("mg-realm-off");
  function paintRealm() {
    var o = E.opts();
    smart.setAttribute("aria-pressed", o.realmMode === "smart" ? "true" : "false");
    off.setAttribute("aria-pressed", o.realmMode === "remove" ? "true" : "false");
    colors.forEach(function (b) { b.classList.toggle("is-chosen", "r" + b.getAttribute("data-realm") === o.v_realm); });
  }
  M.docked.unshift(paintRealm);
  realm.addEventListener("click", function (e) {
    var b = e.target.closest("button"), o = E.opts(), w = E.world();
    if (!b || !w) return;
    if (b.id === "mg-realm-auto") {
      if (!M.can(w, "realms")) return M.say("mg.layerStop");
      E.snapshot();
      M.autoRealms(w);
      E.redraw();
    } else if (b === smart) o.realmMode = o.realmMode === "smart" ? "free" : "smart";
    else if (b === off) o.realmMode = o.realmMode === "remove" ? "smart" : "remove";
    else if (b.hasAttribute("data-realm")) {
      o.v_realm = "r" + b.getAttribute("data-realm");
      if (o.realmMode === "remove") o.realmMode = "smart";
      M.docked.forEach(function (paint) { paint(); });
    } else return;
    paintRealm();
    E.save();
  });

  // gli elementi (elements.js) hanno i loro ventagli nell'HTML: qui si accendono
  all(document, "#mg-v-nature .mg__bwrap, #mg-v-built .mg__bwrap, #mg-psizes .mg__bwrap, #mg-lsizes .mg__bwrap").forEach(function (w) {
    opens(w, w.firstElementChild, all(w, ".mg__petal"));
  });

  // fiume, strada e ponte: il pallino prende lo strumento e apre le sue versioni
  var links = document.getElementById("mg-links");
  var lines = ["river", "road", "bridge"].map(function (t) {
    var head = document.getElementById("mg-link-" + t), wrap = head.parentNode;
    var petals = all(wrap, "button").slice(1);
    if (t === "bridge") petals.forEach(function (b) { // il tipo va segnato prima che il pannello prenda lo strumento
      b.addEventListener("click", function () { E.opts().v_bridge = b.getAttribute("data-kind"); });
    });
    if (t === "river") petals.forEach(function (b, i) { // tre versioni: stesso arco degli altri ventagli da tre
      var at = THREE[i];
      b.classList.add("mg__petal");
      b.style.setProperty("--x", at[0]);
      b.style.setProperty("--y", at[1]);
    });
    head.addEventListener("click", function () { takeLine(t); });
    opens(wrap, head, petals);
    return { tool: t, head: head };
  });
  M.docked.push(function () {
    var tool = E.opts().tool;
    lines.forEach(function (l) {
      l.head.classList.toggle("is-on", l.tool === tool);
      l.head.setAttribute("aria-pressed", l.tool === tool ? "true" : "false");
    });
    links.classList.toggle("is-on", tool === "river" || tool === "road" || tool === "bridge");
    all(lines[2].head.parentNode, "[data-kind]").forEach(function (b) {
      b.setAttribute("aria-pressed", tool === "bridge" && b.getAttribute("data-kind") === E.opts().v_bridge ? "true" : "false");
    });
  });

  var grid = document.getElementById("mg-grid");
  opens(grid.parentNode, grid, all(grid.parentNode, "[data-grid]"));

  document.addEventListener("tfs:lang", function () { window.setTimeout(show, 0); });
  document.addEventListener("mg:map", function () { window.setTimeout(show, 0); });
  M.railSync(E.opts());
})();
