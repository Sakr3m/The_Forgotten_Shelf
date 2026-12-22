// Personaggi a parti: ogni parte ha il suo seme. Stessi semi = stesso personaggio, in qualunque posa.
// Gli stessi semi danno lo stesso personaggio in stile manga, comic o manhwa, di fronte, di tre quarti e di spalle.
// Origine del disegno: fra i piedi; altezza circa 430 unità; guarda a destra.
(function () {
  const PARTS = [["face", "Viso"], ["eyes", "Occhi"], ["hair", "Capelli"], ["body", "Corpo"], ["outfit", "Vestiti"], ["extra", "Dettagli"]];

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
  const newSeed = () => 1000 + Math.floor(Math.random() * 9000);

  // da un seme per parte alle misure del personaggio
  function traits(seeds) {
    const make = (k, i) => rng(seeds[k] * 7919 + i * 104729);
    const span = (r) => (a, b) => a + r() * (b - a);
    const pick = (r) => (n) => Math.floor(r() * n);
    const f = make("face", 1), e = make("eyes", 2), h = make("hair", 3), b = make("body", 4), o = make("outfit", 5), x = make("extra", 6);
    return {
      seeds: { ...seeds },
      face: { w: span(f)(40, 50), chin: span(f)(44, 62), jaw: span(f)(0.35, 1), nose: span(f)(5, 13), mouth: span(f)(9, 15) },
      eyes: { w: span(e)(8, 13), h: span(e)(4, 13), gap: span(e)(17, 21), tilt: span(e)(-0.18, 0.22), iris: span(e)(0.45, 0.85), brow: span(e)(1.2, 2.6), color: pick(e)(6) },
      hair: { style: pick(h)(5), tone: pick(h)(3), spikes: 5 + pick(h)(6), len: span(h)(0, 1), lift: span(h)(8, 40), seed: seeds.hair, color: pick(h)(8) },
      body: { h: span(b)(0.86, 1.1), w: span(b)(0.82, 1.3), legs: span(b)(150, 180), skin: pick(b)(5) },
      outfit: { top: pick(o)(5), low: pick(o)(3), toneTop: pick(o)(4), toneLow: 1 + pick(o)(3), colTop: pick(o)(8), colLow: pick(o)(5) },
      extra: { kind: pick(x)(8) }
    };
  }

  // toni: 0 bianco, 1 retino chiaro, 2 retino scuro, 3 nero
  let dots = null;
  function tone(ctx, n) {
    if (n === 0) return "#fff";
    if (n === 3) return "#1c1c1c";
    if (!dots) dots = [[7, 1.15], [6, 1.85]].map(([size, radius]) => {
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const g = c.getContext("2d");
      g.fillStyle = "#fff"; g.fillRect(0, 0, size, size); g.fillStyle = "#111";
      for (const [x, y] of [[0, 0], [size, 0], [0, size], [size, size], [size / 2, size / 2]]) { g.beginPath(); g.arc(x, y, radius, 0, 7); g.fill(); }
      return ctx.createPattern(c, "repeat");
    });
    dots[n - 1].setTransform(ctx.getTransform().inverse()); // puntini sempre della stessa misura
    return dots[n - 1];
  }

  // angoli in gradi: 0 = giù, 90 = avanti (destra), -90 = indietro, 180 = su. l = lato lontano, r = lato vicino
  const POSES = {
    stand:  { name: "In piedi", al: [-9, -4], ar: [9, 4], ll: [-5, -3], lr: [5, 3] },
    cross:  { name: "Braccia conserte", al: [-20, 100], ar: [24, -100], ll: [-7, -4], lr: [7, 4] },
    hips:   { name: "Mani sui fianchi", al: [-48, 48], ar: [48, -48], ll: [-10, -7], lr: [10, 7] },
    talk:   { name: "Parla", al: [-10, -5], ar: [35, 130], ll: [-5, -3], lr: [6, 3] },
    point:  { name: "Indica", al: [-10, -5], ar: [92, 92], ll: [-9, -6], lr: [10, 6] },
    guard:  { name: "Guardia", al: [30, 145], ar: [65, 150], ll: [-30, -8], lr: [35, 0], lean: 6, drop: 14 },
    punch:  { name: "Pugno", al: [-60, -110], ar: [95, 92], ll: [-42, -28], lr: [45, -4], lean: 17, drop: 20 },
    kick:   { name: "Calcio", al: [-70, -30], ar: [-35, 40], ll: [-14, -4], lr: [100, 96], lean: -20 },
    run:    { name: "Corsa", al: [60, 140], ar: [-65, 10], ll: [50, 5], lr: [-30, -95], lean: 20, lift: 14 },
    jump:   { name: "Salto", al: [-120, -150], ar: [140, 165], ll: [20, -70], lr: [70, -25], lift: 85 },
    hit:    { name: "Colpito", al: [-100, -130], ar: [-75, -45], ll: [20, 45], lr: [55, 30], lean: -30, lift: 30 },
    kneel:  { name: "In ginocchio", al: [5, 20], ar: [40, 20], ll: [-5, -95], lr: [85, 0], lean: 16, drop: 72 }
  };
  const MOODS = { neutral: "Neutro", happy: "Felice", angry: "Arrabbiato", shout: "Urla", sad: "Triste", surprised: "Sorpreso", grit: "Stringe i denti", closed: "Occhi chiusi" };

  // ogni stile cambia proporzioni, tratto, colore e ombre; il personaggio resta lo stesso
  const STYLES = {
    manga:  { name: "Manga",  color: false, line: 2.6, head: 1,    width: 1,    legs: 1,    eyeW: 1,    eyeH: 1,    jaw: 0,    chin: 0 },
    comic:  { name: "Comic",  color: true,  line: 3.8, head: 0.84, width: 1.2,  legs: 1.08, eyeW: 0.78, eyeH: 0.62, jaw: 0.4,  chin: 5, shade: "rgba(20,10,40,0.34)", blur: 0 },
    manhwa: { name: "Manhwa", color: true,  line: 1.7, head: 0.86, width: 0.9,  legs: 1.2,  eyeW: 0.98, eyeH: 0.8,  jaw: -0.2, chin: 7, shade: "rgba(120,60,110,0.22)", blur: 4 },
    peeps:  { name: "Open Peeps (disegnato)", color: false, drawn: true }
  };
  const VIEWS = { front: "Fronte", side: "Tre quarti", back: "Retro" };
  const SKIN = ["#ffe3c9", "#f6cba3", "#dca577", "#ab744c", "#74492f"];
  const HAIR = ["#22201f", "#5b3421", "#9b5c2b", "#e6bc5c", "#b93b2b", "#e9e5dd", "#40609a", "#c86b9b"];
  const TOPS = ["#c0392b", "#2c6fbb", "#2e8b57", "#e0a100", "#6c4a9e", "#f2f2f2", "#38383f", "#e8743b"];
  const LOWS = ["#2b3a55", "#26262a", "#7a6a50", "#4f6b4a", "#8a2f3a"];
  const IRIS = ["#4a2c17", "#2b6cb0", "#2f855a", "#8b5cf6", "#c05621", "#4a5568"];

  const vec = (from, deg, len) => { const a = deg * Math.PI / 180; return [from[0] + Math.sin(a) * len, from[1] + Math.cos(a) * len]; };

  // t = traits(semi); o = { pose, mood, view, style, px }. px = pixel per unità (serve allo spessore delle linee)
  function draw(ctx, t, o) {
    if (o.style === "peeps") return window.PV_PEEPS_STYLE.draw(ctx, t, o); // pezzi disegnati: vedi peeps.js
    const P = POSES[o.pose] || POSES.stand, mood = o.mood || "neutral";
    const st = STYLES[o.style] || STYLES.manga;
    const view = VIEWS[o.view] ? o.view : "side", back = view === "back", front = view === "front";
    const lw = st.line / (o.px || 1);
    const w = t.body.w * st.width, L = t.body.legs * st.legs;
    ctx.save();
    ctx.scale(t.body.h * (back ? -1 : 1), t.body.h); // di spalle destra e sinistra si scambiano
    ctx.lineJoin = ctx.lineCap = "round";

    // il colore di ogni materiale: retini in manga, tinte piene altrimenti
    const hairTone = t.hair.tone === 0 ? 0 : t.hair.tone === 1 ? 2 : 3;
    const MONO = { skin: 0, hair: hairTone, top: t.outfit.toneTop, low: t.outfit.toneLow, shoe: 3, white: 0, mouth: 3, band: 3, patch: 2 };
    const FULL = { skin: SKIN[t.body.skin], hair: HAIR[t.hair.color], top: TOPS[t.outfit.colTop], low: LOWS[t.outfit.colLow], shoe: "#2b2b30", white: "#fff", mouth: "#7a2233", band: TOPS[(t.outfit.colTop + 3) % TOPS.length], patch: "#e9c9a0" };
    const fillOf = (m) => st.color ? FULL[m] : tone(ctx, MONO[m]);
    // ombra a mezzaluna sul lato opposto alla luce, ritagliata dentro la forma
    const shade = (m, path) => {
      if (!st.color || m === "white" || m === "mouth") return;
      ctx.save(); ctx.beginPath(); path(); ctx.clip();
      ctx.beginPath();
      ctx.save(); ctx.translate(8, -6); path(); ctx.restore();
      ctx.closePath(); ctx.rect(-3000, -3000, 6000, 6000);
      if (st.blur) ctx.filter = `blur(${st.blur}px)`;
      ctx.fillStyle = st.shade; ctx.fill("evenodd"); ctx.restore();
    };

    const stroke = (width) => { ctx.lineWidth = width || lw; ctx.strokeStyle = "#111"; ctx.stroke(); };
    const shape = (m, path) => { ctx.beginPath(); path(); ctx.fillStyle = fillOf(m); ctx.fill(); shade(m, path); ctx.beginPath(); path(); stroke(); };
    const line = (pts, width) => { ctx.beginPath(); pts.forEach((p, i) => ctx[i ? "lineTo" : "moveTo"](p[0], p[1])); stroke(width); };
    // arto affusolato: prima tutti i contorni, poi i riempimenti, così le giunture non si vedono
    const capsule = (a, b, ra, rb) => {
      const an = Math.atan2(b[1] - a[1], b[0] - a[0]);
      ctx.moveTo(a[0] + Math.cos(an + Math.PI / 2) * ra, a[1] + Math.sin(an + Math.PI / 2) * ra);
      ctx.arc(a[0], a[1], ra, an + Math.PI / 2, an + Math.PI * 1.5);
      ctx.arc(b[0], b[1], rb, an - Math.PI / 2, an + Math.PI / 2);
      ctx.closePath();
    };
    const limb = (segs, m) => {
      for (const s of segs) { ctx.beginPath(); capsule(...s); stroke(lw * 2); }
      for (const s of segs) { ctx.beginPath(); capsule(...s); ctx.fillStyle = fillOf(m); ctx.fill(); shade(m, () => capsule(...s)); }
    };

    // bacino: l'altezza dipende dalla posa
    const hip = [0, -(2 * L * 0.5 + 12) + (P.drop || 0) - (P.lift || 0)];
    const lean = P.lean || 0;
    const up = (len) => vec(hip, 180 - lean, len);
    const chest = up(98), neck = up(112), head = up(160);
    const skin = "skin", top = "top", low = "low", kind = t.outfit.top;
    const thigh = L * 0.5, shin = L * 0.5;

    const leg = (side, a) => {
      const from = [hip[0] + side * 13 * w, hip[1]], knee = vec(from, a[0], thigh), foot = vec(knee, a[1], shin);
      const short = t.outfit.low === 1, wide = t.outfit.low === 2;
      limb([[from, knee, 17 * w, 11 * w], [knee, foot, 11 * w, wide ? 17 * w : 7]], short ? skin : low);
      if (short) limb([[from, vec(from, a[0], thigh * 0.72), 19 * w, 15 * w]], low);
      const toe = view === "side" ? 9 : side * 4; // di fronte e di spalle i piedi puntano in fuori
      shape("shoe", () => ctx.ellipse(foot[0] + toe, foot[1] + 3, view === "side" ? 20 : 14, 10, a[1] > 60 ? -1.2 : 0, 0, 7));
    };
    const sleeve = kind === 0 ? 0.45 : kind === 4 ? 0 : 1;
    const arm = (side, a) => {
      const from = [chest[0] + side * 30 * w, chest[1] + 11], el = vec(from, a[0], 57), hand = vec(el, a[1], 54);
      limb([[from, el, 10 * w, 8 * w], [el, hand, 8 * w, 6]], sleeve === 1 ? top : skin);
      if (sleeve && sleeve < 1) limb([[from, vec(from, a[0], 57 * sleeve), 11 * w, 10 * w]], top);
      shape(skin, () => ctx.arc(hand[0], hand[1], 10, 0, 7));
      if (!back) line([[hand[0] - 2, hand[1] - 6], [hand[0] + 7, hand[1] - 1]]);
    };

    const hw = t.face.w;
    const hairBack = () => {
      const H = t.hair, n = "hair";
      if (H.style === 1) shape(n, () => { // lunghi
        const end = head[1] + 70 + H.len * 80;
        ctx.moveTo(head[0] - hw - 6, head[1] - 10);
        ctx.quadraticCurveTo(head[0] - hw - 30, head[1] + 60, head[0] - hw - 12, end);
        for (let i = 1; i <= 6; i++) ctx.lineTo(head[0] - hw - 12 + i * (hw * 2 + 8) / 6, end + (i % 2 ? 16 : -4));
        ctx.quadraticCurveTo(head[0] + hw + 26, head[1] + 40, head[0] + hw + 6, head[1] - 10);
        ctx.closePath();
      });
      if (H.style === 3) shape(n, () => { // coda
        const x = head[0] - hw, y = head[1] - 28;
        ctx.moveTo(x + 6, y - 6); ctx.bezierCurveTo(x - 58, y - 10, x - 30, y + 60, x - 52 - H.len * 20, y + 90 + H.len * 40);
        ctx.bezierCurveTo(x - 6, y + 66, x - 18, y + 26, x + 6, y + 14); ctx.closePath();
      });
    };

    // tutto ciò che sta sulla testa si ridimensiona con lo stile, facendo perno sul collo
    const onHead = (fn) => { ctx.save(); ctx.translate(neck[0], neck[1]); ctx.scale(st.head, st.head); ctx.translate(-neck[0], -neck[1]); fn(); ctx.restore(); };
    if (!back) onHead(hairBack);
    arm(-1, P.al);
    if (back) arm(1, P.ar);
    leg(-1, P.ll);
    leg(1, P.lr);

    // busto
    limb([[neck, head, 11 * st.width, 11 * st.width]], skin);
    const s = 37 * w, wa = 24 * w;
    const at = (base, x, y) => [base[0] + x, base[1] + y];
    const dress = kind === 4;
    shape(top, () => {
      ctx.moveTo(...at(chest, -s, 0)); ctx.quadraticCurveTo(...at(neck, 0, -2), ...at(chest, s, 0));
      ctx.lineTo(...at(hip, wa, -8));
      if (dress) { ctx.lineTo(...at(hip, 56 * w, 78)); ctx.quadraticCurveTo(...at(hip, 0, 96), ...at(hip, -56 * w, 78)); }
      else ctx.quadraticCurveTo(...at(hip, 0, 14), ...at(hip, -wa, -8));
      if (dress) ctx.lineTo(...at(hip, -wa, -8));
      ctx.closePath();
    });
    if (!back && kind === 1) { line([at(chest, -15, -4), up(62), at(chest, 15, -4)]); line([up(62), up(4)]); }                        // giacca
    if (!back && kind === 2) { line([at(chest, -20, -4), at(up(66), 14, 0)]); line([at(chest, 20, -4), at(up(66), -4, 4)]); line([at(hip, -wa, -20), at(hip, wa, -20)], 9); } // tunica con fascia
    if (!back && kind === 3) { line([at(chest, -11, -4), up(66)]); line([at(chest, 11, -4), up(66)]); line([at(hip, -18, -30), at(hip, 18, -30)]); }  // felpa
    if (!dress) line([at(hip, -wa + 1, -8), at(hip, wa - 1, -8)], lw * 2);
    if (back) { // cuciture e particolari della schiena
      line([up(88), up(20)]);
      line([at(chest, -22 * w, 16), at(chest, -8, 34)]); line([at(chest, 22 * w, 16), at(chest, 8, 34)]);
      if (kind === 2) line([at(hip, -wa, -20), at(hip, wa, -20)], 9);
      if (kind === 3) shape("top", () => { ctx.moveTo(...at(chest, -20, -6)); ctx.quadraticCurveTo(...at(chest, 0, 66), ...at(chest, 20, -6)); ctx.closePath(); });
    }

    onHead(() => {
    // testa: di tre quarti il viso si sposta nel verso dello sguardo, di fronte resta al centro
    const [cx, cy] = head, R = 48;
    for (const side of view === "side" ? [-1] : [-1, 1]) shape(skin, () => ctx.ellipse(cx + side * (hw - 2), cy + 8, 9, 13, 0, 0, 7));
    shape(skin, () => {
      const chin = t.face.chin + st.chin, j = Math.max(0.15, Math.min(1.1, t.face.jaw + st.jaw));
      ctx.moveTo(cx - hw, cy);
      ctx.bezierCurveTo(cx - hw, cy - R * 1.25, cx + hw, cy - R * 1.25, cx + hw, cy);
      if (view === "side") { ctx.quadraticCurveTo(cx + hw, cy + chin * j * 0.75, cx + 12, cy + chin); ctx.quadraticCurveTo(cx - hw * j, cy + chin * 0.8, cx - hw, cy); }
      else { ctx.quadraticCurveTo(cx + hw * (0.55 + j * 0.45), cy + chin * 0.82, cx + 9 * j, cy + chin); ctx.lineTo(cx - 9 * j, cy + chin); ctx.quadraticCurveTo(cx - hw * (0.55 + j * 0.45), cy + chin * 0.82, cx - hw, cy); }
    });

    const E = { ...t.eyes, w: t.eyes.w * st.eyeW, h: t.eyes.h * st.eyeH }, dx = cx + (front ? 0 : 10), ey = cy + 6, k = t.extra.kind;
    if (!back) face();
    else if (k === 6) line([[cx, cy + 40], [cx, cy + 52]], lw * 2); // neo sulla nuca
    function face() {
    for (const side of [-1, 1]) {
      const x = dx + side * E.gap, ew = E.w * (side > 0 && !front ? 0.92 : 1);
      ctx.save();
      ctx.translate(x, ey); ctx.rotate(side * -E.tilt);
      const big = mood === "surprised" ? 1.3 : 1;
      if (mood === "happy" || mood === "closed" || mood === "grit" && side < 0) {
        ctx.beginPath(); ctx.moveTo(-ew, 2); ctx.quadraticCurveTo(0, mood === "happy" ? -10 : 6, ew, 2); stroke(lw * 1.6);
      } else {
        const eh = E.h * big * (mood === "angry" ? 0.75 : 1);
        shape("white", () => ctx.ellipse(0, 0, ew, eh, 0, 0, 7));
        const ir = Math.min(ew, eh) * (mood === "surprised" || mood === "shout" ? 0.4 : E.iris);
        const gaze = front ? 0 : 2;
        ctx.fillStyle = st.color ? IRIS[E.color] : "#111"; ctx.beginPath(); ctx.arc(gaze, 1, ir, 0, 7); ctx.fill();
        ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(gaze, 1, ir * (st.color ? 0.5 : 0.95), 0, 7); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(gaze - ir * 0.35, 1 - ir * 0.35, ir * 0.3, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(0, 0, ew + 1, eh, 0, Math.PI * 1.05, Math.PI * 1.95); stroke(lw * 2);
      }
      ctx.restore();
      const inner = ["angry", "shout", "grit"].includes(mood) ? 9 : mood === "sad" ? -8 : 0;
      const by = ey - E.h - 9 - (mood === "surprised" ? 9 : 0);
      line([[x + side * 11, by - inner * 0.4], [x - side * 8, by + inner * 0.7]], lw * E.brow);
    }
    if (front) line([[dx + 1, ey + 8 + t.face.nose * 0.5], [dx + 4, ey + 9 + t.face.nose], [dx - 2, ey + 11 + t.face.nose]]);
    else line([[dx + 4, ey + 9], [dx + 4 + t.face.nose * 0.7, ey + 9 + t.face.nose], [dx + 2, ey + 11 + t.face.nose]]);
    if (o.style === "manhwa") for (const side of [-1, 1]) { ctx.fillStyle = "rgba(230,80,90,0.22)"; ctx.beginPath(); ctx.ellipse(dx + side * (E.gap + 3), ey + 18, 10, 5, 0, 0, 7); ctx.fill(); }
    const mx = dx + (front ? 0 : 1), my = cy + t.face.chin * 0.62, m = t.face.mouth;
    if (mood === "shout") shape("mouth", () => ctx.ellipse(mx, my + 1, m * 0.8, 9, 0, 0, 7));
    else if (mood === "surprised") shape("mouth", () => ctx.ellipse(mx, my + 2, 6, 9, 0, 0, 7));
    else if (mood === "happy") shape("mouth", () => { ctx.moveTo(mx - m, my - 4); ctx.quadraticCurveTo(mx, my + 18, mx + m, my - 4); ctx.closePath(); });
    else if (mood === "grit") {
      shape("white", () => ctx.rect(mx - m, my - 5, m * 2, 11));
      line([[mx - m, my], [mx + m, my]]); for (const o of [-0.5, 0, 0.5]) line([[mx + m * o, my - 5], [mx + m * o, my + 6]]);
    } else {
      const bend = mood === "sad" ? -8 : mood === "angry" ? -5 : 2;
      ctx.beginPath(); ctx.moveTo(mx - m * 0.8, my); ctx.quadraticCurveTo(mx, my + bend, mx + m * 0.8, my); stroke(lw * 1.3);
    }
    if (mood === "grit" || mood === "surprised") shape("white", () => { const sx = cx + hw - 3, sy = cy - 26; ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + 14, sy + 20, sx, sy + 22); ctx.quadraticCurveTo(sx - 12, sy + 18, sx, sy); });

    // dettagli
    if (k === 1) { for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(dx + side * E.gap, ey, 15, 13, 0, 0, 7); stroke(lw * 1.4); } line([[dx - E.gap + 15, ey - 2], [dx + E.gap - 15, ey - 2]]); }
    if (k === 2) { line([[dx + E.gap - 3, ey - 26], [dx + E.gap + 12, ey + 24]], lw * 1.3); line([[dx + E.gap + 1, ey - 8], [dx + E.gap + 10, ey - 12]]); }
    if (k === 3) for (const side of [-1, 1]) for (const o of [0, 6, 12]) line([[dx + side * E.gap - 8 + o, ey + E.h + 9], [dx + side * E.gap - 11 + o, ey + E.h + 15]]);
    if (k === 4) shape("patch", () => ctx.rect(dx + 8, ey + 18, 20, 9));
    }

    // capelli davanti
    const H = t.hair, n = "hair";
    shape(n, () => {
      const r = rng(H.seed * 31); // dentro il tracciato: ogni passata (riempimento, ombra, contorno) ridisegna le stesse punte
      ctx.moveTo(cx - hw - 5, cy + 6);
      const N = H.spikes;
      const crown = H.style === 4 ? 0 : H.lift; // corti = niente punte in alto
      for (let i = 1; i <= N; i++) { // calotta
        const a0 = Math.PI + (i - 0.5) / N * Math.PI, a1 = Math.PI + i / N * Math.PI;
        const tip = H.style === 0 ? crown * (0.6 + r()) : H.style === 2 ? 10 : 3;
        if (H.style === 2) ctx.quadraticCurveTo(cx + Math.cos(a0) * (hw + 30), cy - 6 + Math.sin(a0) * (R + 26), cx + Math.cos(a1) * (hw + 7), cy - 4 + Math.sin(a1) * (R + 7));
        else {
          ctx.lineTo(cx + Math.cos(a0) * (hw + 5 + tip), cy - 6 + Math.sin(a0) * (R + 5 + tip));
          ctx.lineTo(cx + Math.cos(a1) * (hw + 6), cy - 4 + Math.sin(a1) * (R + 4));
        }
      }
      ctx.lineTo(cx + hw + 4, cy + 4);
      const B = 3 + Math.floor(r() * 4), deep = H.style === 4 ? 6 : 14 + H.len * 18; // frangia
      if (back) { ctx.quadraticCurveTo(cx + hw, cy + 40, cx + 14, cy + 36 + H.len * 8); ctx.lineTo(cx, cy + 46 + H.len * 8); ctx.lineTo(cx - 14, cy + 36 + H.len * 8); ctx.quadraticCurveTo(cx - hw, cy + 40, cx - hw - 5, cy + 6); }
      else for (let i = 1; i <= B; i++) {
        const x = cx + hw - i * (hw * 2) / B;
        ctx.lineTo(x + hw / B + (r() - 0.5) * 10, cy - 26 + r() * deep);
        ctx.lineTo(x, cy - 30);
      }
      ctx.closePath();
    });
    if (st.color || hairTone > 0) { ctx.beginPath(); ctx.arc(cx - 4, cy - 2, R - 8, Math.PI * 1.2, Math.PI * 1.42); ctx.lineWidth = 5; ctx.strokeStyle = "#fff"; ctx.stroke(); } // riflesso
    if (back) hairBack(); // di spalle la chioma lunga e la coda stanno sopra
    if (k === 5) { shape("band", () => ctx.rect(cx - hw - 4, cy - 34, hw * 2 + 8, 14)); if (back) { line([[cx, cy - 26], [cx - 14, cy + 6]], 6); line([[cx, cy - 26], [cx + 12, cy + 8]], 6); } else line([[cx - hw - 3, cy - 27], [cx - hw - 20, cy - 8]], 5); line([[cx - hw - 3, cy - 29], [cx - hw - 24, cy - 24]], 5); } // fascia

    });

    if (!back) arm(1, P.ar);
    ctx.restore();
    const hx = neck[0] + (head[0] - neck[0]) * st.head, hy = neck[1] + (head[1] - neck[1]) * st.head;
    return { head: [hx * t.body.h * (back ? -1 : 1), hy * t.body.h] };
  }

  function limit(style, poseSelect, viewSelect) {
    const drawn = style === "peeps", have = drawn ? window.PV_PEEPS_STYLE.poses : null;
    for (const opt of poseSelect.options) opt.disabled = drawn && !have.includes(opt.value);
    if (viewSelect) viewSelect.disabled = drawn;
  }

  window.PV_CHARACTER = { limit, PARTS, POSES, MOODS, STYLES, VIEWS, rng, newSeed, traits, draw, tone };
})();
