/* Passaggio tra la postazione base e il banco di lavoro (Generatore di mappe, Impaginatore Manga, Schemi):
   0,5 s di dissolvenza in uscita, si cambia disposizione da invisibili, si aspetta che il disegno sia pronto
   (alcuni fotogrammi tornati regolari) e solo allora 0,5 s di dissolvenza in entrata, così non si vedono scatti. */
(function () {
  "use strict";
  // mezzo secondo di dissolvenza più un margine, perché sia finita davvero
  var FADE = 550;
  window.TFS_SWAP = function (page, apply, done) {
    page.classList.add("is-swapping", "is-out");
    window.setTimeout(function () {
      apply();
      void page.offsetWidth; // il nuovo stato parte invisibile
      var start = 0, last = 0, calm = 0;
      window.requestAnimationFrame(function wait(now) {
        if (!start) start = now;
        else calm = now - last < 40 ? calm + 1 : 0;
        last = now;
        // al massimo un secondo e mezzo di attesa, anche su un computer lento
        if (calm < 3 && now - start < 1500) return window.requestAnimationFrame(wait);
        page.classList.remove("is-out");
        window.setTimeout(function () { page.classList.remove("is-swapping"); done(); }, FADE);
      });
    }, FADE);
  };
})();
