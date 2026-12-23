/* Impaginazione manga: progetto, salvataggio e strumenti.
   Tutto resta nel browser del visitatore (IndexedDB): al sito non va niente. */
(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var M = window.TFS_MANGA, store = window.TFS_STORE;
  var KEY = "manga:project", ASSET = "manga:asset:";
  var page = document.getElementById("page");
  var stage = document.getElementById("im-stage");
  var canvas = document.getElementById("im-canvas");
  var g = canvas.getContext("2d");
  var box = document.getElementById("im-textbox");
  var text = document.getElementById("im-text");
  var textSize = document.getElementById("im-textsize");
  var widthInput = document.getElementById("im-width");
  var note = document.getElementById("im-note");

  var project = null;
  var assets = {};  // id -> dati dell'immagine (data:...)
  var images = {};  // id -> Image pronta da disegnare
  var tool = "select", under = false, sel = null, drag = null, undo = [], penSeen = 0;

  function t(key) { return (window.TFS_T && window.TFS_T(key)) || key; }
  function blankPage(rtl) { return { panels: M.template("four", rtl), strokes: [], balloons: [] }; }
  function blank() { return { app: "tfs-manga", v: 1, rtl: false, mode: "manga", page: 0, pages: [blankPage(false)] }; }
  function cur() { return project.pages[project.page]; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  // ---------- salvataggio ----------
  var saveTimer = 0, dirty = false;
  function save() {
    dirty = true;
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(flush, 250);
  }
  function fail() { note.textContent = t("mm.full"); }
  function flush() {
    window.clearTimeout(saveTimer);
    if (!project || !dirty) return;
    dirty = false;
    store.set(KEY, project).catch(function () { dirty = true; fail(); });
  }
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", function () { if (document.hidden) flush(); });

  function addAsset(id, data) {
    assets[id] = data;
    var im = new Image();
    im.onload = redraw;
    im.src = data;
    images[id] = im;
  }

  // ---------- disegno ----------
  var pending = false;
  function redraw() {
    if (pending || !project) return;
    pending = true;
    requestAnimationFrame(function () {
      pending = false;
      var k = canvas.width / M.W;
      g.setTransform(k, 0, 0, k, 0, 0);
      M.page(g, cur(), { mode: project.mode, images: images, under: under });
      overlay();
    });
  }

  function handle(p) {
    g.fillStyle = "#e0a52e";
    g.strokeStyle = "#000";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(p[0], p[1], 12, 0, 7);
    g.fill();
    g.stroke();
  }

  // segni che servono solo mentre si lavora: numeri di lettura, selezione, linea di taglio
  function overlay() {
    if (project.mode === "storyboard") {
      g.font = "700 26px sans-serif";
      g.fillStyle = "rgba(224,165,46,0.9)";
      g.textAlign = "left";
      g.textBaseline = "top";
      cur().panels.forEach(function (p, i) {
        var b = M.bounds(p.pts);
        g.fillText(String(i + 1), project.rtl ? b.x + b.w - 36 : b.x + 12, b.y + 10);
      });
    }
    g.lineWidth = 4;
    g.strokeStyle = "#e0a52e";
    if (sel && sel.panel) { M.path(g, sel.panel.pts); g.stroke(); }
    if (sel && sel.balloon) {
      var b = sel.balloon;
      g.setLineDash([12, 8]);
      g.strokeRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
      g.setLineDash([]);
      handle([b.x + b.w / 2, b.y + b.h / 2]);
      if (b.tail) handle(b.tail);
    }
    if (drag && drag.cut) {
      g.setLineDash([16, 10]);
      g.beginPath();
      g.moveTo(drag.from[0], drag.from[1]);
      g.lineTo(drag.to[0], drag.to[1]);
      g.stroke();
      g.setLineDash([]);
    }
  }

  function fit() {
    var w = stage.clientWidth, h = stage.clientHeight;
    var k = Math.min(w / M.W, h / M.H);
    if (!k) return;
    canvas.style.width = Math.floor(M.W * k) + "px";
    canvas.style.height = Math.floor(M.H * k) + "px";
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(M.W * k * dpr);
    canvas.height = Math.floor(M.H * k * dpr);
    redraw();
  }
  window.addEventListener("resize", fit);

  // ---------- stato dei comandi ----------
  function sync() {
    if (!project) return;
    page.setAttribute("data-mode", project.mode);
    canvas.setAttribute("data-tool", tool);
    each("[data-mode]", function (b) { if (b !== page) b.setAttribute("aria-checked", b.getAttribute("data-mode") === project.mode); });
    each("[data-tool]", function (b) { if (b !== canvas) b.setAttribute("aria-checked", b.getAttribute("data-tool") === tool); });
    document.getElementById("im-under").setAttribute("aria-pressed", under);
    document.getElementById("im-page").textContent = (project.page + 1) + " / " + project.pages.length +
      " · " + t(project.rtl ? "mm.rtl" : "mm.ltr");
  }
  function each(q, fn) { Array.prototype.forEach.call(page.querySelectorAll(q), fn); }

  // il nome del pulsante compare sotto il suo gruppo al passaggio del mouse (come nel generatore di mappe)
  each(".im__sec", function (s) {
    var value = s.querySelector(".im__value");
    Array.prototype.forEach.call(s.querySelectorAll(".im__pal"), function (b) {
      function show() { value.textContent = b.getAttribute("aria-label") || ""; }
      function hide() { value.textContent = ""; }
      b.addEventListener("pointerenter", show);
      b.addEventListener("focus", show);
      b.addEventListener("pointerleave", hide);
      b.addEventListener("blur", hide);
    });
  });

  // ---------- lati delle due colonne (si ricorda nel browser) ----------
  var SIDE_KEY = "tfs.mm.side";
  var side = document.getElementById("im-side"), sideName = document.getElementById("im-side-name");
  try { page.classList.toggle("is-flipped", localStorage.getItem(SIDE_KEY) === "1"); } catch (e) { /* niente */ }
  side.addEventListener("click", function () {
    var flipped = page.classList.toggle("is-flipped");
    try { localStorage.setItem(SIDE_KEY, flipped ? "1" : "0"); } catch (e) { /* niente */ }
  });
  function sideShow() { sideName.textContent = side.getAttribute("aria-label") || ""; }
  function sideHide() { sideName.textContent = ""; }
  side.addEventListener("pointerenter", sideShow);
  side.addEventListener("focus", sideShow);
  side.addEventListener("pointerleave", sideHide);
  side.addEventListener("blur", sideHide);

  // ---------- annulla ----------
  function snapshot() {
    undo.push({ page: project.page, data: JSON.stringify(cur()) });
    if (undo.length > 40) undo.shift();
  }
  function undoLast() {
    var u = undo.pop();
    if (!u || u.page >= project.pages.length) return;
    closeText();
    project.page = u.page;
    project.pages[u.page] = JSON.parse(u.data);
    sel = null;
    save(); sync(); redraw();
  }

  // ---------- testo di un balloon ----------
  function openText(b) {
    sel = { balloon: b };
    box.hidden = false;
    text.value = b.text;
    textSize.value = b.size;
    var k = canvas.clientWidth / M.W;
    var x = Math.max(0, Math.min(canvas.clientWidth - box.offsetWidth, b.x * k - box.offsetWidth / 2));
    var y = (b.y + b.h / 2) * k + 20;
    if (y + box.offsetHeight > canvas.clientHeight) y = (b.y - b.h / 2) * k - box.offsetHeight - 20;
    box.style.left = x + "px";
    box.style.top = Math.max(0, y) + "px";
    redraw();
  }
  function closeText() { box.hidden = true; }
  text.addEventListener("input", function () { if (sel && sel.balloon) { sel.balloon.text = text.value; save(); redraw(); } });
  textSize.addEventListener("input", function () { if (sel && sel.balloon) { sel.balloon.size = +textSize.value; save(); redraw(); } });
  document.getElementById("im-textok").addEventListener("click", function () { closeText(); sel = null; redraw(); });

  // ---------- puntatore ----------
  function point(e) {
    var r = canvas.getBoundingClientRect();
    return [Math.round((e.clientX - r.left) * M.W / r.width), Math.round((e.clientY - r.top) * M.H / r.height)];
  }
  function force(e) { return e.pointerType === "pen" && e.pressure ? Math.round((0.3 + e.pressure * 1.2) * 100) / 100 : 1; }
  function near(p, q) { return Math.hypot(p[0] - q[0], p[1] - q[1]) < 28; }
  function inside(b, p) { return Math.abs(p[0] - b.x) <= b.w / 2 && Math.abs(p[1] - b.y) <= b.h / 2; }
  function panelAt(p) {
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    var found = null;
    cur().panels.forEach(function (q) { M.path(g, q.pts); if (g.isPointInPath(p[0], p[1])) found = q; });
    g.restore();
    return found;
  }

  function pick(p) {
    var b = sel && sel.balloon;
    if (b && b.tail && near(p, b.tail)) return { kind: "tail", b: b };
    if (b && near(p, [b.x + b.w / 2, b.y + b.h / 2])) return { kind: "size", b: b };
    for (var i = cur().balloons.length - 1; i >= 0; i--) {
      if (inside(cur().balloons[i], p)) return { kind: "balloon", b: cur().balloons[i] };
    }
    var q = panelAt(p);
    return q ? { kind: "panel", panel: q } : null;
  }

  canvas.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "pen") penSeen = Date.now();
    if (drag || !project) return;
    if (e.pointerType === "touch" && Date.now() - penSeen < 1500) return; // il palmo appoggiato non disegna
    var rubber = e.button === 5 || !!(e.buttons & 32); // pennino girato dalla parte della gomma
    if (e.button !== 0 && !rubber) return;
    e.preventDefault();
    var p = point(e), now = rubber ? "erase" : tool;
    canvas.setPointerCapture(e.pointerId);
    if (now === "select") {
      var hit = pick(p);
      var wasText = !box.hidden;
      closeText();
      if (!hit) { sel = null; redraw(); return; }
      sel = hit.b ? { balloon: hit.b } : { panel: hit.panel };
      drag = { id: e.pointerId, kind: hit.kind, hit: hit, at: p, start: p, moved: false, wasText: wasText };
    } else if (now === "cut") {
      closeText();
      sel = null;
      drag = { id: e.pointerId, cut: true, from: p, to: p };
    } else {
      closeText();
      sel = null;
      snapshot();
      var w = now === "erase" ? Math.max(20, widthInput.value * 5) : +widthInput.value * (now === "ink" ? 1.2 : 1);
      var stroke = { c: now, w: w, p: [[p[0], p[1], force(e)]] };
      cur().strokes.push(stroke);
      drag = { id: e.pointerId, stroke: stroke };
    }
    redraw();
  });

  canvas.addEventListener("pointermove", function (e) {
    if (e.pointerType === "pen") penSeen = Date.now();
    if (!drag || e.pointerId !== drag.id) return;
    var p = point(e);
    if (drag.stroke) drag.stroke.p.push([p[0], p[1], force(e)]);
    else if (drag.cut) {
      var a = drag.from;
      // quasi orizzontale o quasi verticale: si raddrizza
      if (Math.abs(p[1] - a[1]) < Math.abs(p[0] - a[0]) * 0.09) p = [p[0], a[1]];
      else if (Math.abs(p[0] - a[0]) < Math.abs(p[1] - a[1]) * 0.09) p = [a[0], p[1]];
      drag.to = p;
    } else {
      if (!drag.moved) {
        if (Math.hypot(p[0] - drag.start[0], p[1] - drag.start[1]) < 6) return;
        drag.moved = true;
        // una vignetta senza immagine non si sposta: niente passo da annullare
        if (drag.kind !== "panel" || (drag.hit.panel.img && project.mode === "manga")) snapshot();
      }
      var dx = p[0] - drag.at[0], dy = p[1] - drag.at[1], b = drag.hit.b;
      drag.at = p;
      if (drag.kind === "tail") b.tail = p;
      else if (drag.kind === "size") {
        b.w = Math.max(80, Math.abs(p[0] - b.x) * 2);
        b.h = Math.max(50, Math.abs(p[1] - b.y) * 2);
      } else if (drag.kind === "balloon") {
        b.x += dx; b.y += dy;
        if (b.tail) b.tail = [b.tail[0] + dx, b.tail[1] + dy];
      } else if (drag.hit.panel.img && project.mode === "manga") {
        drag.hit.panel.img.x += dx;
        drag.hit.panel.img.y += dy;
      }
    }
    redraw();
  });

  function cut(a, b) {
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 60) return;
    // si taglia la vignetta che contiene il centro del tratto
    var q = panelAt([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
    if (!q) return;
    var parts = M.split(q.pts, a, b);
    var small = parts.some(function (pts) {
      if (pts.length < 3) return true;
      var r = M.bounds(pts);
      return r.w < 60 || r.h < 60;
    });
    if (small) return;
    if (project.rtl && Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0])) parts.reverse();
    snapshot();
    var list = cur().panels;
    list.splice(list.indexOf(q), 1, { pts: parts[0], img: q.img }, { pts: parts[1] });
    save();
  }

  function end(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    if (d.cut) cut(d.from, d.to);
    else if (d.stroke || d.moved) save();
    // un tocco su un balloon senza trascinarlo apre il testo
    if (d.kind === "balloon" && !d.moved) openText(d.hit.b);
    redraw();
  }
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);

  // rotella: ingrandisce l'immagine della vignetta sotto il mouse
  canvas.addEventListener("wheel", function (e) {
    var q = panelAt(point(e));
    if (project.mode !== "manga" || !q || !q.img) return;
    e.preventDefault();
    q.img.s = Math.max(0.05, Math.min(10, q.img.s * (e.deltaY < 0 ? 1.06 : 1 / 1.06)));
    save(); redraw();
  }, { passive: false });

  // ---------- comandi ----------
  var ask = document.getElementById("im-ask"), answer = null;
  function confirm(then) { answer = then; ask.hidden = false; document.getElementById("im-no").focus(); }
  document.getElementById("im-no").addEventListener("click", function () { ask.hidden = true; });
  document.getElementById("im-yes").addEventListener("click", function () { ask.hidden = true; if (answer) answer(); });

  function on(id, fn) {
    document.getElementById(id).addEventListener("click", function () { if (project) { fn(); sync(); redraw(); } });
  }
  function reset() { closeText(); sel = null; }

  each("button[data-mode]", function (b) {
    b.addEventListener("click", function () { setMode(b.getAttribute("data-mode")); });
  });
  function setMode(mode) {
    if (!project) return;
    reset();
    project.mode = mode;
    tool = mode === "storyboard" ? "pencil" : "select";
    save(); sync(); redraw();
  }
  each("button[data-tool]", function (b) {
    b.addEventListener("click", function () { reset(); tool = b.getAttribute("data-tool"); sync(); redraw(); });
  });
  each("[data-template]", function (b) {
    b.addEventListener("click", function () {
      function apply() {
        snapshot();
        var old = cur().panels.filter(function (p) { return p.img; }).map(function (p) { return p.img.id; });
        cur().panels = M.template(b.getAttribute("data-template"), project.rtl);
        // le immagini già messe passano nelle nuove vignette, nell'ordine di lettura
        old.slice(0, cur().panels.length).forEach(function (id, i) { place(cur().panels[i], id); });
        reset(); save(); redraw();
      }
      var lost = cur().panels.filter(function (p) { return p.img; }).length >
        M.template(b.getAttribute("data-template"), false).length;
      if (lost) confirm(apply); else apply();
    });
  });
  each("[data-add]", function (b) {
    b.addEventListener("click", function () {
      snapshot();
      var type = b.getAttribute("data-add");
      var r = sel && sel.panel ? M.bounds(sel.panel.pts) : { x: 0, y: 0, w: M.W, h: M.H };
      var bw = type === "sfx" ? 360 : type === "box" ? 320 : 280, bh = type === "box" ? 100 : type === "sfx" ? 150 : 180;
      var x = Math.round(r.x + r.w / 2), y = Math.round(r.y + Math.min(r.h / 2, 160));
      var item = { type: type, x: x, y: y, w: bw, h: bh, size: type === "sfx" ? 90 : 30, text: type === "sfx" ? "BOOM!" : "..." };
      if (type === "speech" || type === "thought" || type === "shout") item.tail = [x - 60, y + bh / 2 + 70];
      cur().balloons.push(item);
      tool = "select";
      sync(); save();
      openText(item);
      text.select();
      text.focus();
    });
  });

  on("im-undo", undoLast);
  on("im-clear", function () {
    if (!cur().strokes.length) return;
    snapshot();
    cur().strokes = [];
    save();
  });
  on("im-delete", function () {
    if (!sel) return;
    var list = cur().panels;
    if (sel.balloon) {
      snapshot();
      cur().balloons.splice(cur().balloons.indexOf(sel.balloon), 1);
    } else if (sel.panel.img) {
      snapshot();
      delete sel.panel.img;
    } else if (list.length > 1) {
      snapshot();
      list.splice(list.indexOf(sel.panel), 1);
    }
    reset(); save();
  });
  on("im-dir", function () {
    reset();
    project.rtl = !project.rtl;
    // si specchiano le vignette di tutte le tavole: l'ordine di lettura segue il nuovo verso
    project.pages.forEach(function (pg) {
      pg.panels.forEach(function (p) {
        p.pts = p.pts.map(function (q) { return [M.W - q[0], q[1]]; }).reverse();
        if (p.img) p.img.x = M.W - p.img.x;
      });
      pg.balloons.forEach(function (b) { b.x = M.W - b.x; if (b.tail) b.tail = [M.W - b.tail[0], b.tail[1]]; });
      pg.strokes.forEach(function (s) { s.p.forEach(function (q) { q[0] = M.W - q[0]; }); });
    });
    undo = [];
    save();
  });
  on("im-prev", function () { if (project.page > 0) { reset(); project.page--; save(); } });
  on("im-next", function () { if (project.page < project.pages.length - 1) { reset(); project.page++; save(); } });
  on("im-addpage", function () {
    if (project.pages.length >= 100) return;
    reset();
    project.pages.splice(++project.page, 0, blankPage(project.rtl));
    undo = [];
    save();
  });
  on("im-delpage", function () {
    if (project.pages.length < 2) return;
    confirm(function () {
      reset();
      project.pages.splice(project.page, 1);
      project.page = Math.min(project.page, project.pages.length - 1);
      undo = [];
      save(); sync(); redraw();
    });
  });
  on("im-under", function () { under = !under; });
  on("im-flip", function () {
    var q = sel && sel.panel;
    if (!q || !q.img) return;
    snapshot();
    q.img.flip = !q.img.flip;
    save();
  });
  var big = document.getElementById("im-big");
  big.addEventListener("click", function () {
    var onNow = page.classList.toggle("is-big");
    big.setAttribute("aria-pressed", onNow);
    // con la tavola grande le colonne restano ai lati, i comandi continuano a funzionare
    closeText();
    fit();
  });

  // ---------- immagini ----------
  function place(panel, id) {
    var im = images[id], r = M.bounds(panel.pts);
    if (!im || !im.naturalWidth) return;
    panel.img = { id: id, x: Math.round(r.x + r.w / 2), y: Math.round(r.y + r.h / 2), s: Math.max(r.w / im.naturalWidth, r.h / im.naturalHeight) };
  }
  var imgFile = document.getElementById("im-imgfile");
  on("im-addimg", function () {
    if (!sel || !sel.panel) {
      sel = { panel: cur().panels.filter(function (p) { return !p.img; })[0] || cur().panels[0] };
    }
    imgFile.value = "";
    imgFile.click();
  });
  imgFile.addEventListener("change", function () {
    var f = imgFile.files[0];
    if (!f || !/^image\/(png|jpeg|webp)$/.test(f.type)) return;
    var panel = sel && sel.panel || cur().panels[0];
    var url = URL.createObjectURL(f), im = new Image();
    im.onload = function () {
      // le immagini troppo grandi si rimpiccioliscono: 2000 px sul lato lungo
      var k = Math.min(1, 2000 / Math.max(im.width, im.height));
      var c = document.createElement("canvas");
      c.width = Math.round(im.width * k);
      c.height = Math.round(im.height * k);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      var data = c.toDataURL("image/webp", 0.92), id = uid(); // webp tiene la trasparenza
      addAsset(id, data);
      store.set(ASSET + id, data).catch(fail);
      images[id].onload = function () {
        snapshot();
        place(panel, id);
        tool = "select";
        save(); sync(); redraw();
      };
    };
    im.onerror = function () { URL.revokeObjectURL(url); };
    im.src = url;
  });

  document.addEventListener("keydown", function (e) {
    if (!project || !page.classList.contains("is-entered")) return;
    if (e.key === "Escape") {
      if (!ask.hidden) ask.hidden = true;
      else if (!box.hidden) { closeText(); redraw(); }
      else if (page.classList.contains("is-big")) big.click();
      return;
    }
    if (e.target === text) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undoLast(); }
    if (e.key === "Delete") document.getElementById("im-delete").click();
  });
  document.addEventListener("tfs:lang", function () { window.setTimeout(sync, 0); });

  // ---------- avvio ----------
  function load() {
    return store.get(KEY).then(function (d) {
      project = d && d.app === "tfs-manga" ? d : blank();
      return store.keys();
    }).then(function (keys) {
      var used = JSON.stringify(project);
      return Promise.all(keys.filter(function (k) { return String(k).indexOf(ASSET) === 0; }).map(function (k) {
        var id = k.slice(ASSET.length);
        if (used.indexOf('"' + id + '"') < 0) return store.del(k); // immagini non più usate
        return store.get(k).then(function (data) { addAsset(id, data); });
      }));
    }).catch(function () {
      project = project || blank();
      fail();
    });
  }

  var ready = null;
  window.TFS_MANGA_ED = {
    enter: function (mode) {
      ready = ready || load();
      ready.then(function () { setMode(mode); fit(); });
    },
    project: function () { return project; },
    images: images,
    assets: assets,
    confirm: confirm,
    under: function () { return under; },
    // sostituisce il progetto con uno caricato da file (già controllato da files.js)
    replace: function (next, data) {
      reset();
      Object.keys(data).forEach(function (id) { addAsset(id, data[id]); store.set(ASSET + id, data[id]).catch(fail); });
      project = next;
      undo = [];
      save(); sync(); redraw();
    },
    blank: blank
  };
})();
