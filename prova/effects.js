// Effetti che trasformano il disegno 3D in vignetta: contorni a china, retino (manga), colori piatti (comic), balloon.

export function stylize(ctx, width, height, style) {
  const img = ctx.getImageData(0, 0, width, height);
  if (style === "color") return;
  const d = img.data;
  const lum = new Float32Array(width * height);
  for (let i = 0, p = 0; p < lum.length; i += 4, p++) lum[p] = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x, i = p * 4;
      // contorno: salto di luminosità con i vicini
      const edge = x && y && x < width - 1 && y < height - 1 &&
        Math.abs(lum[p + 1] - lum[p - 1]) + Math.abs(lum[p + width] - lum[p - width]) > (style === "manga" ? 42 : 60);
      if (edge) { d[i] = d[i + 1] = d[i + 2] = 15; continue; }
      if (style === "manga") {
        let v = 255;
        if (lum[p] < 70) v = 20;
        else if (lum[p] < 185) {
          // retino a punti inclinato di 45 gradi: più scuro il tono, più grandi i punti
          const u = ((x + y) % 6) - 2.5, w = ((x - y + 6000) % 6) - 2.5;
          const r = 0.8 + (185 - lum[p]) / 115 * 2.4;
          v = u * u + w * w < r * r ? 40 : 255;
        }
        d[i] = d[i + 1] = d[i + 2] = v;
      } else {
        // toni a gradini sulla sola luminosità (le tinte restano quelle), colori un po' più carichi
        const step = Math.min(255, Math.round(lum[p] / 48) * 48);
        for (let c = 0; c < 3; c++) {
          const sat = lum[p] + (d[i + c] - lum[p]) * 1.3;
          d[i + c] = lum[p] > 240 ? 255 : sat * step / Math.max(1, lum[p]);
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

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

// Disegna il balloon centrato in (x, y) e restituisce il suo ingombro, per poterlo trascinare
export function balloon(ctx, kind, text, x, y) {
  if (kind === "none" || !text.trim()) return null;
  ctx.save();
  ctx.font = (kind === "shout" ? "700 28px " : "700 22px ") + '"Cormorant Garamond", serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lines = wrap(ctx, text, 210);
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const rx = w / 2 * 1.2 + 25, ry = lines.length * 13 + 24;
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (kind === "shout") {
    for (let i = 0; i < 28; i++) {
      const a = i / 28 * Math.PI * 2, k = i % 2 ? 1 : 1.3;
      ctx[i ? "lineTo" : "moveTo"](x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k);
    }
    ctx.closePath();
  } else {
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();
  if (kind === "say") { // codina
    ctx.beginPath(); ctx.moveTo(x - 18, y + ry - 4); ctx.lineTo(x - 30, y + ry + 28); ctx.lineTo(x + 8, y + ry - 2);
    ctx.fill(); ctx.stroke();
    ctx.fillRect(x - 16, y + ry - 8, 22, 6);
  }
  if (kind === "think") {
    for (const [dx, dy, r] of [[-22, ry + 12, 9], [-36, ry + 30, 5]]) {
      ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
  ctx.fillStyle = "#000";
  lines.forEach((l, i) => ctx.fillText(l, x, y + (i - (lines.length - 1) / 2) * 26));
  ctx.restore();
  return { x, y, rx: rx * 1.2, ry: ry * 1.2 };
}
