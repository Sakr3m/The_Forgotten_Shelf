/* Generatore di mappe: i menu di stili d'artista, immagine da scaricare, livelli e stagioni.
   editor.js passa quello che serve in window.TFS_MAP_ED; i disegni li fanno painted.js e layers.js. */

(function () {
  "use strict";
  if (window.TFS_DEVICE.isMobile && !window.TFS_DEVICE.isPhone) return; // PC e versione verticale (phone.js)

  var M = window.TFS_MAP, E = window.TFS_MAP_ED, page = document.querySelector(".mg");
  var open = null;

  function icon(paths) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + paths + '</svg>'; }
  var DOT = function (fill, edge) { return icon('<circle cx="12" cy="12" r="11" fill="' + fill + '" stroke="' + (edge || fill) + '" stroke-width="2"/>'); };

  function close() {
    if (!open) return;
    open.button.setAttribute("aria-expanded", "false");
    open.shut();
    open = null;
  }

  // un pallino per scelta; items: [valore, chiave del testo, disegno, classe in più]
  function fill(menu, items, choose) {
    return items.map(function (it) {
      var b = menu.appendChild(document.createElement("button"));
      b.type = "button";
      b.className = "mg__pal" + (it[3] ? " " + it[3] : "");
      b.setAttribute("data-pick", it[0]);
      b.setAttribute("data-i18n-label", it[1]);
      b.innerHTML = it[2] + '<span class="mg__lbl" aria-hidden="true"></span>';
      b.addEventListener("click", function (e) { e.stopPropagation(); choose(it[0]); });
      return b;
    });
  }

  function painter(buttons, state) {
    return function () {
      buttons.forEach(function (b) {
        var s = state(b.getAttribute("data-pick"));
        b.setAttribute("aria-pressed", s.on ? "true" : "false");
        b.setAttribute("data-state", s.level || 0);
        b.querySelector(".mg__lbl").textContent = s.name || E.text(b.getAttribute("data-i18n-label"));
      });
    };
  }

  // le scelte che stanno già nel pannello del banco: non si aprono né si chiudono
  function docked(id, items, state, choose) {
    var paint = painter(fill(document.getElementById(id), items, function (v) { choose(v); paint(); }), state);
    M.docked.push(paint);
  }

  // ventaglio di pallini che esce da dietro il pulsante, solo col clic
  function fanMenu(id, button, items, state, choose, title) {
    var menu = page.appendChild(document.createElement("div"));
    menu.id = id;
    menu.className = "mg__artfan";
    menu.hidden = true;
    // i pallini non hanno scritte: il nome compare sotto la fila, come per i colori della pagina
    var said = button.parentNode.nextElementSibling, before = "", gone = 0;
    var buttons = fill(menu, items, function (v) { choose(v); close(); });
    buttons.forEach(function (b) {
      b.addEventListener("mouseenter", function () { said.textContent = E.text(b.getAttribute("data-i18n-label")); });
      b.addEventListener("mouseleave", function () { said.textContent = before; });
    });
    var names = painter(buttons, state);
    function show() {
      var was = open;
      if (was && was.menu !== menu) close();
      window.clearTimeout(gone);
      if (!was) before = said.textContent;
      menu.hidden = false;
      open = { menu: menu, button: button, shut: shut };
      button.setAttribute("aria-expanded", "true");
      names();
      buttons.forEach(function (b) { b.setAttribute("aria-label", E.text(b.getAttribute("data-i18n-label"))); });
      var at = button.getBoundingClientRect();
      document.dispatchEvent(new CustomEvent("mg:fan", { detail: menu }));
      menu.style.left = at.left - window.TFS_DEVICE.box().x + "px";
      menu.style.top = at.top + "px";
      // si apre verso il centro della pagina
      menu.style.setProperty("--dir", at.left + at.width / 2 > window.innerWidth / 2 ? "-1" : "1");
      void menu.offsetWidth; // così l'apertura si vede muovere
      menu.classList.add("is-open");
      title.classList.add("is-back");
      window.TFS_VEIL.open(button, { keep: [menu], close: close });
    }
    function shut() {
      menu.classList.remove("is-open");
      window.TFS_VEIL.close(button);
      title.classList.remove("is-back");
      said.textContent = before;
      gone = window.setTimeout(function () { menu.hidden = true; }, 250);
    }
    // si apre un altro ventaglio: questo comincia subito a chiudersi, con la sua animazione
    document.addEventListener("mg:fan", function (e) { if (e.detail !== menu) close(); });
    button.setAttribute("aria-expanded", "false");
    button.addEventListener("click", function () {
      if (open) return close();
      window.setTimeout(show, 0);
    });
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
  fanMenu("mg-arts", color, [
    ["painted", "mg.artPainted", DOT("#8fb06a")],
    ["water", "mg.artWater", DOT("#cfe0d2", "#8fb0c0")],
    ["atlas", "mg.artAtlas", DOT("#c9a566", "#7a5a2c")],
    ["engrave", "mg.artEngrave", DOT("#f1e6cc", "#2a2018")]
  ], function (v) { return { on: E.pick("style") === "color" && E.pick("art") === v }; }, function (v) { E.setArt(v); },
    document.getElementById("mg-t-style"));

  // i livelli: ogni pallino gira tra libero, bloccato e nascosto (il terreno non si nasconde)
  var LAYER_ICONS = {
    land: '<path d="M4 9l5-5 8 2 3 7-6 7-8-2z"/>', stamps: '<path d="M3 17.5l6-11 4 7 2-3 6 7z"/>',
    rivers: '<path d="M6 3c6 4-3 7 3 10s-2 6 3 8M12 3c6 4-2 7 4 10s-2 6 2 8"/>', roads: '<path d="M5 21C5 12 19 13 19 3" stroke-dasharray="3 3"/>',
    names: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>', realms: '<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>'
  };
  var layersBtn = document.getElementById("mg-layers");
  docked("mg-layerpop", M.LAYERS.map(function (k) {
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

  // le quattro stagioni
  var leaf = '<path d="M5 19C5 9 11 5 20 4c0 10-5 16-15 15zM5 19l8-8"/>';
  docked("mg-timepop", [
    ["spring", "mg.spring", icon('<path d="M12 12v9M12 12a3 3 0 1 1 0-6 3 3 0 1 1 6 3 3 3 0 1 1-3 5M12 12a3 3 0 1 1-6-3 3 3 0 1 1 3-5"/>')],
    ["summer", "mg.summer", icon('<circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"/>')],
    ["autumn", "mg.autumn", icon(leaf)],
    ["winter", "mg.winter", icon('<path d="M12 3v18M4 7.500l16 9M20 7.500l-16 9M9 4l3 3 3-3M9 20l3-3 3 3"/>')]
  ], function (v) {
    var w = E.world();
    return { on: M.season(w) === v };
  }, function (v) {
    var w = E.world();
    E.snapshot();
    w.time = { season: v };
    E.redraw();
    E.save();
  });
})();
