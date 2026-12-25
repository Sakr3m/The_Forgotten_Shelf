/* Mathemory: la home dei giochi. Schede in alto, sotto spiegazione, modalità e classifica.
   La classifica per ora non è collegata a nessun server: si vede solo la struttura, senza nomi né tempi. */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var SIEVE = '<div class="ma-sieve"><span>9</span><b>7</b><span>22</span><span>34</span><span>15</span><span>18</span><b>29</b><span>6</span><b>19</b><span>24</span><span>8</span><b>41</b><span>10</span><span>33</span><span>4</span><b>13</b></div>';
  var TRIANGLE = '<svg class="ma-triangle" viewBox="0 0 120 90"><polygon points="10,80 10,10 110,80"/><rect x="10" y="70" width="10" height="10"/></svg><span>a² + b² = c²</span>';
  var EXPR = '<span>6 + 4 × 2</span><span>(6 + 4) × 2</span><span>9² − 15 ÷ 3</span>';

  /* stelle = difficoltà in mezze stelle; tags = chiavi ma.*; rank = ha una classifica; base = apre le altre */
  var GAMES = [
    { id: "era", preview: SIEVE, modes: [
      { name: "The Sieve", stars: 5, desc: "sieve", tags: ["tL100", "tSaved"] },
      { name: "Scholar's Glance", stars: 7, desc: "scholar", tags: ["tL50", "tSaved", "tRank"], rank: true },
      { name: "Prime Rush", stars: 6, desc: "rush", tags: ["tL50", "tNoSave", "tRank"], rank: true },
      { name: "Infinite Primes", stars: 3, desc: "infinite", tags: ["tEndless", "tSaved"] }
    ] },
    { id: "pit", preview: TRIANGLE, modes: [
      { name: "Geometric Instinct", stars: 6, desc: "instinct", tags: ["tL50", "tSaved"] },
      { name: "The Theorem", stars: 5, desc: "theorem", tags: ["tL50", "tSaved", "tRank"], rank: true },
      { name: "Steady Hands", stars: 7, desc: "hands", tags: ["tL35", "tNoSave", "tRank"], rank: true },
      { name: "Triangles Everywhere", stars: 4, desc: "everywhere", tags: ["tEndless", "tSaved"] }
    ] },
    { id: "khw", preview: EXPR, modes: [
      { name: "The Algorithm", stars: 6, desc: "algorithm", tags: ["tL100", "tSaved"] }
    ] }
  ];

  var state = { game: 0, mode: 0, path: "normal", tab: "world" };
  var games = document.getElementById("ma-games");
  var how = document.getElementById("ma-how");
  var rank = document.getElementById("ma-rank");

  /* i testi sono segnaposto data-i18n: li riempie TFS_T, così seguono il cambio lingua */
  function t(key) { return window.TFS_T("ma." + key); }

  function stars(half) {
    var full = Math.floor(half / 2), extra = half % 2;
    return "★".repeat(full) + (extra ? "½" : "") + "<em>" + "★".repeat(5 - full - extra) + "</em>";
  }

  function choice(attr, value, on, label, css) {
    return '<button type="button" class="' + css + (on ? " is-on" : "") + '" data-' + attr + '="' + value +
      '" aria-pressed="' + on + '">' + label + "</button>";
  }

  function drawGames() {
    games.innerHTML = GAMES.map(function (g, i) {
      return choice("game", i, i === state.game,
        '<span class="ma-game__preview" aria-hidden="true">' + g.preview + "</span>" +
        '<span class="ma-game__text"><span class="ma-game__name">' + t(g.id + "Name") + "</span>" +
        '<span class="ma-game__kind">' + t(g.id + "Kind") + "</span>" +
        '<span class="ma-game__count">' + t(g.modes.length > 1 ? "modes4" : "modes1") + "</span></span>", "ma-game");
    }).join("");
  }

  function drawHow() {
    var game = GAMES[state.game], mode = game.modes[state.mode];
    var locked = state.path === "normal" && state.mode > 0;
    var modes = game.modes.map(function (m, i) {
      return choice("mode", i, i === state.mode,
        '<span class="ma-mode__name' + (m.name.length > 16 ? " is-long" : "") + '">' + m.name + '</span><span class="ma-mode__stars" title="' + t("difficulty") + '">' +
        stars(m.stars) + "</span>", "ma-mode");
    }).join("");
    var path = game.modes.length < 2 ? "" :
      '<div class="ma-path"><span>' + t("path") + "</span>" +
      choice("path", "normal", state.path === "normal", t("normal"), "ma-pill") +
      choice("path", "open", state.path === "open", t("unlocked"), "ma-pill") + "</div>";
    how.innerHTML =
      '<h2 class="ma-head">' + t("how") + "</h2>" +
      '<p class="ma-how__game">' + t(game.id + "Desc") + "</p>" +
      '<div class="ma-modes">' + modes + "</div>" +
      '<p class="ma-how__mode">' + t(mode.desc) + "</p>" +
      '<div class="ma-tags">' + mode.tags.map(function (k) { return '<span class="ma-tag">' + t(k) + "</span>"; }).join("") + "</div>" +
      '<div class="ma-how__bottom">' +
      '<p class="ma-lock">' + (locked ? t("lock").replace("{mode}", game.modes[0].name) : "") + "</p>" + path +
      '<div class="ma-actions"><button type="button" class="ma-btn ma-btn--main" disabled>' + t("soon") + "</button>" +
      '<button type="button" class="ma-btn" data-rules>' + t("rules") + "</button></div></div>";
  }

  function drawRank() {
    var mode = GAMES[state.game].modes[state.mode];
    var head = '<div class="ma-rank__head"><h2 class="ma-head">' + t("rank") + "</h2>";
    var sub = '<p class="ma-rank__mode">' + mode.name + "</p>";
    if (!mode.rank) {
      rank.innerHTML = head + "</div>" + sub +
        '<div class="ma-empty"><p>' + t("noRank") + "<br>" + t("goal") + "</p>" +
        "<strong>" + t("level") + " —</strong><p>" + t("goalNote") + "</p></div>";
      return;
    }
    var mine = state.tab === "mine";
    var rows = "";
    for (var i = 1; i <= (mine ? 5 : 8); i++) {
      rows += '<li class="ma-row' + (!mine && i < 4 ? " is-podium" : "") + '"><b>' + i + "</b><span>—</span><i>—</i></li>";
    }
    rank.innerHTML = head + '<div class="ma-tabs">' +
      choice("tab", "world", !mine, t("world"), "ma-pill") + choice("tab", "mine", mine, t("mine"), "ma-pill") +
      "</div></div>" + sub +
      '<div class="ma-row ma-row--head"><b>#</b><span>' + t(mine ? "date" : "player") + "</span><i>" + t("time") + "</i></div>" +
      '<ol class="ma-rows">' + rows + "</ol>" +
      '<p class="ma-rank__soon">' + t("rankSoon") + "</p>" +
      (mine ? "" : '<div class="ma-best"><b>—</b><span>' + t("best") + "</span><i>—</i></div>");
  }

  function draw() { drawGames(); drawHow(); drawRank(); }

  document.getElementById("page").addEventListener("click", function (e) {
    var b = e.target.closest(".ma__stage button");
    if (!b) return;
    var d = b.dataset, key;
    if (d.rules !== undefined) { window.TFS_MA_RULES(GAMES[state.game], b); return; }
    if (d.game !== undefined) { state.game = +d.game; state.mode = 0; state.tab = "world"; key = "game"; }
    else if (d.mode !== undefined) { state.mode = +d.mode; state.tab = "world"; key = "mode"; }
    else if (d.path !== undefined) { state.path = d.path; key = "path"; }
    else if (d.tab !== undefined) { state.tab = d.tab; key = "tab"; }
    else return;
    var value = d[key];
    draw();
    /* il pulsante è stato ridisegnato: il fuoco torna su quello nuovo, per chi usa la tastiera */
    var again = document.querySelector(".ma__stage [data-" + key + '="' + value + '"]');
    if (again) again.focus({ preventScroll: true });
  });

  document.addEventListener("tfs:lang", draw);
  draw();
})();
