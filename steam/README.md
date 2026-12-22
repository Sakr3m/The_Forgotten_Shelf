# Finestra Steam

La logica sta in `js/steam.js` (apertura e chiusura in `js/overlay.js`), l'aspetto in `css/steam.css`,
l'interruttore e l'indirizzo dei saldi in `js/config.js` (`steam`).
Il pulsante è acceso (`steam.enabled`). Da spento, la finestra si può vedere aggiungendo `?steam=anteprima` in fondo all'indirizzo di una pagina.

- Saldi (a destra): rotta `/steam-top` del Worker `the-forgotten-shelf`: i 10 giochi scontati più venduti su Steam Italia, in ordine di vendite (cache di 5 minuti). La vecchia versione del sito usa ancora `/steam-specials`.
- Perle nascoste (a sinistra): `perle.json`, si vedono tutte, sempre uguali e nell'ordine del file (la colonna scorre), tutte alla pari. Solo giochi conosciuti per esperienza dall'autore del sito.
  Ogni voce: `{ "appid": 1119980, "titolo": "In Sound Mind" }` (controllare l'appid sulla pagina Steam del gioco).
  La copertina si ricava dall'appid; se per un gioco recente non compare, aggiungere `"cover": "<indirizzo>"`.
  Niente prezzi scritti a mano: invecchiano.

Da rifare in seguito (Worker e database, solo per questa versione del sito): prezzi veri anche per le perle,
generi nella lingua del sito, mi piace, segnalazione bug.
