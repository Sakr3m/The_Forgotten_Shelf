/* Logica solo della pagina "Storie nascoste" (controllo dispositivo e titolo della scheda sono in ../js/page.js).
   Benvenuto con il titolo e "Clicca per entrare"; la lente rotonda gira da sola sulla pagina fin da subito (anche prima del click): le frasi
   (teorie sul sito stesso, testi in js/i18n/, chiavi sn.p1...) sono invisibili e si leggono solo dentro la lente.
   Quando la lente passa su una frase la segue tutta, da sinistra a destra, poi riprende a girare; la frase appena letta, quando la lente
   si è allontanata, viene sostituita da un'altra in un altro punto. */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var cfg = window.TFS_CONFIG;
  var page = document.getElementById("page");
  var field = document.getElementById("sn-field");
  var welcome = document.getElementById("sn-welcome");
  var hint = null; // misurata una volta (build): misurarla a ogni fotogramma costringeva il browser a ricalcolare la pagina
  function hintRect() { return hint || (hint = measureHint()); }
  function measureHint() { // dove sta davvero la scritta "Clicca per entrare"
    var r = document.createRange();
    r.selectNodeContents(welcome.querySelector(".home__hint"));
    var at = r.getBoundingClientRect(), x = window.TFS_DEVICE.box().x; // nelle misure del sito
    return { left: at.left - x, right: at.right - x, top: at.top, bottom: at.bottom, width: at.width, height: at.height };
  }
  var title = document.getElementById("page-title");

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.style.setProperty("--fade-ms", (reduceMotion ? 0 : cfg.transition.fadeMs) + "ms");

  var PHRASES = 12;        // quante frasi ci sono in i18n (sn.p1 ... sn.p12)
  var SHOWN = 6;           // quante ne esistono insieme sulla pagina
  var LENS = 100 / 1920;   // diametro della lente (frazione della larghezza)
  var ZOOM = 1.5;          // ingrandimento
  var WANDER = 170 / 1920; // velocità di giro (larghezze al secondo)
  var READ = 115 / 1920;   // velocità di lettura (prima 135, circa il 15% più lenta)
  var LIFE = [10, 20];      // dopo quanti secondi una frase non ancora trovata sparisce e ne nasce un'altra altrove
  var COOL = 0.5;          // dissolvenza della frase appena letta, quando la lente riparte (secondi)
  var OUT = 1;             // dissolvenza della frase che sparisce o nasce (secondi)

  var entered = false;
  var stopped = false;
  var lens, mag, phrases, W, H, cx, cy, vx, vy, target, way, mode, rd, last, raf;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function T(i) { return window.TFS_T ? window.TFS_T("sn.p" + i) : ""; }

  // Rettangoli da tenere liberi: titolo con "Clicca per entrare" e i comandi fissi della pagina (lingua, lettore, pallini, barra, scritta in basso)
  function obstacles() {
    var out = [];
    var t = hintRect();
    out.push({ l: t.left - 0.05 * W, r: t.right + 0.05 * W, t: t.top - 0.04 * W, b: t.bottom + 0.06 * W });
    // i comandi fissi compaiono solo dopo il click, ma i loro posti si tengono liberi da subito: lettore in alto a sinistra, lingua in alto a destra, barra e pallini in basso
    out.push({ l: 0, r: 0.22 * W, t: 0, b: 0.2 * H });
    out.push({ l: 0.8 * W, r: W, t: 0, b: 0.1 * H });
    out.push({ l: 0, r: W, t: 0.84 * H, b: H });
    return out;
  }

  // Zona che il centro della lente non deve toccare: titolo, filetto e "Clicca per entrare", allargati del raggio della lente più un po' d'aria
  function block() {
    var t = hintRect();
    var hb = t;
    var m = LENS * W / 2 + 0.02 * W;
    return { l: t.left - m, r: t.right + m, t: t.top - m, b: Math.max(t.bottom, hb.bottom) + m };
  }

  function hits(ax, ay, bx, by, r) { // il tratto da (ax,ay) a (bx,by) passa dentro il rettangolo?
    for (var i = 0; i <= 40; i++) {
      var x = ax + (bx - ax) * i / 40, y = ay + (by - ay) * i / 40;
      if (x > r.l + 2 && x < r.r - 2 && y > r.t + 2 && y < r.b - 2) return true;
    }
    return false;
  }

  // Strada da (ax,ay) a (bx,by) girando attorno al rettangolo: una tappa, o due se serve
  function route(ax, ay, bx, by, r) {
    if (!hits(ax, ay, bx, by, r)) return [];
    var c = [[r.l, r.t], [r.r, r.t], [r.r, r.b], [r.l, r.b]], best = null, bd = 1e9;
    c.forEach(function (p) {
      if (hits(ax, ay, p[0], p[1], r) || hits(p[0], p[1], bx, by, r)) return;
      var d = Math.hypot(p[0] - ax, p[1] - ay) + Math.hypot(bx - p[0], by - p[1]);
      if (d < bd) { bd = d; best = [p]; }
    });
    for (var i = 0; i < 4 && !best; i++) {
      var p1 = c[i], p2 = c[(i + 1) % 4];
      if (hits(ax, ay, p1[0], p1[1], r) || hits(p2[0], p2[1], bx, by, r)) continue;
      var d2 = Math.hypot(p1[0] - ax, p1[1] - ay) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) + Math.hypot(bx - p2[0], by - p2[1]);
      if (d2 < bd) { bd = d2; best = [p1, p2]; }
    }
    return best || [];
  }

  function newTarget() { // un punto a caso fuori dalla zona vietata, con la strada per arrivarci
    var r = block(), x, y;
    do { x = rnd(0.1 * W, 0.9 * W); y = rnd(0.12 * H, 0.88 * H); } while (x > r.l && x < r.r && y > r.t && y < r.b);
    target = [x, y];
    way = route(cx, cy, x, y, r);
  }

  function over(a, b) { return !(a.r < b.l || a.l > b.r || a.b < b.t || a.t > b.b); }
  function rect(p) { return { l: p.x, r: p.x + p.w, t: p.y, b: p.y + p.h }; }

  function place(p, obs) {
    for (var n = 0; n < 150; n++) {
      p.x = rnd(0.06 * W, W - 0.06 * W - p.w);
      p.y = rnd(0.08 * H, H - 0.08 * H - p.h);
      var r = rect(p);
      if (obs.some(function (o) { return over(r, o); })) continue;
      if (phrases.some(function (q) { return q !== p && q.w && over(r, { l: q.x - 0.03 * W, r: q.x + q.w + 0.03 * W, t: q.y - 0.03 * W, b: q.y + q.h + 0.03 * W }); })) continue;
      if (Math.hypot(p.x + p.w / 2 - cx, p.y + p.h / 2 - cy) < 0.3 * W) continue; // non sotto la lente
      break;
    }
    p.el.style.left = p.x + "px";
    p.el.style.top = p.y + "px";
  }

  function fresh(p) {
    var live = phrases.map(function (q) { return q.i; });
    var i;
    do { i = 1 + Math.floor(Math.random() * PHRASES); } while (live.indexOf(i) >= 0 && live.length < PHRASES);
    p.i = i;
    p.el.textContent = T(i);
    p.w = p.el.offsetWidth;
    p.h = p.el.offsetHeight;
    p.life = rnd(LIFE[0], LIFE[1]);
    p.out = 0;
  }

  function build() {
    cancelAnimationFrame(raf);
    if (stopped) return; // dopo il click la lente non serve più (ridimensionando o cambiando lingua)
    hint = null;
    W = window.TFS_DEVICE.box().w;
    H = window.innerHeight;
    field.textContent = "";
    var D = LENS * W;
    lens = document.createElement("div");
    lens.className = "sn__lens";
    lens.style.width = lens.style.height = D + "px";
    mag = document.createElement("div");
    mag.className = "sn__mag";
    mag.style.width = W + "px";
    mag.style.height = H + "px";
    lens.appendChild(mag);
    field.appendChild(lens);

    var bl = block();
    do { cx = rnd(0.2 * W, 0.8 * W); cy = rnd(0.2 * H, 0.8 * H); } while (cx > bl.l && cx < bl.r && cy > bl.t && cy < bl.b);
    vx = vy = 0;
    newTarget();
    mode = "wander";
    rd = null;

    var obs = obstacles();
    phrases = [];
    for (var n = 0; n < SHOWN; n++) {
      var p = { el: document.createElement("span"), i: 0, w: 0, h: 0, x: 0, y: 0, cool: false };
      mag.appendChild(p.el);
      phrases.push(p);
      fresh(p);
      place(p, obs);
    }
    last = performance.now();
    loop();
  }

  function loop() {
    var now = performance.now();
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    var D = LENS * W;

    // le frasi non ancora trovate possono sparire e ricomparire altrove; quella che la lente sta raggiungendo o leggendo no
    phrases.forEach(function (p) {
      if (rd && rd.p === p) { p.life = Math.max(p.life, LIFE[0]); return; }
      if (p.cool) return;
      if (p.out > 0) {
        p.out -= dt;
        if (p.out <= 0) { fresh(p); place(p, obstacles()); p.el.style.opacity = ""; }
        return;
      }
      p.life -= dt;
      if (p.life <= 0) { p.out = OUT; p.el.style.opacity = "0"; }
    });

    if (mode === "wander") {
      var goal = way.length ? way[0] : target;
      var dx = goal[0] - cx, dy = goal[1] - cy, d = Math.hypot(dx, dy);
      if (d < 0.015 * W) { if (way.length) way.shift(); else newTarget(); }
      var sp = WANDER * W;
      vx += ((dx / (d || 1)) * sp - vx) * dt * 1.6;
      vy += ((dy / (d || 1)) * sp - vy) * dt * 1.6;
      cx += vx * dt;
      cy += vy * dt;
      var obs = null;
      phrases.forEach(function (p) {
        var r = rect(p);
        var mid = [(r.l + r.r) / 2, (r.t + r.b) / 2];
        if (p.cool) { // dopo la lettura: appena la lente riparte la frase svanisce, poi rinasce con un altro testo altrove
          p.coolT -= dt;
          if (p.coolT <= 0) {
            p.cool = false;
            fresh(p);
            place(p, obs || (obs = obstacles()));
            p.el.style.transitionDuration = "";
            p.el.style.opacity = "";
          }
          return;
        }
        if (p.out > 0) return; // una frase che sta sparendo non si legge
        if (mode === "wander" && Math.abs(cy - mid[1]) < 0.045 * W && cx > r.l - 0.02 * W && cx < r.r + 0.02 * W) {
          mode = "go";
          rd = { p: p, r: r, t: 0, from: [cx, cy] };
        }
      });
    }

    if (rd) {
      var r = rd.r, a = [r.l + 0.01 * W, (r.t + r.b) / 2], b = [r.r - 0.01 * W, a[1]];
      rd.t += dt;
      if (mode === "go") { // si porta all'inizio della frase
        var f = Math.min(1, rd.t / 1.1), e = f * f * (3 - 2 * f);
        cx = rd.from[0] + (a[0] - rd.from[0]) * e;
        cy = rd.from[1] + (a[1] - rd.from[1]) * e;
        if (f >= 1) { mode = "read"; rd.t = 0; }
      } else if (mode === "read") { // la legge tutta, in orizzontale
        var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        var g = Math.min(1, rd.t * READ * W / len);
        cx = a[0] + (b[0] - a[0]) * g;
        cy = a[1];
        if (g >= 1) { mode = "end"; rd.t = 0; }
      } else if (rd.t > 0.9) { // una pausa e riparte
        rd.p.cool = true;
        rd.p.coolT = COOL;
        rd.p.el.style.transitionDuration = COOL + "s";
        rd.p.el.style.opacity = "0";
        mode = "wander";
        vx = vy = 0;
        rd = null;
        newTarget();
      }
    }

    cx = Math.max(D / 2, Math.min(W - D / 2, cx));
    cy = Math.max(D / 2, Math.min(H - D / 2, cy));
    var bk = block(); // per sicurezza: se per un attimo finisce dentro la zona vietata viene rimessa sul bordo più vicino
    if (cx > bk.l && cx < bk.r && cy > bk.t && cy < bk.b) {
      var ds = [cx - bk.l, bk.r - cx, cy - bk.t, bk.b - cy], mi = ds.indexOf(Math.min.apply(null, ds));
      if (mi === 0) cx = bk.l; else if (mi === 1) cx = bk.r; else if (mi === 2) cy = bk.t; else cy = bk.b;
    }
    lens.style.transform = "translate(" + (cx - D / 2) + "px," + (cy - D / 2) + "px)";
    mag.style.transform = "translate(" + (D / 2 - cx * ZOOM) + "px," + (D / 2 - cy * ZOOM) + "px) scale(" + ZOOM + ")";
    if (!stopped) raf = requestAnimationFrame(loop);
  }

  // Alegreya si scarica una volta sola, con le lettere che servono alla lingua; poi si misurano le frasi
  function start() {
    var all = "";
    for (var i = 1; i <= PHRASES; i++) all += T(i);
    var go = function () { build(); };
    if (document.fonts && document.fonts.load) document.fonts.load('400 15px "Alegreya"', all).then(go, go);
    else go();
  }

  start();
  var timer;
  window.addEventListener("resize", function () { clearTimeout(timer); timer = setTimeout(build, 250); });
  var text = (title.textContent || "").trim();
  new MutationObserver(function () { // cambio lingua: frasi nuove
    var now = (title.textContent || "").trim();
    if (now !== text) { text = now; start(); }
  }).observe(title, { childList: true, characterData: true, subtree: true });

  function enter() {
    if (entered) return;
    entered = true;
    page.classList.add("is-entered");
    document.body.classList.add("is-entered");
    // la lente svanisce (il CSS la dissolve in 1 s) e poi smette di girare
    setTimeout(function () { cancelAnimationFrame(raf); stopped = true; field.textContent = ""; }, reduceMotion ? 0 : cfg.transition.fadeMs);
  }

  // Vale tutta la pagina (come nella home e nelle altre pagine). Lingua, lettore, pallini e barra stanno fuori da #page.
  page.addEventListener("click", enter);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    if (e.target.closest && e.target.closest(".lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]")) return;
    e.preventDefault();
    enter();
  });
})();
