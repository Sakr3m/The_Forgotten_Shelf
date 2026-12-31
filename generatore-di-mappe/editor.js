/* Generatore di mappe: comandi, strumenti, salvataggio ed esportazione.
   Tutto resta nel browser del visitatore (mappa in IndexedDB, scelte in localStorage) o in file che scarica lui: al sito non va niente. */

(function () {
  if (window.TFS_DEVICE.isMobile && !window.TFS_DEVICE.isPhone) return; // PC e versione verticale (phone.js)

  var M = window.TFS_MAP;
  // Telefono e tablet (anche in orizzontale, con il banco di modifica): tutto più leggero, per non chiedere troppo
  // al dispositivo. Meno punti sullo schermo, meno varianti dei disegni, meno passi da annullare e niente immagini enormi.
  M.light = window.TFS_DEVICE.isPhone || window.TFS_DEVICE.isTablet;
  var KEY = "tfs-map-v1";
  var page = document.getElementById("page");
  var stage = document.getElementById("mg-stage");
  var frame = document.getElementById("mg-frame");
  var canvas = document.getElementById("mg-canvas");
  var g = canvas.getContext("2d");
  var nameInput = document.getElementById("mg-name");
  var nameBox = document.getElementById("mg-namebox");
  var ask = document.getElementById("mg-ask");

  var F = window.TFS_MAP_FONTS;
  var opts = { shape: "wide", type: "continent", content: "full", style: "color", styleSet: "", tool: "move", size: "1", textSize: "25", font: F.DEFAULT, biome: "meadow", seaBiome: "w_sea", compass: "1", art: "painted", density: "one", road: "trail", outSize: "std", outType: "png", lastWater: "w_sea", lastGround: "meadow", lastNature: "hill", lastBuilt: "camp", v_marker: "x", v_wall: "wall", blankFrom: "", lastLink: "river", lastPaint: "ground", lastShape: "land", v_realm: "r1", realmMode: "smart", gen: null, next: "" };
  // ogni sezione ricorda la sua grandezza; opts.size è quella dello strumento in mano
  ["shape", "paint", "erase", "realm", "links", "built", "marker", "other"].forEach(function (k) { opts["size_" + k] = "1"; });
  Object.keys(M.VARIANTS).forEach(function (k) { opts["v_" + k] = M.VARIANTS[k][0][0]; }); // la variante scelta di ogni strumento
  var editing = false; // vero solo nel banco di lavoro: fuori la mappa si genera e basta
  var world = null;
  var rev = 0;
  var edited = false; // ci sono ritocchi a mano che una nuova generazione butterebbe via
  var undo = [], redo = [];
  var view = { z: 1, x: 0, y: 0 };

  function t(key) { return (window.TFS_T && window.TFS_T(key)) || key; }

  // ---------- salvataggio ----------
  function pack() {
    var bytes = new Uint8Array(world.h.length), s = "";
    for (var i = 0; i < bytes.length; i++) {
      // l'arrotondamento non deve mai far passare una cella da mare a terra
      var v = Math.round(world.h[i] * 255);
      bytes[i] = world.h[i] >= M.SEA ? Math.max(128, v) : Math.min(127, v);
    }
    for (i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    return { app: "tfs-map", v: 1, biomes: 1, gen: world.gen, paint: world.paint ? bytes64(world.paint) : "", water: world.water ? bytes64(world.water) : "", coast: world.coast ? bytes64(world.coast) : "", seed: world.seed, shape: world.shape, type: world.type, content: world.content, style: opts.style, edited: edited,
      realm: world.realm ? bytes64(world.realm) : "", deco: world.deco || null, orn: world.orn || null, art: opts.art, time: world.time || null, layers: world.layers || null, level: world.level || 0, kids: world.kids || null, h: btoa(s), stamps: world.stamps, rivers: world.rivers, roads: world.roads, labels: world.labels };
  }

  function bytes64(bytes) {
    var s = "";
    for (var i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    return btoa(s);
  }

  function decoOf(d) {
    d = d || {};
    return { title: !!d.title, name: typeof d.name === "string" ? d.name.slice(0, 40) : "", legend: !!d.legend, scale: !!d.scale, grid: d.grid === 1 || d.grid === 2 ? d.grid : 0 };
  }

  // di quanto sono stati spostati rosa, cartiglio, legenda e scala
  function ornOf(d) {
    var out = {};
    M.ORNS.forEach(function (n) {
      var o = d && d[n];
      if (o && isFinite(o.x) && isFinite(o.y)) out[n] = { orn: n, x: +o.x, y: +o.y };
    });
    return out;
  }

  function timeOf(d) {
    d = d || {};
    return { season: M.SEASONS.indexOf(d.season) >= 0 ? d.season : "spring" };
  }
  function layersOf(d) {
    var out = {};
    M.LAYERS.forEach(function (k) { if (d && (d[k] === 1 || (d[k] === 2 && k !== "land"))) out[k] = d[k]; });
    return out;
  }

  // Controlla un salvataggio (anche un file scelto dal visitatore): se qualcosa non torna, lancia un errore
  function unpack(d) {
    if (!d || d.app !== "tfs-map" || !M.SHAPES[d.shape]) throw new Error("file");
    var s = atob(d.h), size = M.SHAPES[d.shape], old = M.OLD_SHAPES[d.shape];
    if (old && s.length === (old[0] / M.CELL + 1) * (old[1] / M.CELL + 1)) size = old;
    var W = size[0], H = size[1], cols = W / M.CELL + 1, rows = H / M.CELL + 1;
    if (s.length !== cols * rows) throw new Error("size");
    var h = new Float32Array(s.length);
    for (var i = 0; i < s.length; i++) h[i] = s.charCodeAt(i) / 255;
    // il terreno e le coste dipinti a mano, se ci sono
    function cells(text, max) {
      if (!text) return null;
      var q = atob(text), out = new Uint8Array(q.length);
      if (q.length !== h.length) throw new Error("size");
      for (var j = 0; j < q.length; j++) out[j] = Math.min(max, q.charCodeAt(j));
      return out;
    }
    var paint = cells(d.paint, 11), coast = cells(d.coast, 3), water = cells(d.water, 5), realm = cells(d.realm, 15);
    // le mappe salvate prima avevano i colori del clima: si scrivono adesso, così restano come erano
    if (!d.biomes) {
      var baked = M.bakeBiomes({ seed: d.seed | 0, H: H, cols: cols, rows: rows });
      if (paint) paint.forEach(function (v, j) { if (v) baked[j] = v; });
      paint = baked;
    }
    function num(n) { return typeof n === "number" && isFinite(n); }
    function paths(a) {
      return a.filter(function (p) { return Array.isArray(p) && p.every(function (q) { return num(q[0]) && num(q[1]); }) && p.length > 1; });
    }
    return { realm: realm, orn: ornOf(d.orn), deco: decoOf(d.deco), time: timeOf(d.time), layers: layersOf(d.layers), level: d.level === 1 ? 1 : 0, kids: d.kids && typeof d.kids === "object" ? d.kids : null, gen: M.rules(d.gen), seed: d.seed | 0, shape: d.shape, type: d.type, content: M.CONTENTS.indexOf(d.content) >= 0 ? d.content : "full", W: W, H: H, cols: cols, rows: rows, h: h, paint: paint, coast: coast, water: water,
      stamps: d.stamps.filter(function (x) { return M.STAMPS.indexOf(x.t) >= 0 && num(x.x) && num(x.y) && num(x.s) && num(x.v) && (x.dx === undefined || (num(x.dx) && num(x.dy))); }).map(function (x) {
        if (x.name !== undefined) x.name = String(x.name).slice(0, 40);
        if (x.note !== undefined) x.note = String(x.note).slice(0, 600);
        return x;
      }),
      rivers: paths(d.rivers), roads: paths(d.roads),
      labels: d.labels.filter(function (l) { return typeof l.text === "string" && num(l.x) && num(l.y) && num(l.s); }) };
  }

  // ---------- regioni: si entra in un luogo e si torna indietro. Il salvataggio è sempre quello della mappa principale ----------
  var trail = []; // [{ world, key }] le mappe sopra quella che si guarda
  function packOne(w) {
    var keep = world;
    world = w;
    var d = pack();
    world = keep;
    return d;
  }
  function packAll() {
    var w = world, data = packOne(w);
    for (var i = trail.length - 1; i >= 0; i--) {
      var up = trail[i];
      (up.world.kids || (up.world.kids = {}))[up.key] = data;
      data = packOne(up.world);
    }
    return data;
  }
  // torna alla mappa principale (prima di generarne o aprirne un'altra)
  function toTop() {
    if (!trail.length) return;
    packAll();
    world = trail[0].world;
    trail = [];
  }
  function goTo(w) {
    undo = [];
    redo = [];
    view = { z: 1, x: 0, y: 0 };
    setWorld(w);
    sync();
    save();
  }
  function enter(stamp) {
    if (world.level) return;
    var key = Math.round(stamp.x) + "_" + Math.round(stamp.y), child = null;
    if (world.kids && world.kids[key]) {
      try { child = unpack(world.kids[key]); } catch (e) { child = null; }
    }
    if (!child) child = M.zoomRegion(world, stamp);
    child.time = world.time;
    trail.push({ world: world, key: key });
    goTo(child);
  }
  function back() {
    if (!trail.length) return;
    var up = trail.pop();
    (up.world.kids || (up.world.kids = {}))[up.key] = packOne(world);
    goTo(up.world);
  }

  var saveTimer = 0;
  function save() {
    // dopo ogni ritocco: dove è arrivato il mare, la strada si ferma
    if (world && !drag && M.dryRoads(world)) redraw();
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(flush, 200);
  }
  function flush() {
    window.clearTimeout(saveTimer);
    if (!world) return;
    var data = packAll();
    try { localStorage.setItem(KEY + "-opts", JSON.stringify(opts)); } catch (e) { /* niente */ }
    window.TFS_STORE.set(KEY, data).then(function () {
      window.TFS_SAVE_WARN(false);
      try { localStorage.removeItem(KEY); } catch (e) { /* niente */ } // la vecchia copia non serve più
    }).catch(function () {
      // IndexedDB non disponibile: si ripiega sulla memoria piccola
      try {
        localStorage.setItem(KEY, JSON.stringify(data));
        window.TFS_SAVE_WARN(false);
      } catch (e) { window.TFS_SAVE_WARN(true); /* la mappa resta finché la pagina è aperta */ }
    });
  }
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", function () { if (document.hidden) flush(); });

  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY + "-opts"));
      // si parte dalla voce più semplice; grandezze e densità scelte si ritrovano anche alla visita dopo
      var OLD = { s: "2", m: "4", l: "6", xl: "9" }; // le quattro grandezze di prima, sulla barra da nove
      Object.keys(opts).forEach(function (k) {
        if (o && /^size_/.test(k) && OLD[o[k]]) o[k] = OLD[o[k]];
        if (o && typeof o[k] === "string" && (!/^size(_|$)/.test(k) || /^[1-9]$/.test(o[k]))) opts[k] = o[k];
      });
      if (!opts.styleSet) opts.style = "color"; // chi non ha mai scelto la tipologia parte da quella di base
      if (+opts.textSize >= 200) opts.textSize = "250"; // le vecchie tacche 200 e 400
      if (window.TFS_SIZEBAR.STEPS.indexOf(+opts.textSize) < 0) opts.textSize = "25"; // prima erano tre lettere
      if (!F.valid(opts.font)) opts.font = F.DEFAULT;
      if (!/^r([1-9]|1[0-5])$/.test(opts.v_realm)) opts.v_realm = "r1"; // prima il pallino teneva anche "da soli" e "togli"
      if (M.CONTENTS.indexOf(opts.content) < 0) opts.content = "full";
    } catch (e) { /* niente */ }
    function use(d) {
      try {
        world = unpack(d);
        edited = !!d.edited;
      } catch (e) { world = null; }
    }
    // chi aveva già una mappa salvata la ritrova: se in IndexedDB non c'è, si legge la vecchia copia
    function old() {
      try { use(JSON.parse(localStorage.getItem(KEY))); } catch (e) { world = null; }
      if (world) save();
    }
    return window.TFS_STORE.get(KEY).then(function (d) { if (d) use(d); else old(); }, old);
  }

  // ---------- disegno ----------
  var pending = false;
  function redraw() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () {
      pending = false;
      var k = canvas.width / world.W;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.setTransform(k * view.z, 0, 0, k * view.z, -view.x * k * view.z, -view.y * k * view.z);
      M.render(g, world, opts.style, rev);
      F.ensure(world.labels, redraw); // i caratteri dei nomi arrivano quando servono: appena ci sono si ridisegna
      if (window.TFS_MAP_SEL) window.TFS_MAP_SEL.draw(g, canvas.width / canvas.getBoundingClientRect().width / (k * view.z));
    });
  }

  // il riquadro della mappa prende tutto lo spazio possibile mantenendo la sua forma
  function fit() {
    if (!world) return;
    var cs = window.getComputedStyle(stage);
    var W = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var H = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) ;
    var k = Math.min((W - 4) / world.W, (H - 4) / world.H);
    // lo spazio libero tra il riquadro della mappa e quello che lo contiene è un multiplo di 5 px (a 1920), uguale dai due lati
    var ten = window.TFS_DEVICE.isPhone ? 5 : 10 * window.TFS_DEVICE.box().w / 1920;
    function step(size, max, box) {
      var n = box - Math.round((box - size - 4) / ten) * ten;
      if (n > max + 0.5) n -= ten;
      return n - 4;
    }
    frame.style.width = step(world.W * k, W, stage.clientWidth) + "px";
    frame.style.height = step(world.H * k, H, stage.clientHeight) + "px";
    var dpr = Math.min(M.light ? 1.5 : 2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(world.W * k * dpr);
    canvas.height = Math.floor(world.H * k * dpr);
    redraw();
  }
  window.addEventListener("resize", fit);

  function clampView() {
    view.x = Math.max(0, Math.min(world.W - world.W / view.z, view.x));
    view.y = Math.max(0, Math.min(world.H - world.H / view.z, view.y));
  }

  function setWorld(w) {
    world = w;
    rev++;
    view = { z: 1, x: 0, y: 0 };
    closeName(false);
    fit();
    save();
    document.dispatchEvent(new Event("mg:map"));
  }

  // ---------- annulla e ripeti ----------
  // com'è adesso il terreno (e quello che ci sta sopra)
  function capture() {
    return { h: world.h.slice(), paint: world.paint ? world.paint.slice() : null, coast: world.coast ? world.coast.slice() : null, water: world.water ? world.water.slice() : null, edited: edited, realm: world.realm ? world.realm.slice() : null,
      data: JSON.stringify({ content: world.content, stamps: world.stamps, rivers: world.rivers, roads: world.roads, labels: world.labels, deco: world.deco, orn: world.orn, time: world.time }) };
  }
  // un passo nuovo: quello che si era annullato non si può più rifare
  function remember(entry) {
    undo.push(entry);
    if (undo.length > (M.light ? 10 : 30)) undo.shift();
    redo = [];
  }
  function snapshot() {
    remember(capture());
    edited = true;
  }
  function travel(from, to) {
    var s = from.pop();
    if (!s) return;
    if (s.world) { // si era generata o aperta un'altra mappa: si torna a quella di prima
      to.push({ world: world, edited: edited });
      edited = s.edited;
      opts.shape = s.world.shape;
      opts.type = s.world.type;
      setWorld(s.world);
      sync();
      return;
    }
    to.push(capture());
    world.h.set(s.h);
    world.paint = s.paint;
    world.coast = s.coast;
    world.water = s.water;
    world.realm = s.realm;
    world.realmRev = (world.realmRev || 0) + 1;
    var d = JSON.parse(s.data);
    world.time = d.time;
    world.content = d.content;
    world.stamps = d.stamps;
    world.rivers = d.rivers;
    world.roads = d.roads;
    world.labels = d.labels;
    world.deco = d.deco;
    world.orn = d.orn;
    edited = s.edited;
    rev++;
    sync();
    redraw();
    save();
  }
  function undoLast() { travel(undo, redo); }
  function redoLast() { travel(redo, undo); }

  // ---------- in verticale le scelte aspettano "Genera" ----------
  // Sul telefono riquadro, territorio, elementi, tipologia e stile non cambiano la mappa che si vede: restano da parte
  // (opts.next) e valgono dalla prossima "Genera". Sul PC si applicano subito.
  var later = window.TFS_DEVICE.isPhone;
  function waiting() {
    try { return (later && JSON.parse(opts.next)) || {}; } catch (e) { return {}; }
  }
  function pick(key) { var n = waiting(); return n[key] !== undefined ? n[key] : opts[key]; }
  function hold(change) {
    opts.next = JSON.stringify(Object.assign(waiting(), change));
    refresh();
    save();
  }
  function drop(keys) { // una mappa arrivata da un codice o da un file vale più della scelta in attesa
    var n = waiting();
    keys.forEach(function (k) { delete n[k]; });
    opts.next = JSON.stringify(n);
  }

  // ---------- generare ----------
  function confirmLoss(then) {
    if (!edited) return then();
    ask.hidden = false;
    document.getElementById("mg-yes").onclick = function () { ask.hidden = true; then(); };
    document.getElementById("mg-no").onclick = function () { ask.hidden = true; };
    document.getElementById("mg-no").focus();
  }

  function generate(change) {
    confirmLoss(function () { M.busy(function () {
      Object.assign(opts, change || {}, waiting());
      opts.next = "";
      // la mappa di prima si può sempre recuperare con "Annulla"
      toTop();
      if (world) remember({ world: world, edited: edited });
      edited = false;
      var started = performance.now();
      setWorld(M.generate(Math.floor(Math.random() * 2147483647), opts.shape, opts.type, opts.content, opts.gen));
      sync();
      if (M.light) measure(started);
    }); });
  }

  // Un telefono o un tablet che fa fatica viene avvisato (una volta per visita): se ha poca memoria o pochi
  // processori, o se una mappa ci mette più di 6 secondi a comparire
  var warned = false;
  function measure(started) {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        var weak = navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2;
        if (warned || !M.say || (!weak && performance.now() - started < 6000)) return;
        warned = true;
        M.say("mg.slow", true);
        window.setTimeout(function () { M.say(""); }, 8000);
      });
    });
  }

  // La stessa mappa (stesso seme) con altre regole, oppure quella descritta da un codice
  function regenerate(seed, change, done) {
    confirmLoss(function () { M.busy(function () {
      Object.keys(change || {}).forEach(function (k) { opts[k] = change[k]; });
      drop(Object.keys(change || {}));
      toTop();
      if (world) remember({ world: world, edited: edited });
      edited = false;
      setWorld(M.generate(seed, opts.shape, opts.type, opts.content, opts.gen));
      sync();
      save();
      if (done) done();
    }); });
  }
  M.rulesApi = {
    seed: function () { return world && world.seed; },
    opts: function () { return opts; },
    keep: function () { save(); },
    regenerate: regenerate,
    text: t
  };

  // Stesso terreno, con un altro insieme di elementi (o senza)
  function setContent(value) {
    if (value === world.content) return;
    confirmLoss(function () {
      var was = edited;
      snapshot();
      edited = was;
      if (value !== "bare") M.populate(world, value);
      else {
        world.content = "bare";
        world.stamps = [];
        world.rivers = [];
        world.roads = [];
      }
      sync();
      redraw();
      save();
    });
  }

  // ---------- pulsanti ----------
  var groups = Array.prototype.slice.call(document.querySelectorAll("[data-opt]"));
  var note = document.getElementById("mg-note");
  var paintBtn = document.getElementById("mg-paint");
  var paintIcon = paintBtn.innerHTML;
  var GROUNDS = { meadow: 1, snow: 2, sand: 3, arid: 4, woodland: 5, beach: 6, tundra: 7, savanna: 8, steppe: 9, volcanic: 10, corrupt: 11 }; // i pennelli della terra (come si scrivono in world.paint)
  var WATERS = { w_sea: 0, w_deep: 1, w_clear: 2, w_ice: 3, w_murk: 4, w_lava: 5 }; // i pennelli dell'acqua (world.water)

  // le scelte che descrivono la mappa seguono la mappa che si sta guardando

  function sync() {
    opts.shape = world.shape;
    opts.type = world.type;
    opts.content = world.content;
    refresh();
  }

  // la riga sotto la mappa dice che resta salvata sul dispositivo (e, se serve, avvisa di un file non valido)
  // Due frasi a turno, 5 secondi l'una (la dissolvenza è in style.css): prima la privacy, poi l'uso delle mappe
  var NOTES = ["mg.note", "mg.noteUse"], noteAt = 0;
  function caption() {
    note.classList.remove("is-alert");
    note.style.width = "";
    note.textContent = t(NOTES[noteAt]);
  }
  // al cambio di frase il riquadro si allarga o si restringe piano (style.css), così rombi e righe non saltano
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
  note.addEventListener("transitionend", function () { note.style.width = ""; }); // poi torna libero (finestra ridimensionata, altra lingua)
  note.addEventListener("animationiteration", nextNote);
  // l'alternanza (ri)comincia sempre dalla frase sul dispositivo
  note.addEventListener("animationstart", function () {
    noteAt = 0;
    caption();
  });

  // il nome sotto i pallini; per il riquadro anche la grandezza in pixel dell'immagine che si scarica (l'immagine standard è il doppio della mappa)
  function nameOf(b) {
    var size = b.parentNode.getAttribute("data-opt") === "shape" && M.SHAPES[b.getAttribute("data-value")];
    if (b.parentNode.getAttribute("data-opt") === "outSize" && world) {
      var out = pixels(b.getAttribute("data-value"));
      return t(b.getAttribute("data-i18n-label")) + " \u00b7 " + out.w + " \u00d7 " + out.h;
    }
    return t(b.getAttribute("data-i18n-label")) + (size ? " (" + size[0] * 2 + " \u00d7 " + size[1] * 2 + ")" : "");
  }

  var compassBtn = document.getElementById("mg-compass");
  var roseBtn = document.getElementById("mg-rose"); // lo stesso interruttore, nel banco di lavoro (fra gli ornamenti)
  [compassBtn, roseBtn].forEach(function (b) {
    b.addEventListener("click", function () {
      opts.compass = opts.compass === "0" ? "1" : "0";
      refresh();
      redraw();
      save();
    });
  });
  // in quale dei due pannelli sta un elemento: il relitto è fra le attrazioni, le altre navi fra gli artificiali
  function natural(tool) { return tool === "ship" ? opts.v_ship === "wreck" : !!M.NATURAL[tool]; }
  function sizeGroup(tool) {
    if (tool === "river" || tool === "road" || tool === "bridge" || tool === "wall") return "links"; // fiumi, strade, ponti e mura: una misura loro
    if (tool === "marker") return "marker";
    if (M.STAMPS.indexOf(tool) >= 0 && !natural(tool)) return "built";
    if (WATERS[tool] !== undefined || GROUNDS[tool]) return "paint"; // terra e acqua hanno una misura sola
    if (tool === "land" || tool === "sea") return "shape";
    return tool === "erase" || tool === "realm" ? tool : "other";
  }
  function refresh() {
    opts.size = opts["size_" + sizeGroup(opts.tool)];
    if ((M.STAMPS.indexOf(opts.tool) >= 0 && opts.tool !== "bridge" && opts.tool !== "marker") || opts.tool === "canyon") opts[natural(opts.tool) ? "lastNature" : "lastBuilt"] = opts.tool;
    if (GROUNDS[opts.tool]) { opts.lastGround = opts.tool; opts.lastPaint = "ground"; }
    if (opts.tool === "river" || opts.tool === "road" || opts.tool === "bridge" || opts.tool === "wall") opts.lastLink = opts.tool;
    if (WATERS[opts.tool] !== undefined) { opts.lastWater = opts.tool; opts.lastPaint = "water"; }
    if (opts.tool === "land" || opts.tool === "sea") opts.lastShape = opts.tool;
    M.showCompass = opts.compass !== "0";
    M.art = M.ARTS.indexOf(opts.art) >= 0 ? opts.art : "painted";
    [compassBtn, roseBtn].forEach(function (b) { b.setAttribute("aria-pressed", M.showCompass ? "true" : "false"); });
    groups.forEach(function (box) {
      var key = box.getAttribute("data-opt"), label = box.nextElementSibling;
      var named = label && label.classList.contains("mg__value");
      if (named) label.textContent = "";
      Array.prototype.forEach.call(box.querySelectorAll("button[data-value]"), function (b) {
        var on = b.getAttribute("data-value") === pick(key);
        b.setAttribute(box.getAttribute("role") === "group" ? "aria-pressed" : "aria-checked", on ? "true" : "false");
        if (on && named) label.textContent = nameOf(b);
      });
    });
    var paint = document.querySelector('#mg-grounds [data-value="' + opts.tool + '"], #mg-waters [data-value="' + opts.tool + '"]');
    paintBtn.innerHTML = paint ? paint.firstElementChild.outerHTML : paintIcon;
    paintBtn.classList.toggle("is-on", !!paint);
    canvas.setAttribute("data-tool", GROUNDS[opts.tool] || WATERS[opts.tool] !== undefined ? "land" : opts.tool);
    if (opts.tool !== "select" && window.TFS_MAP_SEL && window.TFS_MAP_SEL.count()) window.TFS_MAP_SEL.clear();
    if (world) redraw();
    railNames();
    if (M.railSync) M.railSync(opts);
    caption();
  }

  M.variantMenus({
    text: t,
    current: function (set) { return set === "biome" ? opts.biome : set === "water" ? opts.seaBiome : opts["v_" + set]; },
    choose: function (tool, kind, set) {
      opts[set === "biome" ? "biome" : set === "water" ? "seaBiome" : "v_" + tool] = kind;
      opts.tool = tool;
      // le coste particolari si vedono solo a colori
      if ((COASTS_SEEN[kind] || set === "biome" || set === "water") && opts.style !== "color") { opts.style = "color"; opts.styleSet = "1"; }
      closeName(true);
      refresh();
      save();
    }
  });
  var COASTS_SEEN = { beach: 1, cliff: 1, rocks: 1 };

  // gli ornamenti: cartiglio, legenda, scala, griglia
  var decoBox = document.getElementById("mg-decos"), titleInput = document.getElementById("mg-decotitle");
  function decoShow() {
    var d = (world && world.deco) || {};
    Array.prototype.forEach.call(decoBox.querySelectorAll("button[data-deco]"), function (b) {
      var k = b.getAttribute("data-deco");
      b.setAttribute("aria-pressed", d[k] ? "true" : "false");
    });
    // il pallino della griglia mostra la forma scelta
    var shapes = Array.prototype.slice.call(decoBox.querySelectorAll("[data-grid]"));
    shapes.forEach(function (b) { b.setAttribute("aria-pressed", +b.getAttribute("data-grid") === d.grid ? "true" : "false"); });
    document.querySelector("#mg-grid svg").innerHTML = shapes[d.grid === 2 ? 1 : 0].firstElementChild.innerHTML;
    titleInput.hidden = !d.title;
    if (document.activeElement !== titleInput) titleInput.value = d.name || "";
    titleInput.placeholder = t("mg.titlePrompt");
  }
  M.docked.push(decoShow);
  decoBox.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-deco], button[data-grid]");
    if (!b) return;
    var shape = +b.getAttribute("data-grid"), k = shape ? "grid" : b.getAttribute("data-deco");
    snapshot();
    var d = world.deco = decoOf(world.deco);
    d[k] = shape ? (d.grid === shape ? 0 : shape) : !d[k]; // ripremendo la forma scelta la griglia si toglie
    decoShow();
    if (k === "title" && d.title) titleInput.focus();
    redraw();
    save();
  });
  titleInput.addEventListener("input", function () {
    (world.deco = decoOf(world.deco)).name = titleInput.value;
    edited = true;
    redraw();
    save();
  });

  groups.forEach(function (box) {
    var key = box.getAttribute("data-opt");
    box.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      var value = b.getAttribute("data-value");
      if (key === "shape" || key === "type") {
        var change = {};
        change[key] = value;
        if (later) return hold(change);
        if (value !== opts[key]) generate(change);
        return;
      }
      if (key === "content") return later ? hold({ content: value }) : setContent(value);
      if (later && key === "style") return hold({ style: value, styleSet: "1" });
      opts[key] = value;
      if (key === "size") opts["size_" + sizeGroup(opts.tool)] = value;
      if (key === "style") opts.styleSet = "1";
      // i terreni si vedono solo a colori: prendendo il loro pennello la tipologia cambia da sé
      if ((GROUNDS[value] || WATERS[value] !== undefined) && opts.style !== "color") { opts.style = "color"; opts.styleSet = "1"; }
      closeName(true);
      refresh();
      redraw();
      save();
    });
    // passando sopra un pallino si legge il suo nome
    var label = box.nextElementSibling;
    if (!label || !label.classList.contains("mg__value")) return;
    box.addEventListener("mouseover", function (e) {
      var b = e.target.closest("button");
      if (b) label.textContent = nameOf(b);
    });
    box.addEventListener("mouseleave", refresh);
  });

  // ogni pallino del banco tiene il suo nome: lo si legge sotto la riga (rail-captions.js) e sotto i menu
  function railNames() {
    Array.prototype.forEach.call(document.querySelectorAll(".mg__rail .mg__pal"), function (b) {
      var name = b.querySelector(".mg__lbl");
      if (!name) {
        name = b.appendChild(document.createElement("span"));
        name.className = "mg__lbl";
        name.setAttribute("aria-hidden", "true");
      }
      name.textContent = t(b.getAttribute("data-i18n-label"));
    });
  }

  // ---------- banco di lavoro ----------
  // passaggio tra postazione base e banco di lavoro (dissolvenze in js/swap.js)
  var swapping = false;
  function setEditing(on) {
    if (swapping) return;
    swapping = true;
    closeName(true);
    window.TFS_SWAP(page, function () { applyEditing(on); }, function () { swapping = false; });
  }

  function applyEditing(on) {
    closeName(true);
    editing = on;
    drag = null;
    opts.tool = "move";
    view = { z: 1, x: 0, y: 0 };
    page.classList.toggle("is-editing", on);
    refresh();
    fit();
    document.getElementById(on ? "mg-done" : "mg-edit").focus({ preventScroll: true });
  }
  document.getElementById("mg-edit").addEventListener("click", function () { setEditing(true); });
  document.getElementById("mg-done").addEventListener("click", function () { setEditing(false); });
  document.getElementById("mg-back").addEventListener("click", undoLast);
  document.getElementById("mg-redo").addEventListener("click", redoLast);
  // una mappa nuova con le stesse scelte, senza uscire dal banco di lavoro ("Annulla" riporta quella di prima)
  document.getElementById("mg-regen").addEventListener("click", function () {
    generate(world && world.content === "bare" && opts.blankFrom ? { content: opts.blankFrom } : null);
  });
  // foglio bianco: tutto mare, per disegnare il proprio mondo da zero
  document.getElementById("mg-blank").addEventListener("click", function () {
    confirmLoss(function () {
      snapshot();
      if (world.content !== "bare") opts.blankFrom = world.content; // "Rigenera" riparte da lì, non dal mare vuoto
      world.h.fill(0.3);
      world.paint = null;
      world.coast = null;
      world.water = null;
      world.realm = null;
      world.content = "bare";
      world.stamps = [];
      world.rivers = [];
      world.roads = [];
      world.labels = [];
      rev++;
      sync();
      redraw();
      save();
    });
  });

  // ---------- lati delle due colonne (si ricorda nel browser) ----------
  var SIDE_KEY = "tfs.mg.side";
  var sideName = document.getElementById("mg-side-name");
  var flipping = false;
  function sideText() {
    var label = t(page.classList.contains("is-flipped") ? "mg.genToLeft" : "mg.genToRight");
    document.getElementById("mg-side").setAttribute("aria-label", label);
    lookText();
  }
  // sotto la riga: il nome del pulsante sotto il mouse, altrimenti quello del colore scelto
  var colors = Array.prototype.slice.call(document.querySelectorAll(".mg__color"));
  var look = document.querySelector(".mg__look");
  var lookOver = null;
  function lookText() {
    var b = lookOver || look.querySelector('[aria-checked="true"]');
    if (b && b.id === "mg-fancolor") b = look.querySelector('[aria-checked="true"]'); // il pallino chiuso dice il colore scelto
    sideName.textContent = !b ? "" : b.id === "mg-side" ? b.getAttribute("aria-label") : t(b.getAttribute("data-i18n-label"));
  }
  function nameLook(e) {
    lookOver = e.type === "mouseout" || e.type === "focusout" ? null : e.target.closest("button");
    lookText();
  }
  ["mouseover", "mouseout", "focusin", "focusout"].forEach(function (type) { look.addEventListener(type, nameLook); });
  // il ventaglio dei colori si apre e si chiude col pallino; si chiude scegliendo un colore, cliccando altrove o con Esc
  var palette = document.getElementById("mg-palette");
  var fan = document.getElementById("mg-fancolor");
  function openFan(v) {
    if (v) {
      document.dispatchEvent(new CustomEvent("mg:fan", { detail: palette }));
    }
    palette.classList.toggle("is-open", v);
    fan.setAttribute("aria-expanded", v ? "true" : "false");
    colors.forEach(function (b) { b.tabIndex = v ? 0 : -1; });
    if (v) window.TFS_VEIL.open(fan, { keep: [palette], close: function () { openFan(false); } });
    else window.TFS_VEIL.close(fan);
  }
  // si apre un altro ventaglio: questo comincia subito a chiudersi, con la sua animazione
  document.addEventListener("mg:fan", function (e) {
    if (e.detail === palette || !palette.classList.contains("is-open")) return;
    openFan(false);
  });
  fan.addEventListener("click", function () { openFan(!palette.classList.contains("is-open")); });
  document.addEventListener("click", function (e) { if (!palette.contains(e.target)) openFan(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && palette.classList.contains("is-open")) { openFan(false); fan.focus(); }
  });
  // colore della pagina: bianco di base, avorio di Racconti brevi (data-theme="white"), oro (senza data-theme, come la home) o bronzo di Ni'Arh
  var THEME_KEY = "tfs.mg.theme";
  function setTheme(id) {
    if (id === "gold") document.body.removeAttribute("data-theme");
    else document.body.setAttribute("data-theme", id === "ivory" ? "white" : id);
    colors.forEach(function (b) { b.setAttribute("aria-checked", b.getAttribute("data-color") === id ? "true" : "false"); });
    fan.setAttribute("data-color", id);
    lookText();
  }
  colors.forEach(function (b) {
    b.addEventListener("click", function () {
      var id = b.getAttribute("data-color");
      try { localStorage.setItem(THEME_KEY, id); } catch (e) { /* niente */ }
      setTheme(id);
      openFan(false);
    });
  });
  var savedTheme = null;
  try { savedTheme = localStorage.getItem(THEME_KEY); } catch (e) { /* niente */ }
  function setSide(flipped) {
    page.classList.toggle("is-flipped", flipped);
    sideText();
  }
  // come nelle altre pagine: le colonne svaniscono dove sono (mezzo secondo) e ricompaiono dall'altra parte
  // lo stesso scambio dal banco di lavoro: lì si spostano le colonne dei pallini e la mappa
  function swapSides() {
    if (flipping) return;
    var flipped = !page.classList.contains("is-flipped");
    try { localStorage.setItem(SIDE_KEY, flipped ? "1" : "0"); } catch (e) { /* niente */ }
    var cols = Array.prototype.slice.call(document.querySelectorAll(editing ? ".mg__rail, #mg-frame" : ".mg__opts"));
    if (M.closePops) M.closePops();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !cols[0].animate) return setSide(flipped);
    flipping = true;
    var out = cols.map(function (el) { return el.animate({ opacity: 0 }, { duration: 500, fill: "forwards" }); });
    out[0].onfinish = function () {
      setSide(flipped);
      cols.forEach(function (el, i) {
        out[i].cancel();
        var back = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 });
        if (!i) back.onfinish = function () { flipping = false; };
      });
    };
  }
  document.getElementById("mg-side").addEventListener("click", swapSides);
  document.getElementById("mg-swap").addEventListener("click", swapSides);
  document.addEventListener("tfs:lang", function () { window.setTimeout(sideText, 0); });
  var savedSide = false;
  try { savedSide = localStorage.getItem(SIDE_KEY) === "1"; } catch (e) { /* niente */ }
  setSide(savedSide);
  setTheme(["ivory", "gold", "bronze"].indexOf(savedTheme) >= 0 ? savedTheme : "pure");

  // anche i pulsanti di immagine e file dicono il loro nome al passaggio del mouse
  var actions = document.getElementById("mg-actions");
  var actionName = document.getElementById("mg-val-actions");
  function nameAction(e) {
    var b = e.target.closest("button");
    // le grandezze in pixel dell'immagine stanno nel suo menu (looks.js)
    actionName.textContent = !b ? "" : t(b.getAttribute("data-i18n-label"));
  }
  actions.addEventListener("mouseover", nameAction);
  actions.addEventListener("focusin", nameAction);
  actions.addEventListener("mouseleave", function () { actionName.textContent = ""; });
  actions.addEventListener("focusout", function () { actionName.textContent = ""; });

  document.getElementById("mg-generate").addEventListener("click", function () { generate(); });

  function download(blob, name) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
  }
  // le tre risoluzioni: lo standard è il doppio della mappa, 4K e 8K hanno il lato lungo fissato
  function pixels(size) {
    var long = Math.max(world.W, world.H), k = size === "k8" ? 7680 / long : size === "k4" ? 3840 / long : 2;
    return { k: k, w: Math.round(world.W * k), h: Math.round(world.H * k) };
  }
  // Su telefono e tablet le immagini enormi fanno chiudere la pagina (il browser finisce la memoria): sul telefono
  // resta la standard, sul tablet anche il 4K
  if (M.light) {
    (window.TFS_DEVICE.isPhone ? ["k4", "k8"] : ["k8"]).forEach(function (size) {
      var b = document.querySelector('[data-opt="outSize"] [data-value="' + size + '"]');
      if (b) b.parentNode.removeChild(b);
    });
  }
  // l'immagine alla risoluzione e nel formato scelti; done dice se il dispositivo ce l'ha fatta
  function exportImage(done) {
    if (M.light && !document.querySelector('[data-opt="outSize"] [data-value="' + opts.outSize + '"]')) opts.outSize = "std";
    var k = pixels(opts.outSize).k, jpeg = opts.outType === "jpeg";
    closeName(true);
    var out = document.createElement("canvas");
    out.width = Math.round(world.W * k);
    out.height = Math.round(world.H * k);
    var og = out.getContext("2d");
    function failed() { M.exportK = 0; redraw(); done(false); }
    try {
      og.scale(k, k);
      M.exportK = k;
      M.render(og, world, opts.style, rev);
      M.exportK = 0;
      // una tela troppo grande per il dispositivo resta vuota senza dire niente: si guarda un pixel
      if (!og.getImageData(out.width - 2, out.height - 2, 1, 1).data[3]) return failed();
      out.toBlob(function (blob) {
        if (!blob) return failed();
        download(blob, "the-forgotten-shelf-map-" + out.width + "x" + out.height + (jpeg ? ".jpg" : ".png"));
        if (M.light) out.width = out.height = 0; // la tela grande si libera subito
        redraw();
        done(true);
      }, jpeg ? "image/jpeg" : "image/png", 0.92);
    } catch (e) { failed(); }
  }
  document.getElementById("mg-save").addEventListener("click", function () {
    closeName(true);
    download(new Blob([JSON.stringify(packAll())], { type: "application/json" }), "the-forgotten-shelf-map.json");
  });
  var file = document.getElementById("mg-file");
  document.getElementById("mg-open").addEventListener("click", function () { file.click(); });
  file.addEventListener("change", function () {
    var f = file.files[0];
    file.value = "";
    if (!f) return;
    f.text().then(function (text) {
      var d = JSON.parse(text), w = unpack(d);
      // se ci sono ritocchi a mano si chiede prima: il file sostituisce la mappa
      confirmLoss(function () { M.busy(function () {
        toTop();
        remember({ world: world, edited: edited });
        edited = true;
        if (M.STYLES[d.style]) { opts.style = d.style; opts.styleSet = "1"; }
        if (M.ARTS.indexOf(d.art) >= 0) opts.art = d.art;
        drop(["style", "art"]);
        setWorld(w);
        sync();
      }); });
    }).catch(function () {
      note.classList.add("is-alert"); // l'avviso sta fermo, senza alternarsi
      note.textContent = t("mg.badFile");
      window.setTimeout(caption, 4000);
    });
  });

  // ---------- nomi (li scrive solo il visitatore) ----------
  var naming = null, edited_label = null, labelSize = 0, labelFont = F.DEFAULT;
  function openName(p, e, label) {
    closeName(true);
    var box = frame.getBoundingClientRect();
    naming = p;
    nameInput.value = label ? label.text : "";
    nameInput.placeholder = t("mg.namePrompt");
    edited_label = label || null; // si riscrive un nome che c'è già
    sizeBar.set(label ? label.s : +opts.textSize);
    labelSize = label ? label.s : 0;
    bend.value = label && label.c ? String(label.c) : "0";
    labelFont = label ? F.find(label.f).k : opts.font;
    F.loadAll(); // per vedere le anteprime Aa nei pulsanti
    showFont();
    nameBox.hidden = false;
    // il campo di testo si apre sul punto cliccato, senza uscire dalla mappa
    var x = e.clientX - box.left - nameBox.offsetWidth / 2;
    var y = e.clientY - box.top - nameInput.offsetTop - nameInput.offsetHeight / 2;
    nameBox.style.left = Math.max(0, Math.min(box.width - nameBox.offsetWidth, x)) + "px";
    nameBox.style.top = Math.max(0, Math.min(box.height - nameBox.offsetHeight, y)) + "px";
    nameInput.focus();
    if (label) nameInput.select();
  }
  function closeName(keep) {
    if (!naming) return;
    var p = naming, text = nameInput.value.trim();
    naming = null;
    nameBox.hidden = true;
    var old = edited_label;
    edited_label = null;
    if (!keep || (!old && !text)) return;
    var size = old ? labelSize : +opts.textSize, face = labelFont;
    var curve = +bend.value;
    if (old && (world.labels.indexOf(old) < 0 || (old.text === text && old.s === size && F.find(old.f).k === face && (old.c || 0) === curve))) return;
    snapshot();
    if (!old) {
      var made = { x: Math.round(p.x), y: Math.round(p.y), s: size, f: face, text: text };
      // un nome scritto su un fiume si distende lungo l'acqua (con l'arco scelto a mano no)
      var flow = curve ? null : M.riverPath(world, p, text.length * size * 0.5);
      if (curve) made.c = curve;
      else if (flow) made.p = flow;
      world.labels.push(made);
    } else if (text) {
      old.text = text; old.s = size; old.f = face;
      if (curve !== (old.c || 0)) { old.c = curve; delete old.p; }
    }
    else world.labels.splice(world.labels.indexOf(old), 1); // svuotato: il nome si toglie
    redraw();
    save();
  }
  // i cinque caratteri: il segnato è quello del nome (o dei prossimi); anche il campo di testo scrive con quello
  var fontBtns = Array.prototype.slice.call(document.querySelectorAll("#mg-fonts [data-font]"));
  fontBtns.forEach(function (b) {
    var key = b.getAttribute("data-font"), aa = b.firstElementChild;
    aa.style.fontFamily = F.css(key);
    aa.style.fontWeight = F.find(key).w;
    b.addEventListener("click", function () {
      labelFont = key;
      if (!edited_label) opts.font = key; // un nome che c'è già cambia solo lui; senza nome si sceglie per i prossimi
      showFont();
      save();
      nameInput.focus();
    });
  });
  function showFont() {
    fontBtns.forEach(function (b) { b.setAttribute("aria-checked", b.getAttribute("data-font") === labelFont ? "true" : "false"); });
    nameInput.style.fontFamily = F.css(labelFont);
    nameInput.style.fontWeight = F.find(labelFont).w;
    F.load(labelFont);
  }
  var bend = document.getElementById("mg-bend");
  var sizeBar = window.TFS_SIZEBAR.make(document.getElementById("mg-textsize"), function (px) {
    if (edited_label) labelSize = px; // vale per quel nome, non per i prossimi
    else opts.textSize = String(px);
    save();
    nameInput.focus();
  });
  nameBox.addEventListener("keydown", function (e) {
    e.stopPropagation();
    if (e.key === "Enter" && (e.target === nameInput || e.target === sizeBar.range || e.target === bend)) closeName(true);
    if (e.key === "Escape") closeName(false);
  });
  // cliccando dentro il riquadro si continua a scrivere
  nameBox.addEventListener("mousedown", function (e) { if (e.target !== nameInput && e.target !== sizeBar.range && e.target !== bend) e.preventDefault(); });
  nameBox.addEventListener("click", function (e) {
    if (e.target.closest("#mg-name-ok")) closeName(true);
  });
  // uscendo dal riquadro il nome scritto resta
  nameBox.addEventListener("focusout", function (e) { if (!nameBox.contains(e.relatedTarget)) closeName(true); });

  // ---------- strumenti sul canvas ----------
  // le nove grandezze della barra ("1" la più piccola)
  function nine(list) { var o = {}; list.forEach(function (v, i) { o[i + 1] = v; }); return o; }
  var RADIUS = nine([12, 22, 32, 45, 62, 85, 100, 120, 140]);
  var WIDTH = nine([0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.35, 2.55, 2.8]); // quanto si ingrossano fiumi e strade
  var SCALE = nine([0.5, 0.7, 0.9, 1.1, 1.4, 1.7, 1.95, 2.15, 2.4]);
  var SEEDS = { mountain: 28, hill: 28, forest: 24, tree: 16, swamp: 42, dunes: 40, reef: 44 }; // gli elementi che si ripetono trascinando, e a che distanza
  var SCATTER = { forest: true, tree: true, swamp: true }; // quelli con la densità: tanti insieme
  // quanto è grande il tocco dello strumento in mano, in pixel dello schermo (0: non è un pennello)
  M.brushRing(canvas, frame, function () {
    var t = opts.tool, R = RADIUS[opts.size];
    if (!editing || !world || M.toolOff) return 0;
    if (t === "erase") R *= 0.7;
    else if (SEEDS[t]) R = !SCATTER[t] || opts.density === "one" ? 0 : R * 1.5;
    else if (t !== "realm" && t !== "land" && t !== "sea" && !GROUNDS[t] && WATERS[t] === undefined) return 0;
    return R * view.z * canvas.getBoundingClientRect().width / world.W;
  });
  var drag = null;

  function point(e) {
    var box = canvas.getBoundingClientRect();
    return { x: view.x + (e.clientX - box.left) / box.width * world.W / view.z,
             y: view.y + (e.clientY - box.top) / box.height * world.H / view.z };
  }

  function ripple(x, y) { // rumore morbido tra -0.5 e 0.5
    function at(i, j) { return M.rng(Math.imul(i, 73856093) ^ Math.imul(j, 19349663))() - 0.5; }
    var i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j;
    a = a * a * (3 - 2 * a);
    b = b * b * (3 - 2 * b);
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  }

  // quanto preme il pennino (o la tavoletta): con il mouse resta 1
  function force(e) {
    return e.pointerType === "pen" && e.pressure > 0 ? 0.5 + e.pressure : 1; // cambia la larghezza del tratto
  }

  // quanto è spigolosa la costa: del tutto col mouse e col pennino leggero, per niente premendo a fondo (tra 0,5 e 0,9 sfuma)
  function jagged(e) {
    if (e.pointerType !== "pen" || !e.pressure) return 1;
    return Math.max(0, Math.min(1, (0.9 - e.pressure) / 0.4));
  }

  // rumore "a spigoli" tra -0.5 e 0.5: come ripple ma senza ammorbidire, così la costa fa punte e tratti dritti
  function facet(x, y) {
    function at(i, j) { return M.rng(Math.imul(i, 19349663) ^ Math.imul(j, 83492791))() - 0.5; }
    var i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j;
    // ogni quadretto è diviso in due triangoli piani: i bordi restano netti
    return a + b < 1 ? at(i, j) * (1 - a - b) + at(i + 1, j) * a + at(i, j + 1) * b
      : at(i + 1, j + 1) * (a + b - 1) + at(i, j + 1) * (1 - a) + at(i + 1, j) * (1 - b);
  }
  var facets = null;
  function facetAt(x, y, i) {
    if (!facets || facets.length !== world.h.length) facets = new Float32Array(world.h.length).fill(NaN);
    if (isNaN(facets[i])) facets[i] = facet(x / 5.5, y / 5.5) * 0.8 + facet(x / 2.5, y / 2.5) * 0.2;
    return facets[i];
  }

  // il rumore della costa è fisso per ogni cella: si calcola una volta sola (prima a ogni pennellata, e il tratto arrancava)
  var roughness = null;
  function roughAt(x, y, i) {
    if (!roughness || roughness.length !== world.h.length) roughness = new Float32Array(world.h.length).fill(NaN);
    // un rumore fisso e "largo" muove la nuova costa come le altre, senza denti di sega
    if (isNaN(roughness[i])) roughness[i] = ripple(x / 6, y / 6) * 0.65 + ripple(x / 2.5, y / 2.5) * 0.35;
    return roughness[i];
  }

  // che costa lascia la pennellata: 0 quella di sempre, 1 spiaggia, 2 scogliera, 3 scogli
  var COAST = { beach: 1, cliff: 2, rocks: 3 };
  function shore(p, R) {
    var kind = COAST[drag.kind] || 0, C = M.CELL, reach = R * 1.35 + 16;
    if (!world.coast) {
      if (!kind) return;
      world.coast = new Uint8Array(world.h.length);
    }
    for (var y = Math.max(0, Math.floor((p.y - reach) / C)); y <= Math.min(world.rows - 1, Math.ceil((p.y + reach) / C)); y++) {
      for (var x = Math.max(0, Math.floor((p.x - reach) / C)); x <= Math.min(world.cols - 1, Math.ceil((p.x + reach) / C)); x++) {
        if (Math.hypot(x * C - p.x, y * C - p.y) < reach) world.coast[y * world.cols + x] = kind;
      }
    }
  }

  function dab(p, dir, R) {
    var C = M.CELL;
    shore(p, R);
    if (dir > 0 && !world.paint) world.paint = new Uint8Array(world.h.length);
    var sea = WATERS[opts.seaBiome] || 0;
    if (dir < 0 && sea && !world.water) world.water = new Uint8Array(world.h.length);
    // le punte allargano e stringono il pennello cella per cella (la terra più del mare)
    var amp = drag.jag * (dir > 0 ? 0.8 : 0.5), reach = R * (1 + amp);
    for (var y = Math.max(1, Math.floor((p.y - reach) / C)); y <= Math.min(world.rows - 2, Math.ceil((p.y + reach) / C)); y++) {
      for (var x = Math.max(1, Math.floor((p.x - reach) / C)); x <= Math.min(world.cols - 2, Math.ceil((p.x + reach) / C)); x++) {
        var i = y * world.cols + x;
        var d = Math.hypot(x * C - p.x, y * C - p.y) / R;
        if (amp) d -= amp * facetAt(x, y, i) * Math.min(1, d * d); // conta sul bordo, non al centro: niente buchi dentro
        d = Math.max(0, d);
        if (d >= 1) continue;
        // il mare che diventa terra prende il bioma scelto (e solo lui: la terra che c'era resta com'è)
        if (dir > 0 && world.h[i] < M.SEA) world.paint[i] = GROUNDS[opts.biome] || 1;
        // e la terra che diventa mare prende l'acqua scelta
        if (dir < 0 && world.water && world.h[i] >= M.SEA) world.water[i] = sea;
        world.h[i] = Math.max(0, Math.min(1, world.h[i] + dir * (1 - d * d) * (0.09 + (drag.smooth ? 0 : roughAt(x, y, i) * 0.07))));
      }
    }
  }

  // le pennellate si mettono a passo regolare lungo tutto il percorso: anche muovendosi in fretta il tratto resta continuo,
  // e il pennino (che manda molti più segnali del mouse, anche da fermo) non calca di più
  function paint(p, first, dir, f) {
    var R = RADIUS[opts.size] * f, step = R * 0.12;
    if (first) dab(p, dir, R);
    else {
      var from = drag.at, d = Math.hypot(p.x - from.x, p.y - from.y), n = Math.floor(d / step);
      if (!n) return;
      for (var k = 1; k <= n; k++) dab({ x: from.x + (p.x - from.x) * k * step / d, y: from.y + (p.y - from.y) * k * step / d }, dir, R);
      p = { x: from.x + (p.x - from.x) * n * step / d, y: from.y + (p.y - from.y) * n * step / d };
    }
    drag.at = p;
    // quello che finisce sott'acqua sparisce
    world.stamps = world.stamps.filter(function (s) {
      // navi e mostri marini spariscono se sotto arriva la terra, ponti e porti restano dove sono
      return !!M.COASTAL[s.t] || M.fits(world, s.t, s.x, s.y);
    });
    rev++;
  }

  // il ponte si tira: parte dove si preme e arriva dove si lascia. Un clic da solo non mette niente
  function bridge(p, first) {
    if (first) return;
    var a = drag.at, long = Math.hypot(p.x - a.x, p.y - a.y) >= 6;
    if (!long) {
      if (drag.stamp) {
        world.stamps = world.stamps.filter(function (s) { return s !== drag.stamp; });
        drag.stamp = null;
      }
      return;
    }
    if (!drag.stamp) {
      drag.stamp = { t: "bridge", s: SCALE[opts.size], v: 0, k: opts.v_bridge };
      world.stamps.push(drag.stamp);
    }
    place(drag.stamp, a, p);
  }
  function place(s, a, b) {
    s.x = Math.round((a.x + b.x) / 2);
    s.y = Math.round((a.y + b.y) / 2);
    s.dx = Math.round((b.x - a.x) / 2);
    s.dy = Math.round((b.y - a.y) / 2);
  }
  // lasciato il ponte, le testate finite in acqua a un passo dalla riva si allungano fino all'asciutto
  function moor() {
    var s = drag.stamp;
    if (!s) { undo.pop(); M.say("mg.bridgeDrag"); return; }
    var l = Math.hypot(s.dx, s.dy) || 1, ux = s.dx / l, uy = s.dy / l;
    var stops = [];
    world.roads.forEach(function (r) { if (!M.barrierOf(r)) stops.push(r[0], r[r.length - 1]); });
    var ends = [-1, 1].map(function (side) {
      var x = s.x + s.dx * side, y = s.y + s.dy * side;
      // una strada interrotta lì vicino: il ponte si aggancia al suo capo
      var road = stops.filter(function (q) { return Math.hypot(q[0] - x, q[1] - y) < 18; })
        .sort(function (a, b) { return Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y); })[0];
      if (road) return { x: road[0], y: road[1] };
      if (M.heightAt(world, x, y) >= M.SEA) return { x: x, y: y };
      for (var d = 2; d <= 30; d += 2) {
        var q = { x: x + ux * side * d, y: y + uy * side * d };
        if (M.heightAt(world, q.x, q.y) >= M.SEA) return { x: q.x + ux * side * 4, y: q.y + uy * side * 4 };
      }
      return { x: x, y: y };
    });
    place(s, ends[0], ends[1]);
    redraw();
  }

  function stampAt(p) {
    if (!M.fits(world, opts.tool, p.x, p.y)) {
      if (opts.tool === "sandworm") M.say("mg.onlySand");
      return;
    }
    var s = { t: opts.tool, x: Math.round(p.x), y: Math.round(p.y), s: SCALE[opts.size] * (opts.tool === "marker" ? 1.5 : 1), v: Math.floor(Math.random() * 1000) };
    if (M.VARIANTS[opts.tool]) s.k = opts["v_" + opts.tool];
    // i segnaposto numerati si contano da soli: il prossimo è il più alto sulla mappa, più uno
    if (s.t === "marker" && s.k === "num") s.k = "n" + (world.stamps.reduce(function (top, o) { return o.t === "marker" && o.k && o.k.charAt(0) === "n" ? Math.max(top, +o.k.slice(1) || 0) : top; }, 0) + 1);
    if (SEEDS[opts.tool]) {
      s.x += Math.round((Math.random() - 0.5) * 10);
      s.s *= 0.85 + Math.random() * 0.3;
    }
    world.stamps.push(s);
  }

  // pennello del terreno: prato, neve, sabbia o terra arida, solo sulla terra, con l'orlo irregolare
  function ground(p, kind, f) {
    var C = M.CELL, R = RADIUS[opts.size] * f;
    if (!world.paint) world.paint = new Uint8Array(world.h.length);
    for (var y = Math.max(0, Math.floor((p.y - R * 1.3) / C)); y <= Math.min(world.rows - 1, Math.ceil((p.y + R * 1.3) / C)); y++) {
      for (var x = Math.max(0, Math.floor((p.x - R * 1.3) / C)); x <= Math.min(world.cols - 1, Math.ceil((p.x + R * 1.3) / C)); x++) {
        var i = y * world.cols + x;
        if (world.h[i] >= M.SEA && Math.hypot(x * C - p.x, y * C - p.y) < R * (1 + roughAt(x, y, i) * 0.6)) world.paint[i] = kind;
      }
    }
    // il verme rimasto senza sabbia se ne va
    world.stamps = world.stamps.filter(function (s) { return s.t !== "sandworm" || M.fits(world, s.t, s.x, s.y); });
    // monti, colline e boschi sotto il pennello si adeguano al terreno nuovo
    var as = [null, "green", "snow", "arid", "arid", "green", "arid", "snow", "arid", "arid", "arid", "arid"][kind];
    world.stamps.forEach(function (s) {
      if (Math.hypot(s.x - p.x, s.y - p.y) >= R) return;
      if (s.t === "mountain" || s.t === "hill") s.k = as;
      else if (s.t === "forest") s.k = kind === 2 ? "snow" : s.k === "snow" ? "pine" : s.k;
    });
    rev++;
  }

  // pennello dell'acqua: cambia solo il mare, la terra non si tocca
  function water(p, kind, f) {
    var C = M.CELL, R = RADIUS[opts.size] * f;
    if (!world.water) world.water = new Uint8Array(world.h.length);
    for (var y = Math.max(0, Math.floor((p.y - R * 1.3) / C)); y <= Math.min(world.rows - 1, Math.ceil((p.y + R * 1.3) / C)); y++) {
      for (var x = Math.max(0, Math.floor((p.x - R * 1.3) / C)); x <= Math.min(world.cols - 1, Math.ceil((p.x + R * 1.3) / C)); x++) {
        var i = y * world.cols + x;
        if (world.h[i] < M.SEA && Math.hypot(x * C - p.x, y * C - p.y) < R * (1 + roughAt(x, y, i) * 0.6)) world.water[i] = kind;
      }
    }
    rev++;
  }

  // la gomma toglie quello che il cerchio tocca davvero: il disegno di un elemento, non solo il suo centro,
  // e di fiumi e strade solo il pezzo che ci passa sotto
  function fromBox(p, b, keep) { // distanza da un riquadro, ristretto di `keep` per lato (gli angoli sono vuoti)
    var mx = (b.x2 - b.x1) * keep, my = (b.y2 - b.y1) * keep;
    return Math.hypot(Math.max(b.x1 + mx - p.x, 0, p.x - b.x2 + mx), Math.max(b.y1 + my - p.y, 0, p.y - b.y2 + my));
  }
  var GROVE = { forest: 22, tree: 8 }; // attorno ai boschi il terreno dipinge altre chiome: toccarle cancella il bosco

  // il percorso a passi di circa 5 unità, lungo la stessa curva con cui viene disegnato (i fiumi sono arrotondati)
  function walk(path, curved) {
    var out = [path[0].slice()];
    function mid(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
    for (var i = 0; i < path.length - 1; i++) {
      var b = path[i], d = path[i + 1], from = b, ctrl = b, to = d;
      if (curved) {
        if (i) from = mid(path[i - 1], b);
        if (i < path.length - 2) to = mid(b, d);
      } else ctrl = mid(b, d);
      var n = Math.max(1, Math.ceil((Math.hypot(ctrl[0] - from[0], ctrl[1] - from[1]) + Math.hypot(to[0] - ctrl[0], to[1] - ctrl[1])) / 5));
      for (var k = 1; k <= n; k++) {
        var t = k / n, u = 1 - t;
        out.push([u * u * from[0] + 2 * u * t * ctrl[0] + t * t * to[0], u * u * from[1] + 2 * u * t * ctrl[1] + t * t * to[1]]);
      }
    }
    return out;
  }
  function cut(paths, p, R, curved) {
    var out = [];
    paths.forEach(function (path) {
      var pts = walk(path, curved), mark = path[0].slice(2); // il tipo di strada e lo spessore restano ai pezzi
      function under(q) { return Math.hypot(q[0] - p.x, q[1] - p.y) < R; }
      if (!pts.some(under)) return out.push(path);
      var run = [];
      pts.concat([null]).forEach(function (q) {
        if (q && !under(q)) return run.push([Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10].concat(mark));
        if (run.length > 4) out.push(run); // i mozziconi spariscono
        run = [];
      });
    });
    return out;
  }

  function erase(p, f) {
    var R = RADIUS[opts.size] * 0.7 * f, box = window.TFS_MAP_SEL.bounds;
    if (M.can(world, "stamps")) world.stamps = world.stamps.filter(function (s) {
      if (s.dx !== undefined) return M.bridgeDist(s, p) >= R + 6 * s.s;
      if (GROVE[s.t] && Math.hypot(s.x - p.x, s.y - p.y) < R + GROVE[s.t] * s.s) return false;
      // i lontani si tengono senza nemmeno misurarne il disegno
      return Math.abs(s.x - p.x) > R + 140 * s.s || Math.abs(s.y - p.y) > R + 140 * s.s || fromBox(p, box(s), 0.15) >= R;
    });
    if (M.can(world, "names")) world.labels = world.labels.filter(function (l) { return fromBox(p, box(l), 0) >= R * 0.4; });
    if (M.can(world, "rivers")) world.rivers = cut(world.rivers, p, R + 3, true);
    if (M.can(world, "roads")) world.roads = cut(world.roads, p, R + 2, false);
  }

  // muovendo in fretta il mouse manda pochi segnali: la gomma ripassa tutto il tragitto
  function rub(p, first, f) {
    var from = first ? p : drag.at, d = Math.hypot(p.x - from.x, p.y - from.y);
    var n = Math.max(1, Math.ceil(d / (RADIUS[opts.size] * 0.3 * f)));
    for (var k = 1; k <= n; k++) erase({ x: from.x + (p.x - from.x) * k / n, y: from.y + (p.y - from.y) * k / n }, f);
    drag.at = p;
  }

  function apply(p, first, f) {
    var tool = drag.tool;
    if (tool === "land" || tool === "sea") paint(p, first, tool === "land" ? 1 : -1, f);
    else if (tool === "erase") rub(p, first, f);
    else if (GROUNDS[tool]) ground(p, GROUNDS[tool], f);
    else if (WATERS[tool] !== undefined) water(p, WATERS[tool], f);
    else if (tool === "realm") {
      M.realmDab(world, p, RADIUS[opts.size] * f, opts.realmMode === "remove" ? 0 : +opts.v_realm.slice(1), roughAt);
    } else if (tool === "bridge") bridge(p, first);
    else if (tool === "river" || tool === "road" || M.isBarrier(tool)) {
      var raw = drag.raw || (drag.raw = []), last = raw[raw.length - 1];
      if (last && Math.hypot(p.x - last[0], p.y - last[1]) < 4) return;
      raw.push([p.x, p.y]);
      var line = drag.line, soft = M.livePath(raw);
      if (tool !== "river") M.roadMark(soft, roadStyle(tool));
      M.widthMark(soft, WIDTH[opts.size]);
      if (tool !== "river") { layRoad(soft); redraw(); return; }
      line.length = 0;
      Array.prototype.push.apply(line, soft);
      var list = world.rivers;
      if (line.length > 1 && list.indexOf(line) < 0) list.push(line);
    } else {
      var gap = SEEDS[tool];
      // montagne, colline, foreste, paludi e dune si "seminano" trascinando; gli edifici uno per clic
      if (gap && SCATTER[tool] && opts.density !== "one") { // la semina: tanti insieme, sparsi nel cerchio del pennello
        var R = RADIUS[opts.size] * 1.5;
        if (first || Math.hypot(p.x - drag.at.x, p.y - drag.at.y) > R * 0.45) {
          M.scatter(world.stamps, tool, p, R, gap * SCALE[opts.size], opts.density, stampAt);
          drag.at = p;
        }
      } else if (first || (gap && Math.hypot(p.x - drag.at.x, p.y - drag.at.y) > gap * SCALE[opts.size])) {
        stampAt(p);
        drag.at = p;
      }
    }
    redraw();
  }

  var penSeen = 0; // ultimo segnale del pennino: intanto il palmo appoggiato sullo schermo non disegna

  canvas.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "pen") penSeen = Date.now();
    if (!editing || !world || drag) return;
    if (e.pointerType === "touch" && Date.now() - penSeen < 1500) return;
    var rubber = e.button === 5 || !!(e.buttons & 32); // il pennino girato dalla parte della gomma
    // tasto del pennino, tasto destro, rotella premuta o Ctrl + clic: si sposta la mappa, senza lasciare lo strumento
    var hand = e.button === 1 || e.button === 2 || (e.button === 0 && (e.ctrlKey || e.metaKey));
    if (e.button !== 0 && !rubber && !hand) return;
    e.preventDefault();
    var tool = hand ? "move" : rubber ? "erase" : M.toolOff ? "move" : opts.tool; // toolOff: strumento spento (rail-panels.js)
    var p = point(e);
    // un livello bloccato o nascosto non si tocca
    var layer = tool === "land" || tool === "sea" || GROUNDS[tool] || WATERS[tool] !== undefined ? "land" : tool === "river" ? "rivers" : tool === "road" || M.isBarrier(tool) ? "roads"
      : tool === "name" ? "names" : tool === "realm" ? "realms" : tool === "move" || tool === "select" || tool === "erase" ? "" : "stamps";
    if (layer && !M.can(world, layer)) { M.say("mg.layerStop"); return; }
    if (tool === "name") {
      openName(p, e);
      return;
    }
    if (tool === "select") return window.TFS_MAP_SEL.down(e, p);
    canvas.setPointerCapture(e.pointerId);
    if (tool === "move") {
      drag = { id: e.pointerId, pan: true, x: e.clientX, y: e.clientY };
      return;
    }
    snapshot();
    var kind = tool === "land" || tool === "sea" ? opts["v_" + tool] : "";
    var smooth = kind === "round" || kind === "beach"; // coste tonde: niente punte
    drag = { id: e.pointerId, tool: tool, line: [], at: p, kind: kind, smooth: smooth, jag: smooth ? 0 : jagged(e) };
    M.stroking = tool === "land" || tool === "sea" || !!GROUNDS[tool] || WATERS[tool] !== undefined; // solo i tratti sul terreno
    M.steady = !M.stroking && tool !== "erase" && tool !== "realm"; // nomi e ornamenti fermi (render.js)
    if (tool === "realm" && opts.realmMode === "smart") drag.before = world.realm ? world.realm.slice() : new Uint8Array(world.h.length);
    apply(p, true, force(e));
  });
  canvas.addEventListener("pointermove", function (e) {
    if (e.pointerType === "pen") penSeen = Date.now();
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.pan) {
      var k = world.W / view.z / canvas.getBoundingClientRect().width;
      view.x -= (e.clientX - drag.x) * k;
      view.y -= (e.clientY - drag.y) * k;
      drag.x = e.clientX;
      drag.y = e.clientY;
      clampView();
      redraw();
    } else {
      drag.jag = drag.smooth ? 0 : jagged(e);
      apply(point(e), false, force(e));
    }
  });
  function end(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.tool === "river" || drag.tool === "road" || M.isBarrier(drag.tool)) finishLine();
    if (drag.tool === "bridge") moor();
    if (drag.before) { M.realmSmart(world, drag.before, +opts.v_realm.slice(1)); redraw(); } // il confine vero si cerca a pennello alzato
    var touched = !drag.pan;
    drag = null;
    if (touched) save();
    if (M.steady) { M.steady = false; redraw(); }
    if (M.stroking) { M.stroking = false; redraw(); } // quello che si era rimandato durante il tratto si rifà adesso
  }
  // la strada che si sta disegnando: solo i pezzi all'asciutto (water.js), al posto di quelli di prima
  function roadStyle(tool) { return tool === "road" ? opts.road : tool === "wall" ? opts.v_wall : tool; }
  function lift() {
    var old = drag.pieces || [];
    world.roads = world.roads.filter(function (r) { return old.indexOf(r) < 0; });
    drag.pieces = [];
  }
  function layRoad(soft) {
    lift();
    drag.pieces = soft.length > 1 ? M.dryPath(world, soft, true) : [];
    Array.prototype.push.apply(world.roads, drag.pieces);
  }
  // il tratto provvisorio diventa quello definitivo
  function finishLine() {
    if (drag.tool !== "river") {
      lift();
      var road = M.finishPath(world, drag.raw || [], drag.tool, null);
      M.roadMark(road, roadStyle(drag.tool));
      M.widthMark(road, WIDTH[opts.size]);
      layRoad(road);
      if (!drag.pieces.length) {
        undo.pop(); // non è nata nessuna strada: niente da annullare
        if (road.length > 1) M.say("mg.roadWet");
      }
      redraw();
      return;
    }
    var list = world.rivers, i = list.indexOf(drag.line);
    var raw = drag.raw || [], done = M.finishPath(world, raw, drag.tool, drag.line);
    var kind = opts.v_river;
    // un clic e basta: il fiume la strada se la trova da sé
    if (done.length < 2 && raw.length) done = M.autoRiver(world, raw[0], drag.line);
    M.widthMark(done, WIDTH[opts.size]);
    if (done.length > 1) {
      if (i < 0) list.push(done);
      else list[i] = done;
      if (kind === "delta") M.delta(world, done).forEach(function (branch) { M.widthMark(branch, WIDTH[opts.size]); world.rivers.push(branch); });
      if (kind === "lake") {
        M.lake(world, done[0], RADIUS[opts.size] * 0.9);
        world.stamps = world.stamps.filter(function (s) { return M.AFLOAT[s.t] || M.fits(world, s.t, s.x, s.y); });
        rev++;
      }
    } else if (i >= 0) list.splice(i, 1);
    redraw();
  }
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  canvas.addEventListener("contextmenu", function (e) { if (editing) e.preventDefault(); });
  // con Ctrl (Cmd) tenuto premuto il puntatore diventa la manina: si sposta, non si disegna
  function handy(on) { canvas.classList.toggle("is-hand", on); }
  ["keydown", "keyup", "pointermove", "pointerdown"].forEach(function (type) {
    document.addEventListener(type, function (e) { handy(editing && (e.ctrlKey || e.metaKey)); });
  });
  window.addEventListener("blur", function () { handy(false); });
  // ingrandisce di f il punto sotto "was" e lo porta sotto "now" (rotella e due dita, gestures.js)
  function zoomAt(was, now, f) {
    var p = point(was), z = Math.max(1, Math.min(5, view.z * f));
    view.x = p.x - (p.x - view.x) * view.z / z;
    view.y = p.y - (p.y - view.y) * view.z / z;
    view.z = z;
    var k = world.W / z / canvas.getBoundingClientRect().width;
    view.x -= (now.clientX - was.clientX) * k;
    view.y -= (now.clientY - was.clientY) * k;
    clampView();
    redraw();
  }
  // il secondo dito arriva: quello che il primo aveva cominciato non vale
  function abort() {
    closeName(false);
    if (!drag) return;
    var stroke = !drag.pan;
    drag = null;
    M.stroking = M.steady = false;
    if (stroke) travel(undo, []);
  }
  canvas.addEventListener("wheel", function (e) { // rotella: ingrandisce dove sta il mouse
    if (!editing) return;
    e.preventDefault();
    if (e.ctrlKey || e.metaKey || e.shiftKey) return; // quella è per le barre (bars.js)
    zoomAt(e, e, e.deltaY < 0 ? 1.2 : 1 / 1.2);
  }, { passive: false });

  document.addEventListener("keydown", function (e) {
    if (!page.classList.contains("is-entered")) return;
    var k = e.key.toLowerCase();
    var ctrl = e.ctrlKey || e.metaKey, writing = /^(text|search|)$/.test(e.target.type || "-") || e.target.tagName === "TEXTAREA";
    if (k === "z" && ctrl && !e.shiftKey) { // Ctrl+Z annulla
      e.preventDefault();
      undoLast();
    } else if (k === "z" && e.shiftKey && !ctrl && !writing) { // Maiusc+Z ripete
      e.preventDefault();
      redoLast();
    }
    if (e.key !== "Escape") return;
    if (!ask.hidden) ask.hidden = true;
    else if (editing) setEditing(false);
  });

  document.addEventListener("tfs:lang", function () { window.setTimeout(function () { refresh(); fit(); }, 0); });

  // quello che serve allo strumento Seleziona (select.js)
  window.TFS_MAP_ED = {
    canvas: canvas, point: point, snapshot: snapshot, save: save, redraw: redraw,
    world: function () { return world; },
    opts: function () { return opts; }, text: t, seeded: function (tool) { return !!SCATTER[tool]; }, refresh: refresh, exportImage: exportImage,
    editing: function () { return editing && !!world; }, enter: enter, back: back, flush: flush,
    depth: function () { return trail.length; },
    pick: pick, zoomAt: zoomAt, abort: abort,
    setArt: function (art) {
      if (later) return hold({ art: art, style: "color", styleSet: "1" });
      opts.art = art;
      opts.style = "color";
      opts.styleSet = "1";
      refresh();
      redraw();
      save();
    },
    hideOrnament: function (name) {
      if (name === "rose") opts.compass = "0";
      else (world.deco = decoOf(world.deco))[name] = false;
      decoShow();
      refresh();
    },
    selecting: function () { return editing && !!world && opts.tool === "select" && !naming && !M.toolOff; },
    editLabel: function (label, e) { openName({ x: label.x, y: label.y }, e, label); }
  };

  // ---------- avvio: la mappa si prepara al primo ingresso ----------
  var started = false;
  document.addEventListener("mg:enter", function () {
    if (started) return;
    started = true;
    // Prima finiscono le due dissolvenze (intro che esce, pagina che entra): generare la mappa blocca il disegno per un attimo.
    // Poi la si prepara e il riquadro compare quando è già disegnata (style.css).
    var shown = new Promise(function (done) { window.setTimeout(done, 2 * (parseFloat(window.getComputedStyle(document.documentElement).getPropertyValue("--fade-ms")) || 0)); });
    M.loading(true); // la rosa dei venti gira finché la mappa non è pronta
    Promise.all([load(), shown]).then(function () {
      if (!world) world = M.generate(Math.floor(Math.random() * 2147483647), opts.shape, opts.type, opts.content, opts.gen);
      opts.tool = "move";
      setWorld(world);
      sync();
      // due fotogrammi: al primo la mappa si disegna, al secondo è sullo schermo
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () { frame.classList.add("is-ready"); M.loading(false); });
      });
    });
  });
})();
