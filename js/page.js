/* Logica comune alle pagine interne: controllo dispositivo (solo desktop), lucine attorno al titolo
   e titolo della scheda del browser nella lingua scelta. */

(function () {
  var cfg = window.TFS_CONFIG;
  var page = document.getElementById("page");
  var title = document.getElementById("page-title");
  var errorBox = document.getElementById("device-error");

  // Solo desktop: da mobile si mostra l'errore e basta (il testo è tradotto da lang.js)
  if (window.TFS_DEVICE.isMobile) {
    page.hidden = true;
    errorBox.hidden = false;
    return;
  }

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!reduceMotion) {
    window.TFS_startSparkles(document.getElementById("sparkles"), title, cfg.sparkles);
  }

  // Scheda del browser: "<titolo pagina> | The Forgotten Shelf", aggiornata al cambio lingua
  function updateTabTitle() {
    document.title = title.textContent + " | The Forgotten Shelf";
  }
  updateTabTitle();
  new MutationObserver(updateTabTitle).observe(title, { childList: true, characterData: true, subtree: true });
})();
