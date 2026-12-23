/* Impaginazione manga: scarica la tavola, salva e riapre il progetto, ricomincia da capo. */
(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var M = window.TFS_MANGA, ED = window.TFS_MANGA_ED;
  var file = document.getElementById("im-file");

  function download(blob, name) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  document.getElementById("im-png").addEventListener("click", function () {
    var p = ED.project();
    if (!p) return;
    // prima si aspetta che i caratteri dei balloon ci siano tutti
    Promise.resolve(window.TFS_MANGA_FONTS.load(p.pages[p.page].balloons)).then(function () {
      var c = document.createElement("canvas");
      c.width = M.W * 2;
      c.height = M.H * 2;
      var g = c.getContext("2d");
      g.scale(2, 2);
      M.page(g, p.pages[p.page], { images: ED.images });
      c.toBlob(function (blob) { download(blob, "manga-" + (p.page + 1) + ".png"); });
    });
  });

  document.getElementById("im-save").addEventListener("click", function () {
    var p = ED.project();
    if (!p) return;
    var used = JSON.stringify(p), data = {};
    Object.keys(ED.assets).forEach(function (id) { if (used.indexOf('"' + id + '"') >= 0) data[id] = ED.assets[id]; });
    download(new Blob([JSON.stringify({ project: p, assets: data })], { type: "application/json" }), "manga.json");
  });

  // Un file scelto dal visitatore si ricostruisce campo per campo: passa solo quello che ha la forma giusta
  function num(n) { if (typeof n !== "number" || !isFinite(n)) throw new Error("file"); return n; }
  function pt(q) { return [num(q[0]), num(q[1])]; }
  function check(d) {
    var src = d.project, assets = {};
    if (!src || src.app !== "tfs-manga" || !src.pages.length || src.pages.length > 100) throw new Error("file");
    Object.keys(d.assets || {}).forEach(function (id) {
      var v = d.assets[id];
      if (/^[a-z0-9]+$/.test(id) && typeof v === "string" && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(v)) assets[id] = v;
    });
    var pages = src.pages.map(function (pg) {
      var out = {
        panels: pg.panels.filter(function (p) { return p.pts.length >= 3; }).map(function (p) {
          var out = { pts: p.pts.map(pt) };
          if (p.img && assets[p.img.id]) out.img = { id: p.img.id, x: num(p.img.x), y: num(p.img.y), s: num(p.img.s), flip: !!p.img.flip };
          return out;
        }),
        strokes: pg.strokes.filter(function (s) { return M.BRUSHES.indexOf(s.c) >= 0; }).map(function (s) {
          var st = { c: s.c, w: num(s.w), p: s.p.map(function (q) { return [num(q[0]), num(q[1]), num(q[2])]; }) };
          if (/^#[0-9a-f]{6}$/.test(s.k)) st.k = s.k;
          return st;
        }),
        balloons: pg.balloons.filter(function (b) { return M.BALLOONS.indexOf(b.type) >= 0; }).map(function (b) {
          var out = { type: b.type, x: num(b.x), y: num(b.y), w: num(b.w), h: num(b.h), size: num(b.size), text: String(b.text).slice(0, 400) };
          if (window.TFS_MANGA_FONTS.valid(b.f)) out.f = b.f;
          if (M.TAILED.indexOf(b.type) >= 0) out.tail = pt(b.tail);
          return out;
        })
      };
      if (pg.custom) out.custom = true;
      if (M.NAMES.indexOf(pg.ex) >= 0) out.ex = pg.ex;
      return out;
    });
    var page = Math.max(0, Math.min(pages.length - 1, src.page | 0));
    return { project: { app: "tfs-manga", v: 1, rtl: !!src.rtl, page: page, pages: pages }, assets: assets };
  }

  document.getElementById("im-open").addEventListener("click", function () { file.value = ""; file.click(); });
  file.addEventListener("change", function () {
    var f = file.files[0];
    if (!f || f.size > 200 * 1024 * 1024) return;
    f.text().then(function (s) {
      var d = check(JSON.parse(s));
      ED.confirm(function () { ED.replace(d.project, d.assets); });
    }).catch(function () {
      document.getElementById("im-note").textContent = (window.TFS_T && window.TFS_T("mm.badFile")) || "?";
    });
  });

  document.getElementById("im-new").addEventListener("click", function () {
    if (ED.project()) ED.confirm(function () { ED.replace(ED.blank(), {}); });
  });
})();
