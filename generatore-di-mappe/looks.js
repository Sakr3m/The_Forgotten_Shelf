/* Generatore di mappe: i menu di stili d'artista, immagine da scaricare, livelli e tempo (stagioni ed epoche).
   editor.js passa quello che serve in window.TFS_MAP_ED; i disegni li fanno painted.js e layers.js. */

(function () {
  "use strict";
  if (window.TFS_DEVICE.isMobile) return;

  var M = window.TFS_MAP, E = window.TFS_MAP_ED, page = document.querySelector(".mg");
  var open = null, closing = 0;

  function icon(paths) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + paths + '</svg>'; }
  var DOT = function (fill, edge) { return icon('<circle cx="12" cy="12" r="8" fill="' + fill + '" stroke="' + (edge || "none") + '" stroke-width="2"/>'); };

  function close() {
    window.clearTimeout(closing);
    if (!open) return;
    open.button.setAttribute("aria-expanded", "false");
    open.shut();
    open = null;
  }
  function later() { window.clearTimeout(closing); closing = window.setTimeout(close, 300); }

  // items: [valore, chiave del testo, disegno, classe in più]
  // fan: { title } e il menu è un ventaglio di pallini che esce da dietro il pulsante (senza, è una griglia accanto)
  function popup(id, button, items, state, choose, fan) {
    // se nella pagina c'è già il suo posto nel pannello del banco, le scelte stanno lì e non si aprono né si chiudono
    var dock = document.getElementById(id);
    var menu = dock || page.appendChild(document.createElement("div"));
    if (!dock) {
      menu.id = id;
      menu.className = fan ? "mg__artfan" : "mg__fly mg__vars mg__pop";
      menu.hidden = true;
    }
    if (!fan && !dock) menu.style.gridTemplateColumns = "repeat(" + Math.min(4, items.length) + ", calc(100 * var(--v)))";
    var said = fan && button.parentNode.nextElementSibling, before = "", gone = 0;
    items.forEach(function (it) {
      var b = menu.appendChild(document.createElement("button"));
      b.type = "button";
      b.className = "mg__pal" + (it[3] ? " " + it[3] : "");
      b.setAttribute("data-pick", it[0]);
      b.setAttribute("data-i18n-label", it[1]);
      b.innerHTML = it[2] + '<span class="mg__lbl" aria-hidden="true"></span>';
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        choose(it[0]);
        if (fan) return close();
        if (open || dock) paint();
      });
      // nel ventaglio i pallini non hanno scritte: il nome compare sotto la fila, come per i colori della pagina
      if (fan) {
        b.addEventListener("mouseenter", function () { said.textContent = E.text(it[1]); });
        b.addEventListener("mouseleave", function () { said.textContent = before; });
      }
    });
    function paint() {
      Array.prototype.forEach.call(menu.querySelectorAll("button"), function (b) {
        var s = state(b.getAttribute("data-pick"));
        b.setAttribute("aria-pressed", s.on ? "true" : "false");
        b.setAttribute("data-state", s.level || 0);
        b.querySelector(".mg__lbl").textContent = s.name || E.text(b.getAttribute("data-i18n-label"));
        if (fan) b.setAttribute("aria-label", E.text(b.getAttribute("data-i18n-label")));
      });
    }
    if (dock) { M.docked.push(paint); return { show: paint, paint: paint }; }
    function show() {
      window.clearTimeout(closing);
      if (open && open.menu !== menu) close();
      var was = open;
      E.closeFlyouts();
      open = { menu: menu, button: button, shut: shut };
      window.clearTimeout(gone);
      if (fan && !was) before = said.textContent;
      menu.hidden = false;
      button.setAttribute("aria-expanded", "true");
      paint();
      var at = button.getBoundingClientRect();
      if (fan) {
        menu.style.left = at.left + "px";
        menu.style.top = at.top + "px";
        // si apre verso il centro della pagina
        menu.style.setProperty("--dir", at.left + at.width / 2 > window.innerWidth / 2 ? "-1" : "1");
        void menu.offsetWidth; // così l'apertura si vede muovere
        menu.classList.add("is-open");
        fan.title.classList.add("is-back");
        return;
      }
      // si apre sempre verso la mappa: a sinistra se il pulsante sta nella metà destra, e viceversa
      // dal bordo della riga, per non coprire i pulsanti che le stanno accanto
      var edge = button.closest(".mg__rail .mg__set");
      edge = edge ? edge.getBoundingClientRect() : at;
      var x = at.left + at.width / 2 > window.innerWidth / 2 ? edge.left - menu.offsetWidth - 5 : edge.right + 5;
      var y = at.top + at.height / 2 - menu.offsetHeight / 2;
      menu.style.left = Math.round(Math.max(30, Math.min(x, window.innerWidth - 30 - menu.offsetWidth))) + "px";
      menu.style.top = Math.round(Math.max(30, Math.min(y, window.innerHeight - 30 - menu.offsetHeight))) + "px";
    }
    function shut() {
      if (!fan) { menu.hidden = true; return; }
      menu.classList.remove("is-open");
      fan.title.classList.remove("is-back");
      said.textContent = before;
      gone = window.setTimeout(function () { menu.hidden = true; }, 250);
    }
    button.setAttribute("aria-expanded", "false");
    [button, menu].forEach(function (el) {
      // con Informazioni acceso il passaggio del mouse serve alla nuvoletta: il menu si apre col clic
      var wait = 0;
      var over = function () {
        if (document.body.classList.contains("is-info") && !(open && open.menu === menu)) return;
        // con un altro menu aperto si aspetta un attimo: per raggiungerlo si può passare sopra il pulsante vicino
        window.clearTimeout(wait);
        if (open && open.menu !== menu) wait = window.setTimeout(show, 250);
        else show();
      };
      el.addEventListener("mouseleave", function () { window.clearTimeout(wait); });
      el.addEventListener("mouseenter", over);
      el.addEventListener("focusin", over);
      el.addEventListener("mouseleave", later);
      el.addEventListener("focusout", later);
    });
    button.addEventListener("click", function () { window.setTimeout(show, 0); });
    return { show: show, paint: paint };
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  document.addEventListener("pointerdown", function (e) { if (open && !open.menu.contains(e.target) && !open.button.contains(e.target)) close(); });
  M.closePops = close;

  // una riga di avviso sopra la mappa (livello bloccato, immagine troppo grande…)
  var toast = document.createElement("p"), hide = 0;
  toast.className = "mg__toast";
  toast.setAttribute("role", "status");
  toast.hidden = true;
  document.getElementById("mg-frame").appendChild(toast);
  M.say = function (key, stay) {
    window.clearTimeout(hide);
    toast.hidden = !key;
    toast.textContent = key ? E.text(key) : "";
    if (key && !stay) hide = window.setTimeout(function () { toast.hidden = true; }, 2500);
  };

  // gli stili d'artista escono a ventaglio dal pallino "A colori"
  var color = document.querySelector('[data-opt="style"] [data-value="color"]');
  popup("mg-arts", color, [
    ["painted", "mg.artPainted", DOT("#8fb06a")],
    ["water", "mg.artWater", DOT("#cfe0d2", "#8fb0c0")],
    ["atlas", "mg.artAtlas", DOT("#c9a566", "#7a5a2c")],
    ["engrave", "mg.artEngrave", DOT("#f1e6cc", "#2a2018")]
  ], function (v) { return { on: E.opts().style === "color" && E.opts().art === v }; }, function (v) { E.setArt(v); },
    { title: document.getElementById("mg-t-style") });

  // l'immagine da scaricare, in tre grandezze
  function pixels(size) {
    var w = E.world(), long = Math.max(w.W, w.H), k = size === "k8" ? 7680 / long : size === "k4" ? 3840 / long : 2;
    return { k: k, w: Math.round(w.W * k), h: Math.round(w.H * k) };
  }
  var sheet = icon('<path d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01"/>');
  var word = function (t) { return icon('<rect x="2" y="5" width="20" height="14"/><text x="12" y="16" text-anchor="middle" font-size="10" font-weight="700" fill="currentColor" stroke="none">' + t + '</text>'); };
  popup("mg-sizesout", document.getElementById("mg-png"), [
    ["std", "mg.std", sheet], ["k4", "mg.k4", word("4K")], ["k8", "mg.k8", word("8K")]
  ], function (v) {
    var p = pixels(v);
    return { name: E.text("mg." + v) + "\n" + p.w + " × " + p.h };
  }, function (v) {
    var p = pixels(v);
    close();
    M.say("mg.exportBusy", true);
    window.setTimeout(function () { // prima si vede l'avviso, poi si dipinge
      E.exportPng(p.k, function (ok) { M.say(ok ? "" : "mg.exportFail"); });
    }, 60);
  });

  // i livelli: ogni pallino gira tra libero, bloccato e nascosto (il terreno non si nasconde)
  var LAYER_ICONS = {
    land: '<path d="M4 9l5-5 8 2 3 7-6 7-8-2z"/>', stamps: '<path d="M3 17.5l6-11 4 7 2-3 6 7z"/>',
    rivers: '<path d="M6 3c6 4-3 7 3 10s-2 6 3 8M12 3c6 4-2 7 4 10s-2 6 2 8"/>', roads: '<path d="M5 21C5 12 19 13 19 3" stroke-dasharray="3 3"/>',
    names: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>', realms: '<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>'
  };
  var layersBtn = document.getElementById("mg-layers");
  popup("mg-layerpop", layersBtn, M.LAYERS.map(function (k) {
    return [k, "mg.layer." + k, icon(LAYER_ICONS[k]), "mg__layer"];
  }), function (k) {
    var s = M.state(E.world(), k);
    return { level: s, on: !s, name: E.text("mg.layer." + k) + (s ? " · " + E.text(s === 1 ? "mg.layerLocked" : "mg.layerHidden") : "") };
  }, function (k) {
    var w = E.world(), s = (M.state(w, k) + 1) % (k === "land" ? 2 : 3);
    w.layers = w.layers || {};
    if (s) w.layers[k] = s; else delete w.layers[k];
    layersBtn.classList.toggle("is-on", Object.keys(w.layers).length > 0);
    E.redraw();
    E.save();
  });
  document.addEventListener("mg:map", function () {
    var w = E.world();
    layersBtn.classList.toggle("is-on", !!(w && w.layers && Object.keys(w.layers).length));
  });

  // il tempo: quattro stagioni nella prima fila, tre epoche nella seconda
  var leaf = '<path d="M5 19C5 9 11 5 20 4c0 10-5 16-15 15zM5 19l8-8"/>';
  popup("mg-timepop", document.getElementById("mg-time"), [
    ["spring", "mg.spring", icon('<path d="M12 12v9M12 12a3 3 0 1 1 0-6 3 3 0 1 1 6 3 3 3 0 1 1-3 5M12 12a3 3 0 1 1-6-3 3 3 0 1 1 3-5"/>')],
    ["summer", "mg.summer", icon('<circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"/>')],
    ["autumn", "mg.autumn", icon(leaf)],
    ["winter", "mg.winter", icon('<path d="M12 3v18M4 7.500l16 9M20 7.500l-16 9M9 4l3 3 3-3M9 20l3-3 3 3"/>')],
    ["today", "mg.today", icon('<path d="M4 20V9l8-5 8 5v11zM10 20v-6h4v6"/>'), "mg__rowstart"],
    ["war", "mg.war", icon('<path d="M5 4l14 14M19 4L5 18M4 15l5 5M20 15l-5 5"/>')],
    ["millennia", "mg.millennia", icon('<path d="M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9"/>')]
  ], function (v) {
    var w = E.world();
    return { on: M.season(w) === v || M.era(w) === v };
  }, function (v) {
    var w = E.world();
    E.snapshot();
    var t = { season: M.season(w), era: M.era(w) };
    t[M.SEASONS.indexOf(v) >= 0 ? "season" : "era"] = v;
    w.time = t;
    E.redraw();
    E.save();
  });
})();
