/* Logica solo della pagina "Ni'Arh" (quella comune a tutte le pagine interne sta in js/page.js).
   I dati (testi, nemici, missioni) andranno in file .json dentro questa cartella, non qui dentro.

   1) Logo: l'immagine arriva da R2; ago e oro sono illuminati da due maschere (needle.png, gold.png) che stanno nella repo
   2) Schermata del titolo: il click fa salire il logo, svanire la scritta e comparire menu, lettore, pallini e barra
   3) Menu da videogioco: frecce su/giù per scegliere, Invio per confermare */

(function () {
  var cfg = window.TFS_CONFIG;
  var page = document.getElementById("page");
  var menu = document.getElementById("ng-menu");

  // Da mobile js/page.js ha già nascosto la pagina e mostrato l'errore
  if (window.TFS_DEVICE.isMobile) return;

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var fadeMs = reduceMotion ? 0 : cfg.transition.fadeMs;
  document.documentElement.style.setProperty("--fade-ms", fadeMs + "ms");

  /* ---------- 1) Logo ---------- */

  var LOGO = {
    // i due file stanno nel bucket R2, già con la trasparenza (su R2 le maiuscole contano)
    folders: ["Ni'arh/", "Ni'Arh/", "ni'arh/", ""],  // prova una cartella dopo l'altra finché il file c'è
    title: "Ni'Arh Logo Titolo.png",                  // la scritta (davanti)
    spike: "Ni'Arh Logo Ago.png",                     // ago, montagne e ornamenti (dietro)
    w: 960, h: 540,                  // dimensioni dei livelli (metà delle immagini 1920x1080, stesse proporzioni 16:9)
    tip: { x: 480, y: 39 }           // punta dell'ago, per la croce di luce
  };

  var art = document.getElementById("logo-art");
  var halo = document.getElementById("logo-halo");
  var spikeC = document.getElementById("logo-spike");
  var needleC = document.getElementById("logo-needle");
  var goldC = document.getElementById("logo-gold");
  var W = LOGO.w, H = LOGO.h;
  var needleMask = null, goldMask = null, glowNear = null, glowFar = null;
  var burstAt = -1e9;     // istante del lampo di luce (click)

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function loadMask(src, done) {
    var im = new Image();
    im.onload = function () { done(im); };
    im.onerror = function () { done(null); }; // senza maschera il logo si vede lo stesso, solo senza la luce che scorre
    im.src = src;
  }

  var pending = 4;
  function maskArrived() { if (--pending === 0) startEffects(); }
  loadMask("needle.png", function (im) { needleMask = im; maskArrived(); });
  loadMask("gold.png", function (im) { goldMask = im; maskArrived(); });
  // bagliore attorno all'ago: la stessa sagoma già sfocata (stretto e largo), così il browser non deve sfocare a ogni fotogramma
  loadMask("needle-glow-near.png", function (im) { glowNear = im; maskArrived(); });
  loadMask("needle-glow-far.png", function (im) { glowFar = im; maskArrived(); });

  /* Carica un file dal bucket provando le cartelle una dopo l'altra. Le immagini vengono solo
     disegnate sui livelli (mai lette pixel per pixel), quindi non serve il CORS. */
  function loadFromBucket(name, done) {
    var i = 0;
    (function next() {
      if (i >= LOGO.folders.length) { done(null); return; }
      var im = new Image();
      im.onload = function () { done(im); };
      im.onerror = next;
      im.src = window.TFS_MEDIA(LOGO.folders[i++] + name);
    })();
  }

  /* Il Titolo e l'Ago si scaricano insieme, ma la pagina parte solo quando c'è il Titolo.
     Se l'Ago è già arrivato compare 1 s dopo il Titolo; se arriva più tardi compare appena arriva. */
  var halo2 = document.getElementById("logo-halo2");

  // Gli aloni sono la stessa immagine sfocata e più accesa. Dove il canvas lo permette la sfocatura si fa UNA volta qui,
  // invece di lasciarla al browser a ogni fotogramma (filtro CSS): stessa resa, molto meno lavoro.
  // Dove non è supportato (es. Safari) resta il filtro CSS di prima.
  var bakeHalo = typeof CanvasRenderingContext2D !== "undefined" && "filter" in CanvasRenderingContext2D.prototype;
  function paintHalo(c, img) {
    var g = c.getContext("2d");
    if (bakeHalo) {
      g.filter = "blur(" + (32 * W / 995.56).toFixed(2) + "px) brightness(1.7) saturate(1.5)"; // 32 px sul canvas mostrato a 995,56 px
      g.drawImage(img, 0, 0, W, H);
      g.filter = "none";
      page.classList.add("halo-baked");
    } else {
      g.drawImage(img, 0, 0, W, H);
    }
  }
  var needleT0 = -1;  // istante in cui l'ago compare (la prima fascia di luce parte da lì)
  var titleShownAt = 0, spikeImg = null, spikeTried = false, spikeReady = false, spikeShown = false;

  // L'Ago si prepara appena arriva (decodificato e disegnato sui livelli, ancora invisibili), anche prima del Titolo:
  // così, quando parte la dissolvenza, non c'è nulla da calcolare e l'animazione è fluida.
  function prepareSpike(img) {
    spikeImg = img; spikeTried = true;
    if (!img) { if (window.console) console.warn("Ni'Arh: file dell'ago non trovato su R2:", LOGO.spike); return; }
    var ready = function () {
      spikeC.getContext("2d").drawImage(img, 0, 0, W, H);
      paintHalo(halo2, img);
      spikeReady = true;
      showSpike();
    };
    if (img.decode) img.decode().then(ready, ready); else ready();
  }

  function showSpike() {
    if (spikeShown || !titleShownAt || !spikeReady) return;
    spikeShown = true;
    var wait = Math.max(0, titleShownAt + 1000 - performance.now());
    window.setTimeout(function () {
      // due fotogrammi di attesa: il browser prepara i livelli (trasparenti) prima che parta la dissolvenza
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { needleT0 = performance.now(); page.classList.add("spike-on"); });
      });
    }, reduceMotion ? 0 : wait);
  }

  loadFromBucket(LOGO.title, function (img) {
    if (!img) { if (window.console) console.warn("Ni'Arh: file del titolo non trovato su R2:", LOGO.title); return; } // la pagina non parte
    art.getContext("2d").drawImage(img, 0, 0, W, H);
    paintHalo(halo, img);
    if (window.console && Math.abs(img.naturalWidth / img.naturalHeight - W / H) > 0.01) {
      console.warn("Ni'Arh: il titolo non ha le proporzioni 16:9, gli effetti di luce non combaciano", img.naturalWidth, img.naturalHeight);
    }
    titleShownAt = performance.now();
    t0 = titleShownAt;                      // da qui partono i tempi delle luci sulle lettere
    page.classList.add("logo-ready");       // da qui compaiono logo e "Clicca per entrare", e il click funziona
    showSpike();
  });
  loadFromBucket(LOGO.spike, prepareSpike);

  var tmp = document.createElement("canvas");
  tmp.width = W; tmp.height = H;
  var tg = tmp.getContext("2d");
  var nctx = needleC.getContext("2d"), gctx = goldC.getContext("2d");

  // Disegna sulla maschera una fascia di luce e la somma al livello
  function band(ctx, mask, drawBand, alpha) {
    tg.globalCompositeOperation = "source-over";
    tg.clearRect(0, 0, W, H);
    tg.drawImage(mask, 0, 0, W, H);
    tg.globalCompositeOperation = "source-in";
    drawBand(tg);
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(tmp, 0, 0);
    ctx.globalAlpha = 1;
  }

  function sweepNeedle(p, a) {           // p 0..1: dalla base alla punta
    var y = 430 - p * 400, h = 75;
    band(nctx, needleMask, function (g) {
      var gr = g.createLinearGradient(0, y - h, 0, y + h);
      gr.addColorStop(0, "rgba(255,255,255,0)");
      gr.addColorStop(0.5, "rgba(255,255,255,1)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.fillRect(0, y - h, W, h * 2);
    }, a);
  }

  function goldBand(p, a) {              // p 0..1: da sinistra a destra, inclinata
    var x = -215 + p * (W + 430), w = 185;
    band(gctx, goldMask, function (g) {
      var gr = g.createLinearGradient(x - w, 0, x + w, 0);
      gr.addColorStop(0, "rgba(255,244,205,0)");
      gr.addColorStop(0.5, "rgba(255,246,214,1)");
      gr.addColorStop(1, "rgba(255,244,205,0)");
      g.save();
      g.translate(W / 2, H / 2);
      g.rotate(-0.38);
      g.translate(-W / 2, -H / 2);
      g.fillStyle = gr;
      g.fillRect(x - w, -290, w * 2, H + 580);
      g.restore();
    }, a);
  }

  // Prova: aprendo la pagina con "?sagoma" in fondo all'indirizzo si vede in rosso la sagoma usata per la luce dell'ago
  var showShape = /[?&]sagoma\b/.test(window.location.search);

  var t0 = performance.now();
  var goldDrawn = false;

  function frame(now) {
    var t = (now - t0) / 1000, sinceBurst = (now - burstAt) / 1000;
    nctx.globalCompositeOperation = "source-over"; nctx.clearRect(0, 0, W, H);

    if (needleMask) {
      // corpo luminoso dell'ago, che pulsa; più forte nel lampo del click
      var burst = clamp(1 - sinceBurst / 2.2, 0, 1);
      var base = 0.22 + (reduceMotion ? 0 : 0.10 * Math.sin(t * 2.0)) + 0.55 * burst;
      nctx.drawImage(needleMask, 0, 0, W, H);
      nctx.globalCompositeOperation = "source-in";
      var bodyA = clamp(base, 0, 1);
      nctx.fillStyle = "rgba(175,232,255," + bodyA.toFixed(3) + ")";
      nctx.fillRect(0, 0, W, H);

      // bagliore che respira attorno all'ago, dietro al corpo (prima: filtro CSS animato; ora immagini già sfocate, cambia solo l'intensità)
      var breath = reduceMotion ? 0 : (1 - Math.cos(t * 2 * Math.PI / 3.2)) / 2; // 0..1 ogni 3,2 s
      nctx.globalCompositeOperation = "destination-over";
      if (reduceMotion) { glowNear = glowFar = null; } // con "meno animazioni" il bagliore non c'era e non c'è
      if (glowNear) { nctx.globalAlpha = clamp((0.65 + 0.40 * breath) * bodyA * 1.3, 0, 1); nctx.drawImage(glowNear, 0, 0, W, H); }
      if (glowFar)  { nctx.globalAlpha = clamp((0.38 + 0.44 * breath) * bodyA * 1.6, 0, 1); nctx.drawImage(glowFar, 0, 0, W, H); }
      nctx.globalAlpha = 1;

      var ph = needleT0 >= 0 ? (((now - needleT0) / 1000) % 4.4) / 1.9 : 2; // ogni 4,4 s sale una fascia di luce (1,9 s per arrivare in cima); la prima parte quando l'ago è comparso
      if (!reduceMotion) {
        if (ph <= 1) sweepNeedle(ph, 0.85);
        if (sinceBurst >= 0 && sinceBurst < 1.4) sweepNeedle(sinceBurst / 1.4, 1); // al click ne parte una più forte
      }

      // croce di luce sulla punta: pulsa e si accende quando la fascia arriva in cima
      var near = reduceMotion ? 0 : Math.max(
        ph <= 1 ? clamp((ph - 0.75) / 0.25, 0, 1) : 0,
        sinceBurst < 1.9 ? clamp((sinceBurst / 1.4 - 0.7) / 0.3, 0, 1) : 0,
        burst * 0.6);
      var tipA = 0.35 + (reduceMotion ? 0 : 0.2 * Math.sin(t * 3.1)) + 0.6 * near;
      var tx = LOGO.tip.x, ty = LOGO.tip.y;
      nctx.globalCompositeOperation = "lighter";
      var R = 25;   // misura fissa: la luce sulla punta lampeggia (cambia solo l'intensità), non si allarga
      var gr = nctx.createRadialGradient(tx, ty, 0, tx, ty, R);
      gr.addColorStop(0, "rgba(235,252,255," + clamp(tipA, 0, 1).toFixed(3) + ")");
      gr.addColorStop(1, "rgba(120,200,255,0)");
      nctx.fillStyle = gr;
      nctx.fillRect(tx - R, ty - R, R * 2, R * 2);
      nctx.strokeStyle = "rgba(235,252,255," + clamp(tipA * 0.9, 0, 1).toFixed(3) + ")";
      nctx.lineWidth = 1.5;
      nctx.lineCap = "round";
      var L = 25;
      nctx.beginPath();
      nctx.moveTo(tx - L, ty); nctx.lineTo(tx + L, ty);
      nctx.moveTo(tx, ty - L * 1.5); nctx.lineTo(tx, ty + L * 0.9);
      nctx.stroke();
    }

    if (showShape && needleMask) {
      var tg2 = tmp.getContext("2d");
      tg2.globalCompositeOperation = "source-over"; tg2.clearRect(0, 0, W, H);
      tg2.drawImage(needleMask, 0, 0, W, H);
      tg2.globalCompositeOperation = "source-in";
      tg2.fillStyle = "rgba(255,30,70,0.55)";
      tg2.fillRect(0, 0, W, H);
      nctx.globalCompositeOperation = "source-over";
      nctx.drawImage(tmp, 0, 0);
    }

    if (goldMask && !reduceMotion) {
      // fascia di luce diagonale che scorre sulle lettere (come nella vecchia home)
      var gp = ((t + 4.5) % 7.0) / 2.6;   // t parte quando compare il Titolo: la prima fascia passa dopo 2,5 s
      var goldOn = gp <= 1 || (sinceBurst >= 0.2 && sinceBurst < 2.2);
      // il livello si ridisegna solo mentre una fascia passa (e un'ultima volta per svuotarlo): il resto del tempo resta fermo
      if (goldOn || goldDrawn) {
        gctx.globalCompositeOperation = "source-over"; gctx.clearRect(0, 0, W, H);
        if (gp <= 1) goldBand(gp, 0.8);
        if (sinceBurst >= 0.2 && sinceBurst < 2.2) goldBand((sinceBurst - 0.2) / 2.0, 0.9);
        goldDrawn = goldOn;
      }
    }

    if (!reduceMotion) requestAnimationFrame(frame);
  }

  function startEffects() {
    requestAnimationFrame(frame);
  }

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

  /* ---------- 4) Finestra "Nuova partita": scelta della modalita' ---------- */

  var modal = document.getElementById("ng-modal");
  var modalOpener = null;

  var modalTimer = 0;

  function openModal(opener) {
    modalOpener = opener;
    window.clearTimeout(modalTimer);
    modal.classList.remove("is-leaving");
    modal.hidden = false;
    void modal.offsetWidth; // reflow: il fade-in parte davvero
    modal.classList.add("is-open");
    var first = modal.querySelector(".ng__mode:not(:disabled)") || document.getElementById("ng-close");
    if (first) first.focus({ preventScroll: true });
  }

  function closeModal(slowMs) { // slowMs: dissolvenza lunga, usata quando si parte con Adventure
    if (modal.hidden || modal.classList.contains("is-leaving")) return;
    var slow = typeof slowMs === "number";
    if (slow) modal.classList.add("is-leaving");
    modal.classList.remove("is-open");
    modalTimer = window.setTimeout(function () {
      modal.hidden = true;
      modal.classList.remove("is-leaving");
    }, slow ? slowMs : reduceMotion ? 0 : 250);
    if (modalOpener) modalOpener.focus({ preventScroll: true });
  }

  menu.querySelector('[data-action="new"]').addEventListener("click", function (e) { openModal(e.currentTarget); });
  document.getElementById("ng-close").addEventListener("click", function () { closeModal(); });
  modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); }); // clic fuori dalla finestra
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeModal();
    // il focus resta dentro la finestra finche' e' aperta
    if (e.key === "Tab" && !modal.hidden) {
      var f = Array.prototype.slice.call(modal.querySelectorAll("button:not(:disabled)"));
      var i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });

  /* ---------- 5) Riquadri storia ---------- */

  // Un riquadro = { image: percorso nel bucket R2, text: elenco delle frasi (chiavi di js/i18n.js; vuoto/null = nessuna), auto: scritta senza tocco }
  // Su R2 le maiuscole contano. Le frasi sono tradotte in tutte le lingue.
  var STORY = [
    { image: "Ni'Arh/Storia Atto 1/Ago Atto 1.jpeg", text: ["ng.story1"], look: 0 },
    // auto: la scritta compare da sola 1 s dopo l'immagine (niente tocco); più frasi = un clic per passare alla successiva
    { image: "Ni'Arh/Storia Atto 1/Terremoto Atto 1.jpeg", text: ["ng.story2a", "ng.story2b", "ng.story2c"], auto: true, look: 1 },
    // look = numero del filtro in style.css (data-look). La 4 segue la 3 senza pausa: stesso filtro, taglio netto, la scritta non sparisce
    { image: "Ni'Arh/Storia Atto 1/Rifugio Atto 1.jpeg", text: ["ng.story3a", "ng.story3b"], auto: true, look: 2 },
    { image: "Ni'Arh/Storia Atto 1/Rifugio Aperto Atto 1.jpeg", text: ["ng.story4a", "ng.story4b"], instant: true, look: 2 }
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
  var pendingSwap = null; // cambio d'immagine rimandato: parte nell'istante in cui comincia la frase successiva (riquadro 4)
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
      if (pendingSwap) { var swapNow = pendingSwap; pendingSwap = null; swapNow(); } // l'immagine nuova arriva proprio quando comincia a scriversi la frase
      renderWords(list[part]);
      words.classList.remove("is-out");
      armNext(run, at);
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
    pendingSwap = null;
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
    closeModal(OUT_MS);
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

  // Riquadro che prosegue il precedente: la scritta passa alla sua prima frase (sull'immagine vecchia) e l'immagine cambia di colpo quando comincia la seconda frase
  function goInstant() {
    var run = storyRun;
    pendingSwap = null;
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
          renderWords(phrasesOf(STORY[at])[0]);
          words.classList.remove("is-out");
          armNext(run, at);
          // la prima frase si scrive ancora sull'immagine vecchia; l'immagine cambia di colpo quando comincia la seconda (vedi nextPhrase)
          pendingSwap = function () {
            frameEl.setAttribute("data-look", STORY[at].look);
            if (url) picture.src = url;
          };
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
    }, OUT_MS);
  }

  // Tavola: la pedina sta su A; il clic su B la porta lì. Il clic su A non fa nulla.
  document.getElementById("ng-node-b").addEventListener("click", function () {
    if (pawn.getAttribute("data-at") === "b" || pawn.classList.contains("is-moving")) return;
    pawn.classList.add("is-moving");
    pawn.setAttribute("data-at", "b");
    window.setTimeout(function () { pawn.classList.remove("is-moving"); }, reduceMotion ? 0 : 2000);
  });

  modal.querySelector('[data-mode="adventure"]').addEventListener("click", openStory);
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
  var CREATOR_KEY = "tfs-ni-arh-creator";

  function setCreator(on, save) {
    window.TFS_CREATOR = !!on; // il gioco leggera' questo valore per i viaggi rapidi
    document.body.classList.toggle("creator-mode", !!on);
    creatorBtn.setAttribute("aria-checked", on ? "true" : "false");
    creatorState.textContent = on ? "ON" : "OFF";
    if (save) { try { localStorage.setItem(CREATOR_KEY, on ? "1" : "0"); } catch (err) {} }
  }
  var savedCreator = false;
  try { savedCreator = localStorage.getItem(CREATOR_KEY) === "1"; } catch (err) {}
  setCreator(savedCreator, false);
  creatorBtn.addEventListener("click", function () { setCreator(!window.TFS_CREATOR, true); });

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

  // Onward (data-mode="onward") resta spenta.
  // Le altre voci (continue, load-external) neppure: qui si collegano le azioni.
})();
