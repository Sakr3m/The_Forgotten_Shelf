/* Turista per caso, ingresso: un aeroplanino arriva da sinistra, fa il giro della morte e poi passa proprio sulla riga del nome,
   che compare sotto di lui man mano che avanza. Si entra quando si vuole (script.js). */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  function el(id) { return document.getElementById(id); }
  var page = el("page"), sky = el("tp-sky"), sign = el("tp-sign"), plane = el("tp-plane");
  var g = sky.getContext("2d");
  var FLIGHT = 5500, SMOKE = 1800; // durata del volo e di uno sbuffo (ms)

  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var W, H, v, box, path, puffs = [], last = null, start = 0, reached = -1e9, done = reduced;

  function reveal() { // il nome si vede fin dove è passato l'aereo
    if (done) { sign.style.clipPath = "none"; return; }
    var hidden = Math.min(box.width + 100, box.right - reached);
    sign.style.clipPath = "inset(-100px " + hidden + "px -100px -100px)";
  }

  // la rotta, a punti: ondeggia fino a prima del nome, giro della morte, passa sulla riga del nome, risale ed esce
  function route() {
    var base = box.top + box.height / 2;
    var r = Math.min(110 * v, box.left * 0.25);
    var turn = Math.max(r, box.left - r - 60 * v);
    var end = box.right + 60 * v;
    var pts = [], lengths = [0];
    function add(n, at) {
      for (var i = pts.length ? 1 : 0; i <= n; i++) {
        var p = at(i / n);
        if (pts.length) {
          var q = pts[pts.length - 1];
          lengths.push(lengths[lengths.length - 1] + Math.hypot(p[0] - q[0], p[1] - q[1]));
        }
        pts.push(p);
      }
    }
    add(100, function (t) { // arrivo, da sotto
      return [-100 * v + (turn + 100 * v) * t, base + 70 * v * (1 + Math.cos(Math.PI * t)) - 40 * v * Math.pow(Math.sin(2 * Math.PI * t), 2) * (1 - t)];
    });
    add(150, function (t) { // giro della morte
      var a = 2 * Math.PI * t;
      return [turn + r * Math.sin(a), base - r * (1 - Math.cos(a))];
    });
    add(200, function (t) { // sul nome: un filo di onde, sempre dentro l'altezza delle lettere
      return [turn + (end - turn) * t, base + 15 * v * Math.pow(Math.sin(3 * Math.PI * t), 3)];
    });
    add(100, function (t) { // uscita in salita
      return [end + (W + 150 * v - end) * t, base - 200 * v * t * t];
    });
    return { pts: pts, lengths: lengths, total: lengths[lengths.length - 1] };
  }
  function at(d) {
    var i = 1;
    while (i < path.pts.length - 1 && path.lengths[i] < d) i++;
    var a = path.pts[i - 1], b = path.pts[i], seg = path.lengths[i] - path.lengths[i - 1] || 1;
    var k = (d - path.lengths[i - 1]) / seg;
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, angle: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  }

  function measure() {
    var ratio = window.devicePixelRatio || 1;
    W = window.innerWidth; H = window.innerHeight;
    v = Math.min(W / 1920, H / 1080);
    sky.width = W * ratio; sky.height = H * ratio;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    box = sign.getBoundingClientRect();
    path = route();
    reveal();
  }
  function write() {
    sign.textContent = (window.TFS_T && window.TFS_T("menu.tourist")) || "";
    measure();
  }
  function frame(now) {
    if (!start) start = now;
    var u = Math.min(1, (now - start) / FLIGHT);
    var p = at(u * path.total);
    if (u < 1) {
      var tail = [p.x - Math.cos(p.angle) * 55 * v, p.y - Math.sin(p.angle) * 55 * v];
      // sbuffi fitti anche se l'aereo corre: si riempie il tratto dall'ultimo
      var steps = last ? Math.ceil(Math.hypot(tail[0] - last[0], tail[1] - last[1]) / (5 * v)) : 1;
      for (var i = 1; i <= steps; i++) {
        var from = last || tail;
        puffs.push({ x: from[0] + (tail[0] - from[0]) * i / steps, y: from[1] + (tail[1] - from[1]) * i / steps, t: now });
      }
      last = tail;
      plane.style.transform = "translate(" + p.x + "px, " + p.y + "px) rotate(" + p.angle + "rad)";
      plane.style.opacity = 1;
      reached = Math.max(reached, p.x - 50 * v); // il nome esce da dietro la coda
    } else {
      plane.style.opacity = 0;
      done = true;
    }
    reveal();
    g.clearRect(0, 0, W, H);
    puffs = puffs.filter(function (s) { return now - s.t < SMOKE; });
    var colour = getComputedStyle(page).getPropertyValue("--t-bright-rgb");
    puffs.forEach(function (s) {
      var age = (now - s.t) / SMOKE;
      g.beginPath();
      g.arc(s.x, s.y - age * 10 * v, (10 + age * 15) * v, 0, 2 * Math.PI);
      g.fillStyle = "rgba(" + colour + "," + 0.04 * (1 - age) + ")";
      g.fill();
    });
    if (u < 1 || puffs.length) window.requestAnimationFrame(frame);
  }
  function go() {
    write();
    if (!reduced) window.requestAnimationFrame(frame);
  }
  if (document.fonts) document.fonts.ready.then(go); else go();
  window.addEventListener("resize", function () { if (path) measure(); });
  new MutationObserver(function () { if (path) write(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  // l'ingresso è bianco; l'oro della pagina torna quando il benvenuto è svanito
  new MutationObserver(function (list, watch) {
    if (!page.classList.contains("is-entered")) return;
    watch.disconnect();
    window.setTimeout(function () { document.body.removeAttribute("data-theme"); }, window.TFS_CONFIG.transition.fadeMs);
  }).observe(page, { attributes: true, attributeFilter: ["class"] });
})();
