/* Lingue e traduzioni del sito.
   Per aggiungere una lingua: una voce in `languages` e un blocco in `strings` con le stesse chiavi.
   Nell'HTML ogni testo traducibile ha data-i18n="chiave" (aria-label: data-i18n-label="chiave"). */

window.TFS_I18N = {
  defaultLang: "en",

  // Ordine = ordine nella tendina. `name` è il nome completo (tooltip), `flag` il file della bandiera.
  // Nella tendina si mostra bandiera + codice (EN, IT, ...).
  languages: [
    { code: "en", name: "English", flag: "assets/flags/gb.svg" },
    { code: "it", name: "Italiano", flag: "assets/flags/it.svg" }
  ],

  strings: {
    en: {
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
