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
      if (b.getAttribute("data-fly") === "cm-fly-text") window.TFS_CM_FONTS.loadAll(); // per vedere le anteprime Aa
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
  // "Aa" scritto nel carattere di ciascun pulsante
  styleBtns.forEach(function (b) {
    if (b.getAttribute("data-set") !== "f") return;
    var aa = b.firstElementChild;
    aa.style.fontFamily = window.TFS_CM_FONTS.css(b.getAttribute("data-value"));
  });
  styleBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.getAttribute("aria-disabled") === "true") return;
      var prop = b.getAttribute("data-set"), v = b.getAttribute("data-value");
      if (prop === "shape") { E.setShape(v); setTool("shape"); closeFlys(); }
      else if (prop === "grid") { E.grid = +v; E.saveStyle(); E.redraw(); closeFlys(); }
      else if (prop === "f") { E.setText("f", v); window.TFS_CM_FONTS.load(v); }
      else if (prop === "b" || prop === "i") E.setText(prop, b.getAttribute("aria-pressed") !== "true");
      else if (prop === "pos" || prop === "always") {
        var list = E.ids(E.sel.groups).map(E.group).filter(Boolean);
        E.apply(list, prop, prop === "always" ? v === "1" : v);
      } else E.setLine(prop, +v);
      refresh();
    });
  });

  var sizeBar = window.TFS_SIZEBAR.make(document.getElementById("cm-textsize"), function (px) {
    E.setText("s", px);
    refresh();
  });

  function setTool(v) {
    E.tool = v;
    refresh();
    E.redraw();
  }
  E.setTool = setTool;

  // ---------- le icone di Nuvolette e Linee mostrano la forma e la linea con cui si disegnerà ----------
  var icoShape = document.getElementById("cm-ico-shape"), icoLine = document.getElementById("cm-ico-line");
  // il tracciato di ogni andamento, con la parallela spostata di k; i e j accorciano l'inizio e la fine sotto le punte
  var ROUTES = [
    { d: function (k, i, j) { return "M" + (3 + i) + " " + (16 + k) + "C13 " + (16 + k) + " 11 " + (8 + k) + " " + (21 - j) + " " + (8 + k); }, a: [3, 16], b: [21, 8], dir: [1, 0] },
    { d: function (k, i, j) { return "M" + (4 + k * 0.66 + i * 0.75) + " " + (19 + k * 0.75 - i * 0.66) + "L" + (20 + k * 0.66 - j * 0.75) + " " + (5 + k * 0.75 + j * 0.66); }, a: [4, 19], b: [20, 5], dir: [0.75, -0.66] },
    { d: function (k, i, j) { return "M" + (4 + i) + " " + (19 + k) + "H" + (12 + k) + "V" + (5 + k) + "H" + (20 - j); }, a: [4, 19], b: [20, 5], dir: [1, 0] }
  ];
  var DASHES = ["", "4 3", "0.1 3.6", "6 3 0.1 3"], SHIFTS = [[0], [-2.5, 2.5], [-4, 0, 4]];
  function head(p, dx, dy, size) { // due trattini che partono dalla punta e tornano indietro
    function side(t) { return (p[0] - size * (dx * 0.82 - t * dy * 0.57)).toFixed(2) + " " + (p[1] - size * (dy * 0.82 + t * dx * 0.57)).toFixed(2); }
    return '<path d="M' + side(1) + "L" + p[0] + " " + p[1] + "L" + side(-1) + '"/>';
  }
  function drawIcons() {
    var chosen = page.querySelector('[data-set="shape"][data-value="' + E.style.shape + '"] svg');
    if (chosen) icoShape.innerHTML = chosen.innerHTML;
    var r = ROUTES[E.routeNow()], arrow = E.arrowNow(), dash = DASHES[E.style.dash], many = E.style.n > 1;
    var size = many ? 7 : 5, cut = many ? 2.5 : 0; // con più linee le punte sono più grandi e le linee si fermano prima
    var out = SHIFTS[E.style.n - 1].map(function (k) {
      return '<path d="' + r.d(k, arrow === 2 ? cut : 0, arrow >= 1 ? cut : 0) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : "") + "/>";
    }).join("");
    if (arrow >= 1) out += head(r.b, r.dir[0], r.dir[1], size);
    if (arrow === 2) out += head(r.a, -r.dir[0], -r.dir[1], size);
    icoLine.innerHTML = out;
  }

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
      if (fly === "cm-fly-grid") b.setAttribute("aria-pressed", E.grid > 0);
    });
    drawIcons();
    var now = {
      shape: current(nodes, "shape", E.style.shape), f: current(nodes, "f", E.style.f), b: current(nodes, "b", E.style.b), i: current(nodes, "i", E.style.i), s: current(nodes, "s", E.style.s),
      n: current(edges, "n", E.style.n), dash: current(edges, "dash", E.style.dash), arrow: current(edges, "arrow", E.arrowNow()), route: current(edges, "route", E.routeNow()),
      pos: current(groups, "pos", null), always: current(groups, "always", null)
    };
    styleBtns.forEach(function (b) {
      var prop = b.getAttribute("data-set"), v = b.getAttribute("data-value");
      if (prop === "grid") b.setAttribute("aria-checked", E.grid === +v);
      else if (prop === "f") b.setAttribute("aria-checked", now.f === v);
      else if (prop === "b" || prop === "i") {
        // spento (ma ancora sotto il mouse, per la spiegazione) se anche solo uno dei caratteri scelti non ha grassetto o corsivo
        var CF = window.TFS_CM_FONTS, used = nodes.length ? nodes.map(function (n) { return n.f; }) : [E.style.f];
        var can = used.every(function (f) { return prop === "b" ? CF.bold(f, true) : CF.italic(f, true); });
        b.setAttribute("aria-disabled", can ? "false" : "true");
        b.setAttribute("aria-pressed", can && now[prop] === true);
      }
      else b.setAttribute("aria-checked", prop === "always" ? now.always === (v === "1") : String(now[prop]) === v);
      if (prop === "pos" || prop === "always") b.disabled = !groups.length;
    });
    sizeBar.set(now.s);
    var fold = document.getElementById("cm-fold-name");
    if (fold) fold.textContent = E.t(groups.length && groups.every(function (q) { return q.closed; }) ? "cm.open" : "cm.close");
    Array.prototype.forEach.call(E.exBox.children, function (b, i) { b.setAttribute("aria-checked", E.doc.ex === i); });
    E.nameRow(E.exBox);
    help.textContent = !E.isFull() ? E.t("cm.helpView") : E.t(E.tool === "shape" ? "cm.helpShape" : E.tool === "line" ? "cm.helpDrawLine" : E.tool === "move" ? "cm.helpMove" : "cm.helpSelect");
  }
  E.refresh = refresh;
})();
