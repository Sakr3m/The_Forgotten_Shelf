/* Comportamento in comune delle finestre che si aprono sopra la pagina (Timeline, Steam).
   TFS_OVERLAY(o) accende il pulsante, costruisce la finestra alla prima apertura, rende inattivo il resto della pagina,
   chiude con Esc, con un clic sullo sfondo scurito o ripremendo il pulsante (con onlyButton solo così). Entra ed esce in dissolvenza.
   Le finestre stanno sopra a tutto: finché una è aperta si vede solo il suo pulsante (gli altri, lingua, lettore
   e barra in basso sono nascosti, vedi css/base.css), quindi non se ne possono aprire due insieme.

   o = {
     button: id del pulsante del guscio ("timeline", "steam"),
     enabled: true/false (da config.js),
     build: function (root, close),  // riempie la finestra e restituisce l'elemento che prende il fuoco
     render: function (),            // ridisegna i testi (all'apertura e al cambio di lingua)
     opened: function (),            // facoltativo, a ogni apertura
     closed: function (),            // facoltativo
     className: classe della finestra,
     onlyButton: true = si chiude solo ripremendo il pulsante (facoltativo),
     keep: id di altri pulsanti del guscio che restano accesi e usabili a finestra aperta (facoltativo)
   }
   Con il pulsante spento, "?<button>=anteprima" in fondo all'indirizzo lo accende solo per chi lo scrive. */

window.TFS_OVERLAY = function (o) {
  var btn = document.getElementById(o.button);
  if (!btn) return;
  var preview = new RegExp("[?&]" + o.button + "=anteprima(&|$)");
  if (!o.enabled && !preview.test(window.location.search)) return;

  var FADE = 500;     // ms, come la transizione di .tfs-window in css/base.css
  var root = null;    // la finestra (nasce alla prima apertura)
  var isOpen = false; // false già mentre si sta chiudendo
  var timer = 0;      // fine della dissolvenza in corso
  var focusEl = null;
  var frozen = [];    // parti della pagina rese inattive mentre la finestra è aperta
  var lit = [btn].concat((o.keep || []).map(function (id) { return document.getElementById(id); }));
  function setOver(v) { lit.forEach(function (el) { el.classList.toggle("is-over", v); }); }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    window.clearTimeout(timer);
    root.classList.remove("is-shown");
    // il resto torna subito, sotto la finestra che svanisce; il pulsante resta davanti fino alla fine
    document.body.classList.remove("has-window");
    timer = window.setTimeout(function () {
      root.hidden = true;
      setOver(false);
    }, FADE);
    frozen.forEach(function (el) { el.inert = false; });
    if (o.closed) o.closed();
    btn.focus();
  }

  function build() {
    root = document.createElement("div");
    root.className = o.className + " tfs-window";
    root.hidden = true;
    focusEl = o.build(root, close);
    root.addEventListener("click", function (e) {
      if (e.target === root && !o.onlyButton) close(); // clic sullo sfondo
      e.stopPropagation();            // la pagina sotto non deve reagire
    });
    root.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !o.onlyButton) close();
      e.stopPropagation();
    });
    document.body.appendChild(root);
  }

  function open() {
    if (!root) build();
    if (isOpen) return;
    isOpen = true;
    window.clearTimeout(timer);
    frozen = Array.prototype.filter.call(document.body.children, function (el) {
      return el !== root && lit.indexOf(el) < 0 && !el.inert;
    });
    frozen.forEach(function (el) { el.inert = true; });
    root.hidden = false;
    setOver(true);
    o.render();
    if (o.opened) o.opened();
    focusEl.focus();
    void root.offsetWidth; // fa partire la transizione da trasparente
    root.classList.add("is-shown");
    // il resto sparisce solo quando la finestra lo ha già coperto
    timer = window.setTimeout(function () { document.body.classList.add("has-window"); }, FADE);
  }

  function toggle() {
    if (isOpen) close();
    else open();
  }

  btn.classList.remove("is-disabled");
  btn.removeAttribute("aria-disabled");
  btn.setAttribute("aria-haspopup", "dialog");
  btn.tabIndex = 0;
  btn.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    toggle();
  });
  btn.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && isOpen && !o.onlyButton) {
      e.stopPropagation();
      close();
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      toggle();
    }
  });
  document.addEventListener("tfs:lang", function () {
    if (isOpen) o.render();
  });
};
