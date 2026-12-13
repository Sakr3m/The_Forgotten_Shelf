/* Lettore musicale: riproduce i brani elencati in js/config.js (music.tracks), caricati dal sito (Cloudflare R2).

   Comandi: play/pausa, brano precedente e successivo, barra di avanzamento (si trascina o si clicca per
   spostarsi nel brano), volume e il pallino "continua cambiando pagina".

   Il sito è fatto di più pagine HTML e ogni cambio pagina azzera la riproduzione: per questo lo stato si salva
   nel browser (localStorage) e la pagina nuova lo ripristina.
   - Pallino ACCESO: il brano continua anche cambiando pagina (la nuova pagina lo fa ripartire dallo stesso punto,
     con un piccolo vuoto di silenzio inevitabile) e non va in pausa se la scheda finisce in secondo piano.
     Se è stata messa in pausa dal visitatore, resta in pausa anche nella pagina nuova.
   - Pallino SPENTO: la pagina nuova parte senza musica e la scheda in secondo piano mette in pausa.
   Il pallino e il volume si ricordano su tutte le pagine.
   Eccezione: una pagina con <body data-music-scope="nome"> (es. un videogioco, che ha le sue musiche) ha un salvataggio
   TUTTO SUO: parte sempre dal SUO pallino (spento la prima volta, poi come l'ha lasciato il visitatore lì), senza
   guardare quello delle altre pagine, e quello che fa lì non cambia lo stato delle altre. Il volume resta uno solo.

   Autoplay: il browser può rifiutarsi di far partire l'audio in una pagina appena aperta (non c'è stato nessun
   click lì). In quel caso il tasto play pulsa e la musica riparte al primo click o tasto premuto ovunque. */

