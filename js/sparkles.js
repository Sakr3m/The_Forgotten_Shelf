/* Lucine che compaiono e svaniscono attorno al titolo (canvas). */

window.TFS_startSparkles = function (canvas, anchor, options) {
  var ctx = canvas.getContext("2d");
  var colors = options.colors;
  var max = options.maxParticles;
  var particles = [];
  var width = 0;
  var height = 0;
  var rafId = null;
  var last = 0;

  function resize() {
    var dpr = window.devicePixelRatio || 1;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Area attorno al titolo in cui nascono le lucine
  function spawnZone() {
    var r = anchor.getBoundingClientRect();
    var cr = canvas.getBoundingClientRect();
    return {
      cx: r.left - cr.left + r.width / 2,
      cy: r.top - cr.top + r.height / 2,
      rx: r.width / 2 + 60,
      ry: r.height / 2 + 50
    };
  }

  function spawn() {
    var z = spawnZone();
    // punto casuale dentro un'ellisse
    var a = Math.random() * Math.PI * 2;
    var d = Math.sqrt(Math.random());
    return {
      x: z.cx + Math.cos(a) * z.rx * d,
      y: z.cy + Math.sin(a) * z.ry * d,
      vx: (Math.random() - 0.5) * 6,
      vy: -2 - Math.random() * 8,
      size: 0.6 + Math.random() * 2.2,
      life: 0,
      ttl: 1.6 + Math.random() * 2.4,
      color: colors[Math.floor(Math.random() * colors.length)],
      cross: Math.random() < 0.3
    };
  }

  function draw(p, alpha) {
    var core = "rgba(" + p.color + "," + alpha + ")";
    var halo = "rgba(" + p.color + "," + alpha * 0.25 + ")";

    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();

    // alcune lucine hanno i raggi a croce
    if (p.cross) {
      var len = p.size * 5;
      ctx.strokeStyle = core;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(p.x - len, p.y);
      ctx.lineTo(p.x + len, p.y);
      ctx.moveTo(p.x, p.y - len);
      ctx.lineTo(p.x, p.y + len);
      ctx.stroke();
    }
  }

  function frame(now) {
    var dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    ctx.clearRect(0, 0, width, height);

    if (particles.length < max && Math.random() < 0.5) {
      particles.push(spawn());
    }

    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life += dt;
      if (p.life >= p.ttl) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      // sale e scende d'intensità con una curva a campana
      var t = p.life / p.ttl;
      draw(p, Math.sin(t * Math.PI));
    }

    rafId = requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener("resize", resize);
  rafId = requestAnimationFrame(function (now) {
    last = now;
    frame(now);
  });

  return function stop() {
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener("resize", resize);
  };
};
