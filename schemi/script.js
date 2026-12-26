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

  // le scritte lunghe si rimpiccioliscono finché stanno nel loro medaglione. Il corpo scende a passi di 7 unità del disegno
  // (= 5 px a 1920), così resta sempre un multiplo di 5 px; i due medaglioni laterali usano lo stesso corpo (il più piccolo dei due)
  function fitWords() {
    var STEP = 7;
    var words = Array.prototype.slice.call(document.querySelectorAll(".cm__word"));
    var sizes = words.map(function (word) {
      word.style.fontSize = "";
      var base = parseFloat(getComputedStyle(word).fontSize);
      var width = word.getComputedTextLength();
      var fit = width > 240 ? base * 240 / width : base;
      return Math.max(3 * STEP, Math.floor(fit / STEP + 0.0001) * STEP);
    });
    var side = words.reduce(function (min, word, i) {
      return word.closest(".cm__medal--c") ? min : Math.min(min, sizes[i]);
    }, Infinity);
    words.forEach(function (word, i) {
      word.style.fontSize = (word.closest(".cm__medal--c") ? sizes[i] : side) + "px";
    });
  }
  document.addEventListener("tfs:lang", function () { window.setTimeout(fitWords, 50); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitWords);
  window.setTimeout(fitWords, 600);
})();
