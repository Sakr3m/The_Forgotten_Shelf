/* Logica del menu principale: i pulsanti portano alle pagine definite in config.js */

(function () {
  var pages = window.TFS_CONFIG.pages;
  var buttons = document.querySelectorAll(".menu-button");

  Array.prototype.forEach.call(buttons, function (button) {
    button.addEventListener("click", function () {
      var target = pages[button.dataset.page];
      // pagina non ancora costruita: nessuna azione
      if (target) window.location.href = target;
    });
  });
})();

/* Il menu è nascosto finché non si clicca: il browser non scaricherebbe il font prima di mostrarlo e
   ci sarebbe un attimo col font sbagliato. Lo si scarica in anticipo, per i caratteri della lingua attuale. */
(function () {
  var menu = document.getElementById("menu");
  function preload() {
    if (!document.fonts || !document.fonts.load) return;
    var text = Array.prototype.map
      .call(menu.querySelectorAll(".menu-button__text"), function (el) { return el.textContent; })
      .join(" ");
    document.fonts.load('700 20px "Cormorant Garamond"', text);
    // giapponese, cinese, coreano: si scarica solo il font della lingua attuale
    var lang = (document.documentElement.lang || "").toLowerCase().slice(0, 2);
    var cjk = { ja: "JP", zh: "SC", ko: "KR" }[lang];
    if (cjk) document.fonts.load('700 20px "TFS Serif ' + cjk + '"', text);
  }
  preload();
  new MutationObserver(preload).observe(menu, { subtree: true, childList: true, characterData: true });
})();

/* Centratura verticale del testo. Font diversi (soprattutto quelli per giapponese, cinese e coreano) hanno
   metriche diverse: il testo finirebbe un po' sopra o sotto il centro. Si misura dove cade davvero l'ingombro
   di una lettera di riferimento (con il font realmente usato dal browser) e si sposta il testo di conseguenza. */
(function () {
  var menu = document.getElementById("menu");
  var ctx = document.createElement("canvas").getContext("2d");
  var observer;

  function reference() {
    var lang = (document.documentElement.lang || "").toLowerCase();
    if (lang.indexOf("ja") === 0 || lang.indexOf("zh") === 0) return "\u56fd"; // 国
    if (lang.indexOf("ko") === 0) return "\ud55c"; // 한
    return "H"; // latino e cirillico: altezza delle maiuscole
  }

  function center() {
    if (menu.hidden || !ctx) return;
    var ref = reference();
    Array.prototype.forEach.call(menu.querySelectorAll(".menu-button"), function (button) {
      var text = button.querySelector(".menu-button__text");
      text.style.top = "0px";
      var probe = document.createElement("span");
      probe.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
      text.appendChild(probe);
      var baseline = probe.getBoundingClientRect().bottom; // dove sta davvero la linea di base
      text.removeChild(probe);
      var cs = getComputedStyle(text);
      ctx.font = cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
      var m = ctx.measureText(ref);
      var inkCenter = baseline - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
      var box = button.getBoundingClientRect();
      var shift = (box.top + box.bottom) / 2 - inkCenter;
      text.style.top = Math.round(shift * 2) / 2 + "px"; // a passi di mezzo pixel
    });
    if (observer) observer.takeRecords(); // ignora le modifiche fatte da questa stessa funzione
  }

  observer = new MutationObserver(center);
  observer.observe(menu, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["hidden"]
  });
  document.documentElement && new MutationObserver(center).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"]
  });
  window.addEventListener("resize", center);
  if (document.fonts) {
    document.fonts.addEventListener("loadingdone", center);
    document.fonts.ready.then(center);
  }
})();
