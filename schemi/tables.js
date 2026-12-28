/* Banco di lavoro: i pallini con più scelte aprono una tabella sotto di sé, a due a due al centro della colonna,
   come nell'Impaginatore Manga. Il pallino mostra la scelta in corso. */
(function () {
  "use strict";
  var E = window.TFS_CM;
  if (!E) return; // sul telefono il banco non c'è

  var page = document.getElementById("page");
  function all(q, root) { return Array.prototype.slice.call((root || page).querySelectorAll(q)); }
  var wraps = all(".cm__fanw");

  // posti dei pallini sotto quello di partenza (il primo di ogni coppia è quello verso il centro della pagina: a lati
  // scambiati si specchia); restituisce la fascia che occupano: lì sotto non deve trasparire niente
  function table(f, head) {
    var r = head.getBoundingClientRect(), u = r.width / 50, col = f.closest(".cm__col").getBoundingClientRect();
    var off = Math.round((col.left + col.width / 2 - r.left - r.width / 2) / u), from = 105, step = 65, petals = all(".cm__petal", f);
    var side = page.classList.contains("is-flipped") ? -1 : 1;
    petals.forEach(function (b, i) {
      var alone = i === petals.length - 1 && !(i % 2); // l'ultimo spaiato sta al centro
      b.style.setProperty("--x", off + side * (alone ? 0 : i % 2 ? 50 : -50));
      b.style.setProperty("--y", from + Math.floor(i / 2) * step);
    });
    f.setAttribute("data-sheet", "down"); // il fumetto Info sta sul singolo pallino (js/info.js)
    return [r.top + (from - 20) * u, r.top + (from + (Math.ceil(petals.length / 2) - 1) * step + 70) * u];
  }
  function open(f, v) {
    var head = f.firstElementChild, band = null;
    if (v) {
      wraps.forEach(function (o) { if (o !== f && o.classList.contains("is-open")) open(o, false); });
      band = table(f, head);
    }
    f.classList.toggle("is-open", v);
    head.setAttribute("aria-expanded", String(v));
    // il resto della colonna si scurisce finché la tabella è aperta (js/fan-veil.js); restano accesi lei e il nome
    if (v) window.TFS_VEIL.open(head, { keep: [f, f.closest(".cm__row").nextElementSibling], clear: band, close: function () { open(f, false); } });
    else window.TFS_VEIL.close(head);
    if (E.nameBench) E.nameBench();
  }
  wraps.forEach(function (f) {
    var head = f.firstElementChild;
    head.addEventListener("click", function () { open(f, !f.classList.contains("is-open")); });
    all(".cm__petal", f).forEach(function (b) { b.addEventListener("click", function () { open(f, false); }); });
  });
  E.onPanel(function () { wraps.forEach(function (f) { if (f.classList.contains("is-open")) open(f, false); }); });

  E.paintTables = function () {
    wraps.forEach(function (f) {
      var head = f.firstElementChild, petals = all(".cm__petal", f);
      var on = petals.filter(function (b) { return b.getAttribute("aria-checked") === "true"; })[0];
      var html = on ? on.innerHTML : "\u2014"; // scelte diverse tra le cose scelte
      if (head.shown !== html) head.innerHTML = head.shown = html;
      head.setAttribute("data-value", on ? on.getAttribute("data-value") : "");
      head.disabled = petals.every(function (b) { return b.disabled; });
    });
  };
  E.paintTables();
})();
