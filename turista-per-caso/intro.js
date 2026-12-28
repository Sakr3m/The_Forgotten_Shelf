/* Turista per caso, ingresso: un aeroplanino attraversa la pagina da sinistra a destra, con un giro della morte,
   e nella sua scia di fumo resta scritto il nome della sezione. Si entra quando si vuole (script.js). */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  function el(id) { return document.getElementById(id); }
  var page = el("page"), sky = el("tp-sky"), name = el("tp-sign"), plane = el("tp-plane");
  var g = sky.getContext("2d");
  var FLIGHT = 4500, SMOKE = 1800; // durata del volo e di uno sbuffo (ms)

  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var W, H, base, loop, letters = [], puffs = [], last = null, start = 0, reached = -1e9, written = reduced;

  function write() { // il nome, lettera per lettera (le parole restano intere)
    var text = (window.TFS_T && window.TFS_T("menu.tourist")) || "";
    name.textContent = "";
    name.setAttribute("aria-label", text);
    letters = [];
    text.split(" ").forEach(function (word, i) {
      if (i) name.appendChild(document.createTextNode(" "));
      var w = document.createElement("span");
      w.className = "tp__word";
      w.setAttribute("aria-hidden", "true");
      Array.from(word).forEach(function (ch) {
        var s = document.createElement("span");
        s.className = "tp__letter" + (written ? " is-on" : "");
        s.textContent = ch;
        w.appendChild(s);
        letters.push(s);
      });
      name.appendChild(w);
    });
    reveal();
  }
  function reveal() { // ogni lettera compare quando l'aereo l'ha superata
    letters.forEach(function (s) {
      var r = s.getBoundingClientRect();
      if (written || reached > r.left + r.width) s.classList.add("is-on");
    });
  }
  function measure() {
    var ratio = window.devicePixelRatio || 1;
    W = window.innerWidth; H = window.innerHeight;
    sky.width = W * ratio; sky.height = H * ratio;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    var r = name.getBoundingClientRect();
    base = r.top + r.height / 2;
    loop = Math.min(W * 0.06, H * 0.16);
  }
  // dove sta l'aereo al momento u (0..1): avanti, su e giù, e a metà un giro della morte
  function at(u) {
    var x = -0.08 * W + 1.16 * W * u;
    var y = base + Math.sin(u * 17) * H * 0.035 + Math.sin(u * 41) * H * 0.008;
    var k = (u - 0.42) / 0.2;
    if (k > 0 && k < 1) {
      var a = 2 * Math.PI * (k * k * (3 - 2 * k));
      x += loop * Math.sin(a);
      y -= loop * (1 - Math.cos(a));
    }
    return [x, y];
  }
  function frame(now) {
    if (!start) start = now;
    var u = Math.min(1, (now - start) / FLIGHT);
    var p = at(u), q = at(u + 0.004), angle = Math.atan2(q[1] - p[1], q[0] - p[0]);
    if (u < 1) {
      var tail = [p[0] - Math.cos(angle) * 30, p[1] - Math.sin(angle) * 30];
      // sbuffi fitti anche se l'aereo corre: si riempie il tratto dall'ultimo
      var steps = last ? Math.ceil(Math.hypot(tail[0] - last[0], tail[1] - last[1]) / 5) : 1;
      for (var i = 1; i <= steps; i++) {
        var from = last || tail;
        puffs.push({ x: from[0] + (tail[0] - from[0]) * i / steps, y: from[1] + (tail[1] - from[1]) * i / steps, t: now });
      }
      last = tail;
      plane.style.transform = "translate(" + p[0] + "px, " + p[1] + "px) rotate(" + angle + "rad)";
      plane.style.opacity = 1;
      if (p[0] > reached) { reached = p[0]; reveal(); }
    } else {
      plane.style.opacity = 0;
      written = true;
      reveal();
    }
    g.clearRect(0, 0, W, H);
    puffs = puffs.filter(function (s) { return now - s.t < SMOKE; });
    var colour = getComputedStyle(page).getPropertyValue("--t-bright-rgb");
    puffs.forEach(function (s) {
      var age = (now - s.t) / SMOKE;
      g.beginPath();
      g.arc(s.x, s.y - age * 10, 5 + age * 10, 0, 2 * Math.PI);
      g.fillStyle = "rgba(" + colour + "," + 0.07 * (1 - age) + ")";
      g.fill();
    });
    if (u < 1 || puffs.length) window.requestAnimationFrame(frame);
  }
  function go() {
    write();
    measure();
    if (!reduced) window.requestAnimationFrame(frame);
  }
  if (document.fonts) document.fonts.ready.then(go); else go();
  window.addEventListener("resize", function () { if (W) measure(); });
  new MutationObserver(write).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
