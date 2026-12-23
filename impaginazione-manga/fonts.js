/* Impaginazione manga: i cinque caratteri tra cui scegliere per il testo dei balloon.
   fumetto (dialoghi), a mano, azione (onomatopee), appunti, narratore (didascalie). s ingrandisce quelli che a parità di misura
   risultano più piccoli. i dice se il carattere ha il suo corsivo:
   dove manca non si finge. Dove manca una lettera (cirillico...) si ripiega su Balsamiq Sans, poi sul font di sistema.
   I file si scaricano solo quando servono (css/fonts.css ha i @font-face). */

window.TFS_MANGA_FONTS = (function () {
  "use strict";
  var LIST = [
    { k: "comic", css: '"Balsamiq Sans"', w: 700, i: true },
    { k: "hand", css: '"Patrick Hand"', w: 400, i: false, s: 1.15 },
    { k: "action", css: '"Bangers"', w: 400, i: false, s: 1.3 },
    { k: "note", css: '"Kalam"', w: 700, i: false },
    { k: "story", css: '"EB Garamond"', w: 700, i: true }
  ];
  var STACK = ', "Balsamiq Sans", sans-serif';
  var by = {};
  LIST.forEach(function (d) { by[d.k] = d; });

  // le famiglie di balloon: ognuna parte con il suo carattere e ricorda l'ultimo scelto
  function group(type) { return type === "box" || type === "dark" ? "story" : type === "sfx" || type === "impact" ? "action" : "comic"; }
  function valid(key) { return !!by[key]; }
  function find(b) { return by[b.f] || by[group(b.type)]; }
  function font(b) {
    var d = find(b), italic = b.type === "whisper" && d.i;
    return (italic ? "italic " : "") + d.w + " " + Math.round(b.size * (d.s || 1)) + "px " + d.css + STACK;
  }
  // scarica ciò che serve per scrivere questi balloon; torna null se c'è già tutto, altrimenti una promessa
  function load(balloons) {
    if (!(document.fonts && document.fonts.check)) return null;
    var jobs = [];
    balloons.forEach(function (b) {
      var f = font(b), sample = b.text || "Aa";
      if (!document.fonts.check(f, sample)) jobs.push(document.fonts.load(f, sample));
    });
    return jobs.length ? Promise.all(jobs).catch(function () {}) : null;
  }

  return { LIST: LIST, group: group, valid: valid, find: find, font: font, load: load };
})();
