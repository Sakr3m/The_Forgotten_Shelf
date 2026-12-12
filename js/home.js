/* Logica della home */

(function () {
  var cfg = window.TFS_CONFIG;
  var home = document.getElementById("home");
  var errorBox = document.getElementById("device-error");

  // Solo desktop: da mobile si mostra l'errore e basta
  if (window.TFS_DEVICE.isMobile) {
    document.getElementById("device-error-title").textContent = cfg.deviceError.title;
    document.getElementById("device-error-text").textContent = cfg.deviceError.text;
    home.hidden = true;
    errorBox.hidden = false;
    return;
  }

  document.getElementById("home-hint").textContent = cfg.home.hint;

  // Lucine (non partono se l'utente ha chiesto meno animazioni)
  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!reduceMotion) {
    window.TFS_startSparkles(
      document.getElementById("sparkles"),
      document.getElementById("home-title"),
      cfg.sparkles
    );
  }

  // Click sulla home: porta all'interfaccia con i pulsanti, quando esisterà
  home.addEventListener("click", function () {
    if (cfg.menuPage) {
      window.location.href = cfg.menuPage;
    }
  });
})();
