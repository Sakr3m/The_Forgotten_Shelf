/* Impaginatore Manga, banco di lavoro: quale pannello di scelte mostrare, i ventagli, i comandi da professionisti. */
(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var M = window.TFS_MANGA, ED = window.TFS_MANGA_ED, V = window.TFS_MANGA_VIEW;
  var page = document.getElementById("page");
  function all(q, root) { return Array.prototype.slice.call((root || page).querySelectorAll(q)); }
  function el(id) { return document.getElementById(id); }
  var forced = null, lastTool = "select", lastSel = null; // il pannello aperto a mano (balloon, tavola, livelli)

  function cur() { var p = ED.project(); return p.pages[p.page]; }
  function panel() { var s = ED.selection(); return s && s.panel; }
  function balloon() { var s = ED.selection(); return s && s.balloon; }

  function context() {
    var tool = ED.tool(), sel = ED.selection(), key = sel && (sel.panel || sel.balloon);
    if (tool !== lastTool || (key && key !== lastSel)) forced = null;
    lastTool = tool;
    lastSel = key || null;
    if (forced) return forced;
    if (tool === "draw") return "draw";
    if (tool === "shape") return "shape";
    if (tool === "move" || tool === "image") return "none"; // nessuna scelta a destra
    if (tool === "pan") return "image";
    if (tool === "cut") return "space"; // spazi e spessore del bordo
    if (tool === "select") return balloon() ? "balloon" : panel() ? "panel" : "none";
    return "none";
  }

  // ---------- i comandi: [è acceso? (null = è un'azione), si può?, fai] ----------
  function change(fn) { // una modifica alla tavola che si può annullare
    ED.snapshot();
    fn();
    ED.save(); ED.redraw(); ED.sync();
  }
  function flag(obj, key) {
    change(function () { if (obj[key]) delete obj[key]; else obj[key] = true; });
  }
  function newEffect(kind) {
    var p = panel(), r = M.bounds(p.pts);
    return { k: kind, x: Math.round(r.x + r.w / 2), y: Math.round(r.y + r.h / 2), a: 0, d: p.fx ? p.fx.d : p.tone ? p.tone.d : 2, s: 1 + Math.floor(Math.random() * 100000) };
  }
  function image() { var p = panel(); return p && p.img; }
  function layer(k) { var l = ED.project().layers; return l && l[k]; }
  function setLayer(k, v) {
    var p = ED.project();
    p.layers = p.layers || {};
    if (p.layers[k] === v) delete p.layers[k]; else p.layers[k] = v;
    ED.save(); ED.redraw(); ED.sync();
  }
  function spread() {
    change(function () {
      var pg = cur(), rtl = ED.project().rtl;
      pg.wide = !pg.wide;
      if (!pg.wide) delete pg.wide;
      if (!rtl) return;
      // verso giapponese: quello che c'è resta a destra, dove si comincia a leggere
      var d = pg.wide ? M.W : -M.W;
      function move(q) { q[0] += d; }
      pg.panels.forEach(function (p) { p.pts.forEach(move); if (p.img) p.img.x += d; if (p.fx) p.fx.x += d; });
      pg.balloons.forEach(function (b) { b.x += d; if (b.tail) move(b.tail); (b.tails || []).forEach(move); });
      pg.strokes.forEach(function (s) { s.p.forEach(move); });
    });
    V.reset();
    ED.fit();
  }

  function command(name, value) {
    var p = panel(), b = balloon(), img = image(), o = ED.opts;
    switch (name) {
      case "bleed": case "nb": return [p && p[name], !!p, function () { flag(p, name); }];
      case "out": return [img && img.out, !!img, function () { flag(img, "out"); }];
      case "delimg": return [null, !!img, function () { change(function () { delete p.img; }); }]; // la vignetta resta
      case "flip": return [img && img.flip, !!img, function () { flag(img, "flip"); }];
      case "photo": return [img && (img.mode || "") === value, !!img, function () {
        change(function () { if (value) img.mode = value; else delete img.mode; });
      }];
      case "tone": return [p && (p.tone ? p.tone.k : "") === value, !!p, function () {
        change(function () { if (value) p.tone = { k: value, d: p.tone ? p.tone.d : p.fx ? p.fx.d : 2 }; else delete p.tone; });
      }];
      case "fx": return [p && (p.fx ? p.fx.k : "") === value, !!p, function () {
        change(function () { if (value) p.fx = newEffect(value); else delete p.fx; });
      }];
      case "addtail": return [null, !!(b && b.tail && (b.tails || []).length < 3), function () {
        change(function () {
          b.tails = (b.tails || []).concat([[b.x + 90 - 60 * (b.tails || []).length, b.y + b.h / 2 + 70]]);
        });
      }];
      case "deltail": return [null, !!(b && b.tails), function () {
        change(function () { b.tails.pop(); if (!b.tails.length) delete b.tails; });
      }];
      case "join": return [b && b.join, !!(b && b.tail), function () { flag(b, "join"); }];
      case "vert": return [b && b.vert, !!b, function () { flag(b, "vert"); }];
      case "wide": return [cur().wide, true, spread];
      case "guides": case "snap": case "ruler": case "persp":
        return [o[name], true, function () { o[name] = !o[name]; ED.redraw(); ED.sync(); }];
      case "steady": return [o.steady === +value, true, function () { o.steady = +value; ED.sync(); }];
      case "vis": return [layer(value) !== 1, true, function () { setLayer(value, 1); }];
      case "lock": return [layer(value) === 2, true, function () { setLayer(value, 2); }];
      case "mirror": return [null, !!(cur().panels.length || cur().balloons.length || cur().strokes.length), ED.mirrorPage];
      case "front": return [null, !!b && cur().balloons.indexOf(b) < cur().balloons.length - 1, function () { ED.order(true); }];
      case "back": return [null, !!b && cur().balloons.indexOf(b) > 0, function () { ED.order(false); }];
      case "copy": return [null, !!ED.selection(), ED.copy];
      case "paste": return [null, ED.clipboard(), ED.paste];
    }
  }
  function parts(b) { var q = b.getAttribute("data-act").split(":"); return command(q[0], q[1] || ""); }

  // ---------- cursori ----------
  var sliders = {
    "im-s-angle": { get: function () { var p = panel(); return p && p.fx && p.fx.k === "speed" ? p.fx.a : null; }, set: function (v) { panel().fx.a = v; } },
    "im-s-rot": { get: function () { return balloon() ? balloon().r || 0 : null; }, set: function (v) { balloon().r = v; } },
    "im-s-lead": { get: function () { return balloon() ? Math.round((balloon().lh || 1.15) * 100) : null; }, set: function (v) { balloon().lh = v / 100; } },
    "im-s-out": { get: function () { var b = balloon(); return b ? (b.out !== undefined ? b.out : b.type === "sfx" ? 7 : 0) : null; }, set: function (v) { balloon().out = v; } },
    // una barra sola per retino e linee d'effetto: nove livelli; nel progetto d va da 0 a 4, a mezzi passi (5 = d 2)
    "im-s-level": { get: function () { var p = panel(), t = p && (p.tone || p.fx); return !p ? null : t ? t.d * 2 + 1 : 5; },
      set: function (v) { var p = panel(), d = (v - 1) / 2; if (p.tone) p.tone.d = d; if (p.fx) p.fx.d = d; } },
    // spazi e bordo vanno per livelli, con le stesse parole delle regole di Genera: da "minimo" a "massimo", al centro "normale"
    "im-s-gx": { project: "gx", levels: [0, 4, 8, 12, 16, 22, 30, 42, 60] },
    "im-s-gy": { project: "gy", levels: [0, 4, 8, 12, 16, 22, 30, 42, 60] },
    "im-s-bw": { project: "bw", levels: [0, 1, 2, 3, 5, 7, 10, 14, 20] }
  };
  // il livello più vicino a una misura (i progetti di prima possono averne di intermedie)
  function level(s) {
    var v = ED.project()[s.project], best = 4;
    if (v === undefined) return best;
    s.levels.forEach(function (x, i) { if (Math.abs(x - v) < Math.abs(s.levels[best] - v)) best = i; });
    return best;
  }
  // cambiando gli spazi, le impaginazioni pronte non ritoccate a mano si ricompongono
  function relay() {
    var p = ED.project();
    M.gaps(p.gx === undefined ? 16 : p.gx, p.gy === undefined ? 16 : p.gy);
    p.pages.forEach(function (pg) {
      if (pg.custom || !pg.ex || pg.wide) return;
      var fresh = M.template(pg.ex, p.rtl);
      if (fresh.length === pg.panels.length) pg.panels.forEach(function (q, i) { q.pts = fresh[i].pts; });
    });
  }
  Object.keys(sliders).forEach(function (id) {
    var s = sliders[id], input = el(id), recorded = false;
    input.addEventListener("input", function () {
      if (!ED.project()) return;
      if (s.project) {
        ED.project()[s.project] = s.levels[+input.value + 4];
        if (s.project !== "bw") relay();
      } else {
        if (s.get() === null) return;
        if (!recorded) { ED.snapshot(); recorded = true; } // un trascinamento, un solo Annulla
        s.set(+input.value);
      }
      ED.save(); ED.redraw(); ED.sync();
    });
    input.addEventListener("change", function () { recorded = false; });
  });

  // ---------- aggiornamento ----------
  function name(row, b) {
    var line = row.nextElementSibling;
    if (line && line.classList.contains("im__name")) line.textContent = b ? b.getAttribute("aria-label") || "" : "";
  }
  function paint() {
    if (!ED.project()) return;
    var now = context();
    all(".im__ctx").forEach(function (c) { c.hidden = c.getAttribute("data-ctx") !== now; });
    // copia, incolla ed elimina stanno con Seleziona e sposta vignetta, qualunque cosa sia scelta (non nei pannelli aperti a mano)
    page.querySelector(".im__clip").hidden = !(ED.tool() === "select" && !forced);
    all("[data-open]").forEach(function (b) { b.setAttribute("aria-pressed", forced === b.getAttribute("data-open")); });
    all("[data-act]").forEach(function (b) {
      var c = parts(b);
      b.disabled = !c[1];
      if (c[0] === null) b.removeAttribute("aria-pressed"); // le azioni restano accese
      else b.setAttribute("aria-pressed", !!(c[1] && c[0]));
    });
    Object.keys(sliders).forEach(function (id) {
      var s = sliders[id], input = el(id), v;
      if (s.project) {
        v = level(s) - 4;
        input.parentNode.querySelector(".im__rulev").textContent = (window.TFS_T && window.TFS_T("mg.level." + (v + 4))) || "";
      } else v = s.get();
      input.closest(".im__slide").hidden = v === null;
      if (v !== null && +input.value !== v) input.value = v;
    });
    // la barra dei livelli si accende solo con un retino o un effetto, e divide la scheda da copia, incolla ed elimina
    var bar = el("im-s-level"), p = panel();
    bar.disabled = !(p && (p.tone || p.fx));
    bar.setAttribute("aria-valuetext", bar.value + " / 9");
    page.querySelector(".im__clip").classList.toggle("is-barred", now === "panel" || now === "none"); // senza niente sopra, niente divisore
    // il pallino di un ventaglio mostra la scelta in corso
    all(".im__fanw").forEach(function (f) {
      var head = f.firstElementChild;
      if (head.id === "im-brushbtn" || head.id === "im-colorbtn") return;
      var petals = all(".im__petal", f), on = petals.filter(function (b) { return b.getAttribute("aria-pressed") === "true"; })[0];
      if (!head.own) head.own = head.innerHTML;
      head.innerHTML = on && !/:$/.test(on.getAttribute("data-act")) ? on.innerHTML : head.own;
      head.disabled = petals.every(function (b) { return b.disabled; });
      // è un interruttore anche il pallino: spento finché non c'è nulla di applicato (nessun retino, foto a colori, mano libera)
      var act = petals[0] && petals[0].getAttribute("data-act");
      if (act) head.setAttribute("aria-pressed", !!(!head.disabled && on && !/(:|steady:0)$/.test(on.getAttribute("data-act"))));
    });
  }
  ED.onSync(paint);
  document.addEventListener("tfs:lang", paint);

  // ---------- ventagli ----------
  // raggio e angoli secondo il numero di petali: pochi stanno vicini, tanti su due giri
  function places(n) {
    function arc(count, r, from, to) {
      var out = [];
      for (var i = 0; i < count; i++) {
        var a = (count === 1 ? 0 : from + (to - from) * i / (count - 1)) * Math.PI / 180;
        out.push([Math.round(Math.cos(a) * r / 5) * 5, Math.round(Math.sin(a) * r / 5) * 5]);
      }
      return out;
    }
    if (n === 2) return arc(2, 65, -28, 28);
    if (n === 3) return arc(3, 65, -56, 56);
    if (n === 4) return arc(4, 80, -68, 68);
    if (n === 5) return arc(5, 100, -75, 75);
    if (n === 6) return arc(6, 120, -75, 75);
    if (n === 7) return arc(7, 140, -75, 75);
    if (n === 8) return arc(3, 70, -55, 55).concat(arc(5, 135, -60, 60));
    return arc(5, 80, -90, 90).concat(arc(n - 5, 145, -90, 90));
  }
  // dove l'arco coprirebbe il nome scritto sotto i pallini, i petali salgono (stessa distanza dal pallino)
  var CLEAR = { "im-f-steady": [[-55, -55], [0, -80], [55, -55], [80, 0]], "im-f-mind": [[-30, -75], [30, -75], [75, -30], [75, 30]],
    "im-f-cap": [[35, -55], [65, 0]] };
  // le tabelle (retino, resa foto, linee d'effetto), come gli elementi del Generatore di mappe: sotto il nome, a due a due,
  // al centro della colonna. Restituisce la fascia che occupano: lì sotto non deve trasparire niente
  function table(f, head) {
    var r = head.getBoundingClientRect(), u = r.width / 50, col = f.closest(".im__col").getBoundingClientRect();
    var off = Math.round((col.left + col.width / 2 - r.left - r.width / 2) / u), from = 95, step = 65, petals = all(".im__petal", f);
    petals.forEach(function (b, i) {
      b.style.setProperty("--x", off + (i % 2 ? 50 : -50));
      b.style.setProperty("--y", from + Math.floor(i / 2) * step);
    });
    f.setAttribute("data-sheet", "down"); // il fumetto Info sta sul singolo pallino (js/info.js)
    return [r.top + (from - 20) * u, r.top + (from + (Math.ceil(petals.length / 2) - 1) * step + 70) * u];
  }
  function open(f, v) {
    var head = f.firstElementChild, sheet = f.classList.contains("im__table"), band = null;
    if (v) {
      all(".im__fanw.is-open").forEach(function (o) { if (o !== f) open(o, false); });
      if (sheet) band = table(f, head);
      else {
        var side = head.getBoundingClientRect().left < window.innerWidth / 2 ? 1 : -1;
        var petals = all(".im__petal", f), at = CLEAR[head.id] || places(petals.length), top = head.getBoundingClientRect().top;
        var unit = window.innerWidth / 1920;
        var down = Math.max(0, Math.ceil((25 * unit - (top + Math.min.apply(null, at.map(function (q) { return q[1]; })) * unit)) / unit / 5) * 5);
        petals.forEach(function (b, i) {
          b.style.setProperty("--x", at[i][0] * side);
          b.style.setProperty("--y", at[i][1] + down);
        });
      }
    }
    f.classList.toggle("is-open", v);
    head.setAttribute("aria-expanded", v);
    // il resto della colonna si scurisce finché il ventaglio è aperto (js/fan-veil.js)
    if (v) {
      var row = f.closest(".im__row"), keep = sheet ? [f, row.nextElementSibling] : [f]; // con la tabella resta acceso anche il nome
      window.TFS_VEIL.open(head, { keep: keep, clear: band, close: function () { open(f, false); } });
    }
    else window.TFS_VEIL.close(head);
  }
  all(".im__fanw").forEach(function (f) {
    var head = f.firstElementChild;
    head.addEventListener("click", function () { open(f, !f.classList.contains("is-open")); });
    all(".im__petal", f).forEach(function (b) { b.addEventListener("click", function () { open(f, false); }); });
  });

  // ---------- pulsanti ----------
  all("[data-act]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (!ED.project()) return;
      var c = parts(b);
      if (c[1]) c[2]();
      paint();
    });
  });
  all("[data-open]").forEach(function (b) {
    b.addEventListener("click", function () {
      var want = b.getAttribute("data-open");
      // per mettere un balloon si torna a Seleziona: non restano accesi due strumenti insieme
      if (want === "add" && forced !== want && ED.tool() !== "select") page.querySelector('[data-tool="select"]').click();
      forced = forced === want ? null : want;
      paint();
    });
  });
  // scegliere uno strumento chiude il pannello aperto a mano (balloon, tavola, livelli), anche se era già quello attivo
  all("[data-tool]").forEach(function (b) { b.addEventListener("click", function () { forced = null; paint(); }); });
  all("[data-add]").forEach(function (b) { b.addEventListener("click", function () { forced = null; paint(); }); });

  // dopo un clic il pulsante lascia la tastiera al foglio (Spazio, Canc e le lettere valgono subito)
  page.addEventListener("click", function (e) {
    var b = e.detail > 0 && e.target.closest(".im__col button");
    if (b) b.blur();
  });

  // il nome compare sotto la fila: quello del pulsante sotto il mouse, altrimenti di quello acceso
  all(".im__row").forEach(function (row) {
    function rest() { name(row, row.querySelector(':scope > [data-tool][aria-pressed="true"], :scope > [data-open][aria-pressed="true"]')); }
    function over(e) { var b = e.target.closest("button"); if (b) name(row, b); }
    row.addEventListener("mouseover", over);
    row.addEventListener("focusin", over);
    row.addEventListener("click", over);
    row.addEventListener("mouseleave", rest);
    ED.onSync(function () { window.setTimeout(function () { if (!row.matches(":hover")) rest(); }, 0); });
  });
})();
