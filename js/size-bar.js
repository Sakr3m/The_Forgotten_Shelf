/* La barra della grandezza del testo (generatore di mappe e mappe concettuali): sei tacche, da 10 a 400 pixel. Stile in css/size-bar.css. */
(function () {
  "use strict";
  var STEPS = [10, 25, 50, 100, 200, 400];

  // la tacca più vicina a una misura qualsiasi (le mappe di prima hanno misure intermedie)
  function index(px) {
    var best = 0;
    STEPS.forEach(function (v, i) { if (Math.abs(Math.log(v / px)) < Math.abs(Math.log(STEPS[best] / px))) best = i; });
    return best;
  }

  // riempie il riquadro; onPick riceve i pixel quando la scelta è fatta
  function make(box, onPick) {
    var range = document.createElement("input");
    range.type = "range";
    range.className = "sizebar__range";
    range.min = "0";
    range.max = String(STEPS.length - 1);
    range.step = "1";
    box.appendChild(range);
    var ticks = box.appendChild(document.createElement("div"));
    ticks.className = "sizebar__ticks";
    ticks.setAttribute("aria-hidden", "true");
    var names = STEPS.map(function (v) {
      var b = ticks.appendChild(document.createElement("button"));
      b.type = "button";
      b.tabIndex = -1;
      b.className = "sizebar__tick";
      b.textContent = String(v);
      b.addEventListener("click", function () { pick(v); });
      return b;
    });
    function show(i) {
      range.setAttribute("aria-valuetext", STEPS[i] + " px");
      names.forEach(function (b, j) { b.classList.toggle("is-on", j === i); });
    }
    function set(px) {
      if (!px) return names.forEach(function (b) { b.classList.remove("is-on"); }); // scelte diverse: nessuna tacca accesa
      range.value = String(index(px));
      show(index(px));
    }
    function pick(px) { set(px); onPick(px); }
    range.addEventListener("input", function () { show(+range.value); });
    range.addEventListener("change", function () { pick(STEPS[+range.value]); });
    return { set: set, range: range };
  }

  window.TFS_SIZEBAR = { STEPS: STEPS, make: make };
})();
