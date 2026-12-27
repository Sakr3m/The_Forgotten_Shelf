/* Elementi di Libri che il pulsante Info sa spiegare: [selettore, chiave] (testi: info.<chiave> in js/i18n/).
   Vale l'elemento più interno; tra due selettori dello stesso elemento vale il primo. */
window.TFS_INFO_TIPS = [
  ["#bk-home", "bkHome"],
  // sulle pagine
  [".bk__add.has-mark", "bkMarkAdd"],          // il "+" quando il segnalibro è già altrove
  [".bk__add", "bkMarkNew"],                   // il "+" quando non c'è ancora
  [".bk__row.is-set", "bkFeatherSet"],               // la piuma posata
  [".bk__row", "bkFeather"],                         // una riga sul margine
  [".bk__nav--first", "bkFirst"],
  [".bk__nav--cover", "bkCover"],
  // frontespizio, in Modalità lettura
  ['.bk__tool[data-tool="mirror"]', "bkFlip"],
  ['.bk__tool[data-tool="move"]', "bkMove"],
  ['.bk__tool[data-tool="centre"]', "bkResetPos"],
  // il libro
  [".bk__like", "bkLike"],
  [".bk__goto:disabled", "bkChapterOff"],
  [".bk__goto", "bkNextChapter"],
  [".bk__share", "bkShare"],
  [".bk__open", "bkOpen"],
  [".bk__next", "bkNext"],
  [".bk__close", "bkPrev"],
  [".bk__rear-open", "bkRear"],
  [".bk__ribbon", "bkRibbon"],
  [".bk__knob", "bkMarkRemove"],
  [".bk__mark", "bkMark"],
  [".bk__mark-page", "bkMarkPage"],
  // le domande di conferma
  ['#bk-ask[data-kind="bk.removeAsk"] #bk-ask-yes', "bkRemoveYes"],
  ["#bk-ask-yes", "bkMarkYes"],
  ["#bk-ask-no", "bkMarkNo"],
  // la lista dei libri
  [".bk__dot", "bkChapters"],
  [".bk__off--chapter", "bkChapterOff"],
  [".bk__note", "bkColourNote"],
  [".bk__card.is-soon", "bkSoon"],
  [".bk__card", "bkTitle"],
  [".bk__bar", "bkScroll"],
  // le opzioni
  ['.bk__view[data-view="compact"]', "bkViewCompact"],
  ['.bk__view[data-view="full"]', "bkViewFull"],
  [".bk__sheet", "bkPaperItem"],
  [".bk__paper .bk__fan", "bkPaper"],
  ["#bk-marker", "bkMarkMenu"],
  ["#bk-quotes", "bkQuotes"],
  ["#bk-side", "bkSide"],
  ["#bk-quiet", "bkReadMode"],
  // le opzioni del segnalibro
  ["#bk-mk-preview", "bkMarkPreview"],
  ['.bk__pn-item[data-mode="always"]', "bkPnAlways"],
  ['.bk__pn-item[data-mode="hover"]', "bkPnHover"],
  ['.bk__pn-item[data-mode="never"]', "bkPnNever"],
  ["#bk-pn", "bkPn"],
  ["#bk-shapes-grid .bk__choice", "bkShapeItem"],
  ["#bk-shapes", "bkShapeBox"],
  ["#bk-mk-colour .bk__choice", "bkColourItem"],
  ["#bk-mk-colour", "bkMarkColour"],
  ["#bk-mk-hue", "bkMarkBar"],
  ["#bk-mk-range", "bkMarkOpacity"]
];
