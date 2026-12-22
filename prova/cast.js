// Parte "Personaggi": si compone con un seme per parte e si salva nell'archivio.
(function () {
  const C = window.PV_CHARACTER, S = window.PV_STORE;
  const $ = (id) => document.getElementById(id);
  const canvas = $("pc-canvas"), ctx = canvas.getContext("2d");
  const freshSeeds = () => Object.fromEntries(C.PARTS.map(([k]) => [k, C.newSeed()]));
  let current = S.load("draft", { id: null, name: "", seeds: freshSeeds() });

  const code = (seeds) => C.PARTS.map(([k]) => seeds[k]).join("-");

  const inputs = {};
  for (const [k, label] of C.PARTS) {
    const row = document.createElement("div");
    row.className = "pv__row";
    row.innerHTML = `<span class="pv__label">${label}</span><input class="pv__field pv__field--seed" type="number" min="0" aria-label="Seme ${label}"><button class="pv__btn pv__btn--small" type="button" aria-label="Nuovo seme ${label}">⟳</button>`;
    inputs[k] = row.querySelector("input");
    inputs[k].addEventListener("change", () => { current.seeds[k] = Math.abs(parseInt(inputs[k].value, 10) || 0); render(); });
    row.querySelector("button").addEventListener("click", () => { current.seeds[k] = C.newSeed(); render(); });
    $("pc-parts").append(row);
  }

  function render() {
    for (const [k] of C.PARTS) inputs[k].value = current.seeds[k];
    $("pc-code").value = code(current.seeds);
    $("pc-name").value = current.name;
    sheet();
    S.save("draft", current);
  }

  // scheda del personaggio: primo piano in alto, sotto fronte, tre quarti e retro
  function sheet() {
    const t = C.traits(current.seeds), pose = $("pc-pose").value, mood = $("pc-mood").value, style = $("pc-style").value;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    C.limit(style, $("pc-pose"));
    if (style === "peeps") { // disegni pronti: solo di fronte, quindi figura grande e primo piano
      ctx.save(); ctx.translate(220, 670); ctx.scale(1.4, 1.4); C.draw(ctx, t, { pose, mood, style }); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(470, 25, 305, 330); ctx.clip();
      ctx.fillStyle = "#fff"; ctx.fillRect(470, 25, 305, 330);
      const { head } = C.draw(document.createElement("canvas").getContext("2d"), t, { pose: "stand", mood, style });
      ctx.translate(622 - head[0] * 3, 195 - head[1] * 3); ctx.scale(3, 3); C.draw(ctx, t, { pose: "stand", mood, style });
      ctx.restore();
      ctx.lineWidth = 3; ctx.strokeStyle = "#111"; ctx.strokeRect(470, 25, 305, 330);
      return;
    }
    ctx.fillStyle = "#111"; ctx.textAlign = "center"; ctx.font = '700 18px "Cormorant Garamond", serif';
    Object.entries(C.VIEWS).forEach(([view, label], i) => {
      const x = 135 + i * 265;
      ctx.save(); ctx.translate(x, 660); ctx.scale(0.95, 0.95); C.draw(ctx, t, { pose, mood, view, style, px: 0.95 }); ctx.restore();
      ctx.fillStyle = "#111"; ctx.fillText(label.toUpperCase(), x, 690);
    });
    const face = { pose: "stand", mood, view: "front", style };
    const probe = document.createElement("canvas").getContext("2d");
    const { head } = C.draw(probe, t, face);
    ctx.save();
    ctx.beginPath(); ctx.rect(280, 15, 240, 210); ctx.clip();
    ctx.fillStyle = "#fff"; ctx.fillRect(280, 15, 240, 210);
    ctx.translate(400 - head[0] * 1.3, 130 - head[1] * 1.3); ctx.scale(1.3, 1.3); C.draw(ctx, t, { ...face, px: 1.3 });
    ctx.restore();
    ctx.lineWidth = 3; ctx.strokeStyle = "#111"; ctx.strokeRect(280, 15, 240, 210);
  }

  function list() {
    const box = $("pc-list");
    box.textContent = "";
    if (!S.cast.length) box.textContent = "Ancora nessuno.";
    for (const c of S.cast) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "pv__btn"; b.textContent = c.name;
      b.setAttribute("aria-pressed", c.id === current.id);
      b.addEventListener("click", () => { current = JSON.parse(JSON.stringify(c)); render(); list(); });
      box.append(b);
    }
  }

  function save(asNew) {
    if (asNew || !current.id) current.id = "c" + Date.now();
    current.name = $("pc-name").value.trim() || "Personaggio " + (S.cast.length + 1);
    const copy = JSON.parse(JSON.stringify(current));
    const i = S.cast.findIndex((c) => c.id === copy.id);
    if (i < 0) S.cast.push(copy); else S.cast[i] = copy;
    S.save("cast", S.cast);
    render(); list();
    document.dispatchEvent(new Event("pv:cast"));
  }

  $("pc-name").addEventListener("input", () => { current.name = $("pc-name").value; });
  $("pc-code").addEventListener("change", () => {
    const n = $("pc-code").value.split("-").map((v) => parseInt(v, 10));
    if (n.length === C.PARTS.length && n.every(Number.isFinite)) C.PARTS.forEach(([k], i) => { current.seeds[k] = n[i]; });
    render();
  });
  $("pc-all").addEventListener("click", () => { current = { id: null, name: "", seeds: freshSeeds() }; render(); list(); });
  $("pc-save").addEventListener("click", () => save(false));
  $("pc-copy").addEventListener("click", () => save(true));
  $("pc-delete").addEventListener("click", () => {
    const i = S.cast.findIndex((c) => c.id === current.id);
    if (i < 0 || !window.confirm(`Eliminare ${S.cast[i].name} dall'archivio?`)) return;
    S.cast.splice(i, 1); current.id = null;
    S.save("cast", S.cast);
    render(); list();
    document.dispatchEvent(new Event("pv:cast"));
  });
  S.fill($("pc-style"), Object.entries(C.STYLES).map(([key, v]) => [key, v.name]));
  $("pc-style").addEventListener("change", render);
  $("pc-sheet").addEventListener("click", () => {
    const link = document.createElement("a");
    link.download = (current.name || "personaggio") + ".png"; link.href = canvas.toDataURL("image/png"); link.click();
  });
  S.fill($("pc-pose"), Object.entries(C.POSES).map(([k, p]) => [k, p.name]));
  S.fill($("pc-mood"), Object.entries(C.MOODS));
  $("pc-pose").addEventListener("change", render);
  $("pc-mood").addEventListener("change", render);

  document.addEventListener("pv:show", (e) => { if (e.detail === "cast") { render(); list(); } });
})();
