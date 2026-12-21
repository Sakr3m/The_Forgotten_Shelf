/* Logica solo della pagina "Libri" (controllo dispositivo e titolo della scheda sono in ../js/page.js).
   Il benvenuto è la scritta al centro con "Clicca per entrare". Il click (o Invio/Spazio) le fa svanire
   e comparire il libro, lettore, pallini, barra e "Lavori in corso" (prima c'è solo la lingua). */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var cfg = window.TFS_CONFIG;
  var page = document.getElementById("page");

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.style.setProperty("--fade-ms", (reduceMotion ? 0 : cfg.transition.fadeMs) + "ms");

  var entered = false;

  function enter() {
    if (entered) return;
    entered = true;
    page.classList.add("is-entered");
    document.body.classList.add("is-entered");
  }

  // Vale tutta la pagina (come nella home e in Racconti brevi). Lingua, lettore, pallini e barra stanno fuori da #page.
  page.addEventListener("click", enter);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.closest && e.target.closest(".lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]")) return;
    e.preventDefault();
    enter();
  });

  /* ----- Il libro: si apre e si chiude; il titolo apre il menu (verso l'alto) con cui si sceglie il libro ----- */
  var book = document.getElementById("bk-book");
  var openBtn = document.getElementById("bk-open");
  var closeBtn = document.getElementById("bk-close");
  var nameBtn = document.getElementById("bk-name");
  var menu = document.getElementById("bk-menu");

  function showMenu(show) {
    menu.classList.toggle("is-open", show);
    nameBtn.setAttribute("aria-expanded", show ? "true" : "false");
  }

  function setOpen(open) {
    showMenu(false);
    book.classList.toggle("is-open", open);
    openBtn.tabIndex = open ? -1 : 0;
    nameBtn.tabIndex = open ? -1 : 0;
    closeBtn.tabIndex = open ? 0 : -1;
  }

  // Il nome scelto va sul pulsante e sul frontespizio; la chiave di traduzione lo segue al cambio lingua
  function choose(option) {
    book.setAttribute("data-cover", option.getAttribute("data-cover"));
    [document.getElementById("bk-name-text"), book.querySelector(".bk__leaf-title")].forEach(function (el) {
      el.setAttribute("data-i18n", option.getAttribute("data-key"));
      el.textContent = option.textContent;
    });
    Array.prototype.forEach.call(menu.querySelectorAll(".bk__option"), function (o) {
      o.setAttribute("aria-current", o === option ? "true" : "false");
    });
  }

  setOpen(false);

  // Si apre cliccando ovunque sul libro (pagine comprese) e si richiude allo stesso modo
  book.addEventListener("click", function (e) {
    if (e.target.closest(".bk__picker")) return;
    if (menu.classList.contains("is-open")) { showMenu(false); return; }
    var open = !book.classList.contains("is-open");
    setOpen(open);
    if (e.detail === 0) (open ? closeBtn : openBtn).focus(); // da tastiera il fuoco segue il libro
  });

  nameBtn.addEventListener("click", function () {
    showMenu(!menu.classList.contains("is-open"));
  });

  menu.addEventListener("click", function (e) {
    var option = e.target.closest(".bk__option");
    if (!option) return;
    choose(option);
    showMenu(false);
    nameBtn.focus();
  });

  document.addEventListener("click", function (e) {
    if (!e.target.closest(".bk__picker")) showMenu(false);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (menu.classList.contains("is-open")) { showMenu(false); nameBtn.focus(); }
    else if (book.classList.contains("is-open")) setOpen(false);
  });
})();
