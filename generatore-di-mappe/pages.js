/* Generatore di mappe: le schede della colonna di Genera. Regole (il loro pulsante) e Scarica immagine (il suo)
   prendono il posto di Riquadro, Territorio ed Elementi; una sola alla volta. */

(function () {
  "use strict";
  if (window.TFS_DEVICE.isMobile && !window.TFS_DEVICE.isPhone) return; // PC e versione verticale (phone.js)

  var E = window.TFS_MAP_ED;
  var column = document.querySelector(".mg__opts--left");
  var main = document.getElementById("mg-page-main");
  var TABS = [["mg-rules", "mg-page-rules"], ["mg-png", "mg-page-export"]].map(function (t) {
    return { button: document.getElementById(t[0]), page: document.getElementById(t[1]) };
  });
  var open = null, busy = false;

  // le schede si scambiano con una dissolvenza: 0,25 s in uscita e 0,25 s in entrata
  TABS.forEach(function (tab) {
    tab.button.addEventListener("click", function () {
      if (busy) return;
      busy = true;
      open = open === tab ? null : tab;
      TABS.forEach(function (t) { t.button.setAttribute("aria-pressed", t === open ? "true" : "false"); });
      column.classList.add("is-fading");
      window.setTimeout(function () {
        main.hidden = !!open;
        TABS.forEach(function (t) { t.page.hidden = t !== open; });
        document.dispatchEvent(new CustomEvent("mg:page"));
        void column.offsetWidth;
        column.classList.remove("is-fading");
        busy = false;
      }, 250);
    });
  });

  // ---------- l'immagine da scaricare ----------
  var go = document.getElementById("mg-export-go"), name = document.getElementById("mg-val-export");
  function say() { name.textContent = E.text(go.getAttribute("data-i18n-label")); }
  function hush() { name.textContent = ""; }
  go.addEventListener("mouseenter", say);
  go.addEventListener("focus", say);
  go.addEventListener("mouseleave", hush);
  go.addEventListener("blur", hush);
  go.addEventListener("click", function () {
    var M = window.TFS_MAP;
    M.say("mg.exportBusy", true);
    window.setTimeout(function () { // prima si vede l'avviso, poi si dipinge
      E.exportImage(function (ok) { M.say(ok ? "" : "mg.exportFail"); });
    }, 60);
  });
})();
