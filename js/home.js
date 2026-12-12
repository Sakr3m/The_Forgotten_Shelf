/* Logica della home: lucine, controllo dispositivo e transizione verso il menu */

(function () {
  var cfg = window.TFS_CONFIG;
  var home = document.getElementById("home");
  var menu = document.getElementById("menu");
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

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Con "meno animazioni" attivo niente lucine e transizione istantanea
  var fadeMs = reduceMotion ? 0 : cfg.transition.fadeMs;
  var gapMs = reduceMotion ? 0 : cfg.transition.gapMs;
  document.documentElement.style.setProperty("--fade-ms", fadeMs + "ms");

  var stopSparkles = null;
  if (!reduceMotion) {
    stopSparkles = window.TFS_startSparkles(
      document.getElementById("sparkles"),
      document.getElementById("home-title"),
      cfg.sparkles
    );
  }

  var entered = false;

  // Fade-out di titolo e hint, pausa a schermo vuoto, poi compare il menu
  function enter() {
    if (entered) return;
    entered = true;
    home.classList.add("is-leaving");

    window.setTimeout(function () {
      if (stopSparkles) stopSparkles();
      home.hidden = true;
      menu.hidden = false;
      void menu.offsetWidth; // forza il reflow così il fade-in parte davvero
      menu.classList.add("is-visible");

      var first = menu.querySelector(".menu-button");
      if (first) first.focus({ preventScroll: true });
    }, fadeMs + gapMs);
  }

  home.addEventListener("click", enter);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      enter();
    }
  });
})();
