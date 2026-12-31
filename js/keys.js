/* Finestra delle scorciatoie da tastiera. La pagina che la vuole definisce prima window.TFS_KEYS (vedi keys-list.js nella sua cartella):
     { width, height (px a 1920), buttons: selettori dei pallini che la aprono, e se servono: css (fogli in più per la finestrella
       staccata), frame (px attorno al riquadro, lì), yields (selettore di ciò che, se aperto, si prende Esc),
       cols: [ [ [chiaveTitolo, [ [tasti, chiaveTesto], ... ]], ... ], ... ] }
   "tasti" è una stringa: "+" unisce i tasti da premere insieme, " | " separa le alternative. I nomi fra {graffe} si traducono (keys.k.<nome>).
   La finestra si apre al centro, si trascina dove si vuole e non blocca la pagina. Si chiude dal suo pallino, dalla X o con Esc.
   Il pulsante "stacca" la porta in una finestrella a parte (Picture-in-Picture dei documenti, sempre in primo piano; dove non c'è,
   una finestra popup), che si può spostare su un altro schermo. Aspetto in css/keys.css. */

(function () {
  var cfg = window.TFS_KEYS;
  if (!cfg) return;
  var buttons = Array.prototype.slice.call(document.querySelectorAll(cfg.buttons));
  var mac = /Mac|iPhone|iPad/.test(navigator.platform);
  var box = null, out = null, pos = null; // pos: null = al centro
  var texts = []; // funzioni che riscrivono i testi al cambio di lingua

  function t(key) { return window.TFS_T(key) || ""; }

  function make(tag, className, parent) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (parent) parent.appendChild(el);
    return el;
  }

  function keyName(token) {
    var m = /^\{(\w+)\}$/.exec(token);
    if (!m) return token;
    return m[1] === "ctrl" && mac ? "Cmd" : t("keys.k." + m[1]);
  }

  function iconButton(cls, path, parent) {
    var b = make("button", "ks__btn " + cls, parent);
    b.type = "button";
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + path + "</svg>";
    return b;
  }

  function build() {
    box = make("div", "ks", document.body);
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-labelledby", "ks-title");
    box.style.setProperty("--w", cfg.width);
    box.style.setProperty("--h", cfg.height);
    box.hidden = true;

    var head = make("div", "ks__head", box);
    var detach = iconButton("ks__out", '<path class="ks__away" d="M13 5H5v14h14v-8M15 4h5v5M20 4l-8 8"/><path class="ks__back" d="M11 5H5v14h14v-6M18 6l-7 7M11 8v5h5"/>', head);
    var title = make("h2", "ks__title", head);
    title.id = "ks-title";
    var shut = iconButton("ks__close", '<path d="M6 6l12 12M18 6L6 18"/>', head);
    texts.push(function () {
      title.textContent = t("keys.label");
      detach.setAttribute("aria-label", t(out ? "keys.in" : "keys.out"));
      shut.setAttribute("aria-label", t("keys.close"));
    });

    var grid = make("div", "ks__cols", box);
    cfg.cols.forEach(function (groups) {
      var col = make("div", "ks__col", grid);
      groups.forEach(function (g) {
        var h = make("h3", "ks__group", col);
        texts.push(function () { h.textContent = t(g[0]); });
        g[1].forEach(function (row) {
          var line = make("div", "ks__row", col);
          var keys = make("span", "ks__keys", line);
          var said = make("span", "ks__text", line);
          texts.push(function () {
            keys.textContent = "";
            row[0].split(" | ").forEach(function (combo, i) {
              if (i) make("span", "ks__sep", keys).textContent = "/";
              (combo === "+" ? ["+"] : combo.split("+")).forEach(function (token, j) {
                if (j) make("span", "ks__sep", keys).textContent = "+";
                make("kbd", "ks__key", keys).textContent = keyName(token);
              });
            });
            said.textContent = t(row[1]);
          });
        });
      });
    });

    shut.addEventListener("click", function () { close(); });
    detach.addEventListener("click", function () { if (out) attach(); else pop(); });
    // ciò che si fa sulla finestra non deve arrivare alla pagina sotto
    ["click", "dblclick", "pointerdown", "wheel", "contextmenu"].forEach(function (type) {
      box.addEventListener(type, function (e) { e.stopPropagation(); });
    });
    drag();
  }

  function render() { texts.forEach(function (f) { f(); }); }

  // dove sta: al centro finché non la si sposta; sempre tutta dentro la pagina. Si muove con transform (livello a parte:
  // niente impaginazione né ridisegno a ogni spostamento, così segue il mouse senza ritardo)
  var size = null; // misure lette una volta: all'inizio del trascinamento e a ogni ricollocazione

  function measure() { size = { w: box.offsetWidth, h: box.offsetHeight, W: window.TFS_DEVICE.box().w, H: window.innerHeight }; }

  function put(x, y) {
    var maxX = Math.max(0, size.W - size.w), maxY = Math.max(0, size.H - size.h);
    var at = { x: Math.round(Math.max(0, Math.min(maxX, x))), y: Math.round(Math.max(0, Math.min(maxY, y))) };
    box.style.transform = "translate3d(" + at.x + "px, " + at.y + "px, 0)";
    return at;
  }

  function place() {
    if (!box || box.hidden || out) return;
    measure();
    var at = put(pos ? pos.x : (size.W - size.w) / 2, pos ? pos.y : (size.H - size.h) / 2);
    if (pos) pos = at;
  }

  function drag() {
    var from = null;
    box.addEventListener("pointerdown", function (e) {
      if (out || e.button !== 0 || e.target.closest("button")) return;
      e.preventDefault();
      measure();
      var r = box.getBoundingClientRect();
      from = { x: e.clientX - r.left + window.TFS_DEVICE.box().x, y: e.clientY - r.top };
      box.setPointerCapture(e.pointerId);
      box.classList.add("is-dragged");
    });
    box.addEventListener("pointermove", function (e) {
      if (from) pos = put(e.clientX - from.x, e.clientY - from.y);
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (type) {
      box.addEventListener(type, function () { from = null; box.classList.remove("is-dragged"); });
    });
  }

  function mark(v) {
    buttons.forEach(function (b) { b.setAttribute("aria-pressed", v ? "true" : "false"); });
  }

  function open() {
    if (!box) build();
    pos = null;
    box.hidden = false;
    render();
    place();
    mark(true);
  }

  function close() {
    if (!box || box.hidden) return;
    if (out) attach();
    box.hidden = true;
    mark(false);
  }

  /* ---------- finestrella a parte ---------- */

  // lingua e colore della pagina valgono anche nella finestrella
  function dress() {
    if (!out) return;
    var d = out.document, theme = document.body.getAttribute("data-theme");
    d.documentElement.lang = document.documentElement.lang;
    d.title = t("keys.label");
    if (theme) d.body.setAttribute("data-theme", theme);
    else d.body.removeAttribute("data-theme");
  }

  function move(win) {
    out = win;
    var d = win.document;
    ["css/fonts.css", "css/base.css", "css/keys.css"].concat(cfg.css || []).forEach(function (name) {
      var own = document.querySelector('link[href*="' + name + '"]');
      if (!own) return;
      var link = d.createElement("link");
      link.rel = "stylesheet";
      link.href = own.href; // indirizzo completo
      d.head.appendChild(link);
    });
    d.body.className = "ks-window";
    box.style.transform = "";
    d.body.appendChild(box);
    dress();
    render();
    d.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    win.addEventListener("pagehide", function () { // chiusa con la sua X: la finestra è chiusa
      if (out !== win) return;
      out = null;
      document.body.appendChild(box);
      box.hidden = true;
      mark(false);
    });
  }

  function attach() {
    var win = out;
    if (!win) return;
    out = null;
    document.body.appendChild(box);
    win.close();
    render();
    place();
  }

  function pop() {
    // le misure nella finestrella sono quelle piene (1 px = 1 px)
    box.style.setProperty("--k", "1px");
    var w = box.offsetWidth + (cfg.frame || 0), h = box.offsetHeight + (cfg.frame || 0);
    box.style.removeProperty("--k");
    function popup() {
      var win = window.open("", "tfs-keys", "popup,width=" + w + ",height=" + h);
      if (win) move(win);
    }
    if (window.documentPictureInPicture) {
      window.documentPictureInPicture.requestWindow({ width: w, height: h }).then(move, popup);
    } else popup();
  }

  /* ---------- pallini e tasti ---------- */

  buttons.forEach(function (b) {
    b.classList.remove("is-disabled");
    b.removeAttribute("aria-disabled");
    b.setAttribute("aria-haspopup", "dialog");
    b.setAttribute("aria-pressed", "false");
    b.tabIndex = 0;
    b.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (box && !box.hidden) close();
      else open();
    });
    if (b.tagName !== "BUTTON") b.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); b.click(); }
    });
  });

  // Esc chiude prima questa finestra (e non arriva a chi sta sotto, es. il banco di lavoro), salvo che si stia scrivendo
  // o ci sia qualcosa di aperto (ventaglio, menu, finestre Timeline e Steam)
  window.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || !box || box.hidden || out) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    if (cfg.yields && document.querySelector(cfg.yields)) return;
    if (document.body.classList.contains("has-window") || document.querySelector('[aria-expanded="true"]')) return;
    e.preventDefault();
    e.stopPropagation();
    close();
  }, true);

  window.addEventListener("resize", place);
  window.addEventListener("pagehide", function () { if (out) out.close(); });
  document.addEventListener("tfs:lang", function () {
    window.setTimeout(function () { if (box && !box.hidden) { render(); dress(); place(); } }, 0);
  });
  new MutationObserver(dress).observe(document.body, { attributes: true, attributeFilter: ["data-theme"] });
})();
