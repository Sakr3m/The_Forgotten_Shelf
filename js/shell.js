/* Parte fissa comune a tutte le pagine: selettore lingua (in alto a destra), pallini (in basso),
   scritta "Work in progress" in basso e messaggio di errore per i dispositivi non supportati.
   Si scrive qui una volta sola: ogni pagina (home e pagine interne) la inserisce da sé.

   - Nella home basta <body> (ha il pallino Avviso); nelle pagine interne <body data-shell="page"> mette al suo posto il pallino Home.
   - <body data-shell="game"> è una pagina con la sua schermata del titolo: pallino Home acceso, ma lettore, pallini e barra compaiono solo dopo il click.
   - Le pagine dentro una cartella impostano prima window.TFS_BASE = "../" (percorso per tornare alla radice del sito). */

(function () {
  var base = window.TFS_BASE || "";
  var shellMode = document.body.getAttribute("data-shell");
  var isPage = shellMode === "page" || shellMode === "game"; // "game" = pagina con schermata del titolo (come la home)

  var lang = [
    '<div class="lang" id="lang">',
    '<div class="lang__variants" id="lang-variants" role="radiogroup" data-i18n-label="lang.label" hidden></div>',
    '<button class="lang__button" id="lang-button" type="button"',
    'aria-haspopup="listbox" aria-expanded="false" aria-controls="lang-list"',
    'data-i18n-label="lang.label">',
    '<span class="lang__flagbox" id="lang-flag"></span>',
    '<span id="lang-current">EN-US</span>',
    '<span class="lang__chevron" aria-hidden="true"></span>',
    '</button>',
    '<ul class="lang__list" id="lang-list" role="listbox" data-i18n-label="lang.label" hidden></ul>',
    '</div>'
  ].join("\n");

  // Pallini Report, Social (Discord, YouTube e Twitch insieme) e Coffee: i link arrivano da js/config.js (links.discord, links.twitch, links.coffee)
  var round = [
    // Report, bug e proposte: in basso a sinistra in tutte le pagine (js/report.js)
    '<button class="round-link round-link--report" id="report-button" type="button" data-i18n-label="report.label">',
    '<svg class="round-link__icon round-link__icon--line" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v12H11l-5 4v-4H4z"/><path d="M12 7v4M12 13.5v.01"/></svg>',
    '</button>',
    // Discord, YouTube e Twitch stanno in un pallino solo ("social"): premendolo si aprono sopra (js/round-links.js)
    '<button class="round-link round-link--social" id="social" type="button" aria-expanded="false" aria-label="Discord, YouTube, Twitch">',
    '<svg class="round-link__icon round-link__icon--line" viewBox="0 0 24 24" aria-hidden="true">',
    '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/>',
    '</svg>',
    '</button>',
    '<a class="round-link round-link--petal round-link--discord" id="discord" href="#" data-link="discord" aria-label="Discord">',
    '<svg class="round-link__icon round-link__icon--solid" viewBox="0 0 24 24" aria-hidden="true">',
    '<path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"/>',
    '</svg>',
    '</a>',
    '<a class="round-link round-link--petal round-link--youtube" id="youtube" href="#" data-link="youtube" aria-label="YouTube">',
    '<svg class="round-link__icon round-link__icon--line" viewBox="0 0 24 24" aria-hidden="true">',
    '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9l5 3-5 3z"/>',
    '</svg>',
    '</a>',
    '<a class="round-link round-link--petal round-link--twitch" id="twitch" href="#" data-link="twitch" aria-label="Twitch">',
    '<svg class="round-link__icon round-link__icon--solid" viewBox="0 0 24 24" aria-hidden="true">',
    '<path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.43l-3 3v-3H6.857V1.714h13.714z"/>',
    '</svg>',
    '</a>',
    '<a class="round-link round-link--coffee" id="coffee" href="#" data-link="coffee" data-i18n-label="coffee.label">',
    '<svg class="round-link__icon round-link__icon--line" viewBox="0 0 24 24" aria-hidden="true">',
    '<g transform="translate(1.5 -1.2)">', // +1.5: il centro è quello della tazza (x 5-16), non quello col manico, che sporge a destra
    '<path class="coffee__steam" d="M7 3.6c-1.1 1 1.1 2 0 3.3"/>',
    '<path class="coffee__steam" d="M10.5 3c-1.1 1 1.1 2 0 3.3"/>',
    '<path class="coffee__steam" d="M14 3.6c-1.1 1 1.1 2 0 3.3"/>',
    '<path d="M5 10h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/>',
    '<path d="M16 11.5h1.4a2.5 2.5 0 0 1 0 5H16"/>',
    '<path d="M4 21.5h13"/>',
    '</g>',
    '</svg>',
    '</a>'
  ].join("\n");

  // In basso a destra: pallino delle scorciatoie da tastiera (per ora spento), pallino Info (una "i"), pallino Steam e pulsante allungato Timeline (Steam e Timeline aprono una finestra: js/steam.js, js/timeline.js)
  // Info non è un link: a seconda della pagina in cui si trova aprirà qualcosa di diverso (si programma pagina per pagina).
  // Finché non c'è nulla da mostrare resta spento e barrato (classe is-disabled; da togliere quando una pagina lo abilita).
  var rightSide = [
    '<a class="round-link round-link--keys is-disabled" id="keys" role="button" aria-disabled="true" data-i18n-label="keys.label">',
    '<svg class="round-link__icon round-link__icon--line" viewBox="0 0 24 24" aria-hidden="true">',
    '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 9.5h.01M10 9.5h.01M14 9.5h.01M18 9.5h.01M6 12.5h.01M18 12.5h.01M8.5 15h7"/>',
    '</svg>',
    '</a>',
    '<a class="round-link round-link--info is-disabled" id="info" role="button" aria-disabled="true" data-i18n-label="info.label">',
    '<svg class="round-link__icon round-link__icon--line" viewBox="0 0 24 24" aria-hidden="true">',
    '<g class="info__letter">',
    '<circle class="info__dot" cx="12" cy="6" r="1.9"/>',
    '<path d="M9 10.4h3v9.6"/>',
    '<path d="M8.5 20h7"/>',
    '</g>',
    '<g class="info__bulb">', // al passaggio del mouse la "i" diventa una lampadina (css/round-links.css)
    '<path d="M3 12h1m8-9v1m8 8h1M5.6 5.6l.7.7m12.1-.7l-.7.7"/>',
    '<path d="M9 16a5 5 0 1 1 6 0a3.5 3.5 0 0 0-1 3a2 2 0 0 1-4 0a3.5 3.5 0 0 0-1-3"/>',
    '<path d="M9.7 17h4.6"/>',
    '</g>',
    '</svg>',
    '</a>',
    '<a class="round-link round-link--steam is-disabled" id="steam" role="button" aria-disabled="true" aria-label="Steam">',
    '<svg class="round-link__icon round-link__icon--solid" viewBox="0 0 24 24" aria-hidden="true">',
    '<path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.031 4.524 4.527s-2.03 4.525-4.524 4.525h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.605 0 11.979 0zM7.54 18.21l-1.473-.61c.262.543.714.999 1.314 1.25 1.297.539 2.793-.076 3.332-1.375.263-.63.264-1.319.005-1.949s-.75-1.121-1.377-1.383c-.624-.26-1.29-.249-1.878-.03l1.523.63c.956.4 1.409 1.5 1.009 2.455-.397.957-1.497 1.41-2.454 1.012H7.54zm11.415-9.303c0-1.662-1.353-3.015-3.015-3.015-1.665 0-3.015 1.353-3.015 3.015 0 1.665 1.35 3.015 3.015 3.015 1.663 0 3.015-1.35 3.015-3.015zm-5.273-.005c0-1.252 1.013-2.266 2.265-2.266 1.249 0 2.266 1.014 2.266 2.266 0 1.251-1.017 2.265-2.266 2.265-1.253 0-2.265-1.014-2.265-2.265z"/>',
    '</svg>',
    '</a>',
    '<a class="round-link round-link--timeline is-disabled" id="timeline" role="button" aria-disabled="true">Timeline</a>'
  ].join("\n");

  // A destra di Ko-fi: nelle pagine interne il pallino Home, che porta alla schermata iniziale (index.html).
  // Nella schermata iniziale, al suo posto, il pallino Avviso: la campanella sfuma di continuo in una fiamma (css/round-links.css).
  // Il click apre la finestra Avviso (js/notice.js).
  // Solo nelle pagine interne, tra Ko-fi e Home: il pallino delle Sezioni, con i cartelli per passare da una all'altra
  // (finestra al centro: js/round-links.js).
  var sections = [
    '<button class="round-link round-link--sections" id="sections" type="button" aria-expanded="false" aria-controls="sections-list" data-i18n-label="sections.label">',
    '<svg class="round-link__icon round-link__icon--line" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h12l3 2.5-3 2.5H5zM19 13H7l-3 2.5L7 18h12zM12 2.5V5M12 10v3M12 18v3.5M8.5 21.5h7"/></svg>',
    '</button>',
    '<nav class="sections" id="sections-list" data-i18n-label="sections.label">',
    '<h2 class="sections__title" data-i18n="sections.label"></h2>',
    [["racconti", "menu.shortStories"], ["libri", "menu.books"], ["generatoremappe", "menu.mapGenerator"], ["agenda", "menu.agenda"], ["schemi", "menu.conceptMaps"], ["impaginatoremanga", "menu.mangaLayout"], ["turista", "menu.tourist"]]
      .map(function (s) { return '<a class="sections__item" data-page="' + s[0] + '" data-i18n="' + s[1] + '"></a>'; }).join(""),
    '</nav>'
  ].join("\n");

  var homeLink = isPage
    ? sections + '<a class="round-link round-link--home" id="home-link" href="' + base + 'index.html" data-i18n-label="home.label"><svg class="round-link__icon round-link__icon--line" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.5L12 4l8.5 7.5"/><path d="M5.5 10.5V20h13v-9.5"/><path d="M10 20v-5.5h4V20"/></svg></a>'
    : [
      '<a class="round-link round-link--notice" id="notice" role="button" tabindex="0" data-i18n-label="notice.label">',
      '<svg class="round-link__icon round-link__icon--line" viewBox="0 0 24 24" aria-hidden="true">',
      '<g class="notice__bell">',
      '<path d="M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3H4a4 4 0 0 0 2-3v-3a7 7 0 0 1 4-6"/>',
      '<path d="M9 17v1a3 3 0 0 0 6 0v-1"/>',
      '</g>',
      '<path class="notice__flame" d="M12 10.941c2.333-3.308.167-7.823-1-8.941c0 3.395-2.235 5.299-3.667 6.706C5.903 10.114 5 12.327 5 14.294C5 17.998 8.134 21 12 21s7-3.002 7-6.706c0-1.712-1.232-4.403-2.333-5.588c-2.084 3.353-3.257 3.353-4.667 2.235"/>',
      '</svg>',
      '</a>'
    ].join("\n");

  // Lettore musicale (logica in js/music.js, aspetto in css/music.css)
  var music = [
    '<section class="music is-empty" id="music" role="group" data-i18n-label="music.label">',
    '<div class="music__top">',
    '<button class="music__btn music__pin" id="music-pin" type="button" aria-pressed="false" data-i18n-label="music.persist">',
    '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5c1.4 0 2.5 1.1 2.5 2.5v3l1.5 2.5v1H4v-1L5.5 7V4c0-1.4 1.1-2.5 2.5-2.5z" stroke="currentColor" stroke-width="1.3" fill="none" stroke-linejoin="round"/><line x1="8" y1="10.5" x2="8" y2="14.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
    '</button>',
    '<div class="music__text"><span class="music__title" id="music-title">&mdash;</span><span class="music__game" id="music-game"></span></div>',
    '</div>',
    '<div class="music__bar" id="music-bar" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-i18n-label="music.seek"><div class="music__fill" id="music-fill"></div></div>',
    '<div class="music__controls">',
    '<button class="music__btn music__prev" id="music-prev" type="button" data-i18n-label="music.prev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6z"/><path d="M19 5v14L9 12z"/></svg></button>',
    '<button class="music__btn music__play" id="music-play" type="button" aria-pressed="false" data-i18n-label="music.toggle"><svg class="music__icon-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg><svg class="music__icon-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7z"/><path d="M13 5h4v14h-4z"/></svg></button>',
    '<button class="music__btn music__next" id="music-next" type="button" data-i18n-label="music.next"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2z"/><path d="M5 5v14l10-7z"/></svg></button>',
    '<input class="music__volume" id="music-volume" type="range" min="0" max="1" step="0.01" value="0.5" data-i18n-label="music.volume">',
    '</div>',
    '</section>'
  ].join("\n");

  var footer = [
    '<footer class="site-footer">',
    '<p data-i18n="footer.wip">Work in progress</p>',
    '<div class="wall is-off" id="wall" role="search" aria-disabled="true">',
    '<span class="wall__text" data-i18n="wall.label">Wall of Wishes</span>',
    '<svg class="wall__icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>',
    '</div>',
    '</footer>'
  ].join("\n");

  var error = [
    '<section class="device-error" id="device-error" lang="en" hidden>',
    '<h2 class="device-error__title">Unsupported device</h2>',
    '<p class="device-error__text">The Forgotten Shelf is currently only available on desktop computers. Please reopen the site from a computer.</p>',
    '</section>'
  ].join("\n");

  document.body.insertAdjacentHTML("afterbegin", lang + "\n" + round + "\n" + rightSide + "\n" + homeLink + "\n" + music + "\n" + footer + "\n" + error);

  // Aggiornamento automatico all'ultima versione del sito (js/update.js)
  var update = document.createElement("script");
  update.src = base + "js/update.js?v=20261231apertura";
  document.head.appendChild(update);
})();
