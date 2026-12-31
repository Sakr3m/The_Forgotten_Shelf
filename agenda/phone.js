/* Agenda in verticale (telefono e tablet; la parte comune è ../js/phone.js). Promemoria, salvataggio, finestre e orologio
   sono gli stessi del PC (script.js e compagni): qui si spostano soltanto i loro pezzi. C'è un'anta sola, quella di mezzo,
   che scorre i giorni con le frecce sotto o strisciando il dito; il pallino accanto apre le impostazioni.
   Non ci sono Modalità zoom né scambio dei lati. */

(function () {
  "use strict";

  var ui = window.TFS_PHONE_UI({ welcome: "ag-welcome", hint: ".ag__hint-box", title: "menu.agenda", store: "tfs.ag" });
  if (!ui) return;

  var A = window.TFS_AGENDA;
  var page = document.getElementById("page");
  var stage = document.getElementById("ag-stage");
  ui.root.querySelector(".ph-intro").addEventListener("click", A.enter);

  // le due colonne di opzioni, una sotto l'altra, in un riquadro al posto dell'anta
  var sheet = ui.el("div", { id: "ag-sheet" }, page);
  sheet.appendChild(page.querySelector(".ag__opts--left"));
  sheet.appendChild(page.querySelector(".ag__opts--right"));
  // della Modalità zoom via titolo, pallino, nome e filetto sotto
  var z = document.getElementById("ag-z").parentNode, name = document.getElementById("ag-z-name");
  [z.previousElementSibling, z, name, name.nextElementSibling].forEach(function (n) { n.classList.add("ag__nophone"); });

  // sotto l'anta: giorno prima, "Oggi", giorno dopo e le impostazioni
  var bar = ui.el("div", { id: "ag-bar" }, page);
  function round(id, key, path) {
    var b = ui.el("button", { type: "button", "class": "ag__pal", id: id }, bar);
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>';
    return ui.named(b, key);
  }
  var prev = round("ag-day-prev", "ag.earlier", "M15 5l-7 7 7 7");
  var today = ui.el("button", { type: "button", id: "ag-day-today" }, bar);
  var next = round("ag-day-next", "ag.later", "M9 5l7 7-7 7");
  var cog = round("ag-cog", "rb.look", "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4");
  cog.setAttribute("aria-expanded", "false");

  function show(open) {
    page.classList.toggle("is-sheet", open);
    cog.setAttribute("aria-expanded", String(open));
  }
  function go(n) {
    window.TFS_CLOCK.close();
    show(false);
    A.go(n);
  }
  prev.addEventListener("click", function () { go(-1); });
  next.addEventListener("click", function () { go(1); });
  today.addEventListener("click", function () { go(0); });
  cog.addEventListener("click", function () { show(!page.classList.contains("is-sheet")); });

  // "Oggi" nella lingua scelta (lo scrive Intl, come l'etichetta dell'anta); spento se si è già lì
  function paintToday() {
    var lang = document.documentElement.lang || "en-US", word = "";
    try { word = new Intl.RelativeTimeFormat(lang, { numeric: "auto" }).format(0, "day"); } catch (e) { /* resta vuoto */ }
    today.textContent = word.charAt(0).toLocaleUpperCase(lang) + word.slice(1);
    today.disabled = !A.offset();
  }
  window.addEventListener("ag:render", paintToday);
  paintToday();

  // strisciando sull'anta: verso sinistra il giorno dopo, verso destra quello prima
  var x0 = null, y0 = 0;
  stage.addEventListener("touchstart", function (e) {
    x0 = e.touches.length === 1 && !e.target.closest("input, [contenteditable]") ? e.touches[0].clientX : null;
    y0 = e.touches[0].clientY;
  }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 70 && Math.abs(dy) < 50) go(dx < 0 ? 1 : -1);
  }, { passive: true });

  // con la tastiera aperta l'anta prende tutto lo spazio che resta sopra di lei
  var view = window.visualViewport;
  function typing() {
    var f = document.activeElement;
    var on = !!f && stage.contains(f) && (f.matches("input, [contenteditable]"));
    var covered = on && view ? Math.max(0, Math.round(window.innerHeight - view.height)) : 0;
    page.style.setProperty("--kb", covered + "px");
    page.classList.toggle("is-typing", covered > 100);
  }
  if (view) view.addEventListener("resize", typing);
  stage.addEventListener("focusin", typing);
  stage.addEventListener("focusout", function () { window.setTimeout(typing, 0); });
})();
