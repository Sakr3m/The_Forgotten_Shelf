/* Ingresso della pagina "Impaginazione manga": i due pallini (Storyboard, Manga) fanno svanire il benvenuto. */
(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.style.setProperty("--fade-ms", (reduceMotion ? 0 : window.TFS_CONFIG.transition.fadeMs) + "ms");

  var page = document.getElementById("page");
  var entered = false;

  Array.prototype.forEach.call(document.querySelectorAll("[data-enter]"), function (b) {
    b.addEventListener("click", function () {
      if (entered) return;
      entered = true;
      page.classList.add("is-entered");
      document.body.classList.add("is-entered");
      window.TFS_MANGA_ED.enter(b.getAttribute("data-enter"));
    });
  });
})();
