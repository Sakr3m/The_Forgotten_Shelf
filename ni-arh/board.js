/* Ni'Arh: la tavola (pallini, pedina) e i dialoghi. */

// Tavola (modalità Onward, solo avanti): A, B, C, D. La pedina parte da A. Il fade in della tavola dura 1 s; appena finisce parte il fade in (1 s) della nuvoletta; quando si chiude
// (clic o 5 s) si può cliccare B. Arrivata su B, C o D la pedina fa partire un combattimento; finito quello, si rivela il pallino dopo e, se c'è un dialogo, si abilita solo quando finisce (vedi DIALOGS).
var NODES = ["ng-node-a", "ng-node-b", "ng-node-c", "ng-node-d"].map(function (id) { return document.getElementById(id); });
var PATHS = board.querySelectorAll(".ng__path");
var bubble = document.getElementById("ng-bubble");
var bubbleUi = { box: bubble, who: document.getElementById("ng-bubble-who"), text: document.getElementById("ng-bubble-text"), unit: "vw" }; // la nuvoletta della tavola
var bubbleDone = false, moving = false;
var BUBBLE_DELAY = reduceMotion ? 0 : 1000, MOVE_MS = reduceMotion ? 0 : 1500, LINE_GAP = reduceMotion ? 0 : 250;

// Geometria della tavola, in unita' della corsa (1000 x 50, a 1920 px sono pixel): il primo pallino sta sulla linea, gli altri sono spostati su e giu'
// e i sentieri tratteggiati sono curve a S, cosi' sembra un percorso. La pedina li segue camminando sulla stessa curva.
var NODE_Y = [0, -50, 45, -30];
var STEP = (1000 - 50) / 3;
var track = board.querySelector(".ng__track");
function nodeC(n) { return { x: STEP * n + 25, y: NODE_Y[n] + 25 }; }
function bez(a, b, t) { // curva dal centro di un pallino al centro del successivo (tangenti orizzontali)
  var h = (b.x - a.x) / 2, u = 1 - t;
  var x1 = a.x + h, y1 = a.y, x2 = b.x - h, y2 = b.y;
  return { x: u*u*u*a.x + 3*u*u*t*x1 + 3*u*t*t*x2 + t*t*t*b.x, y: u*u*u*a.y + 3*u*u*t*y1 + 3*u*t*t*y2 + t*t*t*b.y };
}
function dist(p, q) { return Math.sqrt((p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y)); }
NODES.forEach(function (el, i) { el.style.setProperty("--y", NODE_Y[i]); });
Array.prototype.forEach.call(PATHS, function (svg, i) { // il tratto tratteggiato lascia 40 unita' libere attorno a ogni pallino
  var a = nodeC(i), b = nodeC(i + 1), d = "";
  for (var s = 0; s <= 60; s++) {
    var p = bez(a, b, s / 60);
    if (dist(p, a) >= 40 && dist(p, b) >= 40) d += (d ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1);
  }
  svg.querySelector("path").setAttribute("d", d);
});
function pawnAt(x, y) { var k = track.clientWidth / 1000; pawn.style.transform = "translate(" + ((x - 25) * k) + "px," + ((y - 25) * k) + "px)"; }
function placePawn(n) { var c = nodeC(n); pawnAt(c.x, c.y); }
function walkPawn(from, to) { // la pedina cammina lungo la curva, in MOVE_MS, partendo e arrivando piano
  if (!MOVE_MS) { placePawn(to); return; }
  var a = nodeC(from), b = nodeC(to), t0 = performance.now();
  pawn.style.transition = "none";
  function frame(now) {
    var t = Math.min(1, (now - t0) / MOVE_MS), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, p = bez(a, b, e);
    pawnAt(p.x, p.y);
    if (t < 1) window.requestAnimationFrame(frame); else pawn.style.transition = "";
  }
  window.requestAnimationFrame(frame);
}
window.addEventListener("resize", function () { placePawn("abcd".indexOf(pawn.getAttribute("data-at"))); });

function setNext(n) { NODES.forEach(function (el, i) { el.classList.toggle("is-next", i === n); }); }

