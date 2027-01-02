/* Le domande guidate: un riquadro in basso sulla lavagna che, per la nuvoletta scelta, chiede una cosa alla volta
   (che cos'è, poi le domande del suo tipo) e alla fine porta alla nuvoletta successiva. I dati sono in types.js. */

(function () {
  "use strict";
  var E = window.TFS_CM;
  if (!E) return; // sul telefono il banco non c'è

  var board = document.getElementById("cm-board");
  var box = document.getElementById("cm-guide");
  var cur = null;        // { id, step }
  var closed = 0;        // la nuvoletta per cui il riquadro è stato chiuso
  var hot = false;       // si sta andando avanti a risposte: il cursore passa da solo al prossimo campo
  var built = "", timer = 0;

  // la nuvoletta interrogata: una sola scelta, con Seleziona in mano
  function target() {
    if (!E.isFull() || !E.cardOn() || E.tool !== "select" || E.editing || E.flyOpen()) return null;
    var one = E.ids(E.sel.nodes);
    if (one.length !== 1 || E.ids(E.sel.groups).length) return null;
    return E.node(one[0]) || null;
  }
  function open(q, n) { return !E.answer(n, q) && (n.skip || []).indexOf(q) < 0; }
  // da dove si comincia per quella nuvoletta
  function start(n) {
    if (!n.text) return "name";
    if (n.done) return "end";
    if (E.isLight(n)) return "spark";
    if (!n.type && !n.hint && !E.genre(n)) return "type";
    var q = E.questions(n).filter(function (k) { return open(k, n); })[0];
    return q ? "q:" + q : "end";
  }
  // avanti: la prossima domanda ancora aperta; rileggendo le risposte, semplicemente la successiva
  function advance(n) {
    var list = E.questions(n), i = cur.step.indexOf("q:") === 0 ? list.indexOf(cur.step.slice(2)) : -1;
    var rest = cur.step === "spark" ? [] : list.slice(i + 1).filter(function (q) { return n.done || open(q, n); });
    if (rest.length) cur.step = "q:" + rest[0];
    else {
      n.done = true;
      cur.step = "end";
      E.save();
    }
    built = "";
    paint();
  }
  function back(n) {
    var list = E.questions(n), i = cur.step === "end" ? list.length : list.indexOf(cur.step.slice(2));
    cur.step = cur.step === "spark" ? "name" : i > 0 ? "q:" + list[i - 1] : "type";
    built = "";
    paint();
  }
  // la prossima nuvoletta da esplorare: prima quelle collegate a questa
  function nextNode(n) {
    var todo = E.doc.nodes.filter(function (k) { return k !== n && !k.done; });
    var near = todo.filter(function (k) { return E.doc.edges.some(function (e) { return (e.a === n.id && e.b === k.id) || (e.b === n.id && e.a === k.id); }); });
    return near[0] || todo[0] || null;
  }
  function go(id, q) {
    closed = 0;
    hot = true;
    E.setCardOn(true);
    E.clearSel();
    E.sel.nodes[id] = true;
    var n = E.node(id);
    cur = { id: id, step: q ? "q:" + q : start(n) };
    built = "";
    E.setTool("select");
  }
  E.guideGo = go;
  E.guideHot = function () { hot = true; closed = 0; built = ""; };

  // ---------- i pezzi del riquadro ----------
  function el(tag, cls, text) {
    var x = document.createElement(tag);
    if (cls) x.className = cls;
    if (text) x.textContent = text;
    return x;
  }
  function button(cls, text, fn, name) {
    var b = el("button", cls, text);
    b.type = "button";
    if (name) b.setAttribute("data-g", name);
    b.addEventListener("click", function () { fn(); });
    return b;
  }
  function icon(path) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>'; }

  function paint() {
    var n = target();
    if (E.drag) return; // mentre si trascina non cambia niente
    if (n && cur && cur.id !== n.id) { closed = 0; cur = null; }
    if (!n || closed === n.id) {
      if (!n && !E.editing) { cur = null; closed = 0; }
      show(false);
      return;
    }
    if (!cur) cur = { id: n.id, step: start(n) };
    // il testo può essere arrivato scrivendo direttamente nella nuvoletta
    if (cur.step === "name" && n.text && !box.contains(document.activeElement)) cur.step = start(n);
    if (!n.text) cur.step = "name";
    if (cur.step.indexOf("q:") === 0 && E.questions(n).indexOf(cur.step.slice(2)) < 0) cur.step = start(n);
    var key = [n.id, cur.step, E.use(), E.state.mode, document.documentElement.lang, E.word("enough"), (E.genre(n) || 0).id, n.text, n.type, JSON.stringify(n.q || 0),
      E.doc.edges.length, E.doc.nodes.map(function (k) { return k.text + (k.done ? "." : ""); }).join("|")].join("~");
    show(true);
    if (key === built) return;
    built = key;
    build(n);
    frame(n);
  }
  E.paintGuide = paint;
  function show(v) {
    box.hidden = !v;
    board.classList.toggle("is-guided", v);
    E.guideOpen = v;
    if (!v) built = "";
  }

  function build(n) {
    var step = cur.step, q = step.indexOf("q:") === 0 ? step.slice(2) : "";
    var type = E.typeOf(n), list = E.questions(n);
    box.textContent = "";

    // in testa: la nuvoletta, che cos'è (si può cambiare), a che punto si è, chiudi
    var head = el("div", "cm__g-head");
    head.appendChild(el("span", "cm__g-name", n.text));
    if (n.text && step !== "name" && step !== "type" && step !== "spark") {
      var genre = E.genre(n), name = genre && !n.type ? genre.name : E.t("cm.t." + type);
      head.appendChild(button("cm__g-chip cm__g-type", name, function () { cur.step = "type"; built = ""; paint(); }, "type"));
    }
    head.appendChild(el("span", "cm__g-count", q ? E.t("cm.g.count").replace("{n}", list.indexOf(q) + 1).replace("{t}", list.length) : ""));
    var x = button("cm__pal cm__g-close", "", function () { closed = n.id; show(false); }, "close");
    x.innerHTML = icon("M6 6l12 12M18 6L6 18");
    x.setAttribute("aria-label", E.t("cm.g.close"));
    head.appendChild(x);
    box.appendChild(head);

    var title = step === "name" ? E.t(n.main ? "cm.g.theme" : "cm.g.name")
      : step === "type" ? E.t("cm.g.what")
      : step === "spark" ? E.t("cm.g.spark")
      : step === "end" ? E.t(nextNode(n) ? "cm.g.done" : "cm.g.all")
      : E.questionName(q);
    box.appendChild(el("p", "cm__g-q", title));

    var field = null, focusOn = null;
    var foot = el("div", "cm__g-foot"), left = el("div", "cm__g-side"), right = el("div", "cm__g-side");
    foot.appendChild(left);
    foot.appendChild(right);

    function choices(values, label, current, pick) {
      var grid = el("div", "cm__g-choices");
      values.forEach(function (v) {
        var b = button("cm__g-btn cm__g-choice", E.t(label + v), function () { hot = true; pick(v); });
        b.setAttribute("aria-pressed", v === current);
        if (v === current) focusOn = b;
        grid.appendChild(b);
      });
      grid.addEventListener("keydown", function (e) { // con le frecce si passa da una scelta all'altra
        var by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : e.key === "ArrowDown" ? 4 : e.key === "ArrowUp" ? -4 : 0;
        if (!by) return;
        e.preventDefault();
        var all = grid.children, i = Array.prototype.indexOf.call(all, document.activeElement) + by;
        if (all[i]) all[i].focus();
      });
      if (!focusOn) focusOn = grid.firstChild;
      box.appendChild(grid);
    }
    function input(value, done) {
      field = el("input", "cm__g-input");
      field.type = "text";
      field.value = value;
      field.maxLength = 120;
      field.autocomplete = "off";
      field.spellcheck = false;
      field.setAttribute("data-g", "input");
      field.setAttribute("aria-label", title);
      field.commit = done;
      field.addEventListener("keydown", function (e) {
        if (e.key !== "Enter" || e.isComposing) return;
        e.preventDefault();
        hot = true;
        done(field.value.trim(), true);
      });
      // uscendo dal campo quello che si è scritto resta
      field.addEventListener("change", function () { if (field.isConnected && field.value.trim()) done(field.value.trim(), false); });
      box.appendChild(field);
      focusOn = field;
    }
    function chips(items, cls, sign, fn) {
      if (!items.length) return;
      var row = el("div", "cm__g-chips");
      items.slice(0, 6).forEach(function (item) {
        var text = typeof item === "string" ? item : item.text;
        var b = button("cm__g-chip " + cls, text + sign, function () { fn(item); });
        b.title = text;
        row.appendChild(b);
      });
      box.appendChild(row);
    }
    // le risposte che sono nuvolette: si aggiungono una alla volta, Invio a vuoto prosegue
    function many(key) {
      input("", function (value, enter) {
        var now = E.node(n.id);
        if (value) E.addLinks(now, key, value);
        else if (enter) advance(now);
      });
      box.appendChild(el("p", "cm__g-hint", E.t("cm.g.more")));
      chips(E.linked(n, key), "cm__g-chip--on", "  \u00d7", function (m) { E.unlink(E.node(n.id), key, m.id); });
      chips(E.suggest(n, key), "cm__g-chip--add", "  +", function (m) { E.addLink(E.node(n.id), key, m); });
    }
    // "Salta" e "Avanti" tengono quello che è rimasto scritto nel campo
    function flush() {
      if (!field || !field.value.trim()) return;
      var f = field;
      field = null;
      f.commit(f.value.trim(), false);
    }
    function nextButton(fn) {
      right.appendChild(button("cm__g-btn cm__g-main", E.t("cm.g.next"), function () { hot = true; flush(); fn(E.node(n.id)); }, "next"));
    }

    if (step === "name") {
      input(n.text, function (value, enter) {
        if (!value) return;
        var now = E.node(n.id);
        if (value !== now.text) E.setText2(now, value);
        if (enter) { cur.step = start(E.node(n.id)); built = ""; paint(); }
      });
      box.appendChild(el("p", "cm__g-hint", E.t("cm.g.write")));
      nextButton(function (now) { if (now.text) { cur.step = start(now); built = ""; paint(); } });
    } else if (step === "type") {
      choices(E.types(), "cm.t.", type, function (v) {
        var now = E.node(n.id);
        if (now.type !== v) E.setType(now, v);
        cur.step = "q:" + (E.questions(now).filter(function (k) { return open(k, now); })[0] || E.questions(now)[0]);
        built = "";
        paint();
      });
    } else if (step === "spark") {
      many("link");
      left.appendChild(button("cm__g-btn", E.t("cm.g.deep"), function () {
        var now = E.node(n.id);
        flush();
        now.deep = true;
        delete now.done;
        hot = true;
        cur.step = start(now);
        built = "";
        E.save();
        paint();
      }, "deep"));
      nextButton(advance);
    } else if (q) {
      if (E.choices(q)) choices(E.choices(q), "cm.c.", E.answer(n, q), function (v) {
        E.setAnswer(E.node(n.id), q, v);
        advance(E.node(n.id));
      });
      else if (E.isLink(q)) many(q);
      else {
        input(E.answer(n, q), function (value, enter) {
          E.setAnswer(E.node(n.id), q, value);
          if (enter) advance(E.node(n.id));
        });
        box.appendChild(el("p", "cm__g-hint", E.t("cm.g.write")));
        chips(E.suggest(n, q), "cm__g-chip--add", "", function (v) { E.setAnswer(E.node(n.id), q, v); hot = true; advance(E.node(n.id)); });
      }
      left.appendChild(button("cm__g-btn", E.t("cm.g.back"), function () { flush(); back(E.node(n.id)); }, "back"));
      if (E.word("enough")) left.appendChild(button("cm__g-btn", E.word("enough"), function () {
        flush();
        var now = E.node(n.id);
        now.done = now.enough = true;
        hot = true;
        cur.step = "end";
        built = "";
        E.save();
        E.paintTodo();
        paint();
      }, "enough"));
      right.appendChild(button("cm__g-btn", E.t("cm.g.skip"), function () {
        var now = E.node(n.id);
        if (!E.answer(now, q)) now.skip = (now.skip || []).filter(function (k) { return k !== q; }).concat(q);
        hot = true;
        advance(now);
      }, "skip"));
      nextButton(advance);
    } else {
      var next = nextNode(n);
      left.appendChild(button("cm__g-btn", E.t("cm.g.review"), function () {
        var now = E.node(n.id);
        hot = true;
        cur.step = E.isLight(now) ? "spark" : "q:" + E.questions(now)[0];
        built = "";
        paint();
      }, "review"));
      if (next) {
        var label = E.t("cm.g.go").replace("{x}", next.text || E.t("cm.idea"));
        focusOn = button("cm__g-btn cm__g-main", label, function () { go(next.id); }, "go");
        focusOn.title = label;
      } else {
        focusOn = button("cm__g-btn cm__g-main", E.t("cm.tidy"), function () { E.tidy(); E.center(); built = ""; paint(); }, "tidy");
      }
      right.appendChild(focusOn);
    }
    box.appendChild(foot);
    if (hot && focusOn) {
      focusOn.focus({ preventScroll: true });
      if (focusOn.select) focusOn.select();
    }
  }

  // la nuvoletta (con quelle collegate) non deve finire sotto il riquadro: se serve la vista si sposta
  function frame(n) {
    window.clearTimeout(timer);
    timer = window.setTimeout(function () {
      if (box.hidden || E.drag || E.editing || !E.node(n.id)) return;
      var ids = [n.id];
      E.doc.edges.forEach(function (e) { if (e.a === n.id) ids.push(e.b); else if (e.b === n.id) ids.push(e.a); });
      var sc = E.scene(), seen = ids.map(function (id) { return sc.targets[id]; }).filter(Boolean);
      if (!seen.length) return;
      var x1 = Math.min.apply(null, seen.map(function (v) { return v.x - v.w / 2; })), x2 = Math.max.apply(null, seen.map(function (v) { return v.x + v.w / 2; }));
      var y1 = Math.min.apply(null, seen.map(function (v) { return v.y - v.h / 2; })), y2 = Math.max.apply(null, seen.map(function (v) { return v.y + v.h / 2; }));
      var s = E.size(), u = E.unit(), room = s.h - box.offsetHeight - 15 * u;
      var a = E.toScreen(x1, y1), b = E.toScreen(x2, y2);
      if (a.x >= 20 * u && b.x <= s.w - 20 * u && a.y >= 20 * u && b.y <= room - 20 * u) return;
      var fit = Math.min((s.w - 60 * u) / u / (x2 - x1), (room - 60 * u) / u / (y2 - y1));
      E.view.z = Math.max(0.5, Math.min(E.view.z, fit));
      var me = sc.targets[n.id];
      E.view.x = fit < 0.5 ? me.x : (x1 + x2) / 2;
      E.view.y = (fit < 0.5 ? me.y : (y1 + y2) / 2) + (s.h - room) / 2 / E.scale();
      E.redraw();
    }, hot ? 30 : 450); // dopo un clic si aspetta: potrebbe essere un doppio clic
  }

  // i pulsanti non tolgono il cursore dal campo (altrimenti il riquadro si ridisegnerebbe sotto il clic)
  box.addEventListener("mousedown", function (e) { if (!e.target.closest("input")) e.preventDefault(); });
  box.addEventListener("keydown", function (e) {
    e.stopPropagation(); // dentro il riquadro i tasti non toccano la mappa
    if (e.key === "Escape") {
      e.preventDefault();
      closed = cur ? cur.id : 0;
      if (document.activeElement) document.activeElement.blur();
      show(false);
    }
  });
  // toccando la lavagna si torna a scegliere col mouse: niente cursore che salta nel campo
  document.getElementById("cm-canvas").addEventListener("pointerdown", function () { hot = false; });
})();
