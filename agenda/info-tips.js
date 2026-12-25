/* Elementi dell'Agenda che il pulsante Info sa spiegare: [selettore, chiave] (testi: info.<chiave> in js/i18n/).
   Vale l'elemento più interno: la X di un promemoria spiega la X, non l'anta.
   Terzo valore true: la codina punta al centro dell'elemento, non al mouse (le ante, grandi, seguono il mouse). */
window.TFS_INFO_TIPS = [
  ['.ag__pal[data-aspect="base"]', "agAspBase", true],     // pallini dello Stile
  ['.ag__pal[data-aspect="tfs"]', "agAspTfs", true],
  ['.ag__pal[data-aspect="niarh"]', "agAspNiarh", true],
  ['.ag__pal[data-aspect="parch"]', "agAspParch", true],
  ['.ag__pal[data-view="orari"]', "agViewHours", true],    // pallini della Organizzazione
  ['.ag__pal[data-view="obiettivi"]', "agViewGoals", true],
  ['.ag__pal[data-view="fasce"]', "agViewParts", true],
  ['.ag__size[data-zoom="1"]', "agSizeS", "side"],  // le due grandezze del ventaglio, una per una
  ['.ag__size[data-zoom="1.33"]', "agSizeL", "side"],
  [".ag__zoom", "agSize", "side"],                   // grandezza del testo: fumetto di lato, come in Racconti brevi
  ["#ag-side", "agSide", true],                            // freccia che sposta la colonna dello Stile
  ["#ag-z", "agZ", true],                                  // modalità zoom
  [".ag__del", "agDel", true],                             // X di un promemoria
  [".ag__mv", "agMove", true],                             // sposta a domani
  ["#ag-export", "agExport", true],                        // salva e ricarica i promemoria
  ["#ag-import", "agImport", true],
  [".ag__rep", "agRep", true],                             // frecce della ripetizione
  [".ag__chk", "agChk", true],                             // casella "fatto"
  [".ag__txt", "agTxt", true],                             // testo del promemoria (si modifica sul posto)
  [".ag__fw", "agField", true],                            // campo dove si scrive il promemoria
  [".ag__at", "agTime", true],                             // casella dell'orario (vista Con orario)
  [".ag__part", "agPart", true],                           // menu della fase del giorno (vista Fasi del giorno)
  [".ag__add button", "agAdd", true],                      // più (aggiungi)
  [".ag__door--prev .ag__arr", "agArrPrev", true],         // frecce e ritorno dell'anta di sinistra...
  [".ag__door--next .ag__arr", "agArrNext", true],         // ...e di destra
  [".ag__door--prev .ag__rst", "agRstPrev", true],
  [".ag__door--next .ag__rst", "agRstNext", true],
  [".ag__door--prev", "agPast"],                     // le ante
  [".ag__door--next", "agFuture"],
  [".ag__door--center", "agToday"]
];
