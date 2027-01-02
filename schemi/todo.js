/* "Da completare": nella colonna delle scelte, quello che manca nella mappa; toccando una voce si apre la sua domanda.
   Che cosa manca lo decide types.js. */

(function () {
  "use strict";
  var E = window.TFS_CM;
  if (!E) return; // sul telefono il banco non c'è

  var list = document.getElementById("cm-items");
  var done = document.getElementById("cm-full-cards");
  var SHOWN = 4;

  E.paintTodo = function () {
    var result = E.check();
    list.textContent = "";
    result.list.slice(0, SHOWN).forEach(function (item) {
      var b = document.createElement("button"), name = document.createElement("span"), issue = document.createElement("small");
      b.type = "button";
      b.className = "cm__item";
      name.textContent = item.node.text || E.t("cm.idea");
      issue.textContent = b.title = item.issue;
      b.appendChild(name);
      b.appendChild(issue);
      b.addEventListener("click", function () { E.closeFlys(); E.guideGo(item.node.id, item.q); });
      list.appendChild(b);
    });
    var more = result.list.length - SHOWN;
    done.textContent = !result.list.length ? E.t("cm.checkNone") : (more > 0 ? "+" + more + " \u00b7 " : "") + E.t("cm.checkDone").replace("{n}", result.full);
  };
})();
