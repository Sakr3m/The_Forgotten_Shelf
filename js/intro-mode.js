/* Pallino della home: accende e spegne l'esperienza dell'intro (buio, torcia, scaffaliera: ancora da costruire).
   - mai vista: è accesa; vista per intero (o saltata), si spegne da sola;
   - riaccesa dal visitatore: resta accesa a ogni visita, finché non la spegne lui.
   Finché config.js ha intro.ready = false il pallino resta spento e barrato e l'intro non parte.
   La scelta si ricorda nel browser. Va caricato prima di js/home.js. */

(function () {
  var KEY = "tfs.intro"; // niente = mai vista; "off"; "on" (riaccesa a mano)
  var ready = !!window.TFS_CONFIG.intro.ready;
  var button = document.getElementById("home-mode");
  var saved = null;
  try { saved = window.localStorage.getItem(KEY); } catch (e) { /* ignora */ }

  function isOn() { return ready && saved !== "off"; }
  function paint() { button.setAttribute("aria-pressed", isOn() ? "true" : "false"); }
  function save(next) {
    saved = next;
    try { window.localStorage.setItem(KEY, next); } catch (e) { /* ignora */ }
    paint();
  }

  if (ready) {
    button.classList.remove("is-disabled");
    ["aria-disabled", "aria-hidden", "tabindex"].forEach(function (a) { button.removeAttribute(a); });
    button.addEventListener("click", function () { save(isOn() ? "off" : "on"); });
  }
  paint();

  window.TFS_INTRO = {
    isOn: isOn,
    // esperienza finita (o saltata): la prima volta si spegne da sola; se l'ha riaccesa il visitatore resta com'è
    done: function () { if (ready && saved === null) save("off"); }
  };
})();
