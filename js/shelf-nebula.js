/* Nebulosa del Macroverso (solo home, dentro l'esperienza della scaffaliera, js/shelf.js): animazioni già registrate,
   il sito le riproduce e basta. Quattro video su fondo nero in assets/macroverso/ (672x672, 30 fotogrammi al secondo):
   idle = ferma; hover = la stessa, con il contorno che segue il flusso; click = il lampo quando la si apre;
   open = il giro che continua finché resta aperta (parte dove finisce click). Il nero sparisce con la fusione
   "screen" (css/shelf.css). window.TFS_NEBULA(box) restituisce { start, stop, set(hover, open) }. */

window.TFS_NEBULA = function (box) {
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var v = {}, timers = {};
  ["idle", "hover", "open", "click"].forEach(function (name) { // l'ordine è quello di sovrapposizione
    var el = document.createElement("video");
    el.src = "assets/macroverso/" + name + ".webm?v=20261229";
    el.muted = true;
    el.playsInline = true;
    el.preload = "auto";
    el.loop = name !== "click";
    el.className = "shelf__anim shelf__anim--" + name;
    box.appendChild(el);
    v[name] = el;
  });

  var running = false, hover = false, open = false;

  function show(name) {
    window.clearTimeout(timers[name]);
    v[name].classList.add("is-on");
    if (still) return;
    var p = v[name].play();
    if (p) p.catch(function () { /* riproduzione negata: resta il primo fotogramma */ });
  }
  // sfuma via, poi si ferma (un video fermo non costa nulla)
  function hide(name) {
    window.clearTimeout(timers[name]);
    v[name].classList.remove("is-on");
    timers[name] = window.setTimeout(function () { v[name].pause(); }, 600);
  }
  // il video ferma resta sotto a tutti: si mette in pausa quando il giro aperto lo copre per intero
  function rest() {
    window.clearTimeout(timers.idle);
    timers.idle = window.setTimeout(function () { v.idle.pause(); }, 600);
  }

  v.click.addEventListener("ended", function () {
    if (!open) return;
    v.open.currentTime = 0;
    show("open");
    hide("click");
    rest();
  });

  return {
    start: function () {
      if (running) return;
      running = true;
      ["hover", "open", "click"].forEach(function (n) { v[n].classList.remove("is-on"); v[n].pause(); });
      show("idle");
    },
    stop: function () {
      running = false;
      Object.keys(v).forEach(function (n) { window.clearTimeout(timers[n]); v[n].pause(); });
    },
    set: function (h, o) {
      if (!running) { hover = h; open = o; return; }
      if (o !== open) {
        open = o;
        if (!o) { hide("open"); hide("click"); show("idle"); }
        else if (still) show("open");
        else { v.click.currentTime = 0; show("click"); }
      }
      var want = h && !open;
      if (want !== hover) {
        hover = want;
        if (want) { v.hover.currentTime = v.idle.currentTime; show("hover"); }
        else hide("hover");
      }
    }
  };
};
