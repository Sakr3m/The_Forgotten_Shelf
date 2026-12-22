// Archivio condiviso: Personaggi ci scrive, Vignetta legge.
(function () {
  const KEY = "tfs.prova.";
  function load(name, fallback) { try { return JSON.parse(localStorage.getItem(KEY + name)) || fallback; } catch (e) { return fallback; } }
  function save(name, value) { try { localStorage.setItem(KEY + name, JSON.stringify(value)); } catch (e) { /* memoria non disponibile */ } }

  // aiuto comune per i menu a tendina
  function fill(select, entries, value) {
    select.textContent = "";
    for (const [v, label] of entries) select.add(new Option(label, v));
    if (value !== undefined) select.value = value;
  }

  window.PV_STORE = { load, save, fill, cast: load("cast", []) };
})();
