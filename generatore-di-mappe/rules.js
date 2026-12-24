/* Generatore di mappe: le regole di Genera (mare, monti, boschi, paesi, clima) e il codice mappa.
   Il pulsante in Personalizzazione mette le regole al posto di Riquadro, Territorio ed Elementi. */

(function () {
  "use strict";
  if (window.TFS_DEVICE.isMobile) return;

  var M = window.TFS_MAP, api = M.rulesApi;
  var SHAPES = ["wide", "square", "tall"], TYPES = ["continent", "peninsula", "island", "archipelago"];
  var button = document.getElementById("mg-rules");
  var column = document.querySelector(".mg__opts--left");
  var main = document.getElementById("mg-page-main"), rules = document.getElementById("mg-page-rules");
  var code = document.getElementById("mg-code"), said = document.getElementById("mg-code-said");
  var sliders = Array.prototype.slice.call(rules.querySelectorAll("input[data-rule]"));
  var open = false, busy = false, hush = 0;

  function gen() { return M.rules(api.opts().gen); }
  function mapCode() {
    var o = api.opts(), g = gen();
    return "TFS9-" + SHAPES.indexOf(o.shape) + TYPES.indexOf(o.type) + M.CONTENTS.indexOf(o.content) + "-" +
      (api.seed() >>> 0).toString(36).toUpperCase() + "-" + M.RULES.map(function (k) { return g[k] * 2 + 4; }).join("");
  }
  function readCode(text) {
    // TFS9: nove livelli (cifre 0-8). I codici di prima (TFS, cifre 0-4) si leggono ancora
    var m = /^\s*TFS(9?)-([0-2])([0-3])([0-3])-([0-9A-Z]{1,7})-([0-8]{5})\s*$/i.exec(text);
    if (!m || (!m[1] && /[5-8]/.test(m[6]))) return null;
    var rule = {};
    M.RULES.forEach(function (k, i) { rule[k] = m[1] ? (+m[6][i] - 4) / 2 : +m[6][i] - 2; });
    return { seed: parseInt(m[5], 36), change: { shape: SHAPES[+m[2]], type: TYPES[+m[3]], content: M.CONTENTS[+m[4]], gen: rule } };
  }

  function show() {
    var g = gen();
    sliders.forEach(function (s) {
      var k = s.getAttribute("data-rule");
      s.value = String(g[k] * 2);
      s.parentNode.querySelector(".mg__rulev").textContent = api.text("mg.level." + (g[k] * 2 + 4));
    });
    if (document.activeElement !== code && api.seed() !== undefined) code.value = mapCode();
  }
  function say(key) {
    window.clearTimeout(hush);
    said.textContent = api.text(key);
    hush = window.setTimeout(function () { said.textContent = ""; }, 2500);
  }

  // le due schede si scambiano con una dissolvenza: 0,25 s in uscita e 0,25 s in entrata
  button.addEventListener("click", function () {
    if (busy) return;
    busy = true;
    open = !open;
    button.setAttribute("aria-pressed", open ? "true" : "false");
    column.classList.add("is-fading");
    window.setTimeout(function () {
      main.hidden = open;
      rules.hidden = !open;
      show();
      void column.offsetWidth;
      column.classList.remove("is-fading");
      busy = false;
    }, 250);
  });

  sliders.forEach(function (s) {
    var k = s.getAttribute("data-rule");
    s.addEventListener("input", function () {
      s.parentNode.querySelector(".mg__rulev").textContent = api.text("mg.level." + (+s.value + 4));
    });
    // lasciando il cursore la stessa mappa si rifà con la regola nuova: si vede subito che cosa cambia
    s.addEventListener("change", function () {
      var next = gen(), before = api.opts().gen;
      next[k] = +s.value / 2;
      api.opts().gen = next;
      api.keep();
      if (api.seed() !== undefined) api.regenerate(api.seed(), {}, show);
      // se si risponde "No" alla richiesta di conferma, la regola resta per la prossima mappa
      if (before === undefined) show();
    });
  });

  document.getElementById("mg-code-copy").addEventListener("click", function () {
    code.value = mapCode();
    code.select();
    var done = function () { say("mg.codeCopied"); };
    if (navigator.clipboard) navigator.clipboard.writeText(code.value).then(done, function () { document.execCommand("copy"); done(); });
    else { document.execCommand("copy"); done(); }
  });
  function load() {
    var found = readCode(code.value);
    if (!found) return say("mg.codeBad");
    code.blur();
    api.regenerate(found.seed, found.change, show);
  }
  // un codice si usa incollandolo nel riquadro, o scrivendolo e premendo Invio
  code.addEventListener("keydown", function (e) { if (e.key === "Enter") load(); });
  code.addEventListener("paste", function () { window.setTimeout(load, 0); });
  document.addEventListener("mg:map", function () { if (open) show(); });
})();
