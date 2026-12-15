/* Pulsante Info (la "i" in basso a destra): è un interruttore, parte sempre spento.
   Acceso:
   - compare un piccolo pop-up che dice di fermare il mouse 2 secondi su un elemento. Si apre a ogni accensione, si chiude con la x
     o da solo dopo circa 5 secondi, ma quei 5 secondi corrono solo mentre il visitatore fa qualcosa (muove il mouse, clicca, scrive, scorre);
   - fermando il mouse 2 secondi su un elemento spiegabile compare un fumetto sopra (o sotto) il mouse, con la sua spiegazione.
   Quali elementi si spiegano: la lista qui sotto (elementi comuni) più quelle della pagina (window.TFS_INFO_TIPS, [selettore, chiave]).
   La chiave è il nome dopo "info." in js/i18n.js (es. "music" -> info.music). Vale l'elemento più interno che corrisponde.
   Un elemento spento (classe is-disabled o is-off) aggiunge "Non ancora disponibile." alla sua spiegazione.
   Si usa solo nelle pagine che includono questo file: nelle altre il pulsante Info resta spento e barrato. */

(function () {
  var btn = document.getElementById("info");
  if (!btn) return;

  var DWELL_MS = 2000;      // tempo da fermi su un elemento prima del fumetto
  var POP_ACTIVE_MS = 5000; // secondi di attività prima che il pop-up si chiuda da solo
  var ACTIVE_WINDOW_MS = 1200; // un gesto conta come "attività" per questo tempo

  var tips = [
    [".music", "music"],
    [".lang", "lang"],
    ["#discord", "discord"],
    ["#twitch", "twitch"],
    ["#coffee", "coffee"],
    ["#home-link", "home"],
    ["#info", "info"],
    ["#steam", "steam"],
    ["#timeline", "timeline"],
    [".wall", "wall"]
  ].concat(window.TFS_INFO_TIPS || []);

  var on = false;
  var cur = null;       // elemento su cui sta fermo il mouse
  var dwellTimer = 0;
  var mouse = { x: 0, y: 0 };
  var lastAct = 0;
  var popTimer = 0;
  var popElapsed = 0;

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
  var popText = document.createElement("span");
  var popClose = document.createElement("button");
  popClose.type = "button";
  popClose.className = "info-pop__close";
  popClose.textContent = "×";
  pop.appendChild(popText);
  pop.appendChild(popClose);

  // ---------- pop-up iniziale ----------
  function placePop() {
    var r = btn.getBoundingClientRect();
    var w = pop.offsetWidth;
    var h = pop.offsetHeight;
    var left = Math.min(Math.max(8, r.right - w), window.innerWidth - w - 8);
    pop.style.left = left + "px";
    pop.style.top = Math.max(8, r.top - h - 14) + "px";
  }

  function openPop() {
    popText.textContent = t("info.hint") || "";
    popClose.setAttribute("aria-label", t("info.close") || "");
    pop.classList.add("is-on");
    placePop();
    popElapsed = 0;
    window.clearInterval(popTimer);
    popTimer = window.setInterval(function () {
      // il tempo scorre solo se il visitatore ha fatto qualcosa da poco
      if (Date.now() - lastAct < ACTIVE_WINDOW_MS) popElapsed += 200;
      if (popElapsed >= POP_ACTIVE_MS) closePop();
    }, 200);
  }

  function closePop() {
    window.clearInterval(popTimer);
    pop.classList.remove("is-on");
  }

  popClose.addEventListener("click", function (e) {
    e.stopPropagation();
    closePop();
  });

  // ---------- fumetto ----------
  function find(el) {
    for (var n = el; n && n !== document; n = n.parentElement) {
      for (var i = 0; i < tips.length; i++) {
        if (n.matches && n.matches(tips[i][0])) return { node: n, key: tips[i][1] };
      }
    }
    return null;
  }

  function hideTip() {
    window.clearTimeout(dwellTimer);
    tip.classList.remove("is-on");
  }

  function showTip(hit) {
    var text = t("info." + hit.key);
    if (!text) return;
    if (hit.node.classList.contains("is-disabled") || hit.node.classList.contains("is-off")) {
      text += " " + (t("info.soon") || "");
    }
    tip.textContent = text;
    var go = function () {
      if (!on || cur !== hit.node) return;
      // si misura col fumetto invisibile, poi si mette sopra il mouse (o sotto, se sopra non c'è posto)
      tip.style.left = "0px";
      tip.style.top = "0px";
      var w = tip.offsetWidth;
      var h = tip.offsetHeight;
      var gap = 22;
      var left = Math.min(Math.max(8, mouse.x - w / 2), window.innerWidth - w - 8);
      var below = mouse.y - h - gap < 8;
      var top = below ? mouse.y + gap + 6 : mouse.y - h - gap;
      tip.classList.toggle("is-below", below);
      tip.style.setProperty("--ax", Math.min(Math.max(14, mouse.x - left), w - 14) + "px");
      tip.style.left = left + "px";
      tip.style.top = top + "px";
      tip.classList.add("is-on");
    };
    // il font corsivo del fumetto si scarica al primo uso: si aspetta che ci sia, per misurare giusto
    if (document.fonts && document.fonts.load) {
      document.fonts.load('italic 400 15px "Playfair Display"', text).then(go, go);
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
    dwellTimer = window.setTimeout(function () { showTip(hit); }, DWELL_MS);
  }

  document.addEventListener("mouseover", function (e) {
    if (!on) return;
    var hit = find(e.target);
    var node = hit ? hit.node : null;
    if (node === cur) return;
    arm(e.target);
  });

  document.addEventListener("mouseout", function (e) {
    if (on && !e.relatedTarget) { cur = null; hideTip(); } // il mouse esce dalla finestra
  });

  document.addEventListener("mousemove", function (e) {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    lastAct = Date.now();
  });
  ["mousedown", "keydown", "wheel", "scroll", "touchstart"].forEach(function (type) {
    document.addEventListener(type, function () {
      lastAct = Date.now();
      if (type === "mousedown" && on && cur) arm(cur); // un click fa sparire il fumetto: se il mouse resta fermo ricomincia il conto
    }, true);
  });

  // ---------- interruttore ----------
  function setOn(v) {
    on = v;
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    document.body.classList.toggle("is-info", on);
    hideTip();
    cur = null;
    if (on) {
      lastAct = Date.now();
      openPop();
    } else {
      closePop();
    }
  }

  btn.classList.remove("is-disabled");
  btn.removeAttribute("aria-disabled");
  btn.setAttribute("aria-pressed", "false");
  btn.setAttribute("tabindex", "0");
  btn.addEventListener("click", function (e) {
    e.preventDefault();
    setOn(!on);
  });
  btn.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOn(!on); }
  });

})();
