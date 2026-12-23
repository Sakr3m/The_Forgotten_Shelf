/* Mappe concettuali: i caratteri tra cui scegliere per il testo delle nuvolette.
   Cinque idee diverse: classico, moderno, elegante, a mano, tecnico. b e i dicono se il carattere ha il suo grassetto e il suo corsivo:
   dove manca, il pulsante si spegne e il disegno non lo finge (niente grassetto o corsivo inventati dal browser).
   Dove manca una lettera (cirillico, greco, cinese...) si ripiega su EB Garamond, poi sul font di sistema.
   I file si scaricano solo quando servono (css/fonts.css ha i @font-face). */

window.TFS_CM_FONTS = (function () {
  "use strict";
  var LIST = [
    { k: "eb", css: '"EB Garamond"', b: true, i: true },      // classico: quello di partenza
    { k: "ss", css: '"Source Sans 3"', b: true, i: true },    // moderno, pulito
    { k: "pf", css: '"Playfair Display"', b: true, i: true }, // elegante, da titolo
    { k: "ka", css: '"Kalam"', b: true, i: false },           // a mano, per gli appunti (non ha il corsivo)
    { k: "sm", css: '"Space Mono"', b: true, i: true }        // tecnico, a spaziatura fissa
  ];
  var DEFAULT = "eb";
  var STACK = ', "EB Garamond", Georgia, serif';
  var by = {};
  LIST.forEach(function (d) { by[d.k] = d; });

  function find(key) { return by[key] || by[DEFAULT]; }
  function valid(key) { return !!by[key]; }
  function css(key) { return find(key).css + STACK; }
  // grassetto e corsivo davvero usati: solo quelli che il carattere ha
  function bold(key, wanted) { return !!wanted && find(key).b; }
  function italic(key, wanted) { return !!wanted && find(key).i; }
  function font(key, wantBold, wantItalic, size) {
    var d = find(key);
    use(d.k);
    return (italic(d.k, wantItalic) ? "italic " : "") + (bold(d.k, wantBold) ? "700 " : "400 ") + size + "px " + d.css + STACK;
  }

  var asked = {};
  // scarica il carattere in tutti i suoi stili (lettere latine e accentate); a disegno si ridisegna da solo quando arriva (editor.js)
  function load(key) {
    var d = find(key);
    if (asked[d.k]) return asked[d.k];
    if (!(document.fonts && document.fonts.load)) return Promise.resolve();
    var jobs = [];
    ["400", "700"].forEach(function (w) {
      ["normal", "italic"].forEach(function (s) {
        if (s === "italic" && !d.i) return;
        ["Aa", "\u0142\u015f"].forEach(function (sample) { jobs.push(document.fonts.load(s + " " + w + " 21px " + d.css, sample)); });
      });
    });
    asked[d.k] = Promise.all(jobs).catch(function () {});
    return asked[d.k];
  }
  function use(key) { if (!asked[key]) load(key); }
  function loadAll() { return Promise.all(LIST.map(function (d) { return load(d.k); })); }

  return { LIST: LIST, DEFAULT: DEFAULT, find: find, valid: valid, css: css, bold: bold, italic: italic, font: font, load: load, loadAll: loadAll };
})();
