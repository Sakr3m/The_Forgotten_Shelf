/* Impaginatore Manga: il lavoro sull'albo intero. Testi in più lingue, controllo stampa, tante immagini insieme,
   schizzi (e note) da dare a un'IA e da rimettere poi al loro posto. */
(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var M = window.TFS_MANGA, ED = window.TFS_MANGA_ED, F = window.TFS_MANGA_FONTS;
  var NAMES = {
    it: "Italiano", "en-US": "English (US)", "en-GB": "English (UK)", es: "Español", "es-419": "Español (LAT)",
    fr: "Français", de: "Deutsch", pt: "Português", pl: "Polski", ru: "Русский", tr: "Türkçe",
    ja: "日本語", ko: "한국어", "zh-CN": "简体中文", "zh-TW": "繁體中文"
  };
  var MAX_LANGS = 6, UNIT_MM = 188 / M.W; // la tavola è larga 188 mm: un B5 con 3 mm di abbondanza
  function el(id) { return document.getElementById(id); }
  function t(key) { return (window.TFS_T && window.TFS_T(key)) || key; }
  function node(tag, cls, text, parent) {
    var n = document.createElement(tag);
    if (tag === "button") n.type = "button";
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function checking() { return el("im-o-check").getAttribute("aria-pressed") === "true"; }

  // ---------- la finestra delle lingue, delle frasi e delle note ----------
  var box = el("im-words"), body = el("im-words-body"), del = el("im-words-del");
  function openBox(title, kind) {
    body.textContent = "";
    body.className = "im__words im__words--" + kind;
    el("im-words-title").textContent = title;
    del.hidden = true;
    box.hidden = false;
  }
  function closeBox() { box.hidden = true; body.textContent = ""; }
  el("im-words-close").addEventListener("click", closeBox);
  // finché è aperta i tasti restano qui (Annulla, Canc e le frecce non toccano la tavola)
  document.addEventListener("keydown", function (e) {
    if (box.hidden) return;
    e.stopImmediatePropagation();
    if (e.key === "Escape") closeBox();
  }, true);

  // ---------- lingue ----------
  function languages() {
    var p = ED.project();
    if (!p.langs) { // la prima è quella del sito: i testi già scritti sono in quella
      var ui = document.documentElement.lang;
      p.lang = NAMES[ui] ? ui : "en-US";
      p.langs = [p.lang];
    }
    return p.langs;
  }
  var shown = "";
  function paintLangs() {
    var list = languages(), key = list.join() + "|" + ED.project().lang, host = el("im-langs");
    if (key === shown) return;
    shown = key;
    host.textContent = "";
    list.forEach(function (code) {
      var b = node("button", "im__box", NAMES[code], host);
      b.lang = code;
      b.setAttribute("data-lang", code);
      b.setAttribute("aria-pressed", code === ED.project().lang);
      b.addEventListener("click", function () { ED.setLang(code); });
    });
    el("im-lang-add").disabled = list.length >= MAX_LANGS;
  }
  el("im-lang-add").addEventListener("click", function () {
    if (!ED.project()) return;
    openBox(t("mm.langAdd"), "grid");
    Object.keys(NAMES).forEach(function (code) {
      var b = node("button", "im__box", NAMES[code], body);
      b.lang = code;
      b.disabled = languages().indexOf(code) >= 0;
      b.addEventListener("click", function () {
        languages().push(code);
        ED.setLang(code);
        ED.save();
        closeBox();
        ED.sync();
      });
    });
  });
  // tutte le frasi dell'albo: a sinistra come sono nella prima lingua, a destra quella in vista, da scrivere
  el("im-lang-all").addEventListener("click", function () {
    var p = ED.project();
    if (!p) return;
    var base = languages()[0], any = false;
    openBox(t("mm.langAll") + " · " + NAMES[p.lang], "list");
    p.pages.forEach(function (pg, n) {
      var recorded = false;
      pg.balloons.forEach(function (b) {
        any = true;
        var row = node("label", "im__phrase", undefined, body);
        node("span", "im__where", t("mm.page") + " " + (n + 1), row);
        if (p.lang !== base) node("span", "im__orig", b.tx && b.tx[base] !== undefined ? b.tx[base] : b.text, row);
        var area = node("textarea", "im__say", undefined, row);
        area.rows = 3;
        area.maxLength = 400;
        area.value = b.text;
        area.addEventListener("input", function () {
          if (!recorded) { ED.history(n); recorded = true; } // un solo Annulla per tavola
          b.text = area.value;
          ED.save(); ED.redraw();
        });
      });
    });
    if (!any) node("p", "im__none", t("mm.noPhrases"), body);
    // si può togliere la lingua in vista, se non è la prima
    del.hidden = p.lang === base;
  });
  del.addEventListener("click", function () {
    var p = ED.project(), gone = p.lang, list = languages();
    if (gone === list[0]) return;
    closeBox();
    ED.confirm(function () {
      ED.setLang(list[0]);
      p.pages.forEach(function (pg) {
        pg.balloons.forEach(function (b) {
          if (!b.tx) return;
          delete b.tx[gone];
          if (!Object.keys(b.tx).length) delete b.tx;
        });
      });
      list.splice(list.indexOf(gone), 1);
      ED.save(); ED.sync();
    });
  });

  // ---------- controllo stampa: tutto l'albo, nella lingua in vista ----------
  var ruler = document.createElement("canvas").getContext("2d");
  function check() {
    var p = ED.project(), out = [];
    function add(page, kind, x, y, pick) {
      var w = M.width(p.pages[page]);
      out.push({ page: page, kind: kind, pick: pick, n: out.length + 1,
        x: Math.max(30, Math.min(w - 30, x)), y: Math.max(30, Math.min(M.H - 30, y)) });
    }
    p.pages.forEach(function (pg, n) {
      var w = M.width(pg);
      pg.panels.forEach(function (q) {
        var r = M.bounds(q.pts), im = q.img && ED.images[q.img.id];
        // sotto i 200 DPI in stampa si vedono i quadretti
        if (im && im.naturalWidth && 25.4 / (UNIT_MM * q.img.s) < 200) add(n, "mm.pRes", r.x + r.w / 2, r.y + r.h / 2, { panel: q });
        // una vignetta senza "al vivo" che arriva sul taglio viene mozzata
        if (!q.bleed && (r.x < 25 || r.y < 25 || r.x + r.w > w - 25 || r.y + r.h > M.H - 25)) add(n, "mm.pTrim", r.x + r.w, r.y, { panel: q });
      });
      pg.balloons.forEach(function (b) {
        var sound = b.type === "sfx" || b.type === "impact", flat = b.type === "box" || b.type === "dark";
        var scale = F.find(b).s || 1;
        if (b.size * scale * UNIT_MM / 0.3528 < 9) add(n, "mm.pSmall", b.x, b.y, { balloon: b });
        if (!sound && !b.vert) {
          ruler.font = F.font(b);
          var lines = M.wrap(ruler, b.text, b.w * (flat ? 0.92 : 0.78));
          var wide = Math.max.apply(null, lines.map(function (l) { return ruler.measureText(l).width; }));
          if (lines.length * b.size * (b.lh || 1.15) > b.h * (flat ? 1 : 0.9) || wide > b.w * 0.95) add(n, "mm.pOver", b.x + b.w / 2, b.y, { balloon: b });
        }
        if (!sound && (b.x - b.w / 2 < 50 || b.y - b.h / 2 < 50 || b.x + b.w / 2 > w - 50 || b.y + b.h / 2 > M.H - 50)) add(n, "mm.pMargin", b.x, b.y - b.h / 2, { balloon: b });
      });
    });
    return out;
  }
  var wasChecking = false, said = "";
  function paintCheck() {
    var on = checking(), host = el("im-problems");
    if (!on) {
      if (wasChecking) { wasChecking = false; said = ""; ED.opts.marks = null; ED.redraw(); }
      return;
    }
    var list = check(), title = list.length ? t("mm.checkN").replace("{n}", list.length) : t("mm.checkOk");
    var key = title + JSON.stringify(list.map(function (m) { return [m.page, m.kind, m.x, m.y]; }));
    ED.opts.marks = list;
    el("im-checktitle").textContent = title;
    if (!wasChecking) { wasChecking = true; ED.redraw(); }
    if (key === said) return;
    said = key;
    host.textContent = "";
    list.forEach(function (m) {
      var b = node("button", "im__box im__problem", undefined, host);
      node("b", "im__num", m.n, b);
      node("span", "", t(m.kind), b);
      node("small", "", t("mm.page") + " " + (m.page + 1), b);
      b.addEventListener("click", function () { ED.goPage(m.page); ED.select(m.pick); });
    });
    ED.redraw();
  }
  el("im-recheck").addEventListener("click", function () { said = ""; paintCheck(); });

  // ---------- tante immagini insieme ----------
  var many = el("im-manyfiles"), SKETCH = /^t(\d+)-v(\d+)/i;
  function into(panel, id, page) {
    ED.history(page);
    ED.place(panel, id);
    ED.save(); ED.redraw(); ED.sync();
  }
  function firstEmpty() {
    var p = ED.project();
    for (var n = p.page; n < p.pages.length; n++) {
      var q = ED.reading(p.pages[n]).filter(function (x) { return !x.img; })[0];
      if (q) return { page: n, panel: q };
    }
    if (p.pages.length >= 100) return null;
    // finite le vignette vuote: una tavola nuova in fondo
    var pg = ED.emptyPage(), back = p.page;
    pg.panels = M.template("four", p.rtl);
    pg.ex = "four";
    ED.run({ op: "insert", page: p.pages.length, data: JSON.stringify(pg) });
    p.page = back;
    var last = p.pages.length - 1;
    return { page: last, panel: ED.reading(p.pages[last])[0] };
  }
  // i file degli schizzi (t01-v02) tornano nella loro vignetta, gli altri riempiono le vuote in ordine di lettura
  function load(files) {
    var list = Array.prototype.slice.call(files).sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { numeric: true }); });
    return list.reduce(function (before, f) {
      return before.then(function () { return ED.addImage(f); }).then(function (id) {
        if (!id) return;
        var m = SKETCH.exec(f.name), p = ED.project(), spot = null;
        if (m && p.pages[m[1] - 1]) {
          var q = ED.reading(p.pages[m[1] - 1])[m[2] - 1];
          if (q) spot = { page: m[1] - 1, panel: q };
        }
        spot = spot || firstEmpty();
        if (spot) into(spot.panel, id, spot.page);
      });
    }, Promise.resolve());
  }
  el("im-img-many").addEventListener("click", function () { if (ED.project()) { many.value = ""; many.click(); } });
  many.addEventListener("change", function () { load(many.files); });
  // una sola: nella vignetta scelta, se no nella prima vuota della tavola
  el("im-img-one").addEventListener("click", function () {
    if (!ED.project()) return;
    var sel = ED.selection(), pg = ED.project().pages[ED.project().page];
    var q = (sel && sel.panel) || ED.reading(pg).filter(function (x) { return !x.img; })[0];
    if (!q) return;
    one = q;
    single.value = "";
    single.click();
  });
  var single = document.createElement("input"), one = null;
  single.type = "file";
  single.accept = many.accept;
  single.addEventListener("change", function () {
    var q = one, page = ED.project().page;
    ED.addImage(single.files[0]).then(function (id) { if (id && q) into(q, id, page); });
  });

  // ---------- nota della vignetta ----------
  el("im-shot").addEventListener("click", function () {
    var sel = ED.selection(), q = sel && sel.panel;
    if (!q) return;
    openBox(t("mm.shot"), "note");
    var area = node("textarea", "im__say", undefined, body), recorded = false;
    area.rows = 5;
    area.maxLength = 400;
    area.value = q.note || "";
    area.placeholder = t("mm.shotHint");
    area.addEventListener("input", function () {
      if (!recorded) { ED.history(ED.project().page); recorded = true; }
      if (area.value) q.note = area.value; else delete q.note;
      ED.save();
    });
    area.focus();
  });

  // ---------- schizzi per l'IA: un'immagine per vignetta, senza balloon, nelle sue proporzioni, più le note ----------
  function two(n) { return (n < 10 ? "0" : "") + n; }
  function sketch(pr, pg, q) {
    var r = M.bounds(q.pts), k = 1600 / Math.max(r.w, r.h), c = document.createElement("canvas");
    c.width = Math.round(r.w * k);
    c.height = Math.round(r.h * k);
    var g = c.getContext("2d");
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.setTransform(k, 0, 0, k, -r.x * k, -r.y * k);
    M.path(g, q.pts);
    g.clip();
    M.page(g, pg, { images: {}, bw: 0, layers: { img: 1, tone: 1, text: 1 } });
    return new Promise(function (done, fail) {
      c.toBlob(function (blob) {
        if (!blob) return fail(new Error("png"));
        blob.arrayBuffer().then(function (data) { done({ data: new Uint8Array(data), w: c.width, h: c.height }); });
      }, "image/png");
    });
  }
  var busy = false;
  el("im-sketches").addEventListener("click", function () {
    var pr = ED.project();
    if (!pr || busy) return;
    busy = true;
    var files = [], notes = [], jobs = Promise.resolve();
    M.gaps(pr.gx === undefined ? 16 : pr.gx, pr.gy === undefined ? 16 : pr.gy);
    pr.pages.forEach(function (pg, n) {
      ED.reading(pg).forEach(function (q, i) {
        var name = "t" + two(n + 1) + "-v" + two(i + 1);
        jobs = jobs.then(function () { return sketch(pr, pg, q); }).then(function (out) {
          files.push({ name: name + ".png", data: out.data });
          notes.push(name + "  " + out.w + " × " + out.h + " px" + (q.note ? "\r\n" + q.note.replace(/\r?\n/g, "\r\n") : ""));
        });
      });
    });
    jobs.then(function () {
      if (!files.length) return;
      files.push({ name: "note.txt", data: new TextEncoder().encode("﻿" + notes.join("\r\n\r\n") + "\r\n") });
      window.TFS_MANGA_SAVEAS(window.TFS_ZIP(files), "manga-schizzi.zip");
    }).then(function () { busy = false; }, function () { busy = false; });
  });

  ED.onSync(function () {
    paintLangs();
    // il pannello si accende subito dopo il clic: si guarda al giro dopo
    window.setTimeout(paintCheck, 0);
  });
  document.addEventListener("tfs:lang", function () { said = ""; });
  ["im-o-check", "im-o-lang"].forEach(function (id) { el(id).addEventListener("click", function () { window.setTimeout(ED.sync, 0); }); });
  // una modifica fatta col mouse sulla tavola: il controllo si rifà quando si lascia
  el("im-canvas").addEventListener("pointerup", function () { window.setTimeout(paintCheck, 300); });
})();
(function () {
  if (window.TFS_DEVICE.isMobile) return;
  // le "Aa" del ventaglio dei caratteri, ognuna nel suo
  window.TFS_MANGA_FONTS.LIST.forEach(function (f) {
    var b = document.querySelector('[data-act="nfont:' + f.k + '"] .im__aa');
    if (b) { b.style.fontFamily = f.css; b.style.fontWeight = f.w; }
  });
})();
