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
  var reading = null; // modalità lettura (vedi in fondo)

  function enter() {
    if (entered) return;
    entered = true;
    page.classList.add("is-entered");
    document.body.classList.add("is-entered");
    if (reading) reading.applyQuiet(); // se era rimasta accesa dall'ultima visita, parte subito
  }

  // Vale tutta la pagina (come nella home e in Racconti brevi). Lingua, lettore, pallini e barra stanno fuori da #page.
  page.addEventListener("click", enter);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.closest && e.target.closest(".lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]")) return;
    e.preventDefault();
    enter();
  });

  /* ----- Il libro: si apre e si chiude; titolo e capitolo aprono i loro menu (verso l'alto) ----- */
  var book = document.getElementById("bk-book");
  var openBtn = document.getElementById("bk-open");
  var closeBtn = document.getElementById("bk-close");
  var pickers = Array.prototype.map.call(book.querySelectorAll(".bk__picker"), function (box) {
    return { box: box, button: box.querySelector(".bk__name"), menu: box.querySelector(".bk__menu") };
  });

  // Apre il menu indicato e chiude l'altro; senza argomento li chiude tutti
  function showMenu(picker) {
    pickers.forEach(function (p) {
      p.menu.classList.toggle("is-open", p === picker);
      p.button.setAttribute("aria-expanded", p === picker ? "true" : "false");
    });
  }

  function openPicker() {
    return pickers.filter(function (p) { return p.menu.classList.contains("is-open"); })[0];
  }

  function setOpen(open) {
    showMenu();
    book.classList.toggle("is-open", open);
    openBtn.tabIndex = open ? -1 : 0;
    pickers.forEach(function (p) { p.button.tabIndex = open ? -1 : 0; });
    closeBtn.tabIndex = open ? 0 : -1;
  }

  // La voce scelta va sul suo pulsante e sul frontespizio; la chiave di traduzione lo segue al cambio lingua
  function choose(picker, option) {
    var isBook = option.hasAttribute("data-cover");
    if (isBook) book.setAttribute("data-cover", option.getAttribute("data-cover"));
    [picker.button.querySelector("span"), book.querySelector(isBook ? ".bk__leaf-title" : ".bk__leaf-chapter")].forEach(function (el) {
      el.setAttribute("data-i18n", option.getAttribute("data-key"));
      el.textContent = option.textContent;
    });
    Array.prototype.forEach.call(picker.menu.querySelectorAll(".bk__option"), function (o) {
      o.setAttribute("aria-current", o === option ? "true" : "false");
    });
    markList();
  }

  setOpen(false);

  /* ----- La lista a sinistra: gli stessi libri e capitoli dei due menu della copertina (una sola fonte) ----- */
  var uiBox = document.getElementById("bk-ui");
  var plist = document.getElementById("bk-plist");
  var bookPicker = pickers[0];
  var chapterPicker = pickers[1];
  var GENRES = {
    psychological: "rb.genrePsychological", romance: "rb.genreRomance", horror: "rb.genreHorror", legend: "rb.genreLegend",
    elegy: "rb.genreElegy", thriller: "rb.genreThriller", surreal: "rb.genreSurreal"
  };

  function tr(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }
  function make(tag, className, key) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (key) { node.setAttribute("data-i18n", key); node.textContent = tr(key); } // lang.js lo aggiorna al cambio lingua
    return node;
  }

  function showBook() { page.classList.remove("is-intro"); } // dalla frase si torna al libro scegliendo un libro o un capitolo

  function buildList() {
    plist.textContent = "";
    Array.prototype.forEach.call(bookPicker.menu.querySelectorAll(".bk__option"), function (opt) {
      var row = make("button", "bk__row");
      row.type = "button";
      row.setAttribute("data-genre", opt.getAttribute("data-genre") || "horror");
      row.appendChild(make("span", "bk__row-title", opt.getAttribute("data-key")));
      row.appendChild(make("span", "bk__row-sub", GENRES[opt.getAttribute("data-genre")] || GENRES.horror));
      row.addEventListener("click", function () { choose(bookPicker, opt); showBook(); });
      plist.appendChild(row);

      var box = make("div", "bk__chapters");
      box.setAttribute("data-genre", row.getAttribute("data-genre"));
      Array.prototype.forEach.call(chapterPicker.menu.querySelectorAll(".bk__option"), function (ch) {
        var b = make("button", "bk__crow", ch.getAttribute("data-key"));
        b.type = "button";
        b.addEventListener("click", function () { choose(bookPicker, opt); choose(chapterPicker, ch); showBook(); });
        box.appendChild(b);
      });
      plist.appendChild(box);
      row.bkOption = opt;
      row.bkChapters = box;
    });
    markList();
  }

  // il libro scelto è acceso e mostra i suoi capitoli; il capitolo scelto è acceso
  function markList() {
    Array.prototype.forEach.call(plist.querySelectorAll(".bk__row"), function (row) {
      var on = row.bkOption.getAttribute("aria-current") === "true";
      row.classList.toggle("is-on", on);
      row.bkChapters.hidden = !on;
    });
    var chapters = Array.prototype.slice.call(chapterPicker.menu.querySelectorAll(".bk__option"));
    Array.prototype.forEach.call(plist.querySelectorAll(".bk__chapters"), function (box) {
      Array.prototype.forEach.call(box.children, function (b, i) {
        b.classList.toggle("is-on", chapters[i] && chapters[i].getAttribute("aria-current") === "true");
      });
    });
  }

  buildList();

  // "Libri": la frase torna al posto del libro (che intanto si chiude)
  document.getElementById("bk-home").addEventListener("click", function () {
    showMenu();
    setOpen(false);
    page.classList.add("is-intro");
  });

  // Si apre cliccando ovunque sul libro (pagine comprese) e si richiude allo stesso modo
  book.addEventListener("click", function (e) {
    if (e.target.closest(".bk__picker")) return;
    if (openPicker()) { showMenu(); return; }
    var open = !book.classList.contains("is-open");
    setOpen(open);
    if (e.detail === 0) (open ? closeBtn : openBtn).focus(); // da tastiera il fuoco segue il libro
  });

  pickers.forEach(function (picker) {
    picker.button.addEventListener("click", function () {
      showMenu(openPicker() === picker ? null : picker);
    });
    picker.menu.addEventListener("click", function (e) {
      var option = e.target.closest(".bk__option");
      if (!option) return;
      choose(picker, option);
      showMenu();
      picker.button.focus();
    });
  });

  document.addEventListener("click", function (e) {
    if (!e.target.closest(".bk__picker")) showMenu();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var picker = openPicker();
    if (picker) { showMenu(); picker.button.focus(); }
    else if (book.classList.contains("is-open")) setOpen(false);
  });

  /* ----- Modalità lettura: sparisce tutto quello che sta attorno al libro (../js/reading.js) e il libro si ingrandisce di 1,5
     (se lo schermo è basso, quanto basta per restare intero: 3 % di margine), al centro dello schermo, in 1 s ----- */
  var readOn = false;
  function zoomBook() {
    var f = 1, dy = 0;
    if (readOn && entered) {
      var h = book.offsetHeight;
      f = Math.min(1.5, Math.floor(window.innerHeight * 0.97 / h * 100) / 100);
      dy = window.innerHeight / 2 - (book.offsetTop + h / 2);
    }
    book.style.setProperty("--bk-z", f);
    book.style.setProperty("--bk-dy", Math.round(dy) + "px");
  }
  window.addEventListener("resize", zoomBook);

  // lato della lista, grandezza del testo (la lista) e modalità lettura: ../js/reading.js
  reading = window.TFS_READING.setup({
    page: "bk",
    ui: uiBox,
    reader: uiBox,
    entered: function () { return entered; },
    sideParts: ["bk-head", "bk-panel", "bk-opts"],
    zones: ["#bk-head, #bk-panel", "#bk-opts"],
    sideKeys: { toLeft: "bk.listToLeft", toRight: "bk.listToRight" },
    zooms: ["1", "1.5"],
    quietKey: "bk.readOn",
    onQuiet: function (on) { readOn = on; zoomBook(); }
  });
  reading.applyQuiet();
})();
