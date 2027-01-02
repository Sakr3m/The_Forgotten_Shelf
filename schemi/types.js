/* Le schede delle nuvolette: scopi, tipi di cose e domande, riconoscimento del tipo, risposte che diventano collegamenti e cose
   rimaste da completare. Tutte le scritte (comprese le parole chiave per riconoscere i tipi) stanno nelle lingue.
   La parte che si vede è in guide.js (domande) e todo.js (da completare). */

(function () {
  "use strict";
  var E = window.TFS_CM;
  if (!E) return; // sul telefono il banco non c'è

  // scopo → tipo → domande, dalla più importante in giù
  var STORY = {
    theme: ["parts", "gist", "mood"],
    idea: ["what", "use", "link"],
    character: ["role", "purpose", "want", "fear", "rel", "enter", "fate"],
    place: ["where", "inside", "mood", "when"],
    event: ["who", "where", "cause", "effect", "when"],
    object: ["use", "opens", "where", "owner", "when"],
    truth: ["explains", "reveal", "finder", "clue", "effect"]
  };
  var GAME = {};
  Object.keys(STORY).forEach(function (k) { GAME[k] = STORY[k]; });
  GAME.quest = ["giver", "aim", "where", "needs", "reward", "risk"];
  var USES = {
    daily: {
      theme: ["parts", "aim", "when"],
      idea: ["what", "use", "when", "link"],
      task: ["who", "when", "where", "needs", "risk"],
      person: ["about", "does", "where", "link"],
      place: ["where", "inside", "use", "when"],
      thing: ["use", "where", "owner", "when"]
    },
    work: {
      theme: ["parts", "aim", "due", "who"],
      idea: ["what", "use", "risk", "link"],
      task: ["who", "due", "dep", "needs", "risk"],
      person: ["job", "does", "with", "free", "link"],
      resource: ["use", "manager", "cost", "when"],
      deadline: ["due", "deliver", "who", "risk"],
      goal: ["measure", "due", "who", "needs", "risk"]
    },
    study: {
      theme: ["parts", "gist", "due"],
      idea: ["def", "parent", "cause", "effect", "example", "link"],
      term: ["def", "example", "link"],
      person: ["about", "does", "when", "link"],
      event: ["when", "who", "where", "cause", "effect"],
      place: ["where", "what", "link"],
      deadline: ["due", "needs", "where"]
    },
    book: STORY,
    manga: STORY,
    game: GAME
  };
  // le domande che contano davvero: solo queste finiscono tra le cose da completare
  var CORE = {
    theme: ["parts"], task: ["who"], person: [], thing: ["where"], resource: ["manager"], deadline: ["due"], goal: ["measure"],
    character: ["role", "purpose"], object: ["use"], event: [], truth: ["reveal"], quest: ["giver", "aim"], term: ["def"], place: [], idea: []
  };
  // domande con risposte fisse
  var CHOICES = { role: ["hero", "side", "helper", "villain"], fate: ["yes", "no"] };
  // domande le cui risposte sono altre nuvolette: rel = nome del legame, back = la freccia parte dall'altra, type = che cosa è l'altra
  var LINKS = {
    parts: { rel: "part" }, parent: { rel: "part", back: true }, link: { rel: "link" }, rel: { rel: "rel", type: "character" },
    who: { rel: "who", type: "person" }, owner: { rel: "owner", type: "person" }, giver: { rel: "giver", type: "character" },
    where: { rel: "where", type: "place" }, inside: { rel: "where", back: true, type: "thing" }, needs: { rel: "needs", type: "thing" },
    dep: { rel: "dep", type: "task" }, with: { rel: "with", type: "person" }, manager: { rel: "manager", type: "person" },
    deliver: { rel: "deliver", type: "task" }, opens: { rel: "opens", type: "place" }, opened: { rel: "opens", back: true, type: "thing" },
    explains: { rel: "explains", type: "event" }, finder: { rel: "finder", type: "person" }, clue: { rel: "clue", type: "thing" }
  };
  var RELS = Object.keys(LINKS).map(function (k) { return LINKS[k].rel; });
  var KEYS = "what use when about does purpose enter fate role cause reveal job free cost risk measure aim gist mood def example effect want fear reward due".split(" ");
  // lo stesso genere di cosa, con il nome che ha nello scopo scelto
  var KIN = [["person", "character"], ["thing", "object", "resource"], ["task", "quest", "event"], ["idea", "term"]];
  var ORDER = ["truth", "deadline", "goal", "person", "thing", "place", "task"];

  var pref = "daily", on = true;
  try {
    var u = localStorage.getItem("tfs.cm.use");
    if (USES[u]) pref = u;
    on = localStorage.getItem("tfs.cm.card") !== "0";
  } catch (e) { /* niente */ }
  function keep(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* niente */ } }

  // lo scopo è salvato dentro la mappa; quello scelto per ultimo vale per le mappe nuove
  function use() { return E.doc && USES[E.doc.use] ? E.doc.use : pref; }
  E.use = use;
  E.setUse = function (v) {
    if (!USES[v]) return;
    pref = v;
    keep("tfs.cm.use", v);
    if (!E.doc || E.doc.use === v) return;
    if (E.started(E.doc)) { E.remember(); E.doc.use = v; E.changed(); }
    else E.doc.use = v;
  };
  E.cardOn = function () { return on; };
  E.setCardOn = function (v) { on = !!v; keep("tfs.cm.card", v ? "1" : "0"); };

  // il tipo più vicino tra quelli dello scopo di adesso
  function fit(type) {
    if (!type) return "";
    if (USES[use()][type]) return type;
    var family = KIN.filter(function (f) { return f.indexOf(type) >= 0; })[0] || [];
    return family.filter(function (k) { return USES[use()][k]; })[0] || "";
  }
  // la parola chiave nel testo: parola intera (o con una desinenza), nelle lingue senza spazi basta che ci sia
  function has(text, words, key) {
    return E.t(key).split("|").some(function (k) {
      if (!k) return false;
      if (/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(k)) return text.indexOf(k) >= 0;
      return words.some(function (w) { return w === k || (k.length >= 4 && w.indexOf(k) === 0 && w.length - k.length <= 2); });
    });
  }
  function guess(text) {
    var low = text.toLowerCase(), words = low.split(/[^0-9a-z\u00c0-\u024f\u0400-\u04ff]+/);
    if (/\b\d{1,2}[\/.]\d{1,2}\b/.test(low) && fit("deadline")) return "deadline";
    for (var i = 0; i < ORDER.length; i++) {
      var type = fit(ORDER[i]);
      if (type && has(low, words, "cm.kw." + ORDER[i])) return type;
    }
    return "";
  }
  // il genere riconosciuto dalle parole, se il tipo scelto non dice altro
  function genreType(n) { var g = E.genre(n); return g ? fit(g.type) || fit("term") || fit("idea") : ""; }
  // il tipo della nuvoletta: quello scelto, altrimenti quello della domanda che l'ha fatta nascere, altrimenti dalle parole
  E.typeOf = function (n) { return fit(n.type) || fit(n.hint) || (n.main ? "theme" : genreType(n) || guess(n.text) || "idea"); };
  E.types = function () { return Object.keys(USES[use()]); };
  // prima le domande del tipo (le più importanti), poi quelle del genere e dello scopo, in ordine sparso
  E.questions = function (n) { var type = E.typeOf(n); return USES[use()][type].concat(E.extraQuestions(n, type)); };
  E.choices = function (q) { return CHOICES[q]; };
  E.isLink = function (q) { return !!LINKS[q]; };
  // "quando" si dice capitolo nei libri e nei manga, livello nei videogiochi
  E.questionName = function (q) {
    if (q.charAt(1) === ":") return E.extraName(q);
    var s = use(), tail = q === "when" && s === "game" ? ".game" : q === "when" && (s === "manga" || s === "book") ? ".manga" : "";
    return E.t("cm.q." + q + tail);
  };
  // nella mappa mentale si butta giù di getto: le domande arrivano solo se si vuole approfondire
  E.isLight = function (n) { return E.state.mode === "mind" && !n.deep && !n.type && !n.hint; };

  function linked(n, q) {
    var l = LINKS[q];
    return E.doc.edges.filter(function (e) { return e.rel === l.rel && (l.back ? e.b : e.a) === n.id; })
      .map(function (e) { return { edge: e, node: E.node(l.back ? e.a : e.b) }; });
  }
  E.linked = function (n, q) { return linked(n, q).map(function (x) { return x.node; }); };
  E.answer = function (n, q) {
    if (LINKS[q]) return E.linked(n, q).map(function (k) { return k.text; }).join(", ");
    return (n.q && n.q[q]) || "";
  };

  // dove nasce la nuvoletta di una risposta: nella mentale ai lati (dal centro alternando), nella concettuale sotto
  function place(from, name) {
    var sc = E.scene(), width = Math.max(130, Math.min(320, name.length * 12 + 60)); // larghezza stimata della nuvoletta nuova
    var mind = E.state.mode === "mind", main = E.doc.nodes.filter(function (k) { return k.main; })[0];
    var side = main && from.x < main.x ? -1 : 1;
    if (mind && from === main) {
      var kids = E.doc.edges.filter(function (e) { return e.a === from.id || e.b === from.id; }).map(function (e) { return E.node(e.a === from.id ? e.b : e.a); });
      if (kids.filter(function (k) { return k.x > from.x; }).length > kids.filter(function (k) { return k.x < from.x; }).length) side = -1;
    }
    var x, y;
    for (var i = 0; i < 60; i++) {
      var step = Math.ceil(i % 5 / 2) * (i % 2 ? 1 : -1), far = Math.floor(i / 5);
      x = mind ? from.x + side * (260 + far * 240) : from.x + step * 240;
      y = mind ? from.y + step * 90 : from.y + 170 + far * 110;
      var busy = E.doc.nodes.some(function (k) {
        var w = (sc.targets[k.id] || k).w || 170;
        return Math.abs(k.x - x) < (w + width) / 2 + 25 && Math.abs(k.y - y) < 80;
      });
      if (!busy) break;
    }
    return E.addNode(x, y, { hint: "", born: true });
  }
  // collega la nuvoletta m come risposta di n
  function join(n, q, m) {
    var l = LINKS[q], a = l.back ? m : n, b = l.back ? n : m;
    var e = E.doc.edges.filter(function (k) { return (k.a === a.id && k.b === b.id) || (k.a === b.id && k.b === a.id); })[0];
    if (e && e.rel && e.rel !== l.rel) e = null;
    if (!e) {
      // nella mentale il ramo esce di lato, come con Tab
      var mind = E.state.mode === "mind", right = b.x >= a.x;
      e = E.addEdge(a.id, mind ? (right ? 0 : 8) : -1, b.id, mind ? (right ? 8 : 0) : -1);
      if (mind) e.t = !!a.main;
      else if (!e.label && l.rel !== "link") e.label = E.t("cm.v." + l.rel);
    }
    e.rel = l.rel;
  }
  // una risposta scritta: i nomi separati da virgole diventano nuvolette collegate (se c'è già, si collega quella)
  E.addLinks = function (n, q, value) {
    var names = value.split(/[,、，]/).map(function (s) { return s.trim(); }).filter(Boolean);
    var have = E.linked(n, q).map(function (k) { return k.text.toLowerCase(); });
    names = names.filter(function (s) { return have.indexOf(s.toLowerCase()) < 0 && s.toLowerCase() !== n.text.toLowerCase(); });
    if (!names.length) return;
    E.remember();
    names.forEach(function (name) {
      var m = E.doc.nodes.filter(function (k) { return k !== n && k.text.toLowerCase() === name.toLowerCase(); })[0];
      if (!m) {
        if (E.doc.nodes.length >= E.MAX_NODES) return;
        m = place(n, name);
        m.text = name.slice(0, 500);
        m.hint = LINKS[q].type || "";
      }
      join(n, q, m);
    });
    E.changed();
  };
  E.addLink = function (n, q, m) { E.remember(); join(n, q, m); E.changed(); };
  E.unlink = function (n, q, id) {
    E.remember();
    linked(n, q).forEach(function (x) {
      if (x.node.id !== id) return;
      E.doc.edges = E.doc.edges.filter(function (e) { return e !== x.edge; });
      var m = x.node; // nata da una risposta e senza nient'altro: se ne va con il legame
      if (m.born && !m.main && !m.q && !m.type && !E.doc.edges.some(function (e) { return e.a === m.id || e.b === m.id; }))
        E.doc.nodes = E.doc.nodes.filter(function (k) { return k !== m; });
    });
    E.changed();
  };
  E.setAnswer = function (n, q, value) {
    value = value.trim().slice(0, 120);
    if (value === E.answer(n, q)) return;
    E.remember();
    n.q = n.q || {};
    if (value) n.q[q] = value; else delete n.q[q];
    if (!Object.keys(n.q).length) delete n.q;
    E.changed();
  };
  E.setText2 = function (n, value) {
    E.remember();
    n.text = value.slice(0, 500);
    E.changed();
  };
  E.setType = function (n, type) {
    E.remember();
    n.type = type;
    delete n.done;
    delete n.enough;
    delete n.skip;
    E.changed();
  };

  // le risposte da proporre con un clic: nuvolette già sulla mappa, o risposte già date alla stessa domanda
  E.suggest = function (n, q) {
    if (LINKS[q]) {
      var type = fit(LINKS[q].type), have = E.linked(n, q);
      return E.doc.nodes.filter(function (k) {
        return k !== n && k.text && have.indexOf(k) < 0 && (!type || E.typeOf(k) === type) &&
          !E.doc.edges.some(function (e) { return (e.a === n.id && e.b === k.id) || (e.b === n.id && e.a === k.id); });
      });
    }
    var seen = [];
    E.doc.nodes.forEach(function (k) { var v = k !== n && k.q && k.q[q]; if (v && v !== E.answer(n, q) && seen.indexOf(v) < 0) seen.push(v); });
    return seen;
  };

  // quello che nella lettura di un file o dei salvataggi va tenuto, oltre alla mappa, alla nuvoletta e alla linea
  function known(t) { return Object.keys(USES).some(function (k) { return USES[k][t]; }); }
  function extra(k) { return /^x:[a-z]{1,12}:\d{1,3}$/.test(k); }
  E.cleanDoc = function (from, to) { if (USES[from.use]) to.use = from.use; };
  E.cleanNode = function (from, to) {
    if (known(from.type)) to.type = from.type;
    if (known(from.hint)) to.hint = from.hint;
    ["born", "done", "deep", "enough"].forEach(function (k) { if (from[k]) to[k] = true; });
    if (Array.isArray(from.skip)) {
      var skip = from.skip.filter(function (q) { return KEYS.indexOf(q) >= 0 || LINKS[q] || extra(q); });
      if (skip.length) to.skip = skip;
    }
    if (from.q) Object.keys(from.q).filter(extra).concat(KEYS).forEach(function (k) {
      if (typeof from.q[k] === "string" && from.q[k]) { to.q = to.q || {}; to.q[k] = from.q[k].slice(0, 120); }
    });
  };
  E.cleanRel = function (from, to) { if (RELS.indexOf(from.rel) >= 0) to.rel = from.rel; };

  function linkedAny(n) { return E.doc.edges.some(function (e) { return e.a === n.id || e.b === n.id; }); }
  // da completare: per ogni nuvoletta la cosa più importante che manca; full = quante sono a posto
  E.check = function () {
    var list = [], full = 0;
    E.doc.nodes.forEach(function (n) {
      if (!n.text) return list.push({ node: n, issue: E.t("cm.i.empty") });
      var alone = E.doc.nodes.length > 1 && !n.g && !linkedAny(n);
      if (alone) return list.push({ node: n, issue: E.t("cm.i.alone") });
      // le foglie nate da una risposta e mai aperte non chiedono niente
      var untouched = n.enough || (n.born && !n.type && !n.q) || E.isLight(n); // "Basta così": non si chiede altro
      var missing = untouched ? "" : CORE[E.typeOf(n)].filter(function (q) { return E.questions(n).indexOf(q) >= 0 && !E.answer(n, q) && !(q === "parts" && linkedAny(n)); })[0];
      if (missing) list.push({ node: n, q: missing, issue: E.questionName(missing) });
      else full++;
    });
    return { list: list, full: full };
  };
})();
