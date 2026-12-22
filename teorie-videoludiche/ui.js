/* Parte "dopo il click" della pagina "Teorie videoludiche" (l'ingresso con le lucine sta in script.js).
   Struttura: in alto i generi (pallini), a sinistra i giochi del genere, al centro la costellazione del gioco scelto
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
  var genreId = null;
  var gameId = null;
  var theoryIdx = -1;

  var els = {
    dots: document.getElementById("tv-dots"),
    genreName: document.getElementById("tv-genre-name"),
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
    return games.filter(function (g) { return g.genere === genre; }).sort(function (a, b) { return coll.compare(L(a.nome), L(b.nome)); });
  }

  /* ---------- stato: empty | pick (scegli un gioco) | sky (costellazione) | read (testo) ---------- */

  function setState(s) { ui.setAttribute("data-state", s); }

  function genreStyle(el, id) {
    var g = genreOf(id);
    if (!g) return;
    el.style.setProperty("--genre", g.colore);
    el.style.setProperty("--genre-text", g.colore);
    el.style.setProperty("--genre-soft", g.colore + "4d");
  }

  /* ---------- generi (pallini) ---------- */

  function renderDots() {
    els.dots.textContent = "";
    genres.forEach(function (g) {
      var b = document.createElement("button");
      b.className = "tv__gdot" + (g.id === genreId ? " is-on" : "");
      b.type = "button";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", g.id === genreId ? "true" : "false");
      b.setAttribute("data-genre", g.id);
      b.setAttribute("aria-label", L(g.nome));
      genreStyle(b, g.id);
      els.dots.appendChild(b);
    });
    showGenre(genreId);
  }

  // riga sotto i pallini: il genere scelto, o quello che si sta toccando
  function showGenre(id) {
    var g = genreOf(id);
    els.genreName.textContent = g ? L(g.nome) : "";
    if (g) genreStyle(els.genreName, id);
  }

  /* ---------- giochi del genere (colonna a sinistra) ---------- */

  function renderList() {
    els.plist.textContent = "";
    if (!genreId) return;
    sortedGames(genreId).forEach(function (g) {
      var row = document.createElement("button");
      row.className = "tv__row" + (g.id === gameId ? " is-on" : "");
      row.type = "button";
      row.setAttribute("data-id", g.id);
      genreStyle(row, g.genere);
      var t = document.createElement("span");
      t.className = "tv__row-title";
      t.textContent = L(g.nome);
      row.appendChild(t);
      els.plist.appendChild(row);
    });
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

  // Disegno su un foglio virtuale di 620 x 600: le teorie in cerchio attorno al gioco (poche = ben distanziate), i giochi gemelli più fuori, nella stessa direzione
  var VW = 620, VH = 600, CX = 310, CY = 300;
  function seeded(seed) { return function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }; }
  var FIXED = { 1: [-0.7], 2: [-2.45, -0.7], 3: [-1.57, 0.52, 2.62] };

  function layout(game) {
    var n = game.teorie.length;
    var rnd = seeded(game.id.length * 17 + n * 5 + 2);
    var stars = game.teorie.map(function (t, k) {
      var an = FIXED[n] ? FIXED[n][k] : -Math.PI / 2 + k * 2 * Math.PI / n + Math.PI / n;
      an += (rnd() - 0.5) * 0.2;
      return { k: k, an: an, x: CX + Math.cos(an) * 150 * 1.15, y: CY + Math.sin(an) * 150 };
    });
    var ext = {};
    stars.forEach(function (p) {
      twinsOf(game, game.teorie[p.k]).slice(0, 3).forEach(function (o, j) {
        var e = ext[o.game.id] || (ext[o.game.id] = { game: o.game, a: [], links: [] });
        e.a.push(p.an + (j % 2 ? -0.5 : 0.5));
        e.links.push(p.k);
      });
    });
    var list = Object.keys(ext).map(function (id) {
      var e = ext[id], sx = 0, sy = 0;
      e.a.forEach(function (a) { sx += Math.cos(a); sy += Math.sin(a); });
      var an = Math.atan2(sy, sx);
      e.x = CX + Math.cos(an) * 265 * 1.05;
      e.y = CY + Math.sin(an) * 255;
      return e;
    });
    for (var it = 0; it < 200; it++) {
      list.forEach(function (a) {
        list.forEach(function (b) {
          if (a === b) return;
          var dx = a.x - b.x, dy = a.y - b.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
          if (d < 110) { a.x += dx / d * 2; a.y += dy / d * 2; }
        });
        stars.forEach(function (p) {
          var dx = a.x - p.x, dy = a.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
          if (d < 125) { a.x += dx / d * 2; a.y += dy / d * 2; }
        });
        a.x = Math.max(95, Math.min(525, a.x));
        a.y = Math.max(40, Math.min(555, a.y));
      });
    }
    return { stars: stars, ext: list };
  }

  function pc(v, total) { return (v / total * 100).toFixed(2) + "%"; }

  function renderSky() {
    els.sky.textContent = "";
    var game = gameOf(gameId);
    if (!game || !(game.teorie || []).length) return;
    genreStyle(els.sky, game.genere);
    var lay = layout(game);
    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "tv__lines");
    // il disegno usa i pixel veri del riquadro (così le linee finiscono esattamente sulle stelle); se la finestra cambia si ridisegna
    var box = els.sky.getBoundingClientRect(), sx = box.width / VW, sy = box.height / VH;
    svg.setAttribute("viewBox", "0 0 " + box.width + " " + box.height);
    svg.setAttribute("aria-hidden", "true");
    function line(cls, x1, y1, x2, y2, delay) {
      var l = document.createElementNS(NS, "line");
      l.setAttribute("class", cls);
      l.setAttribute("pathLength", "1");
      l.setAttribute("x1", x1 * sx); l.setAttribute("y1", y1 * sy); l.setAttribute("x2", x2 * sx); l.setAttribute("y2", y2 * sy);
      if (delay && !reduceMotion) l.style.animationDelay = delay + "s";
      if (reduceMotion) l.style.animation = "none", l.style.strokeDashoffset = "0";
      svg.appendChild(l);
    }
    lay.stars.forEach(function (p, i) { line("tv__spoke", CX + Math.cos(p.an) * 80, CY + Math.sin(p.an) * 70, p.x, p.y, i * 0.1); }); // le linee partono dal bordo del nome, non da dietro le lettere
    lay.ext.forEach(function (e) { e.links.forEach(function (k) { line("tv__link", lay.stars[k].x, lay.stars[k].y, e.x, e.y, 0); }); });
    els.sky.appendChild(svg);

    var core = document.createElement("div");
    core.className = "tv__core";
    core.style.left = pc(CX, VW);
    core.style.top = pc(CY, VH);
    core.innerHTML = '<span class="tv__core-name"></span><span class="tv__core-genre"></span>';
    core.firstChild.textContent = L(game.nome);
    core.lastChild.textContent = L((genreOf(game.genere) || {}).nome);
    els.sky.appendChild(core);

    function star(cls, x, y, title, sub, attrs) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "tv__star " + cls + (x < CX ? " is-left" : "");
      b.style.left = pc(x, VW);
      b.style.top = pc(y, VH);
      for (var k in attrs) b.setAttribute(k, attrs[k]);
      var t = document.createElement("span");
      t.className = "tv__star-t";
      t.textContent = title;
      var wrap = document.createElement("span");
      wrap.appendChild(t);
      if (sub) {
        var s = document.createElement("span");
        s.className = "tv__star-s";
        s.textContent = sub;
        wrap.appendChild(s);
      }
      b.appendChild(document.createElement("i"));
      b.appendChild(wrap);
      els.sky.appendChild(b);
      return b;
    }
    lay.stars.forEach(function (p) {
      var t = game.teorie[p.k];
      star("", p.x, p.y, L(t.titolo), L(t.tema), { "data-theory": p.k });
    });
    lay.ext.forEach(function (e) {
      var g = genreOf(e.game.genere);
      var b = star("tv__star--ext", e.x, e.y, L(e.game.nome), L((g || {}).nome), { "data-game": e.game.id });
      genreStyle(b, e.game.genere);
    });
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
    genreStyle(els.reader, game.genere);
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
    Array.prototype.forEach.call(els.dots.children, function (d) {
      var on = d.getAttribute("data-genre") === id;
      d.classList.toggle("is-on", on);
      d.setAttribute("aria-checked", on ? "true" : "false");
    });
    showGenre(id);
    renderList();
    refresh();
  }

  function pickGame(id) {
    var g = gameOf(id);
    if (!g) return;
    if (g.genere !== genreId) { genreId = g.genere; renderDots(); }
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

  els.dots.addEventListener("click", function (e) {
    var b = e.target.closest(".tv__gdot");
    if (b) pickGenre(b.getAttribute("data-genre"));
  });
  ["pointerover", "focusin"].forEach(function (type) {
    els.dots.addEventListener(type, function (e) {
      var d = e.target.closest(".tv__gdot");
      if (d) showGenre(d.getAttribute("data-genre"));
    });
  });
  ["pointerleave", "focusout"].forEach(function (type) {
    els.dots.addEventListener(type, function () { showGenre(genreId); });
  });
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
  document.getElementById("tv-home").addEventListener("click", function () {
    gameId = null;
    theoryIdx = -1;
    renderList();
    refresh();
  });

  /* ---------- aspetto: lato, grandezza del testo, lettura tranquilla (../js/reading.js, come in Racconti brevi) ---------- */

  var reading = window.TFS_READING.setup({
    page: "tv",
    ui: ui,
    reader: els.reader,
    entered: entered,
    sideParts: ["tv-head", "tv-panel", "tv-opts"],
    zones: ["#tv-head, #tv-genres, #tv-panel", "#tv-opts"],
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
    renderDots();
    renderList();
    refresh();
    reading.refresh();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  fetch("teorie.json", { cache: "no-cache" })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      genres = (data && data.generi) || [];
      games = ((data && data.giochi) || []).filter(function (g) { return g.teorie && g.teorie.length; });
      if (genres.length) genreId = genres[0].id;
      renderDots();
      renderList();
      refresh();
    })
    .catch(function () { refresh(); });
})();
