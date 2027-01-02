/* Le schede delle nuvolette: scopi, tipi di cose e domande, riconoscimento del tipo, risposte che diventano collegamenti e controllo.
   Tutte le scritte (comprese le parole chiave per riconoscere i tipi) stanno nelle lingue. La parte che si vede è in card.js. */

(function () {
  "use strict";
  var E = window.TFS_CM;
  if (!E) return; // sul telefono il banco non c'è

  // scopo → tipo → domande (al massimo 4, per stare nella colonna)
  var STORY = {
    idea: ["what", "use", "when", "link"],
    character: ["role", "purpose", "enter", "fate"],
    object: ["opens", "use", "where", "when"],
    place: ["where", "inside", "opened", "when"],
    event: ["who", "where", "cause", "when"],
    truth: ["explains", "reveal", "finder", "clue"]
  };
  var USES = {
    daily: {
      idea: ["what", "use", "when", "link"],
      task: ["who", "when", "needs", "where"],
      person: ["about", "does", "where", "link"],
      place: ["where", "inside", "use", "when"],
      thing: ["use", "where", "owner", "when"]
    },
    work: {
      idea: ["what", "use", "when", "link"],
      task: ["who", "due", "dep", "needs"],
      person: ["job", "does", "with", "free"],
      resource: ["use", "manager", "cost", "when"],
      deadline: ["due", "deliver", "who", "risk"],
      goal: ["measure", "due", "who", "needs"]
    },
    manga: STORY,
    game: STORY
  };
  // domande con risposte fisse
  var CHOICES = { role: ["hero", "side", "helper", "villain"], fate: ["yes", "no"] };
  // domande la cui risposta è un'altra nuvoletta: rel = nome del legame, back = la freccia parte dall'altra, type = che cosa è l'altra
  var LINKS = {
    link: { rel: "link" }, who: { rel: "who", type: "person" }, owner: { rel: "owner", type: "person" }, where: { rel: "where", type: "place" },
    inside: { rel: "where", back: true, type: "thing" }, needs: { rel: "needs", type: "thing" }, dep: { rel: "dep", type: "task" },
    with: { rel: "with", type: "person" }, manager: { rel: "manager", type: "person" }, deliver: { rel: "deliver", type: "task" },
    opens: { rel: "opens", type: "place" }, opened: { rel: "opens", back: true, type: "thing" }, explains: { rel: "explains", type: "event" },
    finder: { rel: "finder", type: "person" }, clue: { rel: "clue", type: "thing" }
  };
  var RELS = Object.keys(LINKS).map(function (k) { return LINKS[k].rel; });
  var KEYS = "what use when link who due dep needs where about does purpose enter fate role opens inside opened cause explains reveal finder clue owner job with free manager cost deliver risk measure".split(" ");
  // lo stesso genere di cosa, con il nome che ha nello scopo scelto
  var KIN = [["person", "character"], ["thing", "object", "resource"], ["task", "event"]];
  var ORDER = ["truth", "deadline", "goal", "person", "thing", "place", "task"];

  var use = "daily", on = true;
  try {
    var u = localStorage.getItem("tfs.cm.use");
    if (USES[u]) use = u;
    on = localStorage.getItem("tfs.cm.card") !== "0";
  } catch (e) { /* niente */ }
  function keep(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* niente */ } }

  E.use = function () { return use; };
  E.setUse = function (v) { if (USES[v]) { use = v; keep("tfs.cm.use", v); } };
  E.cardOn = function () { return on; };
  E.setCardOn = function (v) { on = !!v; keep("tfs.cm.card", v ? "1" : "0"); };

  // il tipo più vicino tra quelli dello scopo di adesso
  function fit(type) {
    if (!type) return "";
    if (USES[use][type]) return type;
    var family = KIN.filter(function (f) { return f.indexOf(type) >= 0; })[0] || [];
    return family.filter(function (k) { return USES[use][k]; })[0] || "";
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
    if (use === "work" && /\b\d{1,2}[\/.]\d{1,2}\b/.test(low)) return "deadline";
    for (var i = 0; i < ORDER.length; i++) {
      var type = fit(ORDER[i]);
      if (type && has(low, words, "cm.kw." + ORDER[i])) return type;
    }
    return "";
  }
  // il tipo della nuvoletta: quello scelto a mano, altrimenti dalle parole, altrimenti dalla domanda che l'ha fatta nascere
  E.typeOf = function (n) { return fit(n.type) || guess(n.text) || fit(n.hint) || "idea"; };
  E.types = function () { return Object.keys(USES[use]); };
  E.questions = function (n) { return USES[use][E.typeOf(n)]; };
  E.choices = function (q) { return CHOICES[q]; };
  E.isLink = function (q) { return !!LINKS[q]; };
  // "quando" si dice capitolo nei manga e livello nei videogiochi
  E.questionName = function (q) { return E.t("cm.q." + q + (q === "when" && (use === "manga" || use === "game") ? "." + use : "")); };

  // le nuvolette collegate a n da quella domanda
  function linked(n, q) {
    var l = LINKS[q];
    return E.doc.edges.filter(function (e) { return e.rel === l.rel && (l.back ? e.b : e.a) === n.id; })
      .map(function (e) { return { edge: e, node: E.node(l.back ? e.a : e.b) }; });
  }
  E.answer = function (n, q) {
    if (LINKS[q]) return linked(n, q).map(function (x) { return x.node.text; }).join(", ");
    return (n.q && n.q[q]) || "";
  };

  function place(from) {
    var mind = E.state.mode === "mind", main = E.doc.nodes.filter(function (k) { return k.main; })[0];
    // mentale: dal centro i rami si alternano a destra e a sinistra, dagli altri si continua verso l'esterno
    var side = main && from.x < main.x ? -1 : 1;
    if (mind && from === main) {
      var kids = E.doc.edges.filter(function (e) { return e.a === from.id || e.b === from.id; }).map(function (e) { return E.node(e.a === from.id ? e.b : e.a); });
      if (kids.filter(function (k) { return k.x > from.x; }).length > kids.filter(function (k) { return k.x < from.x; }).length) side = -1;
    }
    var x = mind ? from.x + side * 260 : from.x, y = mind ? from.y : from.y + 170;
    for (var i = 0; i < 60; i++) {
      if (!E.doc.nodes.some(function (k) { return Math.abs(k.x - x) < 190 && Math.abs(k.y - y) < 80; })) break;
      if (mind) y += 100; else x += 220;
    }
    return E.addNode(x, y, { hint: "", born: true });
  }
  // una risposta-collegamento: i nomi (separati da virgole) diventano nuvolette collegate; quelli tolti si scollegano
  function relink(n, q, value) {
    var l = LINKS[q], names = value.split(/[,、，]/).map(function (s) { return s.trim(); }).filter(Boolean);
    var low = names.map(function (s) { return s.toLowerCase(); }), now = linked(n, q), had = {};
    now.forEach(function (x) {
      if (low.indexOf(x.node.text.toLowerCase()) >= 0) { had[x.node.text.toLowerCase()] = true; return; }
      E.doc.edges = E.doc.edges.filter(function (e) { return e !== x.edge; });
      var m = x.node; // nata da una risposta e senza nient'altro: se ne va con il legame
      if (m.born && !m.main && !m.q && !m.type && !E.doc.edges.some(function (e) { return e.a === m.id || e.b === m.id; }))
        E.doc.nodes = E.doc.nodes.filter(function (k) { return k !== m; });
    });
    names.forEach(function (name, i) {
      if (had[low[i]]) return;
      var m = E.doc.nodes.filter(function (k) { return k !== n && k.text.toLowerCase() === low[i]; })[0];
      if (!m) {
        if (E.doc.nodes.length >= E.MAX_NODES) return;
        m = place(n);
        m.text = name.slice(0, 500);
        m.hint = l.type || "";
      }
      var a = l.back ? m : n, b = l.back ? n : m;
      var e = E.doc.edges.filter(function (k) { return !k.rel && ((k.a === a.id && k.b === b.id) || (k.a === b.id && k.b === a.id)); })[0];
      if (!e) {
        // nella mentale il ramo esce di lato, come con Tab
        var mind = E.state.mode === "mind", right = b.x >= a.x;
        e = E.addEdge(a.id, mind ? (right ? 0 : 8) : -1, b.id, mind ? (right ? 8 : 0) : -1);
        if (mind) e.t = !!a.main;
        if (E.state.mode === "concept" && !e.label && l.rel !== "link") e.label = E.t("cm.v." + l.rel);
      }
      e.rel = l.rel;
    });
  }
  E.setAnswer = function (n, q, value) {
    value = value.trim();
    if (value === E.answer(n, q)) return;
    E.remember();
    if (LINKS[q]) relink(n, q, value);
    else {
      n.q = n.q || {};
      if (value) n.q[q] = value.slice(0, 120); else delete n.q[q];
      if (!Object.keys(n.q).length) delete n.q;
    }
    E.changed();
  };
  E.setType = function (n, type) {
    E.remember();
    n.type = type;
    E.changed();
  };

  // quello che nella lettura di un file o dei salvataggi va tenuto, oltre alla nuvoletta e alla linea
  E.cleanNode = function (from, to) {
    var known = function (t) { return Object.keys(USES).some(function (k) { return USES[k][t]; }); };
    if (known(from.type)) to.type = from.type;
    if (known(from.hint)) to.hint = from.hint;
    if (from.born) to.born = true;
    if (from.q) KEYS.forEach(function (k) {
      if (typeof from.q[k] === "string" && from.q[k]) { to.q = to.q || {}; to.q[k] = from.q[k].slice(0, 120); }
    });
  };
  E.cleanRel = function (from, to) { if (RELS.indexOf(from.rel) >= 0) to.rel = from.rel; };

  // il controllo: per ogni nuvoletta il problema più importante; full = quante schede sono complete
  E.check = function () {
    var list = [], full = 0;
    E.doc.nodes.forEach(function (n) {
      if (!n.text) return list.push({ node: n, issue: E.t("cm.i.empty") });
      var type = E.typeOf(n), qs = USES[use][type];
      var open = qs.filter(function (q) { return !E.answer(n, q); }).length;
      var alone = E.doc.nodes.length > 1 && !n.g && !E.doc.edges.some(function (e) { return e.a === n.id || e.b === n.id; });
      var issue = alone ? E.t("cm.i.alone")
        : use === "work" && type === "task" && !E.answer(n, "who") ? E.t("cm.i.who")
        : type === "deadline" && !E.answer(n, "due") ? E.t("cm.i.due")
        : type === "character" && !E.answer(n, "role") ? E.t("cm.i.role")
        : type === "object" && !E.answer(n, "opens") && !E.answer(n, "use") ? E.t("cm.i.use")
        : open ? E.t("cm.i.open").replace("{n}", open) : "";
      if (issue) list.push({ node: n, issue: issue }); else full++;
    });
    return { list: list, full: full };
  };
})();
