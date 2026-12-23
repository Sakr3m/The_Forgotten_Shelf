/* Agenda con il dito: senza il passaggio del mouse i tasti di un promemoria (sposta, ripeti, elimina) sarebbero invisibili
   ma premibili. Toccando lo schermo si mostrano; con mouse o penna tornano a comparire solo passandoci sopra. */
(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var page = document.getElementById("page");
  var hidden = false; // il tocco è arrivato su un tasto che non si vedeva ancora
  function finger(v) { page.classList.toggle("is-finger", v); }

  finger(window.matchMedia("(hover: none)").matches);
  document.addEventListener("pointerdown", function (e) {
    hidden = false;
    if (e.pointerType !== "touch") return;
    hidden = !page.classList.contains("is-finger") && !!e.target.closest(".ag__mv, .ag__rep, .ag__del");
    finger(true);
  }, true);
  document.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "touch" && !window.matchMedia("(hover: none)").matches) finger(false);
  }, true);
  // il primo tocco su un tasto nascosto lo mostra soltanto
  document.addEventListener("click", function (e) {
    if (hidden) { e.stopPropagation(); e.preventDefault(); }
    hidden = false;
  }, true);
})();
