/* Ni'Arh: riquadri storia (immagini, scritte, tocco, passaggio alla tavola). */

/* ---------- 5) Riquadri storia ---------- */

// Un riquadro = { image: percorso nel bucket R2, text: elenco delle frasi (chiavi di js/i18n/; vuoto/null = nessuna), auto: scritta senza tocco }
// Su R2 le maiuscole contano. Le frasi sono tradotte in tutte le lingue.
var STORY = [
  { image: "Ni'Arh/Atto 1/Prologo/01 Ago.jpeg", text: ["ng.story1"], look: 0 },
  // auto: la scritta compare da sola 1 s dopo l'immagine (niente tocco); più frasi = un clic per passare alla successiva
  { image: "Ni'Arh/Atto 1/Prologo/02 Terremoto.jpeg", text: ["ng.story2a", "ng.story2b", "ng.story2c"], auto: true, look: 1 },
  // look = numero del filtro in style.css (data-look). La 4 segue la 3 senza pausa: stesso filtro, taglio netto, la scritta non sparisce.
  // swapAt: l'immagine della 4 non arriva con la sua prima frase ma quando inizia la frase numero swapAt (0 = la prima, 1 = la seconda)
  { image: "Ni'Arh/Atto 1/Prologo/03 Rifugio.jpeg", text: ["ng.story3a", "ng.story3b"], auto: true, look: 2 },
  { image: "Ni'Arh/Atto 1/Prologo/04 Rifugio Aperto.jpeg", text: ["ng.story4a", "ng.story4b"], instant: true, swapAt: 1, look: 2 }
];

var story = document.getElementById("ng-story");
var picture = document.getElementById("ng-picture");
var caption = document.getElementById("ng-caption");
var words = document.getElementById("ng-words");
var skip = document.getElementById("ng-story-skip");
var tap = document.getElementById("ng-tap");
var next = document.getElementById("ng-next"); // tutto il riquadro: dopo la scritta, un clic passa avanti

// Sequenza dopo "Adventure": 1) finestra, logo e menu sfumano (1,5 s); 2) a immagine arrivata compare il
// riquadro (1,5 s) e insieme l'immagine (2 s); 3) un secondo prima che l'immagine sia comparsa entra il tocco (1 s), così arriva al culmine insieme a lei; 4) tocco: la scritta (1 s);
// 5) altro clic: l'immagine sfuma (0,5 s) ed entra la successiva (0,5 s), con la sua scritta che entra insieme in 0,5 s. Le durate stanno anche in style.css.
// Sono solo dissolvenze (nessun movimento): valgono anche con "meno animazioni".
var OUT_MS = 1500, PICTURE_MS = 2000, SWAP_MS = 500;
var storyRun = 0; // cambia a ogni apertura/chiusura: un caricamento vecchio non fa più nulla
var index = 0;
var pendingSwap = null; // immagine di un riquadro "instant" che aspetta la frase giusta (swapAt)

// Carica l'immagine di un riquadro (una volta sola) e avvisa: true = c'è, false = non trovata
var cache = {};
function load(panel) {
  if (!cache[panel.image]) {
    cache[panel.image] = new Promise(function (resolve) {
      var img = new Image();
      var url = window.TFS_MEDIA(panel.image);
      img.onload = function () { resolve(url); };
      img.onerror = function () { // meglio il riquadro senza immagine che lo schermo nero
        if (window.console) console.warn("Ni'Arh: immagine della storia non trovata su R2:", panel.image);
        delete cache[panel.image];
        resolve(null);
      };
      img.src = url;
    });
  }
  return cache[panel.image];
}

// La prima immagine della storia si scarica già con la pagina (conta nella barretta di caricamento, js/preload.js)
if (window.TFS_LOAD && !window.TFS_DEVICE.isMobile && STORY[0].image) window.TFS_LOAD.add(load(STORY[0]));

// Mette l'immagine nel riquadro, ancora trasparente; done() quando si può far comparire
var frameEl = document.querySelector(".ng__frame");
function place(url, done) {
  frameEl.setAttribute("data-look", STORY[index].look); // ogni immagine ha il suo filtro (vedi style.css)
  picture.classList.remove("is-in");
  picture.hidden = !url;
  if (!url) { done(); return; }
  picture.src = url;
  var ready = function () { void picture.offsetWidth; done(); };
  if (picture.decode) picture.decode().then(ready, ready); else ready();
}

function fadeInPicture(seconds) {
  picture.style.transition = "opacity " + seconds + "s ease";
  void picture.offsetWidth;
  picture.classList.add("is-in");
}

var part = 0;          // frase mostrata del riquadro attuale
var phraseTimer = 0;
var GUARD_MS = 1000;   // dopo una frase il clic-avanti riparte dopo 1 s: un doppio clic non salta la frase

function phrasesOf(panel) { return panel.text || []; }

