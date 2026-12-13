/* Logica solo della pagina "Ni'Arh" (quella comune a tutte le pagine interne sta in js/page.js).
   I dati (testi, nemici, missioni) andranno in file .json dentro questa cartella, non qui dentro.

   1) Granelli di terra attorno al titolo (canvas #soil), con scosse di terremoto ogni tanto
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

  /* ---------- 1) Granelli di terra ---------- */

  var SOIL = {
    maxParticles: 40, // sale fino a 150 durante le scosse
    colors: ["201, 165, 116", "154, 114, 72", "122, 86, 54", "92, 61, 37", "70, 47, 28"],
    // Terremoto: una scossa di 2 secondi, la prima dopo 2 secondi, poi una ogni 6-9 secondi
    quake: { firstMs: 2000, minGapMs: 6000, maxGapMs: 9000, durationMs: 2000, burst: 70 }
  };

  function startSoil() {
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0, h = 0, scale = 1;
    var grains = [];
    var last = performance.now();
    var content = document.getElementById("ng-content");
    var quakeStart = -1;           // istante d'inizio della scossa in corso (-1 = nessuna)
    var nextQuake = last + SOIL.quake.firstMs;

    function resize() {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      scale = w / 1920; // le dimensioni dei granelli seguono la larghezza dello schermo
    }
    resize();
    window.addEventListener("resize", resize);

    // Un granello nasce dentro un'area un po' più larga del titolo (che dopo il click sale: si legge ogni volta)
    function spawn(burst) {
      var r = title.getBoundingClientRect();
      var padX = r.width * 0.08;
      var big = Math.random() < 0.12;
      var size = (big ? 3 + Math.random() * 2.5 : 1 + Math.random() * 1.8) * scale;
      var points = [];
      var n = 5 + Math.floor(Math.random() * 3);
      for (var i = 0; i < n; i++) {
        var a = (i / n) * Math.PI * 2;
        var rr = size * (0.6 + Math.random() * 0.6); // forma irregolare, come una zolletta
        points.push([Math.cos(a) * rr, Math.sin(a) * rr]);
      }
      return {
        x: r.left - padX + Math.random() * (r.width + padX * 2),
        // i granelli della scossa saltano dalla parte bassa delle lettere (dove "poggia" la terra)
        y: burst ? r.top + r.height * (0.6 + Math.random() * 0.4) : r.top + r.height * (0.15 + Math.random() * 0.85),
        vx: (Math.random() - 0.5) * (burst ? 90 : 8) * scale,
        vy: burst ? -(100 + Math.random() * 140) * scale : (-4 + Math.random() * 6) * scale, // px al secondo
        gk: burst ? 8 : 1, // moltiplicatore di gravità: i granelli saltati ricadono in fretta
        spin: (Math.random() - 0.5) * 1.6,
        rot: Math.random() * Math.PI * 2,
        points: points,
        color: SOIL.colors[Math.floor(Math.random() * SOIL.colors.length)],
        life: 0,
        ttl: burst ? 1.8 + Math.random() * 1.4 : 4 + Math.random() * 5
      };
    }

    function frame(now) {
      var dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Scossa: parte a intervalli casuali, ha un'intensità che sale subito e poi si spegne
      var intensity = 0;
      if (quakeStart < 0 && now >= nextQuake) {
        quakeStart = now;
        for (var j = 0; j < grains.length; j++) { // i granelli già in giro saltano
          grains[j].vy -= (30 + Math.random() * 50) * scale;
          grains[j].vx += (Math.random() - 0.5) * 40 * scale;
        }
        for (var b = 0; b < SOIL.quake.burst; b++) grains.push(spawn(true));
      }
      if (quakeStart >= 0) {
        var qt = (now - quakeStart) / SOIL.quake.durationMs;
        if (qt >= 1) {
          quakeStart = -1;
          nextQuake = now + SOIL.quake.minGapMs + Math.random() * (SOIL.quake.maxGapMs - SOIL.quake.minGapMs);
        } else {
          intensity = Math.min(qt / 0.08, 1) * Math.pow(1 - qt, 1.3);
          if (Math.random() < 0.4 * intensity) grains.push(spawn(true)); // continua a staccarsi terra mentre trema
        }
      }
      // L'alone di terra dietro al titolo trema insieme (solo lui: il titolo resta fermo)
      var qx = intensity * 14 * scale * (Math.sin(now / 17) + 0.6 * Math.sin(now / 11));
      var qy = intensity * 9 * scale * (Math.sin(now / 13) + 0.6 * Math.sin(now / 7));
      content.style.setProperty("--qx", qx.toFixed(2) + "px");
      content.style.setProperty("--qy", qy.toFixed(2) + "px");
      content.style.setProperty("--qglow", (1 + intensity * 0.8).toFixed(2)); // l'alone si accende un po' nella scossa

      if (grains.length < SOIL.maxParticles && Math.random() < 0.25) grains.push(spawn(false));
      if (grains.length > 150) grains.splice(0, grains.length - 150);

      for (var i = grains.length - 1; i >= 0; i--) {
        var g = grains[i];
        g.life += dt;
        if (g.life >= g.ttl) { grains.splice(i, 1); continue; }
        g.vy += 14 * g.gk * scale * dt; // gravità leggera
        // durante la scossa ogni granello vibra
        g.x += g.vx * dt + (Math.random() - 0.5) * 9 * intensity * scale;
        g.y += g.vy * dt + (Math.random() - 0.5) * 7 * intensity * scale;
        g.rot += g.spin * dt;
        var t = g.life / g.ttl;
        var alpha = Math.min(t / 0.15, (1 - t) / 0.35, 1) * 0.9; // sale e sparisce piano

        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.rotate(g.rot);
        ctx.fillStyle = "rgba(" + g.color + ", " + alpha.toFixed(3) + ")";
        ctx.beginPath();
        ctx.moveTo(g.points[0][0], g.points[0][1]);
        for (var k = 1; k < g.points.length; k++) ctx.lineTo(g.points[k][0], g.points[k][1]);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if (!reduceMotion && canvas) startSoil();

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
