/* Elementi dell'Agenda che il pulsante Info sa spiegare: [selettore, chiave] (testi: info.<chiave> in js/i18n/).
   Vale l'elemento più interno: la X di un promemoria spiega la X, non l'anta. */
window.TFS_INFO_TIPS = [
  [".save-warn", "saveWarn"],                        // avviso di salvataggio non riuscito
  ['.ag__pal[data-aspect="base"]', "agAspBase"],     // pallini dello Stile
  ['.ag__pal[data-aspect="tfs"]', "agAspTfs"],
  ['.ag__pal[data-aspect="niarh"]', "agAspNiarh"],
  ['.ag__pal[data-aspect="storie"]', "agAspStories"],
  ['.ag__pal[data-aspect="parch"]', "agAspParch"],
  ['.ag__pal[data-view="orari"]', "agViewHours"],    // pallini della Organizzazione
  ['.ag__pal[data-view="obiettivi"]', "agViewGoals"],
  ['.ag__pal[data-view="fasce"]', "agViewParts"],
  ['.ag__size[data-zoom="1"]', "agSizeS"],  // le due grandezze del ventaglio, una per una
  ['.ag__size[data-zoom="1.33"]', "agSizeL"],
  [".ag__zoom", "agSize"],                   // grandezza del testo: come in Racconti brevi
  ["#ag-side", "agSide"],                            // freccia che sposta la colonna dello Stile
  ["#ag-z", "agZ"],                                  // modalità zoom
  [".ag__del", "agDel"],                             // X di un promemoria
  [".ag__mv", "agMove"],                             // sposta al giorno dopo
  [".ag__when", "agWhen"],                           // cambia la fase di un promemoria
  [".ag__every", "agEvery"],                         // ogni quanti giorni
  [".ag__pick", "agPick"],                           // le tre fasi da scegliere
  [".ag__tm", "agTm"],                               // orario di un promemoria (si corregge sul posto)
  [".ag__tmin", "agTm"],
  ['.ag__corner[data-late="left"]', "agLateLeft"],    // task saltate: interruttore, angoli, pulsante in Oggi e finestra
  ['.ag__corner[data-late="right"]', "agLateRight"],
  ["#ag-late-btn", "agLate"],
  [".ag__lost", "agLost"],
  ["#ag-win [data-w=\"no\"]", "agWinNo"],
  ["#ag-win [data-w=\"yes\"]", "agWinYes"],
  ["#ag-win [data-w=\"cancel\"]", "agWinCancel"],
  ["#ag-win [data-w=\"import\"]", "agWinImport"],
  ["#ag-win [data-w=\"close\"]", "agWinClose"],
  [".ag__clock [data-fmt=\"24\"]", "agClock24"],       // l'orologio
  [".ag__clock [data-fmt=\"12\"]", "agClock12"],
  [".ag__clock-ap", "agClockAp"],
  [".ag__clock-ok", "agClockOk"],
  [".ag__clock-step", "agClockStep"],
  [".ag__clock-col--h", "agClockH"],
  [".ag__clock-col--m", "agClockM"],
  [".ag__w-day", "agWinDay"],
  [".ag__w-move", "agWinMove"],
  [".ag__w-del", "agWinDel"],
  [".ag__w-time", "agTime"],
  [".ag__w-part", "agPart"],
  [".ag__w-skip", "agWinSkip"],
  ["#ag-export", "agExport"],                        // salva e ricarica i promemoria
  ["#ag-import", "agImport"],
  [".ag__rep", "agRep"],                             // frecce della ripetizione
  [".ag__chk", "agChk"],                             // casella "fatto"
  [".ag__txt", "agTxt"],                             // testo del promemoria (si modifica sul posto)
  [".ag__fw", "agField"],                            // campo dove si scrive il promemoria
  [".ag__at", "agTime"],                             // casella dell'orario (vista Con orario)
  [".ag__part", "agPart"],                           // menu della fase del giorno (vista Fasi del giorno)
  [".ag__add button", "agAdd"],                      // più (aggiungi)
  [".ag__door--prev .ag__arr", "agArrPrev"],         // frecce e ritorno dell'anta di sinistra...
  [".ag__door--next .ag__arr", "agArrNext"],         // ...e di destra
  [".ag__door--prev .ag__rst", "agRstPrev"],
  [".ag__door--next .ag__rst", "agRstNext"],
  [".ag__door--prev", "agPast"],                     // le ante
  [".ag__door--next", "agFuture"],
  [".ag__door--center", "agToday"]
];
