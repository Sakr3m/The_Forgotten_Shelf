// Personaggi 2D disegnati dal codice: tutto nasce da un seed (un numero). Stesso seed = stesso personaggio.
(function () {
  function rng(seed) { // mulberry32
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // quante scelte ha ogni pezzo
  const PARTS = { face: 4, hair: 8, eyes: 4, outfit: 5, extra: 6, build: 3, height: 3, skin: 5, hairColor: 8, topColor: 8, lowColor: 5 };
  const SKIN = ["#ffe0c4", "#f4c9a0", "#d9a273", "#a8714a", "#6f4730"];
  const HAIR = ["#1d1a1a", "#5a3320", "#9a5b2a", "#e3b85a", "#b53a2c", "#e8e4dc", "#3d5a8c", "#c86a9a"];
  const TOP = ["#c0392b", "#2c6fbb", "#2e8b57", "#e0a100", "#6c4a9e", "#f2f2f2", "#333333", "#e8743b"];
  const LOW = ["#2b3a55", "#222222", "#7a6a50", "#4f6b4a", "#8a2f3a"];

  // ogni pezzo ha il suo sorteggio: cambiarne uno a mano non sposta gli altri
  function build(seed, extraSteps) {
    const r = rng(seed), c = {};
    for (const k of Object.keys(PARTS)) c[k] = (Math.floor(r() * PARTS[k]) + (extraSteps[k] || 0)) % PARTS[k];
    return c;
  }

  // posa: per ogni braccio [omero, avambraccio] in gradi (0 = giù, 90 = in fuori, 180 = su); gambe [sinistra, destra]
  const POSES = {
    stand: { l: [10, 4], r: [10, 4], legs: [4, 4] },
    wave:  { l: [10, 4], r: [110, 185], legs: [4, 4] },
    hips:  { l: [48, -50], r: [48, -50], legs: [9, 9] },
    point: { l: [10, 4], r: [92, 92], legs: [7, 7] },
    cross: { l: [22, -100], r: [22, -112], legs: [6, 6] },
    cheer: { l: [130, 168], r: [130, 168], legs: [14, 14] }
  };

  let tones = null;
  function tone(ctx, size, radius) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, size, size);
    g.fillStyle = "#000";
    for (const [x, y] of [[0, 0], [size, 0], [0, size], [size, size], [size / 2, size / 2]]) {
      g.beginPath(); g.arc(x, y, radius, 0, 7); g.fill();
    }
    return ctx.createPattern(c, "repeat");
  }

  // Colore secondo lo stile: in manga diventa bianco, retino chiaro, retino scuro o nero
  function ink(ctx, color, style) {
    if (style !== "manga") return color;
    const n = parseInt(color.slice(1), 16);
    const lum = (n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114;
    if (lum > 190) return "#fff";
    if (lum < 55) return "#161616";
    tones = tones || { light: tone(ctx, 7, 1.1), dark: tone(ctx, 6, 1.9) };
    const p = lum > 120 ? tones.light : tones.dark;
    p.setTransform(ctx.getTransform().inverse()); // i puntini restano della stessa misura a ogni zoom
    return p;
  }

  // Disegna il personaggio con i piedi in (0, 0). Restituisce l'altezza del centro della testa (negativa).
  function draw(ctx, c, state, style, scale) {
    const lw = (style === "comic" ? 4.5 : 3) / scale;
    const skin = SKIN[c.skin], hair = HAIR[c.hairColor], top = TOP[c.topColor], low = LOW[c.lowColor];
    const pose = POSES[state.pose] || POSES.stand;
    const k = [0.92, 1, 1.08][c.height], w = [0.86, 1, 1.18][c.build];
    const look = state.look || 0;
    ctx.save();
    ctx.scale(k, k);
    ctx.lineJoin = ctx.lineCap = "round";

    const shape = (color, path) => {
      ctx.beginPath(); path();
      ctx.fillStyle = ink(ctx, color, style); ctx.fill();
      ctx.lineWidth = lw; ctx.strokeStyle = "#111"; ctx.stroke();
    };
    const limb = (pts, width, color) => {
      const path = () => { ctx.beginPath(); pts.forEach((p, i) => ctx[i ? "lineTo" : "moveTo"](p[0], p[1])); };
      path(); ctx.lineWidth = width + lw * 2; ctx.strokeStyle = "#111"; ctx.stroke();
      path(); ctx.lineWidth = width; ctx.strokeStyle = ink(ctx, color, style); ctx.stroke();
    };
    const line = (pts, width) => {
      ctx.beginPath(); pts.forEach((p, i) => ctx[i ? "lineTo" : "moveTo"](p[0], p[1]));
      ctx.lineWidth = width || lw; ctx.strokeStyle = "#111"; ctx.stroke();
    };
    const joint = (from, side, deg, len) => {
      const a = deg * Math.PI / 180;
      return [from[0] + side * Math.sin(a) * len, from[1] + Math.cos(a) * len];
    };

    const hy = -332, R = 48;
    const fw = [R * 0.92, R, R * 0.86, R * 0.96][c.face];

    // capelli dietro
    if (c.hair === 1 || c.hair === 5) shape(hair, () => { ctx.moveTo(-fw - 8, hy); ctx.quadraticCurveTo(-fw - 22, hy + 110, -30, hy + 105); ctx.lineTo(30, hy + 105); ctx.quadraticCurveTo(fw + 22, hy + 110, fw + 8, hy); ctx.arc(0, hy, fw + 8, 0, Math.PI, true); });
    if (c.hair === 3) shape(hair, () => ctx.ellipse(-look * 26, hy + 30, 22, 68, -0.25, 0, 7));
    if (c.hair === 6) for (const s of [-1, 1]) shape(hair, () => ctx.ellipse(s * (fw + 18), hy + 34, 17, 48, -s * 0.35, 0, 7));

    // gambe e scarpe
    const dress = c.outfit === 4;
    [-1, 1].forEach((s, i) => {
      const hip = [s * 17 * w, -162], knee = joint(hip, s, pose.legs[i], 78), foot = joint(knee, s, pose.legs[i] * 0.4, 78);
      limb([hip, knee, foot], 24 * w, dress || c.outfit === 0 ? skin : low);
      if (c.outfit === 0) limb([hip, knee], 27 * w, low); // pantaloncini
      shape("#2a2a2a", () => ctx.ellipse(foot[0] + s * 7 + look * 6, foot[1] + 4, 20, 10, 0, 0, 7));
    });

    // collo e busto
    limb([[0, -288], [0, -262]], 22, skin);
    const sw = 38 * w;
    shape(top, () => {
      ctx.moveTo(-sw, -266); ctx.quadraticCurveTo(0, -282, sw, -266);
      if (dress) { ctx.lineTo(30 * w, -186); ctx.lineTo(58 * w, -96); ctx.quadraticCurveTo(0, -78, -58 * w, -96); ctx.lineTo(-30 * w, -186); }
      else { ctx.lineTo(31 * w, -158); ctx.quadraticCurveTo(0, -150, -31 * w, -158); }
      ctx.closePath();
    });
    if (c.outfit === 1) { line([[-18, -272], [-12, -240]]); line([[18, -272], [12, -240]]); line([[-22 * w, -180], [-14, -198], [14, -198], [22 * w, -180]]); } // felpa
    if (c.outfit === 2) { line([[-16, -270], [0, -232], [16, -270]]); line([[0, -232], [0, -156]]); } // giacca
    if (c.outfit === 3) { line([[-20, -272], [0, -258], [20, -272]]); for (const y of [-238, -216, -194]) line([[0, y], [0, y + 1]], lw * 2); } // camicia

    // braccia
    const arm = (s, a) => {
      const sh = [s * (sw - 6), -256], el = joint(sh, s, a[0], 56), hand = joint(el, s, a[1], 54);
      limb([sh, el, hand], 17 * w, c.outfit === 0 || dress || c.outfit === 3 ? skin : top);
      if (c.outfit === 0 || dress || c.outfit === 3) limb([sh, joint(sh, s, a[0], 30)], 21 * w, top);
      shape(skin, () => ctx.arc(hand[0], hand[1], 11, 0, 7));
    };
    arm(-1, pose.l); arm(1, pose.r);

    // testa
    for (const s of [-1, 1]) shape(skin, () => ctx.ellipse(s * fw, hy + 6, 8, 12, 0, 0, 7));
    shape(skin, () => {
      const chin = [1, 0.95, 1.18, 1.05][c.face];
      ctx.moveTo(-fw, hy);
      ctx.bezierCurveTo(-fw, hy - R * 1.3, fw, hy - R * 1.3, fw, hy);
      if (c.face === 3) { ctx.quadraticCurveTo(fw, hy + R, 16, hy + R * chin); ctx.lineTo(-16, hy + R * chin); ctx.quadraticCurveTo(-fw, hy + R, -fw, hy); }
      else { ctx.quadraticCurveTo(fw * 0.9, hy + R * 0.8, 0, hy + R * chin); ctx.quadraticCurveTo(-fw * 0.9, hy + R * 0.8, -fw, hy); }
    });

    // viso
    const dx = look * 11, ey = hy + 4, mood = state.mood || "neutral";
    const er = [[7, 9], [9, 11], [8, 5], [5, 6]][c.eyes];
    for (const s of [-1, 1]) {
      const x = dx + s * 18;
      if (mood === "happy") { ctx.beginPath(); ctx.arc(x, ey + 3, 9, Math.PI * 1.1, Math.PI * 1.9); ctx.lineWidth = lw * 1.4; ctx.stroke(); }
      else {
        const big = mood === "surprised" ? 1.3 : 1;
        shape("#ffffff", () => ctx.ellipse(x, ey, er[0] * big, er[1] * big, 0, 0, 7));
        ctx.beginPath(); ctx.arc(x + look * 2, ey + 1, Math.min(er[0], er[1]) * (mood === "surprised" ? 0.45 : 0.7), 0, 7); ctx.fillStyle = "#111"; ctx.fill();
      }
      const lift = mood === "surprised" ? -8 : 0;
      const inner = mood === "angry" ? 7 : mood === "sad" ? -7 : 0;
      line([[x + s * 10, ey - 17 + lift - inner / 2], [x - s * 8, ey - 17 + lift + inner]], lw * 1.5);
    }
    line([[dx + look * 4, ey + 8], [dx + look * 9 + 4, ey + 17], [dx + look * 4, ey + 18]]);
    const my = hy + 32;
    if (mood === "happy") shape("#8a2f3a", () => { ctx.moveTo(dx - 14, my - 3); ctx.quadraticCurveTo(dx, my + 20, dx + 14, my - 3); ctx.closePath(); });
    else if (mood === "surprised") shape("#8a2f3a", () => ctx.ellipse(dx, my + 3, 7, 10, 0, 0, 7));
    else {
      const bend = mood === "sad" ? -8 : mood === "angry" ? -4 : 2;
      ctx.beginPath(); ctx.moveTo(dx - 11, my); ctx.quadraticCurveTo(dx, my + bend, dx + 11, my); ctx.lineWidth = lw * 1.2; ctx.stroke();
    }

    // accessori
    if (c.extra === 1) { for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(dx + s * 18, ey, 14, 0, 7); ctx.lineWidth = lw * 1.2; ctx.stroke(); } line([[dx - 4, ey], [dx + 4, ey]]); }
    if (c.extra === 2) { line([[dx + 14, ey - 30], [dx + 28, ey + 24]], lw * 1.2); line([[dx + 17, ey - 6], [dx + 27, ey - 10]]); }
    if (c.extra === 3) for (const s of [-1, 1]) for (const [ox, oy] of [[0, 0], [7, 3], [3, -4]]) line([[dx + s * (22 + ox), ey + 17 + oy], [dx + s * (22 + ox), ey + 18 + oy]]);
    if (c.extra === 4) shape(hair, () => { ctx.moveTo(-fw + 4, hy + 16); ctx.quadraticCurveTo(0, hy + R * 1.9, fw - 4, hy + 16); ctx.quadraticCurveTo(dx, hy + 66, -fw + 4, hy + 16); });

    // capelli davanti
    const cap = (bottom) => shape(hair, () => { ctx.moveTo(-fw - 4, hy + 2); ctx.bezierCurveTo(-fw - 8, hy - R * 1.6, fw + 8, hy - R * 1.6, fw + 4, hy + 2); bottom(); ctx.closePath(); });
    if (c.hair === 0) cap(() => { ctx.quadraticCurveTo(fw - 10, hy - 34, 0, hy - 30); ctx.quadraticCurveTo(-fw + 10, hy - 34, -fw - 4, hy + 2); });
    if (c.hair === 1 || c.hair === 6) cap(() => { ctx.quadraticCurveTo(fw - 20, hy - 14, 22, hy - 28); ctx.quadraticCurveTo(0, hy - 10, -26, hy - 24); ctx.quadraticCurveTo(-fw + 8, hy - 20, -fw - 4, hy + 2); });
    if (c.hair === 2) cap(() => { for (const [x, y] of [[34, -36], [20, -14], [8, -36], [-8, -12], [-18, -36], [-34, -16]]) ctx.lineTo(x, hy + y); });
    if (c.hair === 3) cap(() => ctx.bezierCurveTo(10, hy - 46, -20, hy - 20, -fw - 4, hy + 2));
    if (c.hair === 4) { // cresta
      shape(hair, () => { ctx.moveTo(-20, hy - 40); for (const [x, y] of [[-30, -92], [-8, -70], [2, -106], [14, -70], [34, -90], [22, -40]]) ctx.lineTo(x, hy + y); ctx.closePath(); });
    }
    if (c.hair === 5) cap(() => { ctx.lineTo(fw - 6, hy - 22); ctx.lineTo(-fw + 6, hy - 22); ctx.lineTo(-fw - 4, hy + 2); });
    if (c.hair === 7) for (const [x, y, r] of [[-40, -20, 19], [-30, -46, 22], [-4, -58, 25], [24, -50, 23], [42, -24, 19]]) shape(hair, () => ctx.arc(x, hy + y, r, 0, 7));

    if (c.extra === 5) { // berretto
      shape(top, () => { ctx.moveTo(-fw - 6, hy - 24); ctx.bezierCurveTo(-fw, hy - 92, fw, hy - 92, fw + 6, hy - 24); ctx.closePath(); });
      shape(top, () => ctx.ellipse(look * 30, hy - 24, fw * (look ? 0.8 : 1.1), 8, 0, 0, 7));
    }
    ctx.restore();
    return hy * k;
  }

  window.PV_CHARACTER = { build, draw, ink, rng };
})();
