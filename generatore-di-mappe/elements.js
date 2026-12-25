/* Banco di lavoro, "Aggiungi elementi": cinque famiglie (ognuna un ventaglio), grandezza e semina. Gli elementi con più
   versioni (collina, vulcano, bosco, albero) al clic le mostrano nello stesso ventaglio. I ventagli li accende rail-panels.js. */

(function () {
  "use strict";
  if (window.TFS_DEVICE.isMobile) return;

  var M = window.TFS_MAP, E = window.TFS_MAP_ED;
  var add = document.getElementById("mg-add"), addIcon = add.firstElementChild.outerHTML;
  function all(root, q) { return Array.prototype.slice.call(root.querySelectorAll(q)); }
  var level = document.getElementById("mg-v-elem");
  var families = all(level, "[data-opt='tool']").map(function (w) {
    return { wrap: w, head: w.firstElementChild, own: w.firstElementChild.innerHTML, petals: all(w, ".mg__petal") };
  });
  var size = document.getElementById("mg-esize"), scatter = document.getElementById("mg-escatter");
  var psize = document.getElementById("mg-psize"); // la grandezza delle altre sezioni: stesso ventaglio
  var lsize = document.getElementById("mg-lsize"); // e quella delle reti di collegamento, con la sua misura a parte
  var plain = { "mg-esize": size.innerHTML, "mg-escatter": scatter.innerHTML, "mg-psize": psize.innerHTML, "mg-lsize": lsize.innerHTML };

  function put(head, icon, text) {
    head.innerHTML = icon + '<span class="mg__lbl" aria-hidden="true">' + text + "</span>";
  }
  // gli elementi restano sempre; di (of) si aggiungono, in un secondo giro più largo, le sue versioni
  function view(f, of) {
    f.petals.forEach(function (b) { var mine = b.getAttribute("data-of"); b.hidden = !!mine && mine !== of; });
  }

  function paint() {
    var o = E.opts(), current = null;
    families.forEach(function (f) {
      var one = null;
      f.petals.forEach(function (b) {
        var kind = b.getAttribute("data-kind");
        var on = b.getAttribute("data-value") === o.tool && (!kind || o["v_" + o.tool] === kind);
        b.setAttribute("aria-pressed", on ? "true" : "false");
        if (on) one = b;
      });
      if (one) current = one;
      f.head.setAttribute("aria-pressed", one ? "true" : "false");
      // il pallino di una famiglia mostra l'elemento in mano, se è dei suoi
      if (one) put(f.head, one.firstElementChild.outerHTML, E.text("mg." + o.tool));
      else put(f.head, f.own, E.text(f.head.getAttribute("data-i18n-label")));
    });
    put(add, current ? current.firstElementChild.outerHTML : addIcon, E.text("mg.add"));
    add.classList.toggle("is-on", !!current);
    // la densità resta sempre al suo posto: spenta (e non si apre) con gli elementi che si piazzano uno alla volta
    scatter.setAttribute("aria-disabled", E.seeded(o.tool) ? "false" : "true");
    [size, scatter, psize, lsize].forEach(function (head) {
      var on = head.parentNode.querySelector('[aria-checked="true"]');
      put(head, on ? on.firstElementChild.outerHTML : plain[head.id], E.text(head.getAttribute("data-i18n-label")));
    });
  }
  M.docked.push(paint);

  families.forEach(function (f) {
    f.petals.forEach(function (b) {
      b.addEventListener("click", function () {
        var kind = b.getAttribute("data-kind");
        if (kind) E.opts()["v_" + b.getAttribute("data-value")] = kind; // prima che il pannello prenda lo strumento
        view(f, b.getAttribute("data-more") || "");
      });
    });
    // richiuso il ventaglio, si riparte dagli elementi
    new MutationObserver(function () {
      if (f.head.getAttribute("aria-expanded") !== "true") view(f, "");
    }).observe(f.head, { attributes: true, attributeFilter: ["aria-expanded"] });
  });

  // aprendo "Aggiungi elementi" si riprende l'ultimo usato
  M.pickElem = function () {
    var o = E.opts();
    if (M.STAMPS.indexOf(o.tool) >= 0 && o.tool !== "bridge") return;
    var mine = all(level, '[data-opt="tool"] .mg__petal[data-value="' + o.lastElem + '"]');
    var one = mine.filter(function (b) { var k = b.getAttribute("data-kind"); return !k || k === o["v_" + o.lastElem]; })[0] || mine[0];
    if (!one) { o.lastElem = "mountain"; one = level.querySelector('.mg__petal[data-value="mountain"]'); } // i ponti ora stanno nelle reti
    o.tool = o.lastElem;
    E.refresh();
    E.save();
  };
})();
