/* Elementi di Racconti brevi che il pulsante Info sa spiegare: [selettore, chiave] (testi: info.<chiave> in js/i18n/).
   Conta l'elemento più interno: un racconto dentro la lista spiega il racconto, non la lista. */
window.TFS_INFO_TIPS = [
  [".rb__dot", "rbDots"],      // pallini dei generi
  [".rb__row", "rbRow", true], // un racconto della lista (terzo valore: la codina punta al centro della riga, non al mouse)
  [".rb__panel", "rbList"],    // il resto della colonna (lista, barra, spazi)
  [".rb__home", "rbHome", true], // titolo "Racconti brevi" (la codina punta al centro del titolo, non al mouse)
  [".rb__like", "rbLike", true], // mi piace in fondo al racconto
  [".rb__done", "rbDone", true], // "L'ho letto", accanto al titolo
  [".rb__reader", "rbReader"], // il testo del racconto
  [".rb__intro", "rbIntro"],   // la riflessione iniziale
  ['.rb__view[data-view="list"]', "rbViewList"],     // aspetto "elenco": titoli e generi
  ['.rb__view[data-view="index"]', "rbViewIndex"],   // aspetto "sommario": titolo, genere e durata
  ['.rb__view[data-view="cards"]', "rbViewCards"],   // aspetto "schede": scheda completa
  ['.rb__size[data-zoom="1"]', "rbSizeS", "side"],    // le tre grandezze del ventaglio, una per una
  ['.rb__size[data-zoom="1.33"]', "rbSizeM", "side"],
  ['.rb__size[data-zoom="1.67"]', "rbSizeL", "side"],
  [".rb__zoom", "rbSize", "side"], // grandezza del testo: il fumetto sta di lato, dalla parte del bordo, per non coprire le tre A del ventaglio
  [".rb__narrow", "rbNarrow", true], // colonna stretta
  [".rb__quotes", "quotes", true], // virgolette dei dialoghi
  [".rb__quiet", "rbQuiet"],   // lettura tranquilla
  [".rb__side", "rbSide"]      // lista a destra / a sinistra
];
