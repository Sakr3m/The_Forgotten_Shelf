/* Ingresso della pagina "Impaginazione manga": un clic fa svanire il benvenuto ed entrare la schermata di base. */
(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.style.setProperty("--fade-ms", (reduceMotion ? 0 : window.TFS_CONFIG.transition.fadeMs) + "ms");

  var page = document.getElementById("page");
  var entered = false;

  function enter() {
    if (entered) return;
    entered = true;
    page.classList.add("is-entered");
    document.body.classList.add("is-entered");
    window.TFS_MANGA_ED.enter();
  }
  page.addEventListener("click", function (e) {
    if (!e.target.closest(".lang, .music, .round-link, .wall, button, a, input")) enter();
  });
  document.addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && !e.target.closest("button, a, input, textarea")) enter();
  });
})();