// ---- Dialoghi (nuvoletta sopra la pedina) ----
// Dopo la storia ("start") e dopo ogni scontro ("fight1" = dopo B, "fight2" = dopo C, "fight3" = dopo D) puo' esserci un dialogo oppure no.
// Senza dialogo (lista vuota) il giocatore e' libero di muoversi. Con un dialogo il gioco e' bloccato: niente pallino successivo, niente
// ritorno indietro, finche' il dialogo non finisce. Ogni battuta e' { key: chiave di js/i18n/, who: nome di chi parla (si scrive sopra il
// testo, non si traduce), auto: ms (facoltativo) }: senza "auto" si va avanti solo con un clic.
// Dentro i combattimenti i dialoghi funzionano allo stesso modo (stesse tempistiche, il clic manda avanti il dialogo e non il combattimento)
// e compaiono in una nuvoletta vicino a chi parla (il nome in "who" deve essere quello di un personaggio o mostro in campo, se no parla il primo personaggio): "in1".."in3" = a inizio scontro (dopo la frase d'apertura), "out1".."out3" = a scontro vinto. Il clic vale sul dialogo e su tutta l'area vuota (pallini compresi, che pero' non si muovono);
// i pulsanti della pagina (lettore audio, lingue, pulsanti in basso, ecc.) funzionano come sempre e NON fanno andare avanti il dialogo.
var DIALOGS = {
  start: [{ key: "ng.bubble1", who: "Xeron" }, { key: "ng.bubble2", who: "Xeron", mode: "thought" }, { key: "ng.bubble3", who: "Xeron", mode: "whisper" }], // mode: "whisper" | "thought" | "shout" (senza = detto)
  fight1: [{ key: "ng.shout1", who: "", from: "left", mode: "shout" }], // voce fuori campo da sinistra: nessun nome, vignetta 100 px a sinistra del personaggio con la codina verso il bordo sinistro
  fight2: [],
  fight3: [],
  in1: [], in2: [], in3: [],
  out1: [], out2: [], out3: []
};
var dlg = null; // il dialogo in corso, se c'e'

