/* Pulsanti, menu a comparsa e il loro stato. */

(function () {
  "use strict";
  var E = window.TFS_CM;
  if (!E) return; // sul telefono il banco non c'è

  var page = document.getElementById("page");
  var help = document.getElementById("cm-help");

  // ---------- pulsanti e menu ----------
  E.buttons = Array.prototype.slice.call(page.querySelectorAll("[data-act], [data-mode]")).filter(function (b) { return b.tagName === "BUTTON"; });
  var flyBtns = Array.prototype.slice.call(page.querySelectorAll("[data-fly]"));
  var styleBtns = Array.prototype.slice.call(page.querySelectorAll("[data-set]"));

  function closeFlys(but) {
    flyBtns.forEach(function (b) {
      var fly = document.getElementById(b.getAttribute("data-fly"));
      if (fly === but) return;
      fly.hidden = true;
      b.setAttribute("aria-expanded", "false");
    });
  }
  E.closeFlys = closeFlys;
  function flyOpen() { return flyBtns.some(function (b) { return b.getAttribute("aria-expanded") === "true"; }); }
  E.flyOpen = flyOpen;
  flyBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      var fly = document.getElementById(b.getAttribute("data-fly")), open = fly.hidden;
      closeFlys(fly);
      fly.hidden = !open;
      b.setAttribute("aria-expanded", open ? "true" : "false");
      if (b.getAttribute("data-fly") === "cm-fly-line") setTool("line");
      else if (b.getAttribute("data-fly") === "cm-fly-shape") setTool("shape");
      // il menu si apre accanto al suo pulsante, senza uscire dallo schermo
      if (open) {
        var r = b.getBoundingClientRect(), h = fly.offsetHeight;
        var five = 5 * E.unit();
        fly.style.top = Math.max(1, Math.round(Math.min(window.innerHeight - h - five, r.top + r.height / 2 - h / 2) / five)) * five + "px";
      }
    });
  });
  styleBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      var prop = b.getAttribute("data-set"), v = b.getAttribute("data-value");
      if (prop === "shape") { E.setShape(v); setTool("shape"); closeFlys(); }
      else if (prop === "s") E.setText("s", v);
      else if (prop === "b" || prop === "i") E.setText(prop, b.getAttribute("aria-pressed") !== "true");
      else if (prop === "pos" || prop === "always") {
        var list = E.ids(E.sel.groups).map(E.group).filter(Boolean);
        E.apply(list, prop, prop === "always" ? v === "1" : v);
      } else E.setLine(prop, +v);
      refresh();
    });
  });

  function setTool(v) {
    E.tool = v;
    refresh();
    E.redraw();
  }
  E.setTool = setTool;

  // il valore comune alle cose scelte, altrimenti quello che avrà la prossima
  function current(list, prop, fallback) {
    if (!list.length) return fallback;
    return list.every(function (x) { return x[prop] === list[0][prop]; }) ? list[0][prop] : null;
  }

  function refresh() {
    var nodes = E.selectedNodes(), edges = E.sel.edge && E.edge(E.sel.edge) ? [E.edge(E.sel.edge)] : [], groups = E.ids(E.sel.groups).map(E.group).filter(Boolean);
    E.buttons.forEach(function (b) {
      var act = b.getAttribute("data-act"), off = false;
      if (b.hasAttribute("data-mode")) return b.setAttribute("aria-checked", b.getAttribute("data-mode") === E.state.mode);
      if (act === "move") b.setAttribute("aria-pressed", E.panning);
      if (act === "tool-select" || act === "tool-move") b.setAttribute("aria-pressed", E.tool === act.slice(5));
      if (act === "grid") b.setAttribute("aria-pressed", E.grid);
      if (act === "undo") off = !E.history[E.state.mode].length;
      if (act === "redo") off = !E.future[E.state.mode].length;
      if (act === "delete") off = !edges.length && !nodes.length && !groups.length;
      if (act === "dup" || act === "group") off = !nodes.length;
      if (act === "ungroup" || act === "fold" || act === "rename") off = !groups.length;
      b.disabled = off;
    });
    flyBtns.forEach(function (b) {
      var fly = b.getAttribute("data-fly");
      if (fly === "cm-fly-shape") b.classList.toggle("is-on", E.tool === "shape");
      if (fly === "cm-fly-line") b.classList.toggle("is-on", E.tool === "line");
    });
    var now = {
      shape: current(nodes, "shape", E.style.shape), b: current(nodes, "b", E.style.b), i: current(nodes, "i", E.style.i), s: current(nodes, "s", E.style.s),
      n: current(edges, "n", E.style.n), dash: current(edges, "dash", E.style.dash), arrow: current(edges, "arrow", E.arrowNow()), route: current(edges, "route", E.routeNow()),
      pos: current(groups, "pos", null), always: current(groups, "always", null)
    };
    styleBtns.forEach(function (b) {
      var prop = b.getAttribute("data-set"), v = b.getAttribute("data-value");
      if (prop === "b" || prop === "i") b.setAttribute("aria-pressed", now[prop] === true);
      else b.setAttribute("aria-checked", prop === "always" ? now.always === (v === "1") : String(now[prop]) === v);
      if (prop === "pos" || prop === "always") b.disabled = !groups.length;
    });
    var fold = document.getElementById("cm-fold-name");
    if (fold) fold.textContent = E.t(groups.length && groups.every(function (q) { return q.closed; }) ? "cm.open" : "cm.close");
    Array.prototype.forEach.call(E.exBox.children, function (b, i) { b.setAttribute("aria-checked", E.doc.ex === i); });
    E.nameRow(E.exBox);
    help.textContent = !E.isFull() ? E.t("cm.helpView") : E.t(E.tool === "shape" ? "cm.helpShape" : E.tool === "line" ? "cm.helpDrawLine" : E.tool === "move" ? "cm.helpMove" : "cm.helpSelect");
  }
  E.refresh = refresh;
})();
