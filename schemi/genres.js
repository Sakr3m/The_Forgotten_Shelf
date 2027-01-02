/* Il riconoscimento "intelligente": che genere di cosa è scritto in una nuvoletta (oltre duecento per ogni scopo, e in mancanza si cerca anche tra quelli degli altri) e quali
   domande farle. Le parole e le domande di ogni lingua stanno in words/<lingua>.js, scaricate solo per la lingua in uso. */

(function () {
  "use strict";
  var E = window.TFS_CM;
  if (!E) return; // sul telefono il banco non c'è

  // famiglia: [che cos'è, quale gruppo di domande, in quali scopi (d quotidiano, w lavoro, s studio, n libro/manga/gioco)]
  var FAMILIES = {
    kin: ["person", "person", "dn"], jobs: ["person", "person", "dwn"], office: ["person", "person", "w"],
    fantasy: ["character", "character", "ns"], creature: ["character", "creature", "nd"], weapon: ["object", "object", "n"],
    relic: ["object", "object", "nd"], realm: ["place", "place", "ns"], modern: ["place", "place", "dwn"], room: ["place", "place", "dwn"],
    home: ["thing", "thing", "d"], food: ["thing", "food", "d"], chore: ["task", "task", "d"], occasion: ["event", "event", "d"],
    admin: ["thing", "money", "d"], wellbeing: ["task", "activity", "d"], otask: ["task", "task", "w"], docs: ["idea", "project", "w"],
    tools: ["resource", "resource", "w"], metric: ["goal", "goal", "w"], area: ["idea", "topic", "w"], crisis: ["deadline", "event", "w"],
    science: ["term", "concept", "s"], humanity: ["term", "concept", "s"], history: ["event", "history", "s"], geo: ["place", "place", "s"],
    school: ["task", "task", "s"], scholar: ["person", "person", "s"], bio: ["term", "concept", "s"], tech: ["term", "concept", "s"],
    plot: ["event", "plot", "n"], theme: ["idea", "theme", "n"], element: ["idea", "element", "n"]
  };
  E.FAMILIES = FAMILIES;
  // il gruppo di domande quando il genere non si riconosce
  var BANK_OF = {
    theme: "topic", idea: "topic", term: "concept", person: "person", character: "character", place: "place", thing: "thing",
    object: "object", resource: "resource", task: "task", event: "event", deadline: "event", goal: "goal", truth: "plot", quest: "element"
  };
  function group() { var u = E.use(); return u === "work" ? "w" : u === "study" ? "s" : u === "daily" ? "d" : "n"; }

  // ---------- le parole ----------
  var script = document.currentScript.getAttribute("src"), raw = {}, cache = {};
  var VARIANTS = { "en-GB": "en-US", "es-419": "es" };
  function lines(text) {
    var out = {};
    (text || "").split("\n").forEach(function (l) {
      var i = l.indexOf(":");
      if (i > 0) out[l.slice(0, i).trim()] = l.slice(i + 1).trim();
    });
    return out;
  }
  window.TFS_CM_WORDS = function (code, data) {
    raw[code] = { g: lines(data.g), q: lines(data.q), ui: lines(data.ui), x: data.x || {} };
  };
  function lang() { var c = document.documentElement.lang || "en-US"; return c === "en" ? "en-US" : c; }
  function load(code) {
    if (!code || raw[code] !== undefined) return;
    raw[code] = null;
    var s = document.createElement("script");
    s.src = script.replace("genres.js", "words/" + code + ".js");
    s.onload = function () { cache = {}; load(VARIANTS[code]); if (E.refresh && E.loaded) { E.refresh(); E.redraw(); } };
    s.onerror = function () { delete raw[code]; s.remove(); };
    document.head.appendChild(s);
  }
  function need() { var c = lang(); load(c); load(VARIANTS[c]); return c; }
  document.addEventListener("tfs:lang", function () { window.setTimeout(need, 0); });
  need();

  // minuscole e senza accenti, così "citta" vale "città"
  function norm(s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  var CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u1100-\u11ff]/;

  // la lingua in uso, già pronta per cercare: parole, domande e scritte (le varianti aggiungono le loro parole)
  function data() {
    var code = need();
    if (cache[code]) return cache[code];
    var own = raw[code], base = VARIANTS[code] ? raw[VARIANTS[code]] : own;
    if (!base) return null;
    var out = { code: code, words: [], names: {}, q: {}, ui: {} };
    Object.keys(base.q).forEach(function (k) { out.q[k] = base.q[k].split("~"); });
    if (own && own !== base) Object.keys(own.q).forEach(function (k) { out.q[k] = own.q[k].split("~"); }); // le frasi proprie della variante
    Object.assign(out.ui, base.ui, own && own.ui);
    Object.keys(FAMILIES).forEach(function (fam) {
      (base.g[fam] || "").split(";").forEach(function (entry, i) {
        var keys = entry.split("|"), id = fam + "." + i, extra = own && own !== base && own.x[id];
        if (extra) keys = extra.split("|").concat(keys);
        out.names[id] = keys[0];
        keys.forEach(function (k) { k = norm(k.trim()); if (k) out.words.push({ k: k, id: id, fam: fam }); });
      });
    });
    return (cache[code] = out);
  }

  /* Quale genere c'è nel testo. Vince la parola più importante: nelle lingue che la mettono prima (italiano, francese...) la
     prima, in inglese, tedesco e turco l'ultima ("tower key"), ma prima di "of"; a parità la corrispondenza più lunga. */
  var found = {};
  E.genre = function (n) {
    var d = data();
    if (!d || !n.text) return null;
    var g = group(), key = d.code + g + n.text;
    if (found[key] !== undefined) return found[key];
    var short = d.code.slice(0, 2), last = short === "en" || short === "de" || short === "tr";
    var text = norm(n.text), best = null, top = -1;
    if (short === "en" && text.indexOf(" of ") > 0) text = text.slice(0, text.indexOf(" of "));
    var words = text.split(/[^0-9a-z\u00df-\u024f\u0400-\u04ff]+/).filter(Boolean), joined = " " + words.join(" ") + " ";
    var slack = short === "tr" ? 5 : short === "pl" || short === "ru" ? 3 : 2;
    d.words.forEach(function (w) {
      var at = -1, sure = 0;
      if (CJK.test(w.k)) { at = text.lastIndexOf(w.k); if (at >= 0) sure = 2; }
      else if (w.k.indexOf(" ") > 0) { var p = joined.indexOf(" " + w.k + " "); if (p >= 0) { at = joined.slice(0, p).split(" ").length - 1; sure = 3; } }
      else for (var i = 0; i < words.length; i++) {
        var t = words[i], how = 0;
        if (t === w.k) how = 2;
        else if (w.k.length >= 4 && t.indexOf(w.k.length >= 5 ? w.k.slice(0, -1) : w.k) === 0 && t.length - w.k.length <= slack && t.length >= w.k.length - 1) how = 1;
        else if (short === "de" && w.k.length >= 4 && t.length > w.k.length && t.slice(-w.k.length) === w.k) how = 1;
        if (how > sure || (how && how === sure && last)) { sure = how; at = i; }
        if (how === 2 && !last) break;
      }
      if (at < 0) return;
      var place = CJK.test(w.k) ? at + w.k.length : last ? at : 100 - at;
      // si cercano tutti i generi; a parità di posto vince quello dello scopo scelto
      var score = place * 10000 + sure * 1000 + (FAMILIES[w.fam][2].indexOf(g) < 0 ? 0 : 500) + w.k.length;
      if (score > top) { top = score; best = { id: w.id, fam: w.fam, type: FAMILIES[w.fam][0], bank: FAMILIES[w.fam][1], name: d.names[w.id] }; }
    });
    if (best) best.name = best.name.charAt(0).toUpperCase() + best.name.slice(1);
    return (found[key] = best);
  };

  // ---------- le domande in più ----------
  // sempre nello stesso ordine a caso per la stessa nuvoletta, così tornando indietro si ritrovano
  function shuffle(list, seed) {
    var s = (seed * 2654435761) >>> 0;
    for (var i = list.length - 1; i > 0; i--) {
      s = (s * 1664525 + 1013904223) >>> 0;
      var j = (s >>> 8) % (i + 1), t = list[i];
      list[i] = list[j];
      list[j] = t;
    }
    return list;
  }
  E.extraQuestions = function (n, type) {
    var d = data();
    if (!d) return [];
    var genre = E.genre(n), bank = genre && (genre.type === type || type === "theme" || !n.type) ? genre.bank : BANK_OF[type];
    var out = [];
    [bank, "in" + group()].forEach(function (b) {
      (d.q[b] || []).forEach(function (text, i) { out.push("x:" + b + ":" + i); });
    });
    return shuffle(out, n.id);
  };
  E.extraName = function (q) {
    var d = data(), p = q.split(":");
    return (d && d.q[p[1]] && d.q[p[1]][+p[2]]) || "";
  };
  E.word = function (k) { var d = data(); return (d && d.ui[k]) || ""; };
})();
