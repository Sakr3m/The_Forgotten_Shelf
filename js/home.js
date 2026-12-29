/* Logica della home: lucine, controllo dispositivo e transizione verso il menu */

(function () {
  var cfg = window.TFS_CONFIG;
  var home = document.getElementById("home");
  var menu = document.getElementById("menu");
  var errorBox = document.getElementById("device-error");

  // Solo desktop: da mobile si mostra l'errore e basta (il testo è tradotto da lang.js)
  if (window.TFS_DEVICE.isMobile) {
    home.hidden = true;
    errorBox.hidden = false;
    return;
  }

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
  function enter(viaKeyboard) {
    if (entered) return;
    entered = true;
    home.classList.add("is-leaving");

    window.setTimeout(function () {
      if (stopSparkles) stopSparkles();
      home.hidden = true;

      // Esperienza dell'intro accesa (js/intro-mode.js): resta il buio, e dopo un po' compare "Salta"
      if (window.TFS_INTRO.isOn()) {
        startShelf();
        return;
      }

      showMenu(viaKeyboard);
    }, fadeMs + gapMs);
  }

  function showMenu(viaKeyboard) {
    menu.hidden = false;
    void menu.offsetWidth; // forza il reflow così il fade-in parte davvero
    menu.classList.add("is-visible");
    document.body.classList.add("is-entered"); // con il menu compaiono anche lettore, pallini, barra e scritta

    // Chi è entrato da tastiera trova già il primo pulsante selezionato
    var first = menu.querySelector(".menu-button");
    if (viaKeyboard && first) first.focus({ preventScroll: true });
  }

  var skip = document.getElementById("intro-skip");
  var skipTimer = 0;
  function hideSkip() {
    window.clearTimeout(skipTimer);
    skip.hidden = true;
  }
  // La scaffaliera (js/shelf.js) parte al buio; "Salta" compare dopo un po', se la luce non è stata trovata
  function startShelf() {
    skipTimer = window.setTimeout(function () { skip.hidden = false; }, cfg.intro.skipMs);
    window.TFS_SHELF.start(function () {
      hideSkip();
      window.TFS_INTRO.done();
    });
  }
  function leaveShelf(viaKeyboard) {
    hideSkip();
    window.TFS_SHELF.stop();
    showMenu(viaKeyboard);
  }
  skip.addEventListener("click", function (e) {
    window.TFS_INTRO.done();
    leaveShelf(e.detail === 0);
  });

  // Pallino premuto a sito già aperto: il menu lascia il posto alla scaffaliera, e viceversa
  window.TFS_INTRO.onChange(function (on) {
    if (!on) { leaveShelf(false); return; }
    menu.classList.remove("is-visible");
    menu.hidden = true;
    if (document.activeElement) document.activeElement.blur();
    startShelf();
  });

  // Selettore lingua, lettore, pallini e barra stanno fuori da #home, quindi i loro click non entrano qui
  home.addEventListener("click", function () { enter(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    // Tasti premuti su un pulsante, link, barra o cursore (selettore lingua, lettore, pallini, barra Muro dei Desideri)
    // servono a quel comando e non fanno entrare nel menu
    if (e.target.closest && e.target.closest(".shelf, .pass, .lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]")) return;
    e.preventDefault();
    enter(true);
  });
})();
