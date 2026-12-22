/* Ni'Arh: schermata del titolo, menu, opzioni e collegamento dei pulsanti alle altre parti. Si carica per ultimo.
   I file della pagina (quella comune a tutte le pagine interne sta in js/page.js):
     common.js, logo.js, story.js, board.js, combat.js, adventure.js, script.js
   I dati (testi, nemici, missioni) andranno in file .json dentro questa cartella, non qui dentro. */

/* ---------- 2) Schermata del titolo ---------- */

var entered = false;

function enter(viaKeyboard) {
  if (entered || !page.classList.contains("logo-ready")) return; // prima che il Titolo sia arrivato la pagina non parte
  entered = true;
  burstAt = performance.now();           // lampo di luce lungo l'ago
  page.classList.add("is-entered");      // il logo sale e la scritta svanisce (css, durata --fade-ms)

  window.setTimeout(function () {
    menu.hidden = false;
    void menu.offsetWidth;               // forza il reflow così il fade-in parte davvero
    menu.classList.add("is-visible");
    document.body.classList.add("is-entered"); // con il menu compaiono anche lettore, pallini, barra e scritta

    // Chi è entrato da tastiera trova già la prima voce selezionata
    var first = menu.querySelector(".ng__item");
    if (viaKeyboard && first) first.focus({ preventScroll: true });
  }, fadeMs);

  if (reduceMotion) requestAnimationFrame(frame); // con "meno animazioni" il lampo si vede in un solo fotogramma
}

// Selettore lingua, lettore, pallini e barra stanno fuori da #page, quindi i loro click non entrano qui
page.addEventListener("click", function () { enter(false); });

var KEEP_OWN_KEYS = ".lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]";

document.addEventListener("keydown", function (e) {
  if (e.key !== "Enter" && e.key !== " ") return;
  if (e.target.closest && e.target.closest(KEEP_OWN_KEYS)) return;
  e.preventDefault();
  enter(true);
});

/* ---------- 3) Menu da videogioco ---------- */

var items = Array.prototype.slice.call(menu.querySelectorAll(".ng__item"));

// Dopo il click col mouse nessuna voce è selezionata: la prima freccia ne sceglie una (giù = prima, su = ultima)
document.addEventListener("keydown", function (e) {
  if (!entered || menu.hidden || items.indexOf(document.activeElement) >= 0) return;
  if (document.activeElement && document.activeElement !== document.body) return;
  if (e.key === "ArrowDown") { e.preventDefault(); items[0].focus(); }
  else if (e.key === "ArrowUp") { e.preventDefault(); items[items.length - 1].focus(); }
});

menu.addEventListener("keydown", function (e) {
  var i = items.indexOf(document.activeElement);
  if (i < 0) return;
  var next = null;
  if (e.key === "ArrowDown") next = items[(i + 1) % items.length];
  else if (e.key === "ArrowUp") next = items[(i - 1 + items.length) % items.length];
  else if (e.key === "Home") next = items[0];
  else if (e.key === "End") next = items[items.length - 1];
  if (next) {
    e.preventDefault();
    next.focus();
  }
});

/* ---------- 4) Nuova partita: parte subito la storia (il pulsante si sblocca con la modalita' creatore) ---------- */

var newBtn = menu.querySelector('[data-action="new"]');


newBtn.addEventListener("click", function () {
  SAVE.reset(); NGB.resetParty(); // una nuova partita non eredita il falo' ne' i PV di prima
  openStory();
});
// il tocco: se ne va e compare la striscia con la scritta; poco dopo il riquadro accetta il clic per andare avanti
tap.addEventListener("click", function () {
  var run = storyRun, at = index;
  tap.classList.remove("is-in");
  tap.hidden = true;
  openCaption(run, at);
});
next.addEventListener("click", function () { // un'altra frase, oppure l'immagine successiva
  if (part < phrasesOf(STORY[index]).length - 1) nextPhrase(); else goNext();
});
skip.addEventListener("click", closeStory); // per ora torna al menu: non c'è ancora un seguito a cui saltare
document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeStory(); });

/* ---------- 4b) Finestra "Opzioni": per ora solo la modalita' creatore (ON/OFF) ---------- */

var optModal = document.getElementById("ng-options");
var optOpener = null;
var optTimer = 0;
var creatorBtn = document.getElementById("ng-creator");
var creatorState = document.getElementById("ng-creator-state");

