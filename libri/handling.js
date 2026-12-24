/* Modalità lettura: con Alt + trascinamento il libro si sposta di lato, entro i margini che avrebbe da aperto.
   La posizione resta salvata; il pallino accanto a quello della Modalità lettura la riporta al centro.
   Con Alt premuto il clic non volta pagina. */
(function () {
  var book = document.getElementById("bk-book");
  var reset = document.getElementById("bk-recentre");
  var KEY = "tfs.bk.shift";
  var EDGE = 25;
  var want = 0;        // dove lo si è messo, in px di progetto (schermo di 1920); resta anche fuori dalla lettura
  var dx = 0;          // dove sta adesso, in px dello schermo
  var drag = null;     // { from, start }: spostamento in corso
  var swallow = false; // il clic che segue non deve fare altro
  var usedAlt = false;

  try { want = Number(window.localStorage.getItem(KEY)) || 0; } catch (e) { /* resta al centro */ }

  function zoomed() { return book.classList.contains("is-zoom"); }
  function unit() { return window.innerWidth / 1920; }

  // quanto ci si può allontanare dal centro. Vale la misura da aperto anche a libro chiuso: aprendosi, il piatto di
  // sinistra prende posto da quella parte e il libro non deve uscire dallo schermo
  function most() {
    var page = book.offsetWidth * (parseFloat(book.style.getPropertyValue("--bk-z")) || 1);
    return Math.max(0, document.documentElement.clientWidth / 2 - EDGE - page);
  }
  function place() {
    var limit = zoomed() ? most() : 0;
    dx = Math.max(-limit, Math.min(limit, want * unit()));
    var value = dx + "px";
    if (book.style.getPropertyValue("--bk-dx") !== value) book.style.setProperty("--bk-dx", value);
  }
  function keep() {
    try { window.localStorage.setItem(KEY, String(Math.round(want))); } catch (e) { /* ignora */ }
    reset.setAttribute("aria-disabled", String(!Math.round(want)));
  }
  reset.addEventListener("click", function () {
    want = 0;
    keep();
    place();
  });
  // si apre il libro, si entra o si esce dalla lettura
  new MutationObserver(place).observe(book, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", function () { window.setTimeout(place, 0); });
  keep();

  function keys(e) {
    var move = e.altKey && !e.ctrlKey && !e.metaKey;
    // il pulsante di pagina appena premuto, con Alt, si incornicerebbe: sembra la pagina intera evidenziata
    if (zoomed() && move && book.contains(document.activeElement)) document.activeElement.blur();
    book.classList.toggle("is-grab", zoomed() && move && !drag);
  }
  document.addEventListener("keydown", keys);
  document.addEventListener("keyup", function (e) {
    keys(e);
    // dopo uno spostamento, lasciare Alt non deve aprire il menu del browser
    if (e.key === "Alt" && usedAlt) { e.preventDefault(); usedAlt = false; }
  });
  window.addEventListener("blur", function () { book.classList.remove("is-grab"); });

  book.addEventListener("pointerdown", function (e) {
    swallow = false;
    if (!zoomed() || e.button !== 0 || !e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    swallow = true;
    usedAlt = true;
    drag = { from: e.clientX, start: dx };
    book.classList.remove("is-grab");
    book.classList.add("is-dragging");
  });
  window.addEventListener("pointermove", function (e) {
    if (!drag) return;
    var limit = most();
    want = Math.max(-limit, Math.min(limit, drag.start + e.clientX - drag.from)) / unit();
    place();
  });
  function release(e) {
    if (drag) keep();
    drag = null;
    book.classList.remove("is-dragging");
    keys(e);
  }
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  // prima di tutti gli altri: il clic di chi sposta non volta pagina e non esce dalla lettura
  window.addEventListener("click", function (e) {
    if (!swallow) return;
    swallow = false;
    e.stopPropagation();
    e.preventDefault();
  }, true);
})();
