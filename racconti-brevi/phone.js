/* Racconti brevi, versione verticale: lo scaffale a schede. Il resto è comune (../js/phone.js). */

(function () {
  var shelf = { list: null }; // ridisegna lo scaffale (dopo il caricamento e al cambio lingua)
  var ui = window.TFS_PHONE_UI({
    welcome: "rb-welcome", quote: ".rb__intro", sign: ".rb__sign", hint: ".rb__hint-box",
    title: "menu.shortStories", store: "tfs.rb", paint: function () { if (shelf.list) shelf.list(); }
  });
  if (!ui) return;
  var el = ui.el, tr = ui.tr;

  var GENRES = ["psychological", "romance", "horror", "legend", "elegy", "thriller", "surreal"];
  var genreKey = function (g) { return g === "all" ? "rb.all" : "rb.genre" + g.charAt(0).toUpperCase() + g.slice(1); };
  var dots = el("div", { id: "ph-dots", role: "radiogroup" }, ui.top);
  var genreName = el("p", { id: "ph-genre" }, ui.top);
  var stories = [], filter = "all";

  // letti: stessa memoria del PC (per id, non per lingua)
  var read = {};
  try { read = JSON.parse(ui.read("tfs.rb.read")) || {}; } catch (e) { read = {}; }
  var CHECK = '<svg viewBox="0 0 24 24" role="img"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  function tags(s) { return [s.genere].concat(s.tags || []); }
  function shown() {
    var coll = new Intl.Collator(document.documentElement.lang || "en");
    return stories
      .filter(function (s) { return filter === "all" || tags(s).indexOf(filter) >= 0; })
      .sort(function (a, b) { return coll.compare(tr("rb.story." + a.id), tr("rb.story." + b.id)); });
  }
  function find(id) { return stories.filter(function (s) { return s.id === id; })[0]; }
  function minutes(s) { return (s.minuti || "\u2013") + " " + tr("rb.min"); }

  // il racconto da aprire, descritto nella lingua di adesso (js/phone.js)
  function story(s) {
    return function () {
      var list = shown();
      var i = list.indexOf(s);
      // dopo l'ultimo si riparte dal primo, sempre dello stesso genere
      var next = list.length > 1 ? list[(i + 1) % list.length] : null;
      return {
        attrs: { "data-genre": s.genere }, title: tr("rb.story." + s.id), likeId: "rb-" + s.id, url: s.testo,
        read: {
          is: function () { return read[s.id]; },
          toggle: function () {
            if (read[s.id]) delete read[s.id];
            else read[s.id] = 1;
            ui.write("tfs.rb.read", JSON.stringify(read));
          }
        },
        next: next && { attrs: { "data-genre": next.genere }, title: tr("rb.story." + next.id), meta: minutes(next), open: story(next) }
      };
    };
  }

  ["all"].concat(GENRES).forEach(function (g) {
    var b = el("button", { type: "button", role: "radio", "data-filter": g }, dots);
    if (g !== "all") b.setAttribute("data-genre", g);
    ui.named(b, genreKey(g));
    b.addEventListener("click", function () {
      filter = g;
      shelf.list();
      ui.feed.scrollTop = 0;
    });
  });

  function paint() {
    Array.prototype.forEach.call(dots.children, function (b) {
      b.setAttribute("aria-checked", String(b.getAttribute("data-filter") === filter));
    });
    genreName.textContent = tr(genreKey(filter));
    if (filter === "all") genreName.removeAttribute("data-genre");
    else genreName.setAttribute("data-genre", filter);
    ui.feed.textContent = "";
    shown().forEach(function (s) {
      var card = el("article", { "class": "ph-card", "data-id": s.id, "data-genre": s.genere, role: "button", tabindex: "0" }, ui.feed);
      el("div", { "class": "ph-art", "aria-hidden": "true" }, card); // il colore del genere (css/phone.css)
      var meta = el("div", { "class": "ph-meta" }, card);
      var line = el("span", {}, meta);
      tags(s).forEach(function (g, i) {
        if (i) line.appendChild(document.createTextNode(" \u00b7 "));
        el("span", { "data-genre": g, "class": "ph-tag" }, line).textContent = tr(genreKey(g));
      });
      var right = el("span", { "class": "ph-right" }, meta);
      if (read[s.id]) {
        right.innerHTML = CHECK;
        right.firstChild.setAttribute("aria-label", tr("rb.read"));
      }
      el("span", { "class": "ph-time" }, right).textContent = minutes(s);
      el("h2", {}, card).textContent = tr("rb.story." + s.id);
      el("p", { "class": "ph-desc" }, card).textContent = tr("rb.desc." + s.id) || tr("rb.descSoon");
    });
  }
  shelf.list = paint;
  ui.feed.addEventListener("click", function (e) {
    var card = e.target.closest(".ph-card");
    if (card) ui.open(story(find(card.getAttribute("data-id"))));
  });

  fetch((window.TFS_DIR || "") + "racconti.json", { cache: "no-cache" })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      stories = (data && data.racconti) || [];
      paint();
      var work = window.TFS_WORK && find(window.TFS_WORK.id);
      if (work) { ui.enter(); ui.open(story(work)); } // indirizzo di un singolo racconto
    })
    .catch(function () { /* senza elenco resta la sola riflessione */ });
})();
