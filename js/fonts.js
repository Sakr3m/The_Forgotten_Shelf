/* Caricamento dei font all'avvio.
   Si scaricano subito tutti i font del sito (latino, cirillico e quelli per giapponese, cinese e coreano),
   così cambiare lingua o aprire il menu non mostra mai un attimo col font sbagliato. La pagina, nascosta
   dalla classe "fonts-loading" messa in index.html, compare appena sono pronti o dopo al massimo 3 secondi. */

(function () {
  var root = document.documentElement;
  var MAX_WAIT_MS = 3000;

  function reveal() {
    root.classList.remove("fonts-loading");
  }

  if (!document.fonts || !document.fonts.load) {
    reveal();
    return;
  }

  // un carattere di esempio per ogni sottoinsieme, così il browser scarica il file giusto
  var latin = '700 20px "Cormorant Garamond"';
  var loads = ["A", "\u0142", "\u042f"].map(function (sample) {
    // A, ł (latino esteso: polacco), Я (cirillico)
    return document.fonts.load(latin, sample);
  });
  ["JP", "SC", "TC", "KR"].forEach(function (id) {
    loads.push(document.fonts.load('700 20px "TFS Serif ' + id + '"', "\u56fd"));
  });

  var done = Promise.all(loads).catch(function () {});
  var timeout = new Promise(function (resolve) {
    setTimeout(resolve, MAX_WAIT_MS);
  });
  Promise.race([done, timeout]).then(reveal);
})();
