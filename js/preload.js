/* Caricamento della pagina d'ingresso (tutte le pagine). L'intro compare subito; al posto di "Clicca per entrare" una
   barretta mostra quanto manca al download di ciò che serve (caratteri, script, immagini, dati, musica) e solo alla fine
   compare la scritta. Finché la barretta carica, clic e Invio non fanno entrare. Se è già tutto pronto (file in memoria)
   la barretta non si fa notare. Va caricato subito prima di js/fonts.js.

   Cosa si conta da sé: i caratteri (js/fonts.js), le immagini e gli stili della pagina, i file che gli script chiedono
   con fetch all'avvio. Il resto va in EXTRA (percorsi dalla radice del sito) o si segnala con window.TFS_LOAD.hold(). */

(function () {
  // il link diretto a un racconto o a un capitolo apre subito il testo: non c'è un'intro su cui mostrare la barretta
  if (window.TFS_WORK) return;

  var root = document.documentElement;
  var base = window.TFS_BASE || "";
  var MAX_ITEM_MS = 15000; // un file che non risponde non blocca la pagina per sempre
  var total = 0, done = 0, finished = false, started = performance.now();

  // File principali che la pagina non chiede da sola all'avvio (chiave = classe del <main>)
  var R2 = "https://pub-aa19d398c5bf478da6fc87b5e4f65f2e.r2.dev/";
  var EXTRA = {
    bk: [
      R2 + "Libri/Il%20Custode%20del%20Vuoto/Cover.jpg?v=20261229b", "libri/grana-titolo.jpg", "libri/retro-custode.svg?v=20261231acquerello2",
      "libri/testi/custode-del-vuoto-2.json", "libri/testi/custode-del-vuoto-3.json"
    ],
    rb: ["cinere", "diario-di-un-nuovo-assunto", "il-posto-preferito", "il-testimone", "l-ora-sbagliata", "l-ora-sbagliata-v2",
      "lo-specchio-cieco", "parole-senza-fiato"].map(function (s) { return "racconti-brevi/testi/" + s + ".json"; })
  };

  root.classList.add("is-loading");

  var bar = document.createElement("div");
  bar.className = "load";
  bar.setAttribute("role", "progressbar");
  bar.setAttribute("data-i18n-label", "load.label");
  bar.innerHTML = '<span class="load__fill"></span>';
  document.body.appendChild(bar);
  var fill = bar.firstChild;
  var shown = 0;

  // La barretta sta dove starà la scritta: la segue (finestra ridimensionata, logo che arriva, cambio lingua)
  function place() {
    if (!bar.parentNode) return;
    var hint = document.querySelector(".ng__hint, .home__hint");
    var r = hint && hint.getBoundingClientRect();
    bar.style.visibility = r && r.height ? "" : "hidden";
    if (r && r.height) bar.style.top = r.top + r.height / 2 + "px";
    window.requestAnimationFrame(place);
  }
  place();

  function paint() {
    if (total) shown = Math.max(shown, done / total); // non torna mai indietro, anche se si aggiungono file
    fill.style.transform = "scaleX(" + shown + ")";
  }

  // Segnala una cosa da aspettare; la funzione restituita va chiamata quando è arrivata (o non arriverà)
  function hold() {
    var open = true;
    total++;
    var timer = window.setTimeout(release, MAX_ITEM_MS);
    function release() {
      if (!open) return;
      open = false;
      window.clearTimeout(timer);
      done++;
      paint();
      check();
    }
    return release;
  }
  function add(promise) {
    var release = hold();
    promise.then(release, release);
  }
  window.TFS_LOAD = { hold: hold, add: add };

  // ---------- File chiesti dagli script all'avvio ----------
  var nativeFetch = window.fetch;
  if (nativeFetch) {
    window.fetch = function (input, init) {
      var request = nativeFetch.apply(window, arguments);
      var url = new URL(typeof input === "string" ? input : input.url, window.location.href);
      var method = (init && init.method) || "GET";
      // solo i file del sito: i servizi esterni (mi piace, Steam) non devono far aspettare
      if (!finished && method === "GET" && url.origin === window.location.origin && !(init && init.cache === "no-store")) {
        add(request.then(function (r) { return r.clone().arrayBuffer(); }));
      }
      return request;
    };
  }

  function image(src) {
    add(new Promise(function (resolve) {
      var img = new Image();
      img.onload = img.onerror = resolve;
      img.src = src;
    }));
  }

  // Il primo brano della pagina, quando ci sarà musica
  function music(main) {
    var cfg = window.TFS_CONFIG && window.TFS_CONFIG.music;
    if (!cfg) return;
    var list = main.classList.contains("ng") ? cfg.playlists["ni-arh"] : cfg.tracks;
    if (!list || !list.length) return;
    add(new Promise(function (resolve) {
      var audio = new Audio();
      audio.preload = "auto";
      audio.oncanplaythrough = audio.onerror = resolve;
      // iPhone e iPad non scaricano la musica prima di un tocco: si smette di aspettarla quando il browser si ferma
      if (navigator.maxTouchPoints > 0 && window.matchMedia("(pointer: coarse)").matches) {
        audio.onsuspend = resolve;
        window.setTimeout(resolve, 5000);
      }
      audio.src = window.TFS_MEDIA(list[0].src);
    }));
  }

  // ---------- Il resto, quando tutti gli script sono partiti ----------
  var collected = false;
  var pageReady = hold(); // immagini e stili dell'HTML
  if (document.readyState === "complete") pageReady();
  else window.addEventListener("load", pageReady);

  document.addEventListener("DOMContentLoaded", function () {
    var main = document.querySelector("main");
    if (main && !(window.TFS_DEVICE && window.TFS_DEVICE.isMobile && !window.TFS_DEVICE.isPhone)) {
      Object.keys(EXTRA).forEach(function (key) {
        if (!main.classList.contains(key)) return;
        EXTRA[key].forEach(function (path) {
          if (/\.json$/.test(path)) window.fetch(base + path, { cache: "no-cache" }).catch(function () {});
          else image(/^https?:/.test(path) ? path : base + path);
        });
      });
      music(main);
    }
    collected = true;
    check();
  });

  // ---------- Fine ----------
  function fadeMs() {
    var v = parseFloat(getComputedStyle(root).getPropertyValue("--fade-ms"));
    return v >= 0 ? v : 1000;
  }

  var revealedAt = 0; // quando la pagina ha iniziato a comparire (finiti i suoi caratteri)
  new MutationObserver(function (m, observer) {
    if (root.classList.contains("fonts-loading")) return;
    revealedAt = performance.now();
    observer.disconnect();
    check();
  }).observe(root, { attributes: true, attributeFilter: ["class"] });
  if (!root.classList.contains("fonts-loading")) revealedAt = started;

  var ending = false;
  function check() {
    if (ending || !collected || done < total || !revealedAt) return;
    ending = true;
    // prima finisce la dissolvenza della pagina, poi la barretta lascia il posto alla scritta
    var wait = Math.max(300, revealedAt + fadeMs() - performance.now());
    window.setTimeout(function () {
      bar.classList.add("is-done");
      window.setTimeout(function () {
        finished = true;
        bar.remove();
        root.classList.remove("is-loading");
        root.classList.add("is-loaded");
      }, 250);
    }, wait);
  }

  // ---------- Finché carica non si entra ----------
  function block(e) {
    if (finished) return;
    if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
    // lingua, pallini e collegamenti restano usabili
    if (e.target.closest && e.target.closest(".lang, .round-link, .ph-keep, a[href]")) return;
    e.stopImmediatePropagation();
    e.preventDefault();
  }
  window.addEventListener("click", block, true);
  window.addEventListener("keydown", block, true);
})();
