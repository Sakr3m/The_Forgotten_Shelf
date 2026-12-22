// Parte "Personaggi": si sceglie la libreria, si compone parte per parte e si salva nell'archivio.
(function () {
  const C = window.PV_CHARACTER, S = window.PV_STORE, L = window.PV_LIBS, PL = window.PV_PEEPS_LIB, VL = window.PV_VRM_LIB;
  // librerie a pezzi scelti da elenco: dove stanno le scelte e quale lettera apre il codice
  const PIECES = { peeps: { lib: PL, key: "picks", tag: "P" }, vrm: { lib: VL, key: "vpicks", tag: "V" } };
  const $ = (id) => document.getElementById(id);
  const canvas = $("pc-canvas"), ctx = canvas.getContext("2d");
  const freshSeeds = () => Object.fromEntries(C.PARTS.map(([k]) => [k, C.newSeed()]));
  const freshPicks = (lib) => {
    const picks = {};
    for (const [key] of lib.PARTS) picks[key] = lib.random(key, picks);
    return picks;
  };
  const fresh = (lib) => ({ id: null, name: "", lib, seeds: freshSeeds(), picks: freshPicks(PL), vpicks: freshPicks(VL) });
  const complete = (c) => Object.assign(fresh(L.libOf(c)), c); // completa i salvataggi fatti prima delle librerie
  let current = complete(S.load("draft", {}));

  // codice: sei semi per il disegno a codice; una lettera e gli indici dei pezzi per le altre librerie
  const code = () => {
    const p = PIECES[current.lib];
    return p ? p.tag + "-" + p.lib.PARTS.map(([key]) => current[p.key][key]).join("-") : C.PARTS.map(([key]) => current.seeds[key]).join("-");
  };
  function readCode(text) {
    const tag = text.trim().charAt(0).toUpperCase();
    const lib = Object.keys(PIECES).find((k) => PIECES[k].tag === tag), p = PIECES[lib];
    const n = text.trim().replace(/^[pv]-/i, "").split("-").map((v) => parseInt(v, 10));
    const parts = p ? p.lib.PARTS : C.PARTS;
    if (n.length !== parts.length || !n.every((v) => v >= 0)) return;
    current.lib = lib || "code";
    parts.forEach(([key, , list], i) => { if (p) current[p.key][key] = n[i] % list.length; else current.seeds[key] = n[i]; });
  }

  // le righe delle parti cambiano con la libreria
  const controls = {};
  function rows() {
    const box = $("pc-parts");
    box.textContent = "";
    for (const key in controls) delete controls[key];
    const p = PIECES[current.lib];
    for (const [key, label, list] of p ? p.lib.PARTS : C.PARTS) {
      const row = document.createElement("div");
      row.className = "pv__row";
      row.innerHTML = `<span class="pv__label">${label}</span>` + (p
        ? `<select class="pv__field" aria-label="${label}"></select>`
        : `<input class="pv__field pv__field--seed" type="number" min="0" aria-label="Seme ${label}">`) +
        `<button class="pv__btn pv__btn--small" type="button" aria-label="Cambia ${label}">⟳</button>`;
      const control = row.querySelector("select, input");
      if (p) S.fill(control, list.map((name, i) => [i, name || "Nessuno"]));
      control.addEventListener("change", () => {
        if (p) current[p.key][key] = +control.value; else current.seeds[key] = Math.abs(parseInt(control.value, 10) || 0);
        render();
      });
      row.querySelector("button").addEventListener("click", () => {
        if (p) current[p.key][key] = (current[p.key][key] + 1) % list.length; else current.seeds[key] = C.newSeed();
        render();
      });
      controls[key] = control;
      box.append(row);
    }
    for (const b of $("pc-libs").children) b.setAttribute("aria-pressed", b.dataset.lib === current.lib);
    $("pc-note").textContent = L.LIBS[current.lib].note;
    $("pc-style-row").hidden = !!p;
  }
  let shown = null; // libreria di cui sono in pagina le righe

  function render() {
    if (shown !== current.lib) { rows(); shown = current.lib; }
    const values = PIECES[current.lib] ? current[PIECES[current.lib].key] : current.seeds;
    for (const key in controls) controls[key].value = values[key];
    $("pc-code").value = code();
    $("pc-name").value = current.name;
    sheet();
    S.save("draft", current);
  }

  // scheda del personaggio: primo piano in alto, sotto fronte, tre quarti e retro
  function sheet() {
    L.limit(current.lib, $("pc-pose"));
    const t = L.traits(current), pose = $("pc-pose").value, mood = $("pc-mood").value, style = $("pc-style").value;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (current.lib === "peeps") { // una sola vista: figura grande e primo piano
      ctx.save(); ctx.translate(220, 670); ctx.scale(1.4, 1.4); C.draw(ctx, t, { pose, mood, style }); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(470, 25, 305, 330); ctx.clip();
      ctx.fillStyle = "#fff"; ctx.fillRect(470, 25, 305, 330);
      const { head } = C.draw(document.createElement("canvas").getContext("2d"), t, { pose: "stand", mood, style });
      ctx.translate(622 - head[0] * 3, 195 - head[1] * 3); ctx.scale(3, 3); C.draw(ctx, t, { pose: "stand", mood, style, px: 3 });
      ctx.restore();
      ctx.lineWidth = 3; ctx.strokeStyle = "#111"; ctx.strokeRect(470, 25, 305, 330);
      return;
    }
    ctx.fillStyle = "#111"; ctx.textAlign = "center"; ctx.font = '700 18px "Cormorant Garamond", serif';
    // le figure VRoid alte si rimpiccioliscono per restare sotto il riquadro del primo piano
    let size = 0.95;
    if (current.lib === "vrm") {
      const { head } = C.draw(document.createElement("canvas").getContext("2d"), t, { pose: "stand", mood, view: "front", style });
      size = Math.min(size, 370 / (60 - head[1]));
    }
    Object.entries(C.VIEWS).forEach(([view, label], i) => {
      const x = 135 + i * 265;
      ctx.save(); ctx.translate(x, 660); ctx.scale(size, size); C.draw(ctx, t, { pose, mood, view, style, px: size }); ctx.restore();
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
      b.type = "button"; b.className = "pv__btn"; b.textContent = c.name; b.title = L.LIBS[L.libOf(c)].name;
      b.setAttribute("aria-pressed", c.id === current.id);
      b.addEventListener("click", () => { current = complete(JSON.parse(JSON.stringify(c))); render(); list(); });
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
  $("pc-code").addEventListener("change", () => { readCode($("pc-code").value); render(); });
  $("pc-all").addEventListener("click", () => { current = fresh(current.lib); render(); list(); });
  for (const [key, lib] of Object.entries(L.LIBS)) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "pv__btn"; b.textContent = lib.name; b.dataset.lib = key; b.disabled = !lib.ready;
    if (!lib.ready) b.textContent += " · in arrivo";
    b.addEventListener("click", () => {
      if (current.lib === key) return;
      current.lib = key; current.id = null; current.name = ""; // cambiando libreria è un altro personaggio
      render(); list();
    });
    $("pc-libs").append(b);
  }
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

  document.addEventListener("pv:ready", () => { if (current.lib === "vrm") sheet(); }); // è arrivato un modello
  document.addEventListener("pv:show", (e) => { if (e.detail === "cast") { render(); list(); } });
})();
