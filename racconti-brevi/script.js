/* Logica solo della pagina "Racconti brevi" (controllo dispositivo e titolo della scheda sono in ../js/page.js).
   1) Benvenuto: la riflessione di Sakrem al centro e "Clicca per entrare". Il click (o Invio/Spazio) fa svanire
      "Clicca per entrare" e comparire il resto (titolo "Racconti brevi", visualizzazione scelta, pulsanti della pagina)
   2) Tre visualizzazioni dell'elenco, a scelta del visitatore (pallini sotto la lingua, si ricorda nel browser):
        panel    = pannello a sinistra con filtri e lista che scorre, testo al centro
        drawer   = linguetta "Indice" che apre un cassetto con le schede
        contents = sommario al centro (i generi come capitoli)
      L'elenco nasce da racconti.json; i titoli sono tradotti in ../js/i18n.js (chiave rb.story.<id>) */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var cfg = window.TFS_CONFIG;
  var page = document.getElementById("page");
  var ui = document.getElementById("rb-ui");

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fadeMs = reduceMotion ? 0 : cfg.transition.fadeMs;
  var gapMs = reduceMotion ? 0 : cfg.transition.gapMs;
  document.documentElement.style.setProperty("--fade-ms", fadeMs + "ms");

  /* ---------- 1) Benvenuto ---------- */

  var entered = false;

  function enter() {
    if (entered) return;
    entered = true;
    page.classList.add("is-entered"); // il resto lo fa il css (dissolvenze di durata --fade-ms)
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
  var SIDE_KEY = "tfs.rb.side"; // lato della lista dei racconti
  var VIEWS = ["panel", "drawer", "contents"];
  var GENRES = ["psychological", "romance", "horror"];
  var GENRE_KEY = {
    psychological: "rb.genrePsychological",
    romance: "rb.genreRomance",
    horror: "rb.genreHorror"
  };

  var stories = [];
  var current = null; // id del racconto aperto
  var filter = "all"; // filtro del pannello
  var view = "panel";

  var els = {
    chips: document.getElementById("rb-chips"),
    plist: document.getElementById("rb-plist"),
    grid: document.getElementById("rb-grid"),
    toc: document.getElementById("rb-toc"),
    handle: document.getElementById("rb-handle"),
    bar: document.getElementById("rb-bar"),
    thumb: document.getElementById("rb-thumb"),
    back: document.getElementById("rb-back"),
    rtags: document.getElementById("rb-rtags"),
    rtitle: document.getElementById("rb-rtitle"),
    rmeta: document.getElementById("rb-rmeta"),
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

  function minutes(s) {
    return s.minuti ? s.minuti + " min" : "";
  }

  /* Stato: preface = riflessione al centro; list = elenco del sommario; story = testo di un racconto.
     La riflessione si spegne solo dopo l'ingresso (prima deve vedersi) e solo se al centro c'è altro. */
  function syncPreface() {
    page.classList.toggle("is-reading", entered && ui.getAttribute("data-state") !== "preface");
  }

  function setState(state) {
    var from = ui.getAttribute("data-state");
    // quando la riflessione svanisce, l'elenco o il testo compaiono dopo di lei
    ui.style.setProperty("--rb-delay", from === "preface" && state !== "preface" ? fadeMs + gapMs + "ms" : "0ms");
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

  function closeDrawer() {
    ui.classList.remove("is-open");
    els.handle.setAttribute("aria-expanded", "false");
  }

  // testo tradotto che segue anche i cambi di lingua
  function label(el, key) {
    el.setAttribute("data-i18n", key);
    el.textContent = tr(key);
  }

  // Lista dei racconti a sinistra (opzioni a destra) o il contrario. Il pulsante dice dove la spingerà
  function setSide(right, save) {
    closeDrawer();
    ui.classList.toggle("is-flipped", right);
    label(document.getElementById("rb-side-name"), right ? "rb.listToLeft" : "rb.listToRight");
    if (save) {
      try { window.localStorage.setItem(SIDE_KEY, right ? "right" : "left"); } catch (e) { /* ignora */ }
    }
  }

  function setView(next, save) {
    if (VIEWS.indexOf(next) < 0) next = "panel";
    view = next;
    ui.setAttribute("data-view", next);
    Array.prototype.forEach.call(els.views.querySelectorAll(".rb__view"), function (b) {
      b.setAttribute("aria-checked", b.getAttribute("data-view") === next ? "true" : "false");
    });
    label(document.getElementById("rb-view-name"), { panel: "rb.viewPanel", drawer: "rb.viewDrawer", contents: "rb.viewContents" }[next]);
    closeDrawer();
    setState(next === "contents" ? "list" : "preface");
    if (save) {
      try { window.localStorage.setItem(STORAGE_KEY, next); } catch (e) { /* ignora */ }
    }
  }

  /* ----- disegno degli elenchi ----- */

  var chipPrev = document.getElementById("rb-chip-prev");
  var chipNext = document.getElementById("rb-chip-next");

  function renderChips() {
    els.chips.textContent = "";
    chipObserver.observe(els.chips);
    ["all"].concat(GENRES).forEach(function (g) {
      var b = make("button", "rb__chip" + (filter === g ? " is-on" : ""), g === "all" ? "rb.all" : GENRE_KEY[g], g === "all" ? "" : g);
      b.type = "button";
      b.setAttribute("data-filter", g);
      els.chips.appendChild(b);
      chipObserver.observe(b);
    });
    layoutChips();
  }

  // Si vede un genere solo, al centro: le freccette passano al precedente o al successivo e filtrano l'elenco
  var first = 0; // genere visibile (quello scelto)

  function layoutChips() {
    var kids = Array.prototype.slice.call(els.chips.children);
    if (!kids.length) return;
    kids.forEach(function (k) { k.hidden = false; });
    first = Math.max(0, Math.min(first, kids.length - 1));
    kids.forEach(function (k, i) { k.hidden = i !== first; });
    chipPrev.disabled = first === 0;
    chipNext.disabled = first === kids.length - 1;
  }

  // Un clic sposta di un genere alla volta
  function stepChips(dir) {
    var next = els.chips.children[first + dir];
    if (!next) return;
    first += dir;
    layoutChips();
    selectChip(next);
  }

  function selectChip(chip) {
    filter = chip.getAttribute("data-filter");
    Array.prototype.forEach.call(els.chips.children, function (c) { c.classList.toggle("is-on", c === chip); });
    renderPanel();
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
  if (window.ResizeObserver) new ResizeObserver(updateBar).observe(els.plist);

  // ricalcola quando cambiano le scritte (lingua, font) o la grandezza della finestra
  var chipObserver = window.ResizeObserver ? new ResizeObserver(layoutChips) : { observe: function () {} };

  // Ordine alfabetico del titolo nella lingua scelta
  function sorted() {
    var coll = new Intl.Collator(document.documentElement.lang || "en");
    return stories.slice().sort(function (a, b) { return coll.compare(tr(titleKey(a)), tr(titleKey(b))); });
  }

  function renderPanel() {
    els.plist.textContent = "";
    sorted().forEach(function (s) {
      if (filter !== "all" && s.genere !== filter) return;
      var row = make("button", "rb__row", "", s.genere);
      row.type = "button";
      row.setAttribute("data-id", s.id);
      row.appendChild(make("span", "rb__row-title", titleKey(s)));
      var sub = make("span", "rb__row-sub");
      sub.appendChild(make("span", "", GENRE_KEY[s.genere]));
      if (minutes(s)) sub.appendChild(document.createTextNode(" · " + minutes(s)));
      row.appendChild(sub);
      els.plist.appendChild(row);
    });
    markCurrent();
    updateBar();
  }

  function renderDrawer() {
    els.grid.textContent = "";
    sorted().forEach(function (s) {
      var card = make("button", "rb__card", "", s.genere);
      card.type = "button";
      card.setAttribute("data-id", s.id);
      card.appendChild(make("span", "rb__tag", GENRE_KEY[s.genere], s.genere));
      card.appendChild(make("span", "rb__card-title", titleKey(s)));
      if (s.incipit) {
        var p = make("span", "rb__card-text");
        p.textContent = s.incipit;
        card.appendChild(p);
      }
      if (minutes(s)) {
        var m = make("span", "rb__min");
        m.textContent = minutes(s);
        card.appendChild(m);
      }
      els.grid.appendChild(card);
    });
  }

  function renderToc() {
    els.toc.textContent = "";
    GENRES.forEach(function (g) {
      var list = sorted().filter(function (s) { return s.genere === g; });
      if (!list.length) return;
      var sec = make("section", "rb__toc-gen", "", g);
      sec.appendChild(make("h2", "rb__toc-title", GENRE_KEY[g]));
      list.forEach(function (s) {
        var item = make("button", "rb__toc-item");
        item.type = "button";
        item.setAttribute("data-id", s.id);
        item.appendChild(make("span", "", titleKey(s)));
        item.appendChild(document.createElement("i"));
        if (minutes(s)) {
          var m = make("span", "rb__min");
          m.textContent = minutes(s);
          item.appendChild(m);
        }
        sec.appendChild(item);
      });
      els.toc.appendChild(sec);
    });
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
    els.rtags.textContent = "";
    els.rtags.appendChild(make("span", "rb__tag", GENRE_KEY[s.genere], s.genere));
    els.rtitle.setAttribute("data-i18n", titleKey(s));
    els.rtitle.textContent = tr(titleKey(s));
    els.rmeta.textContent = "";
    if (minutes(s)) els.rmeta.appendChild(make("span", "rb__min")).textContent = minutes(s);
    els.rbody.textContent = "";
    // il testo vero arriverà da s.testo (file di ogni racconto); finché è vuoto, un avviso
    els.rbody.appendChild(make("p", "rb__placeholder", "rb.placeholder"));
    els.reader.scrollTop = 0;
    closeDrawer();
    setState("story");
  }

  /* ----- eventi ----- */

  els.chips.addEventListener("click", function (e) {
    var b = e.target.closest(".rb__chip");
    if (b) selectChip(b);
  });

  [els.plist, els.grid, els.toc].forEach(function (box) {
    box.addEventListener("click", function (e) {
      var item = e.target.closest("[data-id]");
      if (item) openStory(item.getAttribute("data-id"));
    });
  });

  els.handle.addEventListener("click", function () {
    var open = !ui.classList.contains("is-open");
    ui.classList.toggle("is-open", open);
    els.handle.setAttribute("aria-expanded", open ? "true" : "false");
  });

  chipPrev.addEventListener("click", function () { stepChips(-1); });
  chipNext.addEventListener("click", function () { stepChips(1); });
  window.addEventListener("resize", layoutChips);

  els.back.addEventListener("click", function () { setState("list"); });

  // Il titolo "Racconti brevi" riporta la riflessione. Nel sommario, che di suo occupa il centro, un secondo click torna all'elenco
  document.getElementById("rb-home").addEventListener("click", function () {
    var state = ui.getAttribute("data-state");
    closeDrawer();
    if (view === "contents") setState(state === "preface" ? "list" : "preface");
    else setState("preface");
  });

  els.views.addEventListener("click", function (e) {
    var b = e.target.closest(".rb__view");
    if (b) setView(b.getAttribute("data-view"), true);
  });

  document.getElementById("rb-side").addEventListener("click", function () {
    setSide(!ui.classList.contains("is-flipped"), true);
  });

  /* ----- avvio ----- */

  function render() {
    renderChips();
    renderPanel();
    renderDrawer();
    renderToc();
  }

  // cambiando lingua cambiano i titoli, quindi anche l'ordine
  new MutationObserver(function () {
    renderPanel();
    renderDrawer();
    renderToc();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  var saved = null;
  try { saved = window.localStorage.getItem(STORAGE_KEY); } catch (e) { /* ignora */ }
  setView(saved, false);
  var side = null;
  try { side = window.localStorage.getItem(SIDE_KEY); } catch (e) { /* ignora */ }
  setSide(side === "right", false);

  fetch("racconti.json", { cache: "no-cache" })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      stories = (data && data.racconti) || [];
      render();
    })
    .catch(function () { /* senza elenco la pagina resta con la sola riflessione */ });
})();
