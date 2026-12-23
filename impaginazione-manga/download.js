/* Impaginazione manga: scarica le immagini. Una tavola esce come PNG, più tavole insieme in un archivio ZIP. */
(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var M = window.TFS_MANGA, ED = window.TFS_MANGA_ED;
  function el(id) { return document.getElementById(id); }
  function t(key) { return (window.TFS_T && window.TFS_T(key)) || key; }
  var box = el("im-dl"), list = el("im-dl-pages"), go = el("im-dl-go"), pick = el("im-dl-pick");
  var chosen = {}, busy = false;

  function png(n) {
    var pg = ED.project().pages[n];
    // prima si aspetta che i caratteri dei balloon ci siano tutti
    return Promise.resolve(window.TFS_MANGA_FONTS.load(pg.balloons)).then(function () {
      var c = document.createElement("canvas");
      c.width = M.W * 2;
      c.height = M.H * 2;
      var g = c.getContext("2d");
      g.scale(2, 2);
      M.page(g, pg, { images: ED.images });
      return new Promise(function (done, fail) {
        c.toBlob(function (blob) { if (blob) done(blob); else fail(new Error("png")); });
      });
    });
  }

  function save(pages) {
    if (busy || !pages.length) return;
    if (pages.length === 1) {
      close();
      png(pages[0]).then(function (blob) { window.TFS_MANGA_SAVEAS(blob, "manga-" + (pages[0] + 1) + ".png"); });
      return;
    }
    busy = true;
    el("im-dl-size").textContent = t("mm.dlWait");
    var files = [];
    // una alla volta, per non riempire la memoria di tele
    pages.reduce(function (before, n) {
      return before.then(function () { return png(n); }).then(function (blob) { return blob.arrayBuffer(); }).then(function (data) {
        files.push({ name: "manga-" + String(n + 1).padStart(3, "0") + ".png", data: new Uint8Array(data) });
      });
    }, Promise.resolve()).then(function () {
      window.TFS_MANGA_SAVEAS(window.TFS_ZIP(files), "manga.zip");
      busy = false;
      close();
    }, function () {
      busy = false;
      el("im-dl-size").textContent = t("mm.full");
    });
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
