/* Finestra Avviso (solo schermata iniziale): si apre dal pallino con la campanella, sopra la pagina scurita.
   Si chiude solo ripremendo quel pallino (non con Esc né con un clic sullo sfondo): apertura e chiusura in js/overlay.js.
   Testi in js/i18n/ (chiavi notice.*), aspetto in css/notice.css. */

(function () {
  // Gruppi e voci: [titolo, descrizione]. Un valore con il punto è una chiave di traduzione, gli altri sono nomi propri.
  var GROUPS = [
    ["notice.g1", [["notice.homeT", "notice.homeD"], ["Ni'Arh", "notice.niarhD"], ["notice.mobileT", "notice.mobileD"]]],
    ["notice.g2", [["notice.booksT", "notice.booksD"], ["Timeline", "notice.timelineD"], ["notice.animeT", "notice.animeD"]]],
    ["notice.g3", [["notice.rhythmT", "notice.rhythmD"], ["notice.petT", "notice.petD"], ["notice.rpgT", "notice.rpgD"]]],
    ["notice.g4", [["notice.domainT", "notice.domainD"], ["notice.toolsT", "notice.toolsD"]]],
    ["notice.g5", [["Twitch", "notice.twitchD"], ["menu.gameDiaries", "notice.diaryD"]]],
    ["notice.g6", [["menu.commissions", "notice.bankD"], ["notice.moreT", "notice.moreD"]]]
  ];
  var texts = []; // [elemento, chiave]
  var step = 0;

  function t(key) { return key.indexOf(".") < 0 ? key : window.TFS_T(key) || ""; }

  function make(tag, className, parent, key) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (key) texts.push([el, key]);
    parent.appendChild(el);
    return el;
  }

  function rise(el) {
    el.classList.add("nt__rise");
    el.style.setProperty("--i", step++);
    return el;
  }

  window.TFS_OVERLAY({
    button: "notice",
    enabled: true,
    className: "nt",
    onlyButton: true,
    keep: ["coffee"], // il pallino Coffee resta acceso: è da lì che si sostiene il progetto
    build: function (root) {
      var box = make("div", "nt__box", root);
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-modal", "true");
      box.setAttribute("aria-labelledby", "nt-title");
      box.tabIndex = -1;
      var page = make("div", "nt__scroll", box);
      ["coffee", "notice"].forEach(function (id) { // stacco nella cornice sotto i pallini
        make("span", "nt__gap nt__gap--" + id, root).setAttribute("aria-hidden", "true");
      });

      rise(make("h2", "nt__title", page, "notice.label")).id = "nt-title";
      rise(make("p", "nt__lead", page, "notice.lead"));
      make("div", "nt__rule", page);

      var grid = make("div", "nt__groups", page);
      GROUPS.forEach(function (g) {
        var group = rise(make("section", "nt__group", grid));
        make("h3", "", group, g[0]);
        g[1].forEach(function (item) {
          var row = make("p", "nt__item", group);
          make("strong", "", row, item[0]);
          make("span", "", row, item[1]);
        });
      });

      var end = rise(make("div", "nt__end", page));
      make("p", "nt__cta", end, "notice.cta");
      make("p", "nt__thanks", end, "notice.ctaD");
      make("p", "nt__sign", end, "Sakrem");
      return box;
    },
    render: function () {
      texts.forEach(function (x) { x[0].textContent = t(x[1]); });
    }
  });
})();
