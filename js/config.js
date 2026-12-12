/* Configurazione condivisa del sito.
   Tenuta in un file JS (non JSON) così funziona anche aprendo index.html da file locale. */

window.TFS_CONFIG = {
  // Testi della home
  home: {
    hint: "Click to enter"
  },

  // Transizione home -> menu
  transition: {
    fadeMs: 1000, // durata di dissolvenza (uscita del titolo e comparsa del menu)
    gapMs: 1000   // pausa a schermo vuoto tra la fine del fade-out e l'arrivo del menu
  },

  // Pagine raggiungibili dai pulsanti del menu (chiave = data-page del pulsante).
  // null = pagina non ancora costruita, il click per ora non fa nulla.
  pages: {
    videogioco: null
  },

  // Messaggio per chi accede da dispositivo mobile
  deviceError: {
    title: "Dispositivo non supportato",
    text: "Al momento The Forgotten Shelf è accessibile solo da computer. Riapri il sito da desktop."
  },

  // Lucine attorno al titolo
  sparkles: {
    maxParticles: 70,
    // Colori in RGB, usati con alpha variabile
    colors: ["255, 240, 190", "255, 214, 130", "255, 255, 255"]
  }
};
