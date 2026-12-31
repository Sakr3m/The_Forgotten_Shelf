/* Agenda con il dito: senza il passaggio del mouse i tasti di un promemoria (sposta, ripeti, elimina) sarebbero invisibili
   ma premibili. Toccando lo schermo si mostrano; con mouse o penna tornano a comparire solo passandoci sopra. */
(function () {
  if (window.TFS_DEVICE.isMobile && !window.TFS_DEVICE.isPhone) return; // PC e versione verticale (phone.js)

  var page = document.getElementById("page");
  var hidden = false; // il tocco è arrivato su un tasto che non si vedeva ancora
  var tapped = false; // l'ultimo tocco era del dito
  function finger(v) { page.classList.toggle("is-finger", v); }

  finger(window.matchMedia("(hover: none)").matches);
  document.addEventListener("pointerdown", function (e) {
    hidden = false;
    tapped = e.pointerType === "touch";
    if (!tapped) return;
    hidden = !page.classList.contains("is-finger") && !!e.target.closest(".ag__mv, .ag__when, .ag__rep, .ag__del");
    finger(true);
  }, true);
  document.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "touch" && !window.matchMedia("(hover: none)").matches) finger(false);
  }, true);
  // il dito non ha il passaggio del mouse: un tocco su un'anta laterale la allarga, un tocco altrove la richiude
  document.addEventListener("click", function (e) {
    var door = tapped && e.target.closest(".ag__door--side");
    Array.prototype.forEach.call(document.querySelectorAll(".ag__door--side"), function (d) { d.classList.toggle("is-open", d === door); });
  }, true);
  // il primo tocco su un tasto nascosto lo mostra soltanto
  document.addEventListener("click", function (e) {
    if (hidden) { e.stopPropagation(); e.preventDefault(); }
    hidden = false;
  }, true);
})();
