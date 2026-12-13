/* Configurazione condivisa del sito (i testi tradotti stanno in js/i18n.js).
   Tenuta in un file JS (non JSON) così funziona anche aprendo index.html da file locale. */

window.TFS_CONFIG = {
  // Transizione home -> menu
  transition: {
    fadeMs: 1000, // durata di dissolvenza (uscita del titolo e comparsa del menu)
    gapMs: 1000   // pausa a schermo vuoto tra la fine del fade-out e l'arrivo del menu
  },

  // Pagine raggiungibili dai pulsanti del menu (chiave = data-page del pulsante).
  // null = pagina non ancora costruita, il click per ora non fa nulla.
  pages: {
    videogioco: "ni-arh/",
    racconti: null,
    chiamato: "il-chiamato/",
    teorie: null,
    storie: null,
    custode: "il-custode-del-vuoto/",
    ultimopiano: "l-ultimo-piano/",
    diari: null
  },

  // Link esterni (si aprono in una nuova scheda). null = non ancora impostato, il click non fa nulla.
  links: {
    discord: null,
    twitch: null,
    steam: null,
    timeline: null,
    coffee: "https://ko-fi.com/the_forgotten_shelf"
  },

  // Lettore musicale. I brani stanno su Cloudflare R2: per aggiungerne uno basta una riga qui sotto
  // (src = indirizzo pubblico del file, title = nome del brano, game = gioco o album, facoltativo).
  // Vuota = il lettore si vede ma i pulsanti restano spenti.
  music: {
    tracks: [
      // { src: "https://pub-XXXX.r2.dev/nome-del-file.mp3", title: "Titolo del brano", game: "Gioco o album" }
    ]
  },

  // Lucine attorno al titolo
  sparkles: {
    maxParticles: 70,
    // Colori in RGB, usati con alpha variabile
    colors: ["255, 240, 190", "255, 214, 130", "255, 255, 255"]
  }
};
