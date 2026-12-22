/* Lingue del sito (elenco e gruppi) e caricamento dei testi, un file per lingua in js/i18n/.
   Per aggiungere una lingua: una voce in `languages` qui sotto e un file js/i18n/<codice>.js con le stesse chiavi.
   Nell'HTML ogni testo traducibile ha data-i18n="chiave" (aria-label: data-i18n-label="chiave"). */

window.TFS_I18N = {
  defaultLang: "en-US",

  // Ordine = ordine nella tendina: dall'italiano in poi, per distanza in linea d'aria da Roma
  // (capitale del paese della lingua). L'inglese americano sta raggruppato subito sopra il britannico.
  // Il default non dipende dall'ordine: è `defaultLang`. `name` è il nome completo (tooltip), `flag` il file della bandiera.
  // Nella tendina si mostra bandiera + codice (EN-US, IT, ...).
  // `fallback` (facoltativo): le chiavi mancanti si prendono da quella lingua, così una variante
  // (es. inglese britannico) elenca solo ciò che cambia rispetto alla lingua madre.
  languages: [
    { code: "it", name: "Italiano", flag: "assets/flags/it.svg" },
    { code: "fr", name: "Français", flag: "assets/flags/fr.svg" },
    { code: "de", name: "Deutsch", flag: "assets/flags/de.svg" },
    { code: "pl", name: "Polski", flag: "assets/flags/pl.svg" },
    { code: "es", name: "Español (España)", flag: "assets/flags/es.svg", tag: "ESP" },
    { code: "es-419", name: "Español (Latinoamérica)", flag: "assets/flags/mx.svg", tag: "LAT", fallback: "es" },
    { code: "en-US", name: "English (United States)", flag: "assets/flags/us.svg", tag: "USA" },
    { code: "en-GB", name: "English (United Kingdom)", flag: "assets/flags/gb.svg", tag: "GBR", fallback: "en-US" },
    { code: "tr", name: "Türkçe", flag: "assets/flags/tr.svg" },
    { code: "pt", name: "Português", flag: "assets/flags/pt.svg" },
    { code: "ru", name: "Русский", flag: "assets/flags/ru.svg" },
    { code: "zh-CN", name: "简体中文", flag: "assets/flags/cn.svg", tag: "CHN" },
    { code: "zh-TW", name: "繁體中文", flag: "assets/flags/tw.svg", tag: "TWN" },
    { code: "ko", name: "한국어", flag: "assets/flags/kr.svg" },
    { code: "ja", name: "日本語", flag: "assets/flags/jp.svg" }
  ],

  // Gruppi mostrati nella tendina: una voce per lingua, con codice a 3 lettere. Un gruppo con più varianti
  // (inglese, spagnolo, cinese) mostra nell'elenco tutte le sue bandiere, e le varianti si scelgono con i pallini
  // (bandiera + nome breve, `tag`) a sinistra della tendina. La prima variante di ogni gruppo è quella di partenza.
  // Ordine = ordine nella tendina: dall'italiano in poi, per distanza da Roma.
  groups: [
    { id: "it", code: "ITA", variants: ["it"] },
    { id: "fr", code: "FRA", variants: ["fr"] },
    { id: "de", code: "DEU", variants: ["de"] },
    { id: "pl", code: "POL", variants: ["pl"] },
    { id: "es", code: "ESP", variants: ["es", "es-419"] },
    { id: "en", code: "ENG", variants: ["en-US", "en-GB"] },
    { id: "tr", code: "TUR", variants: ["tr"] },
    { id: "pt", code: "POR", variants: ["pt"] },
    { id: "ru", code: "RUS", variants: ["ru"] },
    { id: "zh", code: "CHN", variants: ["zh-CN", "zh-TW"] },
    { id: "ko", code: "KOR", variants: ["ko"] },
    { id: "ja", code: "JPN", variants: ["ja"] }
  ],

  strings: {} // li riempiono i file in js/i18n/
};

// Le pagine dentro una cartella impostano window.TFS_BASE = "../": le bandiere si cercano da lì
(function () {
  var base = window.TFS_BASE || "";
  window.TFS_I18N.languages.forEach(function (l) { l.flag = base + l.flag; });
})();

// Carica i testi di tutte le lingue subito dopo questo file e prima degli script successivi (che li usano appena partono).
// La versione (?v=...) è quella scritta nell'HTML per i18n.js: cambiando quella si aggiornano anche le lingue.
(function () {
  var src = document.currentScript.getAttribute("src");
  document.write(window.TFS_I18N.languages.map(function (l) {
    return '<script src="' + src.replace("i18n.js", "i18n/" + l.code + ".js") + '"><\/script>';
  }).join(""));
})();
