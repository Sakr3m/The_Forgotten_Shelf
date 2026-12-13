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

  /* ---------- 1) Terremoto: fenditure nella terra dietro al titolo ----------
     Ciclo di 7 secondi: 5 secondi di scossa in cui le fenditure si aprono (partono dal centro del titolo),
     poi 2 secondi di pausa in cui le fratture svaniscono; subito dopo parte la scossa successiva, con fenditure nuove. */

  var QUAKE = {
    firstMs: 2000,     // prima scossa, dopo l'apertura della pagina
    growMs: 5000,      // le fenditure si aprono in 5 secondi (e per 5 secondi trema l'alone)
    cycleMs: 7000,     // da una scossa alla successiva: 5 secondi di scossa + 2 di pausa
    fadeMs: 2000       // nella pausa le fratture svaniscono
  };

  function startQuake() {
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var content = document.getElementById("ng-content");
    var w = 0, h = 0, scale = 1;
    var sets = [];                      // un insieme di fenditure per ogni scossa
    var shakeStart = -1;                // istante d'inizio della scossa in corso (-1 = nessuna)
    var nextQuake = performance.now() + QUAKE.firstMs;
    var K = 1.34;                       // misure pensate per un titolo da 112 px, qui è da 150 px

    function resize() {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      scale = w / 1920; // lunghezze e spessori seguono la larghezza dello schermo
    }
    resize();
    window.addEventListener("resize", resize);

    function rnd(a, b) { return a + Math.random() * (b - a); }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

    // Spezzata irregolare tra due punti (spostamento del punto medio, ripetuto)
    function midDisp(p0, p1, rough, depth) {
      var pts = [p0, p1];
      for (var d = 0; d < depth; d++) {
        var out = [pts[0]];
        for (var i = 0; i < pts.length - 1; i++) {
          var a = pts[i], b = pts[i + 1];
          var dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
          var off = (Math.random() - 0.5) * 2 * len * rough;
          out.push({ x: (a.x + b.x) / 2 - dy / len * off, y: (a.y + b.y) / 2 + dx / len * off });
          out.push(b);
        }
        pts = out;
      }
      return pts;
    }

    // Larga al centro e aguzza alle due estremità (forma "a fuso")
    function profile(t) { return Math.pow(Math.sin(Math.PI * clamp(t * 0.92 + 0.04, 0, 1)), 0.75); }

    // Una fenditura: linea centrale, larghezza lungo il percorso e diramazioni.
    // t0..t1 = quando si apre (0 = origine, 1 = punta del solco principale)
    function makeFissure(ox, oy, ang, len, maxW, t0, t1, depth) {
      var pts = midDisp({ x: ox, y: oy }, { x: ox + Math.cos(ang) * len, y: oy + Math.sin(ang) * len }, 0.14, 5);
      var n = pts.length, ws = [], jl = [], jr = [];
      for (var i = 0; i < n; i++) {
        ws.push(maxW * profile(i / (n - 1)));
        jl.push(0.7 + Math.random() * 0.6); // bordi irregolari, fissati una volta
        jr.push(0.7 + Math.random() * 0.6);
      }
      var f = { pts: pts, ws: ws, jl: jl, jr: jr, t0: t0, t1: t1, kids: [] };
      if (depth < 1) {
        var nb = Math.random() < 0.7 ? 2 : 1;
        for (var b = 0; b < nb; b++) {
          var j = Math.floor(n * (0.25 + Math.random() * 0.45));
          var pa = pts[Math.max(j - 1, 0)], pb = pts[Math.min(j + 1, n - 1)];
          var a = Math.atan2(pb.y - pa.y, pb.x - pa.x) + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.6);
          var tj = t0 + (t1 - t0) * (j / (n - 1));
          f.kids.push(makeFissure(pts[j].x, pts[j].y, a, len * rnd(0.28, 0.45), maxW * 0.55, tj, Math.min(tj + (t1 - t0) * 0.45, t1), depth + 1));
        }
      }
      return f;
    }

    // Bordo sinistro e destro della parte già aperta (p = avanzamento, open = apertura 0..1)
    function edges(f, p, open) {
      var q = clamp((p - f.t0) / (f.t1 - f.t0), 0, 1);
      if (q <= 0) return null;
      var n = f.pts.length, k = q * (n - 1), i1 = Math.floor(k), fr = k - i1;
      var C = [], Wd = [];
      for (var i = 0; i <= i1; i++) { C.push(f.pts[i]); Wd.push(f.ws[i]); }
      if (i1 < n - 1 && fr > 0) {
        var a = f.pts[i1], b = f.pts[i1 + 1];
        C.push({ x: a.x + (b.x - a.x) * fr, y: a.y + (b.y - a.y) * fr });
        Wd.push(f.ws[i1] + (f.ws[i1 + 1] - f.ws[i1]) * fr);
      }
      if (C.length < 2) return null;
      var L = [], R = [], ow = 0.3 + 0.7 * open, m = C.length;
      for (var s2 = 0; s2 < m; s2++) {
        var pr = C[Math.max(s2 - 1, 0)], nx = C[Math.min(s2 + 1, m - 1)];
        var dx = nx.x - pr.x, dy = nx.y - pr.y, ln = Math.hypot(dx, dy) || 1;
        var tip = q < 1 ? Math.min(1, (m - 1 - s2) / 4) : 1; // la punta che avanza è sempre aguzza
        var hw = Wd[s2] * ow * 0.5 * tip, ji = Math.min(s2, n - 1);
        L.push({ x: C[s2].x - dy / ln * hw * f.jl[ji], y: C[s2].y + dx / ln * hw * f.jl[ji] });
        R.push({ x: C[s2].x + dy / ln * hw * f.jr[ji], y: C[s2].y - dx / ln * hw * f.jr[ji] });
      }
      return { L: L, R: R };
    }

    function polyline(pts) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    }

    // Una fenditura piena: ombra morbida, fondo scuro, labbro chiaro a sinistra e scuro a destra (rilievo)
    function drawFissure(f, p, open, alpha) {
      var e = edges(f, p, open);
      if (e) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.lineJoin = "round";
        ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
        ctx.shadowBlur = 14 * scale * dpr;
        ctx.beginPath();
        ctx.moveTo(e.L[0].x, e.L[0].y);
        for (var i = 1; i < e.L.length; i++) ctx.lineTo(e.L[i].x, e.L[i].y);
        for (var j = e.R.length - 1; j >= 0; j--) ctx.lineTo(e.R[j].x, e.R[j].y);
        ctx.closePath();
        ctx.fillStyle = "#050201";
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.shadowColor = "transparent";
        ctx.lineWidth = 1.6 * scale;
        ctx.strokeStyle = "rgba(205, 155, 100, 0.55)";
        polyline(e.L); ctx.stroke();
        ctx.strokeStyle = "rgba(0, 0, 0, 0.75)";
        polyline(e.R); ctx.stroke();
        ctx.restore();
      }
      for (var k = 0; k < f.kids.length; k++) drawFissure(f.kids[k], p, open, alpha);
    }

    // Quattro fenditure che partono dal centro del titolo: due orizzontali (più lunghe) e due in diagonale
    function newQuakeSet(now) {
      var r = title.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height * 0.47; // 0,47: il centro delle lettere (la casella ha più aria sotto)
      var angs = [rnd(-0.12, 0.12), Math.PI + rnd(-0.12, 0.12), rnd(0.55, 0.95), Math.PI - rnd(0.55, 0.95)];
      var fiss = [];
      for (var k = 0; k < 4; k++) {
        var main = k < 2, u = K * scale;
        fiss.push(makeFissure(
          cx + rnd(-8, 8) * u, cy + rnd(-8, 8) * u, angs[k],
          (main ? rnd(300, 400) : rnd(170, 230)) * u,
          (main ? rnd(15, 19) : rnd(11, 14)) * u, 0, 1, 0));
      }
      sets.push({ born: now, fiss: fiss });
    }

    function frame(now) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (shakeStart < 0 && now >= nextQuake) {
        shakeStart = now;
        nextQuake = now + QUAKE.cycleMs; // la scossa dopo parte 5 secondi dopo l'inizio di questa
        newQuakeSet(now);
      }
      var intensity = 0;
      if (shakeStart >= 0) {
        var qt = (now - shakeStart) / QUAKE.growMs;
        if (qt >= 1) shakeStart = -1;
        else intensity = Math.min(qt / 0.08, 1) * Math.pow(1 - qt, 1.3); // sale subito, poi si spegne
      }
      // L'alone di terra dietro al titolo trema insieme alle fenditure (il titolo resta fermo)
      var qx = intensity * 14 * scale * (Math.sin(now / 17) + 0.6 * Math.sin(now / 11));
      var qy = intensity * 9 * scale * (Math.sin(now / 13) + 0.6 * Math.sin(now / 7));
      content.style.setProperty("--qx", qx.toFixed(2) + "px");
      content.style.setProperty("--qy", qy.toFixed(2) + "px");
      content.style.setProperty("--qglow", (1 + intensity * 0.8).toFixed(2)); // l'alone si accende un po'

      sets = sets.filter(function (set) { return now - set.born < QUAKE.cycleMs; });
      sets.forEach(function (set) {
        var age = now - set.born;
        var u = clamp(age / QUAKE.growMs, 0, 1);
        var p = 1 - Math.pow(1 - u, 1.3);                            // avanzano quasi a velocità costante e arrivano in fondo allo scadere dei 5 secondi
        var open = clamp(age / (QUAKE.growMs * 0.9), 0, 1);          // la spaccatura si allarga mentre si allunga
        var alpha = clamp((QUAKE.cycleMs - age) / QUAKE.fadeMs, 0, 1); // dal 5° al 7° secondo svanisce
        for (var i = 0; i < set.fiss.length; i++) drawFissure(set.fiss[i], p, open, alpha);
      });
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
