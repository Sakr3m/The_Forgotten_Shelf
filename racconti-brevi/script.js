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
    fold: document.getElementById("rb-fold"),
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

  function setView(next, save) {
    if (VIEWS.indexOf(next) < 0) next = "panel";
    view = next;
    ui.setAttribute("data-view", next);
    Array.prototype.forEach.call(els.views.querySelectorAll(".rb__view"), function (b) {
      b.setAttribute("aria-checked", b.getAttribute("data-view") === next ? "true" : "false");
    });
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

  // Si vedono solo generi interi, al massimo tre (due se la lingua ha parole lunghe)
  var MAX_CHIPS = 3;
  var first = 0; // primo genere visibile

  function layoutChips() {
    var kids = Array.prototype.slice.call(els.chips.children);
    if (!kids.length) return;
    kids.forEach(function (k) { k.hidden = false; });
    var space = els.chips.getBoundingClientRect().width;
    var gap = parseFloat(window.getComputedStyle(els.chips).columnGap) || 0;
    var widths = kids.map(function (k) { return k.getBoundingClientRect().width; });
    // quanti ne entrano partendo da "from"
    function fit(from) {
      var used = 0, n = 0;
      while (n < MAX_CHIPS && from + n < kids.length) {
        used += widths[from + n] + (n ? gap : 0);
        if (n && used > space + 0.5) break;
        n++;
      }
      return n;
    }
    // non si va oltre il punto in cui l'ultimo genere è già in vista
    var last = 0;
    while (last + fit(last) < kids.length) last++;
    first = Math.max(0, Math.min(first, last));
    var count = fit(first);
    kids.forEach(function (k, i) { k.hidden = i < first || i >= first + count; });
    chipPrev.disabled = first === 0;
    chipNext.disabled = first === last;
  }

  // Un clic sposta di un genere alla volta
  function stepChips(dir) {
    first += dir;
    layoutChips();
  }

  // ricalcola quando cambiano le scritte (lingua, font) o la grandezza della finestra
  var chipObserver = window.ResizeObserver ? new ResizeObserver(layoutChips) : { observe: function () {} };

  function renderPanel() {
    els.plist.textContent = "";
    stories.forEach(function (s) {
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
  }

  function renderDrawer() {
    els.grid.textContent = "";
    stories.forEach(function (s) {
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
      var list = stories.filter(function (s) { return s.genere === g; });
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
    if (!b) return;
    filter = b.getAttribute("data-filter");
    Array.prototype.forEach.call(els.chips.children, function (c) {
      c.classList.toggle("is-on", c === b);
    });
    renderPanel();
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

  els.fold.addEventListener("click", function () {
    var folded = !ui.classList.contains("is-folded");
    ui.classList.toggle("is-folded", folded);
    els.fold.setAttribute("aria-expanded", folded ? "false" : "true");
    els.fold.innerHTML = folded ? "&rsaquo;" : "&lsaquo;";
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

  /* ----- avvio ----- */

  function render() {
    renderChips();
    renderPanel();
    renderDrawer();
    renderToc();
  }

  els.views.querySelector(".rb__views-label").textContent = tr("rb.views");

  var saved = null;
  try { saved = window.localStorage.getItem(STORAGE_KEY); } catch (e) { /* ignora */ }
  setView(saved, false);

  fetch("racconti.json", { cache: "no-cache" })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      stories = (data && data.racconti) || [];
      render();
    })
    .catch(function () { /* senza elenco la pagina resta con la sola riflessione */ });
})();
