/* Versione verticale (telefono e tablet: js/device.js), parte comune alle pagine che ce l'hanno: ingresso, titolo,
   lettura a tutto schermo, lettore e menu in basso, finestre Segnala e Steam. Lo scaffale di ogni pagina sta nel
   suo phone.js, che chiama TFS_PHONE_UI(page) e riceve gli strumenti (o null se la pagina è in versione PC).

   page = { welcome: id del benvenuto, quote, sign, hint: i suoi pezzi, title: chiave del titolo,
            store: prefisso delle scelte salvate ("tfs.rb"), paint: ridisegna lo scaffale } */

window.TFS_PHONE_UI = function (page) {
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
    var tap = document.querySelector("#" + page.welcome + " .home__hint");
    tap.setAttribute("data-i18n", "rb.tap");
    tap.textContent = tr("rb.tap");
  }

  if (!device.isPhone) return null;

  // La pagina sta ferma: niente zoom. iPhone ignora il CSS, quindi si fermano il gesto e le due dita che scorrono;
  // maximum-scale evita anche l'ingrandimento da solo quando si va a scrivere.
  var viewport = document.querySelector('meta[name="viewport"]');
  if (viewport) viewport.content = "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no";
  ["gesturestart", "gesturechange", "touchmove"].forEach(function (type) {
    document.addEventListener(type, function (e) {
      if (type !== "touchmove" || e.touches.length > 1) e.preventDefault();
    }, { passive: false });
  });

  var cfg = window.TFS_CONFIG;
  var root = el("div", { id: "ph" }, body);

  /* ---------- ingresso ---------- */
  var intro = document.getElementById(page.welcome);
  intro.className = "ph-intro";
  if (page.quote) intro.querySelector(page.quote).className = "ph-quote";
  if (page.sign) intro.querySelector(page.sign).className = "ph-sign";
  intro.querySelector(page.hint).className = "ph-hint";
  var hint = intro.querySelector(".home__hint");
  hint.setAttribute("data-i18n", "rb.tap");
  hint.textContent = tr("rb.tap");
  root.appendChild(intro);

  // is-entered resta anche tornando alla frase dal titolo: menu e lettore non spariscono più
  function enter() { root.classList.add("is-in", "is-entered"); }
  intro.addEventListener("click", enter); // finché carica, il clic lo ferma js/preload.js

  /* ---------- scaffale: titolo, riga sotto e lista (li riempie la pagina) ---------- */
  var top = el("div", { id: "ph-top" }, root);
  var title = text("button", { type: "button", id: "ph-title" }, page.title, top);
  title.addEventListener("click", function () { root.classList.remove("is-in"); });
  var feed = el("div", { id: "ph-feed" }, root);
  var current = null; // il testo aperto: una funzione che lo descrive nella lingua di adesso

  /* ---------- lettura ---------- */
  var reader = el("section", { id: "ph-reader", "data-font-ebg": "" }, root);
  var rbar = el("div", { id: "ph-rbar" }, reader);
  var progress = el("div", { id: "ph-progress" }, reader);
  var scroll = el("div", { id: "ph-scroll" }, reader);
  // Ai lati del titolo due pallini piccoli (placeSides): a sinistra le impostazioni di lettura (grandezza e virgolette),
  // a destra "L'ho letto" (Racconti brevi)
  var sides = el("div", { id: "ph-donebox" }, scroll);
  var aa = pal("ph-aa", "rb.textSize", icon("M5 3v18M12 3v18M19 3v18M2.500 15h5M9.500 8h5M16.500 13h5"), sides);
  var done = el("button", { type: "button", id: "ph-done", "class": "ph-pal" }, sides);
  done.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var mark = null; // { is: function, toggle: function } del testo aperto
  function paintDone() {
    done.hidden = !mark;
    if (mark) {
      done.setAttribute("aria-pressed", String(!!mark.is()));
      done.setAttribute("aria-label", tr("rb.markRead"));
    }
    placeSides();
  }
  // il titolo resta al centro: i pallini vanno a 15 px dalle lettere, ai due lati, a metà della prima riga
  function placeSides() {
    if (!h1.firstChild) return;
    var range = document.createRange();
    range.selectNodeContents(h1);
    var lines = Array.prototype.slice.call(range.getClientRects());
    if (!lines.length) return;
    var left = Math.min.apply(null, lines.map(function (r) { return r.left; }));
    var right = Math.max.apply(null, lines.map(function (r) { return r.right; }));
    var box = sides.getBoundingClientRect();
    var top = Math.round(lines[0].top + lines[0].height / 2 - box.top) - 15 + "px";
    aa.style.left = Math.floor(left - box.left) - 45 + "px";
    done.style.left = Math.ceil(right - box.left) + 15 + "px";
    aa.style.top = done.style.top = top;
  }
  window.addEventListener("resize", placeSides);
  if (document.fonts) document.fonts.addEventListener("loadingdone", placeSides); // il carattere del titolo può arrivare dopo
  done.addEventListener("click", function () { mark.toggle(); paintDone(); });
  var h1 = el("h1", {}, scroll);
  var subtitle = el("p", { id: "ph-sub" }, scroll);
  var rights = el("p", { id: "ph-rights" }, scroll);
  var box = el("div", { id: "ph-body" }, scroll);
  var end = el("div", { id: "ph-end" }, scroll);
  var like = pal("ph-like", "rb.like", icon("M12 20s-8-4.800-8-11a4.500 4.500 0 0 1 8-2.800A4.500 4.500 0 0 1 20 9c0 6.200-8 11-8 11z"), end);
  var likeName = el("span", { id: "ph-like-name" }, end);
  text("p", {}, "rb.share", end);
  var nextBox = el("button", { type: "button", id: "ph-next" }, scroll);
  var nextItem = null, busy = true, holdBar = null, likeKey = "";

  // virgolette e grandezza: le stesse scelte della versione PC
  var quotes = read(page.store + ".quotes");
  if (quotes !== "angle" && quotes !== "curly") quotes = null;
  var SIZES = { "1": ["15px", "25px"], "1.33": ["20px", "35px"], "1.67": ["25px", "45px"] };
  var size = SIZES[read(page.store + ".zoom")] ? read(page.store + ".zoom") : "1.33";

  function setSize(z) {
    size = z;
    reader.style.setProperty("--ph-size", SIZES[z][0]);
    reader.style.setProperty("--ph-line", SIZES[z][1]);
  }

  /* mi piace: stessi ID e stesso Worker della versione PC (script.js) */
  var likes = {}, totals = {}, sending = {};
  try { likes = JSON.parse(read("tfs.likes")) || {}; } catch (e) { likes = {}; }
  function paintLike() {
    var key = likeKey;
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
    var key = likeKey;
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

  function paintNext(next) {
    nextItem = next ? next.open : null;
    nextBox.hidden = !next;
    nextBox.textContent = "";
    if (!next) return;
    Object.keys(next.attrs).forEach(function (k) { nextBox.setAttribute(k, next.attrs[k]); });
    el("span", {}, nextBox).textContent = "\u2191";
    el("b", {}, nextBox).textContent = next.title;
    if (next.meta) el("span", {}, nextBox).textContent = next.meta;
    holdBar = el("i", {}, el("span", { id: "ph-hold" }, nextBox));
  }

  /* un testo: { attrs, title, sub, likeId, url, breaths: paragrafi preceduti da una riga vuota, next: { attrs, title,
     meta, open } oppure null, read: { is, toggle } (facoltativo), loaded: function (box, scroll) } */
  function fill(make) {
    var item = make();
    Object.keys(item.attrs).forEach(function (k) { reader.setAttribute(k, item.attrs[k]); });
    h1.textContent = item.title;
    subtitle.textContent = item.sub || "";
    subtitle.hidden = !item.sub;
    rights.textContent = "\u00a9 2026 Sakrem \u00b7 " + tr("rb.rights");
    likeKey = item.likeId;
    mark = item.read || null;
    paintDone();
    paintLike();
    paintNext(item.next);
    var loading = fetch((window.TFS_DIR || "") + item.url, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        if (current !== make) return;
        window.TFS_READING.fillText(box, data, "ph-date", quotes);
        (item.breaths ? data.respiri || [] : []).forEach(function (n) { if (box.children[n]) box.children[n].classList.add("is-breath"); });
        end.hidden = false;
        if (item.loaded) item.loaded(box, scroll);
      })
      .catch(function () {
        if (current !== make) return;
        box.textContent = tr("rb.placeholder");
      })
      .then(function () {
        busy = false;
        document.dispatchEvent(new Event("tfs:work-ready")); // link diretto: ora si può mostrare (js/fonts.js)
      });
    if (window.TFS_PENDING) window.TFS_PENDING.push(loading);
  }

  var pushed = false; // il tasto "indietro" del telefono chiude il testo
  function open(make) {
    current = make;
    busy = true;
    box.textContent = "";
    end.hidden = true;
    root.classList.add("is-reading");
    body.classList.add("ph-reading"); // la tendina della lingua sta fuori da #ph
    quiet(false);
    scroll.scrollTop = 0;
    progress.style.width = "0";
    if (!pushed && window.history.pushState) { window.history.pushState({ ph: 1 }, ""); pushed = true; }
    fill(make);
    loadTotals();
  }
  function hideReader() {
    current = null;
    pushed = false;
    root.classList.remove("is-reading");
    body.classList.remove("ph-reading");
    quiet(false);
    if (page.paint) page.paint(); // lo scaffale può cambiare (piuma)
  }
  function quiet(on) {
    root.classList.toggle("is-quiet", on);
    body.classList.toggle("ph-quiet", on);
  }
  function close() {
    if (pushed) window.history.back();
    else hideReader();
  }
  // "indietro" con una finestra aperta sopra il testo chiude solo la finestra
  window.addEventListener("popstate", function () { if (!openButton) hideReader(); });
  nextBox.addEventListener("click", function () { if (nextItem) open(nextItem); });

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
    open(nextItem);
  }
  scroll.addEventListener("touchmove", function (e) {
    var y = e.touches[0].clientY;
    if (busy || !nextItem || e.touches.length > 1 || !atBottom()) return release();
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

  /* ---------- lettore in basso, menu in alto a sinistra (anche durante la lettura) ---------- */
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

  /* finestre sopra la pagina (Segnala, Steam, Sezioni): si aprono e si chiudono col pulsante del sito (nascosto al telefono); qui si aggiunge la X.
     La chiude anche il tasto "indietro" del telefono */
  var WINDOWS = { "report-button": ".rp", "steam": ".st", "sections": ".sx" };
  // tra i cartelli restano solo le pagine che hanno la versione verticale (la pagina aperta l'ha già tolta js/round-links.js)
  var VERTICAL = ["racconti", "libri", "generatoremappe", "agenda", "turista"];
  var signs = document.getElementById("sections-list");
  Array.prototype.forEach.call(signs.querySelectorAll(".sections__item"), function (a) {
    if (VERTICAL.indexOf(a.getAttribute("data-page")) < 0) signs.removeChild(a);
  });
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
    // Segnala, Steam e Sezioni aprono quello che c'è sul PC (js/report.js, js/steam.js, js/round-links.js), rivisto in phone.css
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

  // impostazioni di lettura: per ogni gruppo il titolo, i pallini e sotto il nome di quello scelto, come nelle schede degli strumenti
  var SIZE_NAMES = { "1": "rb.fontSmall", "1.33": "rb.fontMid", "1.67": "rb.fontBig" };
  function group(key) {
    text("h2", {}, key, textSheet);
    return { row: el("div", { "class": "ph-trio" }, textSheet), name: el("p", {}, textSheet) };
  }
  function say(node, key) { node.setAttribute("data-i18n", key); node.textContent = tr(key); }
  var sizes = group("rb.textSize");
  var sizeButtons = Object.keys(SIZES).sort().map(function (z) {
    var b = pal("", SIZE_NAMES[z], "A", sizes.row);
    b.removeAttribute("id");
    b.style.fontSize = SIZES[z][0];
    b.addEventListener("click", function () {
      setSize(z);
      write(page.store + ".zoom", z);
      paintSizes();
    });
    b.tfsZoom = z;
    return b;
  });
  el("div", { "class": "ph-rule", "aria-hidden": "true" }, textSheet);
  var marks = group("bk.quotes");
  var quotesButton = pal("ph-quotes", "bk.quotes", "", marks.row);
  function quotesNow() {
    var p = box.querySelector("p[lang]");
    return window.TFS_READING.quoteStyle(p ? p.lang : document.documentElement.lang, quotes);
  }
  function paintSizes() {
    sizeButtons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.tfsZoom === size)); });
    quotesButton.textContent = quotesNow() === "angle" ? "\u00ab\u00bb" : "\u201c\u201d";
    say(sizes.name, SIZE_NAMES[size]);
    say(marks.name, quotesNow() === "angle" ? "bk.quotesAngle" : "bk.quotesCurly");
  }
  quotesButton.addEventListener("click", function () {
    quotes = quotesNow() === "angle" ? "curly" : "angle";
    Array.prototype.forEach.call(box.querySelectorAll("p"), function (p) {
      if (p.tfsText !== undefined) p.textContent = window.TFS_READING.quotes(p.tfsText, p.lang, quotes);
    });
    write(page.store + ".quotes", quotes);
    paintSizes();
  });

  // spazi dei pannelli: multipli di 5; l'avanzo (pochi px) va ai lati dello schermo, mai tra pallino e bordo
  function five(v) { return Math.floor(v / 5) * 5; }
  function space() {
    var full = root.clientWidth, w = Math.min(full, 390);
    var m = five(w - 244), a = Math.ceil(m / 15) * 5; // menu: 244 = 10 + 10 ai lati, 4 pallini, 10 + 10 dentro, 4 di bordo
    menu.style.setProperty("--a", a + "px");
    menu.style.setProperty("--b", (m - 2 * a) + "px");
    menu.style.left = (w - 224 - m) / 2 + "px";
    menu.style.right = full - w + (w - 224 - m) / 2 + "px";
  }
  space();
  window.addEventListener("resize", space);

  // domanda con due risposte (es. "Vuoi spostare la piuma qui?")
  var askSheet = el("div", { "class": "ph-keep ph-sheet", id: "ph-ask" }, root);
  var askText = el("p", {}, askSheet);
  var askRow = el("div", {}, askSheet);
  var askYes = el("button", { type: "button" }, askRow);
  var askNo = text("button", { type: "button" }, "bk.markNo", askRow);
  var answer = null;
  function ask(question, yes, then) {
    askText.textContent = tr(question);
    askYes.textContent = tr(yes);
    answer = then;
    sheet(askSheet);
  }
  askYes.addEventListener("click", function () { sheet(null); if (answer) answer(); });
  askNo.addEventListener("click", function () { sheet(null); });

  function sheet(target) {
    [menu, textSheet, askSheet].forEach(function (s) { s.classList.toggle("is-open", s === target); });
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
    if (page.paint) page.paint();
    if (current) fill(current);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  return {
    root: root, top: top, feed: feed, reader: reader, scroll: scroll, box: box, dock: dock,
    el: el, text: text, named: named, icon: icon, pal: pal, tr: tr, read: read, write: write,
    enter: enter, open: open, ask: ask
  };
};
