/* Pallini Discord, YouTube, Twitch e Coffee (links): ognuno porta al link impostato in config.js (links.<data-link>).
   Se il link non c'è ancora, il pallino resta spento e barrato e il click non fa nulla.
   Due pallini aprono qualcosa sopra di sé: Social (Discord, YouTube e Twitch) e, nelle pagine interne, Sezioni.
   Si chiude ripremendo il pallino, cliccando altrove, con Esc o aprendo l'altro. */

(function () {
  var links = window.TFS_CONFIG.links;

  Array.prototype.forEach.call(document.querySelectorAll(".round-link[data-link]"), function (el) {
    var url = links[el.getAttribute("data-link")];

    if (url) {
      el.href = url;
      // sito esterno: nuova scheda, così il visitatore non perde The Forgotten Shelf
      el.target = "_blank";
      el.rel = "noopener noreferrer";
    } else {
      el.classList.add("is-disabled");
      el.setAttribute("aria-disabled", "true");
      el.addEventListener("click", function (e) {
        e.preventDefault();
      });
    }
  });

  // Social: senza nessuno dei tre link resta spento e barrato, e non apre i petali
  var social = document.getElementById("social");
  if (social && !links.discord && !links.youtube && !links.twitch) {
    social.classList.add("is-disabled");
    social.setAttribute("aria-disabled", "true");
  }

  var base = window.TFS_BASE || "";
  var pages = window.TFS_CONFIG.pages;
  Array.prototype.forEach.call(document.querySelectorAll(".sections__item"), function (a) {
    var path = pages[a.getAttribute("data-page")];
    // la sezione in cui ci si trova non compare nell'elenco
    if (window.location.pathname.indexOf("/" + path) >= 0) a.parentNode.removeChild(a);
    else a.href = base + path;
  });

  var heads = ["social", "sections"].map(function (id) { return document.getElementById(id); })
    .filter(function (el) { return el && !el.classList.contains("is-disabled"); });
  function show(head, open) { head.setAttribute("aria-expanded", open ? "true" : "false"); }
  function closeAll(but) { heads.forEach(function (h) { if (h !== but) show(h, false); }); }

  heads.forEach(function (head) {
    head.addEventListener("click", function () {
      var open = head.getAttribute("aria-expanded") !== "true";
      closeAll(head);
      show(head, open);
    });
  });
  document.addEventListener("pointerdown", function (e) {
    if (!e.target.closest(".round-link--social, .round-link--petal, .round-link--sections, .sections")) closeAll();
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeAll();
  });
})();
