/* Passaggio da una pagina all'altra.
   Quando si clicca un collegamento a un'altra pagina del sito (pulsante Home, pulsanti del menu) la pagina svanisce in
   --fade-ms (1 secondo, css/base.css) e solo dopo si cambia pagina; la pagina nuova compare con la sua dissolvenza
   in entrata (js/fonts.js). Con "meno animazioni" attivo non c'è nessuna dissolvenza. I collegamenti esterni
   (Discord, Ko-fi...) si aprono in una nuova scheda e non passano di qui. */

(function () {
  var root = document.documentElement;
  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) root.style.setProperty("--fade-ms", "0ms");

  var leaving = false;

  function fadeMs() {
    var v = parseFloat(getComputedStyle(root).getPropertyValue("--fade-ms"));
    return v > 0 ? v : 0;
  }

  // Va all'indirizzo dopo la dissolvenza in uscita (usata anche dai pulsanti del menu)
  function go(url) {
    if (leaving) return;
    leaving = true;
    root.classList.add("is-leaving");
    window.setTimeout(function () { window.location.href = url; }, fadeMs());
  }
  window.TFS_GO = go;

  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
    var href = a.getAttribute("href");
    if (!href || href.charAt(0) === "#") return;
    var url = new URL(a.href, window.location.href);
    if (url.origin !== window.location.origin) return;
    if (url.pathname === window.location.pathname && url.search === window.location.search) return;
    e.preventDefault();
    go(a.href);
  });

  // Tornando indietro il browser può riproporre la pagina già svanita: la si riaccende
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) {
      leaving = false;
      root.classList.remove("is-leaving");
    }
  });
})();
