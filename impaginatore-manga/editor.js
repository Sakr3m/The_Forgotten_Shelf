/* Impaginatore Manga: progetto, salvataggio e strumenti.
   Tutto resta nel browser del visitatore (IndexedDB): al sito non va niente. */
(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var M = window.TFS_MANGA, store = window.TFS_STORE, V = window.TFS_MANGA_VIEW;
  var KEY = "manga:project", ASSET = "manga:asset:";
  var page = document.getElementById("page");
  var canvas = document.getElementById("im-canvas");
  var g = canvas.getContext("2d");
  var box = document.getElementById("im-textbox");
  var text = document.getElementById("im-text");
  var textSize = document.getElementById("im-textsize");
  var SIZES = [16, 22, 30, 40, 50, 64, 80, 110, 160]; // le nove gradazioni della grandezza del testo
  var widthInput = document.getElementById("im-width");
  var WIDTHS = [1, 2, 3, 4, 6, 9, 13, 20, 30]; // le nove gradazioni della barra della grandezza
  var note = document.getElementById("im-note");
  var help = document.getElementById("im-help");

  var project = null;
  // gli extra di pro.js: righello, prospettiva, stabilizzatore, aggancio, guide
  var opts = { steady: 0, ruler: false, persp: false, vp: [500, 500], snap: false, guides: false,
    font: "", size: null, marks: null }; // carattere e grandezza dei prossimi balloon; segni del controllo stampa
  var assets = {};  // id -> dati dell'immagine (data:...)
  var images = {};  // id -> Image pronta da disegnare
  // strumenti: select (vignette e balloon), pan (solo immagini), shape, cut, draw, image (carica nelle vignette vuote)
  var tool = "select", form = "rect", sel = null, drag = null, undo = [], redo = [], penSeen = 0;
  var fingers = {}, pinch = null, reach = 28; // dita appoggiate, ingrandimento a due dita, quanto vicino bisogna toccare una maniglia
  var held = false; // Ctrl (Cmd) giù: la mano
  var brush = "pencil", ink = "#000000";
  var F = window.TFS_MANGA_FONTS, lastFont = { comic: "comic", story: "story", action: "action" }, fontAsked = null;
  var SIZE = { pencil: 1, pen: 0.8, ink: 1.2, brush: 2.5, marker: 4, tone: 8, white: 2.5 };

  function t(key) { return (window.TFS_T && window.TFS_T(key)) || key; }
  function emptyPage() { return { panels: [], strokes: [], balloons: [] }; }
  function firstPage(rtl) { return { panels: M.template("four", rtl), strokes: [], balloons: [], ex: "four" }; }
  function blank() { return { app: "tfs-manga", v: 1, rtl: false, page: 0, pages: [firstPage(false)] }; }
  function editing() { return page.classList.contains("is-full"); }
  function cur() { return project.pages[project.page]; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  // ---------- salvataggio ----------
  var saveTimer = 0, dirty = false;
  function save() {
    dirty = true;
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(flush, 250);
  }

  function fail() { window.TFS_SAVE_WARN(true); } // immagine o progetto non salvati

  // Due frasi a turno sotto il foglio, 5 secondi l'una (la dissolvenza è in style.css): prima quella sul dispositivo, poi condivisione e sostegno
  var NOTES = ["mm.note", "mm.noteUse"], noteAt = 0;
  function caption() {
    note.style.width = "";
    note.textContent = t(NOTES[noteAt]);
  }
  // al cambio di frase il riquadro si allarga o si restringe piano, così rombi e righe non saltano
  function nextNote() {
    var from = window.getComputedStyle(note).width;
    noteAt = (noteAt + 1) % NOTES.length;
    caption();
    var to = window.getComputedStyle(note).width;
    if (from === "auto" || from === to) return;
    note.style.transition = "none";
    note.style.width = from;
    void note.offsetWidth; // fissa il punto di partenza
    note.style.transition = "";
    note.style.width = to;
  }
  note.addEventListener("transitionend", function () { note.style.width = ""; });
  note.addEventListener("animationiteration", nextNote);
  note.addEventListener("animationstart", function () { noteAt = 0; caption(); });
  document.addEventListener("tfs:lang", caption);
  caption();
  function flush() {
    window.clearTimeout(saveTimer);
    if (!project || !dirty) return;
    dirty = false;
    store.set(KEY, project).then(function () { window.TFS_SAVE_WARN(false); })
      .catch(function () { dirty = true; window.TFS_SAVE_WARN(true); });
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
      M.gaps(gap("gx"), gap("gy"));
      V.apply(g, canvas);
      g.clearRect(0, 0, M.W * 2, M.H);
      M.page(g, cur(), { images: images, bw: project.bw, layers: project.layers });
      // se un carattere sta ancora arrivando, appena c'è si ridisegna (una volta sola per ogni testo)
      var key = JSON.stringify(cur().balloons), wait = key !== fontAsked && F.load(cur().balloons);
      if (wait) { fontAsked = key; wait.then(redraw); }
      if (editing()) overlay();
    });
  }

  function gap(k) { return project.gx === undefined && k === "gx" || project.gy === undefined && k === "gy" ? 16 : project[k]; }
  function wide() { return M.width(cur()); }
  function locked(k) { return !!(project.layers && project.layers[k]); } // strato nascosto o bloccato: non si tocca
  function handle(p) {
    g.fillStyle = "#e0a52e";
    g.strokeStyle = "#000";
    g.lineWidth = 2 / V.zoom();
    g.beginPath();
    g.arc(p[0], p[1], 12 / V.zoom(), 0, 7); // le maniglie restano della stessa grandezza anche a foglio ingrandito
    g.fill();
    g.stroke();
  }

  // le vignette in ordine di lettura: dall'alto in basso, poi da sinistra (o da destra)
  function reading(pg) {
    return (pg || cur()).panels.slice().sort(function (a, b) {
      var p = M.bounds(a.pts), q = M.bounds(b.pts);
      if (Math.abs(p.y - q.y) > 90) return p.y - q.y;
      return project.rtl ? (q.x + q.w) - (p.x + p.w) : p.x - q.x;
    });
  }

  // segni che servono solo mentre si lavora: numeri di lettura, "+" nelle vignette vuote, selezione, tratti in corso
  function overlay() {
    if (opts.guides) {
      g.lineWidth = 2 / V.zoom();
      g.setLineDash([10, 8]);
      g.strokeStyle = "#d0312d"; // taglio
      g.strokeRect(25, 25, wide() - 50, M.H - 50);
      g.strokeStyle = "#2f62c9"; // area sicura per i testi
      g.strokeRect(75, 75, wide() - 150, M.H - 150);
      if (cur().wide) { g.beginPath(); g.moveTo(M.W, 0); g.lineTo(M.W, M.H); g.stroke(); }
      g.setLineDash([]);
    }
    if (opts.persp && tool === "draw") { // raggi verso il punto di fuga
      var v = opts.vp;
      g.lineWidth = 1 / V.zoom();
      g.strokeStyle = "rgba(47,98,201,0.5)";
      g.beginPath();
      for (var k = 0; k < 24; k++) {
        g.moveTo(v[0], v[1]);
        g.lineTo(v[0] + Math.cos(k * Math.PI / 12) * 3000, v[1] + Math.sin(k * Math.PI / 12) * 3000);
      }
      g.stroke();
      handle(v);
    }
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (tool === "select") {
      g.font = '700 34px "Cormorant Garamond", serif';
      g.fillStyle = "#000"; // neri sulla carta bianca; il filo bianco li tiene leggibili anche sopra le immagini scure
      g.strokeStyle = "#fff";
      g.lineWidth = 4;
      g.lineJoin = "round";
      reading().forEach(function (p, i) {
        var b = M.bounds(p.pts);
        var n = String(i + 1), x = project.rtl ? b.x + b.w - 30 : b.x + 30;
        g.strokeText(n, x, b.y + 30);
        g.fillText(n, x, b.y + 30);
      });
    }
    if (tool === "image") {
      g.strokeStyle = "rgba(0,0,0,0.25)";
      cur().panels.forEach(function (p, i, all) {
        if (p.img) return;
        var c = M.center(p.pts, all.slice(i + 1).map(function (q) { return q.pts; }));
        if (c.d < 14) return; // coperta del tutto: niente "+"
        var arm = Math.max(8, Math.min(30, c.d * 0.6)); // nelle vignette strette il "+" si fa piccolo
        g.lineWidth = Math.max(3, arm / 5);
        g.beginPath();
        g.moveTo(c.x - arm, c.y); g.lineTo(c.x + arm, c.y);
        g.moveTo(c.x, c.y - arm); g.lineTo(c.x, c.y + arm);
        g.stroke();
      });
    }
    g.lineWidth = 4;
    g.lineJoin = "round";
    g.strokeStyle = "#e0a52e";
    if (sel && sel.panel) {
      M.path(g, sel.panel.pts);
      g.stroke();
      if (tool === "select" && sel.panel.pts.length <= 12) sel.panel.pts.forEach(handle); // i cerchi non hanno angoli da tirare
      if (tool === "select" && sel.panel.fx && sel.panel.fx.k !== "speed") handle([sel.panel.fx.x, sel.panel.fx.y]);
    }
    if (sel && sel.balloon) {
      var b = sel.balloon;
      g.setLineDash([12, 8]);
      g.strokeRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
      g.setLineDash([]);
      handle([b.x + b.w / 2, b.y + b.h / 2]);
      if (b.tail) handle(b.tail);
      (b.tails || []).forEach(handle);
    }
    (opts.marks || []).forEach(function (m) {
      if (m.page !== project.page) return;
      var r = 20 / Math.sqrt(V.zoom());
      g.beginPath();
      g.arc(m.x, m.y, r, 0, 7);
      g.fillStyle = "#d0312d";
      g.fill();
      g.fillStyle = "#fff";
      g.font = "700 " + Math.round(r * 1.2) + 'px "EB Garamond", serif';
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(String(m.n), m.x, m.y);
    });
    if (drag && (drag.cut || drag.trace || drag.box)) {
      var line = drag.trace || (drag.box ? outline(drag.from, drag.to) : [drag.from, drag.to]);
      g.setLineDash([16, 10]);
      g.beginPath();
      line.forEach(function (q, i) { if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); });
      g.stroke();
      g.setLineDash([]);
    }
  }

  function holder() { return document.getElementById("im-frame").parentNode; }
  function fit() {
    if (project) V.width(wide());
    V.fit(canvas, holder());
    redraw();
  }
  window.addEventListener("resize", fit);

  // ---------- stato dei comandi ----------
  var listeners = [];
  function sync() {
    if (!project) return;
    canvas.setAttribute("data-tool", editing() ? (tool === "move" || held ? "pan" : tool) : "view");
    document.getElementById("im-zoomfit").disabled = V.zoom() <= 1;
    each("button[data-tool]", function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-tool") === tool); });
    each("[data-shape]", function (b) { b.setAttribute("aria-checked", b.getAttribute("data-shape") === form); });
    each("[data-brush]", function (b) { b.setAttribute("aria-checked", b.getAttribute("data-brush") === brush); });
    each("[data-ink]", function (b) { b.setAttribute("aria-checked", b.getAttribute("data-ink") === ink); });
    // tratto e colore si accendono solo con il disegno
    var brushButton = document.getElementById("im-brushbtn"), colorButton = document.getElementById("im-colorbtn");
    brushButton.disabled = colorButton.disabled = tool !== "draw";
    brushButton.querySelector("svg").innerHTML = page.querySelector('[data-brush="' + brush + '"] svg').innerHTML;
    colorButton.querySelector("circle").style.fill = ink;
    document.getElementById("im-page").textContent = (project.page + 1) + " / " + project.pages.length;
    var many = project.pages.length > 1, pager = document.getElementById("im-pager");
    pager.classList.toggle("is-single", !many);
    document.getElementById("im-pager-n").textContent = (project.page + 1) + " / " + project.pages.length;
    document.getElementById("im-page-prev").disabled = project.page === 0;
    document.getElementById("im-page-next").disabled = project.page === project.pages.length - 1;
    // il verso di lettura si legge nell'icona: freccia a destra (di base) o a sinistra
    document.getElementById("im-dir").classList.toggle("is-rtl", project.rtl);
    help.textContent = t("mm.help." + tool);
    listeners.forEach(function (fn) { fn(); });
  }
  function each(q, fn) { Array.prototype.forEach.call(page.querySelectorAll(q), fn); }

  function setTool(next) {
    reset();
    tool = next;
    sync(); redraw();
  }

  // ---------- testi nelle varie lingue ----------
  // balloon.text è il testo della lingua in vista (disegno e scaricamento non cambiano), balloon.tx quelli delle altre.
  // La prima lingua del progetto fa da traccia: dove manca una traduzione si legge la sua
  function swapLang(pg, from, to) {
    var base = (project.langs || [])[0];
    if (from === to || !from || !to) return;
    pg.balloons.forEach(function (b) {
      var tx = b.tx || {}, first = from === base ? b.text : tx[base];
      if (from === base || b.text !== first) tx[from] = b.text;
      var next = tx[to] !== undefined ? tx[to] : first !== undefined ? first : b.text;
      delete tx[to];
      b.text = next;
      if (Object.keys(tx).length) b.tx = tx; else delete b.tx;
    });
  }
  function setLang(code) {
    if (code === project.lang) return;
    reset();
    project.pages.forEach(function (pg) { swapLang(pg, project.lang, code); });
    project.lang = code;
    save(); sync(); redraw();
  }

  // ---------- annulla e ripristina ----------
  // Ogni voce dice cosa fare: rimettere una tavola com'era, rimetterne o toglierne una, spostarla, specchiare tutto.
  // Eseguendola si ottiene la voce contraria, che va nell'altra pila.
  function record(n) { n = n === undefined ? project.page : n; return { op: "set", page: n, data: JSON.stringify(project.pages[n]), lang: project.lang }; }
  function push(entry) {
    undo.push(entry);
    redo = [];
    if (undo.length > (window.TFS_DEVICE.isTablet ? 20 : 40)) undo.shift();
  }
  function snapshot() { push(record()); }
  function mirror() { // verso di lettura: si specchiano tutte le tavole
    project.rtl = !project.rtl;
    project.pages.forEach(mirrorOne);
  }
  function mirrorOne(pg) {
      var w = M.width(pg);
      function flip(q) { return [w - q[0], q[1]]; }
      pg.panels.forEach(function (p) {
        p.pts = p.pts.map(flip).reverse();
        if (p.img) { p.img.x = w - p.img.x; if (p.img.r) p.img.r = -p.img.r; }
        if (p.fx) { p.fx.x = w - p.fx.x; p.fx.a = (540 - p.fx.a) % 360; }
      });
      pg.balloons.forEach(function (b) { b.x = w - b.x; if (b.tail) b.tail = flip(b.tail); if (b.tails) b.tails = b.tails.map(flip); if (b.r) b.r = -b.r; });
      pg.strokes.forEach(function (st) { st.p.forEach(function (q) { q[0] = w - q[0]; }); });
  }
  // solo la tavola aperta, da destra a sinistra; "custom" perché cambiando gli spazi non torni com'era
  function mirrorPage() {
    snapshot();
    mirrorOne(cur());
    cur().custom = true;
    save(); redraw(); sync();
  }
  // il balloon scelto sopra (front) o sotto tutti gli altri
  function order(front) {
    var list = cur().balloons, i = sel && sel.balloon ? list.indexOf(sel.balloon) : -1;
    if (i < 0 || i === (front ? list.length - 1 : 0)) return;
    snapshot();
    var b = list.splice(i, 1)[0];
    if (front) list.push(b); else list.unshift(b);
    save(); redraw(); sync();
  }
  function apply(u) {
    var list = project.pages, was = project.page;
    if (u.op === "set") {
      var before = record(u.page);
      list[u.page] = JSON.parse(u.data);
      swapLang(list[u.page], u.lang, project.lang);
      project.page = u.page;
      return before;
    }
    if (u.op === "insert") {
      var added = JSON.parse(u.data);
      swapLang(added, u.lang, project.lang);
      list.splice(u.page, 0, added);
      project.page = u.page;
      return { op: "remove", page: u.page, back: was };
    }
    if (u.op === "remove") {
      var data = JSON.stringify(list.splice(u.page, 1)[0]);
      project.page = Math.max(0, Math.min(list.length - 1, u.back === undefined ? u.page : u.back));
      return { op: "insert", page: u.page, data: data, lang: project.lang };
    }
    if (u.op === "move") {
      list.splice(u.to, 0, list.splice(u.from, 1)[0]);
      project.page = u.to;
      return { op: "move", from: u.to, to: u.from };
    }
    mirror();
    return { op: "dir" };
  }
  // un'operazione sulle pagine fatta dalla schermata di base: si esegue e si ricorda
  function run(u) {
    reset();
    V.reset();
    push(apply(u));
  }
  function travel(from, to) {
    var u = from.pop();
    if (!u) return;
    var was = cur();
    reset();
    to.push(apply(u));
    if (cur() !== was && u.op !== "set") V.reset();
    V.width(wide());
    save(); sync(); fit();
  }
  function forget() { undo = []; redo = []; }

  // ---------- testo di un balloon ----------
  function openText(b) {
    sel = { balloon: b };
    box.hidden = false;
    text.value = b.text;
    textSize.value = SIZES.reduce(function (best, x, i) { return Math.abs(x - b.size) < Math.abs(SIZES[best] - b.size) ? i : best; }, 0);
    showFont(b);
    var under = V.place(b.x, b.y + b.h / 2), above = V.place(b.x, b.y - b.h / 2);
    var x = Math.max(0, Math.min(canvas.clientWidth - box.offsetWidth, under[0] - box.offsetWidth / 2));
    var y = under[1] + 20;
    if (y + box.offsetHeight > canvas.clientHeight) y = above[1] - box.offsetHeight - 20;
    box.style.left = x + "px";
    box.style.top = Math.max(0, Math.min(canvas.clientHeight - box.offsetHeight, y)) + "px";
    redraw();
  }
  function closeText() { box.hidden = true; }
  // il riquadro scrive con lo stesso carattere del balloon
  function showFont(b) {
    var d = F.find(b);
    each("[data-bfont]", function (x) { x.setAttribute("aria-checked", x.getAttribute("data-bfont") === d.k); });
    text.style.fontFamily = d.css + ", sans-serif";
    text.style.fontWeight = d.w;
  }
  each("[data-bfont]", function (x) {
    x.addEventListener("click", function () {
      if (!sel || !sel.balloon) return;
      var b = sel.balloon;
      b.f = x.getAttribute("data-bfont");
      lastFont[F.group(b.type)] = b.f;
      showFont(b); save(); redraw();
    });
  });
  text.addEventListener("input", function () { if (sel && sel.balloon) { sel.balloon.text = text.value; save(); redraw(); } });
  textSize.addEventListener("input", function () { if (sel && sel.balloon) { sel.balloon.size = SIZES[textSize.value]; save(); redraw(); } });
  document.getElementById("im-textok").addEventListener("click", function () { closeText(); sel = null; redraw(); sync(); });

  // ---------- puntatore ----------
  function point(e) { // con un decimale: a foglio ingrandito i tratti restano morbidi
    var p = V.point(canvas, e.clientX, e.clientY);
    return [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10];
  }
  function force(e) { return e.pointerType === "pen" && e.pressure ? Math.round((0.3 + e.pressure * 1.2) * 100) / 100 : 1; }
  function near(p, q) { return Math.hypot(p[0] - q[0], p[1] - q[1]) < reach; }
  function inside(b, p) {
    var q = M.unturn(b, p);
    return Math.abs(q[0] - b.x) <= b.w / 2 && Math.abs(q[1] - b.y) <= b.h / 2;
  }
  function panelAt(p) {
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    var found = null;
    cur().panels.forEach(function (q) { M.path(g, window.TFS_MANGA_PRO.bleed(q, wide())); if (g.isPointInPath(p[0], p[1])) found = q; });
    g.restore();
    return found;
  }

  function pick(p) {
    var i, q;
    if (tool === "select") { // vignette e balloon
      var b = sel && sel.balloon;
      if (b && b.tail && near(p, b.tail)) return { kind: "tail", b: b, i: -1 };
      for (i = 0; b && b.tails && i < b.tails.length; i++) if (near(p, b.tails[i])) return { kind: "tail", b: b, i: i };
      if (sel && sel.panel && sel.panel.fx && sel.panel.fx.k !== "speed" && near(p, [sel.panel.fx.x, sel.panel.fx.y])) return { kind: "focus", panel: sel.panel };
      if (b && near(p, [b.x + b.w / 2, b.y + b.h / 2])) return { kind: "size", b: b };
      if (sel && sel.panel && sel.panel.pts.length <= 12) {
        for (i = 0; i < sel.panel.pts.length; i++) if (near(p, sel.panel.pts[i])) return { kind: "corner", panel: sel.panel, i: i };
      }
      for (i = locked("text") ? -1 : cur().balloons.length - 1; i >= 0; i--) {
        if (inside(cur().balloons[i], p)) return { kind: "balloon", b: cur().balloons[i] };
      }
    }
    q = panelAt(p);
    return q ? { kind: "panel", panel: q } : null;
  }

  // via il gesto appena cominciato da un dito: stava arrivando il pennino, oppure un secondo dito
  function drop() {
    if (drag && drag.stroke) {
      var list = cur().strokes, i = list.indexOf(drag.stroke);
      if (i >= 0) list.splice(i, 1);
      undo.pop();
      sync();
    }
    drag = null;
  }
  function span(at) { // distanza e punto di mezzo fra le due dita: sulla tavola (at = "p") o sullo schermo ("c")
    var k = Object.keys(fingers), a = fingers[k[0]][at], b = fingers[k[1]][at];
    return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 };
  }

  canvas.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "pen") {
      penSeen = Date.now();
      if (drag && drag.touch) drop(); // il palmo si era appoggiato prima della punta
      fingers = {};
      pinch = null;
    }
    if (!project || !editing()) return;
    if (e.pointerType === "touch") {
      if (Date.now() - penSeen < 1500) return; // il palmo appoggiato non disegna
      fingers[e.pointerId] = { p: point(e), c: [e.clientX, e.clientY] };
      // con "Sposta immagine", due dita ingrandiscono e spostano l'immagine nella vignetta; se no, il foglio
      if (Object.keys(fingers).length === 2) {
        var m = span("p"), under = panelAt([m.x, m.y]);
        if (tool === "pan" && under && under.img) {
          e.preventDefault();
          drop();
          canvas.setPointerCapture(e.pointerId);
          sel = { panel: under };
          pinch = { q: under, at: m, moved: false };
          redraw();
          return;
        }
        e.preventDefault();
        drop();
        canvas.setPointerCapture(e.pointerId);
        pinch = { sheet: true, at: span("c"), moved: false };
        return;
      }
    }
    if (drag || pinch) return;
    if ((tool === "move" || (e.button === 0 && (e.ctrlKey || e.metaKey))) && e.button < 2) { // si sposta il foglio
      e.preventDefault();
     
      closeText();
      canvas.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, view: [e.clientX, e.clientY] };
      return;
    }
    reach = (e.pointerType === "mouse" ? 28 : 40) / V.zoom();
    var rubber = e.button === 5 || !!(e.buttons & 32); // pennino girato dalla parte della gomma
    var side = e.button === 1 || e.button === 2;       // tasto del pennino, tasto destro o rotella: si sposta l'immagine
    if (e.button !== 0 && !rubber && !side) return;
    e.preventDefault();
   
    var p = point(e), now = side ? "pan" : rubber ? "draw" : tool;
    window.setTimeout(sync, 0); // i pannelli seguono ciò che si sceglie
    canvas.setPointerCapture(e.pointerId);
    closeText();
    if (now === "draw" && opts.persp && near(p, opts.vp)) {
      drag = { id: e.pointerId, vp: true };
    } else if (now === "select" || now === "pan" || now === "image") {
      var hit = pick(p);
      if (!hit) { sel = null; redraw(); return; }
      sel = hit.b ? { balloon: hit.b } : { panel: hit.panel };
      drag = { id: e.pointerId, kind: hit.kind, hit: hit, at: p, start: p, moved: false, hand: side };
    } else if (now === "shape") {
      sel = null;
      drag = form === "free" ? { id: e.pointerId, trace: [p] } : { id: e.pointerId, box: true, from: p, to: p };
    } else if (now === "cut") {
      sel = null;
      drag = { id: e.pointerId, cut: true, from: p, to: p };
    } else if (locked("ink")) {
      sel = null;
    } else {
      sel = null;
      snapshot();
      var c = rubber ? "erase" : brush;
      var w = c === "erase" ? Math.max(20, WIDTHS[widthInput.value - 1] * 5) : Math.round(WIDTHS[widthInput.value - 1] * SIZE[c] * 10) / 10;
      var stroke = { c: c, w: w, p: [[p[0], p[1], force(e)]] };
      if (c !== "erase" && c !== "white") stroke.k = ink;
      cur().strokes.push(stroke);
      drag = { id: e.pointerId, stroke: stroke };
    }
    if (drag) drag.touch = e.pointerType === "touch";
    redraw();
  });

  canvas.addEventListener("pointermove", function (e) {
    if (e.pointerType === "pen") penSeen = Date.now();
    if (e.pointerType === "touch" && fingers[e.pointerId]) fingers[e.pointerId] = { p: point(e), c: [e.clientX, e.clientY] };
    if (pinch) {
      if (e.pointerType !== "touch" || Object.keys(fingers).length < 2) return;
      if (pinch.sheet) {
        var n = span("c");
        V.pan(canvas, n.x - pinch.at.x, n.y - pinch.at.y);
        V.zoomAt(canvas, holder(), n.d / pinch.at.d, n.x, n.y);
        pinch.at = n;
        sync(); redraw();
        return;
      }
      var m = span("p"), img = pinch.q.img;
      if (!pinch.moved) { snapshot(); pinch.moved = true; }
      img.x += m.x - pinch.at.x;
      img.y += m.y - pinch.at.y;
      pinch.at.x = m.x;
      pinch.at.y = m.y;
      var k = m.d / pinch.at.d;
      pinch.at.d = m.d;
      zoom(pinch.q, k);
      return;
    }
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.view) {
      V.pan(canvas, e.clientX - drag.view[0], e.clientY - drag.view[1]);
      drag.view = [e.clientX, e.clientY];
      redraw();
      return;
    }
    var p = point(e);
    if (drag.vp) opts.vp = p;
    else if (drag.stroke && (opts.ruler || opts.persp)) { // un segmento dritto, se serve verso il punto di fuga
      var list0 = drag.stroke.p, from = list0[0], to = p;
      if (opts.persp) {
        var ux = from[0] - opts.vp[0], uy = from[1] - opts.vp[1], len = Math.hypot(ux, uy) || 1;
        var along = ((p[0] - from[0]) * ux + (p[1] - from[1]) * uy) / len;
        to = [from[0] + ux / len * along, from[1] + uy / len * along];
      }
      var steps = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 12));
      list0.length = 1;
      for (var s = 1; s <= steps; s++) list0.push([from[0] + (to[0] - from[0]) * s / steps, from[1] + (to[1] - from[1]) * s / steps, from[2]]);
    }
    else if (drag.stroke) {
      // il pennino manda molti più segnali di quanti ne arrivino qui: si recuperano tutti, così le curve restano tonde
      var all = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
      (all.length ? all : [e]).forEach(function (ev) {
        var q = point(ev), list = drag.stroke.p, last = list[list.length - 1];
        // stabilizzatore: il tratto insegue la punta, e i tremolii si perdono
        var k = [1, 0.5, 0.28, 0.14][opts.steady];
        q = [Math.round((last[0] + (q[0] - last[0]) * k) * 10) / 10, Math.round((last[1] + (q[1] - last[1]) * k) * 10) / 10];
        if (Math.hypot(q[0] - last[0], q[1] - last[1]) >= 2 / V.zoom()) list.push([q[0], q[1], force(ev)]);
      });
    }
    else if (drag.trace) drag.trace.push(p);
    else if (drag.box) drag.to = p;
    else if (drag.cut) {
      var a = drag.from;
      // quasi orizzontale o quasi verticale: si raddrizza
      if (Math.abs(p[1] - a[1]) < Math.abs(p[0] - a[0]) * 0.09) p = [p[0], a[1]];
      else if (Math.abs(p[0] - a[0]) < Math.abs(p[1] - a[1]) * 0.09) p = [a[0], p[1]];
      drag.to = p;
    } else {
      var q = drag.hit.panel;
      var moving = drag.hand ? "pan" : tool;
      if (moving === "image") return; // qui si caricano soltanto le immagini
      if (moving === "pan" && (!q || !q.img)) return; // si sposta solo un'immagine
      if (!drag.moved) {
        if (Math.hypot(p[0] - drag.start[0], p[1] - drag.start[1]) < 6 / V.zoom()) return;
        drag.moved = true;
        snapshot();
      }
      var dx = p[0] - drag.at[0], dy = p[1] - drag.at[1], b = drag.hit.b;
      drag.at = p;
      if (drag.kind === "tail") { if (drag.hit.i < 0) b.tail = p; else b.tails[drag.hit.i] = p; }
      else if (drag.kind === "focus") { q.fx.x = p[0]; q.fx.y = p[1]; }
      else if (drag.kind === "size") {
        var u = M.unturn(b, p);
        b.w = Math.max(80, Math.abs(u[0] - b.x) * 2);
        b.h = Math.max(50, Math.abs(u[1] - b.y) * 2);
      } else if (drag.kind === "balloon") {
        b.x += dx; b.y += dy;
        if (b.tail) b.tail = [b.tail[0] + dx, b.tail[1] + dy];
        if (b.tails) b.tails = b.tails.map(function (c) { return [c[0] + dx, c[1] + dy]; });
      } else if (drag.kind === "corner") {
        if (opts.snap) p = snapPoint(p, q);
        q.pts[drag.hit.i] = [Math.max(0, Math.min(wide(), p[0])), Math.max(0, Math.min(M.H, p[1]))];
        cur().custom = true;
      } else if (moving === "pan") {
        q.img.x += dx;
        q.img.y += dy;
      } else { // sposta la vignetta, con la sua immagine
        if (q.fx) { q.fx.x += dx; q.fx.y += dy; }
        q.pts = q.pts.map(function (c) { return [c[0] + dx, c[1] + dy]; });
        if (q.img) { q.img.x += dx; q.img.y += dy; }
        cur().custom = true;
      }
    }
    redraw();
  });

  // l'aggancio: un angolo si allinea a margini, mezzeria e angoli delle altre vignette
  function snapPoint(p, own) {
    var xs = [50, wide() / 2, wide() - 50], ys = [50, M.H / 2, M.H - 50];
    cur().panels.forEach(function (q) {
      if (q !== own) q.pts.forEach(function (c) { xs.push(c[0]); ys.push(c[1]); });
    });
    function near1(v, list) {
      var best = v, d = 12 / V.zoom();
      list.forEach(function (c) { if (Math.abs(c - v) < d) { d = Math.abs(c - v); best = c; } });
      return best;
    }
    return [near1(p[0], xs), near1(p[1], ys)];
  }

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
    snapshot();
    var list = cur().panels;
    // le due parti restano come la vignetta di prima (retino, effetto, al vivo, senza bordo); l'immagine va alla prima
    var halves = parts.map(function (pts, i) {
      var half = JSON.parse(JSON.stringify(q)), r = M.bounds(pts);
      half.pts = pts;
      if (i) delete half.img;
      if (half.fx && half.fx.k !== "speed") { half.fx.x = Math.round(r.x + r.w / 2); half.fx.y = Math.round(r.y + r.h / 2); }
      return half;
    });
    list.splice(list.indexOf(q), 1, halves[0], halves[1]);
    cur().custom = true;
    save();
  }

  // il contorno della forma che si sta trascinando, richiuso
  function outline(a, b) {
    var pts = M.basic(form, Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
    return pts.concat([pts[0]]);
  }
  // un tocco senza trascinare mette la forma in una misura comoda
  function dropShape(a, b) {
    var w = Math.abs(b[0] - a[0]), h = Math.abs(b[1] - a[1]), x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]);
    if (w < 20 && h < 20) { w = h = 360; x = a[0] - 180; y = a[1] - 180; }
    else if (w < 60 || h < 60) return;
    x = Math.max(0, Math.min(wide() - w, x));
    y = Math.max(0, Math.min(M.H - h, y));
    add(M.basic(form, x, y, Math.min(w, wide()), Math.min(h, M.H)));
  }
  function draw(trace) { add(M.shape(trace, wide())); }
  function add(pts) {
    if (!pts || cur().panels.length >= 60) return;
    snapshot();
    cur().panels.push({ pts: pts });
    cur().custom = true;
    save();
  }

  function end(e) {
    delete fingers[e.pointerId];
    if (pinch) {
      if (Object.keys(fingers).length < 2) { if (pinch.moved) save(); pinch = null; }
      return;
    }
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    if (d.cut) cut(d.from, d.to);
    else if (d.trace) draw(d.trace);
    else if (d.box) dropShape(d.from, d.to);
    else if (d.stroke || d.moved) save();
    // un tocco su un balloon senza trascinarlo apre il testo; su una vignetta vuota, con le immagini, carica
    if (d.kind === "balloon" && !d.moved && !d.hand) openText(d.hit.b);
    if (d.kind === "panel" && !d.hand && tool === "image" && !d.hit.panel.img && e.type === "pointerup") pickImage();
    redraw();
  }
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  // la pressione lunga della penna o il suo tasto non devono aprire il menu del browser
  canvas.addEventListener("contextmenu", function (e) { if (editing()) e.preventDefault(); });

  // ingrandimento dell'immagine dentro la sua vignetta (rotella o pulsanti)
  function zoom(q, k) {
    if (!q || !q.img) return;
    q.img.s = Math.max(0.05, Math.min(10, q.img.s * k));
    save(); redraw();
  }
  canvas.addEventListener("wheel", function (e) { // rotella: l'immagine (con "Sposta immagine", sopra un'immagine) o il foglio
    if (!project || !editing()) return;
    e.preventDefault();
    var q = tool === "pan" && !e.ctrlKey && panelAt(point(e));
    if (q && q.img) {
      sel = { panel: q };
      zoom(q, e.deltaY < 0 ? 1.06 : 1 / 1.06);
    } else zoomSheet(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY);
  }, { passive: false });

  // ---------- ingrandimento del foglio ----------
  function zoomSheet(factor, cx, cy) {
    if (drag || pinch) return;
    closeText();
    V.zoomAt(canvas, holder(), factor, cx, cy);
    sync(); redraw();
  }
  document.getElementById("im-zoomfit").addEventListener("click", function () {
    if (!project) return;
    closeText();
    V.reset();
    sync(); fit();
  });
  // tenendo Ctrl (Cmd) il mouse diventa la mano che trascina il foglio
  function handy(on) { if (project && held !== on) { held = on; sync(); } }
  document.addEventListener("keyup", function (e) { if (!e.ctrlKey && !e.metaKey) handy(false); });
  window.addEventListener("blur", function () { handy(false); });

  // ---------- comandi ----------
  var ask = document.getElementById("im-ask"), answer = null;
  function confirm(then) { answer = then; ask.hidden = false; document.getElementById("im-no").focus(); }
  document.getElementById("im-no").addEventListener("click", function () { ask.hidden = true; });
  document.getElementById("im-yes").addEventListener("click", function () { ask.hidden = true; if (answer) answer(); });

  function on(id, fn) {
    document.getElementById(id).addEventListener("click", function () { if (project) { fn(); sync(); redraw(); } });
  }
  function reset() { closeText(); sel = null; }

  // ---------- menu a comparsa del banco (balloon, tratto e colore) ----------
  each("button[data-tool]", function (b) {
    b.addEventListener("click", function () { if (project) { setTool(b.getAttribute("data-tool")); } });
  });
  each("[data-shape]", function (b) {
    b.addEventListener("click", function () { form = b.getAttribute("data-shape"); sync(); });
  });
  each("[data-brush]", function (b) {
    b.addEventListener("click", function () { brush = b.getAttribute("data-brush"); sync(); });
  });
  each("[data-ink]", function (b) {
    b.addEventListener("click", function () {
      ink = b.getAttribute("data-ink");
      if (brush === "erase" || brush === "white") brush = "pencil"; // scegliendo un colore si torna a disegnare
      sync();
    });
  });
  each("[data-add]", function (b) {
    b.addEventListener("click", function () {
      if (!project) return;
       var type = b.getAttribute("data-add");
      var r = sel && sel.panel ? M.bounds(sel.panel.pts) : { x: 0, y: 0, w: wide(), h: M.H };
      var big = type === "sfx" || type === "impact", flat = type === "box" || type === "dark";
      var bw = big ? 360 : flat ? 320 : 280, bh = flat ? 100 : big ? 150 : 180;
      var x = Math.round(r.x + r.w / 2), y = Math.round(r.y + Math.min(r.h / 2, 160));
      var size = opts.size === null ? (big ? 80 : 30) : big ? Math.min(160, Math.round(opts.size * 8 / 3)) : opts.size;
      var item = { type: type, x: x, y: y, w: bw, h: bh, size: size, text: big ? "BOOM!" : "...", f: opts.font || lastFont[F.group(type)] };
      if (V.zoom() > 1) { // a foglio ingrandito il balloon nasce in mezzo a quello che si sta guardando
        var mid = canvas.getBoundingClientRect(), seen = point({ clientX: mid.left + mid.width / 2, clientY: mid.top + mid.height / 2 });
        item.x = x = Math.round(seen[0]);
        item.y = y = Math.round(seen[1]);
      }
      if (M.TAILED.indexOf(type) >= 0) item.tail = [x - 60, y + bh / 2 + 70];
      // i balloon si spostano e si scrivono con "sposta vignetta"
      setTool("select");
      snapshot();
      cur().balloons.push(item);
      save();
      openText(item);
      text.select();
      text.focus();
    });
  });

  function turn(step) {
    var n = project.page + step;
    if (n < 0 || n >= project.pages.length) return;
    reset();
    V.reset();
    project.page = n;
    save(); sync(); fit();
  }
  on("im-page-prev", function () { turn(-1); });
  on("im-page-next", function () { turn(1); });
  on("im-undo", function () { travel(undo, redo); });
  on("im-redo", function () { travel(redo, undo); });
  on("im-clear", function () {
    if (!cur().strokes.length) return;
    snapshot();
    cur().strokes = [];
    save();
  });
  // la tavola torna com'era appena scelta: le vignette della sua impaginazione (nessuna, se era una pagina vuota). Si può annullare
  on("im-reset", function () {
    var fresh = emptyPage(), ex = cur().ex;
    if (ex) { fresh.panels = M.template(ex, project.rtl); fresh.ex = ex; }
    if (JSON.stringify(fresh) === JSON.stringify(cur())) return;
    confirm(function () {
      snapshot();
      project.pages[project.page] = fresh;
      reset(); save(); sync(); redraw();
    });
  });
  document.getElementById("im-dup").addEventListener("click", function () { if (project) duplicate(); });
  on("im-delete", function () {
    if (!sel) return;
    if (sel.balloon) {
      snapshot();
      cur().balloons.splice(cur().balloons.indexOf(sel.balloon), 1);
    } else if (tool === "pan") { // con le immagini si toglie solo l'immagine
      if (!sel.panel.img) return;
      snapshot();
      delete sel.panel.img;
    } else {
      snapshot();
      cur().panels.splice(cur().panels.indexOf(sel.panel), 1);
      cur().custom = true;
    }
    reset(); save();
  });
  // ---------- Modifica: mezzo secondo di dissolvenza in uscita e mezzo in entrata ----------
  var swapping = false;
  function applyFull(v) {
    page.classList.toggle("is-full", v);
    reset();
   
    V.reset();
    held = false;
    tool = "select";
    sync();
    fit();
  }
  function setFull(v) {
    if (!project || swapping || v === editing()) return;
    reset();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return applyFull(v);
    swapping = true;
    window.TFS_SWAP(page, function () { applyFull(v); }, function () { swapping = false; });
  }
  document.getElementById("im-edit").addEventListener("click", function () { setFull(true); });
  document.getElementById("im-done").addEventListener("click", function () { setFull(false); });

  // ---------- immagini ----------
  function place(panel, id) {
    var im = images[id], r = M.bounds(panel.pts);
    if (!im || !im.naturalWidth) return;
    panel.img = { id: id, x: Math.round(r.x + r.w / 2), y: Math.round(r.y + r.h / 2), s: Math.max(r.w / im.naturalWidth, r.h / im.naturalHeight) };
  }
  var imgFile = document.getElementById("im-imgfile"), target = null;
  function pickImage() {
    if (!sel || !sel.panel) return;
    target = sel.panel;
    imgFile.value = "";
    imgFile.click();
  }
  // legge un file, lo riduce se è troppo grande e lo mette fra le immagini del progetto: dà il suo nome, o null
  function addImage(f) {
    return new Promise(function (done) {
      if (!f || !/^image\/(png|jpeg|webp)$/.test(f.type)) return done(null);
      var url = URL.createObjectURL(f), im = new Image();
      im.onload = function () {
        // 3200 px sul lato lungo (1600 sul tablet): a tutta pagina restano circa 300 DPI, buoni per la stampa
        var k = Math.min(1, (window.TFS_DEVICE.isTablet ? 1600 : 3200) / Math.max(im.width, im.height));
        var c = document.createElement("canvas");
        c.width = Math.round(im.width * k);
        c.height = Math.round(im.height * k);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        var data = c.toDataURL("image/webp", 0.92), id = uid(); // webp tiene la trasparenza
        addAsset(id, data);
        store.set(ASSET + id, data).catch(fail);
        images[id].onload = function () { redraw(); done(id); };
      };
      im.onerror = function () { URL.revokeObjectURL(url); done(null); };
      im.src = url;
    });
  }
  imgFile.addEventListener("change", function () {
    var panel = target;
    if (!panel) return;
    addImage(imgFile.files[0]).then(function (id) {
      if (!id) return;
      snapshot();
      place(panel, id);
      save(); sync(); redraw();
    });
  });

  document.addEventListener("keydown", function (e) {
    if (!project || !page.classList.contains("is-entered")) return;
    if (e.key === "Escape") {
      if (!ask.hidden) ask.hidden = true;
      else if (!box.hidden) { closeText(); redraw(); }
      else setFull(false);
      return;
    }
    if (e.target === text) return;
    // Annulla e Ripeti valgono anche dalla schermata di base (una pagina tolta per sbaglio torna)
    var k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && (k === "z" || k === "y")) {
      if (!ask.hidden) return;
      e.preventDefault();
      document.getElementById(k === "y" || e.shiftKey ? "im-redo" : "im-undo").click();
    } else if (k === "z" && e.shiftKey && !e.altKey && ask.hidden && !(e.target.closest && e.target.closest("input:not([type=range]), textarea"))) {
      e.preventDefault(); // Maiusc+Z ripete, come nel Generatore di mappe
      document.getElementById("im-redo").click();
    }
    if (!editing()) return;
    if (e.key === "Control" || e.key === "Meta") handy(true);
    // i tasti che agiscono sul foglio e su ciò che è scelto: non mentre si scrive, si legge l'anteprima o c'è una domanda
    var busy = !ask.hidden || document.querySelector("#im-book:not([hidden]), #im-words:not([hidden])") ||
      (e.target.closest && e.target.closest("input:not([type=range]), textarea, select, .lang, .music, .wall"));
    if (!busy && shortcut(e, k)) { e.preventDefault(); return; }
    if (e.key === "PageUp" || e.key === "PageDown") {
      e.preventDefault();
      document.getElementById(e.key === "PageUp" ? "im-page-prev" : "im-page-next").click();
    }
    if ((e.key === "Delete" || e.key === "Backspace") && !busy) { e.preventDefault(); document.getElementById("im-delete").click(); }
    if ((e.ctrlKey || e.metaKey) && (k === "c" || k === "v")) {
      e.preventDefault();
      if (k === "c") copy(); else paste();
    }
  });
  document.addEventListener("tfs:lang", function () { window.setTimeout(sync, 0); });

  // l'immagine scelta con "Seleziona e sposta immagine"
  function picture() { return tool === "pan" && sel && sel.panel && sel.panel.img; }
  function done() { save(); sync(); redraw(); }
  // frecce: sposta di poco (Maiusc: di più) l'immagine, il balloon o la vignetta scelta
  function nudge(dx, dy) {
    var img = picture(), b = sel.balloon, q = sel.panel;
    if (img) { img.x += dx; img.y += dy; }
    else if (b) {
      b.x += dx; b.y += dy;
      if (b.tail) b.tail = [b.tail[0] + dx, b.tail[1] + dy];
      if (b.tails) b.tails = b.tails.map(function (c) { return [c[0] + dx, c[1] + dy]; });
    } else {
      q.pts = q.pts.map(function (c) { return [c[0] + dx, c[1] + dy]; });
      if (q.img) { q.img.x += dx; q.img.y += dy; }
      if (q.fx) { q.fx.x += dx; q.fx.y += dy; }
      cur().custom = true;
    }
  }
  // + e -: l'immagine o il balloon scelto; se non c'è, il foglio
  function bigger(k) {
    var img = picture(), b = sel && sel.balloon;
    if (!img && !b) return zoomSheet(k > 1 ? 1.4 : 1 / 1.4);
    snapshot();
    if (img) img.s = Math.max(0.05, Math.min(10, img.s * k));
    else {
      b.w = Math.max(80, Math.round(b.w * k));
      b.h = Math.max(50, Math.round(b.h * k));
      b.size = Math.max(16, Math.min(160, Math.round(b.size * k)));
    }
    done();
  }
  function flipImage(img) {
    if (img.flip) delete img.flip; else img.flip = true;
    if (img.r) img.r = -img.r;
  }
  // la vignetta si specchia sul suo posto: forma, immagine dentro ed effetti
  function mirrorPanel(q) {
    var r = M.bounds(q.pts), axis = 2 * r.x + r.w;
    q.pts = q.pts.map(function (c) { return [axis - c[0], c[1]]; }).reverse();
    if (q.img) { q.img.x = axis - q.img.x; flipImage(q.img); }
    if (q.fx) { q.fx.x = axis - q.fx.x; q.fx.a = (540 - q.fx.a) % 360; }
    cur().custom = true;
  }
  // Ctrl+R e Maiusc+R: il balloon o l'immagine scelta, a passi di 15 gradi
  function rotate(step) {
    var o = sel && (sel.balloon || picture());
    if (!o) return;
    snapshot();
    o.r = ((o.r || 0) + step + 540) % 360 - 180;
    done();
  }
  function shortcut(e, k) {
    var ctrl = e.ctrlKey || e.metaKey;
    if (e.altKey) return false;
    if (!ctrl && (e.key === "+" || e.key === "=" || e.key === "-")) { if (!drag) bigger(e.key === "-" ? 1 / 1.1 : 1.1); return true; }
    if (k === "r" && (ctrl ? !e.shiftKey : e.shiftKey)) { rotate(ctrl ? 15 : -15); return true; }
    // Ctrl+S: la vignetta scelta con la sua immagine (con "Seleziona e sposta immagine", solo la foto). Maiusc+S: tutta la tavola
    if (k === "s" && ctrl && !e.shiftKey) {
      if (picture()) { snapshot(); flipImage(sel.panel.img); done(); }
      else if (tool === "select" && sel && sel.panel) { snapshot(); mirrorPanel(sel.panel); done(); }
      return true;
    }
    if (k === "s" && e.shiftKey && !ctrl) {
      if (cur().panels.length || cur().balloons.length || cur().strokes.length) { reset(); mirrorPage(); }
      return true;
    }
    if (ctrl && k === "d") {
      if (sel && (sel.balloon || tool === "select")) duplicate();
      return true;
    }
    var step = e.shiftKey ? 20 : 2;
    var d = !ctrl && { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d || !sel || e.target.type === "range" || !(sel.balloon || picture() || tool === "select")) return false;
    if (!e.repeat) snapshot();
    nudge(d[0], d[1]);
    done();
    return true;
  }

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

  // ---------- copia e incolla: un balloon o una vignetta, anche da una tavola all'altra ----------
  var clip = null;
  function copy() {
    if (!sel) return;
    clip = sel.balloon ? { balloon: JSON.stringify(sel.balloon) } : { panel: JSON.stringify(sel.panel) };
    sync();
  }
  function paste() {
    if (!clip) return;
    var item = JSON.parse(clip.balloon || clip.panel);
    snapshot();
    if (clip.balloon) {
      item.x += 30; item.y += 30;
      if (item.tail) item.tail = [item.tail[0] + 30, item.tail[1] + 30];
      if (item.tails) item.tails = item.tails.map(function (c) { return [c[0] + 30, c[1] + 30]; });
      cur().balloons.push(item);
      sel = { balloon: item };
    } else {
      item.pts = item.pts.map(function (c) { return [c[0] + 30, c[1] + 30]; });
      if (item.img) { item.img.x += 30; item.img.y += 30; }
      if (item.fx) { item.fx.x += 30; item.fx.y += 30; }
      cur().panels.push(item);
      cur().custom = true;
      sel = { panel: item };
    }
    save(); sync(); redraw();
  }

  // Duplica: come Ctrl+D, senza toccare quello che si era copiato
  function duplicate() {
    if (!sel) return;
    var kept = clip;
    copy(); paste();
    clip = kept;
    sync();
  }
  function goPage(n) {
    if (n === project.page || n < 0 || n >= project.pages.length) return;
    reset(); V.reset(); project.page = n; save(); sync(); fit();
  }

  var ready = null;
  window.TFS_MANGA_ED = {
    reading: reading,
    addImage: addImage,
    duplicate: duplicate,
    goPage: goPage,
    setLang: setLang,
    history: function (n) { push(record(n)); }, // una tavola diversa da quella aperta sta per cambiare
    select: function (next) { closeText(); tool = "select"; sel = next; sync(); redraw(); },
    pickImage: pickImage,
    zoomSheet: zoomSheet,
    enter: function () {
      ready = ready || load();
      ready.then(function () { sync(); fit(); });
    },
    project: function () { return project; },
    images: images,
    assets: assets,
    confirm: confirm,
    emptyPage: emptyPage,
    place: place,
   
    run: run,
    snapshot: snapshot,
    mirrorPage: mirrorPage,
    order: order,
    onSync: function (fn) { listeners.push(fn); },
    opts: opts,
    selection: function () { return sel; },
    tool: function () { return tool; },
    editing: editing,
    save: save,
    redraw: redraw,
    sync: sync,
    fit: fit,
    copy: copy,
    paste: paste,
    clipboard: function () { return !!clip; },
    // dopo un cambio fatto dalla schermata di base
    changed: function () { reset(); save(); sync(); fit(); },
    // sostituisce il progetto con uno caricato da file (già controllato da files.js)
    replace: function (next, data) {
      reset();
      Object.keys(data).forEach(function (id) { addAsset(id, data[id]); store.set(ASSET + id, data[id]).catch(fail); });
      project = next;
      forget();
      V.reset();
      save(); sync(); fit();
    }
  };
})();
