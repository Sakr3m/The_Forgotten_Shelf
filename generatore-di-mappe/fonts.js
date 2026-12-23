/* Generatore di mappe: i caratteri tra cui scegliere per i nomi sulla mappa.
   Ognuno ha un'aria diversa (classico, fantasy, piratesco, calligrafico, epico). Hanno un solo peso: nei nomi non ci sono grassetto e corsivo.
   Dove un carattere non ha una lettera (cirillico, greco, cinese...) si ripiega su Cormorant Garamond, poi sul font di sistema.
   I file dei caratteri si scaricano solo quando servono (css/fonts.css ha i @font-face). */

window.TFS_MAP_FONTS = (function () {
  "use strict";
  var LIST = [
    { k: "cg", css: '"Cormorant Garamond"', w: 700 }, // classico: i nomi scritti prima che si potesse scegliere hanno questo
    { k: "al", css: '"Almendra"', w: 400 },           // fantasy: quello di partenza per i nomi nuovi
    { k: "pi", css: '"Pirata One"', w: 400 },         // piratesco
    { k: "gv", css: '"Great Vibes"', w: 400 },       // calligrafico, corsivo da cartografo (mari e fiumi)
    { k: "ci", css: '"Cinzel"', w: 700 }              // epico, maiuscole romane
  ];
  var DEFAULT = "al";
  var STACK = ', "Cormorant Garamond", Georgia, serif';
  var by = {};
  LIST.forEach(function (d) { by[d.k] = d; });

  function find(key) { return by[key] || by.cg; }
  function valid(key) { return !!by[key]; }
  function css(key) { return find(key).css + STACK; }
  function font(key, size) { var d = find(key); return d.w + " " + size + "px " + d.css + STACK; }

  var asked = {};
  // scarica il carattere (le lettere latine e quelle con accenti, che sono le più usate)
  function load(key) {
    var d = find(key);
    if (asked[d.k]) return asked[d.k];
    if (!(document.fonts && document.fonts.load)) return Promise.resolve();
    asked[d.k] = Promise.all(["Aa", "\u0142\u015f"].map(function (s) { return document.fonts.load(d.w + " 25px " + d.css, s); })).catch(function () {});
    return asked[d.k];
  }
  // i caratteri dei nomi scritti: appena arrivano si richiama done (per ridisegnare)
  function ensure(labels, done) {
    var fresh = {};
    labels.forEach(function (l) { var d = find(l.f); if (!asked[d.k]) fresh[d.k] = 1; });
    var keys = Object.keys(fresh);
    if (!keys.length) return;
    Promise.all(keys.map(load)).then(done);
  }
  function loadAll() { return Promise.all(LIST.map(function (d) { return load(d.k); })); }

  return { LIST: LIST, DEFAULT: DEFAULT, find: find, valid: valid, css: css, font: font, load: load, loadAll: loadAll, ensure: ensure };
})();
