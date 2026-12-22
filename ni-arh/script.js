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

  /* ---------- 4) Nuova partita: parte subito la storia (il pulsante si sblocca con la modalita' creatore) ---------- */

  var newBtn = menu.querySelector('[data-action="new"]');

  /* ---------- 5) Riquadri storia ---------- */

  // Un riquadro = { image: percorso nel bucket R2, text: elenco delle frasi (chiavi di js/i18n.js; vuoto/null = nessuna), auto: scritta senza tocco }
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
  // ritorno indietro, finche' il dialogo non finisce. Ogni battuta e' { key: chiave di js/i18n.js, who: nome di chi parla (si scrive sopra il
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
    if (t.closest("#ng-options, #ng-menu, .tl")) return true;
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
  // porta il riquadro 1920x1080 (combattimento, falo') alla finestra, centrato
  function fitStage(st) {
    var w = window.innerWidth, h = window.innerHeight, k = Math.min(w / 1920, h / 1080);
    st.style.transform = "translate(" + ((w - 1920 * k) / 2) + "px," + ((h - 1080 * k) / 2) + "px) scale(" + k + ")";
  }

  var NGB = (function () {
    var root = document.getElementById("ngb"), stage = document.getElementById("ngb-stage");
    var $ = function (id) { return document.getElementById("ngb-" + id); };
    var TT = function (k) { return (window.TFS_T && window.TFS_T(k)) || ""; }; // testo tradotto di una chiave (js/i18n.js)
    // scrive nell'elemento il testo di una chiave e lo segue al cambio lingua; chiave vuota = nessun testo
    function setK(el, key) { if (key) { el.setAttribute("data-i18n", key); el.textContent = TT(key); } else { el.removeAttribute("data-i18n"); el.textContent = ""; } }
    function dname(u) { return u.nk ? (TT(u.nk) || u.name.replace(/ [A-Z]$/, "")) + (u.sfx || "") : u.name; } // nome mostrato (i mostri si traducono, i personaggi no)
    var sleep = function (ms) { return new Promise(function (r) { window.setTimeout(r, ms); }); };
    var rand = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
    var alive = function (u) { return u.hp > 0; };
    var SLOW = reduceMotion ? 0 : 1; // con "riduci movimento" niente corse e pause lunghe
    // astio = barra 0-100 (come il turbo di FFX): si riempie con i PV persi (% dei PV massimi, per ASTIO_K), non cala con le cure, resta tra uno scontro e l'altro
    // e nei falo', si svuota quando il personaggio cade. Carica (100) sblocca la lista "limits" (mosse Astio: {name, pot}), per ora vuota. skills = abilita', spells = magie ({name, pot}), per ora vuote.
    var ASTIO_K = 1;
    var PARTY = [
      { side: "h", name: "Xeron", max: 85, hp: 85, mpMax: 25, mp: 25, atk: 14, def: 10, vel: 9, skills: [], spells: [], limits: [], astio: 0 },
      { side: "h", name: "Faskel", max: 74, hp: 74, mpMax: 30, mp: 30, atk: 12, def: 8, vel: 12, skills: [], spells: [], limits: [], astio: 0 },
      { side: "h", name: "Liria", max: 79, hp: 79, mpMax: 40, mp: 40, atk: 9, def: 5, vel: 7, skills: [], spells: [], limits: [], astio: 0 }
    ]; // MP di Faskel e Liria: segnaposto. Liria per ora non combatte nel tutorial (vedi heroes in FIGHTS)
    // Nemici segnaposto del tutorial (nomi provvisori). Un lupo toglie circa 4 PV a Xeron e muore in 2 suoi colpi (o 1 di Xeron + 1 di Faskel, o 2 di Faskel);
    // il capobranco toglie circa 6 PV a Xeron e muore in 3 suoi colpi.
    var LUPO = { name: "Lupo", nk: "nb.wolf", max: 16, atk: 9, def: 4, vel: 7 };
    // size = lato del pallino: 50 normale (anche i personaggi), 100 mini boss, 150 boss dell'atto
    var CAPO = { name: "Capobranco", nk: "nb.leader", max: 26, atk: 11, def: 5, vel: 9.5, boss: true, size: 100 };
    var FIGHTS = [
      // flee: la Fuga e' abilitata solo nei combattimenti ripetuti andando indietro (ancora non esistono); negli scontri scriptati in avanti e' sempre spenta
      { heroes: 1, mons: [LUPO], win: "nb.win1", flee: false },
      { heroes: 2, mons: [LUPO, LUPO], win: "nb.win2", flee: false },
      { heroes: 2, mons: [LUPO, LUPO, CAPO], win: "nb.win3", flee: false }
    ];
    var heroes = [], mons = [], snap = [], snapA = [], runId = 0, active = false, curFight = 1, onEnd = null, waiting = null, picking = null;
    var turnsDone = 0, openedAt = 0; // turni cominciati in questo scontro; quando si e' aperto il riquadro (per far comparire i comandi)

    function fit() { fitStage(stage); }
    window.addEventListener("resize", fit);

    // dialogo dentro il combattimento (vedi DIALOGS): se non c'e' si prosegue subito
    var dlgUi = {
      box: $("dlg"), who: $("dlg-who"), text: $("dlg-text"),
      unit: "px",
      refit: function (w) { if ($("dlg").classList.contains("is-l")) $("dlg").style.left = (dlgUi.lx - w - 30) + "px"; }, // la nuvoletta si e' stretta: resta a 30 px da chi parla
      place: function (ln) { // di lato a chi parla: i personaggi sono impilati e i mostri hanno la targhetta sopra la testa, quindi sopra la nuvoletta coprirebbe i vicini
        var u = heroes.concat(mons).filter(function (x) { return x.name === ln.who || x.name.replace(/ [A-Z]$/, "") === ln.who; })[0] || heroes[0];
        if (!u) return;
        var b = $("dlg"), right = u.side === "h"; // i personaggi parlano verso destra, i mostri verso sinistra
        b.classList.toggle("is-r", right); b.classList.toggle("is-l", !right);
        dlgUi.lx = u.x + 25 - (u.size || 50) / 2; // bordo sinistro di chi parla: se la nuvoletta sta a sinistra si ancora li' (vedi refit)
        b.style.left = (right ? u.x + 50 + 30 : dlgUi.lx - 400 - 30) + "px";
        b.style.top = (u.y + 25 - 50) + "px";
      }
    };
    function talk(name) {
      return new Promise(function (res) {
        if (!(DIALOGS[name] || []).length) { res(); return; }
        root.classList.add("is-talking");
        startDialog(name, reduceMotion ? 0 : 250, function () { root.classList.remove("is-talking"); res(); }, dlgUi);
      });
    }
    function ys(n) { return n === 1 ? [470] : n === 2 ? [405, 535] : [340, 470, 600]; }
    // i mostri si impilano in blocchi alti (lato del pallino + 80 px: targhetta sopra e un po' d'aria), centrati sulla stessa fascia dei personaggi
    function monYs(list) {
      var tot = list.reduce(function (a, m) { return a + (m.size || 50) + 80; }, 0), at = 465 - tot / 2;
      return list.map(function (m) { var s = m.size || 50, cy = at + 70 + s / 2; at += s + 80; return cy - 25; }); // y del riquadro 50x50 che ha lo stesso centro
    }
    function makeUnit(u, x, y) {
      var h = u.side === "h", el = document.createElement("div");
      el.className = "ngb__unit " + (h ? "ngb__hero" : "ngb__mon") + (u.boss ? " ngb__mon--boss" : "");
      var sz = u.size || 50; u.size = sz; // x, y = angolo del riquadro 50x50; il pallino piu' grande tiene lo stesso centro
      el.style.left = (x + 25 - sz / 2) + "px"; el.style.top = (y + 25 - sz / 2) + "px"; el.style.width = sz + "px"; el.style.height = sz + "px";
      el.innerHTML = '<span class="ngb__hname"></span>' + // il nome sta sotto il pallino, per tutti (dei mostri non si vedono i PV)
        '<div class="ngb__mover"><div class="ngb__bob' + (h ? " ngb__bob--hero" : "") + '"><i class="ngb__ball ngb__ball--' + (h ? "hero" : "mon") + '"></i></div>' + (h ? '<svg class="ngb__astio" viewBox="0 0 100 100" aria-hidden="true"><path class="ngb__atr" d="M38.9 80.5 A32.5 32.5 0 0 1 38.9 19.5" pathLength="100"/><path class="ngb__afl" d="M38.9 80.5 A32.5 32.5 0 0 1 38.9 19.5" pathLength="100"/></svg>' : '') + '</div><i class="ngb__shadow"></i>';
      el.querySelector(".ngb__hname").textContent = dname(u); el.querySelector(".ngb__hname").style.top = (sz + 15) + "px";
      u.el = el; u.x = x; u.y = y; u.mover = el.querySelector(".ngb__mover"); u.bob = el.querySelector(".ngb__bob");
      if (!h) {
        el.addEventListener("click", function () {
          if (!picking || !alive(u)) return;
          var r = picking; picking = null;
          mons.forEach(function (m) { m.el.classList.remove("is-target"); });
          r(u);
        });
      }
      $("units").appendChild(el);
    }
    function renderAll() {
      heroes.forEach(function (h) {
        h.row.querySelector(".ngb__f").style.width = (100 * h.hp / h.max) + "%";
        h.row.querySelector(".ngb__hv").textContent = h.hp + " / " + h.max;
        h.row.querySelector(".ngb__f--mp").style.width = (100 * h.mp / h.mpMax) + "%";
        h.row.querySelector(".ngb__mv").textContent = h.mp + " / " + h.mpMax;
        h.el.querySelector(".ngb__afl").style.strokeDasharray = h.astio + " 100"; // arco Astio sotto il cerchio
        h.el.classList.toggle("is-astio", h.astio >= 100 && h.hp > 0);
        h.row.classList.toggle("is-ko", h.hp <= 0); h.el.classList.toggle("is-ko", h.hp <= 0);
      });
      renderTurns();
    }
    // barra dei turni: chi manca in questo giro (il primo e' di turno), poi il giro dopo e cosi' via fino a 10 turni, senza separatori (uno puo' giocare due volte di fila); i caduti spariscono
    var turnOrder = [], turnAt = 0;
    function byTurn(list) { return list.filter(alive).sort(function (a, b) { return (b.vel - a.vel) || ((b.side === "h" ? 1 : 0) - (a.side === "h" ? 1 : 0)); }); }
    function renderTurns() {
      var box = $("turns"), rest = turnOrder.slice(Math.max(0, turnAt)).filter(alive), items = [], n = 0;
      box.innerHTML = "";
      if (!active || !turnOrder.length) return;
      function add(u, now) {
        var k = document.createElement("span"), dn = dname(u), m = dn.match(/^(\S)\S*( [A-Z])?$/);
        k.className = "ngb__tk" + (u.side === "h" ? "" : " ngb__tk--mon") + (u.boss ? " ngb__tk--boss" : "") + (now ? " is-now" : "");
        k.textContent = m ? m[1] + (m[2] || "").trim() : dn.charAt(0); k.title = dn;
        box.appendChild(k); n++;
      }
      rest.forEach(function (u, i) { if (n < 10) add(u, i === 0 && turnAt >= 0); });
      var full = byTurn(heroes.concat(mons)); // poi i giri dopo, ripetendo lo stesso ordine, finche' non si arriva a 10 turni
      while (n < 10 && full.length) {
        full.forEach(function (u) { if (n < 10) add(u, false); });
      }
    }
    function setTurn(h) { heroes.forEach(function (x) { x.row.classList.toggle("is-turn", x === h); }); }
    function cmds(on, h, delay) { // delay: ms prima che i comandi comincino a comparire (fade in)
      var box = $("cmdbox");
      box.style.setProperty("--cd", (on ? delay || 0 : 0) + "ms");
      box.classList.toggle("has-limit", !!(on && h && h.astio >= 100));
      if (on && h) { box.style.left = "170px"; box.style.top = (h.y + 25 - 130) + "px"; } // a sinistra: il bordo destro dei pallini sta sulla stessa linea del lato sinistro della barra dei turni (410 px); in verticale centrati sul pallino del personaggio
      box.classList.toggle("is-on", !!on);
      if (!on) closeSub();
      [].forEach.call(box.querySelectorAll(".ngb__cb"), function (b) {
        var c = b.getAttribute("data-c"); b.disabled = !on || !(c === "attack" || c === "skill" || (c === "flee" && FIGHTS[curFight - 1] && FIGHTS[curFight - 1].flee)); // Oggetti: ancora senza contenuto; Fuga: solo nei combattimenti ripetuti all'indietro
      });
    }
    // Comandi: i pallini restano visibili per tutto il turno; il nome di ciascuno compare a sinistra (in 0,25 s) quando il mouse e' sul pallino (vedi CSS .ngb__cl)
    function closeSub() { $("cmdbox").classList.remove("has-menu"); var s = $("sub"); s.classList.remove("is-open"); s.innerHTML = ""; s.setAttribute("data-k", ""); }
    function pop(txt, cls, el) {
      var r = el.getBoundingClientRect(), st = stage.getBoundingClientRect(), k = st.width / 1920;
      var d = document.createElement("div"); d.className = "ngb__dmg" + (cls ? " ngb__dmg--" + cls : ""); d.textContent = txt;
      d.style.left = ((r.left - st.left) / k + (r.width / k) / 2 - 30) + "px"; d.style.top = ((r.top - st.top) / k - 60) + "px";
      $("fx").appendChild(d); window.setTimeout(function () { d.remove(); }, 1000);
    }
    // Menu a sinistra dei pallini, sopra i nomi dei comandi: "skill" = Magie e Abilita' (solo le colonne che il personaggio ha); "attack" (con l'Astio carico) = Attacco semplice e mosse Astio
    function openMenu(k) {
      var sb = $("sub"), hh = waiting.hero, box = $("cmdbox"), cols = [];
      if (sb.classList.contains("is-open") && sb.getAttribute("data-k") === k) { closeSub(); return; }
      function addMoves(d, list, kind) {
        if (!list.length) { var np = document.createElement("p"); np.className = "ngb__limnone"; setK(np, kind === "limit" ? "nb.nomove" : "nb.none"); d.appendChild(np); }
        list.forEach(function (mv) { // il costo in PM delle magie e' ancora da decidere
          var o = document.createElement("button");
          o.type = "button"; o.className = "ngb__cmd"; o.innerHTML = mv.name + '<small><span data-i18n="nb.power">' + TT("nb.power") + "</span> " + String(mv.pot).replace(".", ",") + "</small>";
          o.addEventListener("click", function () { act(kind, mv); });
          d.appendChild(o);
        });
      }
      sb.innerHTML = "";
      if (k === "attack") {
        var d = document.createElement("div"), plain = document.createElement("button"), t = document.createElement("b");
        d.className = "ngb__subc"; plain.type = "button"; plain.className = "ngb__cmd"; setK(plain, "nb.attack"); plain.addEventListener("click", function () { act("attack"); }); d.appendChild(plain);
        t.className = "ngb__limt"; setK(t, "nb.astio"); d.appendChild(t); addMoves(d, hh.limits, "limit"); sb.appendChild(d); cols = [d];
      } else {
        var defs = [];
        if (hh.spells.length) defs.push(["nb.magic", hh.spells]);
        if (hh.skills.length) defs.push(["nb.skill", hh.skills]);
        if (!defs.length) defs = [["nb.magic", []], ["nb.skill", []]]; // nessuna ancora: la finestra si vede lo stesso, con le due colonne vuote
        defs.forEach(function (col) {
          var d = document.createElement("div"), t = document.createElement("b");
          d.className = "ngb__subc"; t.className = "ngb__limt"; setK(t, col[0]); d.appendChild(t); addMoves(d, col[1], "skill"); sb.appendChild(d); cols.push(d);
        });
      }
      sb.setAttribute("data-k", k); sb.classList.add("is-open"); box.classList.add("has-menu"); // coi nomi nascosti: il menu e' sopra il loro posto
      sb.style.left = (345 - sb.offsetWidth) + "px"; // a sinistra dei pallini (15 px di distanza, come i nomi), sopra i nomi dei comandi
      sb.style.top = Math.max(200, Math.min(parseFloat(box.style.top), 840 - sb.offsetHeight)) + "px"; // in alto allineato ai comandi, senza finire sulle schede
    }
    [].forEach.call(document.querySelectorAll("#ngb-cmdbox .ngb__cb"), function (b) {
      var c = b.getAttribute("data-c");
      b.addEventListener("click", function () {
        if (!waiting) return;
        if (c === "attack") { if (waiting.hero.astio >= 100) openMenu("attack"); else act("attack"); return; }
        if (c === "skill") openMenu("skill");
      });
    });

    function reset(n, again) {
      runId++; curFight = n; turnsDone = 0; var f = FIGHTS[n - 1];
      if (again) PARTY.forEach(function (h, i) { h.hp = snap[i]; h.astio = snapA[i]; }); else { snap = PARTY.map(function (h) { return h.hp; }); snapA = PARTY.map(function (h) { return h.astio; }); }
      heroes = PARTY.slice(0, f.heroes); mons = [];
      f.mons.forEach(function (t, i) {
        var same = f.mons.filter(function (x) { return x === t; }).length, before = f.mons.slice(0, i).filter(function (x) { return x === t; }).length;
        mons.push({ side: "m", nk: t.nk, sfx: same > 1 ? " " + "ABC".charAt(before) : "", name: same > 1 ? t.name + " " + "ABC".charAt(before) : t.name, hp: t.max, max: t.max, atk: t.atk, def: t.def, vel: t.vel, boss: !!t.boss, size: t.size || 50 });
      });
      $("units").innerHTML = ""; $("status").innerHTML = "";
      var hy = ys(heroes.length), my = monYs(mons);
      heroes.forEach(function (h, i) {
        makeUnit(h, 560, hy[i]);
        var r = document.createElement("div"); r.className = "ngb__h";
        r.innerHTML = '<b></b><div class="ngb__st"><em>PV</em><div class="ngb__bar2"><div class="ngb__f ngb__f--hp"></div></div><span class="ngb__hv"></span></div><div class="ngb__st"><em>PM</em><div class="ngb__bar2"><div class="ngb__f ngb__f--mp"></div></div><span class="ngb__mv"></span></div>';
        r.firstChild.textContent = h.name; h.row = r; $("status").appendChild(r);
      });
      mons.forEach(function (m, i) { makeUnit(m, 1310, my[i]); });
      $("result").classList.remove("is-open"); picking = null; waiting = null;
      turnOrder = byTurn(heroes.concat(mons)); turnAt = -1; closeSub(); cmds(false); renderAll();
    }

    async function run(id) {
      await talk("in" + curFight); if (id !== runId || !active) return; // eventuale dialogo a inizio scontro
      while (id === runId && active) {
        var order = turnOrder = byTurn(heroes.concat(mons));
        for (var i = 0; i < order.length; i++) {
          var u = order[i];
          if (id !== runId || !active) return;
          if (!alive(u)) continue;
          turnAt = i; turnsDone++; renderTurns();
          var r = u.side === "h" ? await heroTurn(u, id) : await monTurn(u, id);
          if (r === "end" || id !== runId) return;
        }
      }
    }
    async function heroTurn(h) {
      setTurn(h);
      // i comandi compaiono con un fade in: la prima volta 0,5 s dopo che il riquadro e' comparso (1 s dall'apertura), poi 0,25 s dopo l'inizio di ogni turno
      cmds(true, h, SLOW * (turnsDone <= 1 ? Math.max(0, 1000 - (performance.now() - openedAt)) : 250));
      var r = await new Promise(function (res) { waiting = { hero: h, resolve: res }; });
      setTurn(null); return r;
    }
    function pick() {
      var al = mons.filter(alive);
      if (al.length === 1) return Promise.resolve(al[0]);
      al.forEach(function (m) { m.el.classList.add("is-target"); });
      return new Promise(function (res) { picking = res; });
    }
    async function strike(a, d, pot) {
      var v = pot * a.atk * a.atk / (a.atk + d.def) * (0.9 + Math.random() * 0.2), crit = Math.random() < 0.1;
      if (crit) v *= 1.5;
      v = Math.max(1, Math.round(v));
      a.mover.style.setProperty("--lx", (d.x - a.x + (a.side === "h" ? -60 - ((d.size || 50) - 50) / 2 : 60)) + "px"); a.mover.style.setProperty("--ly", (d.y - a.y) + "px");
      a.mover.classList.add("ngb__lunge"); await sleep(230 * SLOW);
      var before = d.hp; d.hp = Math.max(0, d.hp - v);
      if (d.side === "h") d.astio = d.hp <= 0 ? 0 : Math.min(100, d.astio + ASTIO_K * 100 * (before - d.hp) / d.max); // PV persi -> Astio; se cade si svuota
      d.mover.classList.add("ngb__hit"); pop((crit ? "! " : "") + "-" + v, a.side === "h" ? "" : "take", d.bob); renderAll();
      await sleep(420 * SLOW); d.mover.classList.remove("ngb__hit"); a.mover.classList.remove("ngb__lunge"); await sleep(250 * SLOW);
      return { v: v, crit: crit };
    }
    async function act(kind, lim) {
      if (!waiting) return;
      var w = waiting, h = w.hero, run = runId; waiting = null; cmds(false);
      var t = await pick(); if (run !== runId) return;
      var mv = kind === "limit" || kind === "skill" ? lim : null; // mossa scelta nelle finestrelle (Astio o Abilita'/Magie)
      if (kind === "limit") { h.astio = 0; renderAll(); } // usare una mossa Astio svuota tutta la barra
      var x = await strike(h, t, mv ? mv.pot : 1); if (run !== runId) return;
      await sleep(600 * SLOW); if (run !== runId) return;
      if (!alive(t)) {
        t.mover.classList.add("ngb__dead"); t.el.classList.add("is-dead"); await sleep(900 * SLOW); if (run !== runId) return;
        if (!mons.some(alive)) { await victory(run); w.resolve("end"); return; }
      }
      w.resolve("ok");
    }
    async function monTurn(m, run) {
      var al = heroes.filter(alive), t = al[rand(0, al.length - 1)];
      var x = await strike(m, t, 1); if (run !== runId) return "end";
      await sleep(700 * SLOW); if (run !== runId) return "end";
      if (!alive(t)) { await sleep(900 * SLOW); if (run !== runId) return "end"; }
      if (!heroes.some(alive)) { await defeat(run); return "end"; }
    }
    function showResult(title, text, text2, btn, fn) {
      setK($("res-title"), title); setK($("res-text"), text); setK($("res-text2"), text2); setK($("res-btn"), btn); // sono chiavi di js/i18n.js
      $("res-btn").onclick = function () { $("res-btn").onclick = null; fn(); };
      $("result").classList.add("is-open"); $("res-btn").focus({ preventScroll: true });
    }
    async function victory(run) {
      turnOrder = []; renderTurns();
      await sleep(300 * SLOW); if (run !== runId) return;
      await talk("out" + curFight); if (run !== runId) return; // eventuale dialogo a scontro vinto
      showResult("nb.victory", FIGHTS[curFight - 1].win, "nb.rewards", "nb.continue", function () { if (onEnd) onEnd(); }); // la finestrella compare con un fade in di 0,5 s; "Continua" fa sparire insieme finestrella e riquadro
    }
    // Game over: cosa succede lo decide la partita (vedi setDefeat): se c'e' un salvataggio si torna all'ultimo falo', altrimenti si ricomincia da capo
    var defeatInfo = null;
    async function defeat(run) {
      turnOrder = []; renderTurns();
      await sleep(400 * SLOW); if (run !== runId) return;
      var d = defeatInfo ? defeatInfo() : { text: "", btn: "nb.retry", go: function () { reset(curFight, true); run(runId); } };
      showResult("nb.gameover", d.text, "", d.btn, d.go);
    }

    // apre lo scontro n (1 = B, 2 = C, 3 = D)
    function open(n) {
      active = true; onEnd = function () { active = false; runId++; endBattle(n); };
      reset(n, false); fit();
      root.hidden = false; void root.offsetWidth; root.classList.add("is-in"); openedAt = performance.now();
      return sleep(1000 * SLOW).then(function () { run(runId); }); // il riquadro compare in 0,5 s, il primo turno parte 0,5 s dopo
    }
    // prova dei dialoghi (modalita' creatore): il riquadro si apre (0,5 s) e si richiude subito, lo scontro conta come vinto e non parte
    function skip(n) {
      active = true; reset(n, false); fit();
      root.hidden = false; void root.offsetWidth; root.classList.add("is-in");
      return sleep(500 * SLOW).then(function () { active = false; runId++; endBattle(n); });
    }
    function close() {
      root.classList.remove("is-in");
      return sleep(500 * SLOW).then(function () { root.hidden = true; });
    }
    // cambio lingua durante lo scontro: i nomi dei mostri (sotto i pallini e nella barra dei turni) si riscrivono
    document.addEventListener("tfs:lang", function () {
      heroes.concat(mons).forEach(function (u) { var n = u.el && u.el.querySelector(".ngb__hname"); if (n) n.textContent = dname(u); });
      if (active) renderTurns();
    });
    return {
      open: open, close: close, skip: skip,
      setDefeat: function (fn) { defeatInfo = fn; },
      hp: function () { return PARTY.map(function (h) { return h.hp; }); },
      astio: function () { return PARTY.map(function (h) { return h.astio; }); },
      restore: function (arr, as) { PARTY.forEach(function (h, i) { h.hp = arr && arr[i] > 0 ? arr[i] : h.max; h.astio = as && as[i] > 0 && h.hp > 0 ? as[i] : 0; }); },
      resetParty: function () { PARTY.forEach(function (h) { h.hp = h.max; h.astio = 0; }); }
    };
  })();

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
})();
