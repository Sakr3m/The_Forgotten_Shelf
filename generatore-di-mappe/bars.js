/* Banco di lavoro: le barre che dividono le due metà del pannello. Grandezza (nove tacche, una per sezione),
   densità (boschi, alberi e paludi) e colore del regno (quindici). */

(function () {
  "use strict";
  if (window.TFS_DEVICE.isMobile) return;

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
  M.docked.push(paint);
  if (E.world()) paint();
})();
