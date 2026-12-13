/* Logica solo della pagina "Racconti brevi": legge racconti.json e disegna le schede.
   Controllo dispositivo, lucine e titolo della scheda sono in ../js/page.js. */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var list = document.getElementById("stories");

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
    .catch(function () { /* senza elenco la pagina resta con il solo titolo */ });
})();
