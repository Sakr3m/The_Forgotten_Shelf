/* Impaginatore Manga: scarica le tavole a 150, 300 o 600 DPI, a colori, in grigi o in bianco e nero.
   PNG (una tavola da sola, più tavole in uno ZIP), CBZ per i lettori di fumetti o PDF con tutto il volume. */
(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var M = window.TFS_MANGA, ED = window.TFS_MANGA_ED;
  function el(id) { return document.getElementById(id); }
  function t(key) { return (window.TFS_T && window.TFS_T(key)) || key; }
  var page = el("page"), column = page.querySelector(".im__opts--left"), main = el("im-page-main"), panel = el("im-page-export");
  var toggle = el("im-png"), options = el("im-dl-opts"), choose = el("im-dl-choose"), list = el("im-dl-pages"), go = el("im-dl-go"), pick = el("im-dl-pick");
  var size = el("im-val-dpi"), said = el("im-val-dl"), hovered = null, fading = false;
  var chosen = {}, busy = false;

  // sul tablet niente 600 DPI: una tavola così grande (quasi 30 milioni di punti) non sta in memoria
  if (window.TFS_DEVICE.isTablet) page.querySelector('[data-dl="dpi:600"]').hidden = true;

  // le scelte dello scaricamento. La tavola è larga 188 mm (un B5 con l'abbondanza)
  var set = { dpi: "300", color: "color", format: "png" };
  function image(n, type) {
    var pr = ED.project(), pg = pr.pages[n], k = +set.dpi * 188 / 25.4 / M.W;
    // prima si aspetta che i caratteri dei balloon ci siano tutti
    return Promise.resolve(window.TFS_MANGA_FONTS.load(pg.balloons)).then(function () {
      var c = document.createElement("canvas");
      c.width = Math.round(M.width(pg) * k);
      c.height = Math.round(M.H * k);
      var g = c.getContext("2d");
      g.scale(c.width / M.width(pg), c.height / M.H);
      M.gaps(pr.gx === undefined ? 16 : pr.gx, pr.gy === undefined ? 16 : pr.gy);
      M.page(g, pg, { images: ED.images, bw: pr.bw, layers: pr.layers });
      if (set.color !== "color") recolor(c, set.color === "mono");
      return new Promise(function (done, fail) {
        c.toBlob(function (blob) { if (blob) done({ blob: blob, w: c.width, h: c.height }); else fail(new Error("png")); }, type, 0.92);
      });
    });
  }
  function recolor(c, mono) { // grigi, o nero e bianco puri come in tipografia; a fasce, per non riempire la memoria
    var g = c.getContext("2d");
    for (var y = 0; y < c.height; y += 500) {
      var d = g.getImageData(0, y, c.width, Math.min(500, c.height - y)), p = d.data;
      for (var i = 0; i < p.length; i += 4) {
        var v = p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11;
        if (mono) v = v > 140 ? 255 : 0;
        p[i] = p[i + 1] = p[i + 2] = v;
      }
      g.putImageData(d, 0, y);
    }
  }

  function save(pages) {
    if (busy || !pages.length) return;
    // con più lingue il nome del file dice quale
    var pr = ED.project(), tag = (pr.langs || []).length > 1 ? "-" + pr.lang : "";
    var pdf = set.format === "pdf", type = pdf ? "image/jpeg" : "image/png";
    busy = true;
    said.textContent = t("mm.dlWait");
    var files = [];
    // una alla volta, per non riempire la memoria di tele
    pages.reduce(function (before, n) {
      return before.then(function () { return image(n, type); }).then(function (out) {
        return out.blob.arrayBuffer().then(function (data) {
          files.push({ name: "manga-" + String(n + 1).padStart(3, "0") + ".png", data: new Uint8Array(data), w: out.w, h: out.h });
        });
      });
    }, Promise.resolve()).then(function () {
      if (pdf) window.TFS_MANGA_SAVEAS(window.TFS_PDF(files, +set.dpi), "manga" + tag + ".pdf");
      else if (set.format === "cbz") window.TFS_MANGA_SAVEAS(window.TFS_ZIP(files), "manga" + tag + ".cbz");
      else if (files.length === 1) window.TFS_MANGA_SAVEAS(new Blob([files[0].data], { type: type }), "manga-" + (pages[0] + 1) + tag + ".png");
      else window.TFS_MANGA_SAVEAS(window.TFS_ZIP(files), "manga" + tag + ".zip");
      busy = false;
      said.textContent = "";
    }, function () {
      busy = false;
      said.textContent = t("mm.full");
    });
  }
  function each(q, fn) { Array.prototype.forEach.call(panel.querySelectorAll(q), fn); }
  // quanto viene grande l'immagine della tavola che si sta guardando (la tavola doppia è larga il doppio)
  function pixels(dpi) {
    var pr = ED.project(), pg = pr.pages[pr.page], k = dpi * 188 / 25.4 / M.W;
    return Math.round(M.width(pg) * k) + " \u00d7 " + Math.round(M.H * k) + " px";
  }
  function marks() {
    if (!ED.project()) return;
    each("[data-dl]", function (b) {
      var q = b.getAttribute("data-dl").split(":");
      b.setAttribute("aria-checked", set[q[0]] === q[1]);
    });
    size.textContent = pixels(+(hovered || set.dpi));
  }
  each("[data-dl]", function (b) {
    var q = b.getAttribute("data-dl").split(":"), line = b.parentNode.nextElementSibling;
    b.addEventListener("click", function () { set[q[0]] = q[1]; marks(); });
    // la risoluzione è sempre scritta in pixel; per colore e formato il nome compare al passaggio
    function over(on) {
      if (!ED.project()) return;
      if (q[0] === "dpi") { hovered = on ? q[1] : null; marks(); }
      else line.textContent = on ? b.getAttribute("aria-label") || "" : "";
    }
    b.addEventListener("mouseenter", function () { over(true); });
    b.addEventListener("focus", function () { over(true); });
    b.addEventListener("mouseleave", function () { over(false); });
    b.addEventListener("blur", function () { over(false); });
  });
  [el("im-dl-one"), el("im-dl-all"), pick, go].forEach(function (b) {
    var line = b.parentNode.nextElementSibling;
    function name() { if (!busy) line.textContent = b.getAttribute("aria-label") || ""; }
    function hush() { if (!busy) line.textContent = ""; }
    b.addEventListener("mouseenter", name);
    b.addEventListener("focus", name);
    b.addEventListener("mouseleave", hush);
    b.addEventListener("blur", hush);
  });

  function picked() {
    return ED.project().pages.map(function (pg, n) { return n; }).filter(function (n) { return chosen[n]; });
  }

  // scegliendo le tavole, i loro numeri prendono il posto di risoluzione, colore e formato
  function showPick(on) {
    var p = ED.project();
    pick.setAttribute("aria-pressed", on);
    options.hidden = on;
    choose.hidden = !on;
    if (!on) return;
    chosen = {};
    chosen[p.page] = true;
    list.textContent = "";
    p.pages.forEach(function (pg, n) {
      var b = list.appendChild(document.createElement("button"));
      b.type = "button";
      b.className = "im__pal";
      b.textContent = n + 1;
      b.setAttribute("aria-pressed", n === p.page);
      b.addEventListener("click", function () {
        chosen[n] = !chosen[n];
        b.setAttribute("aria-pressed", !!chosen[n]);
        go.disabled = !picked().length;
      });
    });
    go.disabled = false;
  }

  // l'interruttore: la colonna di sinistra passa dagli esempi allo scaricamento, con una dissolvenza
  toggle.addEventListener("click", function () {
    if (!ED.project() || fading) return;
    var on = panel.hidden;
    fading = true;
    toggle.setAttribute("aria-pressed", on);
    column.classList.add("is-fading");
    window.setTimeout(function () {
      main.hidden = on;
      panel.hidden = !on;
      showPick(false);
      marks();
      void column.offsetWidth;
      column.classList.remove("is-fading");
      fading = false;
    }, 250);
  });
  // cambiando tavola o passando alla doppia, la grandezza in pixel si aggiorna
  ED.onSync(function () { if (!panel.hidden) marks(); });

  el("im-dl-one").addEventListener("click", function () { save([ED.project().page]); });
  el("im-dl-all").addEventListener("click", function () { save(ED.project().pages.map(function (pg, n) { return n; })); });
  pick.addEventListener("click", function () { showPick(choose.hidden); });
  go.addEventListener("click", function () { save(picked()); });
})();
