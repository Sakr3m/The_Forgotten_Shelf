/* Turista per caso in verticale (telefono e tablet; la parte comune è ../js/phone.js). Il mappamondo e la cartina dei
   paesi sono gli stessi del computer (globo.js, paese.js): qui cambiano solo posti e misure (phone.css). */

(function () {
  "use strict";

  var ui = window.TFS_PHONE_UI({ welcome: "tp-welcome", sign: "#tp-sign", hint: ".tp__hint-box", title: "menu.tourist", store: "tfs.tp" });
  if (!ui) return;

  // niente aereo: il nome è già scritto
  var sign = document.getElementById("tp-sign");
  sign.setAttribute("data-i18n", "menu.tourist");
  sign.textContent = window.TFS_T("menu.tourist") || "";

  var stage = ui.el("div", { id: "tp-stage", "class": "tp" }, ui.root);
  var globeBox = document.getElementById("tp-globe");
  stage.appendChild(globeBox);
  var help = document.querySelector(".tp__help");
  help.setAttribute("data-i18n", "tp.touch");
  help.textContent = window.TFS_T("tp.touch") || help.textContent;
  stage.appendChild(help);

  var globe = window.TFS_GLOBO({ holder: stage, globe: globeBox, canvas: document.getElementById("tp-canvas"), label: document.getElementById("tp-label") });
  var started = false;
  ui.root.querySelector(".ph-intro").addEventListener("click", function () {
    if (started || !ui.root.classList.contains("is-in")) return;
    started = true;
    globe.start();
  });
  window.addEventListener("resize", function () { if (started) globe.resize(); });

  // il tasto "indietro" del telefono fa un passo alla volta (scheda, vista intera, cartina) invece di lasciare la pagina
  var pushed = false;
  new MutationObserver(function () {
    var open = stage.classList.contains("has-country");
    if (open && !pushed) { pushed = true; window.history.pushState({ tp: 1 }, ""); }
    else if (!open && pushed) { pushed = false; window.history.back(); }
  }).observe(stage, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("popstate", function () {
    if (!pushed) return;
    globe.back();
    if (stage.classList.contains("has-country")) window.history.pushState({ tp: 1 }, "");
    else pushed = false;
  });
})();
