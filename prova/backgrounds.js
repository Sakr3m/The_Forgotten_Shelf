// Sfondi delle vignette. Il "seed" della vignetta decide i dettagli (finestre, palazzi, linee).
(function () {
  const { ink, rng } = window.PV_CHARACTER;

  window.PV_BACKGROUND = function (ctx, kind, w, h, style, seed) {
    const r = rng(seed);
    const rect = (x, y, rw, rh, color, stroke = true) => {
      ctx.fillStyle = ink(ctx, color, style); ctx.fillRect(x, y, rw, rh);
      if (stroke) { ctx.strokeStyle = "#111"; ctx.lineWidth = 2; ctx.strokeRect(x, y, rw, rh); }
    };
    rect(0, 0, w, h, "#ffffff", false);
    const floor = h * 0.8;

    if (kind === "room") {
      rect(0, 0, w, floor, "#e9dcc3", false);
      rect(0, floor, w, h - floor, "#8a6a4a");
      const x = w * (0.06 + r() * 0.1);
      rect(x, h * 0.14, w * 0.18, h * 0.34, "#bfe0f5"); // finestra
      rect(x + w * 0.09 - 2, h * 0.14, 4, h * 0.34, "#333333", false);
      rect(w * (0.72 + r() * 0.08), h * 0.18, w * 0.13, h * 0.2, "#c99b55"); // quadro
      rect(w * 0.74, floor - h * 0.2, w * 0.22, h * 0.2, "#9a5b2a"); // mobile
    }
    if (kind === "city") {
      rect(0, 0, w, floor, "#cfe8fa", false);
      for (let x = -10; x < w;) {
        const bw = 60 + r() * 70, bh = h * (0.25 + r() * 0.45);
        rect(x, floor - bh, bw, bh, ["#9aa6b8", "#b9a892", "#8f9b8c"][Math.floor(r() * 3)]);
        for (let y = floor - bh + 14; y < floor - 24; y += 30)
          for (let wx = x + 12; wx < x + bw - 16; wx += 26) rect(wx, y, 12, 16, "#3d4a60", false);
        x += bw + 4;
      }
      rect(0, floor, w, h - floor, "#77777f");
    }
    if (kind === "nature") {
      rect(0, 0, w, floor, "#cdeafc", false);
      ctx.beginPath(); ctx.moveTo(0, floor);
      for (let i = 0; i <= 4; i++) ctx.quadraticCurveTo(w * (i - 0.5) / 4, floor - h * (0.15 + r() * 0.25), w * i / 4, floor - h * r() * 0.08);
      ctx.lineTo(w, floor); ctx.closePath();
      ctx.fillStyle = ink(ctx, "#8cbf6a", style); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#111"; ctx.stroke();
      rect(0, floor, w, h - floor, "#5f9a4a");
    }
    if (kind === "speed" || kind === "focus") {
      ctx.strokeStyle = "#111";
      if (kind === "speed") for (let i = 0; i < 70; i++) {
        const y = r() * h, x = r() * w;
        ctx.lineWidth = 0.6 + r() * 2.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w * (0.2 + r() * 0.5), y); ctx.stroke();
      } else for (let i = 0; i < 90; i++) { // linee che convergono al centro
        const a = r() * Math.PI * 2, far = Math.hypot(w, h), near = 0.3 + r() * 0.15, half = 0.004 + r() * 0.012;
        ctx.beginPath();
        ctx.moveTo(w / 2 + Math.cos(a) * w * near, h / 2 + Math.sin(a) * h * near);
        ctx.lineTo(w / 2 + Math.cos(a - half) * far, h / 2 + Math.sin(a - half) * far);
        ctx.lineTo(w / 2 + Math.cos(a + half) * far, h / 2 + Math.sin(a + half) * far);
        ctx.fillStyle = "#111"; ctx.fill();
      }
    }
  };
})();
