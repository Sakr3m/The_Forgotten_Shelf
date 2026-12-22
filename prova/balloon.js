// Balloon: la codina punta verso la testa di chi parla. Restituisce l'ingombro, per poterlo trascinare.
(function () {
  function wrap(ctx, text, max) {
    const lines = [""];
    for (const word of text.split(/\s+/)) {
      const last = lines[lines.length - 1];
      const next = last ? last + " " + word : word;
      if (last && ctx.measureText(next).width > max) lines.push(word);
      else lines[lines.length - 1] = next;
    }
    return lines;
  }

  window.PV_BALLOON = function (ctx, kind, text, x, y, head) {
    if (kind === "none" || !text.trim()) return null;
    ctx.save();
    ctx.font = (kind === "shout" ? "700 26px " : "700 21px ") + '"Cormorant Garamond", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const lines = wrap(ctx, text, 190);
    const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
    const rx = tw * 0.6 + 22, ry = lines.length * 13 + 20;
    ctx.fillStyle = "#fff"; ctx.strokeStyle = "#111"; ctx.lineWidth = 3;

    const a = Math.atan2(head.y - y, head.x - x);
    const edge = (off) => [x + Math.cos(a + off) * rx * 0.96, y + Math.sin(a + off) * ry * 0.96];
    const tip = [x + Math.cos(a) * (rx + 34), y + Math.sin(a) * (ry + 34)];

    ctx.beginPath();
    if (kind === "shout") {
      for (let i = 0; i < 28; i++) {
        const t = i / 28 * Math.PI * 2, k = i % 2 ? 1 : 1.3;
        ctx[i ? "lineTo" : "moveTo"](x + Math.cos(t) * rx * k, y + Math.sin(t) * ry * k);
      }
      ctx.closePath();
    } else ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    if (kind === "say") {
      const p = edge(-0.25), q = edge(0.25);
      ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...tip); ctx.lineTo(...q); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, y, rx - 1.5, ry - 1.5, 0, 0, Math.PI * 2); ctx.fill(); // copre l'attaccatura
    }
    if (kind === "think") {
      for (const [d, rr] of [[12, 8], [30, 5]]) {
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * (rx + d), y + Math.sin(a) * (ry + d), rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    ctx.fillStyle = "#111";
    lines.forEach((l, i) => ctx.fillText(l, x, y + (i - (lines.length - 1) / 2) * 25));
    ctx.restore();
    return { x, y, rx: rx * 1.15, ry: ry * 1.15 };
  };
})();
