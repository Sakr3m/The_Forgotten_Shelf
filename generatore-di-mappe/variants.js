/* Generatore di mappe: le varianti di alcuni strumenti (coste della terra e del mare, tipi di montagna, bosco, vulcano...).
   Si scelgono nel pannello di fronte allo strumento. editor.js tiene la scelta (opts.v_<strumento>),
   painted.js e painted-stamps.js la disegnano. */

window.TFS_MAP = window.TFS_MAP || {};

(function (M) {
  var ROUND = '<circle cx="12" cy="12" r="8"/>';
  var PEAK = '<path d="M2 20L12 4l10 16z"/>';
  // strumento -> [valore, chiave del nome, chiave della nuvoletta, disegno]; il primo è quello di partenza
  M.VARIANTS = {
    land: [
      ["round", "vRound", ROUND],
      ["jagged", "vJagged", '<path d="M4 8l3-1 1-4 4 3 5-3 0 5 4 2-4 3 2 6-6-2-3 4-2-5-5 0 2-4z"/>'],
      ["rocks", "vRocks", '<path d="M3 8l5-4 7 2 1 6-6 4-6-3zM16 18l2-3 3 3zM10 21l2-2 2 2zM19 11l2-2 1 3z"/>']],
    sea: [
      ["round", "vSoft", '<path d="M3 14c4-8 14-8 18 0M3 18c3-2 4-2 6 0s4 2 6 0 3-2 6 0"/>'],
      ["cliff", "vCliff", '<path d="M3 5h9l2 4-2 3 2 7M7 8v9M3 19c3-2 4-2 6 0s4 2 6 0 3-2 6 0"/>'],
      ["beach", "vBeach", '<path d="M3 15c6 0 8-4 18-4M3 19c6 0 8-3 18-3M7 7h.01M11 5h.01M14 8h.01M9 10h.01"/>']],
    mountain: [
      ["green", "vPlain", PEAK], ["cap", "vCap", '<path d="M2 19L12 5l10 14zM9.5 8.5l2.5 2 2.5-2"/>'],
      ["snow", "vSnowy", PEAK + '<path d="M9 9l2 2 2-2 2 2"/>'],
      ["arid", "vArid", '<path d="M2 20l6-12h3l2 4 2-3 7 11zM9 13l1 4"/>']],
    hill: [
      ["green", "vPlain", '<path d="M2 19c3-12 17-12 20 0z"/>'], ["snow", "vSnowy", '<path d="M2 19c3-12 17-12 20 0zM7 13l3 2 2-2 2 2 3-2"/>'],
      ["arid", "vArid", '<path d="M2 19c3-12 17-12 20 0zM12 11l-2 4 2 3"/>']],
    forest: [
      ["broad", "vBroad", '<path d="M8 4a5 5 0 1 0 .1 0M8 14v6M17 8a4 4 0 1 0 .1 0M17 16v4"/>'],
      ["pine", "vPine", '<path d="M8 3l5 11H3zM8 14v6M17 8l4 9h-8zM17 17v3"/>'],
      ["snow", "vSnowy", '<path d="M8 3l5 11H3zM8 14v6M17 8l4 9h-8zM17 17v3M5.500 8.500l2.500 2 2.500-2"/>']],
    tree: [
      ["broad", "vBroad", '<path d="M12 3a6.500 6.500 0 1 0 .1 0M12 16v5"/>'],
      ["pine", "vPine", '<path d="M12 3l6 13H6zM12 16v5"/>'],
      ["palm", "vPalm", '<path d="M11 21c2-5 2-9 0-12M11 9c-3-3-6-2-8 1M11 9c3-4 7-3 9 1M11 9c-1-4 1-6 4-6"/>']],
    river: [
      ["plain", "vRiver", '<path d="M14 3c-6 4 4 6-2 10s-1 6-3 8"/>'],
      ["delta", "vDelta", '<path d="M12 3c-4 4 3 6 0 10M12 13l-6 8M12 13v8M12 13l6 8"/>'],
      ["lake", "vLake", '<ellipse cx="12" cy="7" rx="7" ry="4"/><path d="M12 11c-4 4 3 5-1 10"/>']],
    bridge: [
      ["wood", "vWood", '<path d="M2 11h20M2 15h20M6 11v10M12 11v10M18 11v10"/>'],
      ["stone", "vStone", '<path d="M2 17c4-11 16-11 20 0M7 17c2-5 8-5 10 0M2 10h20"/>'],
      ["rope", "vRope", '<path d="M4 6v13M20 6v13M4 8c5 8 11 8 16 0M4 13c5 7 11 7 16 0M9 14v4M15 14v4"/>']],
    volcano: [
      ["dormant", "vDormant", '<path d="M3 20l6-11 3 2 3-2 6 11z"/>'],
      ["active", "vActive", '<path d="M3 20l6-11h6l6 11zM12 6V2M8 6L6 3M16 6l2-3"/>']],
    ship: [
      ["row", "vRow", '<path d="M3 12c2 8 16 8 18 0zM8 12l-5 8M16 12l5 8"/>'],
      ["fishing", "vFishing", '<path d="M3 15h18l-3 5H6zM7 15V9h6v6M15 15V4l6 7"/>'],
      ["sail", "vSail", '<path d="M3 15h18l-3 5H6zM12 15V3M13 4l6 8h-6M11 6l-5 7h5"/>'],
      ["galley", "vGalley", '<path d="M2 13h18l2-3v5l-3 3H5zM11 13V4h7v6h-7"/>'],
      ["wreck", "vWreck", '<path d="M3 13l6-2 2 8H6zM14 14l7-4-2 9h-4zM8 11L5 3M3 6l6-1"/>']],
    marker: [
      ["x", "vCross", '<path d="M5 5l14 14M19 5L5 19"/>'],
      ["pin", "vPin", '<path d="M12 21s-7-6.500-7-12a7 7 0 0 1 14 0c0 5.500-7 12-7 12zM12 7v4"/>'],
      ["num", "vNumber", '<circle cx="12" cy="12" r="9"/><path d="M10 9l3-2v10"/>']],
    serpent: [
      ["whale", "vWhale", '<path d="M3 17c0-9 12-9 14-1l4-4v7M3 17h15M8 7V4M8 7L6 5M8 7l2-2"/>'],
      ["snake", "vSerpent", '<path d="M4 19c0-9 3-14 7-13M12 19a4 4 0 0 1 8 0M11 6l3 1-3 2"/>'],
      ["kraken", "vKraken", '<path d="M8 11a4 5 0 0 1 8 0v2M8 11v2M9 13c0 5-3 3-5 6M12 13v7M15 13c0 5 3 3 5 6"/>']]
  };

  // apre e chiude i menu; choose(strumento, valore) e current(strumento) li dà editor.js
  // i biomi tra cui scegliere nel menu di "Aggiungi terra": [bioma, chiave del nome, pennello da cui prendere il disegno]
  // e l'acqua tra cui scegliere in "Aggiungi mare" (gli stessi colori del suo pennello)
  M.SEAS = ["w_sea", "w_deep", "w_clear", "w_ice", "w_murk", "w_lava"];
  // stesso ordine di Dipingi terra: i più comuni per primi
  M.BIOMES = ["meadow", "woodland", "beach", "sand", "snow", "tundra", "savanna", "steppe", "arid", "volcanic", "corrupt"].map(function (k) { return [k, k]; });

  // queste scelte non stanno in un menu ma nel pannello di fronte allo strumento (rail-panels.js)
  var DOCKED = { land: 1, sea: 1, river: 1 };
  M.docked = []; // chi ridisegna le scelte del pannello

  // costruisce le varianti di terra, mare e fiume nel loro livello del pannello (gli elementi hanno il loro, elements.js)
  M.variantMenus = function (api) {
    Object.keys(DOCKED).forEach(function (tool) {
      var menu = document.getElementById("mg-v-" + tool);
      menu.setAttribute("role", "radiogroup");
      var biomes = tool === "land" ? M.BIOMES.map(function (b) { return [b[0], b[1], "", "biome"]; })
        : tool === "sea" ? M.SEAS.map(function (k) { return [k, k, "", "water"]; }) : [];
      M.VARIANTS[tool].concat(biomes).forEach(function (v) {
        var set = v[3] || tool; // la forma della costa, il bioma della terra o l'acqua del mare
        var b = menu.appendChild(document.createElement("button"));
        b.type = "button";
        b.className = "mg__pal";
        b.setAttribute("role", "radio");
        b.setAttribute("data-kind", v[0]);
        b.setAttribute("data-var", set + ":" + v[0]);
        b.setAttribute("data-set", set);
        b.setAttribute("data-i18n-label", "mg." + v[1]);
        b.innerHTML = ((set === "water" ? M.iconFor(v[0], "") : M.iconFor(set, v[0])) || '<svg viewBox="0 0 24 24" aria-hidden="true">' + v[2] + '</svg>') + '<span class="mg__lbl" aria-hidden="true"></span>';
        b.addEventListener("click", function (e) {
          e.stopPropagation();
          api.choose(tool, v[0], set);
        });
      });
      M.docked.push(function () {
        Array.prototype.forEach.call(menu.querySelectorAll("[data-kind]"), function (b) {
          b.setAttribute("aria-checked", b.getAttribute("data-kind") === api.current(b.getAttribute("data-set")) ? "true" : "false");
          b.querySelector(".mg__lbl").textContent = api.text(b.getAttribute("data-i18n-label"));
        });
      });
    });
  };
})(window.TFS_MAP);
