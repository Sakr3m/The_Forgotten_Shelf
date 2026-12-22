// Le librerie di disegno. Ogni personaggio appartiene a una libreria; la vignetta può mescolarle.
(function () {
  const C = window.PV_CHARACTER, PL = window.PV_PEEPS_LIB;
  const LIBS = {
    code:  { name: "Disegno a codice", note: "Manga, comic e manhwa: tre viste, tutte le pose.", ready: true },
    peeps: { name: "Open Peeps", note: "Tratto a mano in bianco e nero: una vista, 5 pose.", ready: true, poses: PL.poses },
    vn:    { name: "Visual novel (CC0)", note: "In attesa dei file.", ready: false }
  };
  const libOf = (c) => (LIBS[c.lib] ? c.lib : "code"); // i salvataggi fatti prima sono a codice
  const traits = (c) => (libOf(c) === "peeps" ? { lib: "peeps", picks: c.picks, body: { h: 1 } } : C.traits(c.seeds));

  // nei menu restano attive solo le pose e le viste che la libreria possiede
  function limit(lib, poseSelect, viewSelect) {
    const have = LIBS[lib].poses;
    for (const opt of poseSelect.options) opt.disabled = !!have && !have.includes(opt.value);
    if (have && !have.includes(poseSelect.value)) poseSelect.value = "stand";
    if (viewSelect) viewSelect.disabled = !!have;
  }

  window.PV_LIBS = { LIBS, libOf, traits, limit };
})();
