/* Ni'Arh: schermata di combattimento (NGB). */

// porta il riquadro 1920x1080 (combattimento, falo') alla finestra, centrato
function fitStage(st) {
  var w = window.TFS_DEVICE.box().w, h = window.innerHeight, k = Math.min(w / 1920, document.body.offsetHeight / 1080); // non oltre l'altezza del sito
  st.style.transform = "translate(" + ((w - 1920 * k) / 2) + "px," + ((h - 1080 * k) / 2) + "px) scale(" + k + ")";
}

var NGB = (function () {
  var root = document.getElementById("ngb"), stage = document.getElementById("ngb-stage");
  var $ = function (id) { return document.getElementById("ngb-" + id); };
  var TT = function (k) { return (window.TFS_T && window.TFS_T(k)) || ""; }; // testo tradotto di una chiave (js/i18n/)
  // scrive nell'elemento il testo di una chiave e lo segue al cambio lingua; chiave vuota = nessun testo
  function setK(el, key) { if (key) { el.setAttribute("data-i18n", key); el.textContent = TT(key); } else { el.removeAttribute("data-i18n"); el.textContent = ""; } }
  function dname(u) { return u.nk ? (TT(u.nk) || u.name.replace(/ [A-Z]$/, "")) + (u.sfx || "") : u.name; } // nome mostrato (i mostri si traducono, i personaggi no)
  var sleep = function (ms) { return new Promise(function (r) { window.setTimeout(r, ms); }); };
  var rand = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
  var alive = function (u) { return u.hp > 0; };
  var SLOW = reduceMotion ? 0 : 1; // con "riduci movimento" niente corse e pause lunghe
  // astio = barra 0-100 (come il turbo di FFX): si riempie con i PV persi (% dei PV massimi, per ASTIO_K), non cala con le cure, resta tra uno scontro e l'altro
  // e nei falo', si svuota quando il personaggio cade. Carica (100) sblocca la lista "limits" (mosse Astio: {name, pot}), per ora vuota. skills = abilita', spells = magie ({name, pot}), per ora vuote.
  var ASTIO_K = 1;
  var PARTY = [
    { side: "h", name: "Xeron", max: 85, hp: 85, mpMax: 25, mp: 25, atk: 14, def: 10, vel: 9, skills: [], spells: [], limits: [], astio: 0 },
    { side: "h", name: "Faskel", max: 74, hp: 74, mpMax: 30, mp: 30, atk: 12, def: 8, vel: 12, skills: [], spells: [], limits: [], astio: 0 },
    { side: "h", name: "Liria", max: 79, hp: 79, mpMax: 40, mp: 40, atk: 9, def: 5, vel: 7, skills: [], spells: [], limits: [], astio: 0 }
  ]; // MP di Faskel e Liria: segnaposto. Liria per ora non combatte nel tutorial (vedi heroes in FIGHTS)
  // Nemici segnaposto del tutorial (nomi provvisori). Un lupo toglie circa 4 PV a Xeron e muore in 2 suoi colpi (o 1 di Xeron + 1 di Faskel, o 2 di Faskel);
  // il capobranco toglie circa 6 PV a Xeron e muore in 3 suoi colpi.
  var LUPO = { name: "Lupo", nk: "nb.wolf", max: 16, atk: 9, def: 4, vel: 7 };
  // size = lato del pallino: 50 normale (anche i personaggi), 100 mini boss, 150 boss dell'atto
  var CAPO = { name: "Capobranco", nk: "nb.leader", max: 26, atk: 11, def: 5, vel: 9.5, boss: true, size: 100 };
  var FIGHTS = [
    // flee: la Fuga e' abilitata solo nei combattimenti ripetuti andando indietro (ancora non esistono); negli scontri scriptati in avanti e' sempre spenta
    { heroes: 1, mons: [LUPO], win: "nb.win1", flee: false },
    { heroes: 2, mons: [LUPO, LUPO], win: "nb.win2", flee: false },
    { heroes: 2, mons: [LUPO, LUPO, CAPO], win: "nb.win3", flee: false }
  ];
  var heroes = [], mons = [], snap = [], snapA = [], runId = 0, active = false, curFight = 1, onEnd = null, waiting = null, picking = null;
  var turnsDone = 0, openedAt = 0; // turni cominciati in questo scontro; quando si e' aperto il riquadro (per far comparire i comandi)

  function fit() { fitStage(stage); }
  window.addEventListener("resize", fit);

  // dialogo dentro il combattimento (vedi DIALOGS): se non c'e' si prosegue subito
  var dlgUi = {
    box: $("dlg"), who: $("dlg-who"), text: $("dlg-text"),
    unit: "px",
    refit: function (w) { if ($("dlg").classList.contains("is-l")) $("dlg").style.left = (dlgUi.lx - w - 30) + "px"; }, // la nuvoletta si e' stretta: resta a 30 px da chi parla
    place: function (ln) { // di lato a chi parla: i personaggi sono impilati e i mostri hanno la targhetta sopra la testa, quindi sopra la nuvoletta coprirebbe i vicini
      var u = heroes.concat(mons).filter(function (x) { return x.name === ln.who || x.name.replace(/ [A-Z]$/, "") === ln.who; })[0] || heroes[0];
      if (!u) return;
      var b = $("dlg"), right = u.side === "h"; // i personaggi parlano verso destra, i mostri verso sinistra
      b.classList.toggle("is-r", right); b.classList.toggle("is-l", !right);
      dlgUi.lx = u.x + 25 - (u.size || 50) / 2; // bordo sinistro di chi parla: se la nuvoletta sta a sinistra si ancora li' (vedi refit)
      b.style.left = (right ? u.x + 50 + 30 : dlgUi.lx - 400 - 30) + "px";
      b.style.top = (u.y + 25 - 50) + "px";
    }
  };
  function talk(name) {
    return new Promise(function (res) {
      if (!(DIALOGS[name] || []).length) { res(); return; }
      root.classList.add("is-talking");
      startDialog(name, reduceMotion ? 0 : 250, function () { root.classList.remove("is-talking"); res(); }, dlgUi);
    });
  }
  function ys(n) { return n === 1 ? [470] : n === 2 ? [405, 535] : [340, 470, 600]; }
  // i mostri si impilano in blocchi alti (lato del pallino + 80 px: targhetta sopra e un po' d'aria), centrati sulla stessa fascia dei personaggi
  function monYs(list) {
    var tot = list.reduce(function (a, m) { return a + (m.size || 50) + 80; }, 0), at = 465 - tot / 2;
    return list.map(function (m) { var s = m.size || 50, cy = at + 70 + s / 2; at += s + 80; return cy - 25; }); // y del riquadro 50x50 che ha lo stesso centro
  }
  function makeUnit(u, x, y) {
    var h = u.side === "h", el = document.createElement("div");
    el.className = "ngb__unit " + (h ? "ngb__hero" : "ngb__mon") + (u.boss ? " ngb__mon--boss" : "");
    var sz = u.size || 50; u.size = sz; // x, y = angolo del riquadro 50x50; il pallino piu' grande tiene lo stesso centro
    el.style.left = (x + 25 - sz / 2) + "px"; el.style.top = (y + 25 - sz / 2) + "px"; el.style.width = sz + "px"; el.style.height = sz + "px";
    el.innerHTML = '<span class="ngb__hname"></span>' + // il nome sta sotto il pallino, per tutti (dei mostri non si vedono i PV)
      '<div class="ngb__mover"><div class="ngb__bob' + (h ? " ngb__bob--hero" : "") + '"><i class="ngb__ball ngb__ball--' + (h ? "hero" : "mon") + '"></i></div>' + (h ? '<svg class="ngb__astio" viewBox="0 0 100 100" aria-hidden="true"><path class="ngb__atr" d="M38.9 80.5 A32.5 32.5 0 0 1 38.9 19.5" pathLength="100"/><path class="ngb__afl" d="M38.9 80.5 A32.5 32.5 0 0 1 38.9 19.5" pathLength="100"/></svg>' : '') + '</div><i class="ngb__shadow"></i>';
    el.querySelector(".ngb__hname").textContent = dname(u); el.querySelector(".ngb__hname").style.top = (sz + 15) + "px";
    u.el = el; u.x = x; u.y = y; u.mover = el.querySelector(".ngb__mover"); u.bob = el.querySelector(".ngb__bob");
    if (!h) {
      el.addEventListener("click", function () {
        if (!picking || !alive(u)) return;
        var r = picking; picking = null;
        mons.forEach(function (m) { m.el.classList.remove("is-target"); });
        r(u);
      });
    }
    $("units").appendChild(el);
  }
  function renderAll() {
    heroes.forEach(function (h) {
      h.row.querySelector(".ngb__f").style.width = (100 * h.hp / h.max) + "%";
      h.row.querySelector(".ngb__hv").textContent = h.hp + " / " + h.max;
      h.row.querySelector(".ngb__f--mp").style.width = (100 * h.mp / h.mpMax) + "%";
      h.row.querySelector(".ngb__mv").textContent = h.mp + " / " + h.mpMax;
      h.el.querySelector(".ngb__afl").style.strokeDasharray = h.astio + " 100"; // arco Astio sotto il cerchio
      h.el.classList.toggle("is-astio", h.astio >= 100 && h.hp > 0);
      h.row.classList.toggle("is-ko", h.hp <= 0); h.el.classList.toggle("is-ko", h.hp <= 0);
    });
    renderTurns();
  }
  // barra dei turni: chi manca in questo giro (il primo e' di turno), poi il giro dopo e cosi' via fino a 10 turni, senza separatori (uno puo' giocare due volte di fila); i caduti spariscono
  var turnOrder = [], turnAt = 0;
  function byTurn(list) { return list.filter(alive).sort(function (a, b) { return (b.vel - a.vel) || ((b.side === "h" ? 1 : 0) - (a.side === "h" ? 1 : 0)); }); }
  function renderTurns() {
    var box = $("turns"), rest = turnOrder.slice(Math.max(0, turnAt)).filter(alive), n = 0;
    box.innerHTML = "";
    if (!active || !turnOrder.length) return;
    function add(u, now) {
      var k = document.createElement("span"), dn = dname(u), m = dn.match(/^(\S)\S*( [A-Z])?$/);
      k.className = "ngb__tk" + (u.side === "h" ? "" : " ngb__tk--mon") + (u.boss ? " ngb__tk--boss" : "") + (now ? " is-now" : "");
      k.textContent = m ? m[1] + (m[2] || "").trim() : dn.charAt(0); k.title = dn;
      box.appendChild(k); n++;
    }
    rest.forEach(function (u, i) { if (n < 10) add(u, i === 0 && turnAt >= 0); });
    var full = byTurn(heroes.concat(mons)); // poi i giri dopo, ripetendo lo stesso ordine, finche' non si arriva a 10 turni
    while (n < 10 && full.length) {
      full.forEach(function (u) { if (n < 10) add(u, false); });
    }
  }
  function setTurn(h) { heroes.forEach(function (x) { x.row.classList.toggle("is-turn", x === h); }); }
  function cmds(on, h, delay) { // delay: ms prima che i comandi comincino a comparire (fade in)
    var box = $("cmdbox");
    box.style.setProperty("--cd", (on ? delay || 0 : 0) + "ms");
    box.classList.toggle("has-limit", !!(on && h && h.astio >= 100));
    if (on && h) { box.style.left = "170px"; box.style.top = (h.y + 25 - 130) + "px"; } // a sinistra: il bordo destro dei pallini sta sulla stessa linea del lato sinistro della barra dei turni (410 px); in verticale centrati sul pallino del personaggio
    box.classList.toggle("is-on", !!on);
    if (!on) closeSub();
    [].forEach.call(box.querySelectorAll(".ngb__cb"), function (b) {
      var c = b.getAttribute("data-c"); b.disabled = !on || !(c === "attack" || c === "skill" || (c === "flee" && FIGHTS[curFight - 1] && FIGHTS[curFight - 1].flee)); // Oggetti: ancora senza contenuto; Fuga: solo nei combattimenti ripetuti all'indietro
    });
  }
  // Comandi: i pallini restano visibili per tutto il turno; il nome di ciascuno compare a sinistra (in 0,25 s) quando il mouse e' sul pallino (vedi CSS .ngb__cl)
  function closeSub() { $("cmdbox").classList.remove("has-menu"); var s = $("sub"); s.classList.remove("is-open"); s.innerHTML = ""; s.setAttribute("data-k", ""); }
  function pop(txt, cls, el) {
    var r = el.getBoundingClientRect(), st = stage.getBoundingClientRect(), k = st.width / 1920;
    var d = document.createElement("div"); d.className = "ngb__dmg" + (cls ? " ngb__dmg--" + cls : ""); d.textContent = txt;
    d.style.left = ((r.left - st.left) / k + (r.width / k) / 2 - 30) + "px"; d.style.top = ((r.top - st.top) / k - 60) + "px";
    $("fx").appendChild(d); window.setTimeout(function () { d.remove(); }, 1000);
  }
  // Menu a sinistra dei pallini, sopra i nomi dei comandi: "skill" = Magie e Abilita' (solo le colonne che il personaggio ha); "attack" (con l'Astio carico) = Attacco semplice e mosse Astio
  function openMenu(k) {
    var sb = $("sub"), hh = waiting.hero, box = $("cmdbox"), cols = [];
    if (sb.classList.contains("is-open") && sb.getAttribute("data-k") === k) { closeSub(); return; }
    function addMoves(d, list, kind) {
      if (!list.length) { var np = document.createElement("p"); np.className = "ngb__limnone"; setK(np, kind === "limit" ? "nb.nomove" : "nb.none"); d.appendChild(np); }
      list.forEach(function (mv) { // il costo in PM delle magie e' ancora da decidere
        var o = document.createElement("button");
        o.type = "button"; o.className = "ngb__cmd"; o.innerHTML = mv.name + '<small><span data-i18n="nb.power">' + TT("nb.power") + "</span> " + String(mv.pot).replace(".", ",") + "</small>";
        o.addEventListener("click", function () { act(kind, mv); });
        d.appendChild(o);
      });
    }
    sb.innerHTML = "";
    if (k === "attack") {
      var d = document.createElement("div"), plain = document.createElement("button"), t = document.createElement("b");
      d.className = "ngb__subc"; plain.type = "button"; plain.className = "ngb__cmd"; setK(plain, "nb.attack"); plain.addEventListener("click", function () { act("attack"); }); d.appendChild(plain);
      t.className = "ngb__limt"; setK(t, "nb.astio"); d.appendChild(t); addMoves(d, hh.limits, "limit"); sb.appendChild(d); cols = [d];
    } else {
      var defs = [];
      if (hh.spells.length) defs.push(["nb.magic", hh.spells]);
      if (hh.skills.length) defs.push(["nb.skill", hh.skills]);
      if (!defs.length) defs = [["nb.magic", []], ["nb.skill", []]]; // nessuna ancora: la finestra si vede lo stesso, con le due colonne vuote
      defs.forEach(function (col) {
        var d = document.createElement("div"), t = document.createElement("b");
        d.className = "ngb__subc"; t.className = "ngb__limt"; setK(t, col[0]); d.appendChild(t); addMoves(d, col[1], "skill"); sb.appendChild(d); cols.push(d);
      });
    }
    sb.setAttribute("data-k", k); sb.classList.add("is-open"); box.classList.add("has-menu"); // coi nomi nascosti: il menu e' sopra il loro posto
    sb.style.left = (345 - sb.offsetWidth) + "px"; // a sinistra dei pallini (15 px di distanza, come i nomi), sopra i nomi dei comandi
    sb.style.top = Math.max(200, Math.min(parseFloat(box.style.top), 840 - sb.offsetHeight)) + "px"; // in alto allineato ai comandi, senza finire sulle schede
  }
  [].forEach.call(document.querySelectorAll("#ngb-cmdbox .ngb__cb"), function (b) {
    var c = b.getAttribute("data-c");
    b.addEventListener("click", function () {
      if (!waiting) return;
      if (c === "attack") { if (waiting.hero.astio >= 100) openMenu("attack"); else act("attack"); return; }
      if (c === "skill") openMenu("skill");
    });
  });

  function reset(n, again) {
    runId++; curFight = n; turnsDone = 0; var f = FIGHTS[n - 1];
    if (again) PARTY.forEach(function (h, i) { h.hp = snap[i]; h.astio = snapA[i]; }); else { snap = PARTY.map(function (h) { return h.hp; }); snapA = PARTY.map(function (h) { return h.astio; }); }
    heroes = PARTY.slice(0, f.heroes); mons = [];
    f.mons.forEach(function (t, i) {
      var same = f.mons.filter(function (x) { return x === t; }).length, before = f.mons.slice(0, i).filter(function (x) { return x === t; }).length;
      mons.push({ side: "m", nk: t.nk, sfx: same > 1 ? " " + "ABC".charAt(before) : "", name: same > 1 ? t.name + " " + "ABC".charAt(before) : t.name, hp: t.max, max: t.max, atk: t.atk, def: t.def, vel: t.vel, boss: !!t.boss, size: t.size || 50 });
    });
    $("units").innerHTML = ""; $("status").innerHTML = "";
    var hy = ys(heroes.length), my = monYs(mons);
    heroes.forEach(function (h, i) {
      makeUnit(h, 560, hy[i]);
      var r = document.createElement("div"); r.className = "ngb__h";
      r.innerHTML = '<b></b><div class="ngb__st"><em>PV</em><div class="ngb__bar2"><div class="ngb__f ngb__f--hp"></div></div><span class="ngb__hv"></span></div><div class="ngb__st"><em>PM</em><div class="ngb__bar2"><div class="ngb__f ngb__f--mp"></div></div><span class="ngb__mv"></span></div>';
      r.firstChild.textContent = h.name; h.row = r; $("status").appendChild(r);
    });
    mons.forEach(function (m, i) { makeUnit(m, 1310, my[i]); });
    $("result").classList.remove("is-open"); picking = null; waiting = null;
    turnOrder = byTurn(heroes.concat(mons)); turnAt = -1; closeSub(); cmds(false); renderAll();
  }

  async function run(id) {
    await talk("in" + curFight); if (id !== runId || !active) return; // eventuale dialogo a inizio scontro
    while (id === runId && active) {
      var order = turnOrder = byTurn(heroes.concat(mons));
      for (var i = 0; i < order.length; i++) {
        var u = order[i];
        if (id !== runId || !active) return;
        if (!alive(u)) continue;
        turnAt = i; turnsDone++; renderTurns();
        var r = u.side === "h" ? await heroTurn(u, id) : await monTurn(u, id);
        if (r === "end" || id !== runId) return;
      }
    }
  }
  async function heroTurn(h) {
    setTurn(h);
    // i comandi compaiono con un fade in: la prima volta 0,5 s dopo che il riquadro e' comparso (1 s dall'apertura), poi 0,25 s dopo l'inizio di ogni turno
    cmds(true, h, SLOW * (turnsDone <= 1 ? Math.max(0, 1000 - (performance.now() - openedAt)) : 250));
    var r = await new Promise(function (res) { waiting = { hero: h, resolve: res }; });
    setTurn(null); return r;
  }
  function pick() {
    var al = mons.filter(alive);
    if (al.length === 1) return Promise.resolve(al[0]);
    al.forEach(function (m) { m.el.classList.add("is-target"); });
    return new Promise(function (res) { picking = res; });
  }
  async function strike(a, d, pot) {
    var v = pot * a.atk * a.atk / (a.atk + d.def) * (0.9 + Math.random() * 0.2), crit = Math.random() < 0.1;
    if (crit) v *= 1.5;
    v = Math.max(1, Math.round(v));
    a.mover.style.setProperty("--lx", (d.x - a.x + (a.side === "h" ? -60 - ((d.size || 50) - 50) / 2 : 60)) + "px"); a.mover.style.setProperty("--ly", (d.y - a.y) + "px");
    a.mover.classList.add("ngb__lunge"); await sleep(230 * SLOW);
    var before = d.hp; d.hp = Math.max(0, d.hp - v);
    if (d.side === "h") d.astio = d.hp <= 0 ? 0 : Math.min(100, d.astio + ASTIO_K * 100 * (before - d.hp) / d.max); // PV persi -> Astio; se cade si svuota
    d.mover.classList.add("ngb__hit"); pop((crit ? "! " : "") + "-" + v, a.side === "h" ? "" : "take", d.bob); renderAll();
    await sleep(420 * SLOW); d.mover.classList.remove("ngb__hit"); a.mover.classList.remove("ngb__lunge"); await sleep(250 * SLOW);
    return { v: v, crit: crit };
  }
  async function act(kind, lim) {
    if (!waiting) return;
    var w = waiting, h = w.hero, run = runId; waiting = null; cmds(false);
    var t = await pick(); if (run !== runId) return;
    var mv = kind === "limit" || kind === "skill" ? lim : null; // mossa scelta nelle finestrelle (Astio o Abilita'/Magie)
    if (kind === "limit") { h.astio = 0; renderAll(); } // usare una mossa Astio svuota tutta la barra
    await strike(h, t, mv ? mv.pot : 1); if (run !== runId) return;
    await sleep(600 * SLOW); if (run !== runId) return;
    if (!alive(t)) {
      t.mover.classList.add("ngb__dead"); t.el.classList.add("is-dead"); await sleep(900 * SLOW); if (run !== runId) return;
      if (!mons.some(alive)) { await victory(run); w.resolve("end"); return; }
    }
    w.resolve("ok");
  }
  async function monTurn(m, run) {
    var al = heroes.filter(alive), t = al[rand(0, al.length - 1)];
    await strike(m, t, 1); if (run !== runId) return "end";
    await sleep(700 * SLOW); if (run !== runId) return "end";
    if (!alive(t)) { await sleep(900 * SLOW); if (run !== runId) return "end"; }
    if (!heroes.some(alive)) { await defeat(run); return "end"; }
  }
  function showResult(title, text, text2, btn, fn) {
    setK($("res-title"), title); setK($("res-text"), text); setK($("res-text2"), text2); setK($("res-btn"), btn); // sono chiavi di js/i18n/
    $("res-btn").onclick = function () { $("res-btn").onclick = null; fn(); };
    $("result").classList.add("is-open"); $("res-btn").focus({ preventScroll: true });
  }
  async function victory(run) {
    turnOrder = []; renderTurns();
    await sleep(300 * SLOW); if (run !== runId) return;
    await talk("out" + curFight); if (run !== runId) return; // eventuale dialogo a scontro vinto
    showResult("nb.victory", FIGHTS[curFight - 1].win, "nb.rewards", "nb.continue", function () { if (onEnd) onEnd(); }); // la finestrella compare con un fade in di 0,5 s; "Continua" fa sparire insieme finestrella e riquadro
  }
  // Game over: cosa succede lo decide la partita (vedi setDefeat): se c'e' un salvataggio si torna all'ultimo falo', altrimenti si ricomincia da capo
  var defeatInfo = null;
  async function defeat(run) {
    turnOrder = []; renderTurns();
    await sleep(400 * SLOW); if (run !== runId) return;
    var d = defeatInfo ? defeatInfo() : { text: "", btn: "nb.retry", go: function () { reset(curFight, true); run(runId); } };
    showResult("nb.gameover", d.text, "", d.btn, d.go);
  }

  // apre lo scontro n (1 = B, 2 = C, 3 = D)
  function open(n) {
    active = true; onEnd = function () { active = false; runId++; endBattle(n); };
    reset(n, false); fit();
    root.hidden = false; void root.offsetWidth; root.classList.add("is-in"); openedAt = performance.now();
    return sleep(1000 * SLOW).then(function () { run(runId); }); // il riquadro compare in 0,5 s, il primo turno parte 0,5 s dopo
  }
  // prova dei dialoghi (modalita' creatore): il riquadro si apre (0,5 s) e si richiude subito, lo scontro conta come vinto e non parte
  function skip(n) {
    active = true; reset(n, false); fit();
    root.hidden = false; void root.offsetWidth; root.classList.add("is-in");
    return sleep(500 * SLOW).then(function () { active = false; runId++; endBattle(n); });
  }
  function close() {
    root.classList.remove("is-in");
    return sleep(500 * SLOW).then(function () { root.hidden = true; });
  }
  // cambio lingua durante lo scontro: i nomi dei mostri (sotto i pallini e nella barra dei turni) si riscrivono
  document.addEventListener("tfs:lang", function () {
    heroes.concat(mons).forEach(function (u) { var n = u.el && u.el.querySelector(".ngb__hname"); if (n) n.textContent = dname(u); });
    if (active) renderTurns();
  });
  return {
    open: open, close: close, skip: skip,
    setDefeat: function (fn) { defeatInfo = fn; },
    hp: function () { return PARTY.map(function (h) { return h.hp; }); },
    astio: function () { return PARTY.map(function (h) { return h.astio; }); },
    restore: function (arr, as) { PARTY.forEach(function (h, i) { h.hp = arr && arr[i] > 0 ? arr[i] : h.max; h.astio = as && as[i] > 0 && h.hp > 0 ? as[i] : 0; }); },
    resetParty: function () { PARTY.forEach(function (h) { h.hp = h.max; h.astio = 0; }); }
  };
})();
