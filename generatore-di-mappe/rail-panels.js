/* Banco di lavoro: le scelte dello strumento in mano stanno nella colonna opposta, dove non ci sono altri pallini.
   Ogni pannello è fatto di livelli (.mg__level, con data-for che dice per quali strumenti); qui si decide quali mostrare. */

(function () {
  "use strict";
  if (window.TFS_DEVICE.isMobile && !window.TFS_DEVICE.isPhone) return; // PC e versione verticale (phone.js)

  var M = window.TFS_MAP, E = window.TFS_MAP_ED, page = document.querySelector(".mg");
  var panel = document.getElementById("mg-panel");
  var levels = Array.prototype.slice.call(panel.querySelectorAll(".mg__level, .mg__bars"));
  var GROUNDS = ["meadow", "woodland", "snow", "sand", "beach", "arid", "tundra", "savanna", "steppe", "volcanic", "corrupt"];
  var SHAPE_ICONS = {
    land: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9l5-5 8 2 3 7-6 7-8-2zM12 9v6M9 12h6"/></svg>',
    sea: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9c3-3 4-3 6 0s3 3 6 0 3-3 6 0M3 15c3-3 4-3 6 0s3 3 6 0 3-3 6 0"/></svg>'
  };
  var OPENERS = { "mg-build": "built", "mg-nature": "nature", "mg-paint": "paint", "mg-shape": "shape", "mg-decor": "decor", "mg-links": "links", "mg-mark": "marker", "mg-time": "time", "mg-layers": "layers" };
  var section = "", shown = "", tool = "", fading = 0;

  function sectionOf(t) {
    if (GROUNDS.indexOf(t) >= 0 || t.indexOf("w_") === 0) return "paint"; // terra e mare nello stesso pannello, terra sopra
    if (t === "land" || t === "sea") return "shape";
    if (t === "river" || t === "road" || t === "bridge" || t === "wall") return "links";
    if (t === "marker") return "marker";
    if (t === "ship" && E.opts().v_ship === "wreck") return "nature"; // il relitto è fra le attrazioni
    if (M.STAMPS.indexOf(t) >= 0 || M.isBarrier(t)) return M.NATURAL[t] ? "nature" : "built";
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
    // con le barre in mezzo le due metà si dividono lo spazio in parti uguali
    panel.classList.toggle("is-split", levels.some(function (l) { return l.classList.contains("mg__bars") && l.classList.contains("is-shown"); }));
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
    } else if (own === "marker") {
      takeLine("marker");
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

  // ---------- i menu del pannello ----------
  // Nella metà di sopra si aprono verso il basso, in quella di sotto verso l'alto: pallini liberi, due per fila nelle colonne
  // del pannello (15 px di nero tra le file, 50 tra i due).
  var STEP = 65, GAP = 37; // da un centro all'altro; il nero in più prima delle versioni di un elemento: 25, la riga, 25
  function sheetOf(head) { return head.closest(".mg__level[data-half]"); }
  // mette i pallini al loro posto e dice quale fascia di colonna occupano (lì sotto non deve trasparire niente)
  function lay(wrap, head, level) {
    var up = level.getAttribute("data-half") === "up";
    var r = head.getBoundingClientRect(), v = r.width / 50, cy = r.top + r.height / 2;
    var box = level.getBoundingClientRect();
    // di quanto il pallino d'origine sta verso la mappa rispetto al centro della colonna
    var at = Math.round((box.left + box.width / 2 - r.left - r.width / 2) / v) * (page.classList.contains("is-flipped") ? -1 : 1);
    // verso il basso si parte sotto il nome, verso l'alto a 20 px dal pallino
    var cap = level.querySelector(":scope > .mg__cap");
    var from = up ? -70 : Math.ceil(((cap.getBoundingClientRect().bottom - cy) / v + 45) / 5 - 0.01) * 5;
    var petals = all(wrap, ".mg__petal"), versions = {};
    var base = petals.filter(function (b) {
      var of = b.getAttribute("data-of");
      if (of) versions[of] = (versions[of] || 0) + 1;
      return !of;
    });
    var rows = Math.ceil(base.length / 2), most = 0;
    Object.keys(versions).forEach(function (k) { most = Math.max(most, Math.ceil(versions[k] / 2)); });
    function place(list, row, extra) {
      list.forEach(function (b, i) {
        var y = from + (up ? -1 : 1) * ((row + Math.floor(i / 2)) * STEP + extra);
        b.style.setProperty("--x", (i % 2 ? -50 : 50) - at);
        b.style.setProperty("--y", y);
      });
    }
    place(base, 0, 0);
    var shown = petals.filter(function (b) { return b.getAttribute("data-of") && !b.hidden; });
    place(shown, rows, GAP);
    // la riga tra le scelte principali e le versioni, larga quanto i due pallini e a 25 px da entrambi
    var rule = wrap.querySelector(":scope > .mg__rule2") || wrap.appendChild(document.createElement("span"));
    rule.className = "mg__rule2";
    rule.hidden = !shown.length;
    var last = from + (up ? -1 : 1) * (rows - 1) * STEP; // il bordo di sopra dell'ultima fila principale
    rule.style.setProperty("--x", (page.classList.contains("is-flipped") ? -at : at) - 50);
    rule.style.setProperty("--y", up ? last - 27 : last + 75);
    wrap.setAttribute("data-sheet", up ? "up" : "down"); // il fumetto Info sta sul singolo pallino (js/info.js)
    var far = (rows + most - 1) * STEP + (most ? GAP : 0); // si conta la versione più lunga: il velo si stende una volta
    var ends = [cy + from * v, cy + (from + (up ? -far : far)) * v].sort(function (a, b) { return a - b; });
    return [ends[0] - 25 * v, ends[1] + 25 * v];
  }
  function opens(wrap, head, petals) {
    function fan(v) {
      var level = sheetOf(head), band = null;
      if (v) {
        document.dispatchEvent(new CustomEvent("mg:fan", { detail: wrap }));
        if (level) band = lay(wrap, head, level);
      }
      wrap.classList.toggle("is-open", v);
      head.setAttribute("aria-expanded", v ? "true" : "false");
      if (panel.contains(wrap)) panel.classList.toggle("has-sheet", v); // sopra al resto, anche con la finestra bassa
      // il resto della colonna si scurisce finché il ventaglio è aperto (js/fan-veil.js)
      if (v) window.TFS_VEIL.open(head, { keep: [wrap], clear: band, close: function () { fan(false); } });
      else window.TFS_VEIL.close(head);
    }
    // si apre un altro ventaglio: questo comincia subito a chiudersi, con la sua animazione
    document.addEventListener("mg:fan", function (e) {
      if (e.detail === wrap || !wrap.classList.contains("is-open")) return;
      fan(false);
    });
    // compaiono le versioni di un elemento (elements.js): vanno messe al loro posto
    wrap.addEventListener("mg:lay", function () {
      var level = sheetOf(head);
      if (level && wrap.classList.contains("is-open")) lay(wrap, head, level);
    });
    head.addEventListener("click", function (e) { e.stopPropagation(); if (head.getAttribute("aria-disabled") === "true") return; fan(!wrap.classList.contains("is-open")); });
    petals.forEach(function (b) { b.addEventListener("click", function () { if (!b.hasAttribute("data-more")) fan(false); }); });
  }
  // un pallino nuovo che apre le scelte date; chiuso mostra quella in uso
  function makeFan(id, level, petals, before, chosen, iconOf, title) {
    var wrap = document.createElement("div");
    wrap.className = "mg__bwrap";
    var head = wrap.appendChild(document.createElement("button"));
    head.type = "button";
    head.className = "mg__pal";
    head.id = id;
    head.setAttribute("data-i18n-label", title);
    head.setAttribute("aria-expanded", "false");
    level.insertBefore(wrap, before);
    petals.forEach(function (b) { b.classList.add("mg__petal"); wrap.appendChild(b); });
    opens(wrap, head, petals);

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

  var land = document.getElementById("mg-v-land"), sea = document.getElementById("mg-v-sea");
  // "Aggiungi terra" e "Aggiungi mare": un pallino che prende lo strumento e apre le sue coste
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
    petals.forEach(function (b) { b.classList.add("mg__petal"); wrap.appendChild(b); });
    head.addEventListener("click", function () { takeLine(t); });
    opens(wrap, head, petals);
    return { tool: t, head: head };
  });
  // il bioma sta sempre dalla parte della barra: sotto "Aggiungi terra", sopra "Aggiungi mare"
  makeFan("mg-biome", land, all(land, '[data-set="biome"]'), null, function () { return E.opts().biome; }, kind, "mg.biome");
  makeFan("mg-biome-sea", sea, all(sea, '[data-set="water"]'), sea.firstElementChild, function () { return E.opts().seaBiome; }, kind, "mg.biome");
  var grounds = document.getElementById("mg-grounds"), waters = document.getElementById("mg-waters");
  makeFan("mg-biome-ground", grounds, all(grounds, "[data-value]"), null, function () { return E.opts().lastGround; }, value, "mg.biome");
  makeFan("mg-biome-water", waters, all(waters, "[data-value]"), null, function () { return E.opts().lastWater; }, value, "mg.biome");

  // si riprende l'ultimo colore usato (di terra o di mare)
  function pickPaint(half) {
    var o = E.opts(), last = o[half === "water" ? "lastWater" : "lastGround"];
    document.querySelector('#mg-panel [data-value="' + last + '"]').click();
  }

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

  // i regni: da soli, confini intelligenti e Togli (il colore è una barra, bars.js)
  var smart = document.getElementById("mg-realm-smart"), off = document.getElementById("mg-realm-off");
  function paintRealm() {
    var o = E.opts();
    smart.setAttribute("aria-pressed", o.realmMode === "smart" ? "true" : "false");
    off.setAttribute("aria-pressed", o.realmMode === "remove" ? "true" : "false");
  }
  M.docked.unshift(paintRealm);
  function realmClick(e) {
    var b = e.target.closest("button"), o = E.opts(), w = E.world();
    if (!b || !w) return;
    if (b.id === "mg-realm-auto") {
      if (!M.can(w, "realms")) return M.say("mg.layerStop");
      E.snapshot();
      M.autoRealms(w);
      E.redraw();
    } else if (b === smart) o.realmMode = o.realmMode === "smart" ? "free" : "smart";
    else if (b === off) o.realmMode = o.realmMode === "remove" ? "smart" : "remove";
    else return;
    paintRealm();
    E.save();
  }
  ["mg-v-realm", "mg-v-realm2"].forEach(function (id) { document.getElementById(id).addEventListener("click", realmClick); });

  // gli elementi (elements.js) hanno i loro ventagli nell'HTML: qui si accendono
  all(document, "#mg-v-nature .mg__bwrap, #mg-v-nature2 .mg__bwrap, #mg-v-built .mg__bwrap, #mg-v-built2 .mg__bwrap").forEach(function (w) {
    opens(w, w.firstElementChild, all(w, ".mg__petal"));
  });

  // fiume, strada e ponte: il pallino prende lo strumento e apre le sue versioni
  var links = document.getElementById("mg-links");
  var lines = ["river", "road", "bridge", "wall"].map(function (t) {
    var head = document.getElementById("mg-link-" + t), wrap = head.parentNode;
    var petals = all(wrap, "button").slice(1);
    if (t === "bridge") petals.forEach(function (b) { // il tipo va segnato prima che il pannello prenda lo strumento
      b.addEventListener("click", function () { E.opts().v_bridge = b.getAttribute("data-kind"); });
    });
    if (t === "wall") petals.forEach(function (b) {
      b.addEventListener("click", function () { E.opts().v_wall = b.getAttribute("data-kind"); });
    });
    if (t !== "road") petals.forEach(function (b) { b.classList.add("mg__petal"); });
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
    all(lines[3].head.parentNode, "[data-kind]").forEach(function (b) {
      b.setAttribute("aria-pressed", tool === "wall" && b.getAttribute("data-kind") === E.opts().v_wall ? "true" : "false");
    });
    links.classList.toggle("is-on", tool === "river" || tool === "road" || tool === "bridge" || tool === "wall");
    all(lines[2].head.parentNode, "[data-kind]").forEach(function (b) {
      b.setAttribute("aria-pressed", tool === "bridge" && b.getAttribute("data-kind") === E.opts().v_bridge ? "true" : "false");
    });
  });

  // i segnaposto: il pallino della colonna mostra quello in mano
  var mark = document.getElementById("mg-mark"), markIcon = mark.innerHTML, marks = all(document.getElementById("mg-v-marker"), "[data-kind]");
  marks.forEach(function (b) {
    var html = M.iconFor("marker", b.getAttribute("data-kind"));
    if (html) b.innerHTML = html + '<span class="mg__lbl" aria-hidden="true"></span>';
    b.addEventListener("click", function () { E.opts().v_marker = b.getAttribute("data-kind"); }); // prima che il banco prenda lo strumento
  });
  M.docked.push(function () {
    var held = E.opts().tool === "marker", one = null;
    marks.forEach(function (b) {
      var on = held && b.getAttribute("data-kind") === E.opts().v_marker;
      b.setAttribute("aria-pressed", on ? "true" : "false");
      var name = b.querySelector(".mg__lbl");
      if (name) name.textContent = window.TFS_T(b.getAttribute("data-i18n-label"));
      if (on) one = b;
    });
    var label = mark.querySelector(".mg__lbl"), html = one ? one.firstElementChild.outerHTML : markIcon.replace(/<span[^]*$/, "");
    mark.innerHTML = html + (label ? label.outerHTML : "");
    mark.classList.toggle("is-on", held);
  });

  var grid = document.getElementById("mg-grid");
  opens(grid.parentNode, grid, all(grid.parentNode, "[data-grid]"));

  document.addEventListener("tfs:lang", function () { window.setTimeout(show, 0); });
  document.addEventListener("mg:map", function () { window.setTimeout(show, 0); });
  M.railSync(E.opts());
})();