// i pulsanti, i link e le finestre della pagina: fuori dalla tavola di gioco
function isPageUi(t) {
  if (!t || !t.closest) return false;
  if (t.closest("#ng-options, #ng-menu, .tl, .st")) return true;
  return !!t.closest("button, a, input, select, summary, label, [role='button'], [role='option'], [role='menuitem']") && !t.closest("#ng-board, #ngb");
}
function startDialog(name, delay, done, ui) { // ui: dove si scrive (di solito la nuvoletta della tavola; nel combattimento il riquadro in alto)
  var lines = DIALOGS[name] || [];
  if (!lines.length) { done(); return; }
  dlg = { lines: lines, i: -1, done: done, timer: 0, busy: false, ui: ui || bubbleUi };
  if (!ui) { board.classList.remove("is-ready"); setNext(-1); }
  dlg.timer = window.setTimeout(function () { showLine(0); }, delay);
  document.addEventListener("click", dlgClick, true);
}
// La frase si scrive a parole: circa 0,5 s per una riga (36 caratteri), meno se e' piu' corta, di piu' se e' piu' lunga
function writeLine(el, text, wait) { // wait: ms prima che comincino a comparire le parole (la vignetta deve essere gia' visibile)
  var wrap = document.createElement("span"), parts = [], at = 0;
  (text.match(/\S+\s*|\s+/g) || []).forEach(function (t) {
    if (t.replace(/\s+$/, "").length > 8) Array.from(t).forEach(function (c) { parts.push(c); }); // testi senza spazi (cinese, giapponese): un carattere alla volta
    else parts.push(t);
  });
  var total = reduceMotion ? 0 : Math.max(100, Math.round(500 * text.length / 36));
  parts.forEach(function (p) {
    var w = document.createElement("span");
    w.className = "ng__bw";
    w.textContent = p;
    w.style.animationDelay = ((wait || 0) + Math.round(total * at / Math.max(1, text.length))) + "ms";
    wrap.appendChild(w);
    at += p.length;
  });
  el.textContent = "";
  el.appendChild(wrap);
}
// La nuvoletta e' larga quanto la frase piu' larga di chi parla (tra le sue battute del dialogo, nella lingua attuale) e non cambia mai durante i suoi interventi:
// altezza sempre 100 px, larghezza = riga piu' lunga + 20 px per lato, tra 200 e 400 px (multipli di 5, a 1920 px). Quando parla un altro personaggio si misura sulle sue frasi.
// Si misura a 400 px (larghezza piena) e si divide per la scala attuale; "vw" per la tavola, "px" per il combattimento (schermo virtuale scalato).
function lineText(ln) { return (ln.key && window.TFS_T && window.TFS_T(ln.key)) || ln.text || ""; } // "text" = testo diretto, solo per prove
function measureBubble(ui) { // larghezza (px a 1920) che serve al testo scritto ora nella vignetta, 0 se non si puo' misurare
  var box = ui.box, spans = ui.text.querySelectorAll(".ng__bw");
  ui.text.style.width = ""; box.style.width = "";
  var full = box.getBoundingClientRect().width;
  if (!spans.length || !full) return 0;
  var k = full / 400, rows = [];
  Array.prototype.forEach.call(spans, function (el) {
    var r = el.getBoundingClientRect();
    if (!r.width) return;
    var row = rows.filter(function (x) { return Math.abs(x.top - r.top) < 4; })[0];
    if (!row) { row = { top: r.top, l: r.left, r: r.right }; rows.push(row); }
    row.l = Math.min(row.l, r.left); row.r = Math.max(row.r, r.right);
  });
  if (!rows.length) return 0;
  var wide = Math.max.apply(null, rows.map(function (x) { return x.r - x.l; })) / k;
  return Math.min(400, Math.max(200, Math.ceil((wide + 40) / 5) * 5));
}
var MODES = ["whisper", "thought", "shout"]; // detto = nessuna classe
function setMode(ui, mode) { MODES.forEach(function (m) { ui.box.classList.toggle("is-" + m, mode === m); }); }
function fitBubble(ui, items) { // items: tutte le frasi del personaggio ({ t: testo, mode }), misurate con il loro stile (sussurro piu' piccolo, urlo piu' grande)
  var w = 0;
  ui.text.style.visibility = "hidden"; // si scrivono qui solo per misurarle
  items.forEach(function (it) { setMode(ui, it.mode); writeLine(ui.text, it.t, 0); w = Math.max(w, measureBubble(ui)); });
  ui.text.style.visibility = "";
  if (!w) return;
  var to = function (v) { return ui.unit === "vw" ? (v / 19.2) + "vw" : v + "px"; };
  ui.box.style.width = to(w);
  ui.text.style.width = to(w - 34); // il testo va a capo come alla larghezza della vignetta (bordi 2+2, margini 15+15)
  if (ui.refit) ui.refit(w);
}
function speakerTexts(d, who) { return d.lines.filter(function (l) { return (l.who || "") === (who || ""); }).map(function (l) { return { t: lineText(l), mode: l.mode }; }); }
function showLine(i, swap) {
  var d = dlg;
  if (!d) return;
  window.clearTimeout(d.timer);
  d.i = i; d.busy = false;
  var ln = d.lines[i];
  var ui = d.ui;
  ui.text.style.transition = "none"; ui.text.style.opacity = ""; // dopo il cambio frase nella stessa vignetta
  ui.who.textContent = ln.who || "";
  if (ui.place) ui.place(ln); // nel combattimento la nuvoletta si mette vicino a chi parla
  if (ui === bubbleUi) bubble.classList.toggle("is-left", ln.from === "left"); // "from: left" = la voce arriva da sinistra
  if (ln.key) ui.text.setAttribute("data-i18n", ln.key); else ui.text.removeAttribute("data-i18n"); // cosi' segue anche il cambio di lingua
  if (!swap) fitBubble(ui, speakerTexts(d, ln.who)); // cambia solo quando parla un altro personaggio
  setMode(ui, ln.mode);
  // le parole cominciano a comparire 0,25 s prima della fine del fade in della vignetta (1 s la prima del monologo, 0,25 s le altre)
  writeLine(ui.text, lineText(ln) || ui.text.textContent, swap || reduceMotion ? 0 : (ui.box.classList.contains("is-first") ? 750 : 0));
  ui.box.classList.add("is-in");
  if (ln.auto) d.timer = window.setTimeout(advance, ln.auto);
}
function advance() {
  var d = dlg;
  if (!d || d.busy) return;
  window.clearTimeout(d.timer);
  var next = Math.max(d.i, 0) + 1; // un clic prima che la battuta compaia la salta
  if (d.i >= 0 && next < d.lines.length && (d.lines[next].who || "") === (d.lines[d.i].who || "")) { // stesso personaggio: la vignetta resta, sfuma solo la frase (0,25 s) e poi compare la nuova
    d.busy = true;
    d.ui.text.style.transition = reduceMotion ? "none" : "opacity 0.25s ease";
    d.ui.text.style.opacity = "0";
    d.timer = window.setTimeout(function () { showLine(next, true); }, reduceMotion ? 0 : 250);
    return;
  }
  d.ui.box.classList.remove("is-in");
  if (next < d.lines.length) { d.busy = true; d.timer = window.setTimeout(function () { showLine(next); }, LINE_GAP); return; }
  document.removeEventListener("click", dlgClick, true);
  dlg = null;
  d.done();
}
document.addEventListener("tfs:lang", function () { // cambio lingua a dialogo aperto: si rimisura la vignetta e si riscrive la frase
  var d = dlg;
  if (!d || d.i < 0) return;
  var ln = d.lines[d.i];
  fitBubble(d.ui, speakerTexts(d, ln.who));
  setMode(d.ui, ln.mode);
  writeLine(d.ui.text, lineText(ln) || d.ui.text.textContent, 0);
});
function dlgClick(e) {
  if (!dlg || isPageUi(e.target)) return;
  e.stopPropagation(); // il clic che fa andare avanti il dialogo non fa muovere la pedina
  advance();
}

