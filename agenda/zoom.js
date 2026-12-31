/* Agenda: modalità zoom, frasi sotto le ante, grandezza del testo e scambio dei lati.
   La avvia script.js, prima di disegnare le ante, passando quello che serve (A). Restituisce ciò che usa il disegno delle opzioni. */

window.TFS_AG_ZOOM = function (A) {
  var S = window.TFS_AG_DATA;
  var prefs = S.prefs,
    savePrefs = S.savePrefs,
    page = A.page,
    stage = A.stage,
    reduceMotion = A.reduceMotion,
    t = A.t,
    paintOptions = A.paintOptions,
    zoomBox = A.zoomBox;

  // ---------- Modalità zoom ----------
  // La Z (accesa o spenta) si ricorda per utente, ma l'agenda parte sempre piccola, anche con la Z accesa: la Z è solo l'interruttore che
  // abilita il clic sugli spazi vuoti per ingrandirla. Accendendo la Z l'agenda si ingrandisce subito davanti a tutto (a 25 px dai bordi), col resto sfocato dietro.
  // Un clic fuori dalle ante la riporta a grandezza naturale (per usare i pulsanti) e resta così finché l'utente non clicca su uno spazio nero
  // fuori dall'agenda (e fuori da pulsanti, scritte, lettore). Nessun timer.
  var zBtn = document.getElementById("ag-z");
  var zName = document.getElementById("ag-z-name");
  var veil = document.getElementById("ag-veil");
  // ingrandita, l'anta di mezzo sta a 25 px esatti dal bordo di sopra e da quello di sotto (misure senza trasformazioni: offset*)
  function fitZoom() {
    var door = null;
    Array.prototype.forEach.call(stage.querySelectorAll(".ag__door"), function (d) {
      if (!door || d.offsetHeight > door.offsetHeight) door = d;
    });
    if (!door || !door.offsetHeight) return;
    var s = (document.body.offsetHeight - 50) / door.offsetHeight; // alta quanto il sito, non quanto la finestra
    var off = door.offsetTop + door.offsetHeight / 2 - stage.offsetHeight / 2; // anta rispetto al centro del palco
    stage.style.setProperty("--ag-s", s);
    stage.style.setProperty("--ag-dy", (window.innerHeight / 2 - (document.body.offsetTop + stage.offsetTop + stage.offsetHeight / 2) - off * s) + "px");
  }
  window.addEventListener("resize", fitZoom);
  function setZoomed(on) {
    if (window.TFS_DEVICE.isPhone) return; // in verticale l'agenda è già a tutto schermo
    if (on) fitZoom();
    page.classList.toggle("is-zoomed", on);
    stage.setAttribute("data-zoomed", on ? "1" : "0");
  }
  function relaxZoom() { // grandezza naturale (anche se la Z risultasse spenta: l'agenda non deve mai restare ingrandita da sola)
    if (!page.classList.contains("is-zoomed")) return;
    setZoomed(false);
  }
  zBtn.addEventListener("click", function (e) {
    if (e.detail) zBtn.blur(); // dopo il clic non resta selezionato, altrimenti Invio lo ripreme
    prefs.zm = !prefs.zm;
    savePrefs();
    paintOptions();
    setZoomed(prefs.zm && page.classList.contains("is-entered"));
  });
  veil.addEventListener("click", relaxZoom);

  // Sotto le ante due frasi a turno, 5 secondi l'una (la dissolvenza è in style.css): prima quella sul dispositivo, poi condivisione e sostegno
  var NOTES = ["ag.note", "ag.noteUse"], noteAt = 0, noteTx = document.getElementById("ag-note-tx");
  function caption() {
    noteTx.style.width = "";
    noteTx.textContent = t(NOTES[noteAt]);
  }
  // al cambio di frase il riquadro si allarga o si restringe piano, così rombi e righe non saltano
  function nextNote() {
    var from = window.getComputedStyle(noteTx).width;
    noteAt = (noteAt + 1) % NOTES.length;
    caption();
    var to = window.getComputedStyle(noteTx).width;
    if (from === "auto" || from === to) return;
    noteTx.style.transition = "none";
    noteTx.style.width = from;
    void noteTx.offsetWidth; // fissa il punto di partenza
    noteTx.style.transition = "";
    noteTx.style.width = to;
  }
  noteTx.addEventListener("transitionend", function () { noteTx.style.width = ""; });
  noteTx.addEventListener("animationiteration", nextNote);
  noteTx.addEventListener("animationstart", function () { noteAt = 0; caption(); });
  document.addEventListener("tfs:lang", caption);
  caption();

  // Ctrl da solo (su Mac anche Cmd), con la Modalità zoom accesa: ingrandisce o rimpicciolisce l'agenda. Vale al rilascio,
  // così non scatta con le combinazioni (Ctrl+C, Ctrl+rotella, AltGr...)
  var ctrlAlone = false;
  function isCtrl(e) { return e.key === "Control" || (e.key === "Meta" && /Mac/.test(navigator.platform)); }
  document.addEventListener("keydown", function (e) {
    if (!isCtrl(e)) ctrlAlone = false;
    else if (!e.repeat) ctrlAlone = true;
  }, true);
  ["pointerdown", "wheel"].forEach(function (type) {
    document.addEventListener(type, function () { ctrlAlone = false; }, { capture: true, passive: true });
  });
  window.addEventListener("blur", function () { ctrlAlone = false; });
  document.addEventListener("keyup", function (e) {
    if (!isCtrl(e) || !ctrlAlone) return;
    ctrlAlone = false;
    if (!prefs.zm || !page.classList.contains("is-entered")) return;
    if (!document.getElementById("ag-ask").hidden || document.querySelector(".ag__win:not([hidden])")) return;
    setZoomed(!page.classList.contains("is-zoomed"));
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && document.getElementById("ag-ask").hidden && !document.querySelector(".ag__win:not([hidden])")) relaxZoom();
  });

  // L'agenda = il rettangolo che racchiude le tre ante (con l'ingrandimento già applicato, perché getBoundingClientRect lo include)
  function inAgenda(x, y) {
    var l = 1e9, tp = 1e9, r = -1e9, bt = -1e9;
    Array.prototype.forEach.call(stage.querySelectorAll(".ag__door"), function (d) {
      var q = d.getBoundingClientRect();
      if (q.width === 0 || q.height === 0) return;
      l = Math.min(l, q.left); tp = Math.min(tp, q.top); r = Math.max(r, q.right); bt = Math.max(bt, q.bottom);
    });
    return x >= l && x <= r && y >= tp && y <= bt;
  }
  // Fuori dall'agenda, "non vuoto" = pulsanti, link, campi e tutta l'area delle colonne delle opzioni (con le loro scritte), lingua, lettore, barra dei desideri,
  // piè di pagina, nota sotto le ante e conferma di eliminazione. Tutto il nero che resta è vuoto.
  var NOT_EMPTY = "button, a, input, select, textarea, label, form, .ag__opts, .ag__note, .ag__ask, .ag__win, .save-warn, .lang, .music, .round-link, .wall, .site-footer, [role=radio], [role=slider]";
  // In fase di cattura (prima di tutti gli altri gestori), così un clic non fa due cose
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest(".tl, .st, .ks")) return; // finestre Timeline, Steam e scorciatoie
    var zoomed = page.classList.contains("is-zoomed");
    if (!prefs.zm) { // Z spenta: niente ingrandimento, mai
      if (zoomed) setZoomed(false);
      return;
    }
    if (!e.detail) return; // Invio e spazio generano un clic "da tastiera": non vale per lo zoom
    if (!page.classList.contains("is-entered")) return;
    if (!document.getElementById("ag-ask").hidden || document.querySelector(".ag__win:not([hidden])")) return;
    if (e.target.closest && e.target.closest(".ag__win, .ag__clock")) return; // la finestra si è appena chiusa con questo clic
    if (zoomed) { // ingrandita: tutto ciò che sta fuori dalle ante la riporta piccola (i pulsanti sotto sono comunque coperti dal velo)
      if (!inAgenda(e.clientX, e.clientY)) relaxZoom();
      return;
    }
    // piccola: si guarda solo fuori dall'agenda, e solo dove c'è nero
    if (inAgenda(e.clientX, e.clientY)) return;
    if (e.target.closest && e.target.closest(NOT_EMPTY)) return;
    setZoomed(true);
  }, true);

  zoomBox.addEventListener("click", function (e) {
    var b = e.target.closest(".ag__size");
    if (!b) return;
    prefs.zoom = b.getAttribute("data-zoom");
    savePrefs();
    paintOptions();
  });
  // Come in Racconti brevi: le colonne non attraversano il centro. Svaniscono dove sono (mezzo secondo) e ricompaiono dall'altra parte (mezzo secondo)
  var swapping = false;
  document.getElementById("ag-side").addEventListener("click", function () {
    if (swapping) return;
    var parts = Array.prototype.slice.call(document.querySelectorAll(".ag__opts"));
    function flip() {
      prefs.flip = !prefs.flip;
      savePrefs();
      paintOptions();
    }
    if (reduceMotion || !parts[0].animate) { flip(); return; }
    swapping = true;
    var out = parts.map(function (el) { return el.animate({ opacity: 0 }, { duration: 500, fill: "forwards" }); });
    out[0].onfinish = function () {
      flip();
      parts.forEach(function (el, i) {
        out[i].cancel();
        var back = el.animate([{ opacity: 0 }, { opacity: getComputedStyle(el).opacity }], { duration: 500 });
        if (!i) back.onfinish = function () { swapping = false; };
      });
    };
  });

  return { fitZoom: fitZoom, zBtn: zBtn, zName: zName };
};
