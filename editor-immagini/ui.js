/* Editor di immagini, i comandi: le due colonne della postazione base, il banco di lavoro (strumenti, opzioni,
   livelli), le tabelle dei menu, le scorciatoie e il passaggio dall'una all'altro. */
(function () {
  "use strict";
  var IE = window.IE;
  if (!IE) return;
  var o = IE.opts, t = IE.t;
  var page = document.getElementById("page");
  function $(id) { return document.getElementById(id); }

  function el(tag, cls, parent, key) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (tag === "button") n.type = "button";
    if (key) { n.setAttribute("data-i18n", key); n.textContent = t(key); }
    if (parent) parent.appendChild(n);
    return n;
  }
  function svg(d) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + "</svg>"; }
  function pal(parent, key, icon, fn) {
    var b = el("button", "ie__pal", parent);
    b.setAttribute("data-i18n-label", key);
    b.setAttribute("aria-label", t(key));
    b.innerHTML = svg(icon);
    if (fn) b.addEventListener("click", fn);
    return b;
  }
  function store(key, value) {
    try {
      if (value === undefined) return window.localStorage.getItem(key);
      window.localStorage.setItem(key, value);
    } catch (e) { return null; }
  }

  /* ---------- domanda prima di buttare il lavoro ---------- */
  var ask = $("ie-ask"), then = null;
  IE.confirm = function (fn) {
    if (!IE.dirty) return fn();
    then = fn;
    ask.hidden = false;
    $("ie-no").focus();
  };
  $("ie-yes").addEventListener("click", function () { ask.hidden = true; then(); });
  $("ie-no").addEventListener("click", function () { ask.hidden = true; });

  /* ---------- scegliere un file ---------- */
  var file = $("ie-file"), fileUse = "open";
  function pick(use) {
    fileUse = use;
    file.accept = use === "project" ? ".tfsimg,application/json" : "image/*,.tfsimg";
    file.multiple = use === "many";
    file.value = "";
    file.click();
  }
  file.addEventListener("change", function () {
    var f = file.files[0];
    if (!f) return;
    if (fileUse === "many") IE.convertFiles(Array.from(file.files), out.format, out.quality, out.scale);
    else if (fileUse === "project") IE.openProject(f);
    else IE.openImage(f, fileUse === "layer");
  });
  // trascinando un file sulla pagina: fuori dal banco si apre, nel banco diventa un livello
  page.addEventListener("dragover", function (e) { if (e.dataTransfer.types.indexOf("Files") >= 0) e.preventDefault(); });
  page.addEventListener("drop", function (e) {
    var f = e.dataTransfer.files[0];
    if (!f || !page.classList.contains("is-entered")) return;
    e.preventDefault();
    IE.openImage(f, page.classList.contains("is-editing"));
  });

  /* ---------- postazione base: esportazione ---------- */
  var out = { format: "png", quality: 90, scale: 1 };
  try { Object.assign(out, JSON.parse(store("tfs.ie.out"))); } catch (e) { /* niente */ }
  if (!IE.FORMATS[out.format]) out.format = "png";
  function outShow() {
    ["format", "scale"].forEach(function (k) {
      Array.prototype.forEach.call(document.querySelectorAll('[data-out="' + k + '"] button'), function (b) {
        var on = String(out[k]) === b.getAttribute("data-value");
        b.setAttribute("aria-checked", on ? "true" : "false");
      });
    });
    var lossy = /^(jpeg|webp|avif)$/.test(out.format);
    $("ie-quality").disabled = !lossy;
    $("ie-quality").value = out.quality;
    $("ie-val-quality").textContent = lossy ? out.quality + "%" : "—";
    $("ie-val-format").textContent = out.format === "jpeg" ? "JPEG" : out.format.toUpperCase();
    var size = IE.doc ? Math.max(1, Math.round(IE.doc.w * out.scale)) + " × " + Math.max(1, Math.round(IE.doc.h * out.scale)) + " px" : "";
    $("ie-val-scale").textContent = out.format === "ico" ? "16 · 32 · 48 · 256 px" : size;
    store("tfs.ie.out", JSON.stringify(out));
  }
  ["format", "scale"].forEach(function (k) {
    document.querySelector('[data-out="' + k + '"]').addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      out[k] = k === "scale" ? +b.getAttribute("data-value") : b.getAttribute("data-value");
      outShow();
    });
  });
  $("ie-quality").addEventListener("input", function () { out.quality = +this.value; outShow(); });
  $("ie-download").addEventListener("click", function () { IE.exportImage(out.format, out.quality, out.scale); });
  $("ie-open").addEventListener("click", function () { pick("open"); });
  $("ie-convert").addEventListener("click", function () { pick("many"); });
  $("ie-proj-save").addEventListener("click", IE.saveProject);
  $("ie-proj-open").addEventListener("click", function () { pick("project"); });

  function newImage(w, h, fill) {
    IE.confirm(function () {
      IE.name = "";
      IE.create(w, h, fill);
      IE.fit();
      IE.save();
      outShow();
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-size]"), function (b) {
    b.addEventListener("click", function () {
      var s = b.getAttribute("data-size").split("x");
      newImage(+s[0], +s[1], "#ffffff");
    });
  });

  /* ---------- finestrelle con misure ---------- */
  function number(parent, key, value) {
    var row = el("label", "ie__slider ie__slider--color", parent);
    el("span", "", row, "ie.p." + key);
    var i = el("input", "ie__num", row);
    i.type = "number";
    i.min = 1;
    i.max = 8000;
    i.value = value;
    return i;
  }
  function side(input, fallback) { return IE.clamp(Math.round(+input.value) || fallback, 1, 8000); }
  function customNew() {
    var w, h, fill = "#ffffff";
    IE.dialog.open({
      title: "ie.newImage",
      build: function (body) {
        w = number(body, "width", IE.doc.w);
        h = number(body, "height", IE.doc.h);
        chips(body, [["#ffffff", "ie.white"], ["#000000", "ie.black"], ["", "ie.transparent"]], function () { return fill; }, function (v) { fill = v; }, 3);
      },
      ok: function () { newImage(side(w, 1920), side(h, 1080), fill || null); }
    });
  }
  $("ie-custom").addEventListener("click", customNew);
  // ridimensiona l'immagine (scala tutto) o la tela (aggiunge o toglie spazio intorno)
  function resize(canvasOnly) {
    var w, h, keep = true;
    var W = IE.doc.w, H = IE.doc.h;
    IE.dialog.open({
      title: canvasOnly ? "ie.m.canvasSize" : "ie.m.imageSize",
      build: function (body) {
        w = number(body, "width", W);
        h = number(body, "height", H);
        if (canvasOnly) return;
        w.addEventListener("input", function () { if (keep) h.value = Math.round(w.value * H / W); });
        h.addEventListener("input", function () { if (keep) w.value = Math.round(h.value * W / H); });
        chips(body, [["1", "ie.keepRatio"]], function () { return keep ? "1" : ""; }, function () { keep = !keep; }, 1);
      },
      ok: function () {
        var nw = side(w, W), nh = side(h, H);
        if (canvasOnly) return IE.cropTo({ x: Math.round((W - nw) / 2), y: Math.round((H - nh) / 2), w: nw, h: nh });
        var kx = nw / W, ky = nh / H;
        IE.remember();
        IE.doc.layers.forEach(function (l) {
          ["canvas", "mask"].forEach(function (k) {
            if (!l[k]) return;
            var c = IE.canvas(l[k].width * kx, l[k].height * ky), g = c.getContext("2d");
            g.imageSmoothingQuality = "high";
            g.drawImage(l[k], 0, 0, c.width, c.height);
            l[k] = c;
          });
          l.x = Math.round(l.x * kx);
          l.y = Math.round(l.y * ky);
          l.text = null;
        });
        IE.doc.w = nw;
        IE.doc.h = nh;
        IE.sel = null;
        IE.fit();
        IE.commit();
      }
    });
  }
  // ruota o specchia: tutta l'immagine, oppure solo il livello
  function turn(kind, onlyLayer) {
    var d = IE.doc, W = d.w, H = d.h, quarter = kind === "cw" || kind === "ccw";
    var list = onlyLayer ? [IE.editable()] : d.layers;
    if (!list[0]) return;
    IE.remember();
    list.forEach(function (l) {
      IE.cover(l);
      var lx = l.x, ly = l.y, lw = l.canvas.width, lh = l.canvas.height;
      // nuova posizione del rettangolo del livello dentro l'immagine
      var x = lx, y = ly;
      if (kind === "cw") { x = H - ly - lh; y = lx; }
      else if (kind === "ccw") { x = ly; y = W - lx - lw; }
      else if (kind === "half") { x = W - lx - lw; y = H - ly - lh; }
      else if (kind === "flipH") x = W - lx - lw;
      else y = H - ly - lh;
      ["canvas", "mask"].forEach(function (k) {
        var src = l[k];
        if (!src) return;
        var c = IE.canvas(quarter ? src.height : src.width, quarter ? src.width : src.height), g = c.getContext("2d");
        g.translate(c.width / 2, c.height / 2);
        if (quarter) g.rotate(kind === "cw" ? Math.PI / 2 : -Math.PI / 2);
        else if (kind === "half") g.rotate(Math.PI);
        else g.scale(kind === "flipH" ? -1 : 1, kind === "flipV" ? -1 : 1);
        g.drawImage(src, -src.width / 2, -src.height / 2);
        l[k] = c;
      });
      l.x = x;
      l.y = y;
      l.text = null;
    });
    if (quarter && !onlyLayer) { d.w = H; d.h = W; }
    IE.sel = null;
    IE.fit();
    IE.commit();
  }

  /* ---------- operazioni sui livelli ---------- */
  var L = IE.layers = {
    add: function () { IE.addLayer(IE.layer(t("ie.layer") + " " + (IE.doc.layers.length + 1), IE.canvas(IE.doc.w, IE.doc.h))); },
    duplicate: function () {
      var l = IE.active();
      if (IE.sel) { // con una selezione: nuovo livello con la sola parte scelta
        var c = IE.renderLayer(l, IE.canvas(IE.doc.w, IE.doc.h));
        return IE.addLayer(IE.layer(l.name + " 2", IE.copy(IE.clipped(c))));
      }
      var n = Object.assign(IE.layer("", null), l, { id: IE.layer("", null).id, name: l.name + " 2", canvas: IE.copy(l.canvas), mask: l.mask && IE.copy(l.mask) });
      IE.addLayer(n);
    },
    remove: function () {
      var d = IE.doc;
      if (d.layers.length < 2) return IE.toast("ie.lastLayer");
      var i = IE.index();
      if (d.layers[i].locked) return IE.toast("ie.isLocked");
      IE.remember();
      d.layers.splice(i, 1);
      d.active = d.layers[Math.max(0, i - 1)].id;
      o.onMask = false;
      IE.commit();
    },
    move: function (dir) {
      var d = IE.doc, i = IE.index(), j = i + dir;
      if (j < 0 || j >= d.layers.length) return;
      IE.remember();
      var l = d.layers.splice(i, 1)[0];
      d.layers.splice(j, 0, l);
      IE.commit();
    },
    // unisce il livello attivo con quello sotto; op = null (normale) oppure un'operazione booleana
    merge: function (op) {
      var d = IE.doc, i = IE.index();
      if (i < 1) return IE.toast("ie.noBelow");
      var top = d.layers[i], low = d.layers[i - 1];
      if (low.locked) return IE.toast("ie.isLocked");
      IE.remember();
      var upper = Object.assign({}, top, { visible: true, clip: false }), lower = Object.assign({}, low, { visible: true, clip: false, opacity: 1, blend: "source-over" });
      var c;
      if (op) {
        c = IE.composite(IE.canvas(d.w, d.h), [lower]);
        var src = IE.composite(IE.canvas(d.w, d.h), [upper]), g = c.getContext("2d");
        g.globalCompositeOperation = IE.BOOL[op];
        g.drawImage(src, 0, 0);
      } else {
        upper.clip = top.clip;
        c = IE.composite(IE.canvas(d.w, d.h), [lower, upper]);
      }
      var n = IE.layer(low.name, c, { visible: low.visible, opacity: low.opacity, blend: low.blend });
      d.layers.splice(i - 1, 2, n);
      d.active = n.id;
      o.onMask = false;
      IE.commit();
    },
    mergeVisible: function (flatten) {
      var d = IE.doc, shown = d.layers.filter(function (l) { return l.visible; });
      if (!shown.length) return;
      IE.remember();
      var c = IE.flat();
      if (flatten) {
        var bg = IE.canvas(d.w, d.h), g = bg.getContext("2d");
        g.fillStyle = "#ffffff";
        g.fillRect(0, 0, d.w, d.h);
        g.drawImage(c, 0, 0);
        c = bg;
      }
      var n = IE.layer(t("ie.background"), c), rest = flatten ? [] : d.layers.filter(function (l) { return !l.visible; });
      d.layers = rest.concat(n);
      d.active = n.id;
      o.onMask = false;
      IE.commit();
    },
    mask: function () {
      var l = IE.active();
      if (l.mask) { o.onMask = !o.onMask; return IE.changed("layers"); }
      IE.remember();
      IE.cover(l);
      var m = IE.canvas(l.canvas.width, l.canvas.height), g = m.getContext("2d");
      if (IE.sel) g.drawImage(IE.sel, -l.x, -l.y);
      else { g.fillStyle = "#fff"; g.fillRect(0, 0, m.width, m.height); }
      l.mask = m;
      l.maskOn = true;
      o.onMask = true;
      IE.sel = null;
      IE.commit();
    },
    maskOp: function (kind) {
      var l = IE.active();
      if (!l.mask) return IE.toast("ie.noMask");
      IE.remember();
      if (kind === "toggle") l.maskOn = !l.maskOn;
      else if (kind === "invert") {
        var m = IE.canvas(l.mask.width, l.mask.height), g = m.getContext("2d");
        g.fillStyle = "#fff";
        g.fillRect(0, 0, m.width, m.height);
        g.globalCompositeOperation = "destination-out";
        g.drawImage(l.mask, 0, 0);
        l.mask = m;
      } else {
        if (kind === "apply") {
          var c = IE.own(l).getContext("2d");
          c.globalCompositeOperation = "destination-in";
          c.drawImage(l.mask, 0, 0);
          l.text = null;
        }
        l.mask = null;
        o.onMask = false;
      }
      IE.commit();
    },
    flag: function (k) {
      var l = IE.active();
      IE.remember();
      l[k] = !l[k];
      IE.commit();
    },
    rasterize: function () {
      var l = IE.active();
      if (!l.text) return;
      IE.remember();
      l.text = null;
      IE.commit();
    },
    clear: function () {
      var l = IE.editable();
      if (!l) return;
      if (IE.sel) {
        var c = IE.canvas(IE.doc.w, IE.doc.h), g = c.getContext("2d");
        g.drawImage(IE.sel, 0, 0);
        var keep = o.opacity;
        o.opacity = 100;
        IE.stamp(c, true);
        o.opacity = keep;
      } else {
        IE.remember();
        l.canvas = IE.canvas(l.canvas.width, l.canvas.height);
        l.text = null;
        IE.commit();
      }
    },
    fill: function (color) {
      var c = IE.canvas(IE.doc.w, IE.doc.h), g = c.getContext("2d");
      g.fillStyle = color;
      g.fillRect(0, 0, c.width, c.height);
      IE.stamp(c);
    }
  };

  /* ---------- selezione e appunti ---------- */
  var S = {
    all: function () { IE.select(function (g) { g.fillRect(0, 0, IE.doc.w, IE.doc.h); }, "new"); },
    none: function () { if (IE.sel) { IE.remember(); IE.setSel(null); } },
    invert: function () {
      if (!IE.sel) return S.all();
      var c = IE.canvas(IE.doc.w, IE.doc.h), g = c.getContext("2d");
      g.fillStyle = "#fff";
      g.fillRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = "destination-out";
      g.drawImage(IE.sel, 0, 0);
      IE.remember();
      IE.setSel(c);
    },
    fromLayer: function () {
      var c = IE.renderLayer(IE.active(), IE.canvas(IE.doc.w, IE.doc.h));
      IE.select(function (g) {
        var w = IE.copy(c), wg = w.getContext("2d");
        wg.globalCompositeOperation = "source-in";
        wg.fillStyle = "#fff";
        wg.fillRect(0, 0, w.width, w.height);
        g.drawImage(w, 0, 0);
      }, "new");
    },
    // sfuma, allarga o restringe: si sfoca e poi si taglia a una soglia
    soften: function (title, kind) {
      if (!IE.sel) return IE.toast("ie.noSel");
      var px = 5;
      IE.dialog.open({
        title: title,
        build: function (body) { IE.slider(body, "radius", 1, 100, px, function (v) { px = v; }); },
        ok: function () {
          var c = IE.canvas(IE.doc.w, IE.doc.h), g = c.getContext("2d");
          g.filter = "blur(" + (kind === "feather" ? px : px / 2) + "px)";
          g.drawImage(IE.sel, 0, 0);
          if (kind !== "feather") {
            var img = g.getImageData(0, 0, c.width, c.height), d = img.data, edge = kind === "grow" ? 6 : 249;
            for (var i = 3; i < d.length; i += 4) d[i] = d[i] > edge ? 255 : 0;
            g.putImageData(img, 0, 0);
          }
          IE.remember();
          IE.setSel(c);
        }
      });
    }
  };
  var clip = null;
  function copy(cut) {
    var l = IE.active();
    var c = IE.clipped(IE.renderLayer(l, IE.canvas(IE.doc.w, IE.doc.h)));
    var b = IE.bounds(c);
    if (!b) return;
    var part = IE.canvas(b.w, b.h);
    part.getContext("2d").drawImage(c, -b.x, -b.y);
    clip = { canvas: part, x: b.x, y: b.y };
    if (navigator.clipboard && window.ClipboardItem) {
      navigator.clipboard.write([new window.ClipboardItem({ "image/png": IE.blobOf(part) })]).catch(function () { /* resta quella interna */ });
    }
    if (cut) L.clear();
  }
  function paste() {
    if (!clip) return;
    IE.addLayer(IE.layer(t("ie.layer") + " " + (IE.doc.layers.length + 1), IE.copy(clip.canvas), { x: clip.x, y: clip.y }));
  }
  document.addEventListener("paste", function (e) {
    if (!page.classList.contains("is-entered") || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    var item = Array.from(e.clipboardData.items).filter(function (i) { return /^image\//.test(i.type); })[0];
    e.preventDefault();
    if (item) {
      var f = item.getAsFile();
      // la nostra copia torna al suo posto, un'immagine da fuori va al centro
      IE.canvasOf(f).then(function (c) {
        if (clip && c.width === clip.canvas.width && c.height === clip.canvas.height) paste();
        else IE.openImage(f, page.classList.contains("is-editing"));
      });
    } else paste();
  });

  /* ---------- tabelle dei menu ---------- */
  function run(kind, name) { return function () { IE.run(kind, name); }; }
  var MENUS = {
    image: [["imageSize", function () { resize(false); }], ["canvasSize", function () { resize(true); }],
      ["rotateCw", function () { turn("cw"); }], ["rotateCcw", function () { turn("ccw"); }], ["rotate180", function () { turn("half"); }],
      ["flipH", function () { turn("flipH"); }], ["flipV", function () { turn("flipV"); }],
      ["cropSel", function () { if (IE.sel) IE.cropTo(IE.bounds(IE.sel)); else IE.toast("ie.noSel"); }],
      ["trim", function () { var b = IE.bounds(IE.flat()); if (b) IE.cropTo(b); }], ["fit", function () { IE.fit(); }]],
    select: [["all", S.all], ["none", S.none], ["invertSel", S.invert], ["fromLayer", S.fromLayer],
      ["feather", function () { S.soften("ie.m.feather", "feather"); }], ["grow", function () { S.soften("ie.m.grow", "grow"); }],
      ["shrink", function () { S.soften("ie.m.shrink", "shrink"); }], ["fillFg", function () { L.fill(o.fg); }],
      ["copy", function () { copy(false); }], ["cut", function () { copy(true); }], ["paste", paste], ["clear", L.clear]],
    adjust: ["brightness", "levels", "curves", "exposure", "hue", "vibrance", "balance", "temperature", "bw", "sepia", "invert", "auto", "threshold", "posterize"]
      .map(function (n) { return ["a." + n, run("adjust", n)]; }),
    filter: ["blur", "motion", "sharpen", "denoise", "noise", "pixelate", "emboss", "edges", "vignette"]
      .map(function (n) { return ["f." + n, run("filter", n)]; }),
    fx: ["shadow", "glow", "stroke", "none"].map(function (n) { return ["fx." + n, function () { IE.effect(n); }]; }),
    layer: [["addImage", function () { pick("layer"); }], ["mergeDown", function () { L.merge(null); }],
      ["mergeVisible", function () { L.mergeVisible(false); }], ["flatten", function () { L.mergeVisible(true); }],
      ["union", function () { L.merge("union"); }], ["subtract", function () { L.merge("subtract"); }],
      ["intersect", function () { L.merge("intersect"); }], ["exclude", function () { L.merge("exclude"); }],
      ["clip", function () { L.flag("clip"); }], ["lock", function () { L.flag("locked"); }],
      ["maskInvert", function () { L.maskOp("invert"); }], ["maskToggle", function () { L.maskOp("toggle"); }],
      ["maskApply", function () { L.maskOp("apply"); }], ["maskDelete", function () { L.maskOp("delete"); }],
      ["layerFlipH", function () { turn("flipH", true); }], ["layerFlipV", function () { turn("flipV", true); }],
      ["rasterize", L.rasterize]]
  };
  var menu = $("ie-menu"), menuFrom = null;
  function closeMenu() {
    if (menu.hidden) return;
    menu.hidden = true;
    if (menuFrom) menuFrom.setAttribute("aria-expanded", "false");
    menuFrom = null;
  }
  function openMenu(name, from) {
    var again = menuFrom === from;
    closeMenu();
    if (again) return;
    IE.textDone();
    IE.apply();
    menuFrom = from;
    from.setAttribute("aria-expanded", "true");
    menu.textContent = "";
    MENUS[name].forEach(function (item) {
      var key = /^(a|f|fx)\./.test(item[0]) ? "ie." + item[0] : "ie.m." + item[0];
      el("button", "ie__item", menu, key).addEventListener("click", function () { closeMenu(); item[1](); });
    });
    menu.hidden = false;
    var r = from.getBoundingClientRect();
    var page = window.TFS_DEVICE.box();
    menu.style.left = IE.clamp(r.left - page.x, 0, page.w - menu.offsetWidth - 10) + "px";
    menu.style.top = r.bottom + 5 + "px";
    menu.querySelector("button").focus({ preventScroll: true });
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-menu]"), function (b) {
    b.addEventListener("click", function () { openMenu(b.getAttribute("data-menu"), b); });
  });
  document.addEventListener("pointerdown", function (e) { if (!menu.contains(e.target) && !e.target.closest("[data-menu]")) closeMenu(); }, true);

  /* ---------- strumenti ---------- */
  var TOOLS = [
    [["move", '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>'],
      ["transform", '<path d="M6 6h12v12H6zM3 3h4v4H3zM17 3h4v4h-4zM3 17h4v4H3zM17 17h4v4h-4z"/>'],
      ["crop", '<path d="M6 2v16h16M2 6h16v16"/>']],
    [["rect", '<path d="M4 6h3M10 6h4M17 6h3v3M20 11v2M20 15v3h-3M14 18h-4M7 18H4v-3M4 13v-2M4 9V6"/>'],
      ["ellipse", '<ellipse cx="12" cy="12" rx="9" ry="7" stroke-dasharray="3 3"/>'],
      ["lasso", '<path d="M12 4c5 0 9 2.500 9 6s-4 6-9 6-9-2.500-9-6 4-6 9-6zM7 15c-2 2 1 3 0 6"/>']],
    [["polygon", '<path d="M4 7l9-4 7 7-4 10-11-3z" stroke-dasharray="3 2"/>'],
      ["wand", '<path d="M3 21L14 10M16 3v4M14 5h4M20 9v4M18 11h4M9 4v2M8 5h2"/>'],
      ["text", '<path d="M5 7V4h14v3M12 4v16M9 20h6"/>']],
    [["brush", '<path d="M20 4L10 13M9 13c-3 0-3 3-6 6 4 2 9 1 9-3z"/>'],
      ["pencil", '<path d="M4 20l1-5L16 4l4 4L9 19zM13 7l4 4"/>'],
      ["eraser", '<path d="M4 15l9-10 7 6-8 9H8zM9 10l7 6M12 20h9"/>']],
    [["fill", '<path d="M5 11l7-7 7 7-7 7zM5 11h14M21 15c1.500 2 1.500 4 0 4s-1.500-2 0-4"/>'],
      ["gradient", '<path d="M4 5h16v14H4zM8 5v14M11 8v8M14 10v4"/>'],
      ["picker", '<path d="M14 6l4 4M16 3a2.800 2.800 0 0 1 4 4l-3 3-4-4zM13 7L4 16v4h4l9-9"/>']],
    [["clone", '<path d="M9 4h6l-1 7h4v4H6v-4h4zM4 20h16"/>'],
      ["retouch", '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>'],
      ["tone", '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M12 8l5-1M12 12h8M12 16l5 1"/>']],
    [["shape", '<path d="M3 3h11v11H3z"/><circle cx="15" cy="15" r="6"/>'],
      ["hand", '<path d="M8 13V5a1.500 1.500 0 0 1 3 0v6-8a1.500 1.500 0 0 1 3 0v8-6a1.500 1.500 0 0 1 3 0v8-4a1.500 1.500 0 0 1 3 0v6c0 5-3 7-6 7s-5-2-7-5l-3-5c1-2 3-1 4 2"/>'],
      ["zoom", '<circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6M10 7v6"/>']]
  ];
  var rail = $("ie-rail");
  TOOLS.forEach(function (row) {
    var set = el("div", "ie__set", rail);
    row.forEach(function (tool) {
      var b = pal(set, "ie.tool." + tool[0], tool[1], function () { closeMenu(); IE.setTool(tool[0]); });
      b.setAttribute("data-tool", tool[0]);
    });
  });
  // colori: davanti e dietro
  var colors = el("div", "ie__set", rail);
  function swatch(which, key) {
    var i = el("input", "ie__swatch", colors);
    i.type = "color";
    i.setAttribute("data-i18n-label", key);
    i.setAttribute("aria-label", t(key));
    i.addEventListener("input", function () { o[which] = i.value; IE.textSync(); colorShow(); });
    return i;
  }
  var fg = swatch("fg", "ie.fg"), bg = swatch("bg", "ie.bg");
  function swapColors() { var x = o.fg; o.fg = o.bg; o.bg = x; colorShow(); }
  pal(colors, "ie.swapColors", '<path d="M7 7h10l-3-3M17 17H7l3 3"/>', swapColors);
  function colorShow() { fg.value = o.fg; bg.value = o.bg; }
  var history = el("div", "ie__set", rail);
  var undoBtn = pal(history, "ie.undo", '<path d="M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6"/>', function () { IE.cancel(); IE.undo(); });
  var redoBtn = pal(history, "ie.redo", '<path d="M15 7l5 5-5 5M20 12H10a6 6 0 0 0-6 6"/>', function () { IE.redo(); });
  // sotto ogni riga si legge un nome: quello sotto il mouse, altrimenti quello scelto
  Array.prototype.forEach.call(rail.querySelectorAll(".ie__set"), function (row) {
    var cap = el("p", "ie__cap", row), over = null;
    function show() {
      var b = over || row.querySelector('[aria-pressed="true"]');
      cap.textContent = b ? b.getAttribute("aria-label") : "";
    }
    row.addEventListener("mouseover", function (e) { over = e.target.closest("button, input"); show(); });
    row.addEventListener("mouseleave", function () { over = null; show(); });
    new MutationObserver(show).observe(row, { subtree: true, attributes: true, attributeFilter: ["aria-pressed", "aria-label"] });
  });

  /* ---------- opzioni dello strumento in mano ---------- */
  function chips(parent, list, get, set, cols) {
    var row = el("div", "ie__chips", parent);
    row.style.setProperty("--cols", cols || 2);
    list.forEach(function (c) {
      var b = el("button", "ie__chip", row, c[1]);
      b.setAttribute("data-value", c[0]);
      b.addEventListener("click", function () {
        set(c[0]);
        Array.prototype.forEach.call(row.children, function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-value") === String(get()) ? "true" : "false"); });
      });
      b.setAttribute("aria-pressed", c[0] === String(get()) ? "true" : "false");
    });
  }
  var panel = $("ie-options");
  function slide(key, min, max, field) { IE.slider(panel, key, min, max, o[field], function (v) { o[field] = v; IE.paint(); if (field === "textSize") IE.textSync(); }); }
  function choose(field, list, cols) { chips(panel, list.map(function (v) { return [v, "ie.o." + v]; }), function () { return o[field]; }, function (v) { o[field] = v; }, cols); }
  function toggle(field, key) { chips(panel, [["true", key]], function () { return o[field]; }, function () { o[field] = !o[field]; IE.textSync(); }, 1); }
  function hint(key) { el("p", "ie__hint", panel, key); }
  function options() {
    var tool = o.tool;
    panel.textContent = "";
    el("p", "ie__opt-title", panel, "ie.tool." + tool);
    if (tool === "move") hint("ie.h.move");
    if (tool === "transform" || tool === "crop") {
      hint(tool === "crop" ? "ie.h.crop" : "ie.h.transform");
      chips(panel, [["ok", "ie.apply"], ["no", "ie.cancel"]], function () { return ""; }, function (v) {
        if (v === "ok") IE.apply(); else IE.cancel();
        if (tool === "transform") IE.setTool("move");
      }, 2);
    }
    if (/^(rect|ellipse|lasso|polygon|wand)$/.test(tool)) {
      choose("selMode", ["new", "add", "sub", "and"], 2);
      slide("feather", 0, 100, "feather");
      if (tool === "polygon") hint("ie.h.polygon");
    }
    if (tool === "wand" || tool === "fill") {
      slide("tolerance", 0, 100, "tolerance");
      toggle("contiguous", "ie.contiguous");
      toggle("allLayers", "ie.allLayers");
    }
    if (/^(brush|pencil|eraser|clone)$/.test(tool)) {
      slide("size", 1, 500, "size");
      if (tool !== "pencil") { slide("hardness", 0, 100, "hardness"); slide("flow", 1, 100, "flow"); }
      slide("opacity", 1, 100, "opacity");
      if (tool === "clone") hint("ie.h.clone");
    }
    if (tool === "retouch" || tool === "tone") {
      choose(tool, tool === "retouch" ? ["blur", "sharpen", "smudge"] : ["dodge", "burn", "saturate", "desaturate"], tool === "retouch" ? 3 : 2);
      slide("size", 1, 400, "size");
      slide("strength", 1, 100, "strength");
    }
    if (tool === "gradient") {
      choose("gradient", ["linear", "radial"], 2);
      choose("gradTo", ["bg", "alpha"], 2);
      slide("opacity", 1, 100, "opacity");
    }
    if (tool === "fill") slide("opacity", 1, 100, "opacity");
    if (tool === "shape") {
      chips(panel, ["rect", "ellipse", "triangle", "star", "line"].map(function (v) { return [v, "ie.shape." + v]; }), function () { return o.shape; }, function (v) { o.shape = v; }, 3);
      toggle("shapeFill", "ie.shapeFill");
      slide("stroke", 0, 100, "strokeWidth");
      chips(panel, ["new", "union", "subtract", "intersect", "exclude"].map(function (v) { return [v, v === "new" ? "ie.o.new" : "ie.m." + v]; }), function () { return o.boolean; }, function (v) { o.boolean = v; }, 2);
    }
    if (tool === "text") {
      var select = el("select", "ie__select", panel);
      select.setAttribute("aria-label", t("ie.p.font"));
      Object.keys(IE.FONTS).forEach(function (k) {
        var opt = el("option", "", select);
        opt.value = k;
        opt.textContent = IE.FONTS[k].split(",")[0].replace(/"/g, "");
      });
      select.value = o.font;
      select.addEventListener("change", function () { o.font = select.value; IE.textSync(); });
      slide("textSize", 8, 500, "textSize");
      toggle("bold", "ie.bold");
      toggle("italic", "ie.italic");
      hint("ie.h.text");
    }
    if (tool === "picker") hint("ie.h.picker");
    if (tool === "hand") hint("ie.h.hand");
    if (tool === "zoom") {
      hint("ie.h.zoom");
      chips(panel, [["fit", "ie.m.fit"], ["full", "ie.o.full"]], function () { return ""; }, function (v) {
        IE.fit();
        if (v === "full") IE.zoomAt(1 / IE.scale());
      }, 2);
    }
  }

  /* ---------- livelli ---------- */
  var list = $("ie-layers"), blend = $("ie-blend"), opacity = $("ie-opacity");
  var BLENDS = ["source-over", "darken", "multiply", "color-burn", "subtract", "lighten", "screen", "color-dodge", "lighter", "divide",
    "overlay", "soft-light", "hard-light", "difference", "exclusion", "hue", "saturation", "color", "luminosity"];
  BLENDS.forEach(function (b) {
    var opt = el("option", "", blend, "ie.b." + b);
    opt.value = b;
  });
  blend.addEventListener("change", function () {
    IE.remember();
    IE.active().blend = blend.value;
    IE.commit();
  });
  var sliding = false;
  opacity.addEventListener("input", function () {
    if (!sliding) { IE.remember(); sliding = true; }
    IE.active().opacity = opacity.value / 100;
    $("ie-val-opacity").textContent = opacity.value + "%";
    IE.redraw();
  });
  opacity.addEventListener("change", function () { sliding = false; IE.commit(); });

  function thumb(src, l, isMask) {
    var d = IE.doc, k = Math.min(48 / d.w, 36 / d.h), c = IE.canvas(d.w * k, d.h * k), g = c.getContext("2d");
    if (isMask) { g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); }
    g.drawImage(src, l.x * k, l.y * k, src.width * k, src.height * k);
    c.className = "ie__thumb";
    return c;
  }
  var dragged = null;
  function layers() {
    list.textContent = "";
    var act = IE.active();
    IE.doc.layers.slice().reverse().forEach(function (l) {
      var row = el("div", "ie__layer" + (l === act ? " is-active" : "") + (l.clip ? " is-clip" : ""), list);
      row.draggable = true;
      var eye = el("button", "ie__eye", row);
      eye.setAttribute("aria-label", t("ie.visible"));
      eye.setAttribute("aria-pressed", l.visible ? "true" : "false");
      eye.innerHTML = svg('<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.500"/>');
      eye.addEventListener("click", function (e) {
        e.stopPropagation();
        IE.remember();
        l.visible = !l.visible;
        IE.commit();
      });
      var img = row.appendChild(thumb(l.canvas, l));
      if (l === act && l.mask && !o.onMask) img.classList.add("is-target");
      img.addEventListener("click", function () { IE.doc.active = l.id; o.onMask = false; IE.changed("layers"); });
      if (l.mask) {
        var m = row.appendChild(thumb(l.mask, l, true));
        if (l === act && o.onMask) m.classList.add("is-target");
        if (!l.maskOn) m.classList.add("is-off");
        m.addEventListener("click", function (e) { e.stopPropagation(); IE.doc.active = l.id; o.onMask = true; IE.changed("layers"); });
      }
      var name = el("span", "ie__name", row);
      name.textContent = l.name;
      var marks = (l.text ? "T " : "") + (l.fx ? "fx " : "") + (l.locked ? "🔒" : "");
      if (marks) el("span", "ie__marks", row).textContent = marks;
      row.addEventListener("click", function () {
        if (IE.doc.active === l.id) return;
        IE.textDone();
        IE.apply();
        IE.doc.active = l.id;
        o.onMask = false;
        IE.changed("layers");
      });
      row.addEventListener("dblclick", function () { // il nome si cambia con il doppio clic
        var input = el("input", "ie__rename", null);
        input.value = l.name;
        input.maxLength = 60;
        row.replaceChild(input, row.querySelector(".ie__name"));
        row.draggable = false;
        input.focus();
        input.select();
        function done(keep) {
          input.onblur = null;
          if (keep && input.value.trim() && input.value !== l.name) { IE.remember(); l.name = input.value.trim(); IE.save(); }
          layers();
        }
        input.onblur = function () { done(true); };
        input.onkeydown = function (e) {
          if (e.key === "Enter") done(true);
          if (e.key === "Escape") { e.stopPropagation(); done(false); }
        };
      });
      row.addEventListener("dragstart", function (e) { dragged = l; e.dataTransfer.setData("text/plain", l.name); });
      row.addEventListener("dragover", function (e) { if (dragged) e.preventDefault(); });
      row.addEventListener("drop", function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (!dragged || dragged === l) return;
        var d = IE.doc, to = d.layers.indexOf(l);
        IE.remember();
        d.layers.splice(d.layers.indexOf(dragged), 1);
        d.layers.splice(to, 0, dragged);
        dragged = null;
        IE.commit();
      });
    });
    blend.value = act.blend;
    opacity.value = Math.round(act.opacity * 100);
    $("ie-val-opacity").textContent = opacity.value + "%";
    var current = list.querySelector(".is-active");
    if (current) current.scrollIntoView({ block: "nearest" });
  }
  $("ie-l-add").addEventListener("click", L.add);
  $("ie-l-dup").addEventListener("click", L.duplicate);
  $("ie-l-mask").addEventListener("click", L.mask);
  $("ie-l-del").addEventListener("click", L.remove);
  $("ie-l-up").addEventListener("click", function () { L.move(1); });
  $("ie-l-down").addEventListener("click", function () { L.move(-1); });

  /* ---------- tutto quello che si vede segue il documento ---------- */
  var listTimer = 0;
  function toolShow() {
    Array.prototype.forEach.call(rail.querySelectorAll("[data-tool]"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-tool") === o.tool ? "true" : "false"); });
  }
  IE.on(function (what) {
    if (what === "tool") { toolShow(); options(); return; }
    if (what === "color") return colorShow();
    if (what === "dialog") return;
    IE.redraw();
    undoBtn.disabled = !IE.undoList.length;
    redoBtn.disabled = !IE.redoList.length;
    window.clearTimeout(listTimer);
    listTimer = window.setTimeout(function () { layers(); outShow(); }, what === "layers" ? 0 : 60);
  });

  /* ---------- banco di lavoro ---------- */
  var swapping = false;
  function setEditing(on) {
    if (swapping) return;
    swapping = true;
    closeMenu();
    IE.textDone();
    IE.apply();
    IE.dialog.close();
    window.TFS_SWAP(page, function () {
      page.classList.toggle("is-editing", on);
      IE.overlay = null;
      IE.fit();
      outShow();
      $(on ? "ie-done" : "ie-edit").focus({ preventScroll: true });
    }, function () { swapping = false; IE.paint(); });
  }
  $("ie-edit").addEventListener("click", function () { setEditing(true); });
  $("ie-done").addEventListener("click", function () { setEditing(false); });

  /* ---------- lati delle colonne e colore della pagina ---------- */
  var flipping = false;
  function setSide(flipped) {
    page.classList.toggle("is-flipped", flipped);
    $("ie-side-name").textContent = "";
    IE.paint();
  }
  function swapSides() {
    if (flipping) return;
    closeMenu();
    var flipped = !page.classList.contains("is-flipped");
    store("tfs.ie.side", flipped ? "1" : "0");
    var cols = Array.from(document.querySelectorAll(page.classList.contains("is-editing") ? ".ie__rail, .ie__dock, .ie__canvas" : ".ie__opts"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !cols[0].animate) return setSide(flipped);
    flipping = true;
    var fade = cols.map(function (c) { return c.animate({ opacity: 0 }, { duration: 500, fill: "forwards" }); });
    fade[0].onfinish = function () {
      setSide(flipped);
      cols.forEach(function (c, i) {
        fade[i].cancel();
        var back = c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 });
        if (!i) back.onfinish = function () { flipping = false; };
      });
    };
  }
  $("ie-side").addEventListener("click", swapSides);
  $("ie-swap").addEventListener("click", swapSides);

  var palette = $("ie-palette"), fan = $("ie-fancolor");
  var colorBtns = Array.from(palette.querySelectorAll("[data-color]"));
  function openFan(v) {
    palette.classList.toggle("is-open", v);
    fan.setAttribute("aria-expanded", v ? "true" : "false");
    colorBtns.forEach(function (b) { b.tabIndex = v ? 0 : -1; });
    if (v) window.TFS_VEIL.open(fan, { keep: [palette], close: function () { openFan(false); } });
    else if (window.TFS_VEIL.close) window.TFS_VEIL.close(fan);
  }
  fan.addEventListener("click", function () { openFan(!palette.classList.contains("is-open")); });
  document.addEventListener("click", function (e) { if (palette.classList.contains("is-open") && !palette.contains(e.target)) openFan(false); });
  function setTheme(id) {
    var theme = id === "ivory" ? "white" : id;
    if (id === "gold") document.body.removeAttribute("data-theme");
    else document.body.setAttribute("data-theme", theme);
    fan.setAttribute("data-color", id);
    colorBtns.forEach(function (b) { b.setAttribute("aria-checked", b.getAttribute("data-color") === id ? "true" : "false"); });
  }
  colorBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      var id = b.getAttribute("data-color");
      store("tfs.ie.theme", id);
      setTheme(id);
      openFan(false);
    });
  });
  var savedTheme = store("tfs.ie.theme");
  setTheme(["ivory", "gold", "bronze"].indexOf(savedTheme) >= 0 ? savedTheme : "pure");
  setSide(store("tfs.ie.side") === "1");

  // passando sopra i pallini della postazione base si legge il nome
  Array.prototype.forEach.call(document.querySelectorAll(".ie__opts .ie__pals, .ie__dock .ie__pals"), function (row) {
    var label = row.nextElementSibling;
    if (!label || !label.classList.contains("ie__value")) return;
    var rest = null;
    row.addEventListener("mouseover", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      if (rest === null) rest = label.textContent;
      label.textContent = b.getAttribute("aria-label");
    });
    row.addEventListener("mouseleave", function () {
      if (rest !== null) label.textContent = rest;
      rest = null;
      if (IE.doc) outShow();
    });
    row.addEventListener("click", function () { rest = null; });
  });

  /* ---------- tastiera ---------- */
  var KEYS = { v: ["move"], m: ["rect", "ellipse"], l: ["lasso", "polygon"], w: ["wand"], c: ["crop"], i: ["picker"], s: ["clone"], b: ["brush", "pencil"],
    e: ["eraser"], g: ["gradient", "fill"], r: ["retouch"], o: ["tone"], t: ["text"], u: ["shape"], h: ["hand"], z: ["zoom"] };
  document.addEventListener("keydown", function (e) {
    if (!page.classList.contains("is-entered") || e.defaultPrevented) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !(e.target.type === "range" && (e.ctrlKey || e.metaKey))) return;
    if (!ask.hidden) { if (e.key === "Escape") ask.hidden = true; return; }
    if (IE.dialog.isOpen()) { if (e.key === "Escape") IE.dialog.close(); return; }
    var k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey, editing = page.classList.contains("is-editing");
    function done() { e.preventDefault(); }
    if (mod && k === "s") { done(); return IE.saveProject(); }
    if (mod && k === "o") { done(); return pick("open"); }
    if (!editing) return;
    if (mod) {
      if (k === "z") { done(); IE.cancel(); return e.shiftKey ? IE.redo() : IE.undo(); }
      if (k === "y") { done(); return IE.redo(); }
      if (k === "a") { done(); return S.all(); }
      if (k === "d") { done(); return S.none(); }
      if (k === "i") { done(); return e.shiftKey ? S.invert() : IE.run("adjust", "invert"); }
      if (k === "t") { done(); return IE.setTool("transform"); }
      if (k === "j") { done(); return L.duplicate(); }
      if (k === "e") { done(); return L.merge(null); }
      if (k === "c") { done(); return copy(false); }
      if (k === "x") { done(); return copy(true); }
      if (k === "l") { done(); return IE.run("adjust", "levels"); }
      if (k === "m") { done(); return IE.run("adjust", "curves"); }
      if (k === "u") { done(); return IE.run("adjust", "hue"); }
      if (k === "0") { done(); return IE.fit(); }
      if (k === "backspace") { done(); return L.fill(o.bg); }
      return;
    }
    if (e.altKey) { if (k === "backspace") { done(); L.fill(o.fg); } return; }
    if (e.key === "Escape") {
      if (!menu.hidden) { done(); return closeMenu(); }
      if (IE.cancel()) { done(); if (o.tool === "transform") IE.setTool("move"); return; }
      if (document.querySelector('[aria-expanded="true"]')) return;
      done();
      return setEditing(false);
    }
    if (e.key === "Enter") {
      if (e.target.closest("button")) return;
      if (IE.apply()) { done(); if (o.tool === "transform") IE.setTool("move"); }
      return;
    }
    if (e.key === "Delete" || e.key === "Backspace") { done(); return L.clear(); }
    if (/^Arrow/.test(e.key) && !IE.floating()) {
      var l = IE.editable(), step = e.shiftKey ? 10 : 1;
      if (!l) return;
      done();
      var dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0, dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
      IE.remember();
      l.x += dx;
      l.y += dy;
      if (l.text) l.text = Object.assign({}, l.text, { x: l.text.x + dx, y: l.text.y + dy });
      return IE.commit();
    }
    if (k === "[" || k === "-") return IE.bumpSize(-1);
    if (k === "]" || k === "+") return IE.bumpSize(1);
    if (k === "x") return swapColors();
    if (k === "d") { o.fg = "#000000"; o.bg = "#ffffff"; return colorShow(); }
    if (k === "n") return L.add();
    if (/^[0-9]$/.test(k)) { o.opacity = k === "0" ? 100 : +k * 10; return options(); }
    if (KEYS[k]) {
      var group = KEYS[k];
      IE.setTool(e.shiftKey && group[1] ? group[group.indexOf(o.tool) === 1 ? 0 : 1] : group[0]);
    }
  });

  document.addEventListener("tfs:lang", function () {
    window.setTimeout(function () { closeMenu(); toolShow(); options(); if (IE.doc) { layers(); outShow(); } }, 0);
  });

  /* ---------- partenza ---------- */
  IE.load().then(function () {
    colorShow();
    toolShow();
    options();
    layers();
    outShow();
    IE.fit();
  });
})();