function enterBoard() {
  if (bubbleDone) return;
  bubbleDone = true;
  bubble.classList.add("is-first"); // solo per la prima nuvoletta: fade in di 1 s (vedi style.css)
  startDialog("start", BUBBLE_DELAY, function () {
    bubble.classList.remove("is-first");
    board.classList.add("is-ready"); // ora il giocatore puo' muoversi
    setNext(1);
  });
}

// Regola: nel prologo (mappa 1) si va solo avanti: e' abilitato soltanto il pallino successivo (setNext), mai quelli gia' fatti. Il ritorno libero
// inizia dall'area 1, che comincia con il falo' (mappa 2 in poi).
// Le mappe: tipo di ogni pallino (A e' sempre il vuoto di partenza). Mappa 1 = tutorial (3 scontri), mappa 2 = si riparte da un pallino vuoto e poi c'e' il falo'.
var MAP_TYPES = { 1: ["start", "fight", "fight", "fight"], 2: ["start", "fire"] };
var mapNo = 1;
var FIRE_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><path class="ng__mk" d="M24 4C28 13 36 17 34 29C33 36 28 40 24 40C20 40 15 36 14 29C13 22 19 20 20 13C22 15 23 10 24 4z"/><path class="ng__mk ng__mk--i ng__mk--t" d="M24 22C26 26 29 28 28 33C27 36 25 37 24 37C22 37 20 35 20 32C20 28 23 26 24 22z"/><path class="ng__mk ng__mk--l" d="M7 45L41 39M7 39L41 45"/></svg>';

function goTo(n) {
  if (dlg || moving || !NODES[n].classList.contains("is-next")) return;
  moving = true;
  setNext(-1);
  pawn.classList.add("is-moving");
  walkPawn("abcd".indexOf(pawn.getAttribute("data-at")), n);
  pawn.setAttribute("data-at", "abcd".charAt(n));
  window.setTimeout(function () {
    pawn.classList.remove("is-moving");
    if (MAP_TYPES[mapNo][n] === "fire") startFire(n); else startBattle(n);
  }, MOVE_MS);
}

// Si arriva sul pallino e il combattimento parte subito, senza scelte: la tavola resta dietro e si sfoca (0,5 s), sopra si apre un grande
// riquadro (zoom e dissolvenza). A fine combattimento il riquadro si chiude e la tavola torna nitida.
// ---- Schermata di combattimento (segnaposto, solo italiano) ----
// Ordine: a ogni giro agiscono tutti, dal piu' veloce al piu' lento (la VEL decide solo l'ordine; a parita' prima i personaggi).
// Personaggi sempre a sinistra, mostri a destra. Danno = potenza x ATT x ATT / (ATT + DEF), x 0,9-1,1 a caso, x 1,5 se critico (10%), minimo 1.
// I PV dei personaggi restano da uno scontro all'altro (per ora non c'e' ancora il falo').
