/* Archivio nel browser del visitatore (IndexedDB) per i dati grandi: mappe, tavole e immagini del manga.
   Resta tutto sul suo dispositivo: qui non c'è nessun invio. Ogni funzione restituisce una Promise. */
(function () {
  var opening = null;

  function open() {
    if (!opening) {
      opening = new Promise(function (resolve, reject) {
        var req = window.indexedDB.open("tfs", 1);
        req.onupgradeneeded = function () { req.result.createObjectStore("data"); };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      });
      opening.catch(function () { opening = null; });
    }
    return opening;
  }

  // La Promise si chiude a transazione conclusa: solo allora il dato è davvero scritto
  function run(mode, work) {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction("data", mode);
        var req = work(tx.objectStore("data"));
        tx.oncomplete = function () { resolve(req.result); };
        tx.onerror = tx.onabort = function () { reject(tx.error); };
      });
    });
  }

  window.TFS_STORE = {
    get: function (key) { return run("readonly", function (s) { return s.get(key); }); },
    set: function (key, value) { return run("readwrite", function (s) { return s.put(value, key); }); },
    del: function (key) { return run("readwrite", function (s) { return s.delete(key); }); },
    keys: function () { return run("readonly", function (s) { return s.getAllKeys(); }); }
  };
})();