// Scrive una frase parola per parola: ogni parola sfuma in entrata (con una sfocatura che si schiarisce), a scalare.
// Le parole le trova Intl.Segmenter (funziona anche per giapponese e cinese); senza, si divide sugli spazi.
function renderWords(key) {
  var text = window.TFS_T(key) || "";
  var segs = [];
  try {
    var seg = new Intl.Segmenter(document.documentElement.lang || undefined, { granularity: "word" });
    Array.from(seg.segment(text)).forEach(function (s) { segs.push({ t: s.segment, word: !!s.isWordLike }); });
  } catch (err) {
    text.split(/(\s+)/).forEach(function (t) { segs.push({ t: t, word: /\S/.test(t) }); });
  }
  var count = segs.filter(function (s) { return s.word; }).length || 1;
  var step = reduceMotion ? 0 : Math.max(15, 1500 / Math.max(count - 1, 1)); // a scalare: l'ultima parola parte a 1,5 s e finisce a 2,5 s, quindi tutta la frase entra in 2,5 s
  words.setAttribute("data-i18n", key); // così cambia da sola se si cambia lingua
  words.textContent = "";
  var i = 0, delay = 0;
  segs.forEach(function (s) {
    if (!/\S/.test(s.t)) { words.appendChild(document.createTextNode(s.t)); return; }
    if (s.word) delay = i++ * step;
    var span = document.createElement("span");
    span.className = "ng__w";
    span.textContent = s.t;
    span.style.animationDelay = delay + "ms";
    words.appendChild(span);
  });
  return reduceMotion ? 0 : delay + 1000; // ms che ci mette la frase a finire di comparire (ultima parola: attesa + 1 s di fade)
}

// Il clic-avanti si accende se c'è ancora una frase o un'altra immagine
function armNext(run, at) {
  window.clearTimeout(phraseTimer);
  phraseTimer = window.setTimeout(function () {
    if (run !== storyRun || at !== index) return;
    next.hidden = false;
    next.focus({ preventScroll: true });
  }, GUARD_MS);
}

// Prima frase: la striscia con la nebbia entra in 1 s e le parole arrivano a scalare
function openCaption(run, at, fast) { // fast: la striscia entra in 0,5 s (insieme all'immagine nuova) invece di 1 s
  if (run !== storyRun || at !== index) return;
  part = 0;
  caption.style.transitionDuration = fast ? "0.5s" : "";
  renderWords(phrasesOf(STORY[at])[0]);
  caption.hidden = false;
  void caption.offsetWidth;
  caption.classList.add("is-in");
  skip.focus({ preventScroll: true });
  armNext(run, at);
}

// Frase successiva: la vecchia sfuma (0,5 s) e subito dopo entra la nuova
function nextPhrase() {
  var run = storyRun, at = index;
  var list = phrasesOf(STORY[at]);
  next.hidden = true;
  part += 1;
  words.style.transitionDuration = "";
  words.classList.add("is-out");
  window.clearTimeout(phraseTimer);
  phraseTimer = window.setTimeout(function () {
    if (run !== storyRun || at !== index) return;
    renderWords(list[part]);
    words.classList.remove("is-out");
    armNext(run, at);
    if (pendingSwap && pendingSwap.at === at && STORY[at].swapAt === part) { // l'immagine cambia di colpo quando inizia questa frase
      frameEl.setAttribute("data-look", STORY[at].look);
      if (pendingSwap.url) picture.src = pendingSwap.url;
      pendingSwap = null;
    }
  }, 500);
}

// Azzera scritta, tocco e clic-avanti
function clearOverlays() {
  caption.hidden = true;
  caption.classList.remove("is-in", "is-out");
  tap.hidden = true;
  tap.classList.remove("is-in", "is-out");
  next.hidden = true;
  words.textContent = "";
  words.classList.remove("is-out");
  words.removeAttribute("data-i18n");
  part = 0;
  window.clearTimeout(phraseTimer);
}

// Dopo che l'immagine è comparsa: se il riquadro ha una scritta, entra il tocco
function afterPicture(run, ms, withPicture) { // withPicture: la scritta entra insieme all'immagine (cambio di riquadro)
  var panel = STORY[index];
  if (STORY[index + 1]) load(STORY[index + 1]); // la prossima intanto si scarica
  if (!phrasesOf(panel).length) return;
  var at = index;
  if (panel.auto) { // niente tocco: entra da sola, 1 s dopo che l'immagine è comparsa (subito, se l'immagine è appena cambiata)
    if (withPicture) openCaption(run, at, true);
    else window.setTimeout(function () { openCaption(run, at); }, ms + 1000);
    return;
  }
  window.setTimeout(function () { // il tocco (fade di 1 s) parte 1 s prima che l'immagine sia comparsa: finisce proprio con lei
    if (run !== storyRun || at !== index) return;
    tap.hidden = false;
    void tap.offsetWidth;
    tap.classList.add("is-in");
  }, Math.max(0, ms - 1000));
}

