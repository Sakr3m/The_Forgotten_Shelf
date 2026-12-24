/* Impaginazione manga: scarica le tavole a 150, 300 o 600 DPI, a colori, in grigi o in bianco e nero.
   PNG (una tavola da sola, più tavole in uno ZIP), CBZ per i lettori di fumetti o PDF con tutto il volume. */
(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var M = window.TFS_MANGA, ED = window.TFS_MANGA_ED;
  function el(id) { return document.getElementById(id); }
  function t(key) { return (window.TFS_T && window.TFS_T(key)) || key; }
  var box = el("im-dl"), list = el("im-dl-pages"), go = el("im-dl-go"), pick = el("im-dl-pick");
  var chosen = {}, busy = false;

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
    var pdf = set.format === "pdf", type = pdf ? "image/jpeg" : "image/png";
    busy = true;
    el("im-dl-size").textContent = t("mm.dlWait");
    var files = [];
    // una alla volta, per non riempire la memoria di tele
    pages.reduce(function (before, n) {
      return before.then(function () { return image(n, type); }).then(function (out) {
        return out.blob.arrayBuffer().then(function (data) {
          files.push({ name: "manga-" + String(n + 1).padStart(3, "0") + ".png", data: new Uint8Array(data), w: out.w, h: out.h });
        });
      });
    }, Promise.resolve()).then(function () {
      if (pdf) window.TFS_MANGA_SAVEAS(window.TFS_PDF(files, +set.dpi), "manga.pdf");
      else if (set.format === "cbz") window.TFS_MANGA_SAVEAS(window.TFS_ZIP(files), "manga.cbz");
      else if (files.length === 1) window.TFS_MANGA_SAVEAS(new Blob([files[0].data], { type: type }), "manga-" + (pages[0] + 1) + ".png");
      else window.TFS_MANGA_SAVEAS(window.TFS_ZIP(files), "manga.zip");
      busy = false;
      close();
    }, function () {
      busy = false;
      el("im-dl-size").textContent = t("mm.full");
    });
  }
  Array.prototype.forEach.call(box.querySelectorAll("[data-dl]"), function (b) {
    b.addEventListener("click", function () {
      var q = b.getAttribute("data-dl").split(":");
      set[q[0]] = q[1];
      marks();
    });
  });
  function marks() {
    Array.prototype.forEach.call(box.querySelectorAll("[data-dl]"), function (b) {
      var q = b.getAttribute("data-dl").split(":");
      b.setAttribute("aria-pressed", set[q[0]] === q[1]);
    });
    var k = +set.dpi * 188 / 25.4 / M.W, pg = ED.project().pages[ED.project().page];
    el("im-dl-size").textContent = Math.round(M.width(pg) * k) + " × " + Math.round(M.H * k) + " px";
  }

  function picked() {
    return ED.project().pages.map(function (pg, n) { return n; }).filter(function (n) { return chosen[n]; });
  }

  function close() {
    if (busy) return;
    box.hidden = true;
    el("im-png").focus({ preventScroll: true });
  }

  function open() {
    window.setTimeout(marks, 0);
    var p = ED.project();
    if (!p) return;
    if (p.pages.length === 1) return save([0]); // con una tavola sola non c'è niente da scegliere
    chosen = {};
    chosen[p.page] = true;
    list.textContent = "";
    p.pages.forEach(function (pg, n) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "im__pal";
      b.textContent = n + 1;
      b.setAttribute("aria-pressed", n === p.page);
      b.addEventListener("click", function () {
        chosen[n] = !chosen[n];
        b.setAttribute("aria-pressed", !!chosen[n]);
        go.disabled = !picked().length;
      });
      list.appendChild(b);
    });
    list.hidden = go.hidden = true;
    go.disabled = false;
    pick.setAttribute("aria-expanded", "false");
    el("im-dl-size").textContent = "PNG " + M.W * 2 + " \u00d7 " + M.H * 2;
    box.hidden = false;
    el("im-dl-one").focus({ preventScroll: true });
  }

  el("im-png").addEventListener("click", open);
  el("im-dl-one").addEventListener("click", function () { save([ED.project().page]); });
  el("im-dl-all").addEventListener("click", function () { save(ED.project().pages.map(function (pg, n) { return n; })); });
  pick.addEventListener("click", function () {
    var show = list.hidden;
    list.hidden = go.hidden = !show;
    pick.setAttribute("aria-expanded", show);
  });
  go.addEventListener("click", function () { save(picked()); });
  el("im-dl-close").addEventListener("click", close);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !box.hidden) close(); });
})();
