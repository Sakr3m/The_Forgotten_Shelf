// La pagina di prova: tre personaggi generati da un seed, tre vignette, opzioni ai lati. Tutto resta sul dispositivo.
(function () {
  const { build, draw } = window.PV_CHARACTER;
  const canvas = document.getElementById("pv-canvas");
  const ctx = canvas.getContext("2d");
  const seedBox = document.getElementById("pv-seed");
  const textBox = document.getElementById("pv-text");
  const KEY = "tfs.prova.comic";
  const NAMES = ["a", "b", "c"];

  const actor = (on, x, pose, mood, look, balloon, text, bx, by) => ({ on, x, pose, mood, look, balloon, text, bx, by });
  const start = () => ({
    cast: { a: { seed: 4821, steps: {} }, b: { seed: 1357, steps: {} }, c: { seed: 9044, steps: {} } },
    page: { style: "color", read: "ltr" },
    panels: [
      { shot: "full", bg: "city", seed: 11, actors: {
        a: actor(true, 0.3, "wave", "happy", 1, "say", "Ehi! Sei tu?", 0.14, 0.2),
        b: actor(true, 0.68, "stand", "surprised", -1, "say", "Non ci credo!", 0.85, 0.2),
        c: actor(false, 0.5, "stand", "neutral", 0, "none", "", 0.5, 0.15) } },
      { shot: "half", bg: "room", seed: 27, actors: {
        a: actor(true, 0.32, "cross", "angry", 1, "think", "Sempre in ritardo...", 0.74, 0.16),
        b: actor(false, 0.7, "stand", "neutral", -1, "none", "", 0.7, 0.15),
        c: actor(false, 0.5, "stand", "neutral", 0, "none", "", 0.5, 0.15) } },
      { shot: "half", bg: "focus", seed: 5, actors: {
        a: actor(false, 0.3, "stand", "neutral", 1, "none", "", 0.3, 0.15),
        b: actor(false, 0.6, "stand", "neutral", -1, "none", "", 0.7, 0.15),
        c: actor(true, 0.5, "cheer", "happy", 0, "shout", "Eccomi!", 0.76, 0.15) } }
    ]
  });

  let state = start();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && saved.cast && saved.panels) state = saved;
  } catch (e) { /* niente */ }
  let who = "a", selected = 0;

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* niente */ } };
  const panel = () => state.panels[selected];
  const me = () => panel().actors[who];

  // in lettura manga la prima delle due vignette in basso sta a destra
  function rects() {
    const low = [{ x: 20, y: 395, w: 482, h: 355 }, { x: 518, y: 395, w: 482, h: 355 }];
    if (state.page.read === "rtl") low.reverse();
    return [{ x: 20, y: 20, w: 980, h: 359 }, ...low];
  }

  // zoom e punto a terra secondo l'inquadratura
  function frame(shot, h) {
    if (shot === "half") return { s: h / 250, ground: h + 150 * h / 250 };
    if (shot === "face") return { s: h / 150, ground: h * 0.55 + 318 * h / 150 };
    return { s: h / 445, ground: h - 18 * h / 445 };
  }

  let hits = [];
  function paint(withSelection = true) {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    hits = [];
    rects().forEach((r, i) => {
      const p = state.panels[i], f = frame(p.shot, r.h);
      ctx.save();
      ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
      ctx.translate(r.x, r.y);
      window.PV_BACKGROUND(ctx, p.bg, r.w, r.h, state.page.style, p.seed);
      const heads = {};
      for (const n of NAMES) {
        const a = p.actors[n];
        if (!a.on) continue;
        const c = build(state.cast[n].seed, state.cast[n].steps);
        ctx.save();
        ctx.translate(a.x * r.w, f.ground);
        ctx.scale(f.s, f.s);
        const hy = draw(ctx, c, a, state.page.style, f.s);
        ctx.restore();
        heads[n] = { x: a.x * r.w, y: f.ground + hy * f.s };
        hits.push({ i, n, kind: "actor", x: r.x + a.x * r.w, y: r.y + heads[n].y, rx: 60 * f.s, ry: 250 * f.s });
      }
      for (const n of NAMES) {
        const a = p.actors[n];
        if (!a.on) continue;
        const box = window.PV_BALLOON(ctx, a.balloon, a.text, a.bx * r.w, a.by * r.h, heads[n]);
        if (box) hits.push({ i, n, kind: "balloon", x: r.x + box.x, y: r.y + box.y, rx: box.rx, ry: box.ry });
      }
      ctx.restore();
      ctx.strokeStyle = "#000"; ctx.lineWidth = 4; ctx.strokeRect(r.x, r.y, r.w, r.h);
      if (withSelection && i === selected) {
        ctx.strokeStyle = "#e0a100"; ctx.strokeRect(r.x + 5, r.y + 5, r.w - 10, r.h - 10);
      }
    });
  }

  function sync() {
    const values = {
      who, pose: me().pose, mood: me().mood, look: String(me().look), balloon: me().balloon,
      shot: panel().shot, bg: panel().bg, style: state.page.style, read: state.page.read
    };
    document.querySelectorAll("[data-opt]").forEach((group) => {
      group.querySelectorAll("button").forEach((b) => {
        const on = b.dataset.value === values[group.dataset.opt];
        b.setAttribute("aria-checked", on);
        if (on) group.nextElementSibling.textContent = b.dataset.name;
      });
    });
    seedBox.value = state.cast[who].seed;
    textBox.value = me().text;
    document.getElementById("pv-in").setAttribute("aria-pressed", me().on);
  }
  const refresh = () => { sync(); paint(); save(); };

  document.querySelectorAll("[data-opt] button").forEach((button) => {
    button.addEventListener("click", () => {
      const key = button.parentNode.dataset.opt, v = button.dataset.value;
      if (key === "who") who = v;
      else if (key === "style" || key === "read") state.page[key] = v;
      else if (key === "shot" || key === "bg") {
        if (key === "bg" && panel().bg === v) panel().seed++; // secondo clic: stesso sfondo, dettagli diversi
        panel()[key] = v;
      } else {
        me()[key] = key === "look" ? Number(v) : v;
        me().on = true;
      }
      refresh();
    });
  });

  document.getElementById("pv-in").addEventListener("click", () => { me().on = !me().on; refresh(); });
  document.getElementById("pv-roll").addEventListener("click", () => {
    state.cast[who] = { seed: 1 + Math.floor(Math.random() * 999999), steps: {} };
    refresh();
  });
  seedBox.addEventListener("change", () => {
    const n = parseInt(seedBox.value, 10);
    if (n >= 0) state.cast[who] = { seed: n, steps: {} };
    refresh();
  });
  // pezzi: ogni clic passa al successivo
  document.querySelectorAll("[data-part]").forEach((button) => {
    button.addEventListener("click", () => {
      const steps = state.cast[who].steps;
      button.dataset.part.split(" ").forEach((k) => { steps[k] = (steps[k] || 0) + 1; });
      refresh();
    });
  });
  textBox.addEventListener("input", () => {
    me().text = textBox.value;
    if (me().balloon === "none") me().balloon = "say";
    me().on = true;
    paint(); save();
  });

  // Trascinando si spostano balloon e personaggi (in orizzontale)
  let drag = null;
  const point = (e) => {
    const b = canvas.getBoundingClientRect();
    return { x: (e.clientX - b.left) * canvas.width / b.width, y: (e.clientY - b.top) * canvas.height / b.height };
  };
  canvas.addEventListener("pointerdown", (e) => {
    const m = point(e);
    const i = rects().findIndex((r) => m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h);
    if (i < 0) return;
    selected = i;
    const hit = hits.slice().reverse().find((h) => h.i === i && Math.abs(m.x - h.x) <= h.rx && Math.abs(m.y - h.y) <= h.ry);
    if (hit) who = hit.n;
    drag = hit ? { kind: hit.kind, last: m } : null;
    canvas.setPointerCapture(e.pointerId);
    sync(); paint();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const m = point(e), r = rects()[selected], a = me();
    const dx = (m.x - drag.last.x) / r.w, dy = (m.y - drag.last.y) / r.h;
    const clamp = (v) => Math.min(1, Math.max(0, v));
    if (drag.kind === "balloon") { a.bx = clamp(a.bx + dx); a.by = clamp(a.by + dy); }
    else a.x = clamp(a.x + dx);
    drag.last = m;
    paint();
  });
  ["pointerup", "pointercancel"].forEach((n) => canvas.addEventListener(n, () => { drag = null; save(); }));

  document.getElementById("pv-png").addEventListener("click", () => {
    paint(false);
    const link = document.createElement("a");
    link.download = "fumetto-prova.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
    paint();
  });
  document.getElementById("pv-reset").addEventListener("click", () => { state = start(); refresh(); });

  if (!window.TFS_DEVICE.isMobile) {
    sync(); paint();
    document.fonts.load('700 21px "Cormorant Garamond"').then(() => paint());
  }
})();
