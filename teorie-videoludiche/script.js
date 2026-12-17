/* Logica solo della pagina "Teorie videoludiche" (controllo dispositivo e titolo della scheda sono in ../js/page.js).
   Benvenuto con il titolo e "Clicca per entrare". Dopo il click compare una lente rotonda che gira da sola sulla pagina: le frasi
   (teorie sul sito stesso, testi in js/i18n.js, chiavi tv.p1...) sono invisibili e si leggono solo dentro la lente.
   Quando la lente passa su una frase la segue tutta, da sinistra a destra, poi riprende a girare; la frase appena letta, quando la lente
   si è allontanata, viene sostituita da un'altra in un altro punto. */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var cfg = window.TFS_CONFIG;
  var page = document.getElementById("page");
  var field = document.getElementById("tv-field");
  var welcome = document.getElementById("tv-welcome");
  var title = document.getElementById("page-title");

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.style.setProperty("--fade-ms", (reduceMotion ? 0 : cfg.transition.fadeMs) + "ms");

  var PHRASES = 8;         // quante frasi ci sono in i18n (tv.p1 ... tv.p8)
  var SHOWN = 6;           // quante ne esistono insieme sulla pagina
  var LENS = 380 / 1920;   // diametro della lente (frazione della larghezza)
  var ZOOM = 1.5;          // ingrandimento
  var WANDER = 170 / 1920; // velocità di giro (larghezze al secondo)
  var READ = 135 / 1920;   // velocità di lettura

  var entered = false;
  var lens, mag, phrases, W, H, k, cx, cy, vx, vy, target, mode, rd, last, raf;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function T(i) { return window.TFS_T ? window.TFS_T("tv.p" + i) : ""; }

  // Rettangoli da tenere liberi: titolo con "Clicca per entrare" e i comandi fissi della pagina (lingua, lettore, pallini, barra, scritta in basso)
  function obstacles() {
    var out = [];
    var t = welcome.getBoundingClientRect();
    out.push({ l: t.left - 0.05 * W, r: t.right + 0.05 * W, t: t.top - 0.04 * W, b: t.bottom + 0.06 * W });
    Array.prototype.forEach.call(document.querySelectorAll(".lang, .music, .round-link, .wall, .site-footer p"), function (e) {
      var r = e.getBoundingClientRect();
      if (r.width && r.height) out.push({ l: r.left - 0.02 * W, r: r.right + 0.02 * W, t: r.top - 0.02 * W, b: r.bottom + 0.02 * W });
    });
    return out;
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
  }

  function build() {
    cancelAnimationFrame(raf);
    W = window.innerWidth;
    H = window.innerHeight;
    k = W;
    field.textContent = "";
    var D = LENS * W;
    lens = document.createElement("div");
    lens.className = "tv__lens";
    lens.style.width = lens.style.height = D + "px";
    mag = document.createElement("div");
    mag.className = "tv__mag";
    mag.style.width = W + "px";
    mag.style.height = H + "px";
    lens.appendChild(mag);
    field.appendChild(lens);

    cx = rnd(0.2 * W, 0.8 * W);
    cy = rnd(0.2 * H, 0.8 * H);
    vx = vy = 0;
    target = [rnd(0.1 * W, 0.9 * W), rnd(0.1 * H, 0.9 * H)];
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
    if (entered) loop();
  }

  function loop() {
    var now = performance.now();
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    var D = LENS * W;

    if (mode === "wander") {
      var dx = target[0] - cx, dy = target[1] - cy, d = Math.hypot(dx, dy);
      if (d < 0.03 * W) target = [rnd(0.1 * W, 0.9 * W), rnd(0.12 * H, 0.88 * H)];
      var sp = WANDER * W;
      vx += ((dx / (d || 1)) * sp - vx) * dt * 1.6;
      vy += ((dy / (d || 1)) * sp - vy) * dt * 1.6;
      cx += vx * dt;
      cy += vy * dt;
      var obs = null;
      phrases.forEach(function (p) {
        var r = rect(p);
        var mid = [(r.l + r.r) / 2, (r.t + r.b) / 2];
        if (p.cool) { // dopo la lettura: quando la lente è lontana la frase cambia posto e testo
          if (Math.hypot(mid[0] - cx, mid[1] - cy) > 0.42 * W) {
            p.cool = false;
            fresh(p);
            place(p, obs || (obs = obstacles()));
          }
          return;
        }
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
        mode = "wander";
        vx = vy = 0;
        target = [W - cx + rnd(-0.1, 0.1) * W, rnd(0.12 * H, 0.88 * H)];
        target[0] = Math.max(0.1 * W, Math.min(0.9 * W, target[0]));
        rd = null;
      }
    }

    cx = Math.max(D / 2, Math.min(W - D / 2, cx));
    cy = Math.max(D / 2, Math.min(H - D / 2, cy));
    lens.style.transform = "translate(" + (cx - D / 2) + "px," + (cy - D / 2) + "px)";
    mag.style.transform = "translate(" + (D / 2 - cx * ZOOM) + "px," + (D / 2 - cy * ZOOM) + "px) scale(" + ZOOM + ")";
    raf = requestAnimationFrame(loop);
  }

  // Il corsivo Playfair si scarica una volta sola, con le lettere che servono alla lingua; poi si misurano le frasi
  function start() {
    var all = "";
    for (var i = 1; i <= PHRASES; i++) all += T(i);
    var go = function () { build(); };
    if (document.fonts && document.fonts.load) document.fonts.load('italic 400 35px "Playfair Display"', all).then(go, go);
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
    build(); // ora che i comandi fissi sono comparsi le frasi si mettono lontano da loro
  }

  // Vale tutta la pagina (come nella home e nelle altre pagine). Lingua, lettore, pallini e barra stanno fuori da #page.
  page.addEventListener("click", enter);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.closest && e.target.closest(".lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]")) return;
    e.preventDefault();
    enter();
  });
})();
