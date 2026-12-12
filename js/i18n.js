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
    { code: "it", name: "Italiano", flag: "assets/flags/it.svg" }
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
    }
  }
};
