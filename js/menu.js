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

/* Adattamento del testo: se il titolo è più largo dello spazio interno del riquadro (lingue con parole lunghe),
   si rimpicciolisce solo il testo. Il riquadro e la cornice restano della stessa misura. */
(function () {
  var menu = document.getElementById("menu");
  var MIN_SCALE = 0.6;

  function fit() {
    if (menu.hidden) return; // nascosto: non si può misurare
    Array.prototype.forEach.call(menu.querySelectorAll(".menu-button"), function (button) {
      var text = button.querySelector(".menu-button__text");
      var cs = getComputedStyle(button);
      var available =
        (button.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) * 0.98;
      text.style.fontSize = "";
      var natural = text.getBoundingClientRect().width;
      if (natural > available) {
        text.style.fontSize = Math.max(MIN_SCALE, available / natural) + "em";
      }
    });
  }

  window.TFS_fitMenu = fit;
  // si riadatta quando il menu compare o cambia la lingua (il testo dei pulsanti cambia)
  new MutationObserver(fit).observe(menu, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["hidden"]
  });
  window.addEventListener("resize", fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
