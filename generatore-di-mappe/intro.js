/* Ingresso della pagina "Generatore di mappe" (controllo dispositivo e titolo della scheda sono in ../js/page.js).
   Il titolo è scritto dalle rune; il click (o Invio) fa svanire il benvenuto e compaiono mappa, comandi, lettore e pallini. */

(function () {
  if (window.TFS_DEVICE.isMobile && !window.TFS_DEVICE.isPhone) return; // PC e versione verticale (phone.js)

  var cfg = window.TFS_CONFIG;
  var page = document.getElementById("page");

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.style.setProperty("--fade-ms", (reduceMotion ? 0 : cfg.transition.fadeMs) + "ms");

  // ---------- Titolo scritto dalle rune ----------
  // Una runa (un simbolo inventato, sempre lo stesso per la stessa lettera) sopra a ogni lettera del titolo nella lingua attuale.
  var title = document.getElementById("page-title");
  var runes = document.getElementById("mg-runes");

  function seeded(n) { // numeri "casuali" ripetibili: stessa lettera, stessa runa
    var s = n * 9301 + 49297;
    return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  }

  function runePath(ch) { // gambo verticale con 2-3 rami e, a volte, un trattino
    var r = seeded(ch.toLowerCase().codePointAt(0) * 13);
    var d = "M30 6 V78";
    var n = 2 + Math.floor(r() * 2);
    for (var i = 0; i < n; i++) {
      var y = 16 + r() * 44;
      var side = r() < 0.5 ? -1 : 1;
      var len = 14 + r() * 14;
      var dy = (r() < 0.5 ? -1 : 1) * (8 + r() * 14);
      d += " M30 " + y.toFixed(1) + " L" + (30 + side * len).toFixed(1) + " " + (y + dy).toFixed(1);
    }
    if (r() < 0.5) d += " M" + (20 + r() * 6).toFixed(1) + " " + (30 + r() * 20).toFixed(1) + " H" + (34 + r() * 8).toFixed(1);
    return d;
  }

  function buildRunes() {
    var text = (title.textContent || "").trim();
    // la prima volta (pagina ancora nascosta) si aspetta il fade-in; se il titolo si riscrive dopo (cambio lingua) parte subito
    var first = document.documentElement.classList.contains("fonts-loading");
    runes.style.setProperty("--mg-base", first ? "var(--fade-ms, 1000ms)" : "0ms");
    runes.textContent = "";
    var i = 0, word = null, longest = 1;
    Array.from(text).forEach(function (ch) {
      var cell = document.createElement("span");
      if (/\s/.test(ch)) {
        cell.className = "mg__r mg__r--sp";
        runes.appendChild(cell);
        word = null;
        return;
      }
      if (!word) { word = runes.appendChild(document.createElement("span")); word.className = "mg__word"; }
      cell.className = "mg__r";
      cell.style.setProperty("--i", i++);
      cell.innerHTML = '<svg viewBox="0 0 60 84"><path d="' + runePath(ch) + '"/></svg><span class="mg__l"></span>';
      cell.lastChild.textContent = ch;
      word.appendChild(cell);
      longest = Math.max(longest, word.childElementCount);
    });
    // in verticale la parola più lunga deve stare nello schermo (phone.css)
    runes.setAttribute("data-long", longest <= 9 ? "s" : longest <= 11 ? "m" : "l");
  }

  buildRunes();
  new MutationObserver(function () {
    var now = (title.textContent || "").trim();
    if (now !== runes.getAttribute("data-text")) { runes.setAttribute("data-text", now); buildRunes(); }
  }).observe(title, { childList: true, characterData: true, subtree: true });
  runes.setAttribute("data-text", (title.textContent || "").trim());

  var entered = false;

  function enter() {
    if (entered) return;
    entered = true;
    page.classList.add("is-entered");
    document.body.classList.add("is-entered");
    document.dispatchEvent(new Event("mg:enter"));
  }

  // Vale tutta la pagina (come nella home e nelle altre pagine). Lingua, lettore, pallini e barra stanno fuori da #page.
  page.addEventListener("click", enter); // il primo click entra; i successivi non fanno niente
  document.addEventListener("mg:tap", enter); // in verticale il benvenuto sta fuori da #page (phone.js)
  document.addEventListener("keydown", function (e) {
    if (entered || e.key !== "Enter") return;
    if (e.target.closest && e.target.closest(".lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]")) return;
    e.preventDefault();
    enter();
  });
})();
