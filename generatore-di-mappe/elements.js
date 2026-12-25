/* Banco di lavoro, "Aggiungi elementi": due pannelli, artificiali e naturali, ognuno con le sue famiglie (un ventaglio per famiglia)
   e la grandezza; la densità c'è solo tra i naturali. Gli elementi con più versioni (montagna, collina, vulcano, bosco, albero)
   al clic le mostrano nello stesso ventaglio. I ventagli li accende rail-panels.js. */

(function () {
  "use strict";
  if (window.TFS_DEVICE.isMobile) return;

  var M = window.TFS_MAP, E = window.TFS_MAP_ED;
  function all(root, q) { return Array.prototype.slice.call(root.querySelectorAll(q)); }
  var panels = [["built", "mg-build", "mg.addBuilt", "lastBuilt", "village"], ["nature", "mg-nature", "mg.addNature", "lastNature", "mountain"]].map(function (p) {
    var button = document.getElementById(p[1]);
    return { name: p[0], button: button, icon: button.firstElementChild.outerHTML, label: p[2], last: p[3], first: p[4], level: document.getElementById("mg-v-" + p[0]) };
  });
  var families = [];
  panels.forEach(function (p) {
    all(p.level, "[data-opt='tool']").forEach(function (w) {
      families.push({ panel: p, wrap: w, head: w.firstElementChild, own: w.firstElementChild.innerHTML, petals: all(w, ".mg__petal") });
    });
  });
  var scatter = document.getElementById("mg-escatter");
  // le grandezze: naturali, artificiali, pennelli e reti di collegamento (ognuna ricorda la sua)
  var heads = ["mg-esize", "mg-bsize", "mg-escatter", "mg-psize", "mg-lsize"].map(function (id) { return document.getElementById(id); });
  var plain = {};
  heads.forEach(function (head) { plain[head.id] = head.innerHTML; });

  function put(head, icon, text) {
    head.innerHTML = icon + '<span class="mg__lbl" aria-hidden="true">' + text + "</span>";
  }
  // gli elementi restano sempre; di (of) si aggiungono, in un secondo giro più largo, le sue versioni
  function view(f, of) {
    f.petals.forEach(function (b) { var mine = b.getAttribute("data-of"); b.hidden = !!mine && mine !== of; });
  }

  function paint() {
    var o = E.opts(), current = {};
    families.forEach(function (f) {
      var one = null;
      f.petals.forEach(function (b) {
        var kind = b.getAttribute("data-kind");
        var on = b.getAttribute("data-value") === o.tool && (!kind || o["v_" + o.tool] === kind);
        b.setAttribute("aria-pressed", on ? "true" : "false");
        if (on) one = b;
      });
      if (one) current[f.panel.name] = one;
      f.head.setAttribute("aria-pressed", one ? "true" : "false");
      // il pallino di una famiglia mostra l'elemento in mano, se è dei suoi
      if (one) put(f.head, one.firstElementChild.outerHTML, E.text("mg." + o.tool));
      else put(f.head, f.own, E.text(f.head.getAttribute("data-i18n-label")));
    });
    panels.forEach(function (p) {
      var one = current[p.name];
      put(p.button, one ? one.firstElementChild.outerHTML : p.icon, E.text(p.label));
      p.button.classList.toggle("is-on", !!one);
    });
    // la densità resta sempre al suo posto: si accende (e si apre) solo con boschi, alberi e paludi
    scatter.setAttribute("aria-disabled", E.seeded(o.tool) ? "false" : "true");
    heads.forEach(function (head) {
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

  // aprendo un pannello si riprende il suo ultimo elemento usato
  M.pickElem = function (name) {
    var p = panels.filter(function (q) { return q.name === name; })[0], o = E.opts();
    var mine = all(p.level, '[data-opt="tool"] .mg__petal[data-value="' + o[p.last] + '"]:not([data-more])');
    var one = mine.filter(function (b) { var k = b.getAttribute("data-kind"); return !k || k === o["v_" + o[p.last]]; })[0] || mine[0];
    o.tool = one ? o[p.last] : p.first;
    E.refresh();
    E.save();
  };
})();
