/* Lingue e traduzioni del sito.
   Per aggiungere una lingua: una voce in `languages` e un blocco in `strings` con le stesse chiavi.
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
      "menu.theories": "Gaming Theories",
      "menu.lastFloor": "The Last Floor",
      "menu.gameDiaries": "Game Diaries",
      "menu.hiddenStories": "Hidden Stories",
      "menu.keeper": "The Keeper of the Void",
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
      "menu.theories": "Teorie Videoludiche",
      "menu.lastFloor": "L'Ultimo Piano",
      "menu.gameDiaries": "Diari Di Gioco",
      "menu.hiddenStories": "Storie Nascoste",
      "menu.keeper": "Il Custode del Vuoto",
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
      "menu.theories": "Teorías de videojuegos",
      "menu.lastFloor": "El Último Piso",
      "menu.gameDiaries": "Diarios de juego",
      "menu.hiddenStories": "Historias ocultas",
      "menu.keeper": "El Guardián del Vacío",
      "error.title": "Dispositivo no compatible",
      "error.text": "Por ahora, The Forgotten Shelf solo está disponible en ordenador. Vuelve a abrir el sitio desde un ordenador."
    },
    // Spagnolo latinoamericano: solo le differenze rispetto allo spagnolo di Spagna
    "es-419": {
      "menu.shortStories": "Cuentos cortos",
      "error.text": "Por ahora, The Forgotten Shelf solo está disponible en computadora. Vuelve a abrir el sitio desde una computadora."
    },
    // Portoghese (Portogallo)
    tr: {
      "lang.label": "Dil",
      "coffee.label": "Coffee",
      "footer.wip": "Çalışmalar sürüyor",
      "home.hint": "Girmek için tıkla",
      "menu.label": "Ana menü",
      "menu.videogame": "Video oyunu",
      "menu.shortStories": "Kısa öyküler",
      "menu.chiamato": "Çağrılan",
      "menu.theories": "Oyun Teorileri",
      "menu.lastFloor": "Son Kat",
      "menu.gameDiaries": "Oyun Günlükleri",
      "menu.hiddenStories": "Gizli Hikâyeler",
      "menu.keeper": "Boşluğun Bekçisi",
      "error.title": "Desteklenmeyen cihaz",
      "error.text": "The Forgotten Shelf şu anda yalnızca masaüstü bilgisayarlarda kullanılabilir. Lütfen siteyi bir bilgisayardan yeniden aç."
    },
    pt: {
      "lang.label": "Idioma",
      "coffee.label": "Coffee",
      "footer.wip": "Em construção",
      "home.hint": "Clica para entrar",
      "menu.label": "Menu principal",
      "menu.videogame": "Videojogo",
      "menu.shortStories": "Contos curtos",
      "menu.chiamato": "O Chamado",
      "menu.theories": "Teorias de videojogos",
      "menu.lastFloor": "O Último Andar",
      "menu.gameDiaries": "Diários de jogo",
      "menu.hiddenStories": "Histórias ocultas",
      "menu.keeper": "O Guardião do Vazio",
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
      "menu.theories": "Théories vidéoludiques",
      "menu.lastFloor": "Le Dernier Étage",
      "menu.gameDiaries": "Journaux de jeu",
      "menu.hiddenStories": "Histoires cachées",
      "menu.keeper": "Le Gardien du Vide",
      "error.title": "Appareil non pris en charge",
      "error.text": "Pour le moment, The Forgotten Shelf n'est accessible que depuis un ordinateur. Rouvrez le site depuis un ordinateur."
    },
    // Tedesco
    de: {
      "lang.label": "Sprache",
      "coffee.label": "Coffee",
      "footer.wip": "In Arbeit",
      "home.hint": "Zum Eintreten klicken",
      "menu.label": "Hauptmenü",
      "menu.videogame": "Videospiel",
      "menu.shortStories": "Kurzgeschichten",
      "menu.chiamato": "Der Gerufene",
      "menu.theories": "Videospiel-Theorien",
      "menu.lastFloor": "Das Letzte Stockwerk",
      "menu.gameDiaries": "Spieltagebücher",
      "menu.hiddenStories": "Verborgene Geschichten",
      "menu.keeper": "Der Hüter der Leere",
      "error.title": "Gerät nicht unterstützt",
      "error.text": "The Forgotten Shelf ist derzeit nur am Computer verfügbar. Bitte die Seite noch einmal an einem Computer öffnen."
    },
    // Russo
    ru: {
      "lang.label": "Язык",
      "coffee.label": "Coffee",
      "footer.wip": "В разработке",
      "home.hint": "Нажмите, чтобы войти",
      "menu.label": "Главное меню",
      "menu.videogame": "Видеоигра",
      "menu.shortStories": "Рассказы",
      "menu.chiamato": "Призванный",
      "menu.theories": "Теории об играх",
      "menu.lastFloor": "Последний этаж",
      "menu.gameDiaries": "Игровые дневники",
      "menu.hiddenStories": "Скрытые истории",
      "menu.keeper": "Хранитель Пустоты",
      "error.title": "Устройство не поддерживается",
      "error.text": "В данный момент The Forgotten Shelf доступен только на компьютере. Откройте сайт ещё раз на компьютере."
    },
    // Giapponese
    ja: {
      "lang.label": "言語",
      "coffee.label": "Coffee",
      "footer.wip": "制作中",
      "home.hint": "クリックして入る",
      "menu.label": "メインメニュー",
      "menu.videogame": "ゲーム",
      "menu.shortStories": "短編小説",
      "menu.chiamato": "呼ばれし者",
      "menu.theories": "ゲーム考察",
      "menu.lastFloor": "最後のフロア",
      "menu.gameDiaries": "ゲーム日記",
      "menu.hiddenStories": "隠された物語",
      "menu.keeper": "虚無の番人",
      "error.title": "非対応のデバイス",
      "error.text": "現在、The Forgotten Shelf はパソコンでのみご利用いただけます。パソコンからもう一度開いてください。"
    },
    // Cinese semplificato
    "zh-CN": {
      "lang.label": "语言",
      "coffee.label": "Coffee",
      "footer.wip": "开发中",
      "home.hint": "点击进入",
      "menu.label": "主菜单",
      "menu.videogame": "电子游戏",
      "menu.shortStories": "短篇小说",
      "menu.chiamato": "被召唤者",
      "menu.theories": "游戏理论",
      "menu.lastFloor": "最后一层",
      "menu.gameDiaries": "游戏日记",
      "menu.hiddenStories": "隐藏的故事",
      "menu.keeper": "虚空守护者",
      "error.title": "不支持的设备",
      "error.text": "目前 The Forgotten Shelf 仅支持电脑访问。请在电脑上重新打开本网站。"
    },
    // Cinese tradizionale
    "zh-TW": {
      "lang.label": "語言",
      "coffee.label": "Coffee",
      "footer.wip": "製作中",
      "home.hint": "點擊進入",
      "menu.label": "主選單",
      "menu.videogame": "電子遊戲",
      "menu.shortStories": "短篇小說",
      "menu.chiamato": "被召喚者",
      "menu.theories": "遊戲理論",
      "menu.lastFloor": "最後一層",
      "menu.gameDiaries": "遊戲日記",
      "menu.hiddenStories": "隱藏的故事",
      "menu.keeper": "虛空守護者",
      "error.title": "不支援的裝置",
      "error.text": "目前 The Forgotten Shelf 僅支援電腦瀏覽。請在電腦上重新開啟本網站。"
    },
    // Coreano
    ko: {
      "lang.label": "언어",
      "coffee.label": "Coffee",
      "footer.wip": "제작 중",
      "home.hint": "클릭하여 입장",
      "menu.label": "메인 메뉴",
      "menu.videogame": "비디오 게임",
      "menu.shortStories": "단편 소설",
      "menu.chiamato": "부름받은 자",
      "menu.theories": "게임 고찰",
      "menu.lastFloor": "마지막 층",
      "menu.gameDiaries": "게임 일기",
      "menu.hiddenStories": "숨겨진 이야기",
      "menu.keeper": "공허의 수호자",
      "error.title": "지원되지 않는 기기",
      "error.text": "현재 The Forgotten Shelf는 컴퓨터에서만 이용할 수 있습니다. 컴퓨터에서 사이트를 다시 열어 주세요."
    },
    // Polacco
    pl: {
      "lang.label": "Język",
      "coffee.label": "Coffee",
      "footer.wip": "Prace w toku",
      "home.hint": "Kliknij, aby wejść",
      "menu.label": "Menu główne",
      "menu.videogame": "Gra wideo",
      "menu.shortStories": "Opowiadania",
      "menu.chiamato": "Powołany",
      "menu.theories": "Teorie growe",
      "menu.lastFloor": "Ostatnie piętro",
      "menu.gameDiaries": "Dzienniki z gry",
      "menu.hiddenStories": "Ukryte historie",
      "menu.keeper": "Strażnik Pustki",
      "error.title": "Nieobsługiwane urządzenie",
      "error.text": "Obecnie The Forgotten Shelf jest dostępny tylko na komputerze. Otwórz stronę ponownie na komputerze."
    }
  }
};

// Le pagine dentro una cartella impostano window.TFS_BASE = "../": le bandiere si cercano da lì
(function () {
  var base = window.TFS_BASE || "";
  window.TFS_I18N.languages.forEach(function (l) { l.flag = base + l.flag; });
})();
