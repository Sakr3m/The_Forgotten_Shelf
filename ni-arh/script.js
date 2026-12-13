/* Logica solo della pagina "Ni'Arh" (quella comune a tutte le pagine interne sta in js/page.js).
   I dati (testi, nemici, missioni) andranno in file .json dentro questa cartella, non qui dentro.

   1) Terremoto: ogni tanto la terra dietro al titolo trema e si aprono dei solchi (canvas #soil)
   2) Schermata del titolo: il click fa salire il titolo, svanire l'hint e comparire menu, lettore, pallini e barra
   3) Menu da videogioco: frecce su/giù per scegliere, Invio per confermare */

(function () {
  var cfg = window.TFS_CONFIG;
  var page = document.getElementById("page");
  var title = document.getElementById("page-title");
  var menu = document.getElementById("ng-menu");
  var canvas = document.getElementById("soil");

  // Da mobile js/page.js ha già nascosto la pagina e mostrato l'errore
  if (window.TFS_DEVICE.isMobile) return;

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var fadeMs = reduceMotion ? 0 : cfg.transition.fadeMs;
  document.documentElement.style.setProperty("--fade-ms", fadeMs + "ms");

  /* ---------- 1) Terremoto: solchi nella terra dietro al titolo ---------- */

  var QUAKE = {
    firstMs: 2000,      // prima scossa, dopo l'apertura della pagina
    minGapMs: 6000,     // poi una scossa ogni 6-9 secondi (a caso)
    maxGapMs: 9000,
    shakeMs: 2000,      // durata del tremore dell'alone
    growMs: 700,        // tempo in cui i solchi si aprono
    lifeMs: 4000        // vita totale di un solco (gli ultimi 1,2 secondi svanisce)
  };

  function startQuake() {
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var content = document.getElementById("ng-content");
    var w = 0, h = 0, scale = 1;
    var sets = [];                      // un insieme di solchi per ogni scossa
    var shakeStart = -1;                // istante d'inizio del tremore (-1 = fermo)
    var nextQuake = performance.now() + QUAKE.firstMs;

    function resize() {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      scale = w / 1920; // lunghezze e spessori seguono la larghezza dello schermo
    }
    resize();
    window.addEventListener("resize", resize);

    // Un solco è una spezzata irregolare che si assottiglia verso la punta, con qualche diramazione.
    // Ogni segmento ha un istante (ts..te) in cui si apre: 0 = origine, 1 = punta del solco principale.
    function crack(ox, oy, angle, length, width, t0, t1, depth, out) {
      var step = 22 * scale;
      var n = Math.max(4, Math.round(length / step));
      var x = ox, y = oy, a = angle;
      for (var i = 0; i < n; i++) {
        a += (Math.random() - 0.5) * 0.55;
        var len = step * (0.7 + Math.random() * 0.6);
        var nx = x + Math.cos(a) * len;
        var ny = y + Math.sin(a) * len;
        var ts = t0 + (t1 - t0) * (i / n);
        var te = t0 + (t1 - t0) * ((i + 1) / n);
        out.push({ x1: x, y1: y, x2: nx, y2: ny, w: width * (1 - 0.9 * (i / n)), ts: ts, te: te });
        if (depth < 1 && i > 2 && i < n - 3 && Math.random() < 0.09) {
          var side = Math.random() < 0.5 ? -1 : 1;
          crack(nx, ny, a + side * (0.6 + Math.random() * 0.6), length * (0.2 + Math.random() * 0.15),
                width * 0.55, te, te + (t1 - t0) * 0.5, depth + 1, out);
        }
        x = nx; y = ny;
      }
    }

    // I solchi nascono attorno alla base delle lettere e passano dietro al titolo
    function newQuakeSet(now) {
      var r = title.getBoundingClientRect();
      var angles = [
        -0.2 + Math.random() * 0.4,                 // verso destra
        Math.PI - 0.2 + Math.random() * 0.4,        // verso sinistra
        0.6 + Math.random() * 0.4,                  // in basso a destra
        Math.PI - 0.6 - Math.random() * 0.4         // in basso a sinistra
      ];
      var segs = [];
      for (var k = 0; k < angles.length; k++) {
        var ox = r.left + r.width * (0.25 + Math.random() * 0.5);
        var oy = r.top + r.height * (0.55 + Math.random() * 0.4);
        var main = k < 2; // i due solchi orizzontali sono i più lunghi, i due in diagonale più corti
        crack(ox, oy, angles[k], (main ? 300 + Math.random() * 120 : 170 + Math.random() * 90) * scale,
              (main ? 13 + Math.random() * 3 : 10 + Math.random() * 2) * scale, 0, 1, 0, segs);
      }
      sets.push({ born: now, segs: segs });
    }

    function drawSet(set, now, pass) {
      var age = now - set.born;
      var u = Math.min(age / QUAKE.growMs, 1);
      var p = 1.3 * (1 - (1 - u) * (1 - u)); // si apre in fretta e rallenta
      var fade = Math.min((QUAKE.lifeMs - age) / 1200, 1);
      if (fade <= 0) return;
      ctx.lineCap = "round";
      for (var i = 0; i < set.segs.length; i++) {
        var sg = set.segs[i];
        var f = Math.max(0, Math.min((p - sg.ts) / (sg.te - sg.ts), 1));
        if (f <= 0) continue;
        ctx.beginPath();
        ctx.moveTo(sg.x1, sg.y1);
        ctx.lineTo(sg.x1 + (sg.x2 - sg.x1) * f, sg.y1 + (sg.y2 - sg.y1) * f);
        if (pass === 0) {
          // bordo chiaro: la terra sollevata attorno alla spaccatura
          ctx.strokeStyle = "rgba(150, 105, 62, " + (0.22 * fade).toFixed(3) + ")";
          ctx.lineWidth = sg.w + 4 * scale;
        } else {
          // fondo scuro della spaccatura
          ctx.strokeStyle = "rgba(6, 3, 2, " + (0.96 * fade).toFixed(3) + ")";
          ctx.lineWidth = sg.w;
        }
        ctx.stroke();
      }
    }

    function frame(now) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (shakeStart < 0 && now >= nextQuake) {
        shakeStart = now;
        newQuakeSet(now);
      }
      var intensity = 0;
      if (shakeStart >= 0) {
        var qt = (now - shakeStart) / QUAKE.shakeMs;
        if (qt >= 1) {
          shakeStart = -1;
          nextQuake = now + QUAKE.minGapMs + Math.random() * (QUAKE.maxGapMs - QUAKE.minGapMs);
        } else {
          intensity = Math.min(qt / 0.08, 1) * Math.pow(1 - qt, 1.3); // sale subito, poi si spegne
        }
      }
      // L'alone di terra dietro al titolo trema insieme ai solchi (il titolo resta fermo)
      var qx = intensity * 14 * scale * (Math.sin(now / 17) + 0.6 * Math.sin(now / 11));
      var qy = intensity * 9 * scale * (Math.sin(now / 13) + 0.6 * Math.sin(now / 7));
      content.style.setProperty("--qx", qx.toFixed(2) + "px");
      content.style.setProperty("--qy", qy.toFixed(2) + "px");
      content.style.setProperty("--qglow", (1 + intensity * 0.8).toFixed(2)); // l'alone si accende un po'

      sets = sets.filter(function (set) { return now - set.born < QUAKE.lifeMs; });
      for (var pass = 0; pass < 2; pass++) {
        for (var k = 0; k < sets.length; k++) drawSet(sets[k], now, pass);
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if (!reduceMotion && canvas) startQuake();

  /* ---------- 2) Schermata del titolo ---------- */

  var entered = false;

  function enter(viaKeyboard) {
    if (entered) return;
    entered = true;
    page.classList.add("is-entered"); // il titolo sale e l'hint svanisce (css, durata --fade-ms)

    window.setTimeout(function () {
      menu.hidden = false;
      void menu.offsetWidth; // forza il reflow così il fade-in parte davvero
      menu.classList.add("is-visible");
      document.body.classList.add("is-entered"); // con il menu compaiono anche lettore, pallini, barra e scritta

      // Chi è entrato da tastiera trova già la prima voce selezionata
      var first = menu.querySelector(".ng__item");
      if (viaKeyboard && first) first.focus({ preventScroll: true });
    }, fadeMs);
  }

  // Selettore lingua, lettore, pallini e barra stanno fuori da #page, quindi i loro click non entrano qui
  page.addEventListener("click", function () { enter(false); });

  var KEEP_OWN_KEYS = ".lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]";

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.closest && e.target.closest(KEEP_OWN_KEYS)) return;
    e.preventDefault();
    enter(true);
  });

  /* ---------- 3) Menu da videogioco ---------- */

  var items = Array.prototype.slice.call(menu.querySelectorAll(".ng__item"));

  // Dopo il click col mouse nessuna voce è selezionata: la prima freccia ne sceglie una (giù = prima, su = ultima)
  document.addEventListener("keydown", function (e) {
    if (!entered || menu.hidden || items.indexOf(document.activeElement) >= 0) return;
    if (document.activeElement && document.activeElement !== document.body) return;
    if (e.key === "ArrowDown") { e.preventDefault(); items[0].focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); items[items.length - 1].focus(); }
  });

  menu.addEventListener("keydown", function (e) {
    var i = items.indexOf(document.activeElement);
    if (i < 0) return;
    var next = null;
    if (e.key === "ArrowDown") next = items[(i + 1) % items.length];
    else if (e.key === "ArrowUp") next = items[(i - 1 + items.length) % items.length];
    else if (e.key === "Home") next = items[0];
    else if (e.key === "End") next = items[items.length - 1];
    if (next) {
      e.preventDefault();
      next.focus();
    }
  });

  // Le voci (data-action: new, load, options) non fanno ancora nulla: il gioco non c'è.
  // Quando ci sarà, qui si collegano le azioni.
})();
