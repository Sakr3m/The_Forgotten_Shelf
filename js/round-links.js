/* Pallini Discord, Twitch e Coffee: ognuno porta al link impostato in config.js (links.<data-link>).
   Se il link non c'è ancora, il pallino resta spento e barrato e il click non fa nulla. */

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
})();
