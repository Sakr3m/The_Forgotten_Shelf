/* Parte "dopo il click" della pagina "Teorie videoludiche" (l'ingresso con le lucine sta in script.js).
   Struttura: a sinistra la pillola del genere (si apre a rosa) con sotto i suoi giochi, al centro la costellazione del gioco scelto
   (un cielo di stelle, una per teoria) oppure il testo di una teoria, a destra le opzioni (grandezza del testo, lato, lettura tranquilla).
   Se una teoria c'è anche in un altro gioco, accanto alla sua stella c'è un anellino che porta a quel gioco: cliccandolo la costellazione si rifà su di lui.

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
  var titles = false; // titoli accanto ai pallini (teorie.json, "titoliVisibili")

  // cosa spiega il pulsante Info in questa pagina (testi in js/i18n/, chiavi info.tv...)
  window.TFS_INFO_TIPS = [[".tv__star--ext", "tvTwin"], [".tv__star", "tvStar"]];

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

  // Il cielo: stelle sparse (peso e posto in teorie.json), mute. Passando su una si accendono i legami con le teorie affini
  // e si apre il rettangolo con l'immagine. Misure in px a 1920 su un riquadro largo 810 e alto 600 (in altezza si adatta).
  var VW = 810, VH = 600;
  var SIZES = [5, 7.5, 10, 15, 20]; // diametro della stella per peso 1-5
  var CARD_W = 260, CARD_H = 180;
  var NS = "http://www.w3.org/2000/svg";

  // numeri "a caso" ma sempre uguali per lo stesso gioco
  function seeded(text) {
    var s = 7;
    for (var i = 0; i < text.length; i++) s = (s * 31 + text.charCodeAt(i)) % 2147483647;
    return function (a, b) { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; };
  }

  function make(tag, cls, parent, text) {
    var e = document.createElement(tag);
    e.className = cls;
    if (text) e.textContent = text;
    parent.appendChild(e);
    return e;
  }

  // mezzo secondo fino a 5 teorie, un secondo da 10 in su, in proporzione nel mezzo
  function drawTime(n) { return 0.5 + 0.5 * Math.min(1, Math.max(0, (n - 5) / 5)); }

  // l'ordine in cui si accendono: dalla stella più grande, seguendo i legami
  function drawOrder(stars) {
    var left = stars.slice().sort(function (a, b) { return b.weight - a.weight; });
    var out = [];
    while (left.length) {
      var queue = [left.shift()];
      while (queue.length) {
        var p = queue.shift();
        out.push(p);
        p.near.forEach(function (q) {
          var i = left.indexOf(q);
          if (i >= 0) { left.splice(i, 1); queue.push(q); }
        });
      }
    }
    return out;
  }

  function renderSky() {
    els.sky.textContent = "";
    var game = gameOf(gameId);
    if (!game || !(game.teorie || []).length) return;
    var box = els.sky.getBoundingClientRect(), u = box.width / VW;
    var h = box.height / u;
    var rnd = seeded(game.id);

    var far = make("div", "tv__layer", els.sky);
    for (var i = 0; i < 90; i++) {
      var d = make("span", "tv__dust", far);
      d.style.left = rnd(0, 100) + "%";
      d.style.top = rnd(0, 100) + "%";
      d.style.opacity = rnd(0.2, 0.65);
      if (i % 3 === 0) d.classList.add("tv__dust--big");
    }
    var near = make("div", "tv__layer", els.sky);
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "tv__lines");
    svg.setAttribute("viewBox", "0 0 " + box.width + " " + box.height);
    svg.setAttribute("aria-hidden", "true");
    near.appendChild(svg);

    var stars = game.teorie.map(function (t, k) {
      var at = t.posto || [rnd(80, 730), rnd(60, 540)];
      return { k: k, t: t, weight: t.peso || 3, x: at[0], y: at[1] / VH * h, near: [], lines: [] };
    });
    var byId = {};
    stars.forEach(function (p) { byId[p.t.id] = p; });

    function line(p, q) {
      var dx = q.x - p.x, dy = q.y - p.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
      var gap = 15; // la linea si ferma prima della stella
      var l = document.createElementNS(NS, "line");
      l.setAttribute("x1", (p.x + dx / len * gap) * u);
      l.setAttribute("y1", (p.y + dy / len * gap) * u);
      l.setAttribute("x2", (q.x - dx / len * gap) * u);
      l.setAttribute("y2", (q.y - dy / len * gap) * u);
      svg.appendChild(l);
      return l;
    }
    (game.legami || []).forEach(function (pair) {
      var p = byId[pair[0]], q = byId[pair[1]];
      if (!p || !q) return;
      var l = line(p, q);
      p.near.push(q); q.near.push(p);
      p.lines.push(l); q.lines.push(l);
    });

    function star(cls, p, size, title, attrs) {
      var b = make("button", "tv__star " + cls, near);
      b.type = "button";
      b.style.left = p.x * u + "px";
      b.style.top = p.y * u + "px";
      b.style.setProperty("--d", size * u + "px");
      b.setAttribute("aria-label", title);
      for (var k in attrs) b.setAttribute(k, attrs[k]);
      make("i", "", b);
      make("span", "tv__star-t", b, title);
      return b;
    }

    // dove aprire il rettangolo: il lato che copre meno legami e resta nel cielo
    function placeCard(card, p) {
      var w = CARD_W, ch = CARD_H, gap = 20;
      var spots = [[p.x - w / 2, p.y - gap - ch], [p.x - w / 2, p.y + gap], [p.x + gap, p.y - ch / 2], [p.x - gap - w, p.y - ch / 2],
        [p.x + gap, p.y - gap - ch], [p.x - gap - w, p.y - gap - ch], [p.x + gap, p.y + gap], [p.x - gap - w, p.y + gap]];
      // con le Info accese sopra la stella sta il fumetto
      var best = spots.map(function (s, i) {
        var cost = i === 0 && document.body.classList.contains("is-info") ? 1000 : i * 0.1;
        cost += (Math.max(0, -s[0]) + Math.max(0, s[0] + w - VW) + Math.max(0, -s[1]) + Math.max(0, s[1] + ch - h)) / 5;
        p.near.forEach(function (q) {
          for (var f = 0.25; f <= 1; f += 0.25) {
            var x = p.x + (q.x - p.x) * f, y = p.y + (q.y - p.y) * f;
            // coprire una stella collegata pesa molto più che coprire un pezzo di linea
            if (x > s[0] - 10 && x < s[0] + w + 10 && y > s[1] - 10 && y < s[1] + ch + 10) cost += f === 1 ? 10 : 1;
          }
        });
        return { s: s, cost: cost };
      }).sort(function (a, b) { return a.cost - b.cost; })[0].s;
      card.style.left = best[0] * u + "px";
      card.style.top = best[1] * u + "px";
    }

    function light(p, b, card, on) {
      p.lines.forEach(function (l) { l.classList.toggle("is-on", on); });
      p.near.forEach(function (q) { q.el.classList.toggle("is-near", on); });
      b.classList.toggle("is-on", on);
      if (card) {
        if (on) placeCard(card, p);
        card.classList.toggle("is-on", on);
      }
    }
    function listen(b, f) {
      b.addEventListener("mouseenter", function () { f(true); });
      b.addEventListener("focus", function () { f(true); });
      b.addEventListener("mouseleave", function () { f(false); });
      b.addEventListener("blur", function () { f(false); });
    }

    var time = drawTime(stars.length), APPEAR = 0.25;
    stars.forEach(function (p) {
      var title = L(p.t.titolo);
      var b = p.el = star(titles ? "" : "is-mute", p, SIZES[p.weight - 1], title, { "data-theory": p.k });
      var card = make("span", "tv__card", near);
      if (p.t.immagine) {
        var img = make("img", "", card);
        img.alt = "";
        img.src = p.t.immagine;
      } else {
        make("span", "tv__card-empty", card, "\u2726");
      }
      make("span", "tv__card-t", card, title);
      listen(b, function (on) { light(p, b, card, on); });
    });
    // la costellazione si disegna da sola
    var order = drawOrder(stars);
    order.forEach(function (p, i) {
      if (reduceMotion) { p.el.style.animation = "none"; return; }
      if (order.length === 1) p.el.style.animationDuration = time + "s";
      else p.el.style.animationDelay = i * (time - APPEAR) / (order.length - 1) + "s";
    });
    els.sky.style.setProperty("--draw", time + "s");

    // la stessa teoria in un altro gioco: un anellino accanto alla sua stella
    stars.forEach(function (p) {
      twinsOf(game, p.t).slice(0, 1).forEach(function (o) {
        var q = { x: Math.min(VW - 60, p.x + 130), y: Math.max(30, p.y - 90), near: [] };
        var l = line(p, q);
        l.classList.add("tv__link");
        var b = star("tv__star--ext", q, 10, L(o.game.nome), { "data-game": o.game.id });
        b.style.animationDelay = reduceMotion ? "0s" : time - APPEAR + "s";
        q.el = b;
        listen(b, function (on) { l.classList.toggle("is-on", on); b.classList.toggle("is-on", on); p.el.classList.toggle("is-near", on); });
        p.near.push(q);
        p.lines.push(l);
      });
    });
  }

  // profondità: muovendo il mouse i due piani del cielo si spostano di poco
  ui.addEventListener("mousemove", function (e) {
    if (reduceMotion || ui.getAttribute("data-state") !== "sky") return;
    var x = e.clientX / window.innerWidth - 0.5, y = e.clientY / window.innerHeight - 0.5;
    Array.prototype.forEach.call(els.sky.querySelectorAll(".tv__layer"), function (g, i) {
      var k = i ? 0.52083 : 1.5625; // in vw: 10 px le stelle, 30 px la polvere
      g.style.transform = "translate(" + -x * k + "vw, " + -y * k + "vw)";
    });
  });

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
      titles = !!(data && data.titoliVisibili);
      renderGenres();
      renderList();
      refresh();
    })
    .catch(function () { refresh(); });
})();
