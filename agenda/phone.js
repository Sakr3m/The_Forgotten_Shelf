/* Agenda in verticale (telefono e tablet; la parte comune è ../js/phone.js). Promemoria, salvataggio, finestre e orologio
   sono gli stessi del PC (script.js e compagni): qui si spostano soltanto i loro pezzi. C'è un'anta sola, quella di mezzo,
   che scorre i giorni con le frecce ai lati del giorno o strisciando il dito; il pallino in alto a sinistra apre le impostazioni (di
   fronte ci sono le task saltate, carry.js). Su un altro giorno l'etichetta in alto diventa il tasto che riporta a oggi.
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

  // dentro l'anta: giorno prima e dopo ai lati del giorno, le impostazioni nell'angolo in alto a sinistra
  var door = stage.querySelector(".ag__door--center");
  function round(box, id, key, path) {
    var b = ui.el("button", { type: "button", "class": "ag__pal", id: id }, box);
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>';
    return ui.named(b, key);
  }
  var head = door.querySelector(".ag__hd");
  var prev = round(head, "ag-day-prev", "ag.earlier", "M15 5l-7 7 7 7");
  var next = round(head, "ag-day-next", "ag.later", "M9 5l7 7-7 7");
  var cog = round(door, "ag-cog", "rb.look", "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4");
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
  cog.addEventListener("click", function () { show(!page.classList.contains("is-sheet")); });

  // "Ieri", "Domani"...: toccandola si torna a oggi
  var lab = door.querySelector(".ag__lab");
  function paintBack() {
    var away = A.offset() !== 0, lang = document.documentElement.lang || "en-US", word = "";
    lab.classList.toggle("is-back", away);
    if (!away) { ["role", "tabindex", "aria-label"].forEach(function (n) { lab.removeAttribute(n); }); return; }
    try { word = new Intl.RelativeTimeFormat(lang, { numeric: "auto" }).format(0, "day"); } catch (e) { /* resta l'etichetta */ }
    lab.setAttribute("role", "button");
    lab.setAttribute("tabindex", "0");
    if (word) lab.setAttribute("aria-label", word);
  }
  lab.addEventListener("click", function () { if (A.offset()) go(0); });
  window.addEventListener("ag:render", paintBack);
  paintBack();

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
