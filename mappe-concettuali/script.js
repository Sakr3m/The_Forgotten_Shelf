/* Ingresso della pagina "Mappe" (controllo dispositivo e titolo della scheda sono in ../js/page.js).
   Dal benvenuto si sceglie mappa mentale o concettuale: il benvenuto svanisce e compare il banco (editor.js). */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var cfg = window.TFS_CONFIG;
  var page = document.getElementById("page");

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.style.setProperty("--fade-ms", (reduceMotion ? 0 : cfg.transition.fadeMs) + "ms");

  function enter(mode) {
    if (page.classList.contains("is-entered")) return;
    document.dispatchEvent(new CustomEvent("cm:enter", { detail: mode }));
    page.classList.add("is-entered");
    document.body.classList.add("is-entered");
  }

  Array.prototype.forEach.call(document.querySelectorAll(".cm__medal[data-mode]"), function (medal) {
    medal.addEventListener("click", function () { enter(medal.getAttribute("data-mode")); });
    medal.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      enter(medal.getAttribute("data-mode"));
    });
  });

  // le scritte lunghe si rimpiccioliscono finché stanno nel loro medaglione
  function fitWords() {
    Array.prototype.forEach.call(document.querySelectorAll(".cm__word"), function (word) {
      word.style.fontSize = "";
      var width = word.getComputedTextLength();
      if (width > 240) word.style.fontSize = parseFloat(getComputedStyle(word).fontSize) * 240 / width + "px";
    });
  }
  document.addEventListener("tfs:lang", function () { window.setTimeout(fitWords, 50); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitWords);
  window.setTimeout(fitWords, 600);
})();
