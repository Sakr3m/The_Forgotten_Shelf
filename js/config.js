/* Configurazione condivisa del sito.
   Tenuta in un file JS (non JSON) così funziona anche aprendo index.html da file locale. */

window.TFS_CONFIG = {
  // Pagina a cui porta il click sulla home (l'interfaccia con i pulsanti).
  // null = ancora non costruita, il click per ora non fa nulla.
  menuPage: null,

  // Testi della home
  home: {
    hint: "Clicca per entrare"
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
