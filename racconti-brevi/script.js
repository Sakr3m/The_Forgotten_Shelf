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
  var gapMs = reduceMotion ? 0 : cfg.transition.gapMs;
  document.documentElement.style.setProperty("--fade-ms", fadeMs + "ms");

  /* ---------- 1) Benvenuto ---------- */

  var entered = false;

  function enter() {
    if (entered) return;
    entered = true;
    page.classList.add("is-entered"); // il resto lo fa il css (dissolvenze di durata --fade-ms)
    document.body.classList.add("is-entered"); // con i generi compaiono anche lettore, pallini, barra e scritta (prima c'è solo la lingua)
  }

  // Vale tutta la pagina (come nella home e in Ni'Arh), non solo la scritta. Selettore lingua, lettore, pallini e barra
  // stanno fuori da #page, quindi i loro click non entrano qui; i generi e il titolo sono nascosti finché non si entra.
  page.addEventListener("click", enter);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.closest && e.target.closest(".lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]")) return;
    e.preventDefault();
    enter();
  });

  /* Due schermate al centro: la riflessione (prefazione) e la lettura, e si passa dall'una all'altra con una dissolvenza.
     showReading(): la riflessione svanisce, poi compare la lettura. showPreface(): il contrario.
     I pulsanti dei generi (data-genre: psychological, romance, horror) non fanno ancora nulla: quando ci saranno i
     racconti chiameranno showReading(genere). Il titolo "Racconti brevi" (#rb-home) chiama già showPreface(). */
  var reading = false;
  var timer = null;

  function showReading(genre) {
    if (reading) return;
    reading = true;
    window.clearTimeout(timer);
    page.classList.add("is-reading"); // la riflessione svanisce
    timer = window.setTimeout(function () { list.classList.add("is-visible"); }, fadeMs + gapMs);
  }

  function showPreface() {
    if (!reading) return;
    reading = false;
    window.clearTimeout(timer);
    list.classList.remove("is-visible"); // la lettura svanisce
    timer = window.setTimeout(function () { page.classList.remove("is-reading"); }, fadeMs + gapMs);
  }

  document.getElementById("rb-home").addEventListener("click", showPreface);

  /* Generi: cliccando un genere si apre sotto di lui l'elenco dei suoi titoli (e la colonna, centrata, si alza).
     Ne resta aperto uno solo; un secondo click sullo stesso genere lo richiude. Il centro della pagina non cambia.
     I titoli per ora non aprono nulla: la lettura arriverà dopo. */
  var items = Array.prototype.slice.call(document.querySelectorAll(".rb__item"));
  items.forEach(function (item) {
    var btn = item.querySelector(".rb__genre");
    btn.addEventListener("click", function () {
      var open = !item.classList.contains("is-open");
      items.forEach(function (other) {
        var isThis = other === item && open;
        other.classList.toggle("is-open", isThis);
        other.querySelector(".rb__genre").setAttribute("aria-expanded", isThis ? "true" : "false");
      });
    });
  });

  // per i pulsanti dei generi e per le prove
  window.TFS_RACCONTI = { showReading: showReading, showPreface: showPreface };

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
