/* Lingue e traduzioni del sito.
   Per aggiungere una lingua: una voce in `languages` e un blocco in `strings` con le stesse chiavi.
   Nell'HTML ogni testo traducibile ha data-i18n="chiave" (aria-label: data-i18n-label="chiave"). */

window.TFS_I18N = {
  defaultLang: "en-US",

  // Ordine = ordine nella tendina. `name` è il nome completo (tooltip), `flag` il file della bandiera.
  // Nella tendina si mostra bandiera + codice (EN-US, IT, ...).
  // `fallback` (facoltativo): le chiavi mancanti si prendono da quella lingua, così una variante
  // (es. inglese britannico) elenca solo ciò che cambia rispetto alla lingua madre.
  languages: [
    { code: "en-US", name: "English (United States)", flag: "assets/flags/us.svg" },
    { code: "en-GB", name: "English (United Kingdom)", flag: "assets/flags/gb.svg", fallback: "en-US" },
    { code: "it", name: "Italiano", flag: "assets/flags/it.svg" },
    { code: "es", name: "Español", flag: "assets/flags/es.svg" },
    { code: "pt", name: "Português", flag: "assets/flags/pt.svg" },
    { code: "fr", name: "Français", flag: "assets/flags/fr.svg" }
  ],

  strings: {
    "en-US": {
      "lang.label": "Language",
      "coffee.label": "Coffee",
      "footer.wip": "Work in progress",
      "home.hint": "Click to enter",
      "menu.label": "Main menu",
      "menu.videogame": "Videogame",
      "menu.shortStories": "Short stories",
      "menu.chiamato": "The Called",
      "error.title": "Unsupported device",
      "error.text": "The Forgotten Shelf is currently only available on desktop computers. Please reopen the site from a computer."
    },
    // Per ora identico all'americano: qui vanno solo le differenze
    "en-GB": {},
    it: {
      "lang.label": "Lingua",
      "coffee.label": "Coffee",
      "footer.wip": "Lavori in corso",
      "home.hint": "Clicca per entrare",
      "menu.label": "Menu principale",
      "menu.videogame": "Videogioco",
      "menu.shortStories": "Racconti brevi",
      "menu.chiamato": "Il Chiamato",
      "error.title": "Dispositivo non supportato",
      "error.text": "Al momento The Forgotten Shelf è accessibile solo da computer. Riapri il sito da desktop."
    },
    // Spagnolo (Spagna)
    es: {
      "lang.label": "Idioma",
      "coffee.label": "Coffee",
      "footer.wip": "En construcción",
      "home.hint": "Haz clic para entrar",
      "menu.label": "Menú principal",
      "menu.videogame": "Videojuego",
      "menu.shortStories": "Relatos cortos",
      "menu.chiamato": "El Llamado",
      "error.title": "Dispositivo no compatible",
      "error.text": "Por ahora, The Forgotten Shelf solo está disponible en ordenador. Vuelve a abrir el sitio desde un ordenador."
    },
    // Portoghese (Portogallo)
    pt: {
      "lang.label": "Idioma",
      "coffee.label": "Coffee",
      "footer.wip": "Em construção",
      "home.hint": "Clica para entrar",
      "menu.label": "Menu principal",
      "menu.videogame": "Videojogo",
      "menu.shortStories": "Contos curtos",
      "menu.chiamato": "O Chamado",
      "error.title": "Dispositivo não suportado",
      "error.text": "De momento, The Forgotten Shelf só está disponível em computador. Volta a abrir o site a partir de um computador."
    },
    // Francese
    fr: {
      "lang.label": "Langue",
      "coffee.label": "Coffee",
      "footer.wip": "Travaux en cours",
      "home.hint": "Cliquez pour entrer",
      "menu.label": "Menu principal",
      "menu.videogame": "Jeu vidéo",
      "menu.shortStories": "Nouvelles",
      "menu.chiamato": "L'Appelé",
      "error.title": "Appareil non pris en charge",
      "error.text": "Pour le moment, The Forgotten Shelf n'est accessible que depuis un ordinateur. Rouvrez le site depuis un ordinateur."
    }
  }
};