(function () {
  if (window.TFS_DEVICE && window.TFS_DEVICE.isMobile) return; // il sito è solo desktop

  var root = document.getElementById("music");
  if (!root) return;

  // Pagina con salvataggio a parte (es. "ni-arh"): stesse chiavi, ma con il nome della pagina dentro
  var scope = document.body.getAttribute("data-music-scope") || "";
  var prefix = scope ? "tfs.music." + scope + "." : "tfs.music.";

  var KEY_PERSIST = prefix + "persist"; // "1" = pallino acceso
  var KEY_STATE = prefix + "state";     // { i: indice brano, t: secondi, p: 1 se stava suonando }
  var KEY_VOLUME = "tfs.music.volume";  // 0..1 (uno solo per tutto il sito)

  var el = {
    pin: document.getElementById("music-pin"),
    title: document.getElementById("music-title"),
    game: document.getElementById("music-game"),
    bar: document.getElementById("music-bar"),
    fill: document.getElementById("music-fill"),
    prev: document.getElementById("music-prev"),
    play: document.getElementById("music-play"),
    next: document.getElementById("music-next"),
    volume: document.getElementById("music-volume")
  };

  // Brani: quelli della pagina (config.music.playlists[nome]) se ha una playlist sua, anche vuota; altrimenti quelli del sito
  var musicCfg = (window.TFS_CONFIG && window.TFS_CONFIG.music) || {};
  var tracks = ((scope && musicCfg.playlists && musicCfg.playlists[scope]) || musicCfg.tracks || []).slice();
  var audio = new Audio();
  audio.preload = "metadata";

  var index = 0;
  var wantPlay = false;      // il visitatore vuole la musica accesa (indipendente dai blocchi del browser)
  var pausedByHidden = false; // messa in pausa solo perché la scheda è andata in secondo piano
  var scrubbing = false;
  var gestureArmed = false;
  var lastSave = 0;

  // ---------- memoria del browser (può essere bloccata: in quel caso si va avanti senza) ----------
  function read(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function write(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* storage pieno o bloccato: pazienza */ }
  }
  function remove(key) {
    try { window.localStorage.removeItem(key); } catch (e) { /* idem */ }
  }

  function persistOn() {
    return read(KEY_PERSIST) === "1";
  }

  function saveState() {
    if (!persistOn() || !tracks.length) return;
    write(KEY_STATE, JSON.stringify({
      i: index,
      t: Math.round((audio.currentTime || 0) * 10) / 10,
      p: wantPlay ? 1 : 0
    }));
  }

  // ---------- aspetto ----------
  function updateUI() {
    var empty = tracks.length === 0;
    var playing = !audio.paused && !audio.ended;
    root.classList.toggle("is-empty", empty);
    root.classList.toggle("is-playing", playing);
    root.classList.toggle("is-waiting", wantPlay && !playing && !pausedByHidden && !empty);
    el.play.setAttribute("aria-pressed", String(playing));
    el.pin.setAttribute("aria-pressed", String(persistOn()));
    el.play.disabled = empty;
    el.prev.disabled = empty;
    el.next.disabled = empty;

    var track = tracks[index];
    el.title.textContent = track && track.title ? track.title : "—";
    el.game.textContent = track && track.game ? track.game : "";
  }

  function setFill(ratio) {
    var pct = Math.max(0, Math.min(1, ratio || 0)) * 100;
    el.fill.style.width = pct + "%";
    el.bar.setAttribute("aria-valuenow", String(Math.round(pct)));
  }

  // ---------- riproduzione ----------
  function tryPlay() {
    var p = audio.play();
    if (p && p.catch) {
      p.catch(function () {
        // il browser non lascia partire l'audio senza un gesto del visitatore: si riprova al primo click
        armGesture();
        updateUI();
      });
    }
  }

  function armGesture() {
    if (gestureArmed) return;
    gestureArmed = true;
    function go() {
      document.removeEventListener("pointerdown", go, true);
      document.removeEventListener("keydown", go, true);
      gestureArmed = false;
      if (wantPlay && audio.paused) tryPlay();
    }
    document.addEventListener("pointerdown", go, true);
    document.addEventListener("keydown", go, true);
  }

  function loadTrack(i, startAt, autoplay) {
    if (!tracks.length) return;
    index = ((i % tracks.length) + tracks.length) % tracks.length;
    audio.src = window.TFS_MEDIA(tracks[index].src); // src può essere un percorso nel bucket R2 o un indirizzo completo
    setFill(0);
    if (startAt > 0) {
      var seekOnce = function () {
        audio.removeEventListener("loadedmetadata", seekOnce);
        try { audio.currentTime = startAt; } catch (e) { /* metadati non pronti: si parte dall'inizio */ }
      };
      audio.addEventListener("loadedmetadata", seekOnce);
    }
    if (autoplay) tryPlay();
    updateUI();
    saveState();
  }

  function toggle() {
    if (!tracks.length) return;
    if (audio.paused) {
      wantPlay = true;
      pausedByHidden = false;
      if (!audio.src) loadTrack(index, 0, true);
      else tryPlay();
    } else {
      wantPlay = false;
      audio.pause();
    }
    updateUI();
    saveState();
  }

  function next() {
    if (!tracks.length) return;
    loadTrack(index + 1, 0, wantPlay);
  }

  function prev() {
    if (!tracks.length) return;
    // come nei lettori classici: dopo i primi secondi il tasto riporta all'inizio del brano
    if (audio.src && audio.currentTime > 3) {
      audio.currentTime = 0;
      setFill(0);
      saveState();
    } else {
      loadTrack(index - 1, 0, wantPlay);
    }
  }

  audio.addEventListener("play", updateUI);
  audio.addEventListener("pause", updateUI);
  audio.addEventListener("ended", next); // finito un brano parte il successivo
  audio.addEventListener("loadedmetadata", function () { setFill(audio.currentTime / audio.duration); });
  audio.addEventListener("timeupdate", function () {
    if (!scrubbing && audio.duration) setFill(audio.currentTime / audio.duration);
    var now = Date.now();
    if (now - lastSave > 2000) { // timeupdate scatta più volte al secondo: ne basta un salvataggio ogni 2 secondi
      lastSave = now;
      saveState();
    }
  });

  // ---------- barra di avanzamento ----------
  function seekFromPointer(e) {
    if (!audio.duration) return;
    var rect = el.bar.getBoundingClientRect();
    var ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    audio.currentTime = ratio * audio.duration;
    setFill(ratio);
  }

  el.bar.addEventListener("pointerdown", function (e) {
    if (!audio.duration) return;
    scrubbing = true;
    el.bar.classList.add("is-scrubbing");
    if (el.bar.setPointerCapture) el.bar.setPointerCapture(e.pointerId);
    seekFromPointer(e);
    e.preventDefault();
  });
  el.bar.addEventListener("pointermove", function (e) {
    if (scrubbing) seekFromPointer(e);
  });
  function endScrub() {
    if (!scrubbing) return;
    scrubbing = false;
    el.bar.classList.remove("is-scrubbing");
    saveState();
  }
  el.bar.addEventListener("pointerup", endScrub);
  el.bar.addEventListener("pointercancel", endScrub);

  // da tastiera: frecce = 5 secondi, Home/Fine = inizio e fine
  el.bar.addEventListener("keydown", function (e) {
    if (!audio.duration) return;
    var t = audio.currentTime;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") t += 5;
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") t -= 5;
    else if (e.key === "Home") t = 0;
    else if (e.key === "End") t = audio.duration - 0.5;
    else return;
    e.preventDefault();
    audio.currentTime = Math.max(0, Math.min(audio.duration, t));
    setFill(audio.currentTime / audio.duration);
    saveState();
  });

  // ---------- comandi ----------
  el.play.addEventListener("click", toggle);
  el.next.addEventListener("click", next);
  el.prev.addEventListener("click", prev);

  el.pin.addEventListener("click", function () {
    var on = !persistOn();
    write(KEY_PERSIST, on ? "1" : "0");
    if (on) saveState();
    else remove(KEY_STATE); // spento: la pagina successiva non riprende nulla
    updateUI();
  });

  el.volume.addEventListener("input", function () {
    audio.volume = parseFloat(el.volume.value);
    write(KEY_VOLUME, el.volume.value);
  });

  // ---------- scheda in secondo piano ----------
  // Pallino spento: la musica si ferma quando si cambia scheda e riparte al ritorno. Acceso: continua.
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      if (persistOn() || audio.paused) return;
      pausedByHidden = true;
      audio.pause();
    } else if (pausedByHidden) {
      pausedByHidden = false;
      if (wantPlay) tryPlay();
    }
  });

  // salvataggio finale quando si lascia la pagina (clic su un pulsante del menu, cambio indirizzo, chiusura)
  window.addEventListener("pagehide", saveState);

  // ---------- avvio ----------
  var vol = parseFloat(read(KEY_VOLUME));
  if (isNaN(vol)) vol = 0.5;
  vol = Math.min(1, Math.max(0, vol));
  audio.volume = vol;
  el.volume.value = String(vol);

  function restore() {
    var state = null;
    try { state = JSON.parse(read(KEY_STATE) || "null"); } catch (e) { state = null; }
    if (persistOn() && state && tracks.length) {
      wantPlay = !!state.p;
      var i = Math.min(Math.max(parseInt(state.i, 10) || 0, 0), tracks.length - 1);
      loadTrack(i, state.t || 0, wantPlay);
    }
    updateUI();
  }
  restore();

  // Per le pagine che avessero una playlist propria, o per le prove: sostituisce l'elenco dei brani.
  window.TFS_MUSIC = {
    setTracks: function (list) {
      audio.pause();
      audio.removeAttribute("src");
      tracks = (list || []).slice();
      index = 0;
      wantPlay = false;
      setFill(0);
      restore();
    }
  };
})();
