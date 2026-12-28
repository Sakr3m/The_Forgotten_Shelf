/* Logica solo della pagina "Agenda" (controllo dispositivo e titolo della scheda sono in ../js/page.js).
   Prima il benvenuto: il foglio di oggi al centro e "Clicca per entrare". Il click (o Invio/Spazio) fa svanire
   "Clicca per entrare" e comparire lettore, pallini e barra (prima c'è solo la lingua); il foglio si strappa e compaiono le tre ante
   (ieri, oggi, domani) con i promemoria. */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var cfg = window.TFS_CONFIG;
  var page = document.getElementById("page");

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.style.setProperty("--fade-ms", (reduceMotion ? 0 : cfg.transition.fadeMs) + "ms");

  // ---------- Dati ----------
  // I promemoria stanno solo nel browser dell'utente (localStorage, chiave STORE_KEY), mai sul sito, come
  // { "v": 1, "items": [ { "id": "...", "text": "...", "date": "AAAA-MM-GG", "time": "HH:MM" oppure "", "part": "m", "p", "s" oppure "", "done": false,
  //   "g": lo stesso promemoria portato in un'altra organizzazione (le copie vanno insieme: fatto, giorno e testo), "seen": domanda già risposta,
  //   e se si ripete: "rep": true, "every": ogni quanti giorni (2-7, assente = tutti i giorni), "until": "AAAA-MM-GG" (ultimo giorno in cui compare) oppure null, "dd": { "AAAA-MM-GG": true } (fatto, giorno per giorno) } ] }
  // (part è la fascia scelta nell'organizzazione mattina, pomeriggio, sera)
  var STORE_KEY = "tfs.agenda";
  var memory = null; // se il browser non permette di salvare, si resta in memoria finché la pagina è aperta

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function keyOf(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function dayDiff(a, b) { return Math.round((startOfDay(a) - startOfDay(b)) / 86400000); }
  function uid() { return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4); }

  function load() {
    try {
      var d = JSON.parse(window.localStorage.getItem(STORE_KEY) || "null");
      if (d && Array.isArray(d.items)) return d;
    } catch (e) { /* memoria del browser non disponibile o dati illeggibili */ }
    return memory || { v: 1, items: [] };
  }

  function save(d) {
    memory = d;
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(d)); } catch (e) { /* si resta in memoria */ }
  }

  var data = load();

  // Ogni promemoria appartiene all'organizzazione in cui e' stato scritto (view); gli altri non si toccano, ricompaiono tornando in quella.
  // Quelli salvati prima di questa regola la deducono da cosa hanno: fascia -> fasce, orario -> orari, niente -> obiettivi.
  function viewOf(it) { return it.view || (it.part ? "fasce" : it.time ? "orari" : "obiettivi"); }

  // Un promemoria compare nel suo giorno e, se si ripete (rep), ogni "every" giorni dopo, fino all'ultimo (until) se c'è
  function itemsOf(d) {
    var k = keyOf(d);
    return data.items.filter(function (it) {
      if (!it || viewOf(it) !== prefs.view) return false; // ogni organizzazione ha i suoi promemoria
      if (it.date === k) return true;
      if (it.rep !== true || k <= it.date || (it.until && k > it.until)) return false;
      return dayDiff(d, dayOf(it.date)) % (it.every || 1) === 0;
    });
  }
  function dayOf(k) { var p = k.split("-"); return new Date(+p[0], p[1] - 1, +p[2]); }
  // il promemoria e le sue copie nelle altre organizzazioni
  function family(it) {
    var g = it.g || it.id;
    return data.items.filter(function (x) { return (x.g || x.id) === g; });
  }
  // fatto o no, in quel giorno (un promemoria che si ripete si spunta giorno per giorno)
  function doneOn(it, k) { return it.rep ? !!(it.dd && it.dd[k]) : !!it.done; }
  // pallino della ripetizione acceso in quel giorno: si ripete ancora anche il giorno dopo
  function repOn(it, k) { return it.rep === true && (!it.until || k < it.until); }

  // ---------- Testi nella lingua scelta ----------
  function t(key) { return window.TFS_T(key) || ""; }

  function locale() { return document.documentElement.lang || "en-US"; }

  // Caratteri dei giorni e dei mesi in giapponese, cinese e coreano (li scrive Intl): 年月日曜火水木金土星期一二三四五六년월일요화수목금토
  // Stanno qui perché gli strumenti che preparano i font (tools/) leggono anche i .js e li tengono nel sottoinsieme.
  function format(options, d) {
    try {
      return new Intl.DateTimeFormat(locale(), options).format(d);
    } catch (e) {
      return new Intl.DateTimeFormat("en-US", options).format(d);
    }
  }

  // "oggi", "ieri", "domani", "tra 3 giorni", "3 giorni fa"... nella lingua scelta (lo scrive Intl, che conosce anche i plurali)
  function relLabel(d) {
    var n = dayDiff(d, new Date());
    try {
      return new Intl.RelativeTimeFormat(locale(), { numeric: "auto" }).format(n, "day");
    } catch (e) {
      return "";
    }
  }

  // ---------- Aspetto e organizzazione (si ricordano nel browser) ----------
  // Stile: colori e forma delle ante (mai i font). Il primo, "Default" (bianco, senza ornamenti), è quello di base.
  // theme è il colore di tutta la pagina (lettore, pallini, barra): senza data-theme vale l'oro.
  var ASPECTS = [
    { id: "base",  key: "ag.asp.base",  theme: "pure" },
    { id: "tfs",   key: "ag.asp.tfs",   theme: "" },
    { id: "niarh", key: "ag.asp.niarh", theme: "bronze" },
    { id: "storie", key: "ag.asp.stories", theme: "white" },
    { id: "parch", key: "ag.asp.parch", theme: "parchment" }
  ];
  // Organizzazione: come sono organizzati i promemoria dentro le ante
  var VIEWS = [
    { id: "obiettivi", key: "ag.view.goals" },
    { id: "orari",     key: "ag.view.hours" },
    { id: "fasce",     key: "ag.view.parts" }
  ];
  var PARTS = [
    { id: "",  key: "ag.allDay" },
    { id: "m", key: "ag.part.m" },
    { id: "p", key: "ag.part.p" },
    { id: "s", key: "ag.part.e" }
  ];

  var PREFS_KEY = "tfs.agenda.prefs";
  var prefs = { aspect: "base", view: "obiettivi", zoom: "1", flip: false, zm: false, late: "" }; // late: task saltate, "" spente, "left" o "right"
  var ZOOMS = ["1", "1.33"];
  try {
    var saved = JSON.parse(window.localStorage.getItem(PREFS_KEY) || "null");
    if (saved) {
      if (saved.aspect === "min") saved.aspect = "base"; // il vecchio "minimale" è diventato Default
      if (ASPECTS.some(function (a) { return a.id === saved.aspect; })) prefs.aspect = saved.aspect;
      if (VIEWS.some(function (v) { return v.id === saved.view; })) prefs.view = saved.view;
      if (saved.zoom === "1.25" || saved.zoom === "1.5") saved.zoom = "1.33"; // chi aveva scelto il grande di prima
      if (ZOOMS.indexOf(saved.zoom) >= 0) prefs.zoom = saved.zoom;
      prefs.flip = saved.flip === true;
      prefs.zm = saved.zm === true;
      if (saved.late === "left" || saved.late === "right") prefs.late = saved.late;
    }
    // prima visita con la scelta di prima (mai salvata) e promemoria già scritti: si resta nella loro organizzazione, così non "spariscono"
    else if (data.items.length) prefs.view = viewOf(data.items[data.items.length - 1]);
  } catch (e) { /* si parte dal bianco, con i soli obiettivi */ }

  function savePrefs() {
    try { window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) { /* resta solo per questa visita */ }
  }

  function pick(list, id) { return list.filter(function (x) { return x.id === id; })[0] || list[0]; }

  // ---------- Le tre ante ----------
  // L'anta di mezzo è sempre oggi. Quelle laterali partono da ieri e domani: le frecce le spostano di un giorno alla volta
  // verso il passato (a sinistra) o verso il futuro (a destra), e il pulsante accanto le riporta a ieri e domani.
  var stage = document.getElementById("ag-stage");
  var ARROW_RESET = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.6-5.7"/><path d="M4 4v4.5h4.5"/></svg>';

  function makeDoor(role) {
    var side = role !== "center";
    var el = document.createElement("section");
    el.className = "ag__door " + (side ? "ag__door--side ag__door--" + role : "ag__door--center");
    var header =
      '<p class="ag__lab"></p><div class="ag__hd"><p class="ag__num"></p><div class="ag__hdtxt"><p class="ag__wd"></p><p class="ag__my"></p></div></div>';
    el.innerHTML =
      '<span class="ag__gem ag__gem--tl"></span><span class="ag__gem ag__gem--tr"></span><span class="ag__gem ag__gem--bl"></span><span class="ag__gem ag__gem--br"></span>' +
      '<span class="ag__orn" aria-hidden="true"><i></i><i></i><i></i><b></b><i></i><i></i><i></i></span>' +
      (side
        ? '<div class="ag__hdrow"><div class="ag__nav"><button class="ag__arr" type="button"></button>' +
          '<button class="ag__rst" type="button">' + ARROW_RESET + '</button></div><div class="ag__hdcol">' + header + '</div></div>'
        : header) +
      '<span class="ag__sep" aria-hidden="true"></span><p class="ag__todo"></p>' +
      '<ul class="ag__list"></ul>' +
      '<form class="ag__add" autocomplete="off"><span class="ag__fw"><input class="ag__field" type="text" maxlength="140" placeholder=" "><span class="ag__ph" aria-hidden="true"><span class="ag__phi"></span></span></span>' +
      '<input class="ag__at ag__time-in is-empty" type="text" inputmode="none" maxlength="8" autocomplete="off" placeholder="--:--"><select class="ag__part"></select><button type="submit"></button></form>';
    stage.insertBefore(el, stage.firstChild);
    return el;
  }

  // l'ordine nel DOM è sinistra, oggi, destra (le inserisco davanti alla nota, quindi al contrario)
  var doors = {};
  doors.next = makeDoor("next");
  doors.center = makeDoor("center");
  doors.prev = makeDoor("prev");

  var ROLES = ["prev", "center", "next"];
  var back = 1;    // quanti giorni indietro sta l'anta di sinistra (1 = ieri)
  var ahead = 1;   // quanti giorni avanti sta l'anta di destra (1 = domani)
  var days = {};   // la data mostrata da ogni anta

  function paintCount(el, d, items) {
    var dk = keyOf(d);
    var open = items.filter(function (it) { return !doneOn(it, dk); }).length;
    var c = el.querySelector(".ag__todo");
    var isToday = dayDiff(d, new Date()) === 0;
    if (!items.length) { c.textContent = t(isToday ? "ag.todayNone" : "ag.none"); return; }
    if (!open) { c.textContent = t("ag.allDone"); return; }
    c.innerHTML = t(isToday ? "ag.todayCount" : "ag.count").replace("{n}", '<span class="ag__n">' + open + "</span>");
  }

  function byTime(a, b) { return a.time < b.time ? -1 : a.time > b.time ? 1 : 0; }

  // la fascia di un promemoria: quella scelta, oppure (se ha un orario) quella dell'ora
  function partOf(it) {
    if (it.part) return it.part;
    if (it.time) {
      var h = parseInt(it.time, 10);
      return h < 12 ? "m" : h < 18 ? "p" : "s";
    }
    return "";
  }

  function paintList(el, d, role) {
    var items = itemsOf(d);
    var ul = el.querySelector(".ag__list");
    var scroll = ul.scrollTop;
    ul.textContent = "";

    function group(label, empty) {
      var g = document.createElement("li");
      g.className = "ag__grp";
      g.textContent = label;
      ul.appendChild(g);
      if (empty) {
        var n = document.createElement("li");
        n.className = "ag__none";
        n.textContent = t("ag.nothing");
        ul.appendChild(n);
      }
    }

    var dk = keyOf(d);
    function row(it, showTime) {
      var done = doneOn(it, dk);
      var li = document.createElement("li");
      li.className = "ag__it" + (done ? " is-done" : "");
      var chk = document.createElement("button");
      chk.className = "ag__chk";
      chk.type = "button";
      chk.setAttribute("aria-label", t(done ? "ag.markTodo" : "ag.markDone"));
      chk.setAttribute("data-id", it.id);
      li.appendChild(chk);
      if (showTime && it.time) {
        var tm = document.createElement("span");
        tm.className = "ag__tm";
        tm.textContent = window.TFS_CLOCK.format(it.time);
        tm.setAttribute("data-t24", it.time);
        tm.setAttribute("data-tm", it.id); // un clic e si corregge sul posto
        tm.setAttribute("role", "button");
        tm.setAttribute("tabindex", "0");
        tm.setAttribute("aria-label", t("ag.editTime") + ": " + window.TFS_CLOCK.format(it.time));
        li.appendChild(tm);
      }
      var txt = document.createElement("span");
      txt.className = "ag__txt";
      txt.textContent = it.text;
      txt.setAttribute("data-id", it.id);
      li.appendChild(txt);
      // nella vista a fasi: il pulsante che cambia la fase
      if (prefs.view === "fasce") {
        var wh = document.createElement("button");
        wh.type = "button";
        wh.className = "ag__when";
        wh.setAttribute("data-when", it.id);
        wh.setAttribute("aria-label", t("ag.editPart"));
        wh.setAttribute("aria-expanded", "false");
        wh.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 17.5h17M7 17.5a5 5 0 0 1 10 0M12 5.5v3M5.5 9.5l2 2M18.5 9.5l-2 2"/></svg>';
        li.appendChild(wh);
      }
      // "Sposta al giorno dopo": solo per quelli non fatti e che non si ripetono
      if (!done && (!it.rep || it.until === it.date)) {
        var mv = document.createElement("button");
        mv.type = "button";
        mv.className = "ag__mv";
        mv.setAttribute("data-move", it.id);
        mv.setAttribute("aria-label", t("ag.move"));
        mv.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h11M10 7l5 5-5 5M20 5v14"/></svg>';
        li.appendChild(mv);
      }
      // frecce della ripetizione: accese = si ripete ogni giorno da questo in poi
      var on = repOn(it, dk);
      var rep = document.createElement("button");
      rep.type = "button";
      rep.className = "ag__rep" + (on ? " is-on" : "");
      rep.setAttribute("data-rep", it.id);
      rep.setAttribute("aria-pressed", on ? "true" : "false");
      rep.setAttribute("aria-label", t("ag.repeat"));
      rep.setAttribute("aria-expanded", "false");
      if (on && it.every > 1) rep.textContent = it.every;
      li.appendChild(rep);
      var del = document.createElement("button");
      del.type = "button";
      del.className = "ag__del";
      del.setAttribute("data-del", it.id);
      del.setAttribute("aria-label", t("ag.delete"));
      del.innerHTML = '<svg class="x-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18"/></svg>';
      li.appendChild(del);
      ul.appendChild(li);
    }

    if (prefs.view === "orari") {
      // con orari: prima quelli a orario (in ordine), poi quelli "durante la giornata"
      var timed = items.filter(function (it) { return it.time; }).sort(byTime);
      var plain = items.filter(function (it) { return !it.time; });
      if (timed.length) group(t("ag.timed"));
      timed.forEach(function (it) { row(it, true); });
      if (timed.length && plain.length) group(t("ag.allDay"));
      plain.forEach(function (it) { row(it, true); });
    } else if (prefs.view === "obiettivi") {
      // solo obiettivi: un elenco semplice, senza ore, nell'ordine in cui li scrivi
      items.forEach(function (it) { row(it, false); });
    } else {
      // mattina, pomeriggio, sera: senza ore. Nell'anta di oggi si vedono sempre tutte le fasce, nelle laterali solo quelle con qualcosa
      PARTS.forEach(function (pt) {
        var g = items.filter(function (it) { return partOf(it) === pt.id; }).sort(byTime);
        if (!g.length && role !== "center") return;
        if (!pt.id) { g.forEach(function (it) { row(it, false); }); return; } // senza fascia (scritti in un'altra organizzazione): in cima, senza titolo
        group(t(pt.key), !g.length);
        g.forEach(function (it) { row(it, false); });
      });
    }

    if (!items.length && role === "center" && prefs.view !== "fasce") {
      var p = document.createElement("li");
      p.className = "ag__empty";
      p.textContent = t("ag.empty");
      ul.appendChild(p);
    }
    ul.scrollTop = scroll;
    paintCount(el, d, items);
  }

  function paintDoor(role) {
    var el = doors[role], d = days[role];
    el.querySelector(".ag__lab").textContent = relLabel(d);
    el.querySelector(".ag__num").textContent = d.getDate();
    el.querySelector(".ag__wd").textContent = format({ weekday: "long" }, d);
    el.querySelector(".ag__my").textContent = format({ month: "long", year: "numeric" }, d);
    paintList(el, d, role);
  }

  function fixTexts() {
    ROLES.forEach(function (role) {
      var el = doors[role];
      var inp = el.querySelector(".ag__field");
      el.querySelector(".ag__phi").textContent = t("ag.addPlaceholder"); // la scritta vera è sovrapposta al campo: sta al centro e, se è lunga, scorre al passaggio del mouse
      inp.setAttribute("aria-label", t("ag.addPlaceholder"));
      var at = el.querySelector(".ag__at");
      at.title = t("ag.timeLabel");
      at.setAttribute("aria-label", t("ag.timeLabel"));
      var sel = el.querySelector(".ag__part");
      var cur = sel.value;
      sel.textContent = "";
      PARTS.slice(1).forEach(function (pt) { // niente "durante la giornata": qui si sceglie tra mattina, pomeriggio e sera
        var o = document.createElement("option");
        o.value = pt.id;
        o.textContent = t(pt.key);
        sel.appendChild(o);
      });
      sel.value = cur || "m"; // di base: mattina
      sel.title = t("ag.partLabel");
      sel.setAttribute("aria-label", t("ag.partLabel"));
      el.querySelector(".ag__add button").setAttribute("aria-label", t("ag.add"));
    });
    doors.prev.querySelector(".ag__arr").setAttribute("aria-label", t("ag.earlier"));
    doors.next.querySelector(".ag__arr").setAttribute("aria-label", t("ag.later"));
    var rp = doors.prev.querySelector(".ag__rst");
    var rn = doors.next.querySelector(".ag__rst");
    rp.setAttribute("aria-label", t("ag.resetPrev")); rp.title = t("ag.resetPrev");
    rn.setAttribute("aria-label", t("ag.resetNext")); rn.title = t("ag.resetNext");
  }

  // ---------- Opzioni ai lati (aspetto a sinistra, organizzazione a destra) ----------
  var aspectPals = [].slice.call(document.querySelectorAll(".ag__pal[data-aspect]"));
  var viewPals = [].slice.call(document.querySelectorAll(".ag__pal[data-view]"));
  var aspectName = document.getElementById("ag-aspect-name");
  var viewName = document.getElementById("ag-view-name");
  var zoomBox = document.getElementById("ag-zoom");
  var lookName = document.getElementById("ag-look-name");
  function zoomText(value) { return "\u00d7" + Number(value).toLocaleString(document.documentElement.lang || "en"); }

  function paintOptions() {
    var asp = pick(ASPECTS, prefs.aspect), vw = pick(VIEWS, prefs.view);
    stage.setAttribute("data-aspect", asp.id);
    stage.setAttribute("data-view", vw.id);
    if (page.classList.contains("is-zoomed")) fitZoom(); // cambiando stile le ante cambiano altezza
    if (asp.theme) document.body.setAttribute("data-theme", asp.theme);
    else document.body.removeAttribute("data-theme");
    aspectName.textContent = t(asp.key);
    viewName.textContent = t(vw.key);
    aspectPals.forEach(function (b) { b.setAttribute("aria-checked", b.getAttribute("data-aspect") === asp.id ? "true" : "false"); });
    viewPals.forEach(function (b) { b.setAttribute("aria-checked", b.getAttribute("data-view") === vw.id ? "true" : "false"); });
    // personalizzazione: grandezza del testo e lati
    stage.style.setProperty("--ag-zoom", prefs.zoom === "1.33" ? "calc(4 / 3)" : prefs.zoom); // 4/3 esatto: 20 px
    page.classList.toggle("is-flipped", prefs.flip);
    Array.prototype.forEach.call(zoomBox.querySelectorAll(".ag__size"), function (b) {
      var z = b.getAttribute("data-zoom");
      b.setAttribute("aria-label", zoomText(z));
      b.setAttribute("aria-checked", z === prefs.zoom ? "true" : "false");
    });
    var fanBtn = zoomBox.querySelector(".ag__fan");
    fanBtn.textContent = "A";
    fanBtn.setAttribute("data-zoom", prefs.zoom);
    zBtn.setAttribute("aria-pressed", prefs.zm ? "true" : "false");
    zBtn.setAttribute("aria-label", t(prefs.zm ? "ag.zoomOn" : "ag.zoomOff"));
    zName.textContent = t(prefs.zm ? "ag.zoomOn" : "ag.zoomOff");
    paintLookName();
  }
  // come in Racconti brevi: a riposo la grandezza del testo; dove andrà la colonna si legge solo sulla freccia
  var sideBtn = document.getElementById("ag-side");
  var lateBtn = document.getElementById("ag-late-btn");
  function paintLookName() {
    lookName.textContent = sideBtn.matches(":hover, :focus-visible")
      ? t(prefs.flip ? "ag.styleToLeft" : "ag.styleToRight")
      : lateBtn.matches(":hover, :focus-visible") ? t("ag.late")
      : t(prefs.zoom === "1" ? "rb.fontSmall" : "rb.fontBig");
  }
  ["pointerenter", "pointerleave", "focus", "blur"].forEach(function (type) {
    [sideBtn, lateBtn].forEach(function (b) { b.addEventListener(type, function () { window.setTimeout(paintLookName, 0); }); });
  });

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
  var NOT_EMPTY = "button, a, input, select, textarea, label, form, .ag__opts, .ag__note, .ag__ask, .ag__win, .lang, .music, .round-link, .wall, .site-footer, [role=radio], [role=slider]";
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

  aspectPals.forEach(function (b) {
    b.addEventListener("click", function () {
      prefs.aspect = b.getAttribute("data-aspect");
      savePrefs();
      paintOptions();
    });
  });

  viewPals.forEach(function (b) {
    b.addEventListener("click", function () {
      prefs.view = b.getAttribute("data-view");
      savePrefs();
      paintOptions();
      render();
      tell("ag:view");
    });
  });

  function render() {
    var today = startOfDay(new Date());
    days = { prev: addDays(today, -back), center: today, next: addDays(today, ahead) };
    fixTexts();
    paintOptions();
    ROLES.forEach(paintDoor);
    doors.prev.querySelector(".ag__rst").disabled = back === 1;
    doors.next.querySelector(".ag__rst").disabled = ahead === 1;
    ROLES.forEach(updateAdd);
    window.requestAnimationFrame(measurePh);
    tell("ag:render");
  }
  function tell(name) { window.dispatchEvent(new CustomEvent(name)); } // per carry.js

  // "Aggiungi un promemoria": se non sta nella riga resta a sinistra e scorre solo quando ci passa il mouse
  function measurePh() {
    ROLES.forEach(function (role) {
      var ph = doors[role].querySelector(".ag__ph"), inner = ph.firstChild;
      var over = inner.offsetWidth - ph.clientWidth;
      ph.classList.toggle("is-long", over > 1);
      ph.style.setProperty("--sh", over > 1 ? -Math.ceil(over) + "px" : "0px");
      ph.style.setProperty("--dur", Math.max(1, Math.ceil(over) / 40) + "s");
    });
  }
  window.addEventListener("resize", measurePh);
  stage.addEventListener("transitionend", function (e) { if (e.propertyName === "grid-template-columns") measurePh(); }); // le ante cambiano larghezza
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measurePh);

  // il + resta spento finché non c'è tutto quello che serve: il testo e, secondo l'organizzazione, l'orario o la fascia
  function updateAdd(role) {
    var el = doors[role];
    var ok = el.querySelector(".ag__field").value.trim() !== "";
    if (prefs.view === "orari" && !window.TFS_CLOCK.get(el.querySelector(".ag__at"))) ok = false;
    if (prefs.view === "fasce" && !el.querySelector(".ag__part").value) ok = false;
    el.querySelector(".ag__add button").disabled = !ok;
    return ok;
  }

  // ---------- Il foglio di oggi (benvenuto) ----------
  var dayEl = document.getElementById("ag-day");
  var weekdayEl = document.getElementById("ag-weekday");
  var monthEl = document.getElementById("ag-month");
  var countEl = document.getElementById("ag-count");
  var leafEl = document.getElementById("ag-leaf");

  function renderLeaf() {
    var d = new Date();
    dayEl.textContent = d.getDate();
    weekdayEl.textContent = format({ weekday: "long" }, d);
    monthEl.textContent = format({ month: "long", year: "numeric" }, d);
    var n = itemsOf(d).filter(function (it) { return !doneOn(it, keyOf(d)); }).length;
    if (n > 0) {
      countEl.innerHTML = t("ag.todayCount").replace("{n}", '<span class="ag__n">' + n + "</span>");
    } else {
      countEl.textContent = t("ag.todayNone");
    }
  }

  function renderAll() {
    renderLeaf();
    render();
  }

  renderAll();
  // cambio lingua (lang.js aggiorna l'attributo lang di <html>), ritorno sulla scheda e cambio di giorno a mezzanotte
  new MutationObserver(renderAll).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) return;
    data = load();
    renderAll();
  });
  // l'agenda aperta in un'altra scheda: si aggiorna anche questa
  window.addEventListener("storage", function (e) {
    if (e.key !== STORE_KEY) return;
    data = load();
    renderAll();
  });
  (function scheduleMidnight() {
    var now = new Date();
    var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
    setTimeout(function () { renderAll(); scheduleMidnight(); }, next - now);
  })();

  // ---------- Frecce e ripristino delle ante laterali ----------
  function swap(role) {
    var el = doors[role];
    el.classList.remove("is-swap");
    void el.offsetWidth; // fa ripartire la dissolvenza
    el.classList.add("is-swap");
  }

  function shift(role, n) {
    if (role === "prev") back = Math.max(1, back + n);
    else ahead = Math.max(1, ahead + n);
    render();
    swap(role);
  }

  doors.prev.querySelector(".ag__arr").addEventListener("click", function () { shift("prev", 1); });
  doors.next.querySelector(".ag__arr").addEventListener("click", function () { shift("next", 1); });
  doors.prev.querySelector(".ag__rst").addEventListener("click", function () { shift("prev", 1 - back); });
  doors.next.querySelector(".ag__rst").addEventListener("click", function () { shift("next", 1 - ahead); });

  // ---------- Modifiche ai promemoria (in tutte e tre le ante) ----------
  function find(id) { return data.items.filter(function (it) { return it.id === id; })[0]; }

  // Conferma (eliminare un promemoria, caricare un file): domanda, di che cosa si tratta, e due pulsanti
  var ask = document.getElementById("ag-ask");
  var askItem = document.getElementById("ag-ask-item");
  var askNo = document.getElementById("ag-ask-no");
  var askYes = document.getElementById("ag-ask-yes");
  var askDo = null, askFrom = null;
  function askConfirm(o, from) {
    askDo = o.yes;
    askFrom = from;
    document.getElementById("ag-ask-q").textContent = o.question;
    askItem.textContent = o.item || "";
    askItem.hidden = !o.item;
    document.getElementById("ag-ask-note").textContent = o.note || "";
    askNo.textContent = t("ag.delNo");
    askYes.textContent = o.yesText;
    ask.hidden = false;
    askNo.focus(); // il tasto sicuro è quello selezionato
  }
  function askDelete(id, from) {
    var it = find(id);
    if (!it) return;
    askConfirm({
      question: t("ag.delAsk"), item: it.text, note: it.rep ? t("ag.delRepNote") : "", yesText: t("ag.delYes"),
      yes: function () {
        data.items = data.items.filter(function (x) { return x.id !== id; });
        save(data);
        render();
      }
    }, from);
  }
  function closeAsk() {
    ask.hidden = true;
    askDo = null;
    if (askFrom && document.body.contains(askFrom)) askFrom.focus();
    askFrom = null;
  }
  askNo.addEventListener("click", closeAsk);
  askYes.addEventListener("click", function () {
    var go = askDo;
    closeAsk();
    if (go) go();
  });
  ask.addEventListener("click", function (e) { if (e.target === ask) closeAsk(); });
  document.addEventListener("keydown", function (e) { if (!ask.hidden && e.key === "Escape") closeAsk(); });

  // ---------- Modificare un promemoria: clic sul testo, si scrive sul posto ----------
  // Invio o clic altrove salvano, Esc annulla; se si svuota tutto resta il testo di prima. Non si ridisegna la lista,
  // così il clic che chiude la modifica (su una casella, una X...) arriva comunque a destinazione.
  function editText(el) {
    if (el.isContentEditable) return;
    var id = el.getAttribute("data-id"), before = el.textContent, cancelled = false;
    try { el.contentEditable = "plaintext-only"; } catch (err) { el.contentEditable = "true"; }
    el.focus();
    var range = document.createRange(), sel = window.getSelection();
    range.selectNodeContents(el);
    range.collapse(false); // il cursore parte in fondo al testo
    sel.removeAllRanges();
    sel.addRange(range);

    function keys(e) {
      e.stopPropagation(); // Esc e Invio qui valgono solo per la modifica
      if (e.isComposing) return; // Invio che conferma i caratteri in giapponese, cinese, coreano
      if (e.key !== "Enter" && e.key !== "Escape") return;
      e.preventDefault();
      cancelled = e.key === "Escape";
      el.blur();
    }
    function done() {
      el.removeEventListener("keydown", keys);
      el.removeEventListener("blur", done);
      el.removeAttribute("contenteditable");
      var it = find(id);
      var text = el.textContent.replace(/\s+/g, " ").trim();
      if (cancelled || !text || !it) { el.textContent = before; return; }
      family(it).forEach(function (x) { x.text = text; });
      save(data);
      // un promemoria ripetuto compare in più ante: il testo nuovo va in tutte
      Array.prototype.forEach.call(stage.querySelectorAll(".ag__txt"), function (other) {
        var o = find(other.getAttribute("data-id"));
        if (o && (o.g || o.id) === (it.g || it.id)) other.textContent = text;
      });
    }
    el.addEventListener("keydown", keys);
    el.addEventListener("blur", done);
  }

  // ---------- Correggere orario e fase: il promemoria va subito al suo nuovo posto ----------
  var pressing = false; // il clic che chiude la modifica deve arrivare a destinazione prima che la lista si ridisegni
  document.addEventListener("pointerdown", function () { pressing = true; }, true);
  ["pointerup", "pointercancel"].forEach(function (type) { document.addEventListener(type, function () { pressing = false; }, true); });
  function afterPress(fn) {
    if (!pressing) { fn(); return; }
    document.addEventListener("pointerup", function () { window.setTimeout(fn, 0); }, { once: true });
  }

  // ridisegna e mette in vista (con un breve lampo) il promemoria spostato
  function moved(id, role) {
    render();
    var chk = doors[role].querySelector('.ag__chk[data-id="' + id + '"]');
    if (!chk) return;
    var li = chk.parentNode, ul = li.parentNode;
    li.classList.add("is-moved");
    var a = li.getBoundingClientRect(), b = ul.getBoundingClientRect();
    if (a.top < b.top) ul.scrollTop -= b.top - a.top;
    else if (a.bottom > b.bottom) ul.scrollTop += a.bottom - b.bottom;
  }

  function editTime(el, role) {
    var id = el.getAttribute("data-tm"), it = find(id);
    if (!it) return;
    var inp = document.createElement("input");
    inp.className = "ag__tmin";
    window.TFS_CLOCK.dress(inp);
    window.TFS_CLOCK.set(inp, it.time);
    inp.setAttribute("aria-label", t("ag.editTime"));
    el.parentNode.replaceChild(inp, el);
    inp.focus();
    var cancelled = false;
    inp.addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key !== "Enter" && e.key !== "Escape") return;
      e.preventDefault();
      cancelled = e.key === "Escape";
      inp.blur();
    });
    inp.addEventListener("blur", function () {
      var value = window.TFS_CLOCK.get(inp);
      if (cancelled || !value || value === it.time) { // niente di nuovo: torna la scritta, senza ridisegnare
        if (inp.parentNode) inp.parentNode.replaceChild(el, inp);
        return;
      }
      it.time = value;
      it.part = "";
      save(data);
      afterPress(function () { moved(id, role); });
    });
  }

  function closePick() {
    Array.prototype.forEach.call(stage.querySelectorAll(".ag__pick"), function (p) { p.parentNode.removeChild(p); });
    Array.prototype.forEach.call(stage.querySelectorAll(".ag__when, .ag__rep"), function (b) { b.setAttribute("aria-expanded", "false"); });
  }
  // il riquadro delle scelte va sotto la riga del promemoria, e si mette in vista
  function openPick(btn, box) {
    btn.setAttribute("aria-expanded", "true");
    var row = btn.parentNode;
    row.parentNode.insertBefore(box, row.nextSibling);
    var a = box.getBoundingClientRect(), b = row.parentNode.getBoundingClientRect();
    if (a.bottom > b.bottom) row.parentNode.scrollTop += a.bottom - b.bottom;
  }
  // ogni quanti giorni: da 1 a 7, oppure mai (in file da 4)
  function toggleEvery(btn, k) {
    var open = btn.getAttribute("aria-expanded") === "true";
    closePick();
    var it = find(btn.getAttribute("data-rep"));
    if (open || !it) return;
    var li = document.createElement("li"), title = document.createElement("p"), cur = repOn(it, k) ? it.every || 1 : 0;
    li.className = "ag__pick ag__every";
    title.textContent = t("ag.every");
    li.appendChild(title);
    [1, 2, 3, 4, 5, 6, 7, 0].forEach(function (n) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("data-every", n);
      b.setAttribute("data-for", it.id);
      b.setAttribute("aria-pressed", cur === n ? "true" : "false");
      b.textContent = n || t("ag.never");
      li.appendChild(b);
    });
    openPick(btn, li);
  }
  function setEvery(it, n, k) {
    if (!n) { // mai più: questo è l'ultimo giorno
      if (repOn(it, k)) it.until = k;
      return;
    }
    if (it.rep && k > it.date && n !== (it.every || 1)) { // cambia il passo da qui in avanti: i giorni prima restano com'erano
      var next = JSON.parse(JSON.stringify(it));
      next.id = uid();
      delete next.g;
      next.date = k;
      it.until = keyOf(addDays(dayOf(k), -1));
      data.items.splice(data.items.indexOf(it) + 1, 0, next);
      it = next;
    } else if (!it.rep) {
      it.dd = {};
      if (it.done) it.dd[it.date] = true;
    }
    it.rep = true;
    it.until = null;
    if (n > 1) it.every = n; else delete it.every;
  }
  function togglePick(btn) {
    var open = btn.getAttribute("aria-expanded") === "true";
    closePick();
    var it = find(btn.getAttribute("data-when"));
    if (open || !it) return;
    var li = document.createElement("li");
    li.className = "ag__pick";
    PARTS.slice(1).forEach(function (pt) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("data-set", pt.id);
      b.setAttribute("data-for", it.id);
      b.setAttribute("aria-pressed", partOf(it) === pt.id ? "true" : "false");
      b.textContent = t(pt.key);
      li.appendChild(b);
    });
    openPick(btn, li);
  }
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".ag__when, .ag__rep, .ag__pick")) closePick();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closePick(); });

  ROLES.forEach(function (role) {
    var el = doors[role];
    var input = el.querySelector(".ag__field");
    var timeInput = el.querySelector(".ag__at");
    var partSel = el.querySelector(".ag__part");

    el.querySelector(".ag__list").addEventListener("click", function (e) {
      var del = e.target.closest("[data-del]");
      if (del) {
        askDelete(del.getAttribute("data-del"), del);
        return;
      }
      var k = keyOf(days[role]);
      var mv = e.target.closest("[data-move]");
      if (mv) { // al giorno dopo quello in cui sta
        var m = find(mv.getAttribute("data-move"));
        if (!m) return;
        var to = keyOf(addDays(days[role], 1));
        family(m).forEach(function (x) {
          x.date = to;
          x.done = false;
          delete x.rep;
          delete x.every;
          delete x.until;
          delete x.dd;
        });
        save(data);
        render();
        return;
      }
      var rp = e.target.closest("[data-rep]");
      if (rp) { toggleEvery(rp, k); return; }
      var ev = e.target.closest("[data-every]");
      if (ev) {
        var r = find(ev.getAttribute("data-for"));
        if (!r) return;
        e.stopPropagation();
        setEvery(r, +ev.getAttribute("data-every"), k);
        save(data);
        render();
        return;
      }
      var tm = e.target.closest("[data-tm]");
      if (tm) { editTime(tm, role); return; }
      var wh = e.target.closest("[data-when]");
      if (wh) { togglePick(wh); return; }
      var set = e.target.closest("[data-set]");
      if (set) {
        var p = find(set.getAttribute("data-for"));
        if (!p) return;
        e.stopPropagation();
        if (partOf(p) === set.getAttribute("data-set")) { closePick(); return; }
        p.part = set.getAttribute("data-set");
        save(data);
        moved(p.id, role);
        return;
      }
      var txt = e.target.closest(".ag__txt");
      if (txt) { editText(txt); return; }
      var hit = e.target.closest(".ag__chk");
      if (!hit) return;
      var it = find(hit.getAttribute("data-id"));
      if (!it) return;
      // la spunta vale per tutte le copie, anche se una sola si ripete
      var done = !doneOn(it, k);
      family(it).forEach(function (x) {
        if (x.rep) {
          x.dd = x.dd || {};
          if (done) x.dd[k] = true; else delete x.dd[k];
        } else if (x === it || x.date === k) x.done = done;
      });
      save(data);
      render();
    });

    el.querySelector(".ag__list").addEventListener("keydown", function (e) {
      var tm = e.target.closest("[data-tm]");
      if (!tm || e.key !== "Enter") return;
      e.preventDefault();
      editTime(tm, role);
    });

    timeInput.addEventListener("input", function () { timeInput.classList.toggle("is-empty", !timeInput.value); updateAdd(role); });
    timeInput.addEventListener("change", function () { updateAdd(role); });
    input.addEventListener("input", function () { updateAdd(role); });
    partSel.addEventListener("change", function () { updateAdd(role); });

    el.querySelector(".ag__add").addEventListener("submit", function (e) {
      e.preventDefault();
      var text = input.value.trim();
      if (!text || !updateAdd(role)) return;
      data.items.push({
        id: uid(),
        view: prefs.view,
        text: text,
        date: keyOf(days[role]),
        time: prefs.view === "orari" ? window.TFS_CLOCK.get(timeInput) : "",
        part: prefs.view === "fasce" ? partSel.value : "",
        done: false
      });
      input.value = "";
      timeInput.value = "";
      timeInput.classList.add("is-empty");
      save(data);
      render();
      var ul = el.querySelector(".ag__list");
      ul.scrollTop = ul.scrollHeight;
    });
  });

  // quello che serve a file.js (salva e ricarica) e a carry.js (task di altre organizzazioni e task saltate)
  window.TFS_AGENDA = {
    items: function () { return data.items; },
    confirm: askConfirm,
    replace: function (items) {
      data = { v: 1, items: items };
      save(data);
      renderAll();
    },
    prefs: prefs, savePrefs: savePrefs, paintOptions: paintOptions,
    save: function () { save(data); renderAll(); },
    viewOf: viewOf, partOf: partOf, family: family, keyOf: keyOf, dayOf: dayOf, format: format, uid: uid,
    today: function () { return doors.center; }
  };

  // ---------- Ingresso ----------
  var entered = false;

  function enter() {
    if (entered) return;
    entered = true;
    // giorno dispari: il foglio scivola verso destra; giorno pari: verso sinistra
    leafEl.classList.add(new Date().getDate() % 2 === 0 ? "tear-left" : "tear-right");
    page.classList.add("is-entered");
    document.body.classList.add("is-entered");
    // il foglio caduto resta spostato in basso: tolto, la pagina non può più scorrere sotto il bordo
    leafEl.addEventListener("animationend", function () { leafEl.hidden = true; });
    tell("ag:enter");
  }

  // Vale tutta la pagina (come nella home e in Racconti brevi). Lingua, lettore, pallini e barra stanno fuori da #page.
  page.addEventListener("click", enter);

  var IGNORE = ".lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]";

  document.addEventListener("keydown", function (e) {
    if (e.target.closest && e.target.closest(IGNORE)) return;
    if (entered) return;
    if (e.key !== "Enter") return;
    e.preventDefault();
    enter();
  });
})();
