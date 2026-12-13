/* Logica solo della pagina "Racconti brevi" (controllo dispositivo e titolo della scheda sono in ../js/page.js).
   1) Schermata di benvenuto: la riflessione di Sakrem e "Clicca per entrare"; il click (o Invio/Spazio) la fa svanire
   2) Poi compare l'elenco dei racconti, letto da racconti.json (schede disegnate qui sotto) */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var cfg = window.TFS_CONFIG;
  var page = document.getElementById("page");
  var welcome = document.getElementById("rb-welcome");
  var list = document.getElementById("stories");
  var empty = document.getElementById("stories-empty");

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fadeMs = reduceMotion ? 0 : cfg.transition.fadeMs;
  var gapMs = reduceMotion ? 0 : cfg.transition.gapMs;
  document.documentElement.style.setProperty("--fade-ms", fadeMs + "ms");

  /* ---------- 1) Benvenuto ---------- */

  var entered = false;

  // Fade-out del benvenuto, pausa a schermo vuoto, poi compare l'elenco
  function enter() {
    if (entered) return;
    entered = true;
    page.classList.add("is-leaving");
    window.setTimeout(function () {
      welcome.classList.add("is-gone");
      list.classList.add("is-visible");
    }, fadeMs + gapMs);
  }

  // Selettore lingua, lettore, pallini e barra stanno fuori da #page, quindi i loro click non entrano qui
  welcome.addEventListener("click", enter);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.closest && e.target.closest(".lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]")) return;
    e.preventDefault();
    enter();
  });

  /* ---------- 2) Elenco ---------- */

  fetch("racconti.json")
    .then(function (r) { return r.json(); })
    .then(function (data) {
      var stories = data.racconti || [];
      stories.forEach(function (story) {
        var card = document.createElement(story.url ? "a" : "article");
        card.className = "rb__card";
        if (story.url) card.href = story.url;

        var title = document.createElement("h2");
        title.className = "rb__card-title";
        title.textContent = story.titolo || "";
        card.appendChild(title);

        if (story.sommario) {
          var text = document.createElement("p");
          text.className = "rb__card-text";
          text.textContent = story.sommario;
          card.appendChild(text);
        }
        list.appendChild(card);
      });
      empty.hidden = stories.length > 0; // nessun racconto ancora: resta la riga "stanno arrivando"
    })
    .catch(function () { empty.hidden = false; });
})();
