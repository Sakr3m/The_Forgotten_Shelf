/* Logica comune alle pagine interne: controllo dispositivo (solo desktop), lucine attorno al titolo
   e titolo della scheda del browser nella lingua scelta. */

(function () {
  var cfg = window.TFS_CONFIG;
  var page = document.getElementById("page");
  var title = document.getElementById("page-title");
  var errorBox = document.getElementById("device-error");

  // Solo desktop: da mobile si mostra l'errore e basta (il testo è tradotto da lang.js)
  if (window.TFS_DEVICE.isMobile && !window.TFS_DEVICE.isPhone && !window.TFS_DEVICE.isRotate) {
    page.hidden = true;
    errorBox.hidden = false;
    return;
  }

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Le lucine dorate ci sono solo nelle pagine che hanno il canvas #sparkles (le altre hanno effetti propri)
  var sparklesCanvas = document.getElementById("sparkles");
  if (!reduceMotion && sparklesCanvas) {
    window.TFS_startSparkles(sparklesCanvas, title, cfg.sparkles);
  }

  // Scheda del browser: "<titolo pagina> | The Forgotten Shelf", aggiornata al cambio lingua
  function updateTabTitle() {
    var work = window.TFS_WORK; // pagina di una singola opera: la scheda porta il suo titolo
    var name = work ? window.TFS_T(work.titleKey) + (work.subKey ? " - " + window.TFS_T(work.subKey) : "") : title.textContent;
    document.title = name + " | The Forgotten Shelf";
  }
  updateTabTitle();
  new MutationObserver(updateTabTitle).observe(title, { childList: true, characterData: true, subtree: true });
})();
