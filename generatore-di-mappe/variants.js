/* Generatore di mappe: le varianti di alcuni strumenti (coste della terra e del mare, tipi di montagna, bosco, vulcano...).
   Passando col mouse sul pulsante si apre il menu con le varianti; il clic sul pulsante usa l'ultima scelta.
   editor.js tiene la scelta (opts.v_<strumento>), painted.js e painted-stamps.js la disegnano. */

window.TFS_MAP = window.TFS_MAP || {};

(function (M) {
  var ROUND = '<circle cx="12" cy="12" r="8"/>';
  var PEAK = '<path d="M2 20L12 4l10 16z"/>';
  // strumento -> [valore, chiave del nome, chiave della nuvoletta, disegno]; il primo è quello di partenza
  M.VARIANTS = {
    land: [
      ["jagged", "vJagged", '<path d="M4 8l3-1 1-4 4 3 5-3 0 5 4 2-4 3 2 6-6-2-3 4-2-5-5 0 2-4z"/>'],
      ["round", "vRound", ROUND],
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
    realm: [
      ["auto", "vAuto", '<path d="M4 20L15 9M17 3v4M15 5h4M20 11v3M18.500 12.500h3M9 4v3M7.500 5.500h3"/>'],
      ["r1", "vRed", '<circle cx="12" cy="12" r="8" fill="#be342c" stroke="none"/>'],
      ["r2", "vBlue", '<circle cx="12" cy="12" r="8" fill="#345cbe" stroke="none"/>'],
      ["r3", "vGold", '<circle cx="12" cy="12" r="8" fill="#deac28" stroke="none"/>'],
      ["r4", "vGreen", '<circle cx="12" cy="12" r="8" fill="#3a8c42" stroke="none"/>'],
      ["r5", "vPurple", '<circle cx="12" cy="12" r="8" fill="#8042a6" stroke="none"/>'],
      ["r6", "vOrange", '<circle cx="12" cy="12" r="8" fill="#e07024" stroke="none"/>'],
      ["r0", "vNoRealm", '<circle cx="12" cy="12" r="8"/><path d="M6 18L18 6"/>']],
    river: [
      ["plain", "vRiver", '<path d="M14 3c-6 4 4 6-2 10s-1 6-3 8"/>'],
      ["delta", "vDelta", '<path d="M12 3c-4 4 3 6 0 10M12 13l-6 8M12 13v8M12 13l6 8"/>'],
      ["lake", "vLake", '<ellipse cx="12" cy="7" rx="7" ry="4"/><path d="M12 11c-4 4 3 5-1 10"/>']],
    bridge: [
      ["stone", "vStone", '<path d="M2 17c4-11 16-11 20 0M7 17c2-5 8-5 10 0M2 10h20"/>'],
      ["wood", "vWood", '<path d="M2 11h20M2 15h20M6 11v10M12 11v10M18 11v10"/>'],
      ["rope", "vRope", '<path d="M4 6v13M20 6v13M4 8c5 8 11 8 16 0M4 13c5 7 11 7 16 0M9 14v4M15 14v4"/>']],
    volcano: [
      ["active", "vActive", '<path d="M3 20l6-11h6l6 11zM12 6V2M8 6L6 3M16 6l2-3"/>'],
      ["dormant", "vDormant", '<path d="M3 20l6-11 3 2 3-2 6 11z"/>']]
  };

  // apre e chiude i menu; choose(strumento, valore) e current(strumento) li dà editor.js
  // i biomi tra cui scegliere nel menu di "Aggiungi terra": [bioma, chiave del nome, pennello da cui prendere il disegno]
  M.BIOMES = [["meadow", "meadow"], ["woodland", "woodland"], ["sand", "sand"], ["beach", "beach"], ["arid", "arid"], ["snow", "snow"]];

  // queste scelte non stanno in un menu ma nel pannello di fronte allo strumento (rail-panels.js)
  var DOCKED = { land: 1, sea: 1, river: 1 };
  M.docked = []; // chi ridisegna le scelte del pannello

  M.variantMenus = function (api) {
    var rail = document.getElementById("mg-rail");
    var menus = {}, open = "", closing = 0, opening = 0;
    function close() {
      window.clearTimeout(closing);
      window.clearTimeout(opening);
      if (open) menus[open].hidden = true;
      open = "";
    }
    function later() {
      window.clearTimeout(opening);
      window.clearTimeout(closing);
      closing = window.setTimeout(close, 350);
    }
    function show(tool, button) {
      window.clearTimeout(closing);
      if (open && open !== tool) menus[open].hidden = true;
      open = tool;
      var menu = menus[tool];
      menu.hidden = false;
      Array.prototype.forEach.call(menu.children, function (b) {
        b.setAttribute("aria-checked", b.getAttribute("data-kind") === api.current(b.getAttribute("data-set")) ? "true" : "false");
        b.querySelector(".mg__lbl").textContent = api.text(b.getAttribute("data-i18n-label"));
      });
      var at = button.getBoundingClientRect(), base = menu.parentNode.getBoundingClientRect(), east = at.left + at.width / 2 > window.innerWidth / 2; // si apre sempre verso la mappa
      var under = !!button.closest("#mg-fly"); // nella griglia degli elementi il menu scende sotto il pulsante, a fianco degli altri strumenti
      var row = button.closest(".mg__set"), edge = row ? row.getBoundingClientRect() : at;
      var x = under ? at.left + at.width / 2 - menu.offsetWidth / 2 : east ? edge.left - menu.offsetWidth - 5 : edge.right + 15;
      var y = under ? at.bottom : at.top + at.height / 2 - menu.offsetHeight / 2;
      menu.style.left = Math.round(x - base.left) + "px";
      menu.style.top = Math.round(Math.min(y, window.innerHeight - 30 - menu.offsetHeight) - base.top) + "px";
    }
    Object.keys(M.VARIANTS).forEach(function (tool) {
      var button = document.querySelector('.mg__rail [data-value="' + tool + '"]');
      var dock = DOCKED[tool] && document.getElementById("mg-v-" + tool);
      var menu = dock || (menus[tool] = button.closest(".mg__rail").appendChild(document.createElement("div")));
      if (!dock) {
        menu.className = "mg__fly mg__vars";
        menu.hidden = true;
      }
      menu.setAttribute("role", "radiogroup");
      var biomes = tool !== "land" ? [] : M.BIOMES.map(function (b) {
        return [b[0], b[1], "", "biome"];
      });
      var all = M.VARIANTS[tool].concat(biomes);
      if (!dock) { // mai più di 4 per fila
        menu.style.gridTemplateColumns = "repeat(" + Math.min(all.length, 4) + ", calc(100 * var(--v)))";
        if (all.length > 4) menu.setAttribute("data-many", "");
      }
      all.forEach(function (v) {
        var set = v[3] || tool; // la forma della costa o il bioma
        var b = menu.appendChild(document.createElement("button"));
        b.type = "button";
        b.className = "mg__pal";
        b.setAttribute("role", "radio");
        b.setAttribute("data-kind", v[0]);
        b.setAttribute("data-var", set + ":" + v[0]);
        b.setAttribute("data-set", set);
        b.setAttribute("data-i18n-label", "mg." + v[1]);
        b.innerHTML = (M.iconFor(set === tool ? tool : set, v[0]) || '<svg viewBox="0 0 24 24" aria-hidden="true">' + v[2] + '</svg>') + '<span class="mg__lbl" aria-hidden="true"></span>';
        b.addEventListener("click", function (e) {
          e.stopPropagation();
          close();
          api.choose(tool, v[0], set);
        });
      });
      if (dock) {
        M.docked.push(function () {
          Array.prototype.forEach.call(menu.querySelectorAll("[data-kind]"), function (b) {
            b.setAttribute("aria-checked", b.getAttribute("data-kind") === api.current(b.getAttribute("data-set")) ? "true" : "false");
            b.querySelector(".mg__lbl").textContent = api.text(b.getAttribute("data-i18n-label"));
          });
        });
        return;
      }
      [button, menu].forEach(function (el) {
        // nella griglia il menu aspetta un attimo: passando sopra per andare altrove non si apre
        el.addEventListener("mouseenter", function () {
          window.clearTimeout(opening);
          // nella griglia, o con un altro menu aperto, si aspetta un attimo: per arrivarci si passa sopra i pulsanti vicini
          var busy = button.closest("#mg-fly") || (open && open !== tool);
          if (el === menu || !busy) show(tool, button);
          else opening = window.setTimeout(function () { show(tool, button); }, 250);
        });
        el.addEventListener("mouseleave", function () { window.clearTimeout(opening); later(); });
        el.addEventListener("focusin", function () { show(tool, button); });
        el.addEventListener("focusout", later);
      });
    });
    return close;
  };
})(window.TFS_MAP);
