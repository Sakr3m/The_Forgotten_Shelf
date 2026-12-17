/* Elementi dell'Agenda che il pulsante Info sa spiegare: [selettore, chiave] (testi: info.<chiave> in js/i18n.js).
   Vale l'elemento più interno: la X di un promemoria spiega la X, non l'anta. */
window.TFS_INFO_TIPS = [
  ['.ag__pal[data-aspect="base"]', "agAspBase"],     // pallini dello Stile
  ['.ag__pal[data-aspect="tfs"]', "agAspTfs"],
  ['.ag__pal[data-aspect="niarh"]', "agAspNiarh"],
  ['.ag__pal[data-aspect="parch"]', "agAspParch"],
  ['.ag__pal[data-view="orari"]', "agViewHours"],    // pallini della Visualizzazione
  ['.ag__pal[data-view="obiettivi"]', "agViewGoals"],
  ['.ag__pal[data-view="fasce"]', "agViewParts"],
  [".ag__zoom", "agSize", "side"],                   // grandezza del testo: fumetto di lato, come in Racconti brevi
  ["#ag-side", "agSide"],                            // freccia che sposta la colonna dello Stile
  ["#ag-z", "agZ"],                                  // modalità zoom
  [".ag__del", "agDel"],                             // X di un promemoria
  [".ag__rep", "agRep"],                             // pallino della ripetizione
  [".ag__chk", "agChk"],                             // casella "fatto"
  [".ag__fw", "agField"],                            // campo dove si scrive il promemoria
  [".ag__add button", "agAdd"],                      // più (aggiungi)
  [".ag__door--prev .ag__arr", "agArrPrev"],         // frecce e ritorno dell'anta di sinistra...
  [".ag__door--next .ag__arr", "agArrNext"],         // ...e di destra
  [".ag__door--prev .ag__rst", "agRstPrev"],
  [".ag__door--next .ag__rst", "agRstNext"],
  [".ag__door--prev", "agPast"],                     // le ante
  [".ag__door--next", "agFuture"],
  [".ag__door--center", "agToday"]
];
