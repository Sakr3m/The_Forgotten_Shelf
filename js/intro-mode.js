/* Pallino della home: accende e spegne l'esperienza dell'intro (buio, torcia, scaffaliera: js/shelf.js).
   Finché config.js ha intro.ready = false il pallino resta barrato per tutti: per accenderla serve ogni volta la password
   (la stessa delle sezioni nascoste, js/others.js). Spegnerla è libero; accesa resta tale anche ricaricando la pagina.
   Quando sarà pubblica (ready = true): mai vista è accesa e dopo la prima volta si spegne da sola; riaccesa dal
   visitatore resta accesa finché non la spegne lui. La scelta si ricorda nel browser. Va caricato prima di js/home.js. */

(function () {
  var KEY = "tfs.intro"; // niente = mai vista; "off"; "on" (riaccesa a mano)
  var OPEN = "tfs.introKey"; // "1" = sbloccata con la password
  var ready = !!window.TFS_CONFIG.intro.ready;
  var button = document.getElementById("home-mode");
  var saved = null, unlocked = false, changed = null;
  try {
    saved = window.localStorage.getItem(KEY);
    unlocked = window.localStorage.getItem(OPEN) === "1";
  } catch (e) { /* ignora */ }

  function allowed() { return ready || unlocked; }
  function isOn() { return allowed() && saved !== "off"; }
  function paint() {
    button.classList.toggle("is-disabled", !allowed());
    button.setAttribute("aria-pressed", isOn() ? "true" : "false");
  }
  function save(next) {
    saved = next;
    try { window.localStorage.setItem(KEY, next); } catch (e) { /* ignora */ }
    paint();
  }
  function set(on) {
    save(on ? "on" : "off");
    if (changed) changed(on);
  }

  ["aria-disabled", "aria-hidden", "tabindex"].forEach(function (a) { button.removeAttribute(a); });
  button.setAttribute("data-i18n-label", "sf.mode");
  button.setAttribute("aria-label", window.TFS_T("sf.mode"));
  button.addEventListener("click", function () {
    // spegnere è libero; finché non è pubblica, per accenderla la password serve ogni volta
    if (isOn() || ready) { set(!isOn()); return; }
    if (!window.TFS_ASK_PASS) return;
    window.TFS_ASK_PASS(button, function () {
      unlocked = true;
      try { window.localStorage.setItem(OPEN, "1"); } catch (e) { /* ignora */ }
      set(true);
    });
  });
  paint();

  window.TFS_INTRO = {
    isOn: isOn,
    onChange: function (cb) { changed = cb; },
    // esperienza finita (o saltata): la prima volta si spegne da sola; se l'ha riaccesa il visitatore resta com'è
    done: function () { if (ready && saved === null) save("off"); }
  };
})();
