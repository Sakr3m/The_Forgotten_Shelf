// Parte "Vignetta": scena, personaggi presi dall'archivio, effetti e testi.
(function () {
  const C = window.PV_CHARACTER, S = window.PV_STORE, SC = window.PV_SCENE, FX = window.PV_EFFECTS, L = window.PV_LIBS;
  const $ = (id) => document.getElementById(id);
  const canvas = $("pp-canvas"), ctx = canvas.getContext("2d");
  const SHAPES = { wide: ["Orizzontale", 1100, 620], square: ["Quadrata", 700, 700], tall: ["Verticale", 500, 700], slant: ["Diagonale", 1100, 620] };
  const empty = () => ({ style: "manga", shape: "wide", place: "wall", details: false, seed: 1, effect: "none", actors: [], texts: [] });
  const state = Object.assign(empty(), S.load("panel", {}));
  if (!C.STYLES[state.style]) state.style = "manga";
  let selected = null, boxes = [], drag = null;

  const who = (a) => S.cast.find((c) => c.id === a.cast);
  const headOf = (a) => {
    const probe = document.createElement("canvas").getContext("2d");
    const { head } = C.draw(probe, L.traits(who(a)), { pose: a.pose, mood: a.mood, view: a.view, style: state.style });
    return [a.x + head[0] * a.s * (a.flip ? -1 : 1), a.y + head[1] * a.s];
  };

  function paint(marks) {
    const [, W, H] = SHAPES[state.shape];
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; canvas.style.width = W / 19.2 + "vw"; }
    state.actors = state.actors.filter(who); // chi è stato tolto dall'archivio esce di scena
    boxes = [];
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    const frame = () => {
      ctx.beginPath();
      if (state.shape === "slant") { ctx.moveTo(0, 0); ctx.lineTo(W, 60); ctx.lineTo(W, H); ctx.lineTo(0, H - 60); } else ctx.rect(0, 0, W, H);
      ctx.closePath();
    };
    frame(); ctx.clip();
    SC.draw(ctx, W, H, state.place, state.seed, state.details, state.style);
    const heads = new Map(state.actors.map((a) => [a, headOf(a)]));
    const focus = state.actors.length ? heads.get(state.actors.includes(selected) ? selected : state.actors[0]) : null;
    FX.draw(ctx, W, H, state.effect, state.seed, "back", focus);
    for (const a of state.actors) {
      ctx.save(); ctx.translate(a.x, a.y); ctx.scale(a.s * (a.flip ? -1 : 1), a.s);
      C.draw(ctx, L.traits(who(a)), { pose: a.pose, mood: a.mood, view: a.view, style: state.style, px: a.s });
      ctx.restore();
      const top = Math.min(a.y - 430 * a.s, heads.get(a)[1] - 70 * a.s); // le teste alte escono dalla misura base
      boxes.push({ item: a, r: [a.x - 80 * a.s, top, 160 * a.s, a.y - top] });
    }
    FX.draw(ctx, W, H, state.effect, state.seed, "front", focus);
    for (const o of state.texts) {
      const speaker = state.actors.find((a) => a.id === o.actor);
      const r = o.type === "sfx" ? FX.sfx(ctx, o, C.STYLES[state.style].color) : FX.balloon(ctx, o, speaker ? heads.get(speaker) : null);
      boxes.push({ item: o, r });
    }
    ctx.restore();
    frame(); ctx.lineWidth = 8; ctx.strokeStyle = "#000"; ctx.stroke();
    const hit = marks && boxes.find((b) => b.item === selected);
    if (hit) { ctx.save(); ctx.setLineDash([10, 8]); ctx.lineWidth = 2; ctx.strokeStyle = "#c0392b"; ctx.strokeRect(...hit.r); ctx.restore(); }
  }

  const isActor = (o) => o && o.cast !== undefined;

  function sync() {
    $("pp-style").value = state.style;
    $("pp-shape").value = state.shape;
    $("pp-place").value = state.place;
    $("pp-details").checked = state.details;
    $("pp-details").disabled = !SC.PLACES[state.place].inside;
    $("pp-effect").value = state.effect;
    $("pp-actor").hidden = !isActor(selected);
    $("pp-text").hidden = !selected || isActor(selected);
    if (isActor(selected)) { $("pp-view").value = selected.view || "side"; $("pp-pose").value = selected.pose; $("pp-mood").value = selected.mood; $("pp-size").value = selected.s; }
    else if (selected) {
      $("pp-words").value = selected.text;
      $("pp-textsize-row").hidden = selected.type !== "sfx";
      if (selected.type === "sfx") { $("pp-textsize").value = selected.size; $("pp-rot").value = selected.rot; }
    }
    if (isActor(selected) && who(selected)) L.limit(L.libOf(who(selected)), $("pp-pose"), $("pp-view"));
    paint(true);
    S.save("panel", state);
  }

  function archive() {
    S.fill($("pp-who"), S.cast.length ? S.cast.map((c) => [c.id, `${c.name} · ${L.LIBS[L.libOf(c)].name}`]) : [["", "Archivio vuoto"]]);
    $("pp-add").disabled = !S.cast.length;
    $("pp-hint").hidden = S.cast.length > 0;
  }

  // inquadrature: spostano e ridimensionano il personaggio scelto
  function shot(a, kind) {
    const W = canvas.width, H = canvas.height, t = L.traits(who(a));
    a.s = (kind === "full" ? 0.88 : kind === "half" ? 1.5 : 2.3) * H / (430 * t.body.h);
    a.y = 0; a.x = 0;
    const head = headOf(a);
    a.x = W / 2;
    a.y = kind === "full" ? H * 0.96 : H * (kind === "half" ? 0.4 : 0.54) - head[1];
  }

  $("pp-add").addEventListener("click", () => {
    const [, W, H] = SHAPES[state.shape], n = state.actors.length;
    const tall = L.traits(who({ cast: $("pp-who").value })).body.h;
    selected = { id: "a" + Date.now(), cast: $("pp-who").value, pose: "stand", mood: "neutral", view: "side", x: W * [0.3, 0.7, 0.5][n % 3], y: H * 0.96, s: H * 0.88 / (430 * tall), flip: n % 2 === 1 };
    state.actors.push(selected); sync();
  });
  function addText(o) { state.texts.push(o); selected = o; sync(); }
  $("pp-balloon").addEventListener("click", () => {
    const speaker = isActor(selected) ? selected : state.actors[0];
    // accanto alla testa di chi parla, dalla parte dove c'è più posto
    const at = speaker ? headOf(speaker)[0] : canvas.width / 2;
    const x = speaker ? Math.min(canvas.width - 180, Math.max(180, at + (at > canvas.width / 2 ? -360 : 360))) : at;
    addText({ type: $("pp-btype").value, text: "Scrivi qui", actor: speaker ? speaker.id : null, x, y: 110 });
  });
  $("pp-sfx").addEventListener("click", () => addText({ type: "sfx", text: "BOOOM!", x: canvas.width / 2, y: canvas.height * 0.8, size: 90, rot: -8 }));

  const on = (id, event, fn) => $(id).addEventListener(event, () => { fn($(id)); sync(); });
  on("pp-shape", "change", (el) => {
    const [, w0, h0] = SHAPES[state.shape], [, w1, h1] = SHAPES[el.value];
    state.shape = el.value;
    for (const a of state.actors) { a.x *= w1 / w0; a.y *= h1 / h0; a.s *= h1 / h0; }
    for (const o of state.texts) { o.x *= w1 / w0; o.y *= h1 / h0; }
  });
  on("pp-style", "change", (el) => { state.style = el.value; });
  on("pp-view", "change", (el) => { selected.view = el.value; });
  on("pp-place", "change", (el) => { state.place = el.value; });
  on("pp-details", "change", (el) => { state.details = el.checked; });
  on("pp-regen", "click", () => { state.seed = C.newSeed(); });
  on("pp-effect", "change", (el) => { state.effect = el.value; });
  on("pp-pose", "change", (el) => { selected.pose = el.value; });
  on("pp-mood", "change", (el) => { selected.mood = el.value; });
  on("pp-size", "input", (el) => { // ingrandisce tenendo ferma la testa
    const before = headOf(selected); selected.s = +el.value; const after = headOf(selected);
    selected.x += before[0] - after[0]; selected.y += before[1] - after[1];
  });
  on("pp-flip", "click", () => { selected.flip = !selected.flip; });
  on("pp-front", "click", () => { state.actors.push(...state.actors.splice(state.actors.indexOf(selected), 1)); });
  for (const b of document.querySelectorAll("[data-shot]")) b.addEventListener("click", () => { shot(selected, b.dataset.shot); sync(); });
  on("pp-words", "input", (el) => { selected.text = el.value; });
  on("pp-textsize", "input", (el) => { selected.size = +el.value; });
  on("pp-rot", "input", (el) => { selected.rot = +el.value; });
  for (const b of document.querySelectorAll("[data-remove]")) b.addEventListener("click", () => {
    for (const list of [state.actors, state.texts]) { const i = list.indexOf(selected); if (i >= 0) list.splice(i, 1); }
    selected = null; sync();
  });
  on("pp-clear", "click", () => { if (window.confirm("Svuotare la vignetta?")) { Object.assign(state, empty()); selected = null; } });
  $("pp-export").addEventListener("click", () => {
    paint(false);
    const link = document.createElement("a");
    link.download = "vignetta.png"; link.href = canvas.toDataURL("image/png"); link.click();
    paint(true);
  });

  // trascinamento sulla vignetta
  const pos = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height]; };
  canvas.addEventListener("pointerdown", (e) => {
    const [x, y] = pos(e);
    const hit = [...boxes].reverse().find(({ r }) => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]);
    selected = hit ? hit.item : null;
    drag = hit ? [x - selected.x, y - selected.y] : null;
    if (drag) canvas.setPointerCapture(e.pointerId);
    sync();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const [x, y] = pos(e);
    selected.x = x - drag[0]; selected.y = y - drag[1];
    paint(true);
  });
  const drop = () => { if (drag) { drag = null; S.save("panel", state); } };
  canvas.addEventListener("pointerup", drop);
  canvas.addEventListener("pointercancel", drop);

  S.fill($("pp-style"), Object.entries(C.STYLES).map(([k, v]) => [k, v.name]));
  S.fill($("pp-view"), Object.entries(C.VIEWS));
  S.fill($("pp-shape"), Object.entries(SHAPES).map(([k, v]) => [k, v[0]]));
  S.fill($("pp-place"), Object.entries(SC.PLACES).map(([k, v]) => [k, v.name]));
  S.fill($("pp-effect"), Object.entries(FX.EFFECTS));
  S.fill($("pp-btype"), Object.entries(FX.BALLOONS));
  S.fill($("pp-pose"), Object.entries(C.POSES).map(([k, p]) => [k, p.name]));
  S.fill($("pp-mood"), Object.entries(C.MOODS));
  document.addEventListener("pv:cast", archive);
  document.addEventListener("pv:ready", () => { if (canvas.offsetParent) paint(true); }); // è arrivato un modello VRoid
  document.addEventListener("pv:show", (e) => { if (e.detail === "panel") { archive(); sync(); } });
})();
