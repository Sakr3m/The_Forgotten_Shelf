/* Simboli matematici che camminano sullo sfondo, come le stelline del sito e come la "costellazione" del Mathemory originale:
   ognuno compare piano, scivola in una direzione, svanisce e rinasce altrove con un altro segno. */

(function () {
  var box = document.getElementById("ma-symbols");
  if (!box || window.TFS_DEVICE.isMobile) return;

  var SIGNS = ["π", "√", "Σ", "∞", "∫", "Δ", "θ", "×", "÷"];
  var COUNT = 40;
  var COLS = 8; // lo schermo è diviso in riquadri (8x5), un simbolo per riquadro: così non si ammassano
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function between(a, b) { return a + Math.random() * (b - a); }

  function place(el, i) {
    var rows = COUNT / COLS;
    el.textContent = SIGNS[Math.floor(Math.random() * SIGNS.length)];
    el.style.left = ((i % COLS) + between(0.15, 0.85)) * (100 / COLS) + "%";
    el.style.top = (Math.floor(i / COLS) + between(0.15, 0.85)) * (100 / rows) + "%";
    el.style.fontSize = between(1.25, 2.3) + "vw";
  }

  function live(el, i, first) {
    place(el, i);
    var angle = between(0, Math.PI * 2);
    var far = between(4, 8); // vw percorsi in una vita
    var dx = Math.cos(angle) * far;
    var dy = Math.sin(angle) * far;
    function at(k) { return "translate(" + dx * k + "vw, " + dy * k + "vw)"; }
    var peak = between(0.2, 0.45);
    var life = el.animate(
      [
        { opacity: 0, transform: at(0) },
        { opacity: peak, transform: at(0.2), offset: 0.2 },
        { opacity: peak, transform: at(0.8), offset: 0.8 },
        { opacity: 0, transform: at(1) }
      ],
      { duration: between(7000, 12000), easing: "linear", fill: "both" }
    );
    // la prima volta ognuno parte da un punto diverso della sua vita, così lo sfondo è già pieno e non sfasa tutto insieme
    if (first) life.currentTime = between(0, life.effect.getTiming().duration * 0.8);
    life.onfinish = function () { live(el, i, false); };
  }

  for (var i = 0; i < COUNT; i++) {
    var el = document.createElement("span");
    box.appendChild(el);
    if (still || !el.animate) {
      place(el, i);
      el.style.opacity = "0.2";
    } else {
      live(el, i, true);
    }
  }
})();
