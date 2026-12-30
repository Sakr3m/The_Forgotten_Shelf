/* Configurazione condivisa del sito (i testi tradotti stanno in js/i18n/).
   Tenuta in un file JS (non JSON) così funziona anche aprendo index.html da file locale. */

window.TFS_CONFIG = {
  // Transizione home -> menu
  transition: {
    fadeMs: 1000, // durata di dissolvenza (uscita del titolo e comparsa del menu)
    gapMs: 0      // pausa a schermo vuoto tra la fine del fade-out e l'arrivo del menu (per ora nessuna; prima era 1000)
  },

  // Esperienza dell'intro (js/intro-mode.js). ready: false finché non è costruita; skipMs: dopo quanto compare "Salta"
  intro: {
    ready: false,
    skipMs: 60000
  },

  // Pagine raggiungibili dai pulsanti del menu (chiave = data-page del pulsante).
  // null = pagina non ancora costruita, il click per ora non fa nulla. Ogni pagina ha la sua cartella (nome tutto minuscolo, niente spazi né accenti) con index.html, style.css, script.js e i .json.
  pages: {
    racconti: "racconti-brevi/",
    videogioco: "ni-arh/",
    libri: "libri/",
    agenda: "agenda/",
    generatoremappe: "generatore-di-mappe/",
    schemi: "schemi/",
    teorie: "teorie-videoludiche/",
    storienascoste: "storie-nascoste/",
    mathemory: "mathemory/",
    impaginatoremanga: "impaginatore-manga/",
    ruotalive: "ruota-della-live/",
    turista: "turista-per-caso/",
    editorimmagini: "editor-immagini/"
  },

  // File pesanti (immagini, musica...): stanno su Cloudflare R2, in un bucket unico per tutto il sito.
  // base = indirizzo pubblico del bucket (con la barra finale). I percorsi dei file si scrivono come stanno
  // nel bucket, cartelle, maiuscole e spazi compresi, e li compone TFS_MEDIA() qui sotto.
  media: {
    base: "https://pub-aa19d398c5bf478da6fc87b5e4f65f2e.r2.dev/"
  },

  // Link esterni (si aprono in una nuova scheda). null = non ancora impostato, il click non fa nulla.
  links: {
    discord: null,
    youtube: null,
    twitch: null,
    coffee: "https://ko-fi.com/the_forgotten_shelf"
  },

  // Finestra Timeline (js/timeline.js): false = pulsante spento e barrato. Contenuti in timeline/saghe.json.
  timeline: {
    enabled: false
  },

  // Finestra Steam (js/steam.js): false = pulsante spento e barrato. Perle nascoste in steam/perle.json,
  // saldi dal Worker Cloudflare: i più venduti tra i giochi scontati.
  steam: {
    enabled: true,
    endpoint: "https://the-forgotten-shelf.sl-eternal-lux.workers.dev/steam-top"
  },

  // Mi piace (Worker Cloudflare): un ID per opera, uguale in tutte le lingue. Gli ID accettati stanno nel Worker (LIKE_IDS)
  likes: {
    endpoint: "https://the-forgotten-shelf.sl-eternal-lux.workers.dev/like",
    totals: "https://the-forgotten-shelf.sl-eternal-lux.workers.dev/likes"
  },

  // Report, bug e proposte dalla home (js/report.js): il Worker inoltra tutto su Discord
  report: {
    endpoint: "https://the-forgotten-shelf.sl-eternal-lux.workers.dev/report-bug"
  },

  // Lettore musicale. I brani stanno su Cloudflare R2: per aggiungerne uno basta una riga qui sotto
  // (src = percorso del file nel bucket, es. "musica/brano.mp3", oppure indirizzo completo; title = nome del brano;
  // game = gioco o album, facoltativo).
  // Vuota = il lettore si vede ma i pulsanti restano spenti.
  music: {
    tracks: [
      // { src: "https://pub-XXXX.r2.dev/nome-del-file.mp3", title: "Titolo del brano", game: "Gioco o album" }
    ],
    // Playlist delle pagine con le musiche proprie (i videogiochi): stessa forma di "tracks". Quella pagina usa solo queste
    // (anche se vuote, mai i brani del sito) e ha il suo pallino "continua cambiando pagina", spento all'inizio.
    playlists: {
      "ni-arh": []
    }
  },

  // Lucine attorno al titolo
  sparkles: {
    maxParticles: 70,
    // Colori in RGB, usati con alpha variabile
    colors: ["255, 240, 190", "255, 214, 130", "255, 255, 255"]
  }
};

// Indirizzo completo di un file del bucket: TFS_MEDIA("Ni'arh/Ni'Arh Logo.jpeg"). Ogni parte del percorso viene
// codificata (spazi, apostrofi, accenti). Un indirizzo già completo (http...) resta com'è.
window.TFS_MEDIA = function (path) {
  if (/^https?:\/\//i.test(path)) return path;
  return window.TFS_CONFIG.media.base + String(path).split("/").map(encodeURIComponent).join("/");
};
