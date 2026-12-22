// Ambientazioni. Negli interni di solito basta la parete: i dettagli si accendono solo se servono.
(function () {
  const PLACES = {
    none:     { name: "Bianco", inside: false },
    wall:     { name: "Interno generico", inside: true },
    class:    { name: "Aula", inside: true },
    hall:     { name: "Corridoio della scuola", inside: true },
    room:     { name: "Camera", inside: true },
    street:   { name: "Strada fra le case", inside: false },
    city:     { name: "Città", inside: false },
    park:     { name: "Parco", inside: false },
    forest:   { name: "Bosco", inside: false },
    roof:     { name: "Tetto", inside: false },
    ruins:    { name: "Rovine", inside: false }
  };

  // tinte per gli stili a colori: [cielo o parete, chiaro, medio, scuro, pieno, terreno]
  const TINTS = {
    none:   ["#fdf6e3", "#ffffff", "#e8ddc0", "#b8a77f", "#2b2b33", "#fdf6e3"],
    wall:   ["#e8d9c0", "#f4ead8", "#cdb695", "#9c8264", "#3a2f28", "#e8d9c0"],
    class:  ["#e9dcc3", "#fbf6ea", "#c99a63", "#8a6a45", "#24503c", "#b98d5b"],
    hall:   ["#dfe6e4", "#f6f8f7", "#a9bcbb", "#6f8685", "#33474a", "#dfe6e4"],
    room:   ["#d9cfe6", "#f5f1fb", "#a993c4", "#6d5a8c", "#34294a", "#b08a68"],
    street: ["#a8d5f2", "#f6ecd9", "#b9b3ac", "#b4553f", "#5a3a30", "#a9c488"],
    city:   ["#f2b88a", "#d8dbe6", "#9a94b5", "#665f85", "#2e2a45", "#77748a"],
    park:   ["#b5e0f7", "#fdfdfd", "#7fc267", "#4f9a46", "#2c5a2a", "#a6d478"],
    forest: ["#bcd9b0", "#e3efd6", "#8a6a48", "#3f7a45", "#2c241c", "#7ea35c"],
    roof:   ["#f7c59a", "#e4e1ea", "#9a94b5", "#665f85", "#2e2a45", "#b9b3ac"],
    ruins:  ["#d9b98c", "#e6dccb", "#a89a86", "#776a59", "#3a332a", "#b59a72"]
  };

  function draw(ctx, W, H, place, seed, details, style) {
    const C = window.PV_CHARACTER, r = C.rng(seed * 97 + 5);
    const g = H * 0.72; // linea dell'orizzonte
    const tint = C.STYLES[style] && C.STYLES[style].color ? TINTS[place] : null;
    const toneOf = (n) => tint ? tint[1 + n] : C.tone(ctx, n);
    ctx.save();
    ctx.lineWidth = 2; ctx.strokeStyle = "#111"; ctx.lineJoin = "round";
    ctx.fillStyle = tint ? tint[0] : "#fff"; ctx.fillRect(0, 0, W, H);
    if (tint) { ctx.fillStyle = tint[5]; ctx.fillRect(0, g, W, H - g); }
    const box = (x, y, w, h, n) => { ctx.fillStyle = toneOf(n || 0); ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); };
    const poly = (pts, n) => { ctx.beginPath(); pts.forEach((p, i) => ctx[i ? "lineTo" : "moveTo"](p[0], p[1])); ctx.closePath(); ctx.fillStyle = toneOf(n || 0); ctx.fill(); ctx.stroke(); };
    const line = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
    const puff = (x, y, rad, n) => { ctx.beginPath(); for (let i = 0; i <= 10; i++) { const a = i / 10 * 6.283, m = a - 0.314; if (!i) ctx.moveTo(x + rad, y); else ctx.quadraticCurveTo(x + Math.cos(m) * rad * 1.3, y + Math.sin(m) * rad * 1.3, x + Math.cos(a) * rad, y + Math.sin(a) * rad); } ctx.fillStyle = toneOf(n); ctx.fill(); ctx.stroke(); };
    const window_ = (x, y, w, h) => { box(x, y, w, h); line(x + w / 2, y, x + w / 2, y + h); line(x, y + h / 2, x + w, y + h / 2); line(x + w * 0.1, y + h * 0.4, x + w * 0.3, y + h * 0.1); };

    if (PLACES[place].inside) {
      if (!details || place === "wall") { // solo la parete, con un'ombra in un angolo
        ctx.fillStyle = toneOf(1);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W * (0.18 + r() * 0.2), 0); ctx.lineTo(0, H * (0.3 + r() * 0.3)); ctx.fill();
        if (details) { line(0, g, W, g); line(W * 0.8, 0, W * 0.8, g); }
      } else if (place === "class") {
        line(0, g, W, g);
        box(W * 0.06, H * 0.14, W * 0.52, H * 0.36, 3); box(W * 0.06, H * 0.5, W * 0.52, H * 0.025);
        window_(W * 0.66, H * 0.1, W * 0.28, H * 0.44);
        for (let i = 0; i < 4; i++) { const x = W * (0.04 + i * 0.25); box(x, g + H * 0.04, W * 0.17, H * 0.03, 1); line(x + 10, g + H * 0.07, x + 10, H); line(x + W * 0.17 - 10, g + H * 0.07, x + W * 0.17 - 10, H); }
      } else if (place === "hall") {
        const vx = W * (0.35 + r() * 0.3), vy = H * 0.42, a = 0.22;
        const inX = (x) => vx + (x - vx) * a, inY = (y) => vy + (y - vy) * a;
        for (const [x, y] of [[0, 0], [W, 0], [0, H], [W, H]]) line(x, y, inX(x), inY(y));
        box(inX(0), inY(0), W * a, H * a, 1);
        for (let k = 0; k < 4; k++) for (const x of [0, W]) {
          const t1 = k * 0.2 + 0.04, t2 = t1 + 0.12;
          const p = (t, y) => [x + (inX(x) - x) * t, y + (inY(y) - y) * t];
          poly([p(t1, H * 0.18), p(t2, H * 0.18), p(t2, H * 0.6), p(t1, H * 0.6)], 0);
        }
      } else { // camera
        line(0, g, W, g);
        window_(W * 0.1, H * 0.12, W * 0.26, H * 0.36);
        box(W * 0.62, H * 0.18, W * 0.14, H * 0.2, 1);
        box(W * 0.6, g - H * 0.1, W * 0.38, H * 0.18, 1); box(W * 0.62, g - H * 0.15, W * 0.12, H * 0.06); box(W * 0.96, g - H * 0.24, W * 0.025, H * 0.32, 2);
      }
    } else if (place === "street") {
      const vx = W / 2;
      poly([[vx - W * 0.06, g - H * 0.12], [vx + W * 0.06, g - H * 0.12], [W * 0.88, H], [W * 0.12, H]], 1);
      for (const s of [-1, 1]) for (let i = 2; i >= 0; i--) {
        const k = 1 - i * 0.27, w = W * 0.22 * k, h = H * (0.34 + r() * 0.14) * k;
        const x = vx + s * (W * 0.09 + (2 - i) * W * 0.13) - (s < 0 ? w : 0), base = g - H * 0.12 + (2 - i) * H * 0.13;
        box(x, base - h, w, h);
        poly([[x - 8, base - h], [x + w / 2, base - h - H * 0.13 * k], [x + w + 8, base - h]], 2);
        box(x + w * 0.15, base - h * 0.75, w * 0.25, h * 0.22, 1); box(x + w * 0.6, base - h * 0.75, w * 0.25, h * 0.22, 1); box(x + w * 0.38, base - h * 0.34, w * 0.24, h * 0.34, 2);
      }
    } else if (place === "city" || place === "roof") {
      for (const [n, base, tall] of [[1, g, 0.5], [0, g + H * 0.03, 0.36]]) {
        for (let x = -20; x < W; ) {
          const w = 60 + r() * 100, h = H * (0.12 + r() * tall);
          box(x, base - h, w, h, n);
          if (!n) for (let y = base - h + 14; y < base - 16; y += 22) for (let xx = x + 12; xx < x + w - 14; xx += 24) box(xx, y, 10, 11, r() < 0.3 ? 3 : 0);
          x += w + r() * 12;
        }
      }
      if (place === "roof") { // ringhiera e pavimento del tetto
        box(0, g + H * 0.04, W, H * 0.3);
        for (let x = 15; x < W; x += 45) line(x, g - H * 0.14, x, g + H * 0.04);
        box(0, g - H * 0.15, W, H * 0.02, 3);
      } else line(0, g + H * 0.03, W, g + H * 0.03);
    } else if (place === "park" || place === "forest") {
      line(0, g, W, g);
      if (place === "park") {
        for (let i = 0; i < 4; i++) puff(W * r(), H * (0.08 + r() * 0.12), 25 + r() * 20, 0);
        for (const x of [0.1, 0.84]) { box(W * x, g - H * 0.3, 22, H * 0.3, 2); puff(W * x + 11, g - H * 0.38, H * 0.15, 1); }
        for (let x = 0; x < W; x += 50) box(x + 10, g - H * 0.08, 10, H * 0.08);
      } else {
        for (let i = 0; i < 9; i++) { const x = W * r(), w = 14 + r() * 16; box(x, -5, w, g + 5 + r() * 30, 1); line(x + w * 0.4, H * 0.2, x + w * 0.5, H * 0.45); }
        for (const x of [0.03, 0.88]) box(W * x, -5, W * 0.07, H + 10, 3);
        for (let i = 0; i < 9; i++) puff(W * i / 8, -10, 45 + r() * 30, 2);
      }
      for (let i = 0; i < 70; i++) { const x = W * r(), y = g + r() * (H - g); line(x - 4, y - 8, x, y); line(x + 4, y - 8, x, y); }
    } else if (place === "ruins") {
      line(0, g, W, g);
      for (let i = 0; i < 5; i++) {
        const x = W * (i / 5 + r() * 0.08), w = 45 + r() * 70, h = H * (0.15 + r() * 0.35);
        poly([[x, g], [x, g - h], [x + w * 0.3, g - h + 22], [x + w * 0.55, g - h - 14], [x + w * 0.75, g - h + 30], [x + w, g - h * 0.8], [x + w, g]], i % 2);
      }
      for (let i = 0; i < 40; i++) { const x = W * r(), y = g + r() * (H - g), s = 4 + r() * 18; poly([[x, y], [x + s, y - s * 0.7], [x + s * 1.6, y + 3]], r() < 0.4 ? 2 : 0); }
    }
    ctx.restore();
  }

  window.PV_SCENE = { PLACES, draw };
})();
