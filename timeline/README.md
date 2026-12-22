# Timeline: come si riempie `saghe.json`

La logica sta in `js/timeline.js`, l'aspetto in `css/timeline.css`, l'interruttore in `js/config.js` (`timeline.enabled`).
Per vederla col pulsante ancora spento: aggiungere `?timeline=anteprima` in fondo all'indirizzo di una pagina.

I testi si scrivono per lingua (`it`, `en-US`...): se manca una lingua si usa l'inglese, poi l'italiano.
Un testo è un elenco di paragrafi; nomi e titoli possono essere una stringa unica (uguale in tutte le lingue).

```json
{
  "saghe": [
    {
      "id": "nome-saga",
      "nome": "Nome della saga",
      "testo": { "it": ["Presentazione della saga."], "en-US": ["About the saga."] },
      "capitoli": [
        {
          "id": "primo",
          "titolo": "Titolo del capitolo",
          "anno": 0,
          "testo": { "it": ["Riassunto."], "en-US": ["Summary."] }
        }
      ]
    }
  ]
}
```

I capitoli vanno scritti già in ordine di storia. `anno` è l'anno nella storia: la distanza sul filo cresce con gli anni
passati. Se non si conosce, si omette (nessun numero inventato).
