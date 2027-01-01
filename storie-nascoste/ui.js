/* Parte "dopo il click" della pagina "Storie nascoste" (l'ingresso con la lente sta in script.js).
   Ogni saga è uno stendardo appeso all'asta: all'ingresso cadono, cliccandone uno si strappa (cade a pezzi), gli altri risalgono e compare il testo.
   Il brandello rimasto in alto è il pulsante per tornare agli stendardi (e il tasto Esc).
   Se la saga ha più capitoli, sotto al titolo ci sono le schede per sceglierli; ogni capitolo può avere la sua immagine.

   Tutto nasce da storie.json (vedi il suo campo "_nota"); finché è vuoto compare solo un avviso. */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var page = document.getElementById("page");
  var ui = document.getElementById("sn-ui");
  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var sagas = [];
  var flags = [];
  var sagaIdx = -1;
  var chapIdx = 0;
  var state = "empty"; // empty | pick | tear | read
  var busy = false;
  var remnant = null;

  var els = {
    rod: document.getElementById("sn-rod"),
    flags: document.getElementById("sn-flags"),
    msg: document.getElementById("sn-msg"),
    rd: document.getElementById("sn-rd"),
    sc: document.getElementById("sn-sc"),
    rtitle: document.getElementById("sn-rtitle"),
    tabs: document.getElementById("sn-tabs"),
    rline: document.getElementById("sn-rline"),
    rbody: document.getElementById("sn-rbody")
  };

  function tr(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }
  function entered() { return page.classList.contains("is-entered"); }
  // misure del sito (--vw si ferma quando la finestra è più larga del disegno): con i vw puri gli stendardi si spostavano rispetto all'asta
  function vw(px) { return "calc(" + (px / 19.2).toFixed(5) + " * var(--vw))"; }
  function ms(n) { return reduceMotion ? 1 : n; }
  function setState(s) { state = s; ui.setAttribute("data-state", s); }

  function label(el, key) {
    el.setAttribute("data-i18n", key);
    el.textContent = tr(key);
  }

  /* ---------- testi nella lingua del sito ---------- */

  // { "it": "...", "en-US": "..." }: lingua del sito, poi la stessa lingua di base (en-GB usa en-US, es-419 usa es), poi inglese, poi la prima che c'è
  function L(obj) {
    if (!obj) return "";
    if (typeof obj === "string") return obj;
    var code = document.documentElement.lang || "";
    if (obj[code]) return obj[code];
    var base = code.split("-")[0];
    var near = Object.keys(obj).filter(function (k) { return k.split("-")[0] === base; })[0];
    return obj[near] || obj["en-US"] || obj[Object.keys(obj)[0]] || "";
  }

  function textLang(data) {
    var code = document.documentElement.lang || "";
    if (data.testi[code]) return code;
    var base = code.split("-")[0];
    var near = Object.keys(data.testi).filter(function (k) { return k.split("-")[0] === base; })[0];
    return near || data.lingua;
  }

  /* ---------- gli stendardi ---------- */


  // lo stemma al centro del drappo (non c'è se lo stendardo ha un'immagine sua)
  var CREST = '<svg class="sn__crest" viewBox="0 0 70 70" aria-hidden="true"><path d="M35 3 67 35 35 67 3 35z M35 13 57 35 35 57 13 35z"/><circle cx="35" cy="35" r="11"/><path class="sn__crest-fill" d="M35 28 42 35 35 42 28 35z"/></svg>';

  function build() {
    els.flags.textContent = "";
    flags = [];
    var n = sagas.length;
    if (!n) return;
    // larghezza: 170 px, meno se sono tanti; lo spazio lungo l'asta (da 50 a 1870) si divide in parti uguali, a multipli di 5
    var bw = Math.min(170, Math.floor((1820 - (n + 1) * 30) / n / 5) * 5);
    var gap = Math.floor((1820 - n * bw) / (n + 1) / 5) * 5;
    var total = n * bw + (n - 1) * gap;
    var x0 = (1920 - total) / 2;
    sagas.forEach(function (s, i) {
      var f = document.createElement("div");
      f.className = "sn__flag";
      f.setAttribute("role", "button");
      f.setAttribute("tabindex", "0");
      f.style.left = vw(x0 + i * (bw + gap));
      f.style.width = vw(bw);
      f.style.setProperty("--h", s.tinta == null ? 40 : s.tinta);
      if (s.immagine) f.style.setProperty("--img", 'url("' + s.immagine + '")');
      if (s.immagine) f.classList.add("has-img");
      f.innerHTML = '<div class="sn__cord"></div><div class="sn__hang"><div class="sn__cloth">' + CREST +
        '<div class="sn__nm"><span></span></div></div><i class="sn__tassel"></i><i class="sn__tassel"></i></div><div class="sn__roll"></div>';
      f.addEventListener("click", function () { openSaga(i); });
      f.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openSaga(i); } });
      els.flags.appendChild(f);
      flags.push(f);
    });
    names();
  }

  function names() {
    flags.forEach(function (f, i) {
      var t = L(sagas[i].nome);
      f.querySelector(".sn__nm span").textContent = t;
      f.setAttribute("aria-label", t);
    });
  }

  function anim(el, frames, opts) {
    opts.duration = ms(opts.duration);
    return el.animate(frames, opts);
  }

  /* ---------- il vento ---------- */

  // Un solo vento per tutti: soffia sempre da sinistra a destra, a folate, e passa da uno stendardo all'altro con un piccolo ritardo.
  // Ognuno cede un po' di più o un po' di meno. Il panno si piega di sbieco (skewX): in alto resta attaccato all'asta, in basso si sposta.
  var windy = [];
  var windFrame = 0;

  function gust(t) { // sempre positiva (da 0,1 a 1,7 gradi): non torna mai controvento
    return 0.9 + 0.5 * Math.sin(t * 0.9) + 0.3 * Math.sin(t * 2.1 + 1);
  }

  function blow(now) {
    var t = now / 1000;
    windy.forEach(function (w) {
      var ramp = Math.min(1, (now - w.from) / 1500); // appena caduto parte piano, senza scatti
      var give = 0.75 + 0.25 * Math.abs(Math.sin(w.i * 2.4 + 1));
      var deg = ramp * ramp * (3 - 2 * ramp) * (give * gust(t - w.i * 0.3) + 0.08 * Math.sin(t * 4.3 + w.i * 1.7));
      w.el.style.transform = "skewX(" + deg.toFixed(3) + "deg)";
    });
    windFrame = windy.length ? requestAnimationFrame(blow) : 0;
  }

  function sway(f, i) {
    if (reduceMotion) return;
    if (f._sw) f._sw.cancel();
    var w = { el: f, i: i, from: performance.now() };
    windy.push(w);
    f._sw = {
      cancel: function () {
        windy = windy.filter(function (x) { return x !== w; });
        f.style.transform = "";
      }
    };
    if (!windFrame) windFrame = requestAnimationFrame(blow);
  }

  /* ---------- l'entrata in scena: l'asta si apre dal centro, gli stendardi (arrotolati) si srotolano, compaiono i nomi, poi si alza il vento ---------- */

  var ROD_MS = 600;     // l'asta si allunga
  var HUNG_MS = 1500;   // qui sono tutti srotolati (contando dall'inizio dell'asta)
  var NAME_MS = 250;    // comparsa dei nomi
  var run = 0;          // cambia a ogni nuova scena: i timer vecchi non fanno più niente
  var OPEN = "inset(" + vw(-20) + " " + vw(-20) + " " + vw(-40) + " " + vw(-20) + ")";
  var SHUT = "inset(" + vw(-20) + " " + vw(-20) + " 100% " + vw(-20) + ")";

  function wait(n) { return reduceMotion ? 0 : n; }

  function later(n, fn) {
    var mine = run;
    window.setTimeout(function () { if (mine === run) fn(); }, wait(n));
  }

  // il rotolo segue il bordo del panno che scende, assottigliandosi, e alla fine sparisce
  function rollFrames(f) {
    var h = f.offsetHeight;
    return [
      { transform: "translateY(0) scaleY(1)", opacity: 1 },
      { opacity: 1, offset: 0.85 },
      { transform: "translateY(" + h + "px) scaleY(0.35)", opacity: 0 }
    ];
  }

  function reset(f) {
    if (f._sw) f._sw.cancel();
    f.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); });
    f.classList.remove("is-named", "is-torn");
  }

  // appare arrotolato dopo "show" millisecondi, si srotola da "from" per "long" millisecondi
  function unroll(f, show, from, long) {
    var opts = { duration: ms(long), delay: wait(from), easing: "cubic-bezier(.45,.05,.3,1)", fill: "backwards" };
    f.style.visibility = "visible";
    f.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms(150), delay: wait(show), fill: "backwards" });
    f.querySelector(".sn__hang").animate([{ clipPath: SHUT }, { clipPath: OPEN }], opts);
    f.querySelector(".sn__roll").animate(rollFrames(f), opts);
  }

  // si riarrotola fino all'asta e sparisce
  function rollUp(f, delay) {
    if (f._sw) f._sw.cancel();
    f.classList.remove("is-named");
    var opts = { duration: ms(600), delay: wait(delay), easing: "cubic-bezier(.6,0,.4,1)", fill: "both", direction: "reverse" };
    f.querySelector(".sn__hang").animate([{ clipPath: SHUT }, { clipPath: OPEN }], opts);
    f.querySelector(".sn__roll").animate(rollFrames(f), opts);
    f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms(150), delay: wait(delay + 600), fill: "forwards" });
  }

  function settle(named) {
    later(named, function () { flags.forEach(function (f) { f.classList.add("is-named"); }); });
    later(named + NAME_MS, function () {
      flags.forEach(function (f, i) { sway(f, i); });
      busy = false;
    });
  }

  // prima volta: asta e stendardi insieme, dal centro verso i lati
  function intro() {
    run++;
    busy = true;
    var mid = (flags.length - 1) / 2;
    els.rod.classList.add("is-hung");
    els.rod.animate(
      [{ left: "50%", right: "50%" }, { left: vw(65), right: vw(65) }],
      { duration: ms(ROD_MS), easing: "cubic-bezier(.4,0,.2,1)" }
    );
    flags.forEach(function (f, i) {
      var d = mid ? Math.abs(i - mid) / mid : 0; // 0 al centro, 1 alle estremità
      reset(f);
      unroll(f, d * 350, 500 + d * 100, HUNG_MS - 500 - d * 100);
    });
    settle(HUNG_MS);
  }

  // tornando dalla lettura l'asta c'è già: gli stendardi si srotolano di nuovo, a partire da quello scelto
  function again(focus) {
    run++;
    flags.forEach(function (f, i) {
      var d = Math.abs(i - focus);
      reset(f);
      unroll(f, d * 50, 150 + d * 50, 900);
    });
    settle(1050 + Math.max(focus, flags.length - 1 - focus) * 50);
  }

  // lo stendardo si spezza in due pezzi che cadono; in alto resta un brandello, che è il pulsante per tornare
  function tear(f) {
    var cloth = f.querySelector(".sn__cloth");
    var hang = cloth.parentNode;
    f.classList.add("is-torn");
    function make(clip) {
      var d = cloth.cloneNode(true);
      d.className = "sn__cloth sn__piece";
      d.style.clipPath = clip;
      hang.appendChild(d);
      return d;
    }
    var jag = [];
    for (var i = 0; i <= 10; i++) jag.push([50 + (i % 2 ? 5 : -5) + Math.sin(i * 2.3) * 3, i * 10]);
    var up = jag.map(function (q) { return q[0].toFixed(1) + "% " + q[1] + "%"; });
    var down = up.slice(0).reverse().slice(0, 9);
    var mirror = jag.slice(0).reverse().slice(0, 9).map(function (q) { return (100 - q[0]).toFixed(1) + "% " + q[1] + "%"; });
    var L1 = make("polygon(0 13%, 0 100%, 50% 93%, " + down.join(",") + ")");
    var R1 = make("polygon(100% 13%, 100% 100%, 50% 93%, " + mirror.join(",") + ")");
    var top = make("polygon(0 0, 100% 0, 100% 15%, 82% 20%, 64% 13%, 46% 22%, 28% 14%, 10% 21%, 0 16%)");
    top.className = "sn__cloth sn__piece sn__top";
    top.setAttribute("role", "button");
    top.setAttribute("tabindex", "0");
    top.setAttribute("aria-label", tr("sn.back"));
    top.addEventListener("click", back);
    top.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); back(); } });
    var lab = document.createElement("div");
    lab.className = "sn__rlab";
    lab.textContent = "\u2190 " + tr("sn.back");
    hang.appendChild(lab);
    cloth.style.visibility = "hidden";
    f.removeAttribute("role");
    f.removeAttribute("tabindex");
    f.style.pointerEvents = "none";
    anim(L1, [
      { transform: "none", opacity: 1 },
      { transform: "translate(-25%, 78%) rotate(-18deg)", opacity: 1, offset: 0.6 },
      { transform: "translate(-50%, 175%) rotate(-38deg)", opacity: 0 }
    ], { duration: 1250, easing: "cubic-bezier(.5,0,1,.7)", fill: "forwards" });
    anim(R1, [
      { transform: "none", opacity: 1 },
      { transform: "translate(28%, 84%) rotate(16deg)", opacity: 1, offset: 0.6 },
      { transform: "translate(55%, 180%) rotate(34deg)", opacity: 0 }
    ], { duration: 1500, easing: "cubic-bezier(.5,0,1,.7)", fill: "forwards" });
    return { pieces: [L1, R1, top, lab], cloth: cloth };
  }

  /* ---------- scelte ---------- */

  function openSaga(i) {
    if (busy || state !== "pick") return;
    busy = true;
    sagaIdx = i;
    chapIdx = 0;
    var f = flags[i];
    if (f._sw) f._sw.cancel();
    run++;
    ui.style.setProperty("--h", sagas[i].tinta == null ? 40 : sagas[i].tinta);
    setState("tear");
    anim(f, [{ transform: "rotate(0)" }, { transform: "rotate(-5deg)" }, { transform: "rotate(4deg)" }, { transform: "rotate(0)" }], { duration: 500 });
    window.setTimeout(function () { remnant = tear(f); }, ms(250));
    flags.forEach(function (g, k) { if (k !== i) rollUp(g, 100 + Math.abs(k - i) * 100); });
    renderReader();
    window.setTimeout(function () {
      setState("read");
      busy = false;
    }, ms(1000));
  }

  function back() {
    if (busy || state !== "read") return;
    busy = true;
    var i = sagaIdx;
    if (remnant) {
      remnant.pieces.forEach(function (p) { p.remove(); });
      remnant.cloth.style.visibility = "";
      var f = flags[i];
      f.style.pointerEvents = "";
      f.setAttribute("role", "button");
      f.setAttribute("tabindex", "0");
      remnant = null;
    }
    setState("pick");
    again(i);
  }

  /* ---------- lettura ---------- */

  function chapters() { return (sagas[sagaIdx] && sagas[sagaIdx].capitoli) || []; }

  function renderReader() {
    var s = sagas[sagaIdx];
    if (!s) return;
    var caps = chapters();
    els.rtitle.textContent = L(s.nome);
    els.tabs.textContent = "";
    if (caps.length > 1) {
      caps.forEach(function (c, k) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "sn__tab";
        b.setAttribute("role", "tab");
        b.setAttribute("aria-selected", k === chapIdx ? "true" : "false");
        b.textContent = L(c.nome);
        b.addEventListener("click", function () { chapIdx = k; renderReader(); });
        els.tabs.appendChild(b);
      });
    }
    renderChapter();
  }

  function renderChapter() {
    var s = sagas[sagaIdx];
    var c = chapters()[chapIdx];
    if (!c) return;
    // immagine dello stendardo (e del brandello): quella del capitolo, se c'è
    var f = flags[sagaIdx];
    var img = c.immagine || s.immagine;
    if (img) f.style.setProperty("--img", 'url("' + img + '")');
    else f.style.removeProperty("--img");
    Array.prototype.forEach.call(els.tabs.children, function (b, k) { b.setAttribute("aria-selected", k === chapIdx ? "true" : "false"); });
    els.rline.textContent = "";
    if (chapters().length > 1) els.rline.appendChild(document.createTextNode(L(c.nome)));
    if (c.minuti) {
      els.rline.appendChild(document.createTextNode((chapters().length > 1 ? " \u00b7 " : "") + c.minuti + " "));
      var m = document.createElement("span");
      m.setAttribute("data-i18n", "rb.min");
      m.textContent = tr("rb.min");
      els.rline.appendChild(m);
    }
    els.rline.style.display = els.rline.textContent ? "" : "none";
    els.sc.scrollTop = 0;
    loadText(c, sagaIdx + "/" + chapIdx);
  }

  function placeholder() {
    els.rbody.textContent = "";
    var p = document.createElement("p");
    p.className = "sn__placeholder";
    p.setAttribute("data-i18n", "sn.placeholder");
    p.textContent = tr("sn.placeholder");
    els.rbody.appendChild(p);
  }

  // File del capitolo: { "lingua": "it", "testi": { "it": ["...", "---", "..."], "en-US": [...] } }, come per i racconti
  function loadText(chap, key) {
    els.rbody.textContent = "";
    if (!chap.testo) { placeholder(); return; }
    fetch(chap.testo, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        if (key !== sagaIdx + "/" + chapIdx) return;
        var code = textLang(data);
        els.rbody.textContent = "";
        data.testi[code].forEach(function (testo) {
          if (testo === "---") { els.rbody.appendChild(document.createElement("hr")); return; }
          var p = document.createElement("p");
          p.lang = code;
          p.textContent = testo;
          els.rbody.appendChild(p);
        });
      })
      .catch(function () { if (key === sagaIdx + "/" + chapIdx) placeholder(); });
  }

  /* ---------- avvio ---------- */

  document.addEventListener("keydown", function (e) { if (e.key === "Escape") back(); });

  // entrando: prima svanisce "Clicca per entrare", poi compare l'interno, poi parte la scena
  var fell = false;
  function onEnter() {
    if (!entered() || fell || state !== "pick") return;
    fell = true;
    busy = true;
    later(2 * window.TFS_CONFIG.transition.fadeMs, intro);
  }
  new MutationObserver(onEnter).observe(page, { attributes: true, attributeFilter: ["class"] });

  // cambiando lingua cambiano i nomi e il testo aperto
  new MutationObserver(function () {
    if (!sagas.length) return;
    names();
    if (state === "read" || state === "tear") {
      renderReader();
      var lab = ui.querySelector(".sn__rlab");
      if (lab) lab.textContent = "\u2190 " + tr("sn.back");
      var top = ui.querySelector(".sn__top");
      if (top) top.setAttribute("aria-label", tr("sn.back"));
    }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  fetch("storie.json", { cache: "no-cache" })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      sagas = ((data && data.saghe) || []).filter(function (s) { return s.capitoli && s.capitoli.length; });
      if (!sagas.length) { setState("empty"); label(els.msg, "sn.soon"); return; }
      build();
      setState("pick");
      onEnter();
    })
    .catch(function () { label(els.msg, "sn.soon"); });
})();
