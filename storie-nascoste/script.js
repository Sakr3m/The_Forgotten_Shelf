/* Logica solo della pagina "Storie nascoste" (controllo dispositivo e titolo della scheda sono in ../js/page.js).
   Benvenuto con il titolo e "Clicca per entrare". Dopo il click compaiono, una alla volta, delle lucine in punti a caso attorno al titolo
   (mai sopra alle scritte): se ci si passa sopra col mouse la lucina si spegne e al suo posto si accende una frase (testi in js/i18n.js,
   chiavi sn.p1...). Più avanti, dopo un po' di tempo a caso, ne compare un'altra. */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var cfg = window.TFS_CONFIG;
  var page = document.getElementById("page");
  var field = document.getElementById("sn-field");
  var welcome = document.getElementById("sn-welcome");

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.style.setProperty("--fade-ms", (reduceMotion ? 0 : cfg.transition.fadeMs) + "ms");

  var PHRASES = 12;                // quante frasi ci sono in i18n (sn.p1 ... sn.p12)
  var LIGHTS = 3;                  // lucine presenti insieme
  var FIRST = [1200, 3500, 6500];  // dopo il click: quando compaiono le prime (ms)
  var NEXT = [3500, 9000];         // dopo che una si è accesa: tra quanto ne nasce un'altra (ms, a caso)

  var entered = false;
  var spots = [];
  var bag = [];
  var lastPhrase = 0;
  var timers = [];
  var W, H;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function T(i) { return window.TFS_T ? window.TFS_T("sn.p" + i) : ""; }
  function over(a, b) { return !(a.r < b.l || a.l > b.r || a.b < b.t || a.t > b.b); }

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

  // Una frase alla volta, senza ripetere finché non sono uscite tutte
  function nextPhrase() {
    if (!bag.length) {
      for (var i = 1; i <= PHRASES; i++) bag.push(i);
      for (var j = bag.length - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)); var x = bag[j]; bag[j] = bag[r]; bag[r] = x; }
      if (bag[bag.length - 1] === lastPhrase) bag.unshift(bag.pop());
    }
    lastPhrase = bag.pop();
    return T(lastPhrase);
  }

  function spawn() {
    if (!entered || spots.length >= LIGHTS) return;
    W = window.innerWidth;
    H = window.innerHeight;
    var obs = obstacles(), x = 0, y = 0;
    for (var n = 0; n < 200; n++) {
      x = rnd(0.07 * W, 0.93 * W);
      y = rnd(0.1 * H, 0.9 * H);
      var r = { l: x, r: x, t: y, b: y };
      if (obs.some(function (o) { return over(r, o); })) continue;
      if (spots.some(function (s) { return Math.hypot(s.x - x, s.y - y) < 0.18 * W; })) continue;
      break;
    }
    var el = document.createElement("div");
    el.className = "sn__spot";
    el.innerHTML = '<span class="sn__dot"></span>';
    el.style.left = x + "px";
    el.style.top = y + "px";
    field.appendChild(el);
    var s = { el: el, x: x, y: y };
    spots.push(s);
    el.addEventListener("mouseenter", function () { light(s); });
  }

  // La lucina si spegne e si accende la frase, centrata dove era la lucina ma sempre dentro la finestra e lontana dal titolo
  function light(s) {
    if (s.used) return;
    s.used = true;
    s.el.classList.add("is-out");
    later(function () { if (s.el.parentNode) s.el.parentNode.removeChild(s.el); }, 800);
    spots.splice(spots.indexOf(s), 1);

    var p = document.createElement("p");
    p.className = "sn__phrase";
    p.textContent = nextPhrase();
    field.appendChild(p);
    var w = p.offsetWidth, h = p.offsetHeight;
    var left = Math.max(0.03 * W, Math.min(W - 0.03 * W - w, s.x - w / 2));
    var top = Math.max(0.05 * H, Math.min(H - 0.05 * H - h, s.y - h / 2));
    obstacles().forEach(function (o) { // se la frase tocca titolo o comandi, si sposta sopra o sotto
      var r = { l: left, r: left + w, t: top, b: top + h };
      if (!over(r, o)) return;
      top = s.y < (o.t + o.b) / 2 ? o.t - h : o.b;
    });
    p.style.left = left + "px";
    p.style.top = top + "px";
    requestAnimationFrame(function () { requestAnimationFrame(function () { p.classList.add("is-on"); }); });

    var len = p.textContent.length;
    later(function () { p.classList.add("is-fading"); }, 2500 + len * 75);
    later(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 2500 + len * 75 + 1400);

    later(spawn, rnd(NEXT[0], NEXT[1])); // più avanti ne compare un'altra
  }

  function reset() { // al ridimensionamento della finestra si ricomincia da capo
    timers.forEach(clearTimeout);
    timers = [];
    spots = [];
    field.textContent = "";
    FIRST.slice(0, LIGHTS).forEach(function (ms) { later(spawn, ms); });
  }

  function enter() {
    if (entered) return;
    entered = true;
    page.classList.add("is-entered");
    document.body.classList.add("is-entered");
    W = window.innerWidth;
    H = window.innerHeight;
    // il corsivo Playfair si scarica una volta sola, con le lettere che servono alla lingua
    var all = "";
    for (var i = 1; i <= PHRASES; i++) all += T(i);
    if (document.fonts && document.fonts.load) document.fonts.load('italic 400 35px "Playfair Display"', all);
    reset();
  }

  var rt;
  window.addEventListener("resize", function () { if (!entered) return; clearTimeout(rt); rt = setTimeout(reset, 300); });

  // Vale tutta la pagina (come nella home e nelle altre pagine). Lingua, lettore, pallini e barra stanno fuori da #page.
  page.addEventListener("click", enter);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.closest && e.target.closest(".lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]")) return;
    e.preventDefault();
    enter();
  });
})();
