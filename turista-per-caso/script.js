/* Turista per caso sul computer: l'ingresso, il mappamondo (globo.js) e la cartina dei paesi (paese.js). */

(function () {
  if (window.TFS_DEVICE.isMobile) return; // in verticale ci pensa phone.js

  function el(id) { return document.getElementById(id); }
  var page = el("page"), entered = false;
  var globe = window.TFS_GLOBO({ holder: el("tp-ui"), globe: el("tp-globe"), canvas: el("tp-canvas"), label: el("tp-label") });

  function enter() {
    if (entered) return;
    entered = true;
    page.classList.add("is-entered");
    document.body.classList.add("is-entered");
    globe.start();
  }
  page.addEventListener("click", enter);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { globe.back(); return; }
    if (e.key !== "Enter" || entered) return;
    if (e.target.closest && e.target.closest(".lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]")) return;
    e.preventDefault();
    enter();
  });
  window.addEventListener("resize", function () { if (entered) globe.resize(); });
})();
