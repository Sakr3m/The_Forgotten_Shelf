/* Impaginatore Manga: salva e riapre il progetto, ricomincia da capo (le immagini si scaricano con download.js). */
(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var M = window.TFS_MANGA, ED = window.TFS_MANGA_ED;
  var file = document.getElementById("im-file");

  window.TFS_MANGA_SAVEAS = download; // serve anche a download.js
  function download(blob, name) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  document.getElementById("im-save").addEventListener("click", function () {
    var p = ED.project();
    if (!p) return;
    var used = JSON.stringify(p), data = {};
    Object.keys(ED.assets).forEach(function (id) { if (used.indexOf('"' + id + '"') >= 0) data[id] = ED.assets[id]; });
    download(new Blob([JSON.stringify({ project: p, assets: data })], { type: "application/json" }), "manga.json");
  });

  var LANG = /^[a-z]{2}(-[A-Z0-9a-z]{2,3})?$/;
  // Un file scelto dal visitatore si ricostruisce campo per campo: passa solo quello che ha la forma giusta
  function num(n) { if (typeof n !== "number" || !isFinite(n)) throw new Error("file"); return n; }
  function pt(q) { return [num(q[0]), num(q[1])]; }
  function level(n) { return Math.max(0, Math.min(4, Math.round(num(n) * 2) / 2)); }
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
          var P = window.TFS_MANGA_PRO;
          if (p.img && assets[p.img.id]) {
            out.img = { id: p.img.id, x: num(p.img.x), y: num(p.img.y), s: num(p.img.s), flip: !!p.img.flip };
            if (P.PHOTO.indexOf(p.img.mode) >= 0) out.img.mode = p.img.mode;
            if (p.img.out) out.img.out = true;
            if (p.img.r) out.img.r = num(p.img.r);
          }
          if (p.bleed) out.bleed = true;
          if (typeof p.note === "string" && p.note) out.note = p.note.slice(0, 400);
          if (p.nb) out.nb = true;
          if (p.tone && P.TONES.indexOf(p.tone.k) >= 0) out.tone = { k: p.tone.k, d: level(p.tone.d) };
          if (p.fx && P.FX.indexOf(p.fx.k) >= 0) out.fx = { k: p.fx.k, x: num(p.fx.x), y: num(p.fx.y), a: num(p.fx.a), d: level(p.fx.d), s: num(p.fx.s) };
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
          if (M.TAILED.indexOf(b.type) >= 0) {
            out.tail = pt(b.tail);
            if (b.tails) out.tails = b.tails.slice(0, 3).map(pt);
          }
          ["r", "lh", "out"].forEach(function (k) { if (b[k] !== undefined) out[k] = num(b[k]); });
          Object.keys(b.tx || {}).forEach(function (code) {
            if (LANG.test(code)) (out.tx = out.tx || {})[code] = String(b.tx[code]).slice(0, 400);
          });
          if (b.join) out.join = true;
          if (b.vert) out.vert = true;
          return out;
        })
      };
      if (pg.custom) out.custom = true;
      if (pg.wide) out.wide = true;
      if (M.NAMES.indexOf(pg.ex) >= 0) out.ex = pg.ex;
      return out;
    });
    var page = Math.max(0, Math.min(pages.length - 1, src.page | 0));
    var project = { app: "tfs-manga", v: 1, rtl: !!src.rtl, page: page, pages: pages };
    ["gx", "gy", "bw"].forEach(function (k) { if (src[k] !== undefined) project[k] = Math.max(0, Math.min(60, num(src[k]))); });
    var langs = (src.langs || []).filter(function (c) { return LANG.test(c); }).slice(0, 6);
    if (langs.length) {
      project.langs = langs;
      project.lang = langs.indexOf(src.lang) >= 0 ? src.lang : langs[0];
    }
    if (src.layers) {
      project.layers = {};
      ["img", "tone", "ink", "text"].forEach(function (k) { if (src.layers[k] === 1 || src.layers[k] === 2) project.layers[k] = src.layers[k]; });
    }
    return { project: project, assets: assets };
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
})();
