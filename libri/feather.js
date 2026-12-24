/* La piuma: su ogni riga del racconto, nel margine esterno della pagina, si può lasciare un richiamo a dove si è
   arrivati. Col mouse sul margine la riga si sottolinea a tratti; premendo, dal bordo esce una piumina. Ce n'è una
   sola (per libro e per lingua, salvata nel browser): se c'è già si chiede se spostarla. Non si toglie a mano: quando
   si torna sulla sua pagina si vede un momento, poi se ne va.
   `o`: keys() libro e capitolo, lang(), pageOf(punto), start(numero) punto da cui parte la pagina, rows(numero) righe,
   ask(poi) chiede se spostarla. */
window.TFS_FEATHERS = function (book, o) {
  var KEY = "tfs.bk.feather"; // { "it": { "menu.keeper": { chapter, at, row } } }
  var STAY = 1000;            // quanto resta in vista quando si ritorna
  var LIFT = 1500;            // e quanto ci mette ad andarsene (come in feather.css)
  var all = {};
  var seen = {};              // le pagine in vista adesso
  var leaving = null;         // { id, number, row, up }: ritrovata, già cancellata, sta per andarsene
  var timer = 0;
  try { all = JSON.parse(window.localStorage.getItem(KEY)) || {}; } catch (e) { all = {}; }

  // il calamo verso il testo, le barbe (chiare sopra, più dorate sotto) verso fuori, con due spacchi e il piumino alla base
  var ART = '<svg viewBox="0 0 60 16" preserveAspectRatio="none" aria-hidden="true">' +
    '<path class="bk__down" d="M18 10.6C15 9.6 14 7 11 6.8M17 11C13.5 10 12 8.8 8.5 9.4M18 11.4C16 13.6 13.5 14.6 11 14.2M19 11C17 8 17 6 15 4.8M17.5 11.3C14 12 12.5 13 10 12.6"/>' +
    '<path class="bk__vane" d="M17 10.6C17 7 21 3.6 27 2.6C30 2 33 1.9 35 2.1L32.6 5C36 2.2 41 1 46 .9C48 .9 49.5 1 50.5 1.2L48.6 3.1C52 1.2 57 .6 59.2 2C60.6 3.2 59.6 5.4 57 7.2C53.5 9.8 49 11.3 45 12L44.2 10.3C41 13 36 14.6 30 14.6C24 14.6 19 13 17 10.6Z"/>' +
    '<path class="bk__barbs" d="M20 10.9Q19.2 8.8 20.5 6.2M23 10.5Q23 7.4 25 3.9M26 10.1Q26.7 6.8 29.5 3M29 9.7Q30 6.4 33 2.8M33 9Q34 6.2 37 2.9M36.9 8.3Q38.5 5.4 42 2M41 7.5Q42.8 4.9 46.5 1.8M45 6.7Q46.5 4.8 50 2.6M49 5.7Q51 3.9 55 1.7M53 4.7Q54.8 3.7 58.5 2.3M20 10.9Q19.7 11.5 21 12M23 10.5Q23.7 12 26 13.4M26 10.1Q27.2 12 30 13.8M29 9.7Q30.4 11.6 33.5 13.6M33 9Q34.7 10.9 38 12.8M36.9 8.3Q38.7 10 42 11.6M41 7.5Q42.2 9.1 45 10.6M45 6.7Q46.2 8.2 49 9.8M49 5.7Q50.2 7.1 53 8.4"/>' +
    '<path class="bk__quill" d="M1 13C16 11.6 40 9 58 3.2"/>' +
    '<path class="bk__calamus" d="M1 13C5 12.4 9 12 13 11.6"/>' +
    '</svg>';

  function tr(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }
  function name() { return o.keys()[0]; }
  // l'unica piuma del libro, se c'è
  function stored() {
    var mine = all[o.lang()], f = mine && mine[name()];
    return f && f.chapter ? f : null; // le piume di prima (un elenco) non valgono più
  }
  function store(value) {
    var mine = all[o.lang()] || (all[o.lang()] = {});
    if (value) mine[name()] = value; else delete mine[name()];
    try { window.localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* ignora */ }
  }
  function id(number) { return o.keys().join("|") + "|" + number; }
  function onPage(f, number) { return !!f && f.chapter === o.keys()[1] && o.pageOf(f) === number; }
  function rows(selector) {
    return book.querySelectorAll("#bk-left .bk__row" + (selector || "") + ", #bk-right .bk__row" + (selector || ""));
  }
  function show(row) { row.classList.add("is-set"); row.innerHTML = ART; }
  function hide() {
    Array.prototype.forEach.call(rows(".is-set"), function (b) {
      b.classList.remove("is-set", "is-new", "is-lifting");
      b.innerHTML = "";
    });
  }

  // le righe premibili di una pagina (reader.js)
  function render(node, number, left) {
    var found = stored(), count = o.rows(number), at = -1, up = false;
    if (onPage(found, number)) at = Math.min(found.row, count - 1);
    else if (leaving && leaving.id === id(number)) { at = leaving.row; up = leaving.up; }
    var box = document.createElement("div");
    box.className = "bk__rows " + (left ? "is-left" : "is-right");
    for (var row = 0; row < count; row++) {
      var b = document.createElement("button");
      b.type = "button";
      b.tabIndex = -1;
      b.className = "bk__row";
      b.setAttribute("data-page", String(number));
      b.setAttribute("data-row", String(row));
      b.setAttribute("data-i18n-label", "bk.feather");
      b.setAttribute("aria-label", tr("bk.feather"));
      if (row === at) { show(b); if (up) b.classList.add("is-lifting"); }
      box.appendChild(b);
    }
    node.appendChild(box);
  }

  function forget() {
    window.clearTimeout(timer);
    leaving = null;
  }

  // premuta una riga: ci va la piuma. Se ce n'è già una altrove si chiede; quella sotto il mouse non si toglie
  function press(button) {
    if (button.classList.contains("is-set") && stored()) return;
    var number = Number(button.getAttribute("data-page")), row = button.getAttribute("data-row");
    var keys = o.keys(), mark = { chapter: keys[1], at: o.start(number), row: Number(row) };
    function put() {
      forget();
      hide();
      store(mark);
      var here = rows('[data-page="' + number + '"][data-row="' + row + '"]')[0];
      if (here) { show(here); here.classList.add("is-new"); }
    }
    if (stored()) o.ask(put);
    else put();
  }

  // ritrovata: da adesso non c'è più (se ne può mettere un'altra), resta a schermo un momento e si leva
  function lift(number) {
    var found = stored(), count = o.rows(number);
    forget();
    leaving = { id: id(number), number: number, row: Math.min(found.row, count - 1), up: false };
    store(null);
    timer = window.setTimeout(function () {
      leaving.up = true;
      Array.prototype.forEach.call(rows(".is-set"), function (b) { b.classList.add("is-lifting"); });
      timer = window.setTimeout(function () { leaving = null; hide(); }, LIFT);
    }, STAY);
  }

  // le pagine in vista, a ogni ridisegno: si guarda se si è appena arrivati su quella della piuma
  function view(numbers) {
    var now = {};
    numbers.forEach(function (number) {
      var key = id(number);
      now[key] = true;
      if (!seen[key] && onPage(stored(), number)) lift(number);
    });
    if (leaving && !now[leaving.id]) forget(); // si è già voltato pagina
    seen = now;
  }

  return { render: render, press: press, view: view };
};
