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
