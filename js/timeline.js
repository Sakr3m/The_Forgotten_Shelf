/* Timeline: finestra a tutta pagina che si apre sopra qualunque pagina (saghe | filo del tempo | riassunto).
   Si costruisce alla prima apertura; i contenuti stanno in timeline/saghe.json (formato in timeline/README.md),
   i testi dell'interfaccia in js/i18n/ (chiavi tl.*), l'aspetto in css/timeline.css.
   Il pulsante resta spento finché config.js ha timeline.enabled = false. */

(function () {
  var cfg = window.TFS_CONFIG.timeline;
  var btn = document.getElementById("timeline");
  if (!btn) return;
  // anteprima: "?timeline=anteprima" in fondo all'indirizzo accende il pulsante solo per chi lo scrive
  if (!cfg.enabled && !/[?&]timeline=anteprima(&|$)/.test(window.location.search)) return;

  var base = window.TFS_BASE || "";
  var root = null;    // la finestra (nasce alla prima apertura)
  var els = {};
  var data = null;    // elenco delle saghe, null = non ancora caricato
  var loading = false;
  var saga = null;    // saga scelta
  var chapter = null; // capitolo scelto
  var frozen = [];    // parti della pagina rese inattive mentre la finestra è aperta

  function t(key) { return window.TFS_T(key) || ""; }
  function lang() { return document.documentElement.lang || "en-US"; }

  // Valore nella lingua scelta: lingua esatta, poi la lingua madre (es-419 -> es), poi inglese, poi italiano
  function pick(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return value;
    return value[lang()] || value[lang().split("-")[0]] || value["en-US"] || value.it;
  }

  function make(tag, className, text, parent) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    if (parent) parent.appendChild(el);
    return el;
  }

  function hasYear(c) { return typeof c.anno === "number"; }

  function build() {
    root = make("div", "tl");
    root.hidden = true;
    var box = make("div", "tl__box", undefined, root);
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-labelledby", "tl-title");
    box.tabIndex = -1;
    els.box = box;

    var head = make("header", "tl__head", undefined, box);
    make("h2", "tl__title", "Timeline", head).id = "tl-title";
    els.close = make("button", "tl__close", "\u00d7", head);
    els.close.type = "button";

    var cols = make("div", "tl__cols", undefined, box);
    els.sagas = make("nav", "tl__sagas", undefined, cols);
    els.line = make("div", "tl__line", undefined, cols);
    els.read = make("article", "tl__read", undefined, cols);
    els.read.tabIndex = 0;

    els.close.addEventListener("click", close);
    root.addEventListener("click", function (e) {
      if (e.target === root) close(); // clic sul margine attorno
      e.stopPropagation();            // la pagina sotto non deve reagire
    });
    root.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
      e.stopPropagation();
    });
    document.body.appendChild(root);
  }

  function renderSagas() {
    els.sagas.textContent = "";
    els.sagas.setAttribute("aria-label", t("tl.sagas"));
    (data || []).forEach(function (s) {
      var b = make("button", "tl__saga" + (s === saga ? " is-on" : ""), pick(s.nome), els.sagas);
      b.type = "button";
      b.addEventListener("click", function () {
        saga = s;
        chapter = null;
        render();
        els.line.scrollTop = 0;
        els.sagas.querySelector(".is-on").focus();
      });
    });
  }

  // "Il filo del tempo": lo spazio tra due capitoli cresce con gli anni passati nella storia
  function renderLine() {
    var top = els.line.scrollTop;
    els.line.textContent = "";
    if (!saga) return;
    var wire = make("div", "tl__wire", undefined, els.line);
    var years = new Intl.NumberFormat(lang(), { style: "unit", unit: "year", unitDisplay: "long" });
    var prev = null;

    (saga.capitoli || []).forEach(function (c) {
      if (prev) {
        var passed = hasYear(c) && hasYear(prev) ? Math.max(0, c.anno - prev.anno) : 0;
        var gap = make("div", "tl__gap", undefined, wire);
        // radice quadrata: i salti di secoli si vedono senza diventare chilometri (massimo 150 px a 1920)
        gap.style.height = Math.min(150, Math.sqrt(passed) * 6) / 19.2 + "vw";
        if (passed > 20) make("span", "tl__jump", "+" + years.format(passed), gap);
      }
      var b = make("button", "tl__chapter" + (c === chapter ? " is-on" : ""), undefined, wire);
      b.type = "button";
      make("span", "tl__name", pick(c.titolo), b);
      if (hasYear(c)) make("span", "tl__year", t("tl.year").replace("{n}", c.anno), b);
      b.addEventListener("click", function () {
        chapter = c;
        render();
        els.read.scrollTop = 0;
        els.line.querySelector(".is-on").focus();
      });
      prev = c;
    });
    els.line.scrollTop = top;
  }

  function renderRead() {
    els.read.textContent = "";
    var message = "";
    if (!data) message = "";
    else if (!data.length) message = t("tl.empty");
    else if (!saga) message = t("tl.pickSaga");
    if (!data || !data.length || !saga) {
      make("p", "tl__msg", message, els.read);
      return;
    }
    var item = chapter || saga;
    var col = make("div", "tl__col", undefined, els.read);
    make("h3", "tl__heading", pick(chapter ? chapter.titolo : saga.nome), col);
    // una saga ancora senza capitoli mostra solo il nome: niente inviti a scegliere qualcosa che non c'è
    if (chapter || (saga.capitoli || []).length) make("p", "tl__hint", t(chapter ? "tl.spoiler" : "tl.pickChapter"), col);
    [].concat(pick(item.testo) || []).forEach(function (paragraph) {
      make("p", "tl__text", paragraph, col);
    });
  }

  function render() {
    els.close.setAttribute("aria-label", t("tl.close"));
    renderSagas();
    renderLine();
    renderRead();
  }

  function load() {
    if (data || loading) return;
    loading = true;
    fetch(base + "timeline/saghe.json", { cache: "no-cache" })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      })
      .then(function (json) { data = json.saghe || []; })
      .catch(function () { /* resta data = null: si riprova alla prossima apertura */ })
      .then(function () {
        loading = false;
        render();
      });
  }

  function open() {
    if (!root) build();
    if (!root.hidden) return;
    frozen = Array.prototype.filter.call(document.body.children, function (el) {
      return el !== root && !el.inert;
    });
    frozen.forEach(function (el) { el.inert = true; });
    root.hidden = false;
    render();
    load();
    els.box.focus();
  }

  function close() {
    root.hidden = true;
    frozen.forEach(function (el) { el.inert = false; });
    btn.focus();
  }

  btn.classList.remove("is-disabled");
  btn.removeAttribute("aria-disabled");
  btn.setAttribute("aria-haspopup", "dialog");
  btn.tabIndex = 0;
  btn.addEventListener("click", function (e) {
    e.stopPropagation();
    open();
  });
  btn.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      open();
    }
  });
  document.addEventListener("tfs:lang", function () {
    if (root && !root.hidden) render();
  });
})();
