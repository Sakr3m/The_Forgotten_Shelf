/* Logica solo della pagina "Racconti brevi" (controllo dispositivo e titolo della scheda sono in ../js/page.js).
   1) Benvenuto: la riflessione di Sakrem al centro e "Clicca per entrare". Il click (o Invio/Spazio) fa svanire
      "Clicca per entrare" e comparire il resto (titolo "Racconti brevi", visualizzazione scelta, pulsanti della pagina)
   2) La lista dei racconti sta in una colonna e ha tre aspetti, a scelta del visitatore (si ricorda nel browser):
        list  = titolo e genere
        index = titolo, tempo di lettura e genere
        cards = schede con genere, tempo di lettura, titolo e descrizione
      Il testo si legge sempre al centro. La lista può stare a sinistra o a destra (le opzioni vanno dall'altra parte).
      La lista nasce da racconti.json; i titoli sono tradotti in ../js/i18n/ (chiave rb.story.<id>) */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var cfg = window.TFS_CONFIG;
  var page = document.getElementById("page");
  var ui = document.getElementById("rb-ui");

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fadeMs = reduceMotion ? 0 : cfg.transition.fadeMs;
  document.documentElement.style.setProperty("--fade-ms", fadeMs + "ms");

  /* ---------- 1) Benvenuto ---------- */

  var entered = false;

  function enter() {
    if (entered) return;
    entered = true;
    page.classList.add("is-entered");
    reading.applyQuiet(); // il resto lo fa il css (dissolvenze di durata --fade-ms)
    document.body.classList.add("is-entered"); // con la pagina compaiono anche lettore, pallini, barra e scritta (prima c'è solo la lingua)
    syncPreface();
  }

  // Vale tutta la pagina (come nella home e in Ni'Arh), non solo la scritta. Selettore lingua, lettore, pallini e barra
  // stanno fuori da #page, quindi i loro click non entrano qui; il resto è nascosto finché non si entra.
  page.addEventListener("click", enter);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.closest && e.target.closest(".lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]")) return;
    e.preventDefault();
    enter();
  });

  /* ---------- 2) Visualizzazioni ---------- */

  var STORAGE_KEY = "tfs.rb.view";
  var VIEWS = ["list", "index", "cards"];
  var OLD_VIEWS = { panel: "list", contents: "index", drawer: "cards" }; // scelte salvate prima
  var GENRES = ["psychological", "romance", "horror", "legend", "elegy", "thriller", "surreal"];
  var GENRE_KEY = {
    psychological: "rb.genrePsychological",
    romance: "rb.genreRomance",
    horror: "rb.genreHorror",
    legend: "rb.genreLegend",
    elegy: "rb.genreElegy",
    thriller: "rb.genreThriller",
    surreal: "rb.genreSurreal"
  };

  var stories = [];
  var current = null; // id del racconto aperto
  var filter = "all"; // filtro del pannello
  var view = "list";
  var label = window.TFS_READING.label;

  var els = {
    chips: document.getElementById("rb-chips"),
    plist: document.getElementById("rb-plist"),
    bar: document.getElementById("rb-bar"),
    thumb: document.getElementById("rb-thumb"),
    rtitle: document.getElementById("rb-rtitle"),
    rver: document.getElementById("rb-rver"),
    rbody: document.getElementById("rb-rbody"),
    reader: document.getElementById("rb-reader"),
    views: document.getElementById("rb-views")
  };

  // Traduzione di un testo creato da qui (lang.js poi lo aggiorna da solo quando si cambia lingua, grazie a data-i18n)
  function tr(key) {
    return (window.TFS_T && window.TFS_T(key)) || "";
  }

  function make(tag, className, i18nKey, genre) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (i18nKey) {
      node.setAttribute("data-i18n", i18nKey);
      node.textContent = tr(i18nKey);
    }
    if (genre) node.setAttribute("data-genre", genre);
    return node;
  }

  function titleKey(s) { return "rb.story." + s.id; }

  // tutte le tag di un racconto: la principale (genere) e poi le facoltative (tags)
  function allTags(s) { return [s.genere].concat(s.tags || []); }

  // riga con le tag una dopo l'altra, ognuna col suo colore, separate da un puntino
  function tagLine(s, className) {
    var box = make("span", className);
    allTags(s).forEach(function (g, i) {
      if (i) box.appendChild(document.createTextNode(" \u00b7 "));
      box.appendChild(make("span", "rb__tg", GENRE_KEY[g], g));
    });
    return box;
  }

  // tempo di lettura: finché il racconto non ha il suo, si vede un trattino
  function time(s, className) {
    var m = make("span", className);
    m.appendChild(document.createTextNode((s.minuti || "\u2013") + " "));
    m.appendChild(make("span", "", "rb.min"));
    return m;
  }

  /* Stato: preface = riflessione al centro; story = testo di un racconto.
     La riflessione si spegne solo dopo l'ingresso (prima deve vedersi) e solo se al centro c'è altro. */
  function syncPreface() {
    page.classList.toggle("is-reading", entered && ui.getAttribute("data-state") !== "preface");
  }

  function setState(state) {
    var from = ui.getAttribute("data-state");
    // quando la riflessione svanisce, l'elenco o il testo compaiono dopo di lei
    ui.style.setProperty("--rb-delay", from === "preface" && state !== "preface" ? (reduceMotion ? 0 : 500) + "ms" : "0ms");
    ui.setAttribute("data-state", state);
    syncPreface();
    markCurrent();
  }

  function markCurrent() {
    var on = ui.getAttribute("data-state") === "story" ? current : null;
    Array.prototype.forEach.call(els.plist.children, function (row) {
      row.classList.toggle("is-on", row.getAttribute("data-id") === on);
    });
  }

  function setView(next, save) {
    next = OLD_VIEWS[next] || next;
    if (VIEWS.indexOf(next) < 0) next = "list";
    view = next;
    ui.setAttribute("data-view", next);
    Array.prototype.forEach.call(els.views.querySelectorAll(".rb__view"), function (b) {
      b.setAttribute("aria-checked", b.getAttribute("data-view") === next ? "true" : "false");
    });
    label(document.getElementById("rb-view-name"), { list: "rb.viewList", index: "rb.viewIndex", cards: "rb.viewCards" }[next]);
    renderList();
    els.plist.scrollTop = 0;
    updateBar();
    if (save) {
      try { window.localStorage.setItem(STORAGE_KEY, next); } catch (e) { /* ignora */ }
    }
  }

  /* ----- disegno degli elenchi ----- */

  /* ----- generi: una fila di pallini colorati; sotto, il nome del genere scelto (o di quello toccato) ----- */

  var genreName = document.getElementById("rb-genre-name");

  function genreKey(g) { return g === "all" ? "rb.all" : GENRE_KEY[g]; }

  // riga sotto i pallini: a riposo il genere scelto, al passaggio del mouse quello che si sta toccando
  function showGenre(g) {
    label(genreName, genreKey(g));
    if (g === "all") genreName.removeAttribute("data-genre");
    else genreName.setAttribute("data-genre", g);
  }

  function renderChips() {
    els.chips.textContent = "";
    ["all"].concat(GENRES).forEach(function (g) {
      var b = make("button", "rb__dot" + (filter === g ? " is-on" : ""), "", g === "all" ? "" : g);
      b.type = "button";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", filter === g ? "true" : "false");
      b.setAttribute("data-filter", g);
      b.setAttribute("data-i18n-label", genreKey(g));
      b.setAttribute("aria-label", tr(genreKey(g)));
      els.chips.appendChild(b);
    });
    showGenre(filter);
  }

  function selectChip(chip) {
    filter = chip.getAttribute("data-filter");
    Array.prototype.forEach.call(els.chips.children, function (c) {
      c.classList.toggle("is-on", c === chip);
      c.setAttribute("aria-checked", c === chip ? "true" : "false");
    });
    showGenre(filter);
    renderList();
    els.plist.scrollTop = 0;
    updateBar();
  }

  /* Barra di scorrimento dell'elenco: il cursore dice quanta parte si vede; si trascina, e un clic sulla guida salta lì */
  function updateBar() {
    var l = els.plist, all = l.scrollHeight || 1, seen = l.clientHeight;
    var size = Math.min(1, seen / all), pos = all > seen ? l.scrollTop / (all - seen) : 0;
    els.thumb.style.height = size * 100 + "%";
    els.thumb.style.top = pos * (1 - size) * 100 + "%";
    l.classList.toggle("has-more", l.scrollTop + seen < l.scrollHeight - 1);
  }

  var grab = null; // distanza tra il puntatore e la cima del cursore mentre si trascina

  function dragTo(y) {
    var bar = els.bar.getBoundingClientRect(), free = bar.height - els.thumb.offsetHeight;
    if (free <= 0) return;
    els.plist.scrollTop = (y - bar.top - grab) / free * (els.plist.scrollHeight - els.plist.clientHeight);
  }

  els.bar.addEventListener("pointerdown", function (e) {
    var t = els.thumb.getBoundingClientRect();
    grab = e.target === els.thumb ? e.clientY - t.top : t.height / 2;
    els.bar.setPointerCapture(e.pointerId);
    els.bar.classList.add("is-drag");
    dragTo(e.clientY);
    e.preventDefault();
  });
  els.bar.addEventListener("pointermove", function (e) { if (grab !== null) dragTo(e.clientY); });
  ["pointerup", "pointercancel"].forEach(function (type) {
    els.bar.addEventListener(type, function () { grab = null; els.bar.classList.remove("is-drag"); });
  });
  els.plist.addEventListener("scroll", updateBar);
  function refit() { fitLines(); updateBar(); }
  if (window.ResizeObserver) new ResizeObserver(refit).observe(els.plist);
  window.addEventListener("resize", refit);
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", refit);

  // Ordine alfabetico del titolo nella lingua scelta
  function sorted() {
    var coll = new Intl.Collator(document.documentElement.lang || "en");
    return stories.slice().sort(function (a, b) { return coll.compare(tr(titleKey(a)), tr(titleKey(b))); });
  }

  /* ----- versioni (V1, V2...): un racconto può avere più testi; il pallino accanto al titolo si apre a ventaglio ----- */

  var versions = {}; // id del racconto -> indice della versione scelta (si parte sempre dalla prima)

  function verCount(s) { return s.versioni ? s.versioni.length : 0; }
  function verOf(s) { return Math.min(versions[s.id] || 0, Math.max(verCount(s) - 1, 0)); }
  function textFile(s) { return verCount(s) ? s.versioni[verOf(s)] : s.testo; }

  // Il pallino: chiuso mostra solo la versione scelta; aperto le mostra tutte (il click sul pallino scelto lo apre e lo chiude).
  // È uno span e non un bottone perché sta dentro la riga, che è già un bottone.
  function verPill(s) {
    if (verCount(s) < 2) return null;
    var box = document.createElement("span");
    box.className = "rb__ver";
    box.setAttribute("role", "radiogroup");
    for (var i = 0; i < verCount(s); i++) {
      var b = document.createElement("span");
      b.className = "rb__ver-b";
      b.setAttribute("role", "radio");
      b.setAttribute("data-v", i);
      b.setAttribute("aria-label", "V" + (i + 1));
      b.setAttribute("aria-checked", i === verOf(s) ? "true" : "false");
      b.textContent = "V" + (i + 1);
      box.appendChild(b);
    }
    return box;
  }

  function closeVers(except) {
    Array.prototype.forEach.call(els.plist.querySelectorAll(".rb__ver.is-open"), function (v) {
      if (v !== except) v.classList.remove("is-open");
    });
  }

  function pickVersion(b) {
    var box = b.parentNode;
    var row = b.closest("[data-id]");
    var s = findStory(row.getAttribute("data-id"));
    var i = Number(b.getAttribute("data-v"));
    if (i === verOf(s)) { // il pallino scelto: apre o chiude il ventaglio
      closeVers(box);
      box.classList.toggle("is-open");
      return;
    }
    versions[s.id] = i;
    box.classList.remove("is-open");
    Array.prototype.forEach.call(box.children, function (c) {
      c.setAttribute("aria-checked", Number(c.getAttribute("data-v")) === i ? "true" : "false");
    });
    if (current === s.id) openStory(s.id); // il racconto aperto cambia testo
  }

  // titolo con, se serve, il pallino della versione subito dopo
  function titleWithVer(s) {
    var title = make("span", "rb__row-title");
    title.appendChild(make("span", "", titleKey(s)));
    var pill = verPill(s);
    if (pill) title.appendChild(pill);
    return title;
  }

  function rowList(s, row) {
    row.appendChild(titleWithVer(s));
    row.appendChild(tagLine(s, "rb__row-sub"));
  }

  function rowIndex(s, row) {
    var line = make("span", "rb__line");
    line.appendChild(make("span", "rb__row-title", titleKey(s)));
    var pill = verPill(s);
    if (pill) line.appendChild(pill);
    line.appendChild(document.createElement("i"));
    line.appendChild(time(s, "rb__time"));
    row.appendChild(line);
    row.appendChild(tagLine(s, "rb__row-genre"));
  }

  function rowCard(s, row) {
    var meta = make("span", "rb__meta");
    var tags = make("span", "rb__tags");
    allTags(s).forEach(function (g) { tags.appendChild(make("span", "rb__tag", GENRE_KEY[g], g)); });
    meta.appendChild(tags);
    meta.appendChild(time(s, "rb__time"));
    row.appendChild(meta);
    row.appendChild(titleWithVer(s));
    // breve descrizione: chiave rb.desc.<id> in js/i18n/; finché non c'è, "in arrivo"
    var text = make("span", "rb__card-text", tr("rb.desc." + s.id) ? "rb.desc." + s.id : "rb.descSoon");
    row.appendChild(text);
  }

  // Sommario: capisce quali titoli vanno a capo su questo schermo e stringe il loro riquadro sulla riga più lunga,
  // così i puntini cominciano subito dopo la scritta
  function fitLines() {
    Array.prototype.forEach.call(els.plist.querySelectorAll(".rb__line"), function (line) {
      var title = line.firstChild;
      title.style.width = "";
      var range = document.createRange();
      range.selectNodeContents(title);
      var rects = Array.prototype.slice.call(range.getClientRects());
      var wrapped = rects.some(function (r) { return r.top > rects[0].top + 2; });
      line.classList.toggle("is-wrapped", wrapped);
      if (wrapped) title.style.width = Math.ceil(Math.max.apply(null, rects.map(function (r) { return r.width; }))) + 1 + "px";
    });
  }

  function renderList() {
    els.plist.textContent = "";
    var fill = { list: rowList, index: rowIndex, cards: rowCard }[view];
    sorted().forEach(function (s) {
      if (filter !== "all" && allTags(s).indexOf(filter) < 0) return;
      var row = make("button", "rb__row", "", s.genere);
      row.type = "button";
      row.setAttribute("data-id", s.id);
      fill(s, row);
      els.plist.appendChild(row);
    });
    markCurrent();
    fitLines();
    updateBar();
  }

  /* ----- lettura ----- */

  function findStory(id) {
    for (var i = 0; i < stories.length; i++) if (stories[i].id === id) return stories[i];
    return null;
  }

  function openStory(id) {
    var s = findStory(id);
    if (!s) return;
    current = id;
    els.rtitle.setAttribute("data-i18n", titleKey(s));
    els.rtitle.textContent = tr(titleKey(s));
    els.rver.textContent = verCount(s) > 1 ? "V" + (verOf(s) + 1) : "";
    els.rbody.textContent = "";
    // il testo sta nel file indicato da s.testo; finché non c'è, un avviso
    if (textFile(s)) loadText(s);
    else els.rbody.appendChild(make("p", "rb__placeholder", "rb.placeholder"));
    els.reader.scrollTop = 0;
    setState("story");
  }

  var reading = null; // lati, grandezza e lettura tranquilla (vedi in fondo)

  function loadText(s) {
    var file = textFile(s);
    fetch(file, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        if (current !== s.id || textFile(s) !== file) return; // nel frattempo se n'è aperto un altro (o un'altra versione)
        window.TFS_READING.fillText(els.rbody, data, "rb__date", quotes); // "## " = riga di data o titoletto (es. diario)
        paintQuotes();
      })
      .catch(function () {
        if (current !== s.id || textFile(s) !== file) return;
        els.rbody.textContent = "";
        els.rbody.appendChild(make("p", "rb__placeholder", "rb.placeholder"));
      });
  }

  /* ----- eventi ----- */

  ["pointerover", "focusin"].forEach(function (type) {
    els.chips.addEventListener(type, function (e) {
      var d = e.target.closest(".rb__dot");
      if (d) showGenre(d.getAttribute("data-filter"));
    });
  });
  ["pointerleave", "focusout"].forEach(function (type) {
    els.chips.addEventListener(type, function () { showGenre(filter); });
  });

  els.chips.addEventListener("click", function (e) {
    var b = e.target.closest(".rb__dot");
    if (b) selectChip(b);
  });

  els.plist.addEventListener("click", function (e) {
    var vb = e.target.closest(".rb__ver-b");
    if (vb) { pickVersion(vb); return; }
    closeVers(null);
    var item = e.target.closest("[data-id]");
    if (item) openStory(item.getAttribute("data-id"));
  });

  document.addEventListener("click", function (e) { if (!e.target.closest(".rb__ver")) closeVers(null); });


  // Il titolo "Racconti brevi" riporta la riflessione
  document.getElementById("rb-home").addEventListener("click", function () { setState("preface"); });

  els.views.addEventListener("click", function (e) {
    var b = e.target.closest(".rb__view");
    if (b) setView(b.getAttribute("data-view"), true);
  });

  /* ----- avvio ----- */

  function render() {
    renderChips();
    renderList();
  }

  // cambiando lingua cambiano i titoli, quindi anche l'ordine
  new MutationObserver(function () {
    renderList();
    reading.refresh(); // la virgola o il punto seguono la lingua
    var open = current && findStory(current);
    if (open && open.testo) loadText(open); // anche il racconto aperto cambia lingua
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  var saved = null;
  try { saved = window.localStorage.getItem(STORAGE_KEY); } catch (e) { /* ignora */ }
  setView(saved, false);

  /* ----- Virgolette dei dialoghi: doppie linguette o caporali; si ricorda nel browser ----- */
  var QUOTES_KEY = "tfs.rb.quotes";
  var quotesBtn = document.getElementById("rb-quotes");
  var quotes = null; // null = non scelte: quelle della lingua del testo (in italiano le linguette)
  try { var q = window.localStorage.getItem(QUOTES_KEY); if (q === "angle" || q === "curly") quotes = q; } catch (e) { /* ignora */ }

  // le virgolette in uso: quelle del racconto aperto o, senza, della lingua del sito
  function quotesNow() {
    var p = els.rbody.querySelector("p[lang]");
    return window.TFS_READING.quoteStyle(p ? p.lang : document.documentElement.lang, quotes);
  }
  function paintQuotes() {
    quotesBtn.setAttribute("aria-pressed", quotesNow() === "angle" ? "true" : "false");
    if (reading) reading.refresh();
  }
  quotesBtn.addEventListener("click", function () {
    quotes = quotesNow() === "angle" ? "curly" : "angle";
    Array.prototype.forEach.call(els.rbody.querySelectorAll("p"), function (p) { // si cambiano sul posto, senza tornare in cima
      if (p.tfsText !== undefined) p.textContent = window.TFS_READING.quotes(p.tfsText, p.lang, quotes);
    });
    paintQuotes();
    try { window.localStorage.setItem(QUOTES_KEY, quotes); } catch (e) { /* ignora */ }
  });
  document.addEventListener("tfs:lang", paintQuotes);

  // lato della lista, grandezza del testo e lettura tranquilla: ../js/reading.js
  reading = window.TFS_READING.setup({
    page: "rb",
    ui: ui,
    reader: els.reader,
    entered: function () { return entered; },
    sideParts: ["rb-genres-title", "rb-panel", "rb-opts"],
    zones: ["#rb-genres-title, #rb-panel", "#rb-opts"],
    sideKeys: { toLeft: "rb.listToLeft", toRight: "rb.listToRight" },
    extra: function () { return quotesNow() === "angle" ? "\u00ab \u00bb" : "\u201c \u201d"; }
  });
  paintQuotes();

  fetch("racconti.json", { cache: "no-cache" })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      stories = (data && data.racconti) || [];
      render();
    })
    .catch(function () { /* senza elenco la pagina resta con la sola riflessione */ });
})();
