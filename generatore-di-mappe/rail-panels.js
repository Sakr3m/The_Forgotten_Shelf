/* Banco di lavoro: le scelte dello strumento in mano stanno nella colonna opposta, dove non ci sono altri pallini.
   Ogni pannello è fatto di livelli (.mg__level, con data-for che dice per quali strumenti); qui si decide quali mostrare. */

(function () {
  "use strict";
  if (window.TFS_DEVICE.isMobile) return;

  var M = window.TFS_MAP, E = window.TFS_MAP_ED, page = document.querySelector(".mg");
  var panel = document.getElementById("mg-panel");
  var levels = Array.prototype.slice.call(panel.querySelectorAll(".mg__level"));
  var GROUNDS = ["meadow", "woodland", "snow", "sand", "arid"];
  var OPENERS = { "mg-water": "water", "mg-ground": "ground", "mg-decor": "decor", "mg-time": "time", "mg-layers": "layers" };
  var section = "", shown = "", tool = "", fading = 0;

  function sectionOf(t) {
    if (GROUNDS.indexOf(t) >= 0) return "ground";
    if (t.indexOf("w_") === 0) return "water";
    return ["land", "sea", "river", "road", "erase"].indexOf(t) >= 0 ? t : "";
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
    page.classList.toggle("has-tall", shown === "water" || shown === "ground");
  }
  // cambiando pannello quello vecchio svanisce (0,25 s) e il nuovo compare (0,25 s)
  function show() {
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

  // il clic sulla colonna degli strumenti apre il pannello di quel pulsante (anche se lo strumento era già in mano)
  document.getElementById("mg-rail").addEventListener("click", function (e) {
    var b = e.target.closest(".mg__set > button, .mg__group > button");
    if (!b) return;
    var own = OPENERS[b.id];
    if (own === "water" || own === "ground") {
      // si riprende l'ultimo colore usato e si è subito pronti a dipingere
      var last = E.opts()[own === "water" ? "lastWater" : "lastGround"];
      document.querySelector('#mg-panel [data-value="' + last + '"]').click();
      section = own;
    } else if (own) section = own;
    else section = sectionOf(b.getAttribute("data-value") || "");
    show();
  });
  ["mg-edit", "mg-done"].forEach(function (id) {
    document.getElementById(id).addEventListener("click", function () { section = ""; });
  });

  // ---------- il bioma: un pallino che apre a ventaglio i cinque terreni della terra nuova ----------
  var land = document.getElementById("mg-v-land");
  var petals = Array.prototype.slice.call(land.querySelectorAll('[data-set="biome"]'));
  var wrap = document.createElement("div"), closing = 0;
  wrap.className = "mg__bwrap";
  var head = wrap.appendChild(document.createElement("button"));
  head.type = "button";
  head.className = "mg__pal";
  head.id = "mg-biome";
  head.setAttribute("data-i18n-label", "mg.biome");
  head.setAttribute("aria-expanded", "false");
  petals.forEach(function (b) { b.classList.add("mg__petal"); wrap.appendChild(b); });
  // sta nella colonna verso la mappa, così il ventaglio non copre gli altri pallini
  land.insertBefore(wrap, land.querySelector('[data-kind="rocks"]'));

  function fan(v) {
    window.clearTimeout(closing);
    wrap.classList.toggle("is-open", v);
    head.setAttribute("aria-expanded", v ? "true" : "false");
  }
  // con Informazioni acceso il passaggio del mouse serve alla nuvoletta: il ventaglio si apre col clic, come gli altri menu
  wrap.addEventListener("mouseenter", function () { if (!document.body.classList.contains("is-info") || wrap.classList.contains("is-open")) fan(true); });
  wrap.addEventListener("mouseleave", function () { closing = window.setTimeout(function () { fan(false); }, 350); });
  wrap.addEventListener("focusin", function (e) { if (e.target.matches(":focus-visible")) fan(true); });
  wrap.addEventListener("focusout", function (e) { if (!wrap.contains(e.relatedTarget)) fan(false); });
  head.addEventListener("click", function () { fan(true); });
  petals.forEach(function (b) { b.addEventListener("click", function () { fan(false); }); });

  // il pallino chiuso mostra il bioma scelto
  M.docked.push(function () {
    var chosen = petals.filter(function (b) { return b.getAttribute("data-kind") === E.opts().biome; })[0] || petals[0];
    var name = head.querySelector(".mg__lbl");
    var icon = chosen.firstElementChild.outerHTML;
    if (head.getAttribute("data-kind-shown") !== chosen.getAttribute("data-kind")) {
      head.innerHTML = icon + '<span class="mg__lbl" aria-hidden="true">' + (name ? name.textContent : "") + "</span>";
      head.setAttribute("data-kind-shown", chosen.getAttribute("data-kind"));
    }
    head.querySelector(".mg__lbl").textContent = window.TFS_T("mg.biome");
  });

  document.addEventListener("tfs:lang", function () { window.setTimeout(show, 0); });
  document.addEventListener("mg:map", function () { window.setTimeout(show, 0); });
  M.railSync(E.opts());
})();
