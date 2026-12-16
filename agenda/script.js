/* Logica solo della pagina "Agenda" (controllo dispositivo e titolo della scheda sono in ../js/page.js).
   Per ora c'è solo il benvenuto: il foglio di oggi al centro e "Clicca per entrare". Il click (o Invio/Spazio) fa svanire
   "Clicca per entrare" e comparire lettore, pallini, barra e "Lavori in corso" (prima c'è solo la lingua). */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var cfg = window.TFS_CONFIG;
  var page = document.getElementById("page");

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.style.setProperty("--fade-ms", (reduceMotion ? 0 : cfg.transition.fadeMs) + "ms");

  // Il foglio di oggi: numero del giorno, giorno della settimana, mese e anno (nella lingua scelta) e quante cose ci sono da fare.
  // Le cose da fare stanno nel browser dell'utente (localStorage, chiave STORE_KEY) come
  // { "v": 1, "items": [ { "id": "...", "text": "...", "date": "AAAA-MM-GG", "done": false } ] }; qui si contano quelle di oggi non ancora fatte.
  var STORE_KEY = "tfs.agenda";
  var dayEl = document.getElementById("ag-day");
  var weekdayEl = document.getElementById("ag-weekday");
  var monthEl = document.getElementById("ag-month");
  var countEl = document.getElementById("ag-count");
  var leafEl = document.getElementById("ag-leaf");

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function todayKey(d) {
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function countToday(d) {
    try {
      var data = JSON.parse(window.localStorage.getItem(STORE_KEY) || "null");
      var key = todayKey(d);
      var items = data && Array.isArray(data.items) ? data.items : [];
      return items.filter(function (it) { return it && it.date === key && !it.done; }).length;
    } catch (e) {
      return 0; // memoria del browser non disponibile o dati illeggibili: come se non ci fosse niente
    }
  }

  // Caratteri dei giorni e dei mesi in giapponese, cinese e coreano (li scrive Intl): 年月日曜火水木金土星期一二三四五六년월일요화수목금토
  // Stanno qui perché gli strumenti che preparano i font (tools/) leggono anche i .js e li tengono nel sottoinsieme.
  function format(locale, options, d) {
    try {
      return new Intl.DateTimeFormat(locale, options).format(d);
    } catch (e) {
      return new Intl.DateTimeFormat("en-US", options).format(d);
    }
  }

  function render() {
    var d = new Date();
    var locale = document.documentElement.lang || "en-US";
    dayEl.textContent = d.getDate();
    weekdayEl.textContent = format(locale, { weekday: "long" }, d);
    monthEl.textContent = format(locale, { month: "long", year: "numeric" }, d);
    var n = countToday(d);
    if (n > 0) {
      countEl.innerHTML = window.TFS_T("ag.todayCount").replace("{n}", '<span class="ag__n">' + n + "</span>");
    } else {
      countEl.textContent = window.TFS_T("ag.todayNone");
    }
  }

  render();
  // cambio lingua (lang.js aggiorna l'attributo lang di <html>), ritorno sulla scheda e cambio di giorno a mezzanotte
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) render(); });
  window.addEventListener("storage", function (e) { if (e.key === STORE_KEY) render(); });
  (function scheduleMidnight() {
    var now = new Date();
    var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
    setTimeout(function () { render(); scheduleMidnight(); }, next - now);
  })();

  var entered = false;

  function enter() {
    if (entered) return;
    entered = true;
    // giorno dispari: il foglio scivola verso destra; giorno pari: verso sinistra
    leafEl.classList.add(new Date().getDate() % 2 === 0 ? "tear-left" : "tear-right");
    page.classList.add("is-entered");
    document.body.classList.add("is-entered");
  }

  // Vale tutta la pagina (come nella home e in Racconti brevi). Lingua, lettore, pallini e barra stanno fuori da #page.
  page.addEventListener("click", enter);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.closest && e.target.closest(".lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]")) return;
    e.preventDefault();
    enter();
  });
})();
