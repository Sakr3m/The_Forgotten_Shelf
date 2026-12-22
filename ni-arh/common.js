/* Ni'Arh: valori usati da tutti gli script della pagina.
   Le variabili e le funzioni di primo livello sono condivise con gli altri .js di Ni'Arh (ordine di caricamento in index.html). */

var cfg = window.TFS_CONFIG;
var page = document.getElementById("page");
var menu = document.getElementById("ng-menu");


var reduceMotion =
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

var fadeMs = reduceMotion ? 0 : cfg.transition.fadeMs;
document.documentElement.style.setProperty("--fade-ms", fadeMs + "ms");
