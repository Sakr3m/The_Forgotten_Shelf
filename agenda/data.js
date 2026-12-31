/* Agenda: i promemoria e le preferenze salvati nel browser, con le regole su date, ripetizioni e copie.
   Gli altri file li prendono da window.TFS_AG_DATA; i promemoria in uso stanno in TFS_AG_DATA.data. */

(function () {
  if (window.TFS_DEVICE.isMobile && !window.TFS_DEVICE.isPhone) return; // PC e versione verticale (phone.js)

  var S = window.TFS_AG_DATA = {};

  // ---------- Dati ----------
  // I promemoria stanno solo nel browser dell'utente (localStorage, chiave STORE_KEY), mai sul sito, come
  // { "v": 1, "items": [ { "id": "...", "text": "...", "date": "AAAA-MM-GG", "time": "HH:MM" oppure "", "part": "m", "p", "s" oppure "", "done": false,
  //   e se si ripete: "rep": true, "every": ogni quanti giorni (2-7, assente = tutti i giorni), "until": "AAAA-MM-GG" (ultimo giorno in cui compare) oppure null, "dd": { "AAAA-MM-GG": true } (fatto, giorno per giorno) } ] }
  // La lista è una sola: l'organizzazione (orari, obiettivi, fasi del giorno) decide solo cosa si vede di ogni promemoria.
  // (part è la fase del giorno: mattina, pomeriggio, sera)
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

  // Prima ogni organizzazione aveva la sua lista (campo "view") e lo stesso promemoria poteva avere una copia per lista, legate da "g":
  // le copie diventano un promemoria solo, che tiene orario, fase, spunte e ripetizione.
  function unify(items) {
    var by = Object.create(null), out = [];
    items.forEach(function (it) {
      if (!it) return;
      var g = it.g || it.id;
      delete it.g;
      delete it.view;
      delete it.seen;
      if (!(g in by)) { by[g] = out.push(it) - 1; return; }
      var a = out[by[g]], base = it.rep && !a.rep ? it : a, other = base === a ? it : a;
      base.time = a.time || it.time || "";
      base.part = a.part || it.part || "";
      if (base.rep) {
        base.dd = base.dd || {};
        Object.keys(other.dd || {}).forEach(function (k) { base.dd[k] = true; });
        if (other.done) base.dd[other.date] = true;
      } else base.done = !!(a.done || it.done);
      out[by[g]] = base;
    });
    return out;
  }

  function read() {
    var d = load();
    d.items = unify(d.items);
    return d;
  }

  S.data = read();

  // Un promemoria compare nel suo giorno e, se si ripete (rep), ogni "every" giorni dopo, fino all'ultimo (until) se c'è
  function itemsOf(d) {
    var k = keyOf(d);
    return S.data.items.filter(function (it) {
      if (!it) return false;
      if (it.date === k) return true;
      if (it.rep !== true || k <= it.date || (it.until && k > it.until)) return false;
      return dayDiff(d, dayOf(it.date)) % (it.every || 1) === 0;
    });
  }
  function dayOf(k) { var p = k.split("-"); return new Date(+p[0], p[1] - 1, +p[2]); }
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
    { id: "",  key: "ag.noPart" },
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
    // organizzazione mai scelta e promemoria già scritti: si parte da quella che mostra ciò che ha l'ultimo
    else if (S.data.items.length) {
      var last = S.data.items[S.data.items.length - 1];
      prefs.view = last.part ? "fasce" : last.time ? "orari" : "obiettivi";
    }
  } catch (e) { /* si parte dal bianco, con i soli obiettivi */ }

  function savePrefs() {
    try { window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) { /* resta solo per questa visita */ }
  }

  function pick(list, id) { return list.filter(function (x) { return x.id === id; })[0] || list[0]; }

  [
    ["STORE_KEY", STORE_KEY], ["PREFS_KEY", PREFS_KEY], ["pad", pad], ["keyOf", keyOf], ["startOfDay", startOfDay], ["addDays", addDays], ["dayDiff", dayDiff], ["uid", uid], ["load", read], ["unify", unify], ["save", save], ["itemsOf", itemsOf], ["dayOf", dayOf], ["doneOn", doneOn], ["repOn", repOn], ["ASPECTS", ASPECTS], ["VIEWS", VIEWS], ["PARTS", PARTS], ["prefs", prefs], ["ZOOMS", ZOOMS], ["savePrefs", savePrefs], ["pick", pick]
  ].forEach(function (e) { S[e[0]] = e[1]; });
})();
