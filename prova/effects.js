// Effetti, onomatopee e balloon.
(function () {
  const EFFECTS = { none: "Nessuno", speed: "Linee di velocità", focus: "Concentrazione", impact: "Impatto", debris: "Detriti e polvere", dark: "Atmosfera cupa" };
  const BALLOONS = { speech: "Parlato", shout: "Urlo", thought: "Pensiero", caption: "Didascalia" };
  const FONT = '"Comic Neue", "Comic Sans MS", "Trebuchet MS", sans-serif';

  // back = dietro ai personaggi, front = davanti
  function draw(ctx, W, H, kind, seed, layer, at) {
    const r = window.PV_CHARACTER.rng(seed * 13 + 1);
    const [cx, cy] = at || [W / 2, H / 2];
    const far = Math.hypot(W, H);
    const wedge = (a, from, half) => { ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * from, cy + Math.sin(a) * from); ctx.lineTo(cx + Math.cos(a - half) * far, cy + Math.sin(a - half) * far); ctx.lineTo(cx + Math.cos(a + half) * far, cy + Math.sin(a + half) * far); ctx.fill(); };
    ctx.save();
    ctx.fillStyle = "#111";
    if (kind === "speed" && layer === "back") for (let i = 0; i < 90; i++) { const y = r() * H, x = r() * W - W * 0.3, len = W * (0.3 + r() * 0.7), t = 0.6 + r() * 2.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y - t); ctx.lineTo(x + len, y + t); ctx.fill(); }
    if (kind === "focus" && layer === "back") for (let i = 0; i < 130; i++) wedge(i / 130 * 6.283 + r() * 0.04, Math.min(W, H) * (0.34 + r() * 0.2), 0.003 + r() * 0.008);
    if (kind === "impact" && layer === "back") {
      for (let i = 0; i < 60; i++) wedge(i / 60 * 6.283 + r() * 0.08, Math.min(W, H) * (0.25 + r() * 0.1), 0.01 + r() * 0.025);
      ctx.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, d = Math.min(W, H) * (i % 2 ? 0.22 : 0.34 + r() * 0.1); ctx.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); }
      ctx.closePath(); ctx.fillStyle = "#fff"; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = "#111"; ctx.stroke();
    }
    if (kind === "debris" && layer === "front") {
      for (let i = 0; i < 12; i++) { const x = r() * W, y = H - r() * H * 0.14, s = 18 + r() * 40; ctx.beginPath(); ctx.arc(x, y + 10, s, 0, 7); ctx.fillStyle = "#fff"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#111"; ctx.stroke(); }
      ctx.fillStyle = "#111";
      for (let i = 0; i < 45; i++) { const x = r() * W, y = H - r() * r() * H * 0.7, s = 3 + r() * 13; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s, y - s * r()); ctx.lineTo(x + s * r(), y + s); ctx.fill(); }
    }
    if (kind === "dark" && layer === "back") {
      const g = ctx.createRadialGradient(cx, cy, Math.min(W, H) * 0.2, cx, cy, far * 0.62);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.85)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  // onomatopea: restituisce il rettangolo per trascinarla
  function sfx(ctx, o, color) {
    ctx.save();
    ctx.translate(o.x, o.y); ctx.rotate(o.rot * Math.PI / 180);
    ctx.font = `italic 900 ${o.size}px Impact, "Arial Black", sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    ctx.lineWidth = o.size * 0.24; ctx.strokeStyle = "#111"; ctx.strokeText(o.text, 0, 0);
    ctx.lineWidth = o.size * 0.11; ctx.strokeStyle = color ? "#d7322b" : "#fff"; ctx.strokeText(o.text, 0, 0);
    ctx.fillStyle = color ? "#ffd83d" : "#111"; ctx.fillText(o.text, 0, 0);
    const w = ctx.measureText(o.text).width;
    ctx.restore();
    return [o.x - w / 2, o.y - o.size / 2, w, o.size];
  }

  // balloon: centro in (x, y), coda verso tail (la testa di chi parla)
  function balloon(ctx, b, tail) {
    ctx.save();
    ctx.font = `700 24px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const lines = [""];
    for (const word of (b.text || "…").split(/\s+/)) {
      const test = (lines[lines.length - 1] + " " + word).trim();
      if (ctx.measureText(test).width > 230 && lines[lines.length - 1]) lines.push(word); else lines[lines.length - 1] = test;
    }
    const tw = Math.max(...lines.map((l) => ctx.measureText(l).width)), th = lines.length * 29;
    const rx = tw * 0.62 + 30, ry = th * 0.7 + 24;
    const { x, y } = b;
    ctx.lineWidth = 3; ctx.strokeStyle = "#111"; ctx.fillStyle = "#fff"; ctx.lineJoin = "round";
    const fs = () => { ctx.fill(); ctx.stroke(); };
    if (b.type === "caption") { ctx.beginPath(); ctx.rect(x - tw / 2 - 18, y - th / 2 - 12, tw + 36, th + 24); fs(); }
    else {
      const a = tail ? Math.atan2(tail[1] - y, tail[0] - x) : Math.PI / 2;
      const edge = (an) => [x + Math.cos(an) * rx, y + Math.sin(an) * ry];
      const tip = () => { const e = edge(a), len = Math.min(70, Math.hypot(tail[0] - e[0], tail[1] - e[1]) * 0.6); return [e[0] + Math.cos(a) * len, e[1] + Math.sin(a) * len]; };
      ctx.beginPath();
      if (b.type === "shout") for (let i = 0; i < 30; i++) { const an = i / 30 * 6.283, m = i % 2 ? 1 : 1.3; ctx.lineTo(x + Math.cos(an) * rx * m, y + Math.sin(an) * ry * m); }
      else ctx.ellipse(x, y, rx, ry, 0, 0, 7);
      ctx.closePath(); fs();
      if (tail && b.type !== "thought") {
        const p = edge(a - 0.2), q = edge(a + 0.2), t = tip();
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(t[0], t[1]); ctx.lineTo(q[0], q[1]); ctx.fill();
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(t[0], t[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
      }
      if (tail && b.type === "thought") { const e = edge(a); [[18, 11], [38, 7], [54, 4]].forEach(([d, rad]) => { ctx.beginPath(); ctx.arc(e[0] + Math.cos(a) * d, e[1] + Math.sin(a) * d, rad, 0, 7); fs(); }); }
    }
    ctx.fillStyle = "#111";
    lines.forEach((l, i) => ctx.fillText(l, x, y - th / 2 + 15 + i * 29));
    ctx.restore();
    return [x - rx, y - ry, rx * 2, ry * 2];
  }

  window.PV_EFFECTS = { EFFECTS, BALLOONS, draw, sfx, balloon };
})();
