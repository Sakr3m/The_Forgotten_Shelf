/* Banco di lavoro: le scelte dello strumento in mano stanno nella colonna opposta, dove non ci sono altri pallini.
   Ogni pannello è fatto di livelli (.mg__level, con data-for che dice per quali strumenti); qui si decide quali mostrare. */

(function () {
  "use strict";
  if (window.TFS_DEVICE.isMobile) return;

  var M = window.TFS_MAP, E = window.TFS_MAP_ED, page = document.querySelector(".mg");
  var panel = document.getElementById("mg-panel");
  var levels = Array.prototype.slice.call(panel.querySelectorAll(".mg__level"));
  var GROUNDS = ["meadow", "woodland", "snow", "sand", "beach", "arid"];
  var OPENERS = { "mg-build": "built", "mg-nature": "nature", "mg-water": "water", "mg-ground": "ground", "mg-decor": "decor", "mg-links": "links", "mg-time": "time", "mg-layers": "layers" };
  var section = "", shown = "", tool = "", fading = 0;

  function sectionOf(t) {
    if (GROUNDS.indexOf(t) >= 0) return "ground";
    if (t.indexOf("w_") === 0) return "water";
    if (t === "river" || t === "road" || t === "bridge") return "links";
    if (M.STAMPS.indexOf(t) >= 0) return M.NATURAL[t] ? "nature" : "built";
    return ["land", "sea", "realm", "erase"].indexOf(t) >= 0 ? t : "";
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
    } else if (own === "water" || own === "ground") {
      // si riprende l'ultimo colore usato e si è subito pronti a dipingere
      var last = E.opts()[own === "water" ? "lastWater" : "lastGround"];
      document.querySelector('#mg-panel [data-value="' + last + '"]').click();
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
  var SPOTS = { 5: [[-15, -65], [40, -50], [65, 0], [40, 50], [-15, 65]], 6: [[-25, -70], [30, -70], [70, -30], [70, 30], [30, 70], [-25, 70]],
    10: [[45, -115], [5, -65], [95, -85], [55, -30], [120, -30], [120, 30], [55, 30], [95, 85], [5, 65], [45, 115]] };
  function opens(wrap, head, petals) {
    function fan(v) {
      if (v) {
        document.dispatchEvent(new CustomEvent("mg:fan", { detail: wrap }));
      }
      wrap.classList.toggle("is-open", v);
      head.setAttribute("aria-expanded", v ? "true" : "false");
      // il resto della colonna si scurisce finché il ventaglio è aperto (js/fan-veil.js)
      if (v) window.TFS_VEIL.open(head, { keep: [wrap], close: function () { fan(false); } });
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
      var at = SPOTS[petals.length][i];
      b.classList.add("mg__petal");
      b.style.setProperty("--x", at[0]);
      b.style.setProperty("--y", at[1]);
      wrap.appendChild(b);
    });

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
  makeFan("mg-biome", land, all(land, '[data-set="biome"]'), land.querySelector('[data-kind="rocks"]'), function () { return E.opts().biome; }, kind);
  var grounds = document.getElementById("mg-grounds"), waters = document.getElementById("mg-waters");
  makeFan("mg-biome-ground", grounds, all(grounds, "[data-value]"), null, function () { return E.opts().lastGround; }, value);
  makeFan("mg-biome-water", waters, all(waters, "[data-value]"), null, function () { return E.opts().lastWater; }, value);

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
      var at = [[35, -55], [65, 0], [35, 55]][i];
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
