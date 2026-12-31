/* Logica solo della pagina "Teorie videoludiche" (controllo dispositivo e titolo della scheda sono in ../js/page.js).
   Benvenuto con il titolo e "Clicca per entrare". Fin da subito (anche prima del click) compaiono, una alla volta, delle lucine in punti a caso attorno al titolo
   (mai sopra alle scritte): se ci si passa sopra col mouse la lucina si spegne e al suo posto si accende una frase (testi in js/i18n/,
   chiavi tv.p1...). Più avanti, dopo un po' di tempo a caso, ne compare un'altra. */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var cfg = window.TFS_CONFIG;
  var page = document.getElementById("page");
  var field = document.getElementById("tv-field");
  var welcome = document.getElementById("tv-welcome");
  function hintRect() { // dove sta davvero la scritta "Clicca per entrare"
    var r = document.createRange();
    r.selectNodeContents(welcome.querySelector(".home__hint"));
    var at = r.getBoundingClientRect(), x = window.TFS_DEVICE.box().x; // nelle misure del sito
    return { left: at.left - x, right: at.right - x, top: at.top, bottom: at.bottom, width: at.width, height: at.height };
  }

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.style.setProperty("--fade-ms", (reduceMotion ? 0 : cfg.transition.fadeMs) + "ms");

  var PHRASES = 8;                 // quante frasi ci sono in i18n (tv.p1 ... tv.p8)
  var LIGHTS = 3;                  // lucine presenti insieme
  var FIRST = [1500, 3500, 6500];  // dall'apertura della pagina: quando compaiono le prime (ms)
  var SHOW = [1500, 2000, 1500];   // frase: comparsa, pausa, scomparsa (ms)
  var NEXT = [3500, 10000];         // dopo che una si è accesa: tra quanto ne nasce un'altra (ms, a caso)

  var entered = false;
  var spots = [];
  var shown = [];   // spazi occupati dalle frasi accese in questo momento
  var bag = [];
  var lastPhrase = 0;
  var timers = [];
  var W, H;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function T(i) { return window.TFS_T ? window.TFS_T("tv.p" + i) : ""; }
  function over(a, b) { return !(a.r < b.l || a.l > b.r || a.b < b.t || a.t > b.b); }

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

  // Una frase alla volta, senza ripetere finché non sono uscite tutte. Ogni lucina riceve la sua frase quando nasce (peek = guarda, take = la assegna)
  function peekPhrase() {
    if (!bag.length) {
      for (var i = 1; i <= PHRASES; i++) bag.push(i);
      for (var j = bag.length - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)); var x = bag[j]; bag[j] = bag[r]; bag[r] = x; }
      if (bag[bag.length - 1] === lastPhrase) bag.unshift(bag.pop());
    }
    return bag[bag.length - 1];
  }
  function takePhrase() { lastPhrase = bag.pop(); }

  // Dove starà la frase di una lucina in (x,y): sempre alla stessa altezza della lucina, centrata e, se serve, spostata di lato per restare nella finestra
  function layout(x, y, i) {
    var m = document.createElement("p");
    m.className = "tv__phrase";
    m.style.visibility = "hidden";
    m.textContent = T(i);
    field.appendChild(m);
    var w = m.offsetWidth, h = m.offsetHeight;
    field.removeChild(m);
    var left = Math.max(0.03 * W, Math.min(W - 0.03 * W - w, x - w / 2));
    return { left: left, top: y - h / 2, w: w, h: h };
  }

  function box(b, pad) { return { l: b.left - pad, r: b.left + b.w + pad, t: b.top - pad, b: b.top + b.h + pad }; }

  function spawn() {
    if (entered || spots.length >= LIGHTS) return;
    W = window.TFS_DEVICE.box().w;
    H = window.innerHeight;
    var obs = obstacles(), x = 0, y = 0, idx = 0, lay = null, ok = false;
    var pad = 0.025 * W; // aria tra una frase e l'altra (e tra le frasi e le altre lucine)
    for (var n = 0; n < 300 && !ok; n++) {
      x = rnd(0.07 * W, 0.93 * W);
      y = rnd(0.1 * H, 0.9 * H);
      var r = { l: x, r: x, t: y, b: y };
      if (obs.some(function (o) { return over(r, o); })) continue;
      if (spots.some(function (s) { return Math.hypot(s.x - x, s.y - y) < 0.18 * W; })) continue;
      if (!idx) idx = peekPhrase();
      lay = layout(x, y, idx);
      if (obs.some(function (o) { return over(box(lay, 0), o); })) continue; // la frase, sulla riga della lucina, non deve toccare titolo e comandi
      var mine = box(lay, pad);
      // la frase di questa lucina non deve toccare le altre lucine, le loro frasi e le frasi già accese
      if (spots.some(function (s) { return over(mine, box(s.lay, pad)) || over(box(lay, 0), { l: s.x, r: s.x, t: s.y, b: s.y }) || over(box(s.lay, 0), r); })) continue;
      if (shown.some(function (q) { return over(mine, q); })) continue;
      ok = true;
    }
    if (!ok) { later(spawn, 1500); return; }
    takePhrase();
    var el = document.createElement("div");
    el.className = "tv__spot";
    el.innerHTML = '<span class="tv__dot"></span>';
    el.style.left = x + "px";
    el.style.top = y + "px";
    field.appendChild(el);
    var s = { el: el, x: x, y: y, i: idx, lay: lay };
    spots.push(s);
    el.addEventListener("mouseenter", function () { light(s); });
  }

  // La lucina si spegne e si accende la frase, centrata dove era la lucina ma sempre dentro la finestra e lontana dal titolo
  function light(s) {
    if (s.used) return;
    s.used = true;
    s.el.classList.add("is-out");
    if (s.el.parentNode) s.el.parentNode.removeChild(s.el);
    spots.splice(spots.indexOf(s), 1);

    var lay = layout(s.x, s.y, s.i); // si ricalcola: nel frattempo la lingua o la finestra potrebbero essere cambiate
    var p = document.createElement("p");
    p.className = "tv__phrase";
    p.textContent = T(s.i);
    p.style.left = lay.left + "px";
    p.style.top = lay.top + "px";
    field.appendChild(p);
    var mine = box(lay, 0.025 * W);
    shown.push(mine);
    requestAnimationFrame(function () { requestAnimationFrame(function () { p.classList.add("is-on"); }); });

    // circa 5 secondi: 1,5 s per comparire, 2 s ferma, 1,5 s per svanire
    later(function () { p.classList.remove("is-on"); }, SHOW[0] + SHOW[1]);
    later(function () { if (p.parentNode) p.parentNode.removeChild(p); shown.splice(shown.indexOf(mine), 1); }, SHOW[0] + SHOW[1] + SHOW[2] + 100);

    later(spawn, rnd(NEXT[0], NEXT[1])); // più avanti ne compare un'altra
  }

  function reset() { // al ridimensionamento della finestra si ricomincia da capo
    if (entered) return;
    timers.forEach(clearTimeout);
    timers = [];
    spots = [];
    shown = [];
    field.textContent = "";
    FIRST.slice(0, LIGHTS).forEach(function (ms) { later(spawn, ms); });
  }

  function enter() {
    if (entered) return;
    entered = true;
    page.classList.add("is-entered");
    document.body.classList.add("is-entered");
    // lucine e frasi svaniscono (il CSS le dissolve in 1 s) e non ne nascono altre
    timers.forEach(clearTimeout);
    timers = [];
    later(function () { field.textContent = ""; spots = []; shown = []; }, reduceMotion ? 0 : cfg.transition.fadeMs);
    W = window.TFS_DEVICE.box().w;
    H = window.innerHeight;
  }

  // il corsivo Fraunces si scarica una volta sola, con le lettere che servono alla lingua; poi partono le lucine
  function start() {
    W = window.TFS_DEVICE.box().w;
    H = window.innerHeight;
    var all = "";
    for (var i = 1; i <= PHRASES; i++) all += T(i);
    if (document.fonts && document.fonts.load) document.fonts.load('italic 400 20px "Fraunces"', all).then(reset, reset);
    else reset();
  }
  start();

  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (entered) return; W = window.TFS_DEVICE.box().w; H = window.innerHeight; reset(); }, 300); });

  // Vale tutta la pagina (come nella home e nelle altre pagine). Lingua, lettore, pallini e barra stanno fuori da #page.
  page.addEventListener("click", enter);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    if (e.target.closest && e.target.closest(".lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]")) return;
    e.preventDefault();
    enter();
  });
})();