// Modalita' creatore: per accenderla serve la password; da ON, "Nuova partita" si sblocca.
// Resta ON (anche dopo aver chiuso la pagina) finche' non la si mette OFF: si salva solo l'interruttore, mai la password.
var CREATOR_PASS = "1324", CREATOR_KEY = "tfs.niarh.creator";

function setCreator(on) {
  window.TFS_CREATOR = !!on; // il gioco leggera' questo valore per i viaggi rapidi
  document.body.classList.toggle("creator-mode", !!on);
  creatorBtn.setAttribute("aria-checked", on ? "true" : "false");
  creatorState.textContent = on ? "ON" : "OFF";
  newBtn.disabled = !on; // senza modalita' creatore la nuova partita resta bloccata
  try { if (on) localStorage.setItem(CREATOR_KEY, "1"); else localStorage.removeItem(CREATOR_KEY); } catch (e) {}
}
var creatorSaved = false;
try { creatorSaved = localStorage.getItem(CREATOR_KEY) === "1"; } catch (e) {}
setCreator(creatorSaved);
creatorBtn.addEventListener("click", function () {
  if (window.TFS_CREATOR) { setCreator(false); return; }
  var pw = window.prompt("Password");
  if (pw !== null && pw.trim() === CREATOR_PASS) setCreator(true);
});

// Solo con la modalita' creatore: "Salta combattimenti" = si prova la storia senza combattere (il riquadro si apre e si chiude, poi parte il dialogo)
var skipBtn = document.getElementById("ng-skip"), skipState = document.getElementById("ng-skip-state"), SKIP_KEY = "tfs.niarh.skipfights";
function setSkip(on) {
  window.TFS_SKIP_FIGHTS = !!on;
  skipBtn.setAttribute("aria-checked", on ? "true" : "false");
  skipState.textContent = on ? "ON" : "OFF";
  try { if (on) localStorage.setItem(SKIP_KEY, "1"); else localStorage.removeItem(SKIP_KEY); } catch (e) {}
}
var skipSaved = false;
try { skipSaved = localStorage.getItem(SKIP_KEY) === "1"; } catch (e) {}
setSkip(skipSaved);
skipBtn.addEventListener("click", function () { setSkip(!window.TFS_SKIP_FIGHTS); });

function openOptions(opener) {
  optOpener = opener;
  window.clearTimeout(optTimer);
  optModal.hidden = false;
  void optModal.offsetWidth;
  optModal.classList.add("is-open");
  creatorBtn.focus({ preventScroll: true });
}
function closeOptions() {
  if (optModal.hidden) return;
  optModal.classList.remove("is-open");
  optTimer = window.setTimeout(function () { optModal.hidden = true; }, reduceMotion ? 0 : 250);
  if (optOpener) optOpener.focus({ preventScroll: true });
}
menu.querySelector('[data-action="options"]').addEventListener("click", function (e) { openOptions(e.currentTarget); });
document.getElementById("ng-options-close").addEventListener("click", closeOptions);
optModal.addEventListener("click", function (e) { if (e.target === optModal) closeOptions(); });
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") closeOptions();
  if (e.key === "Tab" && !optModal.hidden) {
    var f = Array.prototype.slice.call(optModal.querySelectorAll("button:not(:disabled)"));
    var i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  }
});

// Le altre voci (continue, load-external) neppure: qui si collegano le azioni.

/* ---------- Minimizza: dentro i riquadri combattimento e falo' un pulsante li rende trasparenti per 5 s, cosi' si puo' usare il lettore audio o le info ---------- */
var MIN_MS = 5000;
["ngb", "ngf"].forEach(function (id) {
  var root = document.getElementById(id), timer = 0;
  var btn = document.createElement("button");
  btn.className = "ngb__min";
  btn.type = "button";
  var setMinTitle = function () { btn.title = (window.TFS_T && window.TFS_T("nb.min")) || "Minimizza per 5 secondi"; btn.setAttribute("aria-label", btn.title); };
  setMinTitle(); document.addEventListener("tfs:lang", setMinTitle);
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  btn.addEventListener("click", function (e) {
    e.stopPropagation(); // il clic non deve mandare avanti un dialogo
    root.classList.add("is-min");
    window.clearTimeout(timer);
    timer = window.setTimeout(function () { root.classList.remove("is-min"); }, reduceMotion ? 0 : MIN_MS);
  });
  root.querySelector(".ngb__scene").appendChild(btn);
});
