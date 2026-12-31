/* Libri, versione verticale: una scheda per libro con i suoi capitoli, lettura a scorrimento (il libro sfogliabile è
   solo in orizzontale) e la piuma come segnalibro. Il resto è comune (../js/phone.js).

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

  var openBook = null, openChapter = null;
  var feather = ui.pal("ph-feather", "bk.markMenu", "", ui.dock);
  feather.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4C11 4 7 9 7 16v1M20 4c0 8-5 12-13 12M4 20l3-3M13 10l-6 6"/></svg>';

  function marked() { // il paragrafo con la piuma, se è di questo capitolo
    var mark = openBook && markOf(openBook);
    return mark && mark.chapter === openChapter ? ui.box.children[Math.floor(mark.at + 1e-6)] || null : null;
  }
  function paintFeather() {
    Array.prototype.forEach.call(ui.box.querySelectorAll(".ph-marked"), function (p) { p.classList.remove("ph-marked"); });
    var p = marked();
    if (p) p.classList.add("ph-marked");
    feather.setAttribute("aria-pressed", String(!!p));
  }
  function visible(p) {
    var r = p.getBoundingClientRect(), s = ui.scroll.getBoundingClientRect();
    return r.bottom > s.top && r.top < s.bottom;
  }
  function here() { // il primo paragrafo che comincia in vista; se uno solo occupa lo schermo, quello
    var top = ui.scroll.getBoundingClientRect().top, list = ui.box.querySelectorAll("p");
    for (var i = 0; i < list.length; i++) if (list[i].getBoundingClientRect().top >= top) return list[i];
    return list[list.length - 1];
  }
  function place(p) {
    var at = Array.prototype.indexOf.call(ui.box.children, p);
    setMark(openBook, { chapter: openChapter, at: at });
    paintFeather();
  }
  feather.addEventListener("click", function () {
    var p = here(), old = marked();
    if (!p) return;
    if (old && visible(old)) ui.ask("bk.removeAsk", "bk.removeYes", function () { setMark(openBook, null); paintFeather(); });
    else if (markOf(openBook)) ui.ask("bk.markAsk", "bk.markYes", function () { place(p); });
    else place(p);
  });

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
      el("span", { "class": "ph-tag" }, el("div", { "class": "ph-meta" }, card)).textContent = tr(GENRES[o.getAttribute("data-genre")]);
      el("h2", {}, card).textContent = tr(book);
      var row = el("div", { "class": "ph-chapters" }, card);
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
  var paper = window.innerWidth >= 600 && ui.read("tfs.bk.paper");
  if (paper === "white" || paper === "old") ui.root.setAttribute("data-paper", paper);
})();
