/* Logica solo della pagina "Libri" (controllo dispositivo e titolo della scheda sono in ../js/page.js).
   Il benvenuto è la scritta al centro con "Clicca per entrare". Il click (o Invio/Spazio) le fa svanire
   e comparire il libro, lettore, pallini e barra (prima c'è solo la lingua). */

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
    // come in Racconti brevi: dentro la pagina resta la frase, il libro compare quando si sceglie un capitolo
    page.classList.add("is-entered", "is-intro");
    document.body.classList.add("is-entered");
    markList();
  }
  function shown() { return entered && !page.classList.contains("is-intro"); } // il libro è in vista

  // Vale tutta la pagina (come nella home e in Racconti brevi). Lingua, lettore, pallini e barra stanno fuori da #page.
  page.addEventListener("click", enter);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    if (e.target.closest && e.target.closest(".lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]")) return;
    e.preventDefault();
    enter();
  });

  /* ----- Il libro: si sfoglia in reader.js. Titolo e capitolo sulla copertina non si cambiano da lì: li sceglie la lista a sinistra ----- */
  var book = document.getElementById("bk-book");
  var reader = null; // creato più sotto, dopo i menu che gli dicono libro e capitolo
  // gli elenchi nascosti dentro la copertina sono la fonte unica di libri e capitoli (la lista a sinistra li legge da qui)
  var pickers = Array.prototype.map.call(book.querySelectorAll(".bk__picker"), function (box) {
    return { box: box, label: box.querySelector(".bk__name span"), menu: box.querySelector(".bk__menu") };
  });

  // La voce scelta va sul titolo/capitolo della copertina; la chiave di traduzione lo segue al cambio lingua
  function choose(picker, option) {
    var isBook = option.hasAttribute("data-cover");
    if (isBook) book.setAttribute("data-cover", option.getAttribute("data-cover"));
    picker.label.setAttribute("data-i18n", option.getAttribute("data-key"));
    picker.label.textContent = option.textContent;
    Array.prototype.forEach.call(picker.menu.querySelectorAll(".bk__option"), function (o) {
      o.setAttribute("aria-current", o === option ? "true" : "false");
    });
    markList();
    if (reader) reader.refresh();
  }

  /* ----- La lista a sinistra: gli stessi libri e capitoli dei due menu della copertina (una sola fonte) ----- */
  var uiBox = document.getElementById("bk-ui");
  var plist = document.getElementById("bk-plist");
  var bookPicker = pickers[0];
  var chapterPicker = pickers[1];
  var GENRES = { psyhorror: "bk.genrePsyHorror", surrealhorror: "bk.genreSurrealHorror", darkfantasy: "bk.genreDarkFantasy" };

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

  var updateBar = window.TFS_LISTBAR(plist, document.getElementById("bk-bar")); // barra di scorrimento della lista

  function showBook() { // dalla frase si va al libro scegliendo un capitolo
    if (shown()) return;
    page.classList.remove("is-intro");
    markList();
    if (reading) reading.applyQuiet(); // se la modalità lettura era rimasta accesa, parte adesso
  }

  // Una scheda per libro: titolo, genere e un numero romano per capitolo (nei libri in arrivo sono scritte spente, non pulsanti)
  function buildList() {
    plist.textContent = "";
    // in ordine alfabetico (secondo la lingua del sito)
    var lang = document.documentElement.lang || undefined;
    var books = Array.prototype.slice.call(bookPicker.menu.querySelectorAll(".bk__option")).sort(function (a, b) {
      return tr(a.getAttribute("data-key")).localeCompare(tr(b.getAttribute("data-key")), lang, { sensitivity: "base", numeric: true });
    });
    books.forEach(function (opt) {
      var genre = opt.getAttribute("data-genre");
      var card = make("div", "bk__card");
      card.setAttribute("data-book", opt.getAttribute("data-cover")); // il colore è del libro (style.css)
      card.appendChild(make("h3", "bk__card-title", opt.getAttribute("data-key")));
      var meta = make("p", "bk__card-meta");
      meta.appendChild(make("span", "bk__tag", GENRES[genre]));
      card.appendChild(meta);

      var dots = make("div", "bk__dots");
      dots.setAttribute("role", "radiogroup");
      var name = make("p", "bk__dot-name");
      card.bkName = name;
      card.bkDots = [];
      var soon = opt.hasAttribute("data-soon");
      card.classList.toggle("is-soon", soon);
      Array.prototype.forEach.call(soon ? [] : chapterPicker.menu.querySelectorAll(".bk__option"), function (ch, i) {
        // capitolo spento per ora: si vede, ma è una scritta e non un pulsante
        if (ch.hasAttribute("data-off")) { dots.appendChild(make("span", "bk__off bk__off--chapter")).textContent = roman(i + 1); return; }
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
      if (soon) {
        var list = opt.getAttribute("data-soon");
        var names = /^\d+$/.test(list) ? Array.apply(null, Array(Number(list))).map(function (x, i) { return roman(i + 1); }) : list.split(" ");
        dots.removeAttribute("role");
        dots.classList.toggle("bk__dots--many", names.length > 10);
        names.forEach(function (n) { dots.appendChild(make("span", "bk__off")).textContent = n; });
      }
      card.appendChild(dots);
      card.appendChild(name);
      card.bkOption = opt;
      plist.appendChild(card);
    });
    markList();
    updateBar();
  }

  // nome sotto i pallini: il capitolo toccato oppure, a riposo, quello scelto (se questo è il libro scelto)
  function setName(card, ch) {
    var current = chapterPicker.menu.querySelector('[aria-current="true"]');
    var shown = ch || (card.classList.contains("is-on") ? current : null);
    if (shown) { card.bkName.setAttribute("data-i18n", shown.getAttribute("data-key")); card.bkName.textContent = tr(shown.getAttribute("data-key")); }
    else { card.bkName.removeAttribute("data-i18n"); card.bkName.textContent = ""; }
  }

  // il libro scelto ha la scheda accesa e il suo capitolo acceso; finché c'è la frase non è acceso niente
  function markList() {
    Array.prototype.forEach.call(plist.querySelectorAll(".bk__card"), function (card) {
      var on = shown() && card.bkOption.getAttribute("aria-current") === "true";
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
    updateBar();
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
    reader.close();
    page.classList.add("is-intro");
    markList();
    zoomBook();
  });

  /* ----- Virgolette dei dialoghi: doppie linguette o caporali; si ricorda nel browser ----- */
  var QUOTES_KEY = "tfs.bk.quotes";
  var quotesBtn = document.getElementById("bk-quotes");
  var quotes = null; // null = non scelte: quelle della lingua del testo (in italiano i caporali)
  try { var q = window.localStorage.getItem(QUOTES_KEY); if (q === "angle" || q === "curly") quotes = q; } catch (e) { /* ignora */ }
  function quotesNow() { return window.TFS_READING.quoteStyle(reader ? reader.lang() : document.documentElement.lang, quotes); }
  function paintQuotes() {
    quotesBtn.setAttribute("aria-pressed", quotesNow() === "angle" ? "true" : "false");
    if (reading) reading.refresh();
  }
  quotesBtn.addEventListener("click", function () {
    quotes = quotesNow() === "angle" ? "curly" : "angle";
    reader.refresh(); // le pagine si ridividono
    paintQuotes();
    try { window.localStorage.setItem(QUOTES_KEY, quotes); } catch (e) { /* ignora */ }
  });

  reader = window.TFS_BOOK({
    book: book,
    quotes: function () { return quotes; },
    // il segnalibro porta a un altro capitolo
    chapter: function (key) {
      var option = chapterPicker.menu.querySelector('[data-key="' + key + '"]');
      if (option && !option.hasAttribute("data-off")) choose(chapterPicker, option);
    },
    closed: function (key) { return !!chapterPicker.menu.querySelector('[data-key="' + key + '"][data-off]'); },
    painted: function () { paintQuotes(); },
    // chiavi di traduzione del libro e del capitolo scelti
    current: function () {
      return pickers.map(function (p) { return p.menu.querySelector('[aria-current="true"]').getAttribute("data-key"); });
    },
    // tasti e clic valgono solo col libro in vista
    active: shown
  });

  /* ----- Modalità lettura: sparisce tutto quello che sta attorno al libro (../js/reading.js; un clic sul vuoto
     torna alla vista normale) e il libro si ingrandisce in 1 s: in alto il segnalibro e in basso il libro stanno a 25 px esatti dal bordo ----- */
  var readOn = false;
  function zoomBook() {
    var f = 1, dy = 0;
    if (readOn && shown()) {
      var h = book.offsetHeight;
      var out = window.TFS_DEVICE.box().w * 50 / 1920; // quanto il segnalibro sporge sopra il libro
      f = (window.innerHeight - 50) / (h + out);
      dy = (window.innerHeight + out * f) / 2 - (book.offsetTop + h / 2);
    }
    book.style.setProperty("--bk-z", f);
    book.classList.toggle("is-zoom", readOn && shown()); // vale per spostarlo ed evidenziare (handling.js)
    book.style.setProperty("--bk-dy", dy + "px");
  }
  window.addEventListener("resize", zoomBook);

  /* ----- Colore delle pagine: bianche (di base), antiche, nere; si ricorda nel browser ----- */
  var PAPER_KEY = "tfs.bk.paper";
  var PAPERS = { white: "bk.paperWhite", old: "bk.paperOld", dark: "bk.paperDark" };
  var paperBox = document.getElementById("bk-paper");
  var paper = "white";
  function setPaper(next, save) {
    paper = PAPERS[next] ? next : "white";
    book.setAttribute("data-paper", paper);
    paperBox.querySelector(".bk__fan .bk__swatch").setAttribute("data-paper", paper);
    Array.prototype.forEach.call(paperBox.querySelectorAll(".bk__sheet"), function (b) {
      b.setAttribute("aria-checked", b.getAttribute("data-paper") === paper ? "true" : "false");
    });
    if (reading) reading.refresh();
    if (save) { try { window.localStorage.setItem(PAPER_KEY, paper); } catch (e) { /* ignora */ } }
  }
  paperBox.addEventListener("click", function (e) {
    var b = e.target.closest(".bk__sheet");
    if (b) setPaper(b.getAttribute("data-paper"), true);
  });
  var savedPaper = null;
  try { savedPaper = window.localStorage.getItem(PAPER_KEY); } catch (e) { /* ignora */ }
  setPaper(savedPaper, false);

  // lato della lista, colore delle pagine (la riga sotto i pallini) e modalità lettura: ../js/reading.js
  reading = window.TFS_READING.setup({
    page: "bk",
    ui: uiBox,
    reader: book,
    entered: shown, // finché c'è la frase la modalità lettura non nasconde la lista
    sideParts: ["bk-head", "bk-panel", "bk-mk", "bk-opts"],
    zones: ["#bk-head, #bk-panel, #bk-mk", "#bk-opts"],
    sideKeys: { toLeft: "bk.listToLeft", toRight: "bk.listToRight" },
    look: function () { return tr(PAPERS[paper]) + " - " + (quotesNow() === "angle" ? "\u00ab \u00bb" : "\u201c \u201d"); },
    quietKey: "bk.readOn",
    ctrl: true,
    // il libro a schermo: da aperto il piatto girato sporge a sinistra del riquadro di .bk__book
    inReader: function (x, y) {
      if (document.getElementById("bk-ask").open) return true; // la domanda sul segnalibro non fa uscire dalla lettura
      return [book, book.querySelector(".bk__flip"), book.querySelector(".bk__rear"), book.querySelector(".bk__mark")].concat(Array.prototype.slice.call(book.querySelectorAll(".bk__ribbon"))).some(function (n) {
        if (getComputedStyle(n).visibility === "hidden") return false;
        var r = n.getBoundingClientRect();
        return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      });
    },
    onQuiet: function (on) { readOn = on; zoomBook(); }
  });
  ["pointerenter", "pointerleave", "focusin", "focusout"].forEach(function (type) {
    paperBox.addEventListener(type, function () { window.setTimeout(reading.refresh, 0); });
  });
  document.addEventListener("tfs:lang", reading.refresh);
  paintQuotes();
  reading.applyQuiet();

  // Indirizzo di un singolo capitolo (tools/build-seo.js): si entra direttamente col libro chiuso su quel capitolo
  var work = window.TFS_WORK;
  if (work) {
    var option = function (picker, key) { return picker.menu.querySelector('[data-key="' + key + '"]'); };
    enter();
    choose(bookPicker, option(bookPicker, work.id));
    choose(chapterPicker, option(chapterPicker, work.chapter));
    showBook();
  }
})();
