/* Logica solo della pagina "Racconti brevi" (controllo dispositivo e titolo della scheda sono in ../js/page.js).
   1) Benvenuto: la riflessione di Sakrem al centro e "Clicca per entrare". Il click (o Invio/Spazio) fa svanire
      "Clicca per entrare" e comparire a sinistra i generi; la riflessione resta dov'è
   2) Elenco dei racconti: letto da racconti.json e disegnato in #stories (per ora nascosto, comparirà scegliendo un genere) */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var cfg = window.TFS_CONFIG;
  var page = document.getElementById("page");
  var welcome = document.getElementById("rb-welcome");
  var list = document.getElementById("stories");

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fadeMs = reduceMotion ? 0 : cfg.transition.fadeMs;
  document.documentElement.style.setProperty("--fade-ms", fadeMs + "ms");

  /* ---------- 1) Benvenuto ---------- */

  var entered = false;

  function enter() {
    if (entered) return;
    entered = true;
    page.classList.add("is-entered"); // il resto lo fa il css (dissolvenze di durata --fade-ms)
  }

  // Selettore lingua, lettore, pallini e barra stanno fuori da #rb-welcome, quindi i loro click non entrano qui
  welcome.addEventListener("click", enter);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.closest && e.target.closest(".lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]")) return;
    e.preventDefault();
    enter();
  });

  // Le voci dei generi (data-genre: psychological, romance, horror) non fanno ancora nulla.
  // Quando ci saranno i racconti, qui si collega il filtro.

  /* ---------- 2) Elenco ---------- */

  fetch("racconti.json")
    .then(function (r) { return r.json(); })
    .then(function (data) {
      (data.racconti || []).forEach(function (story) {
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
    })
    .catch(function () { /* senza elenco non succede nulla */ });
})();