// Il riquadro sta a metà altezza tra il lettore audio (in alto) e la barra del Muro dei Desideri (in basso)
function centerStory() {
  var player = document.querySelector(".music");
  var wall = document.querySelector(".wall");
  if (!player || !wall) return;
  story.style.paddingTop = player.getBoundingClientRect().bottom + "px";
  story.style.paddingBottom = window.innerHeight - wall.getBoundingClientRect().top + "px";
}
window.addEventListener("resize", function () { if (!story.hidden) centerStory(); });

function openStory() {
  var run = ++storyRun;
  var waiting = 2, url = null;
  index = 0;
  pendingSwap = null;
  function step() {
    if (--waiting || run !== storyRun) return;
    place(url, function () {
      if (run !== storyRun) return;
      story.classList.add("is-ready");            // compare il riquadro
      skip.focus({ preventScroll: true });
      if (url) fadeInPicture(PICTURE_MS / 1000);  // e insieme l'immagine
      afterPicture(run, PICTURE_MS);
    });
  }
  menu.inert = true;
  clearOverlays();
  picture.classList.remove("is-in");
  picture.hidden = true;
  story.classList.remove("is-ready");
  story.hidden = false;
  centerStory();
  document.body.classList.add("ng-story-on"); // "Lavori in corso" sparisce insieme alla home
  void story.offsetWidth;
  story.classList.add("is-open");
  window.setTimeout(step, OUT_MS);
  load(STORY[0]).then(function (u) { url = u; step(); });
}

// Riquadro che prosegue il precedente: la scritta passa alla prima frase della nuova e l'immagine cambia di colpo proprio quando quella frase finisce di comparire
function goInstant() {
  var run = storyRun;
  index += 1;
  var at = index;
  next.hidden = true;
  part = 0;
  words.style.transitionDuration = "0.2s"; // cambio rapido: anche la frase se ne va in 0,2 s invece di 0,5 s
  words.classList.add("is-out");
  window.clearTimeout(phraseTimer);
  skip.focus({ preventScroll: true });
  if (STORY[at + 1]) load(STORY[at + 1]);
  load(STORY[at]).then(function (url) {
    if (run !== storyRun || at !== index) return;
    function swap() {
      if (run !== storyRun || at !== index) return;
      phraseTimer = window.setTimeout(function () {
        if (run !== storyRun || at !== index) return;
        var ms = renderWords(phrasesOf(STORY[at])[0]);
        words.classList.remove("is-out");
        armNext(run, at);
        if (STORY[at].swapAt) { pendingSwap = { at: at, url: url }; return; } // l'immagine arrivera' con una frase successiva (vedi nextPhrase)
        // altrimenti cambia di colpo nell'istante in cui la prima frase finisce di comparire
        window.setTimeout(function () {
          if (run !== storyRun || at !== index) return;
          frameEl.setAttribute("data-look", STORY[at].look);
          if (url) picture.src = url;
        }, ms);
      }, 200);
    }
    var probe = new Image();
    probe.src = url || "";
    if (url && probe.decode) probe.decode().then(swap, swap); else swap();
  });
}

// Riquadro successivo: via quello di adesso (0,5 s), poi entra il nuovo (0,5 s)
function goNext() {
  if (!STORY[index + 1]) { closeStory(); return; } // dopo l'ultima frase, un clic chiude la storia (come Skip)
  if (STORY[index + 1].instant) { goInstant(); return; }
  var run = storyRun;
  index += 1;
  next.hidden = true;
  picture.style.transition = "opacity " + SWAP_MS / 1000 + "s ease";
  picture.classList.remove("is-in");
  caption.classList.add("is-out");
  skip.focus({ preventScroll: true });
  var waiting = 2, url = null;
  function step() {
    if (--waiting || run !== storyRun) return;
    clearOverlays();
    place(url, function () {
      if (run !== storyRun) return;
      if (url) fadeInPicture(SWAP_MS / 1000);
      afterPicture(run, SWAP_MS, true);
    });
  }
  window.setTimeout(step, SWAP_MS);
  load(STORY[index]).then(function (u) { url = u; step(); });
}

// Fine della storia (ultima frase + clic, oppure Skip/Esc in qualsiasi momento): il riquadro sfuma in 1,5 s,
// il fondo scuro resta (la home non si rivede) e compare la tavola del gioco dell'oca.
var board = document.getElementById("ng-board");
var pawn = document.getElementById("ng-pawn");
function closeStory() {
  if (story.hidden || story.classList.contains("is-ending") || story.classList.contains("is-board")) return;
  var run = ++storyRun;
  window.clearTimeout(phraseTimer);
  story.classList.add("is-ending");
  window.setTimeout(function () {
    if (run !== storyRun) return;
    clearOverlays();
    picture.classList.remove("is-in");
    story.classList.remove("is-ready", "is-ending");
    story.classList.add("is-board");
    board.hidden = false;
    void board.offsetWidth;
    board.classList.add("is-in");
    enterBoard();
  }, OUT_MS);
}
