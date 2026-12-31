/* Strumenti di lettura in comune tra "Racconti brevi" e "Teorie videoludiche": lato delle colonne, grandezza del testo,
   lettura tranquilla e testo nella lingua del sito. Ogni pagina passa le sue particolarità a TFS_READING.setup().

   Il nome della pagina (`page`, es. "rb" o "tv") decide id, classi e chiavi salvate: <page>-quiet, <page>-zoom, <page>-side,
   <page>-side-name, <page>-look-name, <page>-quiet-name, .<page>__size, .<page>__fan, .<page>-calm, --<page>-zoom, tfs.<page>.* */

(function () {
  var ZOOMS = ["1", "1.33", "1.67"]; // 15, 20 o 25 px
  var ZOOM_START = "1.33"; // per chi non ha mai scelto: 20 px
  var ZOOM_EXACT = { "1.33": "calc(4 / 3)", "1.67": "calc(5 / 3)" };
  var ZOOM_NAMES = { "1": "rb.fontSmall", "1.33": "rb.fontMid", "1.67": "rb.fontBig" };
  var OLD_ZOOMS = { "0.75": "1", "1.25": "1.33", "1.5": "1.33" }; // scelte salvate quando le grandezze erano altre

  // Parti del guscio del sito che in lettura tranquilla spariscono (la pagina aggiunge le sue)
  var SHELL_ZONES = [
    ".lang",
    ".music",
    ".round-link--report, .round-link--discord, .round-link--social, .round-link--youtube, .round-link--twitch, .round-link--coffee, .round-link--sections, .sections, .round-link--home",
    ".round-link--keys, .round-link--info, .round-link--steam, .round-link--timeline",
    ".site-footer"
  ];

  function tr(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }

  // testo tradotto che segue anche i cambi di lingua
  function label(el, key) {
    el.setAttribute("data-i18n", key);
    el.textContent = tr(key);
  }

  function remember(key, value) { try { window.localStorage.setItem(key, value); } catch (e) { /* ignora */ } }
  function recall(key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } }

  /* ---------- testo di un racconto o di una teoria ---------- */

  // File: { "lingua": "it", "testi": { "it": ["...", "..."], "en-US": [...], ... } } ("lingua" = l'originale).
  // Si legge nella lingua del sito (anche en-GB ed es-419, se c'è la loro versione); altrimenti en-GB usa en-US, es-419 usa es;
  // senza traduzione resta l'originale.
  function textLang(data) {
    var code = document.documentElement.lang || "";
    if (data.testi[code]) return code;
    var base = code.split("-")[0];
    var near = Object.keys(data.testi).filter(function (k) { return k.split("-")[0] === base; })[0];
    return near || data.lingua;
  }

  /* Virgolette dei dialoghi (Racconti brevi e Libri). choice: "curly" (doppie linguette), "angle" (caporali) o null se
     il visitatore non ha scelto: allora in italiano caporali, nelle altre lingue ognuna tiene le sue (quelle dritte della
     tastiera diventano linguette). */
  function quoteStyle(lang, choice) {
    if (choice) return choice;
    return /^(it|fr|ru|es(?!-419))/.test(lang || "") ? "angle" : "curly";
  }

  function quotes(text, lang, choice) {
    if (!choice && /^it/.test(lang)) choice = "angle";
    var angle = choice === "angle";
    var gap = angle && /^fr/.test(lang) ? "\u202f" : "";
    var open = angle ? "\u00ab" + gap : "\u201c";
    var close = angle ? gap + "\u00bb" : "\u201d";
    // tedesco e polacco hanno già le loro linguette („ così “): si toccano solo per passare ai caporali
    var low = /^(de|pl)/.test(lang);
    if (choice && (angle || !low)) { // le virgolette della lingua diventano quelle scelte
      text = text
        .replace(low ? /\u201e/g : /[\u00ab\u201c\u300c][ \u00a0\u202f]*/g, open)
        .replace(low ? /[\u201c\u201d]/g : /[ \u00a0\u202f]*[\u00bb\u201d\u300d]/g, close);
    }
    return text
      .replace(/(^|[\s(\[\u2014'\u2019-])"/g, "$1" + open) // virgolette dritte: apre o chiude secondo il posto
      .replace(/"/g, close)
      .replace(/'/g, "\u2019");
  }

  // Riempie `box` con i paragrafi. "---" = linea di separazione.
  // dateClass (facoltativo): se c'è, "## " all'inizio di un paragrafo lo rende una riga di data o titoletto con quella classe
  function fillText(box, data, dateClass, choice) { // choice !== undefined: si sistemano le virgolette
    var code = textLang(data);
    box.textContent = "";
    data.testi[code].forEach(function (testo) {
      if (testo === "---") { box.appendChild(document.createElement("hr")); return; }
      var p = document.createElement("p");
      p.lang = code;
      if (dateClass && testo.indexOf("## ") === 0) { p.className = dateClass; testo = testo.slice(3); }
      p.tfsText = testo; // com'è nel file: serve se si cambiano le virgolette
      p.textContent = choice === undefined ? testo : quotes(testo, code, choice);
      box.appendChild(p);
    });
  }

  /* ---------- colonna delle opzioni ---------- */

  /* o = {
       page: "rb",                               // vedi sopra
       ui: elemento che prende .is-flipped,
       reader: elemento che prende --<page>-zoom,
       entered: function,                        // true dopo "Clicca per entrare"
       sideParts: [id, ...],                     // cosa svanisce e ricompare dall'altra parte scambiando i lati
       zones: [selettore, ...],                  // zone della pagina che spariscono in lettura tranquilla
       sideKeys: { toLeft: chiave, toRight: chiave },
       look: function,                           // facoltativo: cosa dire sotto i pallini al posto della grandezza del testo
       quietKey: chiave,                         // facoltativo: nome dell'interruttore quando è acceso (di base rb.quiet)
       onQuiet: function (acceso)                // facoltativo: chiamata a ogni cambio dell'interruttore (e quando si chiama applyQuiet)
       inReader: function (x, y)                 // facoltativo: il punto è sul testo? Se c'è, le zone non ricompaiono al passaggio del
                                                 // mouse: un clic sul vuoto torna alla vista normale (l'interruttore resta acceso)
                                                 // e un altro clic sul vuoto torna in lettura, come lo zoom dell'Agenda
     }
     Senza il ventaglio della grandezza (<page>-zoom) o l'interruttore dei lati (<page>-side) la pagina può fare a meno di quelle parti
     (es. Libri: solo l'interruttore). */
  function setup(o) {
    var id = function (name) { return document.getElementById(o.page + "-" + name); };
    var key = function (name) { return "tfs." + o.page + "." + name; };
    var reduceMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var quietBtn = id("quiet");
    var fan = id("zoom");
    var sideBtn = id("side");
    var zoom = ZOOM_START;
    var quiet = false;
    var relaxed = false; // solo con inReader: interruttore acceso ma vista normale, dopo un clic sul vuoto
    var mouse = null; // ultima posizione del mouse
    var pressed = false; // si sta trascinando qualcosa: non far sparire niente

    // Zone che in lettura tranquilla spariscono, ognuna per conto suo: resta solo il testo al centro
    var zones = SHELL_ZONES.concat(o.zones);
    var calmClass = o.page + "-calm";

    function zoomText(value) {
      return "\u00d7" + Number(value).toLocaleString(document.documentElement.lang || "en");
    }

    // riga sotto i due pallini: dice cosa si sta toccando, a riposo lo stato
    function lookName() {
      // sotto Aspetto: a riposo la grandezza del testo (o quello che dice la pagina); dove andrà la lista si legge
      // solo col mouse (o la tastiera) sulla freccia
      var name = id("look-name");
      if (name) {
        name.removeAttribute("data-i18n");
        name.textContent = sideBtn && sideBtn.matches(":hover, :focus-visible")
          ? tr(o.ui.classList.contains("is-flipped") ? o.sideKeys.toLeft : o.sideKeys.toRight)
          : (o.look ? o.look() : tr(ZOOM_NAMES[zoom])) + (o.extra ? " - " + o.extra() : "");
      }
      // sotto la modalità di lettura: lo stato dell'interruttore
      label(id("quiet-name"), quiet || quietBtn.matches(":hover, :focus-visible") ? (o.quietKey || "rb.quiet") : "rb.allVisible");
    }

    /* ----- lato ----- */

    // Lista a sinistra (opzioni a destra) o il contrario. Il pulsante dice dove la spingerà
    function setSide(right, save) {
      if (!sideBtn) return;
      o.ui.classList.toggle("is-flipped", right);
      label(id("side-name"), right ? o.sideKeys.toLeft : o.sideKeys.toRight);
      lookName();
      if (save) remember(key("side"), right ? "right" : "left");
    }

    // Lo scambio non fa attraversare il centro alle colonne: svaniscono dove sono (mezzo secondo) e ricompaiono dall'altra parte
    var swapping = false;
    function swapSides() {
      if (swapping) return;
      var right = !o.ui.classList.contains("is-flipped");
      var parts = o.sideParts.map(function (part) { return document.getElementById(part); });
      if (reduceMotion || !parts[0].animate) { setSide(right, true); return; }
      swapping = true;
      var out = parts.map(function (el) { return el.animate({ opacity: 0 }, { duration: 500, fill: "forwards" }); });
      out[0].onfinish = function () {
        setSide(right, true);
        parts.forEach(function (el, i) {
          out[i].cancel();
          var back = el.animate([{ opacity: 0 }, { opacity: getComputedStyle(el).opacity }], { duration: 500 });
          if (!i) back.onfinish = function () { swapping = false; };
        });
      };
    }

    /* ----- grandezza del testo ----- */

    function setZoom(value, save) {
      if (!fan) return;
      if (OLD_ZOOMS[value]) value = OLD_ZOOMS[value];
      zoom = ZOOMS.indexOf(value) < 0 ? ZOOM_START : value;
      o.reader.style.setProperty("--" + o.page + "-zoom", ZOOM_EXACT[zoom] || zoom); // terzi esatti: 20 e 25 px
      Array.prototype.forEach.call(fan.querySelectorAll("." + o.page + "__size"), function (b) {
        var z = b.getAttribute("data-zoom");
        b.setAttribute("aria-label", zoomText(z));
        b.setAttribute("aria-checked", z === zoom ? "true" : "false");
      });
      var fanBtn = fan.querySelector("." + o.page + "__fan");
      fanBtn.textContent = "A"; // il pallino chiuso mostra la A della grandezza scelta
      fanBtn.setAttribute("data-zoom", zoom);
      lookName();
      if (save) remember(key("zoom"), zoom);
    }

    /* ----- lettura tranquilla ----- */

    // il mouse è nell'area della zona (con 20 px di margine)?
    function over(nodes) {
      if (!mouse) return false;
      var box = null;
      nodes.forEach(function (node) {
        [node].concat(Array.prototype.slice.call(node.querySelectorAll("*"))).forEach(function (el) {
          if (el.classList.contains("site-footer")) return; // largo quanto lo schermo: contano i suoi pezzi
          var r = el.getBoundingClientRect();
          if (!r.width || !r.height || getComputedStyle(el).visibility === "hidden") return;
          box = box
            ? { l: Math.min(box.l, r.left), t: Math.min(box.t, r.top), r: Math.max(box.r, r.right), b: Math.max(box.b, r.bottom) }
            : { l: r.left, t: r.top, r: r.right, b: r.bottom };
        });
      });
      var pad = window.TFS_DEVICE.box().w / 96;
      return !!box && mouse.x >= box.l - pad && mouse.x <= box.r + pad && mouse.y >= box.t - pad && mouse.y <= box.b + pad;
    }

    function updateZones() {
      if (!quiet || relaxed || !o.entered() || pressed) return;
      zones.forEach(function (selector) {
        var nodes = Array.prototype.slice.call(document.querySelectorAll(selector));
        var keep = (!o.inReader && over(nodes)) || nodes.some(function (n) {
          return n.matches(":focus-visible") || n.querySelector(":focus-visible") || n.querySelector("[aria-expanded=true]");
        });
        nodes.forEach(function (n) {
          n.classList.add(calmClass);
          n.classList.toggle("is-away", !keep);
        });
      });
    }

    function applyQuiet() {
      quietBtn.setAttribute("aria-pressed", quiet ? "true" : "false");
      var on = quiet && !relaxed;
      if (o.onQuiet) o.onQuiet(on);
      lookName();
      if (on) { updateZones(); return; }
      var calm = Array.prototype.slice.call(document.querySelectorAll("." + calmClass));
      calm.forEach(function (n) { n.classList.remove("is-away"); });
      window.setTimeout(function () {
        if (!quiet || relaxed) calm.forEach(function (n) { n.classList.remove(calmClass); });
      }, 600);
    }

    function track(e) {
      if (e.pointerType === "touch") return;
      mouse = { x: e.clientX, y: e.clientY };
      updateZones();
    }
    document.addEventListener("pointermove", track);
    document.addEventListener("pointerdown", function (e) { track(e); pressed = true; });
    document.addEventListener("pointerup", function () { pressed = false; updateZones(); });
    document.addEventListener("pointercancel", function () { pressed = false; });
    document.documentElement.addEventListener("pointerleave", function () { mouse = null; updateZones(); });
    document.addEventListener("focusin", updateZones);
    document.addEventListener("focusout", function () { window.setTimeout(updateZones, 0); });

    quietBtn.addEventListener("click", function () {
      quiet = !quiet;
      relaxed = false;
      remember(key("quiet"), quiet ? "1" : "0");
      applyQuiet();
    });
    if (o.inReader) {
      // tutto ciò che non è "vuoto": pulsanti, campi, colonne della pagina, guscio del sito
      var NOT_EMPTY = ["button, a, input, select, textarea, label, form, [role=radio], [role=slider], .wall"].concat(zones).join(", ");
      var setRelaxed = function (value) { relaxed = value; applyQuiet(); };
      // in cattura (prima degli altri gestori), così un clic non fa due cose. detail 0 = tasto Invio/Spazio, non è un clic
      document.addEventListener("click", function (e) {
        if (!quiet || !o.entered() || !e.detail) return;
        if (e.target.closest(".tl, .st, .ks")) return; // finestre Timeline, Steam e scorciatoie
        if (o.inReader(e.clientX, e.clientY)) return;
        if (!relaxed) { e.stopPropagation(); e.preventDefault(); setRelaxed(true); }
        else if (!e.target.closest(NOT_EMPTY)) setRelaxed(false);
      }, true);
      document.addEventListener("keydown", function (e) {
        if (e.key !== "Escape" || !quiet || relaxed || !o.entered() || document.querySelector("dialog[open]")) return;
        e.stopPropagation(); // il primo Esc rimpicciolisce soltanto: non chiude anche il libro
        setRelaxed(true);
      }, true);
    }
    if (fan) fan.addEventListener("click", function (e) {
      var b = e.target.closest("." + o.page + "__size");
      if (b) setZoom(b.getAttribute("data-zoom"), true);
    });
    if (sideBtn) sideBtn.addEventListener("click", swapSides);

    // Ctrl da solo (su Mac anche Cmd) accende e spegne la lettura tranquilla. Vale al rilascio, così non scatta
    // con le combinazioni (Ctrl+C, Ctrl+rotella, AltGr...)
    if (o.ctrl) {
      var ctrlAlone = false;
      var isCtrl = function (e) { return e.key === "Control" || (e.key === "Meta" && /Mac/.test(navigator.platform)); };
      document.addEventListener("keydown", function (e) {
        if (!isCtrl(e)) ctrlAlone = false;
        else if (!e.repeat) ctrlAlone = true;
      }, true);
      ["pointerdown", "wheel"].forEach(function (type) {
        document.addEventListener(type, function () { ctrlAlone = false; }, { capture: true, passive: true });
      });
      window.addEventListener("blur", function () { ctrlAlone = false; });
      document.addEventListener("keyup", function (e) {
        if (!isCtrl(e) || !ctrlAlone) return;
        ctrlAlone = false;
        if (!o.entered() || document.querySelector("dialog[open]")) return;
        quiet = !(quiet && !relaxed); // con la vista normale dopo un clic sul vuoto, Ctrl torna in lettura
        relaxed = false;
        remember(key("quiet"), quiet ? "1" : "0");
        applyQuiet();
      }, true);
    }
    [quietBtn, fan, sideBtn].forEach(function (el) {
      if (!el) return;
      ["pointerenter", "pointerleave", "focusin", "focusout"].forEach(function (type) {
        el.addEventListener(type, function () { window.setTimeout(lookName, 0); });
      });
    });

    // scelte salvate nel browser
    setSide(recall(key("side")) === "right", false);
    quiet = recall(key("quiet")) === "1";
    quietBtn.setAttribute("aria-pressed", quiet ? "true" : "false");
    setZoom(recall(key("zoom")), false);

    return {
      applyQuiet: applyQuiet, // da chiamare quando si entra nella pagina
      refresh: function () { if (fan) setZoom(zoom, false); else lookName(); } // al cambio di lingua (virgola o punto, nomi)
    };
  }

  window.TFS_READING = { setup: setup, label: label, fillText: fillText, quotes: quotes, quoteStyle: quoteStyle };
})();
