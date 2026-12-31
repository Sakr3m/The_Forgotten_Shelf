/* Racconti brevi, versione telefono (schermo in verticale, sotto i 600 px: js/device.js). La versione PC resta in
   script.js e style.css. Qui: ingresso, scaffale a schede, lettura a tutto schermo, lettore e menu sempre in basso,
   lingua sempre in alto. Testi, lingue, lettore, barretta di caricamento e mi piace sono quelli del sito. */

(function () {
  var device = window.TFS_DEVICE;
  var body = document.body;

  function tr(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }
  function el(tag, attrs, parent) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }
  function text(tag, attrs, key, parent) { // testo che segue la lingua (js/lang.js)
    var n = el(tag, attrs, parent);
    n.setAttribute("data-i18n", key);
    n.textContent = tr(key);
    return n;
  }
  function named(n, key) {
    n.setAttribute("data-i18n-label", key);
    n.setAttribute("aria-label", tr(key));
    return n;
  }
  function icon(d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; }
  function pal(id, key, html, parent) {
    var b = el("button", { type: "button", "class": "ph-pal", id: id }, parent);
    b.innerHTML = html;
    return named(b, key);
  }
  function read(key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } }
  function write(key, value) { try { window.localStorage.setItem(key, value); } catch (e) { /* ignora */ } }

  if (device.isTablet) { // versione PC su iPad: cambia solo l'invito a entrare
    var tap = document.querySelector("#rb-welcome .home__hint");
    tap.setAttribute("data-i18n", "rb.tap");
    tap.textContent = tr("rb.tap");
  }

  // telefono in orizzontale: solo l'invito a girarlo
  if (device.isPhone || device.isRotate) {
    var turn = el("div", { id: "ph-rotate" }, body);
    turn.innerHTML = icon("M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2");
    text("p", {}, "rb.rotate", turn);
  }
  if (!device.isPhone) return;

  // iPhone ignora il CSS per lo zoom con due dita: si ferma il gesto
  ["gesturestart", "gesturechange"].forEach(function (type) {
    document.addEventListener(type, function (e) { e.preventDefault(); }, { passive: false });
  });

  var cfg = window.TFS_CONFIG;
  var root = el("div", { id: "ph" }, body);

  /* ---------- ingresso ---------- */
  var intro = document.getElementById("rb-welcome");
  intro.className = "ph-intro";
  intro.querySelector(".rb__intro").className = "ph-quote";
  intro.querySelector(".rb__sign").className = "ph-sign";
  intro.querySelector(".rb__hint-box").className = "ph-hint";
  var hint = intro.querySelector(".home__hint");
  hint.setAttribute("data-i18n", "rb.tap");
  hint.textContent = tr("rb.tap");
  root.appendChild(intro);

  // is-entered resta anche tornando alla frase dal titolo: menu e lettore non spariscono più
  function enter() { root.classList.add("is-in", "is-entered"); }
  intro.addEventListener("click", enter); // finché carica, il clic lo ferma js/preload.js

  /* ---------- scaffale ---------- */
  var GENRES = ["psychological", "romance", "horror", "legend", "elegy", "thriller", "surreal"];
  var genreKey = function (g) { return g === "all" ? "rb.all" : "rb.genre" + g.charAt(0).toUpperCase() + g.slice(1); };
  var top = el("div", { id: "ph-top" }, root);
  var title = text("button", { type: "button", id: "ph-title" }, "menu.shortStories", top);
  var dots = el("div", { id: "ph-dots", role: "radiogroup" }, top);
  var genreName = el("p", { id: "ph-genre" }, top);
  var feed = el("div", { id: "ph-feed" }, root);
  var stories = [], filter = "all", current = null;

  title.addEventListener("click", function () { root.classList.remove("is-in"); });

  function tags(s) { return [s.genere].concat(s.tags || []); }
  function shown() {
    var coll = new Intl.Collator(document.documentElement.lang || "en");
    return stories
      .filter(function (s) { return filter === "all" || tags(s).indexOf(filter) >= 0; })
      .sort(function (a, b) { return coll.compare(tr("rb.story." + a.id), tr("rb.story." + b.id)); });
  }
  function find(id) { return stories.filter(function (s) { return s.id === id; })[0]; }

  ["all"].concat(GENRES).forEach(function (g) {
    var b = el("button", { type: "button", role: "radio", "data-filter": g }, dots);
    if (g !== "all") b.setAttribute("data-genre", g);
    named(b, genreKey(g));
    b.addEventListener("click", function () {
      filter = g;
      paintShelf();
      feed.scrollTop = 0;
    });
  });

  function paintShelf() {
    Array.prototype.forEach.call(dots.children, function (b) {
      b.setAttribute("aria-checked", String(b.getAttribute("data-filter") === filter));
    });
    genreName.textContent = tr(genreKey(filter));
    if (filter === "all") genreName.removeAttribute("data-genre");
    else genreName.setAttribute("data-genre", filter);
    feed.textContent = "";
    shown().forEach(function (s) {
      var card = el("article", { "class": "ph-card", "data-id": s.id, "data-genre": s.genere, role: "button", tabindex: "0" }, feed);
      el("div", { "class": "ph-art", "aria-hidden": "true" }, card); // qui andrà l'immagine del racconto
      var meta = el("div", { "class": "ph-meta" }, card);
      var line = el("span", {}, meta);
      tags(s).forEach(function (g, i) {
        if (i) line.appendChild(document.createTextNode(" \u00b7 "));
        el("span", { "data-genre": g, "class": "ph-tag" }, line).textContent = tr(genreKey(g));
      });
      el("span", { "class": "ph-time" }, meta).textContent = (s.minuti || "\u2013") + " " + tr("rb.min");
      el("h2", {}, card).textContent = tr("rb.story." + s.id);
      el("p", { "class": "ph-desc" }, card).textContent = tr("rb.desc." + s.id) || tr("rb.descSoon");
    });
  }
  feed.addEventListener("click", function (e) {
    var card = e.target.closest(".ph-card");
    if (card) open(card.getAttribute("data-id"));
  });

  /* ---------- lettura ---------- */
  var reader = el("section", { id: "ph-reader", "data-font-ebg": "" }, root);
  var rbar = el("div", { id: "ph-rbar" }, reader);
  var aa = pal("ph-aa", "rb.textSize", "Aa", rbar);
  var progress = el("div", { id: "ph-progress" }, reader);
  var scroll = el("div", { id: "ph-scroll" }, reader);
  var h1 = el("h1", {}, scroll);
  var rights = el("p", { id: "ph-rights" }, scroll);
  var box = el("div", { id: "ph-body" }, scroll);
  var end = el("div", { id: "ph-end" }, scroll);
  var like = pal("ph-like", "rb.like", icon("M12 20s-8-4.800-8-11a4.500 4.500 0 0 1 8-2.800A4.500 4.500 0 0 1 20 9c0 6.200-8 11-8 11z"), end);
  var likeName = el("span", { id: "ph-like-name" }, end);
  text("p", {}, "rb.share", end);
  var nextBox = el("button", { type: "button", id: "ph-next" }, scroll);
  var nextId = null, busy = true, holdBar = null;

  // virgolette e grandezza: le stesse scelte della versione PC
  var quotes = read("tfs.rb.quotes");
  if (quotes !== "angle" && quotes !== "curly") quotes = null;
  var SIZES = { "1": ["15px", "25px"], "1.33": ["20px", "35px"], "1.67": ["25px", "45px"] };
  var size = SIZES[read("tfs.rb.zoom")] ? read("tfs.rb.zoom") : "1.33";

  function setSize(z) {
    size = z;
    reader.style.setProperty("--ph-size", SIZES[z][0]);
    reader.style.setProperty("--ph-line", SIZES[z][1]);
  }

  /* mi piace: stessi ID e stesso Worker della versione PC (script.js) */
  var likes = {}, totals = {}, sending = {};
  try { likes = JSON.parse(read("tfs.likes")) || {}; } catch (e) { likes = {}; }
  function paintLike() {
    var key = "rb-" + current;
    like.setAttribute("aria-pressed", String(!!likes[key]));
    likeName.textContent = tr("rb.like") + (totals[key] > 0 ? " \u00b7 " + totals[key].toLocaleString(document.documentElement.lang) : "");
  }
  function setLike(key, on) {
    if (totals[key] !== undefined) totals[key] = Math.max(0, totals[key] + (on ? 1 : -1));
    if (on) likes[key] = 1;
    else delete likes[key];
    write("tfs.likes", JSON.stringify(likes));
    paintLike();
  }
  like.addEventListener("click", function () {
    var key = "rb-" + current;
    if (sending[key]) return;
    var on = !likes[key];
    sending[key] = true;
    setLike(key, on);
    window.fetch(cfg.likes.endpoint, { method: "POST", body: JSON.stringify({ id: key, liked: on }), keepalive: true })
      .then(function (r) { if (!r.ok) throw new Error(r.status); })
      .catch(function () { setLike(key, !on); })
      .then(function () { delete sending[key]; });
  });
  function loadTotals() {
    window.fetch(cfg.likes.totals, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        Object.keys(data).forEach(function (k) { if (!sending[k]) totals[k] = data[k]; });
        paintLike();
      })
      .catch(function () { /* senza totali resta solo la scritta */ });
  }

  function paintNext() {
    var list = shown();
    var i = list.map(function (s) { return s.id; }).indexOf(current);
    var next = list.length > 1 ? list[(i + 1) % list.length] : null; // dopo l'ultimo si riparte dal primo, sempre dello stesso genere
    nextId = next && next.id;
    nextBox.hidden = !next;
    nextBox.textContent = "";
    if (!next) return;
    nextBox.setAttribute("data-genre", next.genere);
    el("span", {}, nextBox).textContent = "\u2191";
    el("b", {}, nextBox).textContent = tr("rb.story." + next.id);
    el("span", {}, nextBox).textContent = (next.minuti || "\u2013") + " " + tr("rb.min");
    holdBar = el("i", {}, el("span", { id: "ph-hold" }, nextBox));
  }

  function fill(s) {
    h1.textContent = tr("rb.story." + s.id);
    rights.textContent = "\u00a9 2026 Sakrem \u00b7 " + tr("rb.rights");
    paintLike();
    paintNext();
    var loading = fetch((window.TFS_DIR || "") + s.testo, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        if (current !== s.id) return;
        window.TFS_READING.fillText(box, data, "ph-date", quotes);
        end.hidden = false;
      })
      .catch(function () {
        if (current !== s.id) return;
        box.textContent = tr("rb.placeholder");
      })
      .then(function () {
        busy = false;
        document.dispatchEvent(new Event("tfs:work-ready")); // link diretto: ora si può mostrare (js/fonts.js)
      });
    if (window.TFS_PENDING) window.TFS_PENDING.push(loading);
  }

  var pushed = false; // il tasto "indietro" del telefono chiude il racconto
  function open(id) {
    var s = find(id);
    if (!s) return;
    current = id;
    busy = true;
    box.textContent = "";
    end.hidden = true;
    reader.setAttribute("data-genre", s.genere);
    root.classList.add("is-reading");
    body.classList.add("ph-reading"); // la tendina della lingua sta fuori da #ph
    quiet(false);
    scroll.scrollTop = 0;
    progress.style.width = "0";
    if (!pushed && window.history.pushState) { window.history.pushState({ ph: 1 }, ""); pushed = true; }
    fill(s);
    loadTotals();
  }
  function hideReader() {
    current = null;
    pushed = false;
    root.classList.remove("is-reading");
    body.classList.remove("ph-reading");
    quiet(false);
  }
  function quiet(on) {
    root.classList.toggle("is-quiet", on);
    body.classList.toggle("ph-quiet", on);
  }
  function close() {
    if (pushed) window.history.back();
    else hideReader();
  }
  window.addEventListener("popstate", hideReader);
  nextBox.addEventListener("click", function () { open(nextId); });

  box.addEventListener("click", function () { quiet(!root.classList.contains("is-quiet")); });

  scroll.addEventListener("scroll", function () {
    var textEnd = Math.max(1, end.offsetTop - scroll.clientHeight);
    progress.style.width = Math.min(100, scroll.scrollTop / textEnd * 100) + "%";
  });

  /* al racconto successivo si passa solo tenendo tirato il fondo col dito per 1,5 secondi (una barretta mostra quanto manca):
     uno scorrimento lanciato per gioco, o il dito tolto prima, non cambiano pagina */
  var HOLD = 1500, PULL = 30;
  var anchor = null, started = 0, frame = 0;
  function atBottom() { return scroll.scrollTop >= scroll.scrollHeight - scroll.clientHeight - 2; }
  function release() {
    window.cancelAnimationFrame(frame);
    anchor = null;
    started = 0;
    nextBox.classList.remove("is-holding");
    if (holdBar) holdBar.style.width = "0";
  }
  function tick(now) {
    if (!current || !atBottom()) return release();
    if (!started) started = now;
    var done = Math.min(1, (now - started) / HOLD);
    holdBar.style.width = done * 100 + "%";
    if (done < 1) { frame = window.requestAnimationFrame(tick); return; }
    release();
    open(nextId);
  }
  scroll.addEventListener("touchmove", function (e) {
    var y = e.touches[0].clientY;
    if (busy || !nextId || e.touches.length > 1 || !atBottom()) return release();
    if (anchor === null) { anchor = y; return; }
    var holding = nextBox.classList.contains("is-holding");
    if (!holding && anchor - y >= PULL) { nextBox.classList.add("is-holding"); frame = window.requestAnimationFrame(tick); }
    else if (holding && anchor - y < PULL / 2) release(); // il dito è tornato indietro
  }, { passive: true });
  ["touchend", "touchcancel"].forEach(function (type) { scroll.addEventListener(type, release, { passive: true }); });

  // trascinando verso destra si torna allo scaffale (è il gesto al posto della freccia; vale anche "indietro" del telefono)
  var x0 = 0, y0 = 0;
  reader.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  reader.addEventListener("touchend", function (e) {
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (dx > 70 && Math.abs(dy) < 50) close();
  }, { passive: true });

  /* ---------- lettore in basso, menu in alto a sinistra ---------- */
  var dock = el("div", { "class": "ph-keep", id: "ph-dock" }, root);
  function control(id, className) {
    var b = document.getElementById(id);
    b.className = className;
    dock.appendChild(b);
  }
  control("music-prev", "ph-skip");
  control("music-play", "ph-play");
  control("music-next", "ph-skip");
  // icone ritagliate sul disegno: così la misura data dal CSS è quella che si vede
  function crop(button, selector, viewBox) { button.querySelector(selector).setAttribute("viewBox", viewBox); }
  crop(document.getElementById("music-prev"), "svg", "4.5 4 16 16");
  crop(document.getElementById("music-next"), "svg", "3.5 4 16 16");
  crop(document.getElementById("music-play"), ".music__icon-play", "5.5 4 16 16");
  crop(document.getElementById("music-play"), ".music__icon-pause", "4 4 16 16");
  var track = el("div", { id: "ph-track" }, dock);
  ["music-title", "music-bar"].forEach(function (id) {
    var n = document.getElementById(id);
    n.className = "ph-" + id;
    track.appendChild(n);
  });
  var more = pal("ph-more", "rb.menu", icon("M4 7h16M4 12h16M4 17h16"), root); // in alto a sinistra
  more.classList.add("ph-keep");
  crop(more, "svg", "3 3 18 18"); // 20 px visibili

  var shade = el("div", { "class": "ph-keep", id: "ph-shade" }, root);
  var menu = el("nav", { "class": "ph-keep ph-sheet", id: "ph-menu" }, root);
  var textSheet = el("div", { "class": "ph-keep ph-sheet", id: "ph-text" }, root);

  /* finestre sopra la pagina: si aprono e si chiudono col pulsante del sito (nascosto al telefono); qui si aggiunge la X.
     La chiude anche il tasto "indietro" del telefono */
  var WINDOWS = { "report-button": ".rp", "steam": ".st" };
  var openButton = null;
  function openWindow(source, selector) {
    sheet(null);
    source.click();
    var win = document.querySelector("body > " + selector);
    if (!win) return;
    if (!win.querySelector(".ph-x")) {
      var x = el("button", { type: "button", "class": "ph-x" }, win);
      x.innerHTML = icon("M6 6l12 12M18 6L6 18");
      named(x, "tl.close");
      x.addEventListener("click", function () { window.history.back(); });
    }
    if (document.activeElement) document.activeElement.blur(); // niente tastiera che salta su da sola
    openButton = source;
    window.history.pushState({ phWindow: 1 }, "");
  }
  window.addEventListener("popstate", function () {
    if (!openButton) return;
    var b = openButton;
    openButton = null;
    b.click();
  });

  // I pallini del sito, senza Informazioni (in verticale non c'è). Spenti e barrati quelli che al telefono non hanno ancora la loro versione
  [
    ["home-link", "rb.home"], ["sections", "sections.label"], ["social", "Social"], ["coffee", "coffee.label"],
    ["report-button", "rb.report"], ["steam", "Steam"], ["timeline", "Timeline"]
  ].forEach(function (p) {
    var source = document.getElementById(p[0]);
    if (!source) return;
    var link = p[0] === "coffee" && cfg.links.coffee;
    // Segnala e Steam aprono la finestra del sito (js/report.js, js/steam.js), rivista per il telefono in phone.css
    var opens = !!WINDOWS[p[0]] && !source.classList.contains("is-disabled");
    var on = link || opens;
    var item = el(link ? "a" : opens ? "button" : "span", { "class": "ph-item" + (on ? "" : " is-off") }, menu);
    if (link) { item.href = cfg.links.coffee; item.target = "_blank"; item.rel = "noopener"; }
    if (opens) {
      item.type = "button";
      item.addEventListener("click", function () { openWindow(source, WINDOWS[p[0]]); });
    }
    var round = el("span", { "class": "ph-pal" }, item);
    var svg = source.querySelector("svg");
    if (svg) round.appendChild(svg.cloneNode(true));
    else round.innerHTML = icon("M3 12h18M7 8v8M12 6v12M17 8v8");
    if (p[1].indexOf(".") > 0) text("span", {}, p[1], item);
    else el("span", {}, item).textContent = p[1];
  });

  var sizeRow = el("div", { "class": "ph-trio" }, textSheet);
  var sizeButtons = Object.keys(SIZES).sort().map(function (z) {
    var b = pal("", { "1": "rb.fontSmall", "1.33": "rb.fontMid", "1.67": "rb.fontBig" }[z], "A", sizeRow);
    b.removeAttribute("id");
    b.style.fontSize = SIZES[z][0];
    b.addEventListener("click", function () {
      setSize(z);
      write("tfs.rb.zoom", z);
      paintSizes();
    });
    b.tfsZoom = z;
    return b;
  });
  el("span", { "class": "ph-sep", "aria-hidden": "true" }, sizeRow);
  var quotesButton = pal("ph-quotes", "bk.quotes", "", sizeRow);
  function quotesNow() {
    var p = box.querySelector("p[lang]");
    return window.TFS_READING.quoteStyle(p ? p.lang : document.documentElement.lang, quotes);
  }
  function paintSizes() {
    sizeButtons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.tfsZoom === size)); });
    quotesButton.textContent = quotesNow() === "angle" ? "\u00ab\u00bb" : "\u201c\u201d";
  }
  quotesButton.addEventListener("click", function () {
    quotes = quotesNow() === "angle" ? "curly" : "angle";
    Array.prototype.forEach.call(box.querySelectorAll("p"), function (p) {
      if (p.tfsText !== undefined) p.textContent = window.TFS_READING.quotes(p.tfsText, p.lang, quotes);
    });
    write("tfs.rb.quotes", quotes);
    paintSizes();
  });

  // spazi dei pannelli: multipli di 5; l'avanzo (pochi px) va ai lati dello schermo, mai tra pallino e bordo
  function five(v) { return Math.floor(v / 5) * 5; }
  function space() {
    var w = root.clientWidth;
    var m = five(w - 244), a = Math.ceil(m / 15) * 5; // menu: 244 = 10 + 10 ai lati, 4 pallini, 10 + 10 dentro, 4 di bordo
    menu.style.setProperty("--a", a + "px");
    menu.style.setProperty("--b", (m - 2 * a) + "px");
    menu.style.left = menu.style.right = (w - 224 - m) / 2 + "px";
    var t = five(w - 220), g = Math.round(t / 20) * 5; // impostazioni di lettura
    textSheet.style.setProperty("--g", g + "px");
    textSheet.style.setProperty("--h", (t - 2 * g) + "px");
  }
  space();
  window.addEventListener("resize", space);

  function sheet(target) {
    [menu, textSheet].forEach(function (s) { s.classList.toggle("is-open", s === target); });
    shade.classList.toggle("is-open", !!target);
  }
  more.addEventListener("click", function () { sheet(menu); });
  aa.addEventListener("click", function () { paintSizes(); sheet(textSheet); });
  shade.addEventListener("click", function () { sheet(null); });

  // le larghezze date dal testo (titolo, invito a entrare) vanno al multiplo di 5
  function snap() {
    [title, hint].forEach(function (n) {
      n.style.width = "";
      var w = n.getBoundingClientRect().width;
      if (w) n.style.width = Math.ceil(w / 5 - 0.01) * 5 + "px"; // in su, così il testo non va a capo
    });
  }
  document.addEventListener("tfs:lang", function () { window.setTimeout(snap, 0); });
  if (document.fonts) {
    document.fonts.ready.then(snap);
    if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", snap);
  }

  /* ---------- avvio e cambio lingua ---------- */
  setSize(size);
  new MutationObserver(function () {
    paintShelf();
    var s = current && find(current);
    if (s) fill(s);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  fetch((window.TFS_DIR || "") + "racconti.json", { cache: "no-cache" })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      stories = (data && data.racconti) || [];
      paintShelf();
      if (window.TFS_WORK) { enter(); open(window.TFS_WORK.id); } // indirizzo di un singolo racconto
    })
    .catch(function () { /* senza elenco resta la sola riflessione */ });
})();
