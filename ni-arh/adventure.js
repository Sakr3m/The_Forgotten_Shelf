/* Ni'Arh: salvataggio, scontri sulla tavola, cambio di mappa e riquadro falò. */

// ---- Salvataggio ----
// REGOLA: il gioco salva SOLO al falo' (appena ci si arriva e a ogni scelta fatta nel riquadro falo', finche' non lo si lascia). Mai altrove: niente
// salvataggi dopo i combattimenti o le mappe, se no si rovinerebbe a chi vuole cambiare qualcosa al falo'. Prima del primo falo' non c'e' nulla da
// caricare: con un game over si ricomincia da capo. Con un salvataggio, un game over riporta al falo' (con i PV di quando si e' arrivati).
// Per ora il salvataggio resta in memoria e in localStorage, ma non c'e' ancora "Continua" dal menu: una nuova partita lo azzera.
var SAVE = (function () {
  var KEY = "tfs-ni-arh-save", data = null;
  return {
    write: function (map, node, left) {
      data = { v: 1, map: map, node: node, left: !!left, party: NGB.hp(), astio: NGB.astio() };
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (err) {}
    },
    get: function () { return data; },
    reset: function () { data = null; }
  };
})();

// partita sulla tavola: tornando sulla scheda non si ricarica per aggiornare (js/update.js), si perderebbero i progressi
window.TFS_KEEP = function () { return board.classList.contains("is-in"); };

function startBattle(n) {
  board.classList.add("is-away"); // prima la tavola si sfoca (0,5 s), poi compare il riquadro (0,5 s)
  window.setTimeout(function () { if (window.TFS_CREATOR && window.TFS_SKIP_FIGHTS) NGB.skip(n); else NGB.open(n); }, reduceMotion ? 0 : 500);
}
// Fine scontro: il riquadro sfuma (0,5 s), poi la tavola torna nitida (0,5 s) e dopo altri 0,5 s parte l'eventuale dialogo.
// Senza dialogo il pallino successivo si abilita appena la tavola e' nitida.
function endBattle(n) {
  NGB.close().then(function () {
    board.classList.remove("is-away");
    if (n < 3) { // si rivela il pallino successivo (con la strada che porta li')
      NODES[n + 1].classList.remove("is-future");
      PATHS[n].classList.remove("is-future");
    }
    window.setTimeout(function () { // la tavola e' tornata nitida
      startDialog("fight" + n, reduceMotion ? 0 : 500, function () { // dopo l'eventuale dialogo si abilita il pallino successivo
        if (n === 3) { changeMap(2, 0, enableNext); return; } // finito il terzo scontro (e il suo dialogo) cambia la mappa
        enableNext();
        setNext(n + 1);
      });
    }, reduceMotion ? 0 : 500);
  });
}
function enableNext() {
  moving = false;
  board.classList.add("is-ready");
}

// Cambio di mappa: la tavola sfuma in 0,5 s, si ricompone (pedina su "at") e torna in 0,5 s. Poi "after" (di solito si abilita il pallino successivo).
function changeMap(m, at, after) {
  var ms = reduceMotion ? 0 : 500;
  moving = true;
  board.classList.remove("is-ready");
  setNext(-1);
  board.style.transition = "opacity " + ms + "ms ease";
  board.classList.remove("is-in");
  window.setTimeout(function () {
    mapNo = m;
    var types = MAP_TYPES[m];
    NODES.forEach(function (el, i) {
      var gone = i >= types.length;
      el.classList.toggle("is-gone", gone);
      PATHS[i > 0 ? i - 1 : 0].classList.toggle("is-gone", i > 0 && gone);
      if (!gone) el.classList.remove("is-future");
      if (types[i] === "fire") { el.classList.add("ng__node--fire"); el.setAttribute("aria-label", (window.TFS_T && window.TFS_T("nf.title")) || "Falò"); el.setAttribute("data-i18n-label", "nf.title"); el.innerHTML = FIRE_SVG; }
    });
    PATHS[0].classList.remove("is-future");
    pawn.style.transition = "none"; // la pedina compare gia' al suo posto, senza viaggiare
    placePawn(at);
    pawn.setAttribute("data-at", "abcd".charAt(at));
    void pawn.offsetWidth;
    pawn.style.transition = "";
    board.classList.add("is-in");
    window.setTimeout(function () {
      board.style.transition = "";
      after();
      if (!dlg && after === enableNext) setNext(1);
    }, ms);
  }, ms);
}
// game over: dopo l'ultimo salvataggio (falo') si torna li', con i PV di quando ci si era arrivati
function loadSave() {
  var sv = SAVE.get();
  NGB.restore(sv.party, sv.astio);
  changeMap(sv.map, sv.node, function () { startFire(sv.node); });
}
NGB.setDefeat(function () {
  var sv = SAVE.get();
  return {
    text: sv ? "nb.d.saved" : "nb.d.none",
    btn: "nb.continue",
    go: sv ? function () { NGB.close().then(function () { board.classList.remove("is-away"); loadSave(); }); } : function () { window.location.reload(); }
  };
});

// ---- Riquadro falo' (segnaposto): grande come quello di combattimento. Si salva appena si apre; "Lascia il falo'" lo chiude e riporta alla tavola ----
var FIRE = (function () {
  var root = document.getElementById("ngf"), stage = document.getElementById("ngf-stage"), at = 0;
  var sleep = function (ms) { return new Promise(function (r) { window.setTimeout(r, ms); }); };
  window.addEventListener("resize", function () { fitStage(stage); });
  document.getElementById("ngf-leave").addEventListener("click", function () {
    SAVE.write(mapNo, at, true); // da qui in poi un game over riporta a questo falo'
    root.classList.remove("is-in");
    sleep(reduceMotion ? 0 : 500).then(function () { root.hidden = true; endFire(); });
  });
  return {
    open: function (n) {
      at = n;
      SAVE.write(mapNo, n, false); // si salva appena si arriva
      fitStage(stage);
      root.hidden = false; void root.offsetWidth; root.classList.add("is-in");
    }
  };
})();
// come il combattimento: prima la tavola si sfoca (0,5 s), poi compare il riquadro (0,5 s)
function startFire(n) {
  board.classList.add("is-away");
  window.setTimeout(function () { FIRE.open(n); }, reduceMotion ? 0 : 500);
}
function endFire() {
  board.classList.remove("is-away");
  window.setTimeout(function () { enableNext(); setNext(1); }, reduceMotion ? 0 : 500); // si puo' tornare sul falo' quando si vuole
}

NODES.forEach(function (el, i) { if (i) el.addEventListener("click", function () { goTo(i); }); });
