/* Banco di lavoro: le barre che dividono le due metà del pannello. Grandezza (nove tacche, una per sezione),
   densità (boschi, alberi e paludi) e colore del regno (quindici). */

(function () {
  "use strict";
  if (window.TFS_DEVICE.isMobile && !window.TFS_DEVICE.isPhone) return; // PC e versione verticale (phone.js)

  var M = window.TFS_MAP, E = window.TFS_MAP_ED;
  var DENSITY = ["one", "low", "mid", "high"], DENSITY_KEY = { one: "mg.scatter.one", low: "mg.scatter.low", mid: "mg.scatter.mid", high: "mg.scatter.high" };
  // i colori dei regni nell'ordine della barra: [numero sulla mappa, chiave del nome]; le tinte sono in regions.js
  var COLORS = [[11, "vBordeaux"], [1, "vRed"], [6, "vOrange"], [3, "vGold"], [12, "vLime"], [4, "vGreen"], [7, "vTeal"], [13, "vAzure"],
    [2, "vBlue"], [14, "vIndigo"], [5, "vPurple"], [8, "vPink"], [9, "vBrown"], [10, "vGray"], [15, "vBlack"]];
  var bars = Array.prototype.slice.call(document.querySelectorAll("#mg-panel .mg__bar"));

  function off(bar) { return bar.getAttribute("aria-disabled") === "true"; }

  bars.forEach(function (bar) {
    bar.addEventListener("input", function () {
      var o = E.opts();
      if (off(bar)) return paint();
      if (bar.hasAttribute("data-size")) {
        o["size_" + bar.getAttribute("data-size")] = bar.value;
      } else if (bar.hasAttribute("data-density")) {
        o.density = DENSITY[+bar.value];
      } else {
        o.v_realm = "r" + COLORS[+bar.value][0];
        if (o.realmMode === "remove") o.realmMode = "smart";
      }
      E.refresh();
      E.save();
    });
  });

  function paint() {
    var o = E.opts();
    bars.forEach(function (bar) {
      var said;
      if (bar.hasAttribute("data-size")) {
        bar.value = o["size_" + bar.getAttribute("data-size")];
        said = bar.value + " / " + bar.max;
      } else if (bar.hasAttribute("data-density")) {
        bar.value = String(Math.max(0, DENSITY.indexOf(o.density)));
        said = window.TFS_T(DENSITY_KEY[DENSITY[+bar.value]]);
        bar.setAttribute("aria-disabled", E.seeded(o.tool) ? "false" : "true");
      } else {
        var i = 0;
        COLORS.forEach(function (c, j) { if ("r" + c[0] === o.v_realm) i = j; });
        bar.value = String(i);
        said = window.TFS_T("mg." + COLORS[i][1]);
      }
      bar.setAttribute("aria-valuetext", said);
    });
  }
  // la rotellina: con Ctrl (Cmd) muove la barra della grandezza, con Maiusc quella della densità o del colore
  var turned = 0;
  window.addEventListener("wheel", function (e) {
    var ctrl = e.ctrlKey || e.metaKey;
    if (!E.editing() || !(ctrl || e.shiftKey)) return;
    e.preventDefault(); // niente zoom o scorrimento del browser
    turned += (e.deltaY || e.deltaX) * (e.deltaMode ? 40 : 1); // con Maiusc certi browser passano lo scatto su X
    if (Math.abs(turned) < 40) return; // i trackpad mandano tanti scatti piccoli
    var up = turned < 0 ? 1 : -1;
    turned = 0;
    var bar = document.querySelector("#mg-panel .mg__bars.is-shown " + (ctrl ? "[data-size]" : ":is([data-density], [data-color])"));
    if (!bar || off(bar)) return;
    var next = Math.max(+bar.min || 0, Math.min(+bar.max, +bar.value + up));
    if (next === +bar.value) return;
    bar.value = String(next);
    bar.dispatchEvent(new Event("input", { bubbles: true }));
  }, { passive: false, capture: true });
  M.docked.push(paint);
  if (E.world()) paint();
})();
