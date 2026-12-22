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

  /* ----- Il libro: si apre e si chiude. Titolo e capitolo sulla copertina non si cambiano da lì: li sceglie la lista a sinistra ----- */
  var book = document.getElementById("bk-book");
  var openBtn = document.getElementById("bk-open");
  var closeBtn = document.getElementById("bk-close");
  // gli elenchi nascosti dentro la copertina sono la fonte unica di libri e capitoli (la lista a sinistra li legge da qui)
  var pickers = Array.prototype.map.call(book.querySelectorAll(".bk__picker"), function (box) {
    return { box: box, label: box.querySelector(".bk__name span"), menu: box.querySelector(".bk__menu") };
  });

  function setOpen(open) {
    book.classList.toggle("is-open", open);
    openBtn.tabIndex = open ? -1 : 0;
    closeBtn.tabIndex = open ? 0 : -1;
  }

  // La voce scelta va sul titolo/capitolo della copertina e sul frontespizio; la chiave di traduzione lo segue al cambio lingua
  function choose(picker, option) {
    var isBook = option.hasAttribute("data-cover");
    if (isBook) book.setAttribute("data-cover", option.getAttribute("data-cover"));
    [picker.label, book.querySelector(isBook ? ".bk__leaf-title" : ".bk__leaf-chapter")].forEach(function (el) {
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
    elegy: "rb.genreElegy", thriller: "rb.genreThriller", surreal: "rb.genreSurreal", psyhorror: "bk.genrePsyHorror"
  };

  function tr(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }
  function label(el, key) { el.setAttribute("data-i18n", key); el.textContent = tr(key); }
  function make(tag, className, key) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (key) { node.setAttribute("data-i18n", key); node.textContent = tr(key); } // lang.js lo aggiorna al cambio lingua
    return node;
  }

  // 1 → I, 14 → XIV, 100 → C
  function roman(n) {
    var map = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
    var out = "";
    map.forEach(function (m) { while (n >= m[0]) { out += m[1]; n -= m[0]; } });
    return out;
  }

  function showBook() { page.classList.remove("is-intro"); } // dalla frase si torna al libro scegliendo un capitolo

  // Una scheda per libro: titolo, genere, durata media (data-minutes sul libro, se c'è) e un numero romano per capitolo
  function buildList() {
    plist.textContent = "";
    // in ordine alfabetico (secondo la lingua del sito)
    var lang = document.documentElement.lang || undefined;
    var books = Array.prototype.slice.call(bookPicker.menu.querySelectorAll(".bk__option")).sort(function (a, b) {
      return tr(a.getAttribute("data-key")).localeCompare(tr(b.getAttribute("data-key")), lang, { sensitivity: "base", numeric: true });
    });
    books.forEach(function (opt) {
      var genre = opt.getAttribute("data-genre") || "horror";
      var card = make("div", "bk__card");
      card.setAttribute("data-genre", genre);
      card.appendChild(make("h3", "bk__card-title", opt.getAttribute("data-key")));
      var meta = make("p", "bk__card-meta");
      meta.appendChild(make("span", "bk__tag", GENRES[genre] || GENRES.horror));
      var minutes = opt.getAttribute("data-minutes");
      if (minutes) {
        var time = make("span", "bk__time");
        time.textContent = "\u2248 " + minutes + " ";
        time.appendChild(make("span", "", "rb.min"));
        meta.appendChild(time);
      }
      card.appendChild(meta);

      var dots = make("div", "bk__dots");
      dots.setAttribute("role", "radiogroup");
      var name = make("p", "bk__dot-name");
      card.bkName = name;
      card.bkDots = [];
      Array.prototype.forEach.call(chapterPicker.menu.querySelectorAll(".bk__option"), function (ch, i) {
        var d = make("button", "bk__dot");
        d.type = "button";
        d.setAttribute("role", "radio");
        d.setAttribute("data-i18n-label", ch.getAttribute("data-key"));
        d.setAttribute("aria-label", tr(ch.getAttribute("data-key")));
        d.textContent = roman(i + 1);
        d.bkChapter = ch;
        d.addEventListener("click", function () { choose(bookPicker, opt); choose(chapterPicker, ch); showBook(); });
        ["pointerenter", "focus"].forEach(function (type) { d.addEventListener(type, function () { setName(card, ch); }); });
        ["pointerleave", "blur"].forEach(function (type) { d.addEventListener(type, function () { setName(card, null); }); });
        dots.appendChild(d);
        card.bkDots.push(d);
      });
      card.appendChild(dots);
      card.appendChild(name);
      card.bkOption = opt;
      plist.appendChild(card);
    });
    markList();
  }

  // nome sotto i pallini: il capitolo toccato oppure, a riposo, quello scelto (se questo è il libro scelto)
  function setName(card, ch) {
    var current = chapterPicker.menu.querySelector('[aria-current="true"]');
    var shown = ch || (card.classList.contains("is-on") ? current : null);
    if (shown) { card.bkName.setAttribute("data-i18n", shown.getAttribute("data-key")); card.bkName.textContent = tr(shown.getAttribute("data-key")); }
    else { card.bkName.removeAttribute("data-i18n"); card.bkName.textContent = ""; }
  }

  // il libro scelto ha la scheda accesa e il suo capitolo acceso
  function markList() {
    Array.prototype.forEach.call(plist.querySelectorAll(".bk__card"), function (card) {
      var on = card.bkOption.getAttribute("aria-current") === "true";
      card.classList.toggle("is-on", on);
      card.bkDots.forEach(function (d) {
        var sel = on && d.bkChapter.getAttribute("aria-current") === "true";
        d.classList.toggle("is-on", sel);
        d.setAttribute("aria-checked", sel ? "true" : "false");
      });
      setName(card, null);
    });
  }

  buildList();
  document.addEventListener("tfs:lang", buildList); // cambiando lingua i titoli cambiano, e con loro l'ordine

  // Visualizzazione della lista: compatta (di base) o completa; si ricorda nel browser
  var VIEW_KEY = "tfs.bk.view";
  var viewsBox = document.getElementById("bk-views");
  function setView(next, save) {
    if (next !== "full") next = "compact";
    uiBox.setAttribute("data-view", next);
    Array.prototype.forEach.call(viewsBox.querySelectorAll(".bk__view"), function (b) {
      b.setAttribute("aria-checked", b.getAttribute("data-view") === next ? "true" : "false");
    });
    label(document.getElementById("bk-view-name"), next === "full" ? "bk.viewFull" : "bk.viewCompact");
    if (save) { try { window.localStorage.setItem(VIEW_KEY, next); } catch (e) { /* ignora */ } }
  }
  viewsBox.addEventListener("click", function (e) {
    var b = e.target.closest(".bk__view");
    if (b) setView(b.getAttribute("data-view"), true);
  });
  var savedView = null;
  try { savedView = window.localStorage.getItem(VIEW_KEY); } catch (e) { /* ignora */ }
  setView(savedView, false);

  // "Libri": la frase torna al posto del libro (che intanto si chiude)
  document.getElementById("bk-home").addEventListener("click", function () {
    setOpen(false);
    page.classList.add("is-intro");
  });

  // Si apre cliccando ovunque sul libro (pagine comprese) e si richiude allo stesso modo
  book.addEventListener("click", function (e) {
    var open = !book.classList.contains("is-open");
    setOpen(open);
    if (e.detail === 0) (open ? closeBtn : openBtn).focus(); // da tastiera il fuoco segue il libro
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && book.classList.contains("is-open")) setOpen(false);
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
    reader: book, // la grandezza del testo (--bk-zoom) vale solo per il testo scritto dentro il libro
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
