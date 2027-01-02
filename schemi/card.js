/* La scheda della nuvoletta scelta e il controllo, nella colonna delle scelte del banco (i dati sono in types.js). */

(function () {
  "use strict";
  var E = window.TFS_CM;
  if (!E) return; // sul telefono il banco non c'è

  var title = document.getElementById("cm-card-title");
  var type = document.getElementById("cm-type");
  var box = document.getElementById("cm-qs");
  var list = document.getElementById("cm-items");
  var done = document.getElementById("cm-full-cards");
  var built = "";

  // la nuvoletta di cui si mostra la scheda: una sola scelta, con qualcosa scritto
  E.cardNode = function () {
    var one = E.ids(E.sel.nodes);
    if (one.length !== 1 || E.ids(E.sel.groups).length) return null;
    var n = E.node(one[0]);
    return n && n.text ? n : null;
  };

  function option(select, value, text) {
    var o = document.createElement("option");
    o.value = value;
    o.textContent = text;
    select.appendChild(o);
  }
  function build(n) {
    type.textContent = "";
    E.types().forEach(function (k) { option(type, k, E.t("cm.t." + k)); });
    type.setAttribute("aria-label", E.t("cm.cardType"));
    box.textContent = "";
    E.questions(n).forEach(function (q) {
      var row = document.createElement("label"), name = document.createElement("span");
      row.className = "cm__q";
      name.textContent = E.questionName(q);
      var field = document.createElement(E.choices(q) ? "select" : "input");
      field.className = "cm__field";
      field.setAttribute("data-q", q);
      if (E.choices(q)) {
        option(field, "", "\u2014");
        E.choices(q).forEach(function (c) { option(field, c, E.t("cm.c." + c)); });
      } else {
        field.type = "text";
        field.maxLength = 120;
        field.autocomplete = "off";
        field.spellcheck = false;
      }
      field.addEventListener("change", function () {
        var now = E.node(n.id);
        if (now) E.setAnswer(now, q, field.value);
      });
      field.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); e.stopPropagation(); field.blur(); }
      });
      row.appendChild(name);
      row.appendChild(field);
      box.appendChild(row);
    });
    type.onchange = function () { var now = E.node(n.id); if (now) E.setType(now, type.value); };
  }

  function paintCard() {
    var n = E.cardNode();
    if (!n) { built = ""; return; }
    var key = [n.id, E.typeOf(n), E.use(), document.documentElement.lang, E.state.mode].join("|");
    if (key !== built) { built = key; build(n); }
    title.textContent = E.t(n.type ? "cm.cardSet" : "cm.cardGuess");
    type.value = E.typeOf(n);
    Array.prototype.forEach.call(box.querySelectorAll("[data-q]"), function (field) {
      var q = field.getAttribute("data-q"), value = E.answer(n, q);
      if (field !== document.activeElement) field.value = value;
      field.title = value;
      field.classList.toggle("is-open", !value);
    });
  }

  function paintCheck() {
    var result = E.check(), SHOWN = 5;
    list.textContent = "";
    result.list.slice(0, SHOWN).forEach(function (item) {
      var b = document.createElement("button"), name = document.createElement("span"), issue = document.createElement("small");
      b.type = "button";
      b.className = "cm__item";
      name.textContent = item.node.text || E.t("cm.idea");
      issue.textContent = item.issue;
      b.appendChild(name);
      b.appendChild(issue);
      // si va alla nuvoletta e si apre la sua scheda
      b.addEventListener("click", function () {
        E.closeFlys();
        E.clearSel();
        E.sel.nodes[item.node.id] = true;
        E.view.x = item.node.x;
        E.view.y = item.node.y;
        E.setCardOn(true);
        E.setTool("select");
      });
      list.appendChild(b);
    });
    var more = result.list.length - SHOWN;
    done.textContent = !result.list.length ? E.t("cm.checkNone") : (more > 0 ? "+" + more + " \u00b7 " : "") + E.t("cm.checkDone").replace("{n}", result.full);
  }

  E.paintCard = function (panel) {
    if (panel === "cm-card") paintCard();
    else built = "";
    if (panel === "cm-check") paintCheck();
  };
})();
