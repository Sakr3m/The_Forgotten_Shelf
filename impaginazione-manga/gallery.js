/* Impaginazione manga, schermata di base: pagina vuota, esempi pronti, pagine, verso di lettura, colore e lati. */
(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var M = window.TFS_MANGA, ED = window.TFS_MANGA_ED;
  var page = document.getElementById("page");
  function t(key) { return (window.TFS_T && window.TFS_T(key)) || key; }
  function cur() { var p = ED.project(); return p.pages[p.page]; }
  function each(q, fn) { Array.prototype.forEach.call(page.querySelectorAll(q), fn); }
  function on(id, fn) {
    document.getElementById(id).addEventListener("click", function () { if (ED.project()) fn(); });
  }

  // c'è del lavoro che andrebbe perso?
  function used(pg) {
    return pg.strokes.length > 0 || pg.balloons.length > 0 || pg.panels.some(function (p) { return p.img; });
  }

  // ---------- esempi ----------
  var ICONS = {
    one: "", two: "M4 12h16", three: "M4 9h16M4 15h16", four: "M4 12h16M12 3v18", five: "M4 9h16M4 15h16M12 9v12",
    six: "M4 9h16M4 15h16M12 3v18", koma4: "M4 7.500h16M4 12h16M4 16.500h16", strip: "M9.300 3v18M14.700 3v18",
    opening: "M4 14h16M12 14v7", climax: "M4 9h16M9.300 3v6M14.700 3v6", action: "M4 11l16-4M4 15l16 2M11 16v5",
    slant: "M4 7l16 3M4 17l16-3M11 8.500l2 7",
    center: "M4 7h16M4 17h16", side: "M11 3v18M11 9h9M11 15h9", stagger: "M12 3v18M4 14h8M12 10h8", inset: "M12 12h6v7h-6z"
  };
  var examples = document.getElementById("im-examples");
  // una fila per famiglia: righe e colonne, griglie, composizioni, tagli mossi
  var ORDER = ["one", "two", "three", "strip", "four", "five", "six", "koma4",
    "opening", "climax", "center", "side", "stagger", "inset", "slant", "action"];
  ORDER.forEach(function (name) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "im__pal";
    b.setAttribute("data-example", name);
    b.setAttribute("data-i18n-label", "mm.tpl." + name);
    b.setAttribute("aria-label", t("mm.tpl." + name));
    var frame = name === "koma4" ? "M7 3h10v18H7z" : "M4 3h16v18H4z";
    var lines = name === "koma4" ? ICONS[name].replace(/M4 /g, "M7 ").replace(/h16/g, "h10") : ICONS[name];
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + frame + lines + '"/></svg>';
    b.addEventListener("click", function () {
      if (!ED.project()) return;
      function apply() {
        ED.snapshot();
        var pg = cur();
        var old = pg.panels.filter(function (p) { return p.img; }).map(function (p) { return p.img.id; });
        pg.panels = M.template(name, ED.project().rtl);
        // le immagini già messe passano nelle nuove vignette
        old.slice(0, pg.panels.length).forEach(function (id, i) { ED.place(pg.panels[i], id); });
        pg.ex = name;
        delete pg.custom;
        ED.changed();
      }
      var pg = cur();
      var lost = pg.custom || pg.panels.filter(function (p) { return p.img; }).length > M.template(name, false).length;
      if (lost) ED.confirm(apply); else apply();
    });
    examples.appendChild(b);
  });
  ED.onSync(function () {
    var pg = cur();
    each("[data-example]", function (b) {
      b.setAttribute("aria-pressed", !pg.custom && pg.ex === b.getAttribute("data-example"));
    });
  });

  // ---------- pagina vuota: nessuna vignetta, si apre subito in Modifica per disegnarle ----------
  on("im-blank", function () {
    function apply() {
      ED.snapshot();
      var p = ED.project();
      p.pages[p.page] = ED.emptyPage();
      ED.changed();
      document.getElementById("im-edit").click();
      window.setTimeout(function () { page.querySelector('[data-tool="shape"]').click(); }, 550);
    }
    if (used(cur()) || cur().custom) ED.confirm(apply); else apply();
  });

  // ---------- pagine ----------
  // le freccette e il "meno" si spengono quando non c'è dove andare o niente da togliere
  ED.onSync(function () {
    var p = ED.project(), first = p.page === 0, last = p.page === p.pages.length - 1;
    var off = { "im-moveprev": first, "im-prev": first, "im-next": last, "im-movenext": last, "im-delpage": p.pages.length < 2 };
    Object.keys(off).forEach(function (id) { document.getElementById(id).disabled = off[id]; });
  });
  function go(n) {
    window.TFS_MANGA_VIEW.reset();
    ED.project().page = n;
    ED.changed();
  }
  on("im-prev", function () { if (ED.project().page > 0) go(ED.project().page - 1); });
  on("im-next", function () { var p = ED.project(); if (p.page < p.pages.length - 1) go(p.page + 1); });
  // aggiunta, copia, spostamento e rimozione passano dalla cronologia: con "Annulla" si torna indietro
  function insert(pg) {
    var p = ED.project();
    if (p.pages.length >= 100) return;
    ED.run({ op: "insert", page: p.page + 1, data: JSON.stringify(pg) });
    ED.changed();
  }
  on("im-addpage", function () {
    var fresh = ED.emptyPage();
    fresh.panels = M.template("four", ED.project().rtl);
    fresh.ex = "four";
    insert(fresh);
  });
  on("im-duppage", function () { insert(cur()); });
  function move(step) {
    var p = ED.project(), to = p.page + step;
    if (to < 0 || to >= p.pages.length) return;
    ED.run({ op: "move", from: p.page, to: to });
    ED.changed();
  }
  on("im-moveprev", function () { move(-1); });
  on("im-movenext", function () { move(1); });
  on("im-delpage", function () {
    var p = ED.project();
    if (p.pages.length < 2) return;
    ED.confirm(function () {
      ED.run({ op: "remove", page: p.page });
      ED.changed();
    });
  });

  // ---------- verso di lettura: si specchiano tutte le tavole ----------
  on("im-dir", function () {
    ED.run({ op: "dir" });
    ED.changed();
  });

  // ---------- nomi sotto le file ----------
  // le freccette attorno a "Pagina X / X" scrivono il nome nella stessa riga dei pallini sotto
  var head = page.querySelector(".im__pagehead"), tools = document.getElementById("im-pagetools");
  each("#im-page-main .im__pals, .im__opts--right .im__pals, .im__pagehead", function (row) {
    var value = (row === head ? tools : row).nextElementSibling;
    function name(e) {
      var b = e && e.target.closest("button");
      value.textContent = b ? b.getAttribute("aria-label") || "" : "";
    }
    row.addEventListener("mouseover", name);
    row.addEventListener("focusin", name);
    row.addEventListener("mouseleave", function () { name(); });
    row.addEventListener("focusout", function () { name(); });
  });

  // ---------- colore della pagina (come nelle mappe): bianco di base, avorio, oro o bronzo ----------
  var THEME_KEY = "tfs.mm.theme", SIDE_KEY = "tfs.mm.side";
  var palette = document.getElementById("im-palette"), fan = document.getElementById("im-fancolor");
  var colors = Array.prototype.slice.call(page.querySelectorAll(".im__color"));
  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function write(key, v) { try { localStorage.setItem(key, v); } catch (e) { /* niente */ } }
  function openFan(v) {
    palette.classList.toggle("is-open", v);
    fan.setAttribute("aria-expanded", v ? "true" : "false");
    colors.forEach(function (b) { b.tabIndex = v ? 0 : -1; });
    if (v) window.TFS_VEIL.open(fan, { keep: [palette], close: function () { openFan(false); } });
    else window.TFS_VEIL.close(fan);
  }
  function setTheme(id) {
    if (id === "gold") document.body.removeAttribute("data-theme");
    else document.body.setAttribute("data-theme", id === "ivory" ? "white" : id);
    colors.forEach(function (b) { b.setAttribute("aria-checked", b.getAttribute("data-color") === id ? "true" : "false"); });
    fan.setAttribute("data-color", id);
  }
  fan.addEventListener("click", function () { openFan(!palette.classList.contains("is-open")); });
  document.addEventListener("click", function (e) { if (!palette.contains(e.target)) openFan(false); });
  colors.forEach(function (b) {
    b.addEventListener("click", function () {
      var id = b.getAttribute("data-color");
      write(THEME_KEY, id);
      setTheme(id);
      openFan(false);
    });
  });
  setTheme(read(THEME_KEY) || "pure");

  // ---------- lati delle due colonne ----------
  page.classList.toggle("is-flipped", read(SIDE_KEY) === "1");
  // lo stesso scambio dalla schermata di base e dal banco
  each("#im-side, #im-side2", function (b) { b.addEventListener("click", swap); });
  function swap() {
    write(SIDE_KEY, page.classList.toggle("is-flipped") ? "1" : "0");
  }
})();
