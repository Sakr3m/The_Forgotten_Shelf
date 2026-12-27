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
  // Un pulsante solo cliccato col mouse non conta come selezionato: Invio fa entrare. Conta quello raggiunto con Tab.
  var byMouse = false;
  document.addEventListener("pointerdown", function () { byMouse = true; }, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Tab") byMouse = false; }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" || e.defaultPrevented) return;
    if (e.target.closest && e.target.closest('.tl, .st, [aria-expanded="true"]')) return; // finestre e tendina aperte
    if (!byMouse && e.target.closest && e.target.closest(".lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]")) return;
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
    rbody: document.getElementById("rb-rbody"),
    end: document.getElementById("rb-end"),
    like: document.getElementById("rb-like"),
    likeN: document.getElementById("rb-like-n"),
    reader: document.getElementById("rb-reader"),
    done: document.getElementById("rb-done"),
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
  var genreLabel = document.getElementById("rb-genre-label");
  var genreCount = document.getElementById("rb-genre-n");

  function genreKey(g) { return g === "all" ? "rb.all" : GENRE_KEY[g]; }

  // riga sotto i pallini: a riposo il genere scelto, al passaggio del mouse quello che si sta toccando
  function showGenre(g) {
    label(genreLabel, genreKey(g));
    // quanti racconti ci sono (contano tutte le tag, come il filtro); finché l'elenco non è arrivato, niente numero
    var n = stories.filter(function (s) { return g === "all" || allTags(s).indexOf(g) >= 0; }).length;
    genreCount.textContent = stories.length ? " \u00b7 " + n : "";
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
  // Le misure che dipendono dal testo si arrotondano a 5 px (a 1920): larghezza di titolo e tag, altezza delle righe.
  // Per le righe si ritocca il margine interno in basso, così il contenuto non si sposta
  function snapSizes() {
    var step = window.innerWidth * 5 / 1920;
    function near(v) { return Math.round(v / step) * step; }
    var texts = [document.getElementById("rb-home")].concat(Array.prototype.slice.call(els.plist.querySelectorAll(".rb__tag")));
    texts.forEach(function (n) {
      n.style.width = "";
      var w = n.getBoundingClientRect().width;
      if (w) n.style.width = near(w) + "px";
    });
    Array.prototype.forEach.call(els.plist.querySelectorAll(".rb__row"), function (row) {
      row.style.paddingBottom = "";
      var h = row.getBoundingClientRect().height;
      if (h) row.style.paddingBottom = parseFloat(getComputedStyle(row).paddingBottom) + near(h) - h + "px";
    });
  }

  function refit() { snapSizes(); updateBar(); }
  if (window.ResizeObserver) new ResizeObserver(refit).observe(els.plist);
  window.addEventListener("resize", refit);
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", refit);

  // Ordine alfabetico del titolo nella lingua scelta
  function sorted() {
    var coll = new Intl.Collator(document.documentElement.lang || "en");
    return stories.slice().sort(function (a, b) { return coll.compare(tr(titleKey(a)), tr(titleKey(b))); });
  }

  function rowList(s, row) {
    row.appendChild(make("span", "rb__row-title", titleKey(s)));
    row.appendChild(tagLine(s, "rb__row-sub"));
  }

  function rowIndex(s, row) {
    row.appendChild(make("span", "rb__row-title", titleKey(s)));
    row.appendChild(tagLine(s, "rb__row-genre"));
    row.appendChild(time(s, "rb__time rb__row-time"));
  }

  function rowCard(s, row) {
    var meta = make("span", "rb__meta");
    var tags = make("span", "rb__tags");
    allTags(s).forEach(function (g) { tags.appendChild(make("span", "rb__tag", GENRE_KEY[g], g)); });
    meta.appendChild(tags);
    var right = make("span", "rb__meta-right");
    right.appendChild(readMark());
    right.appendChild(time(s, "rb__time"));
    meta.appendChild(right);
    row.appendChild(meta);
    row.appendChild(make("span", "rb__row-title", titleKey(s)));
    // breve descrizione: chiave rb.desc.<id> in js/i18n/; finché non c'è, "in arrivo"
    var text = make("span", "rb__card-text", tr("rb.desc." + s.id) ? "rb.desc." + s.id : "rb.descSoon");
    row.appendChild(text);
  }

  /* ----- letti: li segna il visitatore col pallino accanto al titolo; si ricordano nel browser (per id, non per lingua) ----- */
  var READ_KEY = "tfs.rb.read";
  var read = {};
  try { read = JSON.parse(window.localStorage.getItem(READ_KEY)) || {}; } catch (e) { /* ignora */ }

  // spunta di una riga dell'elenco: c'è sempre, si vede solo se la riga è "is-read" (style.css)
  function readMark() {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg"), path = document.createElementNS(ns, "path");
    svg.setAttribute("class", "rb__ok");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("role", "img");
    svg.setAttribute("data-i18n-label", "rb.read");
    svg.setAttribute("aria-label", tr("rb.read"));
    path.setAttribute("d", "M5 12.5l4.5 4.5L19 7.5");
    svg.appendChild(path);
    return svg;
  }

  function paintRead() {
    els.done.setAttribute("aria-pressed", String(!!read[current]));
    Array.prototype.forEach.call(els.plist.children, function (row) {
      row.classList.toggle("is-read", !!read[row.getAttribute("data-id")]);
    });
  }

  els.done.addEventListener("click", function () {
    if (read[current]) delete read[current];
    else read[current] = 1;
    try { window.localStorage.setItem(READ_KEY, JSON.stringify(read)); } catch (e) { /* ignora */ }
    paintRead();
    refit();
  });

  function renderList() {
    els.plist.textContent = "";
    var fill = { list: rowList, index: rowIndex, cards: rowCard }[view];
    sorted().forEach(function (s) {
      if (filter !== "all" && allTags(s).indexOf(filter) < 0) return;
      var row = make("button", "rb__row", "", s.genere);
      row.type = "button";
      row.setAttribute("data-id", s.id);
      fill(s, row);
      if (view !== "cards") row.appendChild(readMark());
      els.plist.appendChild(row);
    });
    markCurrent();
    paintRead();
    refit();
  }

  /* ----- lettura ----- */

  function findStory(id) {
    for (var i = 0; i < stories.length; i++) if (stories[i].id === id) return stories[i];
    return null;
  }

  /* ----- mi piace e spazio in fondo al racconto -----
     ID del mi piace = "rb-" + id del racconto: non dipende dalla lingua. Il conteggio sta su Cloudflare;
     nel browser si ricorda solo a cosa si è messo, per poterlo togliere */
  var LIKES_KEY = "tfs.likes";
  var likes = {};
  var sending = {}; // richieste ancora in viaggio: un clic alla volta per racconto
  try { likes = JSON.parse(window.localStorage.getItem(LIKES_KEY)) || {}; } catch (e) { /* ignora */ }

  function likeId(id) { return "rb-" + id; }
  var totals = {};  // mi piace di tutti, per ID
  var clicks = {};  // clic fatti, per non sovrascrivere con un totale chiesto prima

  function paintLike() {
    var key = likeId(current);
    els.like.setAttribute("aria-pressed", likes[key] ? "true" : "false");
    // il numero sta dopo la scritta; a zero non si mostra
    els.likeN.textContent = totals[key] > 0 ? " \u00b7 " + totals[key].toLocaleString(document.documentElement.lang) : "";
  }
  function loadTotals() {
    var before = Object.assign({}, clicks);
    window.fetch(cfg.likes.totals, { cache: "no-store" })
      .then(function (res) { if (!res.ok) throw new Error(res.status); return res.json(); })
      .then(function (data) {
        Object.keys(data).forEach(function (key) {
          if (!sending[key] && clicks[key] === before[key]) totals[key] = data[key];
        });
        paintLike();
      })
      .catch(function () { /* senza totali resta solo la scritta */ });
  }
  function setLike(key, on) {
    if (totals[key] !== undefined) totals[key] = Math.max(0, totals[key] + (on ? 1 : -1));
    if (on) likes[key] = 1;
    else delete likes[key];
    try { window.localStorage.setItem(LIKES_KEY, JSON.stringify(likes)); } catch (e) { /* ignora */ }
    paintLike();
  }

  els.like.addEventListener("click", function () {
    var key = likeId(current);
    if (sending[key]) return;
    var on = !likes[key];
    sending[key] = true;
    clicks[key] = (clicks[key] || 0) + 1;
    setLike(key, on); // il cuore cambia subito; se l'invio fallisce torna com'era
    window.fetch(cfg.likes.endpoint, { method: "POST", body: JSON.stringify({ id: key, liked: on }), keepalive: true })
      .then(function (res) { if (!res.ok) throw new Error(res.status); })
      .catch(function () { setLike(key, !on); })
      .then(function () { delete sending[key]; });
  });

  // Spazi del fondo (end-spacing.js). I 50 px sotto l'invito solo se il racconto già scorre: se ci sta tutto,
  // niente spazio in più e niente barra. La sfumatura in basso si toglie quando si è in fondo, per non velare l'invito
  var spacing = window.TFS_END_SPACING(els);
  var endText = null;
  function fitEnd() {
    var r = els.reader;
    if (els.end.hidden) { r.style.paddingBottom = ""; r.style.removeProperty("--rb-fade"); return; }
    r.style.paddingBottom = "0px";
    spacing.gaps();
    if (r.scrollHeight > r.clientHeight + 1) r.style.paddingBottom = spacing.bottom();
    fadeEnd();
    if (endText) endText.takeRecords(); // i segnaposto delle misure non sono un cambio di testo
  }
  function fadeEnd() {
    var r = els.reader;
    if (!els.end.hidden && r.scrollTop + r.clientHeight >= r.scrollHeight - 2) r.style.setProperty("--rb-fade", "0px");
    else r.style.removeProperty("--rb-fade");
  }
  els.reader.addEventListener("scroll", fadeEnd);
  if (window.ResizeObserver) { // cambiano il testo, il font o la grandezza
    var endWatch = new ResizeObserver(fitEnd);
    [els.reader, els.rbody, els.end].forEach(function (n) { endWatch.observe(n); });
  }
  // cambiano le lettere senza cambiare le misure (lingua, virgolette) o arriva un font
  endText = new MutationObserver(fitEnd);
  [els.rbody, els.end].forEach(function (n) { endText.observe(n, { childList: true, characterData: true, subtree: true }); });
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", fitEnd);

  function openStory(id) {
    var s = findStory(id);
    if (!s) return;
    current = id;
    els.rtitle.setAttribute("data-i18n", titleKey(s));
    els.rtitle.textContent = tr(titleKey(s));
    els.rbody.textContent = "";
    els.end.hidden = true; // compare quando il testo è arrivato
    els.done.hidden = true;
    paintRead();
    paintLike();
    loadTotals();
    // il testo sta nel file indicato da s.testo; finché non c'è, un avviso
    if (s.testo) loadText(s);
    else els.rbody.appendChild(make("p", "rb__placeholder", "rb.placeholder"));
    els.reader.scrollTop = 0;
    setState("story");
  }

  var reading = null; // lati, grandezza e lettura tranquilla (vedi in fondo)

  function loadText(s) {
    fetch(s.testo, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        if (current !== s.id) return; // nel frattempo se n'è aperto un altro
        window.TFS_READING.fillText(els.rbody, data, "rb__date", quotes); // "## " = riga di data o titoletto (es. diario)
        paintQuotes();
        els.end.hidden = false;
        els.done.hidden = false;
        fitEnd();
      })
      .catch(function () {
        if (current !== s.id) return;
        els.rbody.textContent = "";
        els.end.hidden = true;
        els.done.hidden = true;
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
    var item = e.target.closest("[data-id]");
    if (item) openStory(item.getAttribute("data-id"));
  });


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
  var quotes = null; // null = non scelte: quelle della lingua del testo (in italiano i caporali)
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

  /* ----- Colonna stretta: di base spenta, si ricorda nel browser. Sotto i pallini il nome si legge solo toccandolo ----- */
  var NARROW_KEY = "tfs.rb.narrow";
  var narrowBtn = document.getElementById("rb-narrow");
  function setNarrow(on) {
    ui.classList.toggle("is-narrow", on);
    narrowBtn.setAttribute("aria-pressed", String(on));
  }
  function nameNarrow() {
    if (!narrowBtn.matches(":hover, :focus-visible")) { if (reading) reading.refresh(); return; }
    window.TFS_READING.label(document.getElementById("rb-look-name"), ui.classList.contains("is-narrow") ? "rb.narrow" : "rb.wide");
  }
  try { setNarrow(window.localStorage.getItem(NARROW_KEY) === "1"); } catch (e) { setNarrow(false); }
  narrowBtn.addEventListener("click", function () {
    var on = !ui.classList.contains("is-narrow");
    setNarrow(on);
    nameNarrow();
    try { window.localStorage.setItem(NARROW_KEY, on ? "1" : "0"); } catch (e) { /* ignora */ }
  });
  ["pointerenter", "pointerleave", "focus", "blur"].forEach(function (type) {
    narrowBtn.addEventListener(type, function () { window.setTimeout(nameNarrow, 0); });
  });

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
