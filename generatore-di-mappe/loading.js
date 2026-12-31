/* Generatore di mappe: mentre la mappa si prepara, al centro gira la rosa dei venti. Generare tiene occupata la pagina:
   la rosa gira lo stesso perché si anima la sola rotazione, che il browser porta avanti per conto suo. */

(function () {
  "use strict";
  if (window.TFS_DEVICE.isMobile && !window.TFS_DEVICE.isPhone) return; // PC e versione verticale (phone.js)

  var M = window.TFS_MAP;
  var stage = document.getElementById("mg-frame").parentNode;
  var rose = document.createElement("div");
  rose.className = "mg__loading";
  rose.setAttribute("aria-hidden", "true");
  rose.innerHTML = '<span><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6"/><path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z"/></svg></span>';
  stage.appendChild(rose);

  M.loading = function (on) { stage.classList.toggle("is-loading", on); };

  // prima si vede la rosa, poi si fa il lavoro; sparisce quando la mappa è sullo schermo (mai per meno di mezzo secondo)
  var busy = false;
  M.busy = function (work) {
    if (busy) return;
    busy = true;
    M.loading(true);
    var since = performance.now();
    function end() {
      window.setTimeout(function () { busy = false; M.loading(false); }, Math.max(0, 500 - (performance.now() - since)));
    }
    window.requestAnimationFrame(function () {
      window.setTimeout(function () {
        try { work(); } finally {
          window.requestAnimationFrame(function () { window.requestAnimationFrame(end); });
        }
      }, 30);
    });
  };
})();
