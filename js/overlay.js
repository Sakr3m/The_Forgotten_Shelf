/* Comportamento in comune delle finestre che si aprono sopra la pagina (Timeline, Steam).
   TFS_OVERLAY(o) accende il pulsante, costruisce la finestra alla prima apertura, rende inattivo il resto della pagina,
   chiude con Esc, con un clic sullo sfondo scurito o ripremendo il pulsante.
   Le finestre stanno sopra a tutto: finché una è aperta si vede solo il suo pulsante (gli altri, lingua, lettore
   e barra in basso sono nascosti, vedi css/base.css), quindi non se ne possono aprire due insieme.

   o = {
     button: id del pulsante del guscio ("timeline", "steam"),
     enabled: true/false (da config.js),
     build: function (root, close),  // riempie la finestra e restituisce l'elemento che prende il fuoco
     render: function (),            // ridisegna i testi (all'apertura e al cambio di lingua)
     opened: function (),            // facoltativo, a ogni apertura
     closed: function (),            // facoltativo
     className: classe della finestra
   }
   Con il pulsante spento, "?<button>=anteprima" in fondo all'indirizzo lo accende solo per chi lo scrive. */

window.TFS_OVERLAY = function (o) {
  var btn = document.getElementById(o.button);
  if (!btn) return;
  var preview = new RegExp("[?&]" + o.button + "=anteprima(&|$)");
  if (!o.enabled && !preview.test(window.location.search)) return;

  var root = null;    // la finestra (nasce alla prima apertura)
  var focusEl = null;
  var frozen = [];    // parti della pagina rese inattive mentre la finestra è aperta

  function close() {
    root.hidden = true;
    document.body.classList.remove("has-window");
    btn.classList.remove("is-over");
    frozen.forEach(function (el) { el.inert = false; });
    if (o.closed) o.closed();
    btn.focus();
  }

  function build() {
    root = document.createElement("div");
    root.className = o.className;
    root.hidden = true;
    focusEl = o.build(root, close);
    root.addEventListener("click", function (e) {
      if (e.target === root) close(); // clic sullo sfondo
      e.stopPropagation();            // la pagina sotto non deve reagire
    });
    root.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
      e.stopPropagation();
    });
    document.body.appendChild(root);
  }

  function open() {
    if (!root) build();
    if (!root.hidden) return;
    frozen = Array.prototype.filter.call(document.body.children, function (el) {
      return el !== root && el !== btn && !el.inert;
    });
    frozen.forEach(function (el) { el.inert = true; });
    root.hidden = false;
    document.body.classList.add("has-window");
    btn.classList.add("is-over");
    o.render();
    if (o.opened) o.opened();
    focusEl.focus();
  }

  function toggle() {
    if (root && !root.hidden) close();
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
    if (e.key === "Escape" && root && !root.hidden) {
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
    if (root && !root.hidden) o.render();
  });
};
