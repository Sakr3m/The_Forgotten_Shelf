/* Esperienza dell'intro (solo home): buio, torcia, scaffaliera 3x3, catenella della luce e Macroverso.
   Stati: "torch" (buio: la torcia segue il mouse) → si tira il cordino → "lit" (scaffaliera accesa) → si tira di nuovo →
   "macro" (buio con la nebulosa) → si tira di nuovo → "lit". Si accende dal pallino "Rivedi" (js/intro-mode.js).
   Misure nel riquadro di disegno 1920x910 (css/shelf.css), multiple di 5: il mobile va da metà lettore a metà lingue
   (225..1695), le fiancate iniziano a 180 (50 px sotto il lettore), la cimasa sale fino a 30 (bordo alto del lettore),
   la base finisce a 780 (50 px sopra i pallini). Il cordino scende dietro le lingue. La nebulosa sta in js/shelf-nebula.js.
   Va caricato prima di js/lang.js, che traduce i testi creati qui. */

(function () {
  var W = 1920, H = 910;
  var COLS = [300, 760, 1220], ROWS = [220, 400, 580], CW = 400, CH = 160;
  var CORD_X = 1795, KNOB_Y = 480;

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
    '<div class="shelf__nebula" aria-hidden="true"></div>' +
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
    var OAK = [96, 54, 28], DEEP = [50, 29, 16], TRIM = [126, 75, 39];
    var LIGHT = "rgba(255,200,140,.4)", SHADE = "rgba(0,0,0,.6)";

    // intaglio: lo stesso tratto ripetuto tre volte (ombra sotto, filo di luce sopra, legno)
    function carve(path, width, color) {
      [[2, SHADE], [-1, LIGHT], [0, color || shade(TRIM, 1.05)]].forEach(function (p) {
        g.save();
        g.translate(0, p[0]);
        g.strokeStyle = p[1];
        g.lineWidth = width;
        g.lineCap = g.lineJoin = "round";
        g.beginPath();
        path();
        g.stroke();
        g.restore();
      });
    }
    // disegna due volte, a specchio rispetto a cx
    function mirror(cx, draw) {
      [1, -1].forEach(function (s) {
        g.save();
        g.translate(cx, 0);
        g.scale(s, 1);
        draw();
        g.restore();
      });
    }
    // ricciolo: spirale che parte verso l'esterno (dir: 1 in senso orario, -1 antiorario)
    function curl(x, y, r, start, dir) {
      for (var i = 0; i <= 40; i++) {
        var a = start + dir * i / 40 * Math.PI * 2.6, rr = r * (1 - i / 52);
        if (i) g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        else g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
    }
    // conchiglia a ventaglio
    function shell(x, y, r) {
      mirror(x, function () {
        [0, 0.36, 0.72, 1.1].forEach(function (a, i) {
          carve(function () {
            g.moveTo(0, y);
            g.quadraticCurveTo(Math.sin(a) * r * 0.4, y - r * 0.7, Math.sin(a) * r, y - Math.cos(a) * r * (1 - i * 0.05));
          }, i ? 5 : 6);
        });
        carve(function () { curl(14, y + 3, 9, Math.PI, 1); }, 3);
      });
    }
    // fregio piccolo sotto ogni arco: due foglie arricciate e un bottone
    function sprig(x, y) {
      mirror(x, function () {
        carve(function () {
          g.moveTo(3, y);
          g.bezierCurveTo(14, y - 9, 28, y - 7, 36, y + 1);
          g.bezierCurveTo(30, y + 6, 24, y + 2, 28, y - 1);
          g.moveTo(30, y - 3);
          g.quadraticCurveTo(46, y - 4, 58, y + 3);
        }, 3);
        carve(function () { g.moveTo(3, y + 2); g.quadraticCurveTo(10, y + 9, 18, y + 4); }, 2.5);
      });
      g.fillStyle = shade(TRIM, 1.3);
      g.beginPath();
      g.arc(x, y, 4, 0, 7);
      g.fill();
    }
    function rosette(x, y, r) {
      for (var i = 0; i < 6; i++) {
        var a = i / 6 * Math.PI * 2;
        carve(function () { g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a - 0.5) * r, y + Math.sin(a - 0.5) * r, x + Math.cos(a) * r, y + Math.sin(a) * r); }, 3);
      }
    }
    // profilo della cimasa: piatta ai lati (50 px sotto il lettore), sale a onda fino all'altezza del suo bordo alto
    function crest(dy) {
      g.moveTo(450, 185 + dy);
      g.bezierCurveTo(525, 185 + dy, 540, 95 + dy, 665, 82 + dy);
      g.bezierCurveTo(785, 70 + dy, 850, 50 + dy, 960, 50 + dy);
      g.bezierCurveTo(1070, 50 + dy, 1135, 70 + dy, 1255, 82 + dy);
      g.bezierCurveTo(1380, 95 + dy, 1395, 185 + dy, 1470, 185 + dy);
    }

    // ombra del mobile sul muro
    g.shadowColor = "rgba(0,0,0,.9)";
    g.shadowBlur = 40;
    g.fillStyle = "#1a0f08";
    g.fillRect(240, 200, 1440, 565);
    g.shadowBlur = 0;

    // cimasa
    g.save();
    g.beginPath();
    crest(0);
    g.lineTo(1470, 200);
    g.lineTo(450, 200);
    g.closePath();
    g.clip();
    plank(450, 45, 1020, 155, OAK, true);
    g.restore();
    carve(function () { crest(0); }, 9);
    carve(function () { crest(14); }, 3);

    // cornici: cappello sulle fiancate (parte più alta ai lati) e fascia sotto la cimasa
    plank(225, 180, 230, 10, TRIM);
    plank(1465, 180, 230, 10, TRIM);
    plank(235, 190, 1450, 10, OAK);
    plank(240, 200, 1440, 20, OAK);

    // targa incavata con la cornice a riccioli: sopra il titolo, sotto lo spazio per la seconda scritta
    function cartouche() {
      g.moveTo(655, 90);
      g.lineTo(1265, 90);
      g.quadraticCurveTo(1270, 115, 1300, 120);
      g.lineTo(1300, 165);
      g.quadraticCurveTo(1270, 170, 1265, 195);
      g.lineTo(655, 195);
      g.quadraticCurveTo(650, 170, 620, 165);
      g.lineTo(620, 120);
      g.quadraticCurveTo(650, 115, 655, 90);
    }
    g.save();
    g.beginPath();
    cartouche();
    g.clip();
    plank(620, 90, 680, 105, DEEP, true);
    var inset = g.createLinearGradient(0, 90, 0, 195);
    inset.addColorStop(0, "rgba(0,0,0,.7)");
    inset.addColorStop(0.3, "rgba(0,0,0,0)");
    g.fillStyle = inset;
    g.fillRect(620, 90, 680, 105);
    g.restore();
    carve(cartouche, 6);
    mirror(960, function () {
      carve(function () {
        curl(-365, 112, 15, 0, -1);
        g.moveTo(-350, 112);
        g.bezierCurveTo(-348, 140, -385, 135, -390, 165);
        g.bezierCurveTo(-392, 185, -370, 185, -368, 172);
        g.moveTo(-385, 170);
        g.bezierCurveTo(-410, 195, -440, 160, -470, 185);
        g.moveTo(-375, 100);
        g.bezierCurveTo(-400, 100, -405, 125, -430, 125);
        curl(-430, 138, 13, -Math.PI / 2, -1);
      }, 4);
    });
    shell(960, 80, 50);

    // scritta incisa: ombra in alto, filo di luce in basso, fondo dorato
    g.font = '700 45px "Cormorant Garamond", Georgia, serif';
    g.textAlign = "center";
    g.textBaseline = "middle";
    var title = "THE FORGOTTEN SHELF", tx = 960, ty = 122;
    if ("letterSpacing" in g) { g.letterSpacing = "5px"; tx += 2; }
    g.fillStyle = "rgba(0,0,0,.95)";
    g.fillText(title, tx, ty - 2);
    g.fillStyle = "rgba(255,215,160,.35)";
    g.fillText(title, tx, ty + 2);
    var gold = g.createLinearGradient(0, ty - 20, 0, ty + 20);
    gold.addColorStop(0, "#80602f");
    gold.addColorStop(1, "#e0b96e");
    g.fillStyle = gold;
    g.fillText(title, tx, ty);
    if ("letterSpacing" in g) g.letterSpacing = "0px";

    // vani: schienale ad assi verticali, ombre, piano d'appoggio e arco intagliato in alto
    ROWS.forEach(function (y) {
      COLS.forEach(function (x) {
        for (var i = 0; i < CW; i += 80) plank(x + i, y, 80, CH, DEEP);
        var top = g.createLinearGradient(0, y, 0, y + 80);
        top.addColorStop(0, "rgba(0,0,0,.75)");
        top.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = top;
        g.fillRect(x, y, CW, 80);
        [[x, x + 40], [x + CW, x + CW - 40]].forEach(function (s) {
          var side = g.createLinearGradient(s[0], 0, s[1], 0);
          side.addColorStop(0, "rgba(0,0,0,.65)");
          side.addColorStop(1, "rgba(0,0,0,0)");
          g.fillStyle = side;
          g.fillRect(Math.min(s[0], s[1]), y, 40, CH);
        });
        plank(x, y + CH - 10, CW, 10, OAK);

        function arch() {
          g.moveTo(x, y + 45);
          g.bezierCurveTo(x + 5, y + 18, x + 40, y + 10, x + 80, y + 15);
          g.bezierCurveTo(x + 130, y + 22, x + CW / 2 - 60, y + 8, x + CW / 2, y + 30);
          g.bezierCurveTo(x + CW / 2 + 60, y + 8, x + CW - 130, y + 22, x + CW - 80, y + 15);
          g.bezierCurveTo(x + CW - 40, y + 10, x + CW - 5, y + 18, x + CW, y + 45);
        }
        g.save();
        g.beginPath();
        arch();
        g.lineTo(x + CW, y);
        g.lineTo(x, y);
        g.closePath();
        g.clip();
        plank(x, y, CW, 50, OAK, true);
        g.restore();
        carve(arch, 4);
        sprig(x + CW / 2, y + 14);
      });
    });

    // ripiani
    [380, 560].forEach(function (y) {
      COLS.forEach(function (x) {
        plank(x, y, CW, 10, TRIM);
        plank(x, y + 10, CW, 10, OAK);
      });
    });

    // lesene scanalate con capitello a foglia e rosette
    [240, 700, 1160, 1620].forEach(function (x) {
      var cx = x + 30;
      plank(x, 220, 60, 520, OAK);
      [-12, 0, 12].forEach(function (d) {
        g.fillStyle = SHADE;
        g.fillRect(cx + d - 3, 310, 4, 390);
        g.fillStyle = LIGHT;
        g.fillRect(cx + d + 1, 310, 2, 390);
      });
      plank(x - 5, 215, 70, 10, TRIM);
      mirror(cx, function () {
        carve(function () {
          g.moveTo(2, 278);
          g.bezierCurveTo(4, 250, 8, 232, 24, 230);
          g.bezierCurveTo(32, 232, 30, 244, 21, 242);
          g.moveTo(5, 278);
          g.bezierCurveTo(10, 260, 20, 248, 26, 256);
          g.moveTo(3, 278);
          g.quadraticCurveTo(20, 266, 20, 276);
        }, 4);
      });
      plank(x + 5, 280, 50, 10, TRIM);
      rosette(cx, 300, 9);
      rosette(cx, 718, 11);
    });

    // base sagomata con i piedini
    plank(230, 740, 1460, 10, TRIM);
    g.save();
    g.beginPath();
    g.moveTo(225, 750);
    g.lineTo(1695, 750);
    g.lineTo(1695, 780);
    [[1620, 1695], [1160, 1220], [700, 760], [225, 300]].forEach(function (f) {
      g.lineTo(f[1], 780);
      g.lineTo(f[0], 780);
      if (f[0] > 225) {
        g.bezierCurveTo(f[0] - 10, 765, f[0] - 30, 765, f[0] - 45, 765);
        var next = f[0] === 1620 ? 1220 : f[0] === 1160 ? 760 : 300;
        g.lineTo(next + 45, 765);
        g.bezierCurveTo(next + 30, 765, next + 10, 765, next, 780);
      }
    });
    g.closePath();
    g.clip();
    plank(225, 750, 1470, 30, OAK, true);
    g.restore();
    g.fillStyle = LIGHT;
    g.fillRect(225, 750, 1470, 2);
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
    var d = (e.clientY - startY) * W / window.TFS_DEVICE.box().w;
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
    var bx = window.TFS_DEVICE.box().w / 2, by = parseFloat(window.getComputedStyle(torch).top) + torch.offsetHeight;
    if (box.width) torch.style.setProperty("--turn", Math.atan2(at.x - bx, Math.max(1, by - at.y)) + "rad");
    torchRaf = state === "torch" ? window.requestAnimationFrame(follow) : 0;
  }
  document.addEventListener("pointermove", function (e) {
    if (state !== "torch") return;
    aim.x = e.clientX - window.TFS_DEVICE.box().x;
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
    var w = window.TFS_DEVICE.box().w, h = Math.round(w * H / W);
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
      document.body.classList.add("has-shelf");
      paintWood();
      if (document.fonts) document.fonts.load('700 45px "Cormorant Garamond"').then(function () { drawn = 0; paintWood(); });
      drawCord();
      aim.x = at.x = window.TFS_DEVICE.box().w / 2;
      aim.y = at.y = window.innerHeight * 0.55;
      document.body.classList.remove("is-entered");
      go("torch");
      if (!torchRaf) follow();
    },
    stop: function () {
      if (state === "off") return;
      state = "off";
      root.hidden = true;
      document.body.classList.remove("has-shelf");
      open = hover = false;
      paintMacro();
      if (nebula) nebula.stop();
      document.body.classList.remove("is-void");
    }
  };
})();
