/* Agenda: i promemoria e le preferenze salvati nel browser, con le regole su date, ripetizioni e copie.
   Gli altri file li prendono da window.TFS_AG_DATA; i promemoria in uso stanno in TFS_AG_DATA.data. */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var S = window.TFS_AG_DATA = {};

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
    var failed = false;
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(d)); } catch (e) { failed = true; /* si resta in memoria */ }
    window.TFS_SAVE_WARN(failed);
  }

  S.data = load();

  // Ogni promemoria appartiene all'organizzazione in cui e' stato scritto (view); gli altri non si toccano, ricompaiono tornando in quella.
  // Quelli salvati prima di questa regola la deducono da cosa hanno: fascia -> fasce, orario -> orari, niente -> obiettivi.
  function viewOf(it) { return it.view || (it.part ? "fasce" : it.time ? "orari" : "obiettivi"); }

  // Un promemoria compare nel suo giorno e, se si ripete (rep), ogni "every" giorni dopo, fino all'ultimo (until) se c'è
  function itemsOf(d) {
    var k = keyOf(d);
    return S.data.items.filter(function (it) {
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
    return S.data.items.filter(function (x) { return (x.g || x.id) === g; });
  }
  // fatto o no, in quel giorno (un promemoria che si ripete si spunta giorno per giorno)
  function doneOn(it, k) { return it.rep ? !!(it.dd && it.dd[k]) : !!it.done; }
  // pallino della ripetizione acceso in quel giorno: si ripete ancora anche il giorno dopo
  function repOn(it, k) { return it.rep === true && (!it.until || k < it.until); }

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
    else if (S.data.items.length) prefs.view = viewOf(S.data.items[S.data.items.length - 1]);
  } catch (e) { /* si parte dal bianco, con i soli obiettivi */ }

  function savePrefs() {
    try { window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) { /* resta solo per questa visita */ }
  }

  function pick(list, id) { return list.filter(function (x) { return x.id === id; })[0] || list[0]; }

  [
    ["STORE_KEY", STORE_KEY], ["PREFS_KEY", PREFS_KEY], ["pad", pad], ["keyOf", keyOf], ["startOfDay", startOfDay], ["addDays", addDays], ["dayDiff", dayDiff], ["uid", uid], ["load", load], ["save", save], ["viewOf", viewOf], ["itemsOf", itemsOf], ["dayOf", dayOf], ["family", family], ["doneOn", doneOn], ["repOn", repOn], ["ASPECTS", ASPECTS], ["VIEWS", VIEWS], ["PARTS", PARTS], ["prefs", prefs], ["ZOOMS", ZOOMS], ["savePrefs", savePrefs], ["pick", pick]
  ].forEach(function (e) { S[e[0]] = e[1]; });
})();
