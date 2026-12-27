/* Aggiornamento automatico (lo carica js/shell.js, quindi vale per tutte le pagine, anche quelle nuove).
   Quando la pagina viene aperta o ripresa controlla se sul sito ne è uscita una versione più recente; se sì riscarica
   i file dal server (come Ctrl+F5) e ricarica. Salvataggi e impostazioni (localStorage, IndexedDB) non si toccano.

   È più recente se il server ha una data (Last-Modified) successiva a quella della pagina aperta, o se la pagina sul server
   chiama file con un ?v= che qui non c'è. Si controlla:
   - all'apertura e quando il browser la ripesca dalla memoria (Indietro/Avanti): si aggiorna subito;
   - dopo IDLE_MS in cui il visitatore non fa niente sulla pagina (mouse, tastiera, rotella), anche con un banco di lavoro
     aperto: tornando sulla scheda, o ogni CHECK_MS se è rimasta in vista. Chi sta lavorando non viene mai ricaricato.
     Non si ricarica nemmeno con la musica accesa, mentre si sta scrivendo o se la pagina dice di tenerla com'è (window.TFS_KEEP).
   Ogni versione fa ricaricare una volta sola (sessionStorage), così non può andare in ciclo. */

(function () {
  var IDLE_MS = 30 * 60 * 1000;
  var CHECK_MS = 5 * 60 * 1000;
  var SLACK_MS = 60 * 1000; // i file di una stessa pubblicazione possono avere date diverse di pochi secondi
  var MARK = "tfs.update";
  var opened = Date.parse(document.lastModified); // data del file aperto (ora di adesso se il server non la dice)
  var lastActive = Date.now(), busy = false;

  if (!window.fetch || !/^https?:$/.test(location.protocol)) return;
  var url = location.href.split("#")[0];

  // la versione sul server, se è più nuova di quella aperta (altrimenti null)
  function newer() {
    return fetch(url, { cache: "no-store" }).then(function (r) {
      if (!r.ok) return null;
      var stamp = r.headers.get("Last-Modified");
      return r.text().then(function (html) {
        var theirs = new DOMParser().parseFromString(html, "text/html");
        var refs = Array.prototype.map.call(theirs.querySelectorAll('script[src*="?v="], link[href*="?v="]'), function (el) {
          return el.getAttribute("src") || el.getAttribute("href");
        });
        var missing = refs.filter(function (ref) {
          return !document.querySelector('script[src="' + ref + '"], link[href="' + ref + '"]');
        });
        var dated = stamp && Date.parse(stamp) - opened > SLACK_MS;
        return dated || missing.length ? (stamp || "") + " " + missing.join(" ") : null;
      });
    });
  }

  // riscarica dal server, scavalcando la memoria del browser, tutto ciò che la pagina ha usato di questo sito
  function refresh() {
    var files = [url].concat(performance.getEntriesByType("resource").map(function (e) { return e.name; }))
      .filter(function (f, i, all) {
        return f.indexOf(location.origin + "/") === 0 && all.indexOf(f) === i && !/\.(mp3|ogg|m4a|wav|mp4|webm)(\?|$)/i.test(f);
      });
    return Promise.all(files.map(function (f) {
      return fetch(f, { cache: "reload" }).then(function (r) { return r.blob(); }).catch(function () { /* quel file resta com'è */ });
    }));
  }

  function busyUser() {
    var el = document.activeElement;
    var writing = !!el && (el.isContentEditable || el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && /^(text|search|)$/.test(el.getAttribute("type") || "")) && !!el.value);
    // window.TFS_KEEP: una pagina con qualcosa che non si salva (es. una partita in corso) risponde true per non essere ricaricata
    return writing || !!document.querySelector(".music.is-playing") || !!(window.TFS_KEEP && window.TFS_KEEP());
  }

  function idle() { return Date.now() - lastActive >= IDLE_MS; }

  function check(careful) {
    if (busy || navigator.onLine === false) return;
    busy = true;
    newer().then(function (version) {
      if (!version || (careful && busyUser())) return;
      var key = location.pathname + " " + version;
      try {
        if (sessionStorage.getItem(MARK) === key) return;
      } catch (e) { return; } // senza sessionStorage non si può evitare un ciclo
      return refresh().then(function () {
        if (careful && (!idle() || busyUser())) return; // nel frattempo è tornato a fare qualcosa
        try { sessionStorage.setItem(MARK, key); } catch (e) { return; }
        location.reload();
      });
    }).catch(function () { /* senza rete si tiene quello che c'è */ }).then(function () { busy = false; });
  }

  // l'ultima volta che il visitatore ha fatto qualcosa sulla pagina
  ["pointerdown", "pointermove", "keydown", "wheel"].forEach(function (type) {
    window.addEventListener(type, function () { lastActive = Date.now(); }, { capture: true, passive: true });
  });
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && idle()) check(true);
  });
  window.setInterval(function () { if (!document.hidden && idle()) check(true); }, CHECK_MS);
  window.addEventListener("pageshow", function (e) { if (e.persisted) check(false); });
  if (document.readyState === "complete") check(false);
  else window.addEventListener("load", function () { check(false); });
})();
