/* Scarica la mappa come immagine: lato lungo di 2560, 3840 o 7680 pixel, in JPEG, PNG o PDF. */
(function () {
  "use strict";
  var E = window.TFS_CM;
  if (!E) return; // sul telefono il banco non c'è

  var D = window.TFS_CM_DRAW;
  var page = document.getElementById("page");
  var column = page.querySelector(".cm__opts--left");
  var main = document.getElementById("cm-page-main"), panel = document.getElementById("cm-page-export");
  var toggle = page.querySelector('[data-act="png"]');
  var go = document.getElementById("cm-export-go"), said = go.parentNode.nextElementSibling;
  var fading = false, busy = false;
  var set = { res: "2560", type: "png" };

  // sul tablet la tela più grande (7680 px) supera quello che il dispositivo sa disegnare
  if (window.TFS_DEVICE.isTablet) panel.querySelector('[data-res="7680"]').hidden = true;

  function each(attr, fn) { Array.prototype.forEach.call(panel.querySelectorAll("[data-" + attr + "]"), fn); }

  // quanto verrà grande l'immagine: il lato lungo è quello scelto, l'altro segue la forma della mappa
  function sizeFor(long) {
    var r = E.bounds(), pad = 60;
    var w = r.x2 - r.x1 + pad * 2, h = r.y2 - r.y1 + pad * 2;
    var k = long / Math.max(w, h);
    return { r: r, pad: pad, k: k, w: Math.round(w * k), h: Math.round(h * k) };
  }
  E.exportLabel = function (b) {
    if (!b.hasAttribute("data-res") || !E.doc) return ""; // prima di entrare la mappa non c'è ancora
    var size = sizeFor(+b.getAttribute("data-res"));
    return size.w + " \u00d7 " + size.h + " px";
  };

  function marks() {
    ["res", "type"].forEach(function (key) {
      each(key, function (b) { b.setAttribute("aria-checked", set[key] === b.getAttribute("data-" + key)); });
    });
    E.nameRows();
  }
  ["res", "type"].forEach(function (key) {
    each(key, function (b) {
      b.addEventListener("click", function () {
        set[key] = b.getAttribute("data-" + key);
        said.textContent = "";
        marks();
      });
    });
  });

  // done dice se il dispositivo ce l'ha fatta
  function exportImage(done) {
    var size = sizeFor(+set.res), r = size.r, pad = size.pad, k = size.k;
    var pdf = set.type === "pdf", type = set.type === "png" ? "image/png" : "image/jpeg";
    var name = (E.state.mode === "mind" ? "mind-map" : "concept-map") + "-" + size.w + "x" + size.h;
    try {
      var c = document.createElement("canvas");
      c.width = size.w;
      c.height = size.h;
      var cg = c.getContext("2d");
      cg.fillStyle = D.BG;
      cg.fillRect(0, 0, c.width, c.height);
      // una tela troppo grande per il dispositivo resta vuota senza dire niente: si guarda un pixel
      if (!cg.getImageData(c.width - 1, c.height - 1, 1, 1).data[3]) return done(false);
      cg.setTransform(k, 0, 0, k, (pad - r.x1) * k, (pad - r.y1) * k);
      E.paint(cg, false, null);
      c.toBlob(function (blob) {
        if (!blob) return done(false);
        if (!pdf) {
          E.download(blob, name + (set.type === "png" ? ".png" : ".jpg"));
          return done(true);
        }
        // nel PDF la pagina ha il lato lungo di un foglio A4 (11,69 pollici)
        blob.arrayBuffer().then(function (data) {
          E.download(window.TFS_PDF([{ data: new Uint8Array(data), w: size.w, h: size.h }], Math.max(size.w, size.h) / 11.69), name + ".pdf");
          done(true);
        }, function () { done(false); });
      }, type, 0.92);
    } catch (e) { done(false); }
  }
  go.addEventListener("click", function () {
    if (busy) return;
    busy = true;
    said.textContent = E.t("mg.exportBusy");
    window.setTimeout(function () { // prima si vede l'avviso, poi si disegna
      exportImage(function (ok) {
        busy = false;
        // il messaggio di errore è lungo: va nella riga di aiuto sopra la lavagna
        said.textContent = "";
        if (!ok) {
          document.getElementById("cm-help").textContent = E.t("mg.exportFail");
          window.setTimeout(E.refresh, 4000);
        }
      });
    }, 60);
  });

  // l'interruttore: la colonna di sinistra passa dagli esempi allo scaricamento, 0,25 s in uscita e 0,25 s in entrata
  E.toggleExport = function () {
    if (fading) return;
    var on = panel.hidden;
    fading = true;
    toggle.setAttribute("aria-pressed", on);
    column.classList.add("is-fading");
    window.setTimeout(function () {
      main.hidden = on;
      panel.hidden = !on;
      said.textContent = "";
      marks();
      void column.offsetWidth;
      column.classList.remove("is-fading");
      fading = false;
    }, 250);
  };

  // le scelte partono già accese
  marks();
})();
