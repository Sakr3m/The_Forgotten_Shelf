/* Elementi di Libri che il pulsante Info sa spiegare: [selettore, chiave] (testi: info.<chiave> in js/i18n/).
   Vale l'elemento più interno; tra due selettori dello stesso elemento vale il primo. Terzo valore true: la codina
   punta al centro dell'elemento, non al mouse: in questa pagina vale per tutti, anche per quelli grandi. */
window.TFS_INFO_TIPS = [
  ["#bk-home", "bkHome", true],
  // sulle pagine
  [".bk__add.has-mark", "bkMarkAdd", true],          // il "+" quando il segnalibro è già altrove
  [".bk__add", "bkMarkNew", true],                   // il "+" quando non c'è ancora
  [".bk__row.is-set", "bkFeatherSet", true],               // la piuma posata
  [".bk__row", "bkFeather", true],                         // una riga sul margine
  [".bk__nav--first", "bkFirst", true],
  [".bk__nav--cover", "bkCover", true],
  // frontespizio, in Modalità lettura
  ['.bk__tool[data-tool="mirror"]', "bkFlip", true],
  ['.bk__tool[data-tool="move"]', "bkMove", true],
  ['.bk__tool[data-tool="centre"]', "bkResetPos", true],
  // il libro
  [".bk__open", "bkOpen", true],
  [".bk__next", "bkNext", true],
  [".bk__close", "bkPrev", true],
  [".bk__rear-open", "bkRear", true],
  [".bk__ribbon", "bkRibbon", true],
  [".bk__knob", "bkMarkRemove", true],
  [".bk__mark", "bkMark", true],
  [".bk__mark-page", "bkMarkPage", true],
  // le domande di conferma
  ['#bk-ask[data-kind="bk.removeAsk"] #bk-ask-yes', "bkRemoveYes", true],
  ["#bk-ask-yes", "bkMarkYes", true],
  ["#bk-ask-no", "bkMarkNo", true],
  // la lista dei libri
  [".bk__dot", "bkChapters", true],
  [".bk__card", "bkTitle", true],
  // le opzioni
  ['.bk__view[data-view="compact"]', "bkViewCompact", true],
  ['.bk__view[data-view="full"]', "bkViewFull", true],
  [".bk__sheet", "bkPaperItem", true],
  [".bk__paper .bk__fan", "bkPaper", true],
  ["#bk-marker", "bkMarkMenu", true],
  ["#bk-quotes", "bkQuotes", true],
  ["#bk-side", "bkSide", true],
  ["#bk-quiet", "bkReadMode", true],
  // le opzioni del segnalibro
  ["#bk-mk-preview", "bkMarkPreview", true],
  ['.bk__pn-item[data-mode="always"]', "bkPnAlways", "side"],
  ['.bk__pn-item[data-mode="hover"]', "bkPnHover", "side"],
  ['.bk__pn-item[data-mode="never"]', "bkPnNever", "side"],
  ["#bk-pn", "bkPn", "side"],
  ["#bk-shapes-grid .bk__choice", "bkShapeItem", true],
  ["#bk-shapes", "bkShapeBox", true],
  ["#bk-mk-colour .bk__choice", "bkColourItem", true],
  ["#bk-mk-colour", "bkMarkColour", true],
  ["#bk-mk-hue", "bkMarkBar", true],
  ["#bk-mk-range", "bkMarkOpacity", true]
];
