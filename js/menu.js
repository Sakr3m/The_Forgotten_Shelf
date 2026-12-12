/* Logica del menu principale: i pulsanti portano alle pagine definite in config.js */

(function () {
  var pages = window.TFS_CONFIG.pages;
  var buttons = document.querySelectorAll(".menu-button");

  Array.prototype.forEach.call(buttons, function (button) {
    button.addEventListener("click", function () {
      var target = pages[button.dataset.page];
      // pagina non ancora costruita: nessuna azione
      if (target) window.location.href = target;
    });
  });
})();

/* Il menu è nascosto finché non si clicca: il browser non scaricherebbe il font prima di mostrarlo e
   ci sarebbe un attimo col font sbagliato. Lo si scarica in anticipo, per i caratteri della lingua attuale. */
(function () {
  var menu = document.getElementById("menu");
  function preload() {
    if (!document.fonts || !document.fonts.load) return;
    var text = Array.prototype.map
      .call(menu.querySelectorAll(".menu-button__text"), function (el) { return el.textContent; })
      .join(" ");
    document.fonts.load('700 20px "Cormorant Garamond"', text);
  }
  preload();
  new MutationObserver(preload).observe(menu, { subtree: true, childList: true, characterData: true });
})();
