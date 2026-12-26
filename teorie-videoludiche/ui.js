/* Parte "dopo il click" della pagina "Teorie videoludiche" (l'ingresso con le lucine sta in script.js).
   Struttura: a sinistra la pillola del genere (si apre a rosa) con sotto i suoi giochi, al centro la costellazione del gioco scelto
   (il gioco in mezzo, intorno le sue teorie) oppure il testo di una teoria, a destra le opzioni (grandezza del testo, lato, lettura tranquilla).
   Se una teoria c'è anche in un altro gioco, dalla sua stella parte una linea chiara fino a quel gioco: cliccandolo la costellazione si rifà su di lui.

   Tutto nasce da teorie.json (vedi il suo campo "_nota"); finché è vuoto compare solo un avviso. */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var page = document.getElementById("page");
  var ui = document.getElementById("tv-ui");
  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;


  var genres = [];
  var games = [];
  var genreId = "all"; // "all" = tutti i generi, in un unico elenco
  var gameId = null;
  var theoryIdx = -1;
  var titles = true; // titoli accanto ai pallini (teorie.json, "titoliVisibili")

  // cosa spiega il pulsante Info in questa pagina (testi in js/i18n/, chiavi info.tv...)
  window.TFS_INFO_TIPS = [[".tv__star--ext", "tvTwin"], [".tv__star", "tvStar"], [".tv__core", "tvCore"]];

  var els = {
    genreBtn: document.getElementById("tv-genre-btn"),
    rose: document.getElementById("tv-rose"),
    plist: document.getElementById("tv-plist"),
    msg: document.getElementById("tv-msg"),
    sky: document.getElementById("tv-sky"),
    back: document.getElementById("tv-back"),
    reader: document.getElementById("tv-reader"),
    rtitle: document.getElementById("tv-rtitle"),
    rline: document.getElementById("tv-rline"),
    rbody: document.getElementById("tv-rbody"),
    twin: document.getElementById("tv-twin")
  };

  function tr(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }
  function entered() { return page.classList.contains("is-entered"); }

  var label = window.TFS_READING.label;

  /* ---------- testi nella lingua del sito ---------- */

  // { "it": "...", "en-US": "..." }: lingua del sito, poi la stessa lingua di base (en-GB usa en-US, es-419 usa es), poi inglese, poi la prima che c'è
  function L(obj) {
    if (!obj) return "";
    if (typeof obj === "string") return obj;
    var code = document.documentElement.lang || "";
    if (obj[code]) return obj[code];
    var base = code.split("-")[0];
    var near = Object.keys(obj).filter(function (k) { return k.split("-")[0] === base; })[0];
    return obj[near] || obj["en-US"] || obj[Object.keys(obj)[0]] || "";
  }

  function genreOf(id) { return genres.filter(function (g) { return g.id === id; })[0]; }
  function gameOf(id) { return games.filter(function (g) { return g.id === id; })[0]; }
  function sortedGames(genre) {
    var coll = new Intl.Collator(document.documentElement.lang || "en");
    return games.filter(function (g) { return genre === "all" || g.genere === genre; }).sort(function (a, b) { return coll.compare(L(a.nome), L(b.nome)); });
  }

  /* ---------- stato: empty | pick (scegli un gioco) | sky (costellazione) | read (testo) ---------- */

  function setState(s) { ui.setAttribute("data-state", s); }

  /* ---------- generi (pulsanti a pillola) ---------- */

  function sortedGenres() { // in ordine alfabetico nella lingua del sito
    var coll = new Intl.Collator(document.documentElement.lang || "en");
    return genres.slice().sort(function (a, b) { return coll.compare(L(a.nome), L(b.nome)); });
  }

  function genreName() { return genreId === "all" ? tr("tv.allGenres") : L((genreOf(genreId) || {}).nome); }

  function renderGenres() {
    els.genreBtn.textContent = genreName();
    els.rose.textContent = "";
    [{ id: "all" }].concat(sortedGenres()).forEach(function (g) {
      var on = g.id === genreId;
      var b = document.createElement("button");
      b.className = "tv__pill tv__petal" + (on ? " is-on" : "");
      b.type = "button";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.setAttribute("data-genre", g.id);
      b.textContent = g.id === "all" ? tr("tv.all") : L(g.nome);
      els.rose.appendChild(b);
    });
  }

  function openRose(open) {
    document.getElementById("tv-head").classList.toggle("is-open", open);
    els.genreBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  /* ---------- giochi (colonna a sinistra, sotto la pillola) ---------- */

  function addRow(g) {
    var row = document.createElement("button");
    row.className = "tv__row" + (g.id === gameId ? " is-on" : "");
    row.type = "button";
    row.setAttribute("data-id", g.id);
    var t = document.createElement("span");
    t.className = "tv__row-title";
    t.textContent = L(g.nome);
    row.appendChild(t);
    els.plist.appendChild(row);
  }

  function renderList() {
    els.plist.textContent = "";
    sortedGames(genreId).forEach(addRow);
  }

  /* ---------- costellazione ---------- */

  // le altre voci con la stessa teoria ("gemella"): [{ game, theory }]
  function twinsOf(game, theory) {
    var out = [];
    if (!theory.gemella) return out;
    games.forEach(function (g) {
      if (g.id === game.id) return;
      (g.teorie || []).forEach(function (t) { if (t.gemella === theory.gemella) out.push({ game: g, theory: t }); });
    });
    return out;
  }

  // Misure in px a 1920 (riquadro largo 810), sempre a passi di 5. Al centro la grande stella con il titolo; attorno, tutte sullo stesso
  // cerchio e a distanze uguali, le teorie: le linee partono dall'anello della stella e puntano dritte al suo centro.
  var VW = 810, CX = 405;
  var RING = 145;   // anello da cui partono le linee
  var ORBIT = 250;  // cerchio dei pallini (più stretto solo se la finestra è bassa)
  var OUT = 390;    // gioco gemello: più fuori, sulla stessa retta

  function step5(v) { return Math.round(v / 5) * 5; }

  // la grande stella: quattro punte lunghe, quattro corte, ciascuna metà chiara e metà scura, e il disco con il titolo
  function coreStar() {
    function ray(deg, len, half) {
      return '<g transform="rotate(' + deg + ')"><path class="tv__ray" d="M0 ' + -len + 'L' + -half + ' -80L0 -70Z"/>' +
        '<path class="tv__ray tv__ray--dark" d="M0 ' + -len + 'L' + half + ' -80L0 -70Z"/></g>';
    }
    var rays = "";
    [45, 135, 225, 315].forEach(function (d) { rays += ray(d, 115, 15); });
    [0, 90, 180, 270].forEach(function (d) { rays += ray(d, 135, 20); });
    return '<svg class="tv__core-star" viewBox="-135 -135 270 270" aria-hidden="true">' + rays +
      '<circle class="tv__disc" r="85"/><circle class="tv__disc-in" r="75"/></svg>';
  }

  // il titolo si adatta alla stella (non il contrario): scende di 5 px finché sta nel disco
  function fitName(el, u) {
    for (var size = 30; size >= 15; size -= 5) {
      el.style.fontSize = size * u + "px";
      if (el.scrollWidth <= el.clientWidth + 1 && el.offsetHeight <= 90 * u) break;
    }
  }

  function renderSky() {
    els.sky.textContent = "";
    var game = gameOf(gameId);
    if (!game || !(game.teorie || []).length) return;
    var box = els.sky.getBoundingClientRect(), u = box.width / VW;
    var cy = step5(box.height / u / 2);
    var orbit = Math.max(200, Math.min(ORBIT, step5(cy - 50)));
    var n = game.teorie.length;

    // la teoria con un gemello va a destra, così la linea verso l'altro gioco prosegue diritta
    var twin = -1;
    game.teorie.forEach(function (t, k) { if (twin < 0 && twinsOf(game, t).length) twin = k; });
    var start = twin < 0 ? -Math.PI / 2 : -twin * 2 * Math.PI / n;

    function at(an, r) { return { x: step5(CX + Math.cos(an) * r), y: step5(cy + Math.sin(an) * r) }; }

    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "tv__lines");
    svg.setAttribute("viewBox", "0 0 " + box.width + " " + box.height);
    svg.setAttribute("aria-hidden", "true");
    function shape(tag, cls, attrs) {
      var el = document.createElementNS(NS, tag);
      el.setAttribute("class", cls);
      for (var k in attrs) el.setAttribute(k, attrs[k]);
      svg.appendChild(el);
      return el;
    }
    function line(cls, an, r1, r2, delay) {
      var l = shape("line", cls, {
        pathLength: 1,
        x1: (CX + Math.cos(an) * r1) * u, y1: (cy + Math.sin(an) * r1) * u,
        x2: (CX + Math.cos(an) * r2) * u, y2: (cy + Math.sin(an) * r2) * u
      });
      if (reduceMotion) l.style.animation = "none", l.style.strokeDashoffset = "0";
      else l.style.animationDelay = delay + "s";
    }
    shape("circle", "tv__ring", { cx: CX * u, cy: cy * u, r: RING * u });

    var stars = game.teorie.map(function (t, k) {
      var an = start + k * 2 * Math.PI / n;
      var p = at(an, orbit);
      p.k = k;
      p.an = an;
      line("tv__spoke", an, RING, orbit - 20, k * 0.05);
      shape("circle", "tv__knot", { cx: (CX + Math.cos(an) * RING) * u, cy: (cy + Math.sin(an) * RING) * u, r: 2.5 * u });
      return p;
    });
    els.sky.appendChild(svg);

    var core = document.createElement("div");
    core.className = "tv__core";
    core.style.left = CX * u + "px";
    core.style.top = cy * u + "px";
    core.innerHTML = coreStar() + '<div class="tv__core-text"><span class="tv__core-name"></span><span class="tv__core-genre"></span></div>';
    var name = core.querySelector(".tv__core-name");
    name.textContent = L(game.nome);
    core.querySelector(".tv__core-genre").textContent = L((genreOf(game.genere) || {}).nome);
    els.sky.appendChild(core);
    fitName(name, u);

    function el(tag, cls, parent, text) {
      var e = document.createElement(tag);
      e.className = cls;
      if (text) e.textContent = text;
      parent.appendChild(e);
      return e;
    }
    function star(cls, p, title, sub, attrs) {
      var b = el("button", "tv__star " + cls, els.sky);
      b.type = "button";
      b.style.left = p.x * u + "px";
      b.style.top = p.y * u + "px";
      b.setAttribute("aria-label", title);
      for (var k in attrs) b.setAttribute(k, attrs[k]);
      el("i", "", b);
      var wrap = el("span", "tv__star-l", b);
      el("span", "tv__star-t", wrap, title);
      if (sub) el("span", "tv__star-s", wrap, sub);
      return b;
    }

    stars.forEach(function (p) {
      var t = game.teorie[p.k];
      var c = Math.cos(p.an), s = Math.sin(p.an);
      // la scritta sta sempre verso l'esterno (sotto, per chi ha la linea del gemello che esce di lato)
      var side = p.k === twin ? "is-under" : Math.abs(c) < 0.35 ? (s < 0 ? "is-over" : "is-under") : c < 0 ? "is-left" : "is-right";
      var b = star(side + (titles ? "" : " is-mute"), p, L(t.titolo), L(t.tema), { "data-theory": p.k });
      var medal = el("span", "tv__medal", b);
      if (t.immagine) {
        var img = el("img", "", medal);
        img.alt = "";
        img.src = t.immagine;
      } else {
        el("span", "tv__medal-empty", medal, "\u2726");
      }
      el("span", "tv__medal-t", medal, L(t.titolo));
    });

    if (twin >= 0) {
      var others = twinsOf(game, game.teorie[twin]).slice(0, 1);
      others.forEach(function (o) {
        line("tv__link", stars[twin].an, orbit + 20, OUT - 20, 0.5);
        star("tv__star--ext is-under", at(stars[twin].an, OUT), L(o.game.nome), L((genreOf(o.game.genere) || {}).nome), { "data-game": o.game.id });
      });
    }
  }

  /* ---------- lettura ---------- */

  function placeholder() {
    els.rbody.textContent = "";
    var p = document.createElement("p");
    p.className = "tv__placeholder";
    p.setAttribute("data-i18n", "tv.placeholder");
    p.textContent = tr("tv.placeholder");
    els.rbody.appendChild(p);
  }

  // File della teoria: { "lingua": "it", "testi": { "it": ["...", "..."], "en-US": [...] } }, come per i racconti
  function loadText(theory, key) {
    els.rbody.textContent = "";
    if (!theory.testo) { placeholder(); return; }
    fetch(theory.testo, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        if (key !== gameId + "/" + theoryIdx) return;
        window.TFS_READING.fillText(els.rbody, data);
      })
      .catch(function () { if (key === gameId + "/" + theoryIdx) placeholder(); });
  }

  function renderReader() {
    var game = gameOf(gameId);
    var theory = game && game.teorie[theoryIdx];
    if (!theory) return;
    els.rtitle.textContent = L(theory.titolo);
    els.rline.textContent = "";
    var tg = document.createElement("span");
    tg.className = "tv__tg";
    tg.textContent = L(game.nome);
    els.rline.appendChild(tg);
    var tema = L(theory.tema);
    if (tema) els.rline.appendChild(document.createTextNode(" \u00b7 " + tema));
    if (theory.minuti) {
      els.rline.appendChild(document.createTextNode(" \u00b7 " + theory.minuti + " "));
      var m = document.createElement("span");
      m.setAttribute("data-i18n", "rb.min");
      m.textContent = tr("rb.min");
      els.rline.appendChild(m);
    }
    loadText(theory, gameId + "/" + theoryIdx);

    // la stessa teoria in un altro gioco
    els.twin.textContent = "";
    var tw = twinsOf(game, theory);
    if (tw.length) {
      var h = document.createElement("h3");
      h.setAttribute("data-i18n", "tv.twin");
      h.textContent = tr("tv.twin");
      els.twin.appendChild(h);
      tw.forEach(function (o) {
        var b = document.createElement("button");
        b.type = "button";
        b.setAttribute("data-game", o.game.id);
        b.textContent = L(o.game.nome) + " \u00b7 " + L((genreOf(o.game.genere) || {}).nome);
        els.twin.appendChild(b);
      });
    }
    els.reader.scrollTop = 0;
  }

  /* ---------- scelte ---------- */

  function pickGenre(id) {
    genreId = id;
    gameId = null;
    theoryIdx = -1;
    openRose(false);
    renderGenres();
    renderList();
    refresh();
  }

  function pickGame(id) {
    var g = gameOf(id);
    if (!g) return;
    if (genreId !== "all" && g.genere !== genreId) { genreId = g.genere; renderGenres(); }
    gameId = id;
    theoryIdx = -1;
    renderList();
    refresh();
  }

  function pickTheory(k) {
    theoryIdx = k;
    refresh();
  }

  // cosa si vede al centro
  function refresh() {
    var game = gameOf(gameId);
    if (!genres.length) { setState("empty"); label(els.msg, "tv.soon"); return; }
    if (!game) { setState("pick"); label(els.msg, "tv.pickGame"); return; }
    els.msg.textContent = "";
    els.msg.removeAttribute("data-i18n");
    if (theoryIdx >= 0 && game.teorie[theoryIdx]) {
      renderReader();
      setState("read");
    } else {
      renderSky();
      setState("sky");
    }
  }

  els.genreBtn.addEventListener("click", function () { openRose(els.genreBtn.getAttribute("aria-expanded") !== "true"); });
  els.rose.addEventListener("click", function (e) {
    var b = e.target.closest(".tv__petal");
    if (b) { pickGenre(b.getAttribute("data-genre")); els.genreBtn.focus(); }
  });
  // la rosa si richiude cliccando fuori o con Esc
  document.addEventListener("click", function (e) { if (!e.target.closest("#tv-head")) openRose(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") openRose(false); });
  els.plist.addEventListener("click", function (e) {
    var r = e.target.closest(".tv__row");
    if (r) pickGame(r.getAttribute("data-id"));
  });
  els.sky.addEventListener("click", function (e) {
    var b = e.target.closest(".tv__star");
    if (!b) return;
    if (b.hasAttribute("data-game")) pickGame(b.getAttribute("data-game"));
    else pickTheory(+b.getAttribute("data-theory"));
  });
  els.twin.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (b) pickGame(b.getAttribute("data-game"));
  });
  els.back.addEventListener("click", function () { theoryIdx = -1; refresh(); });
  /* ---------- aspetto: lato, grandezza del testo, lettura tranquilla (../js/reading.js, come in Racconti brevi) ---------- */

  var reading = window.TFS_READING.setup({
    page: "tv",
    ui: ui,
    reader: els.reader,
    entered: entered,
    sideParts: ["tv-head", "tv-panel", "tv-opts"],
    zones: ["#tv-head, #tv-panel", "#tv-opts"],
    sideKeys: { toLeft: "tv.listToLeft", toRight: "tv.listToRight" }
  });
  // la pagina si apre con la lettura tranquilla già accesa, se era scelta
  new MutationObserver(function () { if (entered()) reading.applyQuiet(); }).observe(page, { attributes: true, attributeFilter: ["class"] });

  /* ---------- avvio ---------- */

  var rt;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(function () { if (ui.getAttribute("data-state") === "sky") renderSky(); }, 250);
  });

  // cambiando lingua cambiano i nomi (e l'ordine) e il testo aperto
  new MutationObserver(function () {
    renderGenres();
    renderList();
    refresh();
    reading.refresh();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  fetch("teorie.json", { cache: "no-cache" })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      genres = (data && data.generi) || [];
      games = ((data && data.giochi) || []).filter(function (g) { return g.teorie && g.teorie.length; });
      titles = !data || data.titoliVisibili !== false;
      renderGenres();
      renderList();
      refresh();
      // il titolo al centro si misura col carattere vero
      if (document.fonts) document.fonts.ready.then(function () { if (ui.getAttribute("data-state") === "sky") renderSky(); });
    })
    .catch(function () { refresh(); });
})();
