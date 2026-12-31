/* Libri, versione verticale: una scheda per libro con i suoi capitoli, lettura a scorrimento (il libro sfogliabile è
   solo in orizzontale) e la piuma (tenendo premuto sul bordo del testo) come segnalibro. Il resto è comune (../js/phone.js).

   La piuma usa la stessa memoria del segnalibro del PC (reader.js, tfs.bk.mark): su tablet, girando lo schermo, si
   ritrova il segno nello stesso punto. */

(function () {
  var shelf = { list: null };
  var ui = window.TFS_PHONE_UI({
    welcome: "bk-welcome", quote: ".bk__intro", sign: ".bk__sign", hint: ".bk__hint-box",
    title: "menu.books", store: "tfs.bk", paint: function () { if (shelf.list) shelf.list(); }
  });
  if (!ui) return;
  var el = ui.el, tr = ui.tr;

  var FILES = { "menu.keeper": { "bk.ch1": "testi/custode-del-vuoto-1.json", "bk.ch2": "testi/custode-del-vuoto-2.json", "bk.ch3": "testi/custode-del-vuoto-3.json" } };
  var GENRES = { psyhorror: "bk.genrePsyHorror", surrealhorror: "bk.genreSurrealHorror", darkfantasy: "bk.genreDarkFantasy" };
  var MARK_KEY = "tfs.bk.mark";

  // libri e capitoli: gli stessi menu della copertina del PC (una sola fonte)
  var menus = document.querySelectorAll("#bk-book .bk__menu");
  var books = Array.prototype.slice.call(menus[0].querySelectorAll(".bk__option"));
  var chapters = Array.prototype.map.call(menus[1].querySelectorAll(".bk__option"), function (o) { return o.getAttribute("data-key"); });

  function roman(n) {
    var map = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]], out = "";
    map.forEach(function (m) { while (n >= m[0]) { out += m[1]; n -= m[0]; } });
    return out;
  }

  /* ---------- la piuma ---------- */
  function lang() { return (document.documentElement.lang || "en").split("-")[0]; }
  function marks() { try { return JSON.parse(ui.read(MARK_KEY)) || {}; } catch (e) { return {}; } }
  function markOf(book) { return (marks()[lang()] || {})[book]; }
  function setMark(book, mark) {
    var all = marks();
    var mine = all[lang()] || (all[lang()] = {});
    if (mark) mine[book] = mark; else delete mine[book];
    ui.write(MARK_KEY, JSON.stringify(all));
  }

  /* Si tiene premuto un secondo sul bordo sinistro di un paragrafo e lì spunta la piuma. Tenendo premuto sulla piuma
     si toglie; altrove, si chiede se spostarla. Scorrendo (o strisciando per chiudere) non succede nulla. */
  var HOLD = 1000;
  var openBook = null, openChapter = null;

  function marked() { // il paragrafo con la piuma, se è di questo capitolo
    var mark = openBook && markOf(openBook);
    return mark && mark.chapter === openChapter ? ui.box.children[Math.floor(mark.at + 1e-6)] || null : null;
  }
  function paintFeather() {
    Array.prototype.forEach.call(ui.box.querySelectorAll(".ph-marked"), function (p) { p.classList.remove("ph-marked"); });
    var p = marked();
    if (p) p.classList.add("ph-marked");
    paintQuill();
  }
  // Finché il libro non ha la piuma, una piuma pallida che lampeggia mostra dove tenere premuto: sta sul paragrafo più
  // in alto tra quelli che si stanno leggendo e, se quello comincia già fuori vista, scende con la lettura (--quill)
  function paintQuill() {
    var top = ui.scroll.getBoundingClientRect().top + 10, now = null;
    if (openBook && !markOf(openBook)) now = Array.prototype.filter.call(ui.box.querySelectorAll("p"), function (p) {
      return p.getBoundingClientRect().bottom > top + 30;
    })[0] || null;
    var old = ui.box.querySelector(".ph-quill");
    if (old && old !== now) { old.classList.remove("ph-quill"); old.style.removeProperty("--quill"); }
    if (!now) return;
    now.classList.add("ph-quill");
    now.style.setProperty("--quill", Math.max(5, Math.round((top - now.getBoundingClientRect().top) / 5) * 5) + "px");
  }
  function place(p) {
    var at = Array.prototype.indexOf.call(ui.box.children, p);
    setMark(openBook, { chapter: openChapter, at: at });
    paintFeather();
  }
  function pressed(p) {
    if (p === marked()) ui.ask("bk.removeAsk", "bk.removeYes", function () { setMark(openBook, null); paintFeather(); });
    else if (markOf(openBook)) ui.ask("bk.markAsk", "bk.markYes", function () { place(p); });
    else place(p);
  }

  // il paragrafo di cui si sta toccando il bordo: dal margine fino a 20 px dentro il testo
  function edge(x, y) {
    var left = ui.box.getBoundingClientRect().left;
    if (x < left - 45 || x > left + 20) return null;
    return Array.prototype.filter.call(ui.box.querySelectorAll("p"), function (p) {
      var r = p.getBoundingClientRect();
      return y >= r.top && y <= r.bottom;
    })[0] || null;
  }

  var holding = null, timer = 0, sx = 0, sy = 0, swallow = 0; // swallow: il tocco lungo non deve valere anche come tocco
  function release() {
    window.clearTimeout(timer);
    if (holding) holding.classList.remove("is-pressing");
    holding = null;
    if (swallow === Infinity) swallow = Date.now() + 400;
  }
  ui.scroll.addEventListener("touchstart", function (e) {
    release();
    swallow = 0;
    if (e.touches.length > 1) return;
    sx = e.touches[0].clientX;
    sy = e.touches[0].clientY;
    holding = edge(sx, sy);
    if (!holding) return;
    holding.classList.add("is-pressing"); // la piuma affiora mentre si aspetta
    timer = window.setTimeout(function () {
      var p = holding;
      release();
      swallow = Infinity;
      pressed(p);
    }, HOLD);
  }, { passive: true });
  ui.scroll.addEventListener("touchmove", function (e) {
    if (holding && (Math.abs(e.touches[0].clientX - sx) > 10 || Math.abs(e.touches[0].clientY - sy) > 10)) release();
  }, { passive: true });
  ui.scroll.addEventListener("touchend", release);
  ui.scroll.addEventListener("touchcancel", release);
  ui.scroll.addEventListener("scroll", release, { passive: true });
  ui.scroll.addEventListener("scroll", paintQuill, { passive: true });
  ui.scroll.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  document.addEventListener("click", function (e) {
    if (Date.now() >= swallow) return;
    swallow = 0;
    e.stopPropagation();
    e.preventDefault();
  }, true);

  /* ---------- un capitolo, descritto nella lingua di adesso (js/phone.js) ---------- */
  function chapter(book, i, toMark) {
    var key = chapters[i];
    return function () {
      var after = chapters[i + 1];
      openBook = book;
      openChapter = key;
      paintFeather();
      return {
        attrs: { "data-book": book === "menu.keeper" ? "custode" : "" },
        title: tr(book), sub: tr(key), breaths: true,
        likeId: "ch-" + book.split(".")[1] + "-" + (i + 1), url: FILES[book][key],
        next: after && FILES[book][after] ? { attrs: {}, title: tr(after), open: chapter(book, i + 1) } : null,
        loaded: function () {
          paintFeather();
          var p = marked();
          if (toMark && p) ui.scroll.scrollTop += p.getBoundingClientRect().top - ui.scroll.getBoundingClientRect().top - 30;
          toMark = false; // solo all'apertura: cambiando lingua non si salta
        }
      };
    };
  }

  /* ---------- scaffale ---------- */
  var note = ui.text("p", { id: "ph-note" }, "bk.colourNote", ui.top);

  function paint() {
    note.textContent = tr("bk.colourNote");
    var coll = new Intl.Collator(document.documentElement.lang || "en", { sensitivity: "base" });
    ui.feed.textContent = "";
    books.slice().sort(function (a, b) { return coll.compare(tr(a.getAttribute("data-key")), tr(b.getAttribute("data-key"))); }).forEach(function (o) {
      var book = o.getAttribute("data-key"), soon = o.getAttribute("data-soon");
      var card = el("article", { "class": "ph-card ph-book" + (soon ? " is-soon" : ""), "data-book": o.getAttribute("data-cover") }, ui.feed);
      el("div", { "class": "ph-art", "aria-hidden": "true" }, card);
      // a sinistra genere, titolo e capitoli; a destra il posto della copertina (vuoto e invisibile se non c'è ancora)
      var info = el("div", { "class": "ph-info" }, card);
      el("div", { "class": "ph-cover", "aria-hidden": "true" }, card);
      el("span", { "class": "ph-tag" }, el("div", { "class": "ph-meta" }, info)).textContent = tr(GENRES[o.getAttribute("data-genre")]);
      el("h2", {}, info).textContent = tr(book);
      var row = el("div", { "class": "ph-chapters" }, info);
      if (soon) { // libri in arrivo: capitoli scritti spenti, non pulsanti
        var names = /^\d+$/.test(soon) ? Array.apply(null, Array(Number(soon))).map(function (x, i) { return roman(i + 1); }) : soon.split(" ");
        row.classList.add("is-soon");
        names.forEach(function (n) { el("span", {}, row).textContent = n; });
        return;
      }
      var mark = markOf(book);
      chapters.forEach(function (key, i) {
        var b = el("button", { type: "button", "class": "ph-pal" }, row);
        ui.named(b, key);
        b.textContent = roman(i + 1);
        if (mark && mark.chapter === key) b.classList.add("has-mark");
        b.addEventListener("click", function () { ui.open(chapter(book, i, true)); });
      });
    });
  }
  shelf.list = paint;
  paint();

  // indirizzo di un singolo capitolo
  var work = window.TFS_WORK;
  if (work) { ui.enter(); ui.open(chapter(work.id, chapters.indexOf(work.chapter))); }

  // tablet: il colore della pagina scelto in orizzontale vale anche per la lettura in verticale
  // (senza una scelta sono bianche, come in orizzontale; "dark" è il nero di sempre)
  var paper = window.innerWidth >= 600 && (ui.read("tfs.bk.paper") || "white");
  if (paper === "white" || paper === "old") ui.root.setAttribute("data-paper", paper);
})();
