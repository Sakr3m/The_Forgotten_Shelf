/* Finestra Steam: sopra la pagina scurita, perle nascoste indie a sinistra e giochi in saldo a destra.
   Saldi: rotta /steam-specials del Worker Cloudflare della vecchia versione (indirizzo in config.js: steam.endpoint).
   Perle: steam/perle.json (formato in steam/README.md). Testi in js/i18n/ (chiavi steam.*), aspetto in css/steam.css.
   Apertura e chiusura in js/overlay.js. Il pulsante resta spento finché config.js ha steam.enabled = false. */

(function () {
  var cfg = window.TFS_CONFIG.steam;
  var base = window.TFS_BASE || "";
  var SHOWN = 8;                  // giochi per colonna
  var REFRESH_MS = 5 * 60 * 1000; // stesso ritmo della cache del Worker

  var els = {};
  var sales = null;  // scelta di giochi in saldo, null = non ancora arrivata
  var gems = null;   // scelta di perle, null = non ancora caricate
  var failed = false;
  var loading = false;
  var loadedAt = 0;
  var timer = 0;

  function t(key) { return window.TFS_T(key) || ""; }
  function lang() { return document.documentElement.lang || "en-US"; }

  function make(tag, className, text, parent) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    if (parent) parent.appendChild(el);
    return el;
  }

  function pickRandom(list, n) {
    var copy = list.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var x = copy[i]; copy[i] = copy[j]; copy[j] = x;
    }
    return copy.slice(0, n);
  }

  function price(cents, currency) {
    return new Intl.NumberFormat(lang(), { style: "currency", currency: currency || "EUR" }).format(cents / 100);
  }

  function card(game, parent) {
    var appid = parseInt(game.appid, 10);
    var a = make("a", "st__item", undefined, parent);
    a.href = "https://store.steampowered.com/app/" + appid + "/";
    a.target = "_blank";
    a.rel = "noopener noreferrer";

    var img = make("img", "st__cover", undefined, a);
    img.alt = "";
    img.loading = "lazy";
    img.src = /^https:\/\//.test(game.cover || "") ? game.cover : "https://cdn.cloudflare.steamstatic.com/steam/apps/" + appid + "/header.jpg";

    var info = make("span", "st__info", undefined, a);
    make("span", "st__name", game.title || game.titolo, info);
    // i generi arrivano da Steam solo in italiano: nelle altre lingue non si mostrano
    if (game.genres && game.genres.length && lang() === "it") {
      make("span", "st__genres", game.genres.slice(0, 3).join(", "), info);
    }

    if (typeof game.finalPriceCents === "number") {
      var box = make("span", "st__price", undefined, a);
      if (game.originalPriceCents > game.finalPriceCents) {
        var top = make("span", "st__was", undefined, box);
        make("s", "", price(game.originalPriceCents, game.currency), top);
        if (game.discountPercent) make("span", "st__off", "-" + game.discountPercent + "%", top);
      }
      make("span", "st__now", price(game.finalPriceCents, game.currency), box);
    }
  }

  function column(list, games, message) {
    list.textContent = "";
    if (games && games.length) games.forEach(function (g) { card(g, list); });
    else make("p", "st__msg", message, list);
  }

  function render() {
    els.box.setAttribute("aria-label", "Steam");
    els.close.setAttribute("aria-label", t("steam.close"));
    els.gemsTitle.textContent = t("steam.gems");
    els.salesTitle.textContent = t("steam.sale");
    column(els.gems, gems, t(gems ? "steam.soon" : "steam.loading"));
    column(els.sales, sales, t(failed ? "steam.error" : "steam.loading"));
  }

  function getJson(url) {
    return fetch(url, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }

  function loadSales() {
    if (loading || Date.now() - loadedAt < REFRESH_MS) return;
    loading = true;
    getJson(cfg.endpoint)
      .then(function (json) {
        if (!json.items || !json.items.length) throw new Error("vuoto");
        sales = pickRandom(json.items, SHOWN);
        failed = false;
        loadedAt = Date.now();
      })
      .catch(function () { failed = !sales; }) // se c'era già una lista, resta quella
      .then(function () {
        loading = false;
        render();
      });
  }

  function loadGems() {
    if (gems) return;
    getJson(base + "steam/perle.json")
      .then(function (json) {
        // le voci "fisso" stanno sempre in cima, le altre si pescano a caso
        var all = json.perle || [];
        var pinned = all.filter(function (g) { return g.fisso; });
        var rest = all.filter(function (g) { return !g.fisso; });
        gems = pinned.concat(pickRandom(rest, SHOWN - pinned.length));
      })
      .catch(function () { /* si riprova alla prossima apertura */ })
      .then(render);
  }

  function build(root, close) {
    var box = make("div", "st__box", undefined, root);
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.tabIndex = -1;
    els.box = box;

    els.close = make("button", "st__close", "\u00d7", box);
    els.close.type = "button";
    els.close.addEventListener("click", close);

    ["gems", "sales"].forEach(function (name) {
      var section = make("section", "st__col st__col--" + name, undefined, box);
      els[name + "Title"] = make("h2", "st__title", undefined, section);
      els[name] = make("div", "st__list", undefined, section);
    });
    // anche il vuoto tra le due colonne è sfondo: un clic lì chiude
    box.addEventListener("click", function (e) {
      if (e.target === box) close();
    });
    return box;
  }

  window.TFS_OVERLAY({
    button: "steam",
    className: "st",
    enabled: cfg.enabled,
    build: build,
    render: render,
    opened: function () {
      loadGems();
      loadSales();
      timer = window.setInterval(loadSales, REFRESH_MS);
    },
    closed: function () { window.clearInterval(timer); }
  });
})();
