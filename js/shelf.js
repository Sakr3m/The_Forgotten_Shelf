/* Esperienza dell'intro (solo home): buio, torcia, scaffaliera 3x3, catenella della luce e Macroverso.
   Stati: "torch" (buio: la torcia segue il mouse) → si tira il cordino → "lit" (scaffaliera accesa) → si tira di nuovo →
   "macro" (buio con la nebulosa) → si tira di nuovo → "lit". Si accende dal pallino "Rivedi" (js/intro-mode.js).
   Misure nel riquadro di disegno 1920x910 (css/shelf.css), multiple di 5: il cuore va da 180 (50 px sotto il lettore)
   a 765 (sopra "Lavori in corso"), il frontone sale tra lettore e lingue. La nebulosa sta in js/shelf-nebula.js.
   Va caricato prima di js/lang.js, che traduce i testi creati qui. */

(function () {
  var W = 1920, H = 910;
  var COLS = [490, 810, 1130], ROWS = [195, 385, 575], CW = 300, CH = 170;
  var CORD_X = 1530, KNOB_Y = 480;

  // Un oggetto per vano (disposizione provvisoria): pagina (chiave di config.pages), testo e disegno
  var ITEMS = [
    ["racconti", "menu.shortStories", '<path d="M6 5h5v19H6zM12 8h5v16h-5zM19 6l5-1 3 19-5 1z"/>'],
    ["libri", "menu.books", '<path d="M15 8C11 5 6 5 3 7v17c3-2 8-2 12 1 4-3 9-3 12-1V7c-3-2-8-2-12 1zv17"/>'],
    ["videogioco", "menu.videogame", '<path d="M15 2l6 9-6 17-6-17zM9 11h12M15 2v26"/>'],
    ["schemi", "menu.conceptMaps", '<circle cx="15" cy="7" r="4"/><circle cx="6" cy="23" r="4"/><circle cx="24" cy="23" r="4"/><path d="M13 10l-5 10M17 10l5 10"/>'],
    ["agenda", "menu.agenda", '<path d="M5 6h20v20H5zM5 12h20M10 3v6M20 3v6M10 18l3 3 6-6"/>'],
    ["generatoremappe", "menu.mapGenerator", '<path d="M3 7l8-3 8 3 8-3v19l-8 3-8-3-8 3zM11 4v19M19 7v19"/>'],
    ["impaginatoremanga", "menu.mangaLayout", '<path d="M5 3h20v24H5zM5 12h20M14 12v15M14 20h11"/>'],
    ["teorie", "menu.theories", '<circle cx="13" cy="13" r="8"/><path d="M19 19l8 8"/>'],
    ["storienascoste", "menu.hiddenStories", '<path d="M10 12h10v3H10zM11 15v12h8V15M15 2v5M7 5l3 4M23 5l-3 4"/>']
  ];

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    n.className = cls;
    if (html) n.innerHTML = html;
    return n;
  }
  function pct(v, of) { return (v / of * 100) + "%"; }

  var root = el("div", "shelf");
  root.id = "shelf";
  root.hidden = true;

  var stage = el("div", "shelf__stage");
  var wood = el("canvas", "shelf__wood");
  wood.setAttribute("aria-hidden", "true");
  stage.appendChild(wood);

  var items = el("div", "shelf__items");
  ITEMS.forEach(function (it, i) {
    var b = el("button", "shelf__item",
      '<svg viewBox="0 0 30 30" aria-hidden="true">' + it[2] + '</svg><span data-i18n="' + it[1] + '"></span>');
    b.type = "button";
    b.style.left = pct(COLS[i % 3], W);
    b.style.top = pct(ROWS[Math.floor(i / 3)], H);
    b.addEventListener("click", function () {
      var target = window.TFS_CONFIG.pages[it[0]];
      if (target && window.TFS_GO) window.TFS_GO(target);
    });
    items.appendChild(b);
  });
  stage.appendChild(items);
  root.appendChild(stage);

  var dark = el("div", "shelf__dark");
  root.appendChild(dark);

  var macro = el("div", "shelf__macro",
    '<canvas class="shelf__sky" aria-hidden="true"></canvas><canvas class="shelf__sky shelf__sky--far" aria-hidden="true"></canvas>' +
    '<canvas class="shelf__nebula" aria-hidden="true"></canvas>' +
    '<button class="shelf__hit" type="button" aria-expanded="false" aria-label="Macroverso"></button>' +
    '<p class="shelf__name" aria-hidden="true">Macroverso</p>' +
    '<section class="shelf__card"><button class="shelf__close" type="button" data-i18n-label="wc.close">&times;</button>' +
    '<h2>Macroverso</h2><p data-i18n="sf.macro"></p>' +
    '<button class="shelf__soon" type="button" disabled data-i18n="sf.soon"></button></section>');
  root.appendChild(macro);

  var cordLayer = el("div", "shelf__cordlayer",
    '<svg viewBox="0 0 1920 910" aria-hidden="true"><path class="shelf__string"/><g class="shelf__knob">' +
    '<circle cy="0" r="7"/><path d="M-7 8h14l8 35h-30z"/><path class="shelf__fringe" d="M-11 43v10M-5 43v13M1 43v11M7 43v13M12 43v9"/></g></svg>' +
    '<button class="shelf__pull" type="button" data-i18n-label="sf.cord"></button>');
  root.appendChild(cordLayer);

  var torch = el("div", "shelf__torch",
    '<svg viewBox="0 0 80 160" aria-hidden="true">' +
    '<defs><linearGradient id="tm" x1="0" x2="1"><stop offset="0" stop-color="#15120f"/><stop offset=".45" stop-color="#77695a"/><stop offset="1" stop-color="#1b1713"/></linearGradient></defs>' +
    '<path fill="url(#tm)" d="M15 10h50l-10 35v105q-15 8-30 0V45z"/><ellipse class="shelf__lens" cx="40" cy="10" rx="25" ry="7"/>' +
    '<path stroke="#000" stroke-width="2" fill="none" d="M25 45h30M26 100h28M26 108h28M26 116h28"/><rect x="35" y="62" width="10" height="20" rx="5" fill="#8c2f24"/></svg>');
  root.appendChild(torch);
  document.body.appendChild(root);

  /* ---------- Legno: disegnato una volta sola (e di nuovo se cambia la larghezza) ---------- */

  var drawn = 0;
  function paintWood() {
    var k = Math.min(2, window.innerWidth * (window.devicePixelRatio || 1) / W);
    if (Math.abs(k - drawn) < 0.02) return;
    drawn = k;
    wood.width = Math.round(W * k);
    wood.height = Math.round(H * k);
    var g = wood.getContext("2d");
    g.scale(k, k);
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

    // Un'asse: fondo, venature lungo il lato lungo, qualche nodo, smusso chiaro sopra e scuro sotto
    function plank(x, y, w, h, base, flat) {
      var across = h > w;
      var gr = across ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, shade(base, 1.18));
      gr.addColorStop(0.5, shade(base, 1));
      gr.addColorStop(1, shade(base, 0.7));
      g.fillStyle = gr;
      g.fillRect(x, y, w, h);
      g.save();
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
      var len = across ? h : w, thick = across ? w : h;
      for (var i = 0; i < thick * len / 260 + 6; i++) {
        var a = rnd() * len - len * 0.1, t = rnd() * thick, l = len * (0.1 + rnd() * 0.45), bend = (rnd() - 0.5) * 6;
        g.strokeStyle = rnd() < 0.7 ? "rgba(8,4,2," + (0.12 + rnd() * 0.3) + ")" : "rgba(190,130,80," + (0.03 + rnd() * 0.09) + ")";
        g.lineWidth = 0.5 + rnd() * 1.6;
        g.beginPath();
        if (across) { g.moveTo(x + t, y + a); g.bezierCurveTo(x + t + bend, y + a + l * 0.3, x + t - bend, y + a + l * 0.7, x + t, y + a + l); }
        else { g.moveTo(x + a, y + t); g.bezierCurveTo(x + a + l * 0.3, y + t + bend, x + a + l * 0.7, y + t - bend, x + a + l, y + t); }
        g.stroke();
      }
      g.restore();
      if (flat) return;
      g.fillStyle = "rgba(255,205,150,.16)";
      g.fillRect(x, y, w, 2);
      g.fillRect(x, y, 2, h);
      g.fillStyle = "rgba(0,0,0,.6)";
      g.fillRect(x, y + h - 2, w, 2);
      g.fillRect(x + w - 2, y, 2, h);
    }
    function shade(c, f) {
      return "rgb(" + c.map(function (v) { return Math.min(255, Math.round(v * f)); }).join(",") + ")";
    }
    var OAK = [66, 40, 23], DEEP = [30, 18, 11], TRIM = [86, 53, 29];

    // ombra del mobile sul muro
    g.shadowColor = "rgba(0,0,0,.9)";
    g.shadowBlur = 40;
    g.fillStyle = "#1a0f08";
    g.fillRect(455, 185, 1010, 575);
    g.shadowBlur = 0;

    // frontone che sporge sopra, con la targa incavata
    g.save();
    g.beginPath();
    g.moveTo(560, 170);
    g.lineTo(560, 135);
    g.bezierCurveTo(650, 135, 660, 75, 740, 70);
    g.bezierCurveTo(830, 65, 860, 30, 960, 30);
    g.bezierCurveTo(1060, 30, 1090, 65, 1180, 70);
    g.bezierCurveTo(1260, 75, 1270, 135, 1360, 135);
    g.lineTo(1360, 170);
    g.closePath();
    g.clip();
    plank(560, 30, 800, 140, OAK, true);
    g.restore();
    g.lineWidth = 6;
    g.strokeStyle = shade(TRIM, 1.25);
    g.beginPath();
    g.moveTo(560, 135);
    g.bezierCurveTo(650, 135, 660, 75, 740, 70);
    g.bezierCurveTo(830, 65, 860, 30, 960, 30);
    g.bezierCurveTo(1060, 30, 1090, 65, 1180, 70);
    g.bezierCurveTo(1260, 75, 1270, 135, 1360, 135);
    g.stroke();
    // riccioli intagliati ai lati
    g.lineWidth = 3;
    [-1, 1].forEach(function (s) {
      g.beginPath();
      for (var i = 0; i <= 60; i++) {
        var a = i / 60 * Math.PI * 3.2, r = 24 - i * 0.34;
        var px = 960 + s * (370 + Math.cos(a) * r), py = 147 + Math.sin(a) * r * 0.75;
        if (i) g.lineTo(px, py); else g.moveTo(px, py);
      }
      g.stroke();
    });
    plank(620, 80, 680, 75, DEEP, true);
    var inset = g.createLinearGradient(0, 80, 0, 155);
    inset.addColorStop(0, "rgba(0,0,0,.75)");
    inset.addColorStop(0.3, "rgba(0,0,0,0)");
    g.fillStyle = inset;
    g.fillRect(620, 80, 680, 75);
    g.fillStyle = "rgba(255,205,150,.3)";
    g.fillRect(620, 155, 680, 2);
    // scritta incisa: ombra in alto, filo di luce in basso, fondo dorato spento
    g.font = '700 45px "Cormorant Garamond", Georgia, serif';
    g.textAlign = "center";
    g.textBaseline = "middle";
    var title = "THE FORGOTTEN SHELF", tx = 960, ty = 119;
    if ("letterSpacing" in g) { g.letterSpacing = "5px"; tx += 2; }
    g.fillStyle = "rgba(0,0,0,.95)";
    g.fillText(title, tx, ty - 2);
    g.fillStyle = "rgba(255,215,160,.35)";
    g.fillText(title, tx, ty + 2);
    var gold = g.createLinearGradient(0, ty - 20, 0, ty + 20);
    gold.addColorStop(0, "#5c4320");
    gold.addColorStop(1, "#c7a05a");
    g.fillStyle = gold;
    g.fillText(title, tx, ty);
    if ("letterSpacing" in g) g.letterSpacing = "0px";

    // cornice, fiancate, fondi dei vani, ripiani e base
    plank(440, 165, 1040, 15, TRIM);
    plank(450, 180, 1020, 15, OAK);
    plank(450, 195, 40, 550, OAK);
    plank(1430, 195, 40, 550, OAK);
    ROWS.forEach(function (y) {
      COLS.forEach(function (x) {
        plank(x, y, CW, CH, DEEP, true);
        var top = g.createLinearGradient(0, y, 0, y + 60);
        top.addColorStop(0, "rgba(0,0,0,.75)");
        top.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = top;
        g.fillRect(x, y, CW, 60);
        [[x, x + 30], [x + CW, x + CW - 30]].forEach(function (s) {
          var side = g.createLinearGradient(s[0], 0, s[1], 0);
          side.addColorStop(0, "rgba(0,0,0,.6)");
          side.addColorStop(1, "rgba(0,0,0,0)");
          g.fillStyle = side;
          g.fillRect(Math.min(s[0], s[1]), y, 30, CH);
        });
      });
    });
    [790, 1110].forEach(function (x) { plank(x, 195, 20, 550, OAK); });
    [365, 555].forEach(function (y) { plank(490, y, 940, 20, TRIM); });
    plank(440, 745, 1040, 20, TRIM);
    // colonnine tornite sulle fiancate
    [470, 1450].forEach(function (x) {
      for (var y = 210; y < 730; y += 1) {
        var u = (y - 210) / 520;
        var r = 8 + 3 * Math.sin(u * Math.PI) + (u < 0.06 || u > 0.94 || Math.abs(u - 0.5) < 0.02 ? 5 : 0);
        var col = g.createLinearGradient(x - r, 0, x + r, 0);
        col.addColorStop(0, "#1d1009");
        col.addColorStop(0.4, "#8a5a32");
        col.addColorStop(1, "#160b06");
        g.fillStyle = col;
        g.fillRect(x - r, y, r * 2, 1.5);
      }
    });
  }

  /* ---------- Cordino, torcia, stati ---------- */

  var state = "off";
  var string = cordLayer.querySelector(".shelf__string");
  var knob = cordLayer.querySelector(".shelf__knob");
  var pull = cordLayer.querySelector(".shelf__pull");
  var y = 0, vy = 0, sway = 0, vs = 0, dragging = false, moved = 0, startY = 0, cordRaf = 0;
  var onLit = null;

  function drawCord() {
    var x = CORD_X + sway, ky = KNOB_Y + y;
    string.setAttribute("d", "M" + CORD_X + " -900Q" + (CORD_X - sway * 0.6) + " " + (ky / 2) + " " + x + " " + ky);
    knob.setAttribute("transform", "translate(" + x + " " + ky + ")");
  }
  function swing() {
    cordRaf = 0;
    if (!dragging) { vy = (vy - y * 0.18) * 0.85; y += vy; }
    vs = (vs - sway * 0.03) * 0.96;
    sway += vs;
    drawCord();
    if (dragging || Math.abs(y) + Math.abs(vy) + Math.abs(sway) + Math.abs(vs) > 0.1) cordRaf = window.requestAnimationFrame(swing);
  }
  function kick() { if (!cordRaf) cordRaf = window.requestAnimationFrame(swing); }

  var audio = null;
  function click() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      var n = Math.round(audio.sampleRate * 0.04), buf = audio.createBuffer(1, n, audio.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 8) * 0.35;
      var s = audio.createBufferSource();
      s.buffer = buf;
      s.connect(audio.destination);
      s.start();
    } catch (e) { /* senza audio */ }
  }

  var busyUntil = 0;
  function toggle() {
    if (state === "off" || Date.now() < busyUntil) return;
    busyUntil = Date.now() + 700;
    click();
    vs += 2.5;
    kick();
    go(state === "lit" ? "macro" : "lit");
  }

  pull.addEventListener("pointerdown", function (e) {
    dragging = true;
    moved = 0;
    startY = e.clientY;
    try { pull.setPointerCapture(e.pointerId); } catch (x) { /* ignora */ }
    kick();
  });
  pull.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    var d = (e.clientY - startY) * W / window.innerWidth;
    moved = Math.max(moved, d);
    y = Math.max(0, Math.min(60, d));
  });
  function release() {
    if (!dragging) return;
    dragging = false;
    if (moved > 25) toggle();
  }
  pull.addEventListener("pointerup", release);
  pull.addEventListener("pointercancel", function () { dragging = false; });
  // clic semplice (o Invio): il cordino scende da sé
  pull.addEventListener("click", function () {
    if (moved > 5) { moved = 0; return; }
    vy = 14;
    toggle();
  });

  var aim = { x: 0, y: 0 }, at = { x: 0, y: 0 }, torchRaf = 0;
  function follow() {
    at.x += (aim.x - at.x) * 0.15;
    at.y += (aim.y - at.y) * 0.15;
    dark.style.setProperty("--tx", at.x + "px");
    dark.style.setProperty("--ty", at.y + "px");
    var box = torch.getBoundingClientRect();
    var bx = window.innerWidth / 2, by = parseFloat(window.getComputedStyle(torch).top) + torch.offsetHeight;
    if (box.width) torch.style.setProperty("--turn", Math.atan2(at.x - bx, Math.max(1, by - at.y)) + "rad");
    torchRaf = state === "torch" ? window.requestAnimationFrame(follow) : 0;
  }
  document.addEventListener("pointermove", function (e) {
    if (state !== "torch") return;
    aim.x = e.clientX;
    aim.y = e.clientY;
  });

  /* ---------- Macroverso ---------- */

  var nebula = null, hover = false, open = false;
  var hit = macro.querySelector(".shelf__hit");
  function paintMacro() {
    macro.classList.toggle("is-lit", hover || open);
    macro.classList.toggle("is-open", open);
    hit.setAttribute("aria-expanded", open ? "true" : "false");
    if (nebula) nebula.set(hover, open);
  }
  hit.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") { hover = true; paintMacro(); } });
  hit.addEventListener("pointerleave", function () { hover = false; paintMacro(); });
  hit.addEventListener("click", function () { open = !open; paintMacro(); });
  macro.querySelector(".shelf__close").addEventListener("click", function () { open = false; paintMacro(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && open) { open = false; paintMacro(); }
  });

  // cielo del Macroverso: due veli di stelle che si alternano piano (css/shelf.css), disegnati una volta sola
  var skyDrawn = "";
  function paintSky() {
    var w = window.innerWidth, h = Math.round(w * H / W);
    if (skyDrawn === w + "x" + h) return;
    skyDrawn = w + "x" + h;
    var tint = ["#ffffff", "#cfd9ff", "#ffe9c9", "#e3d2ff"], k = w / W;
    Array.prototype.forEach.call(macro.querySelectorAll(".shelf__sky"), function (cv) {
      cv.width = w;
      cv.height = h;
      var g = cv.getContext("2d");
      for (var i = 0; i < 750; i++) {
        var big = i % 60 === 0, r = (big ? 1.4 + Math.random() * 0.6 : 0.3 + Math.random() * 0.8) * k;
        var x = Math.random() * w, y = Math.random() * h;
        g.fillStyle = tint[i % 4];
        g.globalAlpha = big ? 0.8 : 0.15 + Math.random() * 0.5;
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
        if (big) { g.globalAlpha = 0.35; g.fillRect(x - r * 4, y - 0.3, r * 8, 0.6); g.fillRect(x - 0.3, y - r * 4, 0.6, r * 8); }
      }
    });
  }

  var stopTimer = 0;
  function go(next) {
    state = next;
    root.setAttribute("data-state", next);
    items.inert = next !== "lit";
    // al buio spariscono lingue, lettore e pallini; con la luce tornano
    document.body.classList.toggle("is-void", next !== "lit");
    if (next === "lit") {
      document.body.classList.add("is-entered");
      if (onLit) onLit();
    }
    window.clearTimeout(stopTimer);
    open = hover = false;
    paintMacro();
    if (next === "macro") {
      if (!nebula) nebula = window.TFS_NEBULA(macro.querySelector(".shelf__nebula"));
      paintSky();
      nebula.start();
    } else if (nebula) {
      stopTimer = window.setTimeout(nebula.stop, 700);
    }
  }

  window.addEventListener("resize", function () { if (state === "off") return; paintWood(); if (state === "macro") paintSky(); });

  window.TFS_SHELF = {
    // lit(): chiamata la prima volta che si accende la luce
    start: function (lit) {
      onLit = function () { onLit = null; if (lit) lit(); };
      root.hidden = false;
      paintWood();
      if (document.fonts) document.fonts.load('700 45px "Cormorant Garamond"').then(function () { drawn = 0; paintWood(); });
      drawCord();
      aim.x = at.x = window.innerWidth / 2;
      aim.y = at.y = window.innerHeight * 0.55;
      document.body.classList.remove("is-entered");
      go("torch");
      if (!torchRaf) follow();
    },
    stop: function () {
      if (state === "off") return;
      state = "off";
      root.hidden = true;
      open = hover = false;
      paintMacro();
      if (nebula) nebula.stop();
      document.body.classList.remove("is-void");
    }
  };
})();
