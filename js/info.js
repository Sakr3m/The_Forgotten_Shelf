/* Pulsante Info (la "i" in basso a destra): è un interruttore, parte sempre spento su ogni pagina (lo stato non si salva).
   Acceso:
   - compare una nuvoletta da fumetto che dice di fermare il mouse 2 secondi su un elemento. Si apre a ogni accensione e si chiude
     da sola dopo 5 secondi oppure al primo clic del visitatore, dove vuole;
   - fermando il mouse 1,5 secondi su un elemento spiegabile compare un fumetto con la sua spiegazione (sopra o sotto l'elemento, o dove sta il mouse se è grande).
   Quali elementi si spiegano: la lista qui sotto (elementi comuni) più quelle della pagina (window.TFS_INFO_TIPS, [selettore, chiave]).
   La chiave è il nome dopo "info." in js/i18n/ (es. "music" -> info.music). Vale l'elemento più interno che corrisponde.
   Il fumetto non compare mentre la nuvoletta iniziale è visibile né con il menu delle lingue aperto.
   Si usa solo nelle pagine che includono questo file: nelle altre il pulsante Info resta spento e barrato. */

(function () {
  var btn = document.getElementById("info");
  if (!btn) return;
  // Una pagina può avere altri interruttori uguali (attributo data-info-toggle), dove la "i" è coperta: fanno la stessa cosa
  var others = Array.prototype.slice.call(document.querySelectorAll("[data-info-toggle]"));
  var popFrom = btn;    // il pulsante da cui è stata accesa: la nuvoletta iniziale punta lì

  var DWELL_MS = 1500;      // tempo da fermi su un elemento prima del fumetto
  var POP_DELAY_MS = 250;   // dopo l'accensione la nuvoletta iniziale compare con questo ritardo
  var POP_MS = 5000;        // dopo questo tempo la nuvoletta iniziale si chiude da sola

  var tips = [
    [".music", "music"],
    [".lang", "lang"],
    ["#discord", "discord"],
    ["#twitch", "twitch"],
    ["#coffee", "coffee"],
    ["#home-link", "home"],
    ["#notice", "notice"],
    ["#info", "info"],
    ["#steam", "steam"],
    ["#timeline", "timeline"],
    [".wall", "wall"]
  ].concat(window.TFS_INFO_TIPS || []);

  var on = false;
  var cur = null;       // elemento su cui sta fermo il mouse
  var spot = null;      // il pulsante o campo preciso sotto il mouse, dentro quell'elemento: la codina punta lì
  var dwellTimer = 0;
  var mouse = { x: 0, y: 0 };
  var popTimer = 0;
  var popDelayTimer = 0;
  var popBusy = false;  // la nuvoletta iniziale è in attesa o visibile: finché c'è, i fumetti degli elementi non compaiono

  function t(key) {
    return window.TFS_T ? window.TFS_T(key) : undefined;
  }

  function make(cls, parent) {
    var d = document.createElement("div");
    d.className = cls;
    d.setAttribute("aria-hidden", "true");
    (parent || document.body).appendChild(d);
    return d;
  }

  var tip = make("info-tip");
  var pop = make("info-pop");
  pop.setAttribute("role", "status");
  pop.removeAttribute("aria-hidden");

  // ---------- nuvoletta iniziale ----------
  function placePop() {
    var r = popFrom.getBoundingClientRect();
    var w = pop.offsetWidth;
    var h = pop.offsetHeight;
    var left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8);
    pop.style.left = left + "px";
    pop.style.top = Math.max(8, r.top - h - 14) + "px";
    pop.style.setProperty("--ax", Math.min(Math.max(14, r.left + r.width / 2 - left), w - 14) + "px"); // la codina punta al centro della "i"
  }

  function openPop() {
    pop.textContent = t("info.hint") || "";
    window.clearTimeout(popTimer);
    window.clearTimeout(popDelayTimer);
    popBusy = true;
    var started = Date.now();
    var show = function () {
      if (!on) return;
      placePop();
      pop.classList.add("is-on");
      popTimer = window.setTimeout(closePop, POP_MS);
      // un clic qualsiasi (messo dopo quello che ha acceso il pulsante) la chiude
      window.setTimeout(function () { document.addEventListener("click", closePop, true); }, 0);
    };
    // compare POP_DELAY_MS dopo l'accensione (se il font arriva più tardi, appena c'è)
    var go = function () {
      popDelayTimer = window.setTimeout(show, Math.max(0, POP_DELAY_MS - (Date.now() - started)));
    };
    // il font da fumetto si scarica al primo uso: si aspetta che ci sia, per misurare giusto
    if (document.fonts && document.fonts.load) {
      document.fonts.load('italic 400 15px "Playfair Display"', pop.textContent).then(go, go);
    } else {
      go();
    }
  }

  function closePop() {
    window.clearTimeout(popTimer);
    window.clearTimeout(popDelayTimer);
    document.removeEventListener("click", closePop, true);
    pop.classList.remove("is-on");
    if (popBusy) {
      popBusy = false;
      // se il mouse sta fermo su un elemento, il conto dei 1,5 secondi parte solo adesso che la nuvoletta è sparita
      if (on && cur) arm(cur);
    }
  }

  // ---------- fumetto ----------
  function find(el) {
    for (var n = el; n && n !== document; n = n.parentElement) {
      for (var i = 0; i < tips.length; i++) {
        if (n.matches && n.matches(tips[i][0])) return { node: n, key: tips[i][1], anchor: !!tips[i][2], side: tips[i][2] === "side" };
      }
    }
    return null;
  }

  // dentro un elemento che si spiega (lettore, modulo, fila di pulsanti) la codina punta al pulsante o al campo sotto il mouse
  function inner(el, node) {
    var b = el.closest && el.closest("button, a, input, select, textarea, label");
    return b && node.contains(b) ? b : node;
  }

  function hideTip() {
    window.clearTimeout(dwellTimer);
    tip.classList.remove("is-on");
  }

  // menu delle lingue aperto: nessun fumetto (darebbe fastidio sopra l'elenco)
  function langOpen() {
    return !!document.querySelector('.lang [aria-expanded="true"]');
  }

  function showTip(hit) {
    if (langOpen()) return;
    var text = t("info." + hit.key);
    if (!text) return;
    // Una "nota" facoltativa (chiave info.<nome>Note) sta sotto, staccata dalla frase principale
    var note = t("info." + hit.key + "Note");
    tip.textContent = text;
    if (note) {
      var noteEl = document.createElement("div");
      noteEl.className = "info-tip__note";
      noteEl.textContent = note;
      tip.appendChild(noteEl);
    }
    var go = function () {
      // dentro una finestra in primo piano (<dialog>) il fumetto va messo lì, se no le resta sotto
      (hit.node.closest("dialog[open]") || document.body).appendChild(tip);
      if (!on || popBusy || langOpen() || cur !== hit.node) return;
      // una domanda aperta (dialog) sta sopra tutta la pagina: il fumetto deve starci dentro, se no resta sotto
      var host = hit.node.closest("dialog[open]") || document.body;
      if (tip.parentNode !== host) host.appendChild(tip);
      if (hit.node.getAttribute("aria-expanded") === "true") return; // ventaglio aperto: il fumetto lo coprirebbe
      // si misura col fumetto invisibile, poi si mette sopra il mouse (o sotto, se sopra non c'è posto)
      var r = hit.node.getBoundingClientRect();
      // Fumetto "di lato" (es. grandezze del testo): sta accanto all'elemento, dalla parte del bordo della pagina, e non lo copre;
      // si restringe se serve per starci. La codina punta al centro dell'elemento.
      var sideRight = r.left + r.width / 2 >= window.innerWidth / 2;
      tip.style.maxWidth = "";
      if (hit.side) {
        var room = sideRight ? window.innerWidth - r.right - 12 - 8 : r.left - 12 - 8;
        tip.style.maxWidth = Math.min(window.innerWidth * 0.15625, Math.max(120, room)) + "px";
      }
      tip.classList.remove("is-side-left", "is-side-right");
      tip.style.left = "0px";
      tip.style.top = "0px";
      var w = tip.offsetWidth;
      var h = tip.offsetHeight;
      if (hit.side) {
        var sl = sideRight ? r.right + 12 : r.left - 12 - w;
        var p = spot.getBoundingClientRect();
        var cy = p.top + p.height / 2;
        var st = Math.min(Math.max(8, cy - h / 2), window.innerHeight - h - 8);
        tip.classList.remove("is-below");
        tip.classList.add(sideRight ? "is-side-right" : "is-side-left");
        tip.style.setProperty("--ay", Math.min(Math.max(14, cy - st), h - 14) + "px");
        tip.style.left = sl + "px";
        tip.style.top = st + "px";
        tip.classList.add("is-on");
        return;
      }
      // Elementi piccoli (pallini, pulsanti), lettore, lingua e Muro: il fumetto sta sopra l'elemento (o sotto, se sopra non c'è posto),
      // con la codina al centro dell'elemento e poco fuori dal bordo (come la nuvoletta iniziale della "i").
      // Il corpo del fumetto può spostarsi di lato per restare nella pagina, la codina no. Gli elementi grandi (lista, testo del racconto...)
      // tengono il fumetto vicino al mouse.
      var anchored = hit.anchor || (r.width <= 160 && r.height <= 160) || hit.node.matches(".music, .lang, .wall");
      var q = spot.getBoundingClientRect();
      var ax = anchored || spot !== hit.node ? q.left + q.width / 2 : mouse.x;
      var left = Math.min(Math.max(8, ax - w / 2), window.innerWidth - w - 8);
      var below, top;
      if (anchored) {
        below = r.top - h - 12 < 8;
        top = below ? r.bottom + 12 : r.top - h - 12;
        // elemento alto quasi quanto la finestra (le pagine in Modalità lettura): né sopra né sotto, si punta al suo centro
        if (below && r.bottom + 12 + h > window.innerHeight - 8) {
          below = false;
          top = r.top + r.height / 2 - h - 12;
        }
      } else {
        var gap = 22;
        below = mouse.y - h - gap < 8;
        top = below ? mouse.y + gap + 6 : mouse.y - h - gap;
      }
      tip.classList.toggle("is-below", below);
      tip.style.setProperty("--ax", Math.min(Math.max(14, ax - left), w - 14) + "px");
      tip.style.left = left + "px";
      tip.style.top = top + "px";
      tip.classList.add("is-on");
    };
    // il font corsivo del fumetto si scarica al primo uso: si aspetta che ci sia, per misurare giusto
    if (document.fonts && document.fonts.load) {
      document.fonts.load('italic 400 15px "Playfair Display"', text + (note || "")).then(go, go);
    } else {
      go();
    }
  }

  function arm(el) {
    hideTip();
    cur = el;
    if (!el) return;
    var hit = find(el);
    if (!hit) { cur = null; return; }
    cur = hit.node;
    spot = inner(el, cur);
    if (popBusy || langOpen()) return; // la nuvoletta iniziale è ancora lì: il conto parte quando sparisce
    dwellTimer = window.setTimeout(function () { showTip(hit); }, DWELL_MS);
  }

  document.addEventListener("mouseover", function (e) {
    if (!on) return;
    var hit = find(e.target);
    var node = hit ? hit.node : null;
    if (node === cur && (!node || inner(e.target, node) === spot)) return;
    arm(e.target);
  });

  document.addEventListener("mouseout", function (e) {
    if (on && !e.relatedTarget) { cur = null; hideTip(); } // il mouse esce dalla finestra
  });

  document.addEventListener("mousemove", function (e) {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });
  ["mousedown", "keydown", "wheel", "scroll", "touchstart"].forEach(function (type) {
    document.addEventListener(type, function () {
      if (type === "mousedown" && on && cur) arm(cur); // un click fa sparire il fumetto: se il mouse resta fermo ricomincia il conto
    }, true);
  });

  // quando si apre il menu delle lingue, il fumetto in corso sparisce
  new MutationObserver(function () {
    if (langOpen()) { hideTip(); cur = null; }
  }).observe(document.body, { attributes: true, attributeFilter: ["aria-expanded"], subtree: true });

  // ---------- interruttore ----------
  function setOn(v) {
    on = v;
    [btn].concat(others).forEach(function (b) {
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    document.body.classList.toggle("is-info", on);
    hideTip();
    cur = null;
    btn.classList.toggle("is-released", !on); // spento: scuro subito, anche col mouse ancora sopra
    if (on) {
      openPop();
    } else {
      closePop();
    }
  }
  // l'effetto hover del pulsante torna normale quando il mouse esce o il pulsante perde il focus
  ["mouseleave", "blur"].forEach(function (type) {
    btn.addEventListener(type, function () { btn.classList.remove("is-released"); });
  });

  // Lo stato non si salva mai: ogni pagina parte con le informazioni spente (anche tornando indietro dalla cronologia del browser)
  window.addEventListener("pageshow", function (e) {
    if (e.persisted && on) setOn(false);
  });

  btn.classList.remove("is-disabled");
  btn.removeAttribute("aria-disabled");
  btn.setAttribute("aria-pressed", "false");
  btn.setAttribute("tabindex", "0");
  btn.addEventListener("click", function (e) {
    e.preventDefault();
    popFrom = btn;
    setOn(!on);
  });
  others.forEach(function (b) {
    b.addEventListener("click", function () { popFrom = b; setOn(!on); });
  });
  btn.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); popFrom = btn; setOn(!on); }
  });

})();
